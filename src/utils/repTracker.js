/**
 * Stateful real-time repetition counter & movement-phase analyzer.
 * Produces structured rep & alert payloads matching the exact backend contract:
 *   status: 'safe' | 'warning' | 'danger'
 *   alert.type: 'back_tilt' | 'knee_valgus' | 'fatigue_drop'
 *
 * NOTE: Velocity is a normalized 2D estimate (scaled using torso length ≈ 0.50m heuristic)
 * and risk scores are application estimates — NOT medical measurements or diagnoses.
 */

import { getExerciseById } from './exercises.js';

const ESTIMATED_TORSO_METERS = 0.5;
const FATIGUE_DROP_THRESHOLD_PCT = 20;

export function createInitialTrackerState() {
  return {
    phase: 'ready', // 'ready' | 'eccentric' | 'concentric'
    repNumber: 0,
    eccentricStartMs: null,
    concentricStartMs: null,
    bottomY: null,
    topY: null,
    minPrimaryAngle: 180,
    minKneeAngle: 180,
    maxBackTilt: 0,
    minValgusRatio: 2,
    baselineVelocity: null,
    fatigueDetected: false,
    fatigueAtRep: null,
    reps: [],
    alerts: [],
    lastAngle: null,
    peakSpeed: 0,
  };
}

/**
 * Processes a single frame of live joint angles.
 * Returns { state, completedRep, liveFeedback, phaseChanged }.
 */
export function processPoseFrame(prevState, metrics, exerciseId, timestampMs) {
  const exercise = getExerciseById(exerciseId);
  if (!exercise.backendSupported || !exercise.thresholds || !metrics) {
    return { state: prevState, completedRep: null, liveFeedback: null, phaseChanged: false };
  }

  const angle = metrics.primaryAngle;
  if (angle === null || !Number.isFinite(angle)) {
    return { state: prevState, completedRep: null, liveFeedback: null, phaseChanged: false };
  }

  const { downAngle, upAngle, backTiltWarnDeg, backTiltDangerDeg } = exercise.thresholds;
  const state = { ...prevState };
  let completedRep = null;
  let liveFeedback = null;
  let phaseChanged = false;

  // Check real-time posture cue while moving
  if (metrics.backTilt !== null && metrics.backTilt > backTiltWarnDeg) {
    liveFeedback = {
      type: 'back_tilt',
      severity: metrics.backTilt > backTiltDangerDeg ? 'danger' : 'warning',
      message:
        exerciseId === 'pushup'
          ? 'Keep your hips aligned with your shoulders and ankles.'
          : 'Maintain a taller chest and neutral back posture.',
    };
  } else if (
    exerciseId === 'squat' &&
    metrics.kneeValgusRatio !== null &&
    metrics.kneeValgusRatio < 0.78 &&
    state.phase !== 'ready'
  ) {
    liveFeedback = {
      type: 'knee_valgus',
      severity: 'warning',
      message: 'Keep your knees tracking outward in line with your toes.',
    };
  }

  // Smooth phase state machine
  if (state.phase === 'ready') {
    if (angle < upAngle - 8) {
      state.phase = 'eccentric';
      state.eccentricStartMs = timestampMs;
      state.topY = metrics.trackingY;
      state.bottomY = metrics.trackingY;
      state.minPrimaryAngle = angle;
      state.minKneeAngle = metrics.kneeAngle ?? angle;
      state.maxBackTilt = metrics.backTilt ?? 0;
      state.minValgusRatio = metrics.kneeValgusRatio ?? 2;
      phaseChanged = true;
    }
  } else if (state.phase === 'eccentric') {
    if (angle < state.minPrimaryAngle) {
      state.minPrimaryAngle = angle;
      state.bottomY = metrics.trackingY;
    }
    if (metrics.kneeAngle !== null && metrics.kneeAngle < state.minKneeAngle) {
      state.minKneeAngle = metrics.kneeAngle;
    }
    if (metrics.backTilt !== null && metrics.backTilt > state.maxBackTilt) {
      state.maxBackTilt = metrics.backTilt;
    }
    if (metrics.kneeValgusRatio !== null && metrics.kneeValgusRatio < state.minValgusRatio) {
      state.minValgusRatio = metrics.kneeValgusRatio;
    }

    // Transition into concentric once depth reached and athlete starts ascending
    if (state.minPrimaryAngle <= downAngle && state.lastAngle !== null && angle > state.lastAngle + 3.5) {
      state.phase = 'concentric';
      state.concentricStartMs = timestampMs;
      phaseChanged = true;
    } else if (angle >= upAngle && timestampMs - (state.eccentricStartMs ?? timestampMs) > 450) {
      // Aborted partial movement
      state.phase = 'ready';
      state.eccentricStartMs = null;
      phaseChanged = true;
    }
  } else if (state.phase === 'concentric') {
    if (metrics.kneeAngle !== null && metrics.kneeAngle < state.minKneeAngle) {
      state.minKneeAngle = metrics.kneeAngle;
    }
    if (metrics.backTilt !== null && metrics.backTilt > state.maxBackTilt) {
      state.maxBackTilt = metrics.backTilt;
    }
    if (metrics.kneeValgusRatio !== null && metrics.kneeValgusRatio < state.minValgusRatio) {
      state.minValgusRatio = metrics.kneeValgusRatio;
    }

    if (angle >= upAngle - 4) {
      const concentricSec = Math.max(
        0.25,
        (timestampMs - (state.concentricStartMs ?? timestampMs)) / 1000
      );
      const eccentricSec = Math.max(
        0.25,
        ((state.concentricStartMs ?? timestampMs) - (state.eccentricStartMs ?? timestampMs)) / 1000
      );

      // Estimate concentric vertical displacement in meters using torso length heuristic
      const verticalDeltaNorm =
        state.bottomY !== null && metrics.trackingY !== null
          ? Math.max(0.06, Math.abs(state.bottomY - metrics.trackingY))
          : 0.16;
      const metersPerNorm = ESTIMATED_TORSO_METERS / Math.max(0.18, metrics.torsoScale);
      const estimatedMeters = Math.min(0.95, verticalDeltaNorm * metersPerNorm);
      const velocity = Number(Math.max(0.12, Math.min(2.2, estimatedMeters / concentricSec)).toFixed(2));

      const nextRepNumber = state.repNumber + 1;
      state.repNumber = nextRepNumber;

      // Baseline velocity computed as average of first 2 reps (or rep 1)
      let baselineVelocity = state.baselineVelocity;
      if (nextRepNumber === 1) {
        baselineVelocity = velocity;
      } else if (nextRepNumber === 2) {
        baselineVelocity = Number(((state.reps[0].velocity + velocity) / 2).toFixed(2));
      }
      state.baselineVelocity = baselineVelocity;

      const dropPct =
        baselineVelocity && baselineVelocity > 0
          ? ((baselineVelocity - velocity) / baselineVelocity) * 100
          : 0;

      // Evaluate rep alerts & status strictly matching backend enum values
      let repAlert = null;
      let status = 'safe';
      const roundedTilt = Math.round(state.maxBackTilt);

      if (roundedTilt >= backTiltDangerDeg) {
        status = 'danger';
        repAlert = {
          repNumber: nextRepNumber,
          type: 'back_tilt',
          message: `Elevated torso tilt detected on rep ${nextRepNumber} (${roundedTilt}° estimated).`,
        };
      } else if (dropPct >= FATIGUE_DROP_THRESHOLD_PCT && nextRepNumber >= 3) {
        status = 'warning';
        repAlert = {
          repNumber: nextRepNumber,
          type: 'fatigue_drop',
          message: `Movement velocity dropped ${Math.round(dropPct)}% below baseline on rep ${nextRepNumber}.`,
        };
        if (!state.fatigueDetected) {
          state.fatigueDetected = true;
          state.fatigueAtRep = nextRepNumber;
        }
      } else if (exerciseId === 'squat' && state.minValgusRatio < 0.78) {
        status = 'warning';
        repAlert = {
          repNumber: nextRepNumber,
          type: 'knee_valgus',
          message: `Inward knee tracking estimate noted on rep ${nextRepNumber}.`,
        };
      } else if (roundedTilt >= backTiltWarnDeg) {
        status = 'warning';
        repAlert = {
          repNumber: nextRepNumber,
          type: 'back_tilt',
          message: `Moderate forward torso lean on rep ${nextRepNumber} (${roundedTilt}° estimated).`,
        };
      }

      completedRep = {
        repNumber: nextRepNumber,
        minKneeAngle: Math.round(
          Number.isFinite(state.minKneeAngle) && state.minKneeAngle < 180
            ? state.minKneeAngle
            : state.minPrimaryAngle
        ),
        maxBackTilt: roundedTilt,
        eccentricSec: Number(eccentricSec.toFixed(2)),
        concentricSec: Number(concentricSec.toFixed(2)),
        velocity,
        status,
        alert: repAlert ? repAlert.message : null,
      };

      state.reps = [...state.reps, completedRep];
      if (repAlert) {
        state.alerts = [...state.alerts, repAlert];
      }
      state.peakSpeed = Math.max(state.peakSpeed, velocity);

      // Reset for next rep
      state.phase = 'ready';
      state.eccentricStartMs = null;
      state.concentricStartMs = null;
      state.bottomY = null;
      state.minPrimaryAngle = 180;
      state.minKneeAngle = 180;
      state.maxBackTilt = 0;
      state.minValgusRatio = 2;
      phaseChanged = true;
    }
  }

  state.lastAngle = angle;
  return { state, completedRep, liveFeedback, phaseChanged };
}

/**
 * Computes an application-level risk score estimate (0–100) from real recorded reps.
 * Matches backend riskLevel thresholds: <35 low, 35–64 moderate, >=65 high.
 * Clearly NOT a medical diagnosis.
 */
export function computeSessionRiskScore(reps, fatigueDetected) {
  if (!reps || reps.length === 0) return 0;

  let dangerCount = 0;
  let warningCount = 0;
  reps.forEach((rep) => {
    if (rep.status === 'danger') dangerCount += 1;
    else if (rep.status === 'warning') warningCount += 1;
  });

  const baseScore =
    ((dangerCount * 1.0 + warningCount * 0.5) / reps.length) * 65 + (fatigueDetected ? 22 : 0);
  return Math.min(100, Math.max(0, Math.round(baseScore)));
}

/**
 * Assembles the exact JSON payload expected by POST /api/sessions.
 */
export function buildSessionPayload(trackerState, exerciseId, durationSec) {
  const reps = trackerState.reps || [];
  const riskScore = computeSessionRiskScore(reps, trackerState.fatigueDetected);

  return {
    exercise: exerciseId,
    durationSec: Math.max(1, Math.round(durationSec)),
    totalReps: reps.length,
    baselineVelocity: trackerState.baselineVelocity ?? (reps[0]?.velocity || 0),
    fatigueDetected: Boolean(trackerState.fatigueDetected),
    fatigueAtRep: trackerState.fatigueDetected ? trackerState.fatigueAtRep : null,
    riskScore,
    alerts: trackerState.alerts || [],
    reps,
  };
}
