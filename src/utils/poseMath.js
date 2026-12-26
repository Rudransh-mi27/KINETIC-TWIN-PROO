/**
 * Pure JavaScript geometry & landmark math utilities for MediaPipe Pose (33 landmarks).
 * Uses Math.atan2 for accurate 2D joint-angle calculations in normalized screen space.
 */

// Standard MediaPipe Pose 33-landmark indices
export const LANDMARKS = {
  NOSE: 0,
  LEFT_SHOULDER: 11,
  RIGHT_SHOULDER: 12,
  LEFT_ELBOW: 13,
  RIGHT_ELBOW: 14,
  LEFT_WRIST: 15,
  RIGHT_WRIST: 16,
  LEFT_HIP: 23,
  RIGHT_HIP: 24,
  LEFT_KNEE: 25,
  RIGHT_KNEE: 26,
  LEFT_ANKLE: 27,
  RIGHT_ANKLE: 28,
  LEFT_HEEL: 29,
  RIGHT_HEEL: 30,
  LEFT_FOOT_INDEX: 31,
  RIGHT_FOOT_INDEX: 32,
};

// Skeleton edges for clean canvas rendering
export const POSE_CONNECTIONS = [
  // Torso
  [11, 12],
  [11, 23],
  [12, 24],
  [23, 24],
  // Left arm
  [11, 13],
  [13, 15],
  // Right arm
  [12, 14],
  [14, 16],
  // Left leg
  [23, 25],
  [25, 27],
  [27, 29],
  [27, 31],
  // Right leg
  [24, 26],
  [26, 28],
  [28, 30],
  [28, 32],
];

/**
 * Calculates the interior angle (0–180°) at vertex `b` formed by points a-b-c
 * using Math.atan2. Returns null if any landmark is missing or low visibility.
 */
export function calculateAngle(a, b, c, minVisibility = 0.45) {
  if (!a || !b || !c) return null;
  if (
    (a.visibility ?? 1) < minVisibility ||
    (b.visibility ?? 1) < minVisibility ||
    (c.visibility ?? 1) < minVisibility
  ) {
    return null;
  }

  const radians =
    Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(a.y - b.y, a.x - b.x);
  let angle = Math.abs((radians * 180) / Math.PI);
  if (angle > 180) {
    angle = 360 - angle;
  }
  return angle;
}

/**
 * Calculates the angle of a segment (from `bottom` to `top`) relative to vertical axis.
 * Returns degrees from upright vertical (0° = perfectly vertical).
 */
export function calculateTiltFromVertical(bottom, top, minVisibility = 0.45) {
  if (!bottom || !top) return null;
  if (
    (bottom.visibility ?? 1) < minVisibility ||
    (top.visibility ?? 1) < minVisibility
  ) {
    return null;
  }

  const dx = Math.abs(top.x - bottom.x);
  const dy = Math.abs(bottom.y - top.y);
  const radians = Math.atan2(dx, Math.max(dy, 0.0001));
  return (radians * 180) / Math.PI;
}

/**
 * Estimates torso horizontal line deviation (for plank/push-up alignment).
 * 0° means shoulder-hip-ankle are collinear.
 */
export function calculateLineDeviation(shoulder, hip, ankle) {
  const angle = calculateAngle(shoulder, hip, ankle, 0.35);
  if (angle === null) return null;
  return Math.max(0, 180 - angle);
}

/**
 * Selects the side of the body with stronger average landmark visibility.
 */
export function getPreferredSide(landmarks) {
  if (!landmarks || landmarks.length < 29) return null;
  const leftVis =
    ((landmarks[LANDMARKS.LEFT_SHOULDER]?.visibility ?? 0) +
      (landmarks[LANDMARKS.LEFT_HIP]?.visibility ?? 0) +
      (landmarks[LANDMARKS.LEFT_KNEE]?.visibility ?? 0) +
      (landmarks[LANDMARKS.LEFT_ANKLE]?.visibility ?? 0)) /
    4;
  const rightVis =
    ((landmarks[LANDMARKS.RIGHT_SHOULDER]?.visibility ?? 0) +
      (landmarks[LANDMARKS.RIGHT_HIP]?.visibility ?? 0) +
      (landmarks[LANDMARKS.RIGHT_KNEE]?.visibility ?? 0) +
      (landmarks[LANDMARKS.RIGHT_ANKLE]?.visibility ?? 0)) /
    4;

  return leftVis >= rightVis ? 'left' : 'right';
}

/**
 * Computes a simple 2D frontal knee valgus ratio proxy (knee width / ankle width).
 * Values significantly below 0.78 suggest inward knee cave relative to stance width.
 * NOTE: 2D webcam estimation only — not a medically validated measurement.
 */
export function calculateKneeValgusRatio(landmarks) {
  const lKnee = landmarks[LANDMARKS.LEFT_KNEE];
  const rKnee = landmarks[LANDMARKS.RIGHT_KNEE];
  const lAnkle = landmarks[LANDMARKS.LEFT_ANKLE];
  const rAnkle = landmarks[LANDMARKS.RIGHT_ANKLE];
  if (!lKnee || !rKnee || !lAnkle || !rAnkle) return null;

  const minVis = 0.5;
  if (
    (lKnee.visibility ?? 0) < minVis ||
    (rKnee.visibility ?? 0) < minVis ||
    (lAnkle.visibility ?? 0) < minVis ||
    (rAnkle.visibility ?? 0) < minVis
  ) {
    return null;
  }

  const ankleWidth = Math.abs(lAnkle.x - rAnkle.x);
  if (ankleWidth < 0.08) {
    // Likely side profile camera angle — ratio isn't meaningful
    return null;
  }
  const kneeWidth = Math.abs(lKnee.x - rKnee.x);
  return kneeWidth / ankleWidth;
}

/**
 * Extracts live joint metrics from the current MediaPipe 33-landmark array.
 */
export function extractLiveAngles(landmarks, exerciseId) {
  if (!landmarks || landmarks.length < 29) return null;

  const side = getPreferredSide(landmarks);
  const idx =
    side === 'left'
      ? {
          shoulder: LANDMARKS.LEFT_SHOULDER,
          elbow: LANDMARKS.LEFT_ELBOW,
          wrist: LANDMARKS.LEFT_WRIST,
          hip: LANDMARKS.LEFT_HIP,
          knee: LANDMARKS.LEFT_KNEE,
          ankle: LANDMARKS.LEFT_ANKLE,
        }
      : {
          shoulder: LANDMARKS.RIGHT_SHOULDER,
          elbow: LANDMARKS.RIGHT_ELBOW,
          wrist: LANDMARKS.RIGHT_WRIST,
          hip: LANDMARKS.RIGHT_HIP,
          knee: LANDMARKS.RIGHT_KNEE,
          ankle: LANDMARKS.RIGHT_ANKLE,
        };

  const shoulder = landmarks[idx.shoulder];
  const elbow = landmarks[idx.elbow];
  const wrist = landmarks[idx.wrist];
  const hip = landmarks[idx.hip];
  const knee = landmarks[idx.knee];
  const ankle = landmarks[idx.ankle];

  const kneeAngle = calculateAngle(hip, knee, ankle);
  const hipAngle = calculateAngle(shoulder, hip, knee);
  const elbowAngle = calculateAngle(shoulder, elbow, wrist);
  const backTilt =
    exerciseId === 'pushup'
      ? calculateLineDeviation(shoulder, hip, ankle)
      : calculateTiltFromVertical(hip, shoulder);
  const kneeValgusRatio = calculateKneeValgusRatio(landmarks);

  let primaryAngle = kneeAngle;
  let primaryLabel = 'Knee Angle';
  let trackingPoint = hip;

  if (exerciseId === 'pushup') {
    primaryAngle = elbowAngle;
    primaryLabel = 'Elbow Angle';
    trackingPoint = shoulder;
  } else if (exerciseId === 'bicepCurl') {
    primaryAngle = elbowAngle;
    primaryLabel = 'Elbow Angle';
    trackingPoint = wrist;
  } else if (exerciseId === 'deadlift') {
    primaryAngle = hipAngle;
    primaryLabel = 'Hip Hinge';
    trackingPoint = shoulder;
  }

  return {
    side,
    primaryAngle,
    primaryLabel,
    kneeAngle,
    hipAngle,
    elbowAngle,
    backTilt,
    kneeValgusRatio,
    trackingY: trackingPoint?.y ?? null,
    torsoScale:
      shoulder && hip
        ? Math.max(0.15, Math.hypot(shoulder.x - hip.x, shoulder.y - hip.y))
        : 0.28,
  };
}
