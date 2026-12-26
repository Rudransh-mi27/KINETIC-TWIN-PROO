/**
 * KinetiQ Pro
 * Session Recorder & Backend Payload Builder
 *
 * Bridges Member 1's per-frame live output into Member 3's
 * POST /api/sessions WorkoutSession schema (Rudransh-mi27/kineticTwin-Pro).
 */

const ALERT_TYPE_MAP = Object.freeze({
    EXCESSIVE_TORSO_LEAN: "back_tilt",
    KNEE_VALGUS: "knee_valgus",
    FATIGUE_DETECTED: "fatigue_drop"
});

const ALERT_MESSAGES = Object.freeze({
    back_tilt: "Excessive forward torso lean detected.",
    knee_valgus: "Inward knee collapse (valgus) detected.",
    fatigue_drop: "Movement velocity dropped 40%+ below baseline."
});

const SEVERITY_TO_STATUS = Object.freeze({
    normal: "safe",
    caution: "warning",
    high: "danger"
});

function round2(value) {
    return typeof value === "number" && Number.isFinite(value)
        ? Number(value.toFixed(2))
        : 0;
}

function round3(value) {
    return typeof value === "number" && Number.isFinite(value)
        ? Number(value.toFixed(3))
        : 0;
}

export function createSessionRecorder({ exercise = "squat" } = {}) {
    let activeExercise = exercise;
    let startedAt = null;
    let lastTimestamp = null;

    let reps = [];
    let alerts = [];
    let alertKeys = new Set();

    let baselineVelocity = null;
    let maxVelocityDrop = 0;
    let fatigueDetected = false;
    let fatigueAtRep = null;

    function recordFrame(frame) {
        if (!frame || !frame.meta) return;

        const ts = frame.meta.timestamp ?? performance.now();
        if (startedAt === null) {
            startedAt = ts;
        }
        lastTimestamp = ts;

        if (frame.meta.exercise) {
            activeExercise = frame.meta.exercise;
        }

        if (frame.velocity?.baselineReady && frame.velocity.baseline > 0) {
            baselineVelocity = frame.velocity.baseline;
        }

        const completed = frame.meta.completedRep;
        if (!completed) return;

        const repNumber = completed.repNumber ?? frame.reps;
        if (reps.some(r => r.repNumber === repNumber)) return;

        const repFlags = Array.isArray(completed.riskFlags)
            ? completed.riskFlags
            : frame.riskFlags ?? [];

        const mappedTypes = [];
        for (let i = 0; i < repFlags.length; i++) {
            const mapped = ALERT_TYPE_MAP[repFlags[i]];
            if (!mapped) continue;

            if (!mappedTypes.includes(mapped)) {
                mappedTypes.push(mapped);
            }

            const key = `${repNumber}:${mapped}`;
            if (!alertKeys.has(key)) {
                alertKeys.add(key);
                alerts.push({
                    repNumber,
                    type: mapped,
                    message:
                        mapped === "fatigue_drop"
                            ? `Velocity dropped ${completed.fatigueDrop ?? 0}% below baseline.`
                            : ALERT_MESSAGES[mapped]
                });
            }
        }

        const isFatiguedRep =
            Boolean(completed.fatigueWarning) ||
            Boolean(frame.meta.fatigueDetected);

        if (isFatiguedRep) {
            fatigueDetected = true;
            if (fatigueAtRep === null) {
                fatigueAtRep = repNumber;
            }
        }

        if ((completed.fatigueDrop ?? 0) > maxVelocityDrop) {
            maxVelocityDrop = completed.fatigueDrop;
        }

        const status =
            mappedTypes.includes("knee_valgus") && isFatiguedRep
                ? "danger"
                : SEVERITY_TO_STATUS[completed.severity] ??
                  (mappedTypes.length > 0 ? "warning" : "safe");

        const repAlert =
            mappedTypes.length > 0
                ? mappedTypes.map(t => ALERT_MESSAGES[t]).join(" ")
                : repFlags.length > 0 && Array.isArray(completed.feedback)
                    ? completed.feedback.join(" ")
                    : null;

        const repVelocity = round3(
            completed.repVelocity > 0
                ? completed.repVelocity
                : completed.peakVelocity ?? 0
        );

        reps.push({
            repNumber,
            minKneeAngle:
                activeExercise === "squat" && completed.minAngle !== null
                    ? completed.minAngle
                    : undefined,
            maxBackTilt:
                completed.maxBackTilt !== null ? completed.maxBackTilt : undefined,
            eccentricSec: round2((completed.eccentricMs ?? 0) / 1000),
            concentricSec: round2((completed.concentricMs ?? 0) / 1000),
            velocity: repVelocity,
            status,
            alert: repAlert || null
        });
    }

    function computeRiskScore() {
        if (reps.length === 0) return 0;

        // Up to 45 points from velocity drop (40% drop ≈ 36 pts)
        const fatiguePts = Math.min(45, Math.max(0, maxVelocityDrop * 0.9));

        // Up to 35 points from unique form alerts
        let formPts = 0;
        for (let i = 0; i < alerts.length; i++) {
            if (alerts[i].type === "knee_valgus") formPts += 12;
            else if (alerts[i].type === "back_tilt") formPts += 10;
        }
        formPts = Math.min(35, formPts);

        // Up to 20 points from ratio of warning/danger reps
        let flaggedReps = 0;
        for (let i = 0; i < reps.length; i++) {
            if (reps[i].status !== "safe") flaggedReps++;
        }
        const ratioPts = (flaggedReps / reps.length) * 20;

        return Math.min(100, Math.round(fatiguePts + formPts + ratioPts));
    }

    function buildPayload() {
        const durationSec =
            startedAt !== null && lastTimestamp !== null && lastTimestamp >= startedAt
                ? Math.max(1, Math.round((lastTimestamp - startedAt) / 1000))
                : 0;

        // Fallback prevents MongoDB ValidationError when < 3 reps were completed
        let safeBaseline = baselineVelocity;
        if (!(safeBaseline > 0)) {
            const validVelocities = reps
                .map(r => r.velocity)
                .filter(v => v > 0);
            safeBaseline =
                validVelocities.length > 0
                    ? round3(
                        validVelocities.reduce((sum, v) => sum + v, 0) /
                        validVelocities.length
                    )
                    : 0;
        }

        return {
            exercise: activeExercise,
            durationSec,
            totalReps: reps.length,
            baselineVelocity: round3(safeBaseline),
            fatigueDetected,
            fatigueAtRep,
            riskScore: computeRiskScore(),
            alerts: alerts.map(a => ({ ...a })),
            reps: reps.map(r => ({ ...r }))
        };
    }

    function getRepCount() {
        return reps.length;
    }

    function reset(nextExercise = activeExercise) {
        activeExercise = nextExercise;
        startedAt = null;
        lastTimestamp = null;
        reps = [];
        alerts = [];
        alertKeys = new Set();
        baselineVelocity = null;
        maxVelocityDrop = 0;
        fatigueDetected = false;
        fatigueAtRep = null;
    }

    return {
        recordFrame,
        buildPayload,
        getRepCount,
        reset
    };
}
