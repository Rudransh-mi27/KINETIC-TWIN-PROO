/**
 * KinetiQ Pro
 * Fatigue & Sustained Risk Detector
 */

const DEFAULT_CONFIG = {
    fatigueDropThreshold: 40,
    unsafeFramesThreshold: 3,
    slowRepsThreshold: 1
};

export function createFatigueDetector(options = {}) {
    const {
        fatigueDropThreshold,
        unsafeFramesThreshold,
        slowRepsThreshold
    } = { ...DEFAULT_CONFIG, ...options };

    let consecutiveSlowReps = 0;
    let consecutiveUnsafeFrames = 0;
    let lastVelocityDrop = 0;
    let baselineReady = false;

    function updateFrame({ unsafeAngle = false, visibilityOk = true } = {}) {
        // Do not emit or latch false form risks when landmark visibility is poor
        if (!visibilityOk) {
            return getState();
        }

        if (unsafeAngle) {
            consecutiveUnsafeFrames++;
        } else {
            consecutiveUnsafeFrames = 0;
        }

        return getState();
    }

    function completeRep({
        velocityDrop = 0,
        baselineReady: repBaselineReady = true
    } = {}) {
        baselineReady = Boolean(repBaselineReady);
        lastVelocityDrop = Math.max(0, Math.round(velocityDrop));

        if (!baselineReady) {
            return getState();
        }

        if (lastVelocityDrop >= fatigueDropThreshold) {
            consecutiveSlowReps++;
        } else {
            consecutiveSlowReps = 0;
        }

        return getState();
    }

    function getState() {
        const fatigueDetected =
            baselineReady && consecutiveSlowReps >= slowRepsThreshold;
        const formRisk = consecutiveUnsafeFrames >= unsafeFramesThreshold;

        const riskFlags = [];
        if (fatigueDetected) riskFlags.push("FATIGUE_DETECTED");
        if (formRisk) riskFlags.push("FORM_RISK");

        const severity = fatigueDetected && formRisk
            ? "high"
            : fatigueDetected || formRisk
                ? "caution"
                : "normal";

        const message = fatigueDetected
            ? `Velocity dropped ${lastVelocityDrop}% below baseline. Consider resting.`
            : formRisk
                ? "Sustained unsafe posture detected. Reset your form."
                : baselineReady
                    ? "Movement looks good."
                    : "Calibrating baseline speed (complete 3 reps).";

        return {
            fatigueDetected,
            formRisk,
            severity,
            velocityDrop: lastVelocityDrop,
            baselineReady,
            riskFlags,
            message
        };
    }

    function reset() {
        consecutiveSlowReps = 0;
        consecutiveUnsafeFrames = 0;
        lastVelocityDrop = 0;
        baselineReady = false;
        return getState();
    }

    return {
        updateFrame,
        completeRep,
        getState,
        reset
    };
}