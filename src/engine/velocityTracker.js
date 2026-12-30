/**
 * KinetiQ Pro
 * Velocity Tracking Engine (Eccentric / Concentric + Baseline & Fatigue Drop)
 */

const DEFAULT_CONFIG = {
    baselineReps: 3,
    fatigueDropThreshold: 40,
    minDeltaTimeSec: 0.008,
    maxDeltaTimeSec: 0.5,
    maxVelocity: 2.5,
    smoothingAlpha: 0.4
};

function round3(value) {
    return Number(value.toFixed(3));
}

export function createVelocityTracker(options = {}) {
    const {
        baselineReps,
        fatigueDropThreshold,
        minDeltaTimeSec,
        maxDeltaTimeSec,
        maxVelocity,
        smoothingAlpha
    } = { ...DEFAULT_CONFIG, ...options };

    let previousY = null;
    let previousTime = null;

    let currentVelocity = 0;
    let currentPeakVelocity = 0;

    // Per-rep eccentric (lowering) and concentric (lifting) accumulators
    let eccentricSum = 0;
    let eccentricCount = 0;
    let eccentricPeak = 0;
    let lastEccentricAvg = 0;

    let concentricSum = 0;
    let concentricCount = 0;
    let concentricPeak = 0;
    let lastConcentricAvg = 0;

    let repBaselines = [];
    let baselineVelocity = null;
    let lastDropPercent = 0;
    let lastFatigueWarning = false;

    function update(positionY, timestamp = performance.now(), phase = null, bodyScale = null) {
        if (
            typeof positionY !== "number" ||
            !Number.isFinite(positionY)
        ) {
            return getState();
        }

        if (previousY === null || previousTime === null) {
            previousY = positionY;
            previousTime = timestamp;
            return getState();
        }

        const deltaTime = (timestamp - previousTime) / 1000;

        // Ignore ultra-short intervals that blow up division
        if (deltaTime < minDeltaTimeSec) {
            return getState();
        }

        // Reset anchor after long pauses/tab switches to prevent spike velocity
        if (deltaTime > maxDeltaTimeSec) {
            previousY = positionY;
            previousTime = timestamp;
            currentVelocity = 0;
            return getState();
        }

        const hasScale =
            typeof bodyScale === "number" &&
            Number.isFinite(bodyScale) &&
            bodyScale > 0.05;
        const normalizedDelta = hasScale
            ? (positionY - previousY) / bodyScale
            : positionY - previousY;
        const effectiveMaxVelocity = hasScale ? Math.max(maxVelocity, 6.0) : maxVelocity;
        const signedVelocity = normalizedDelta / deltaTime;
        const rawSpeed = Math.min(Math.abs(signedVelocity), effectiveMaxVelocity);

        currentVelocity =
            smoothingAlpha * rawSpeed + (1 - smoothingAlpha) * currentVelocity;

        if (currentVelocity > currentPeakVelocity) {
            currentPeakVelocity = currentVelocity;
        }

        // Infer phase from sign of vertical motion if caller didn't supply phase
        const isEccentric =
            phase === "down" ||
            phase === "descending" ||
            phase === "lowering" ||
            (phase === null && signedVelocity > 0.01);

        const isConcentric =
            phase === "up" ||
            phase === "ascending" ||
            phase === "lifting" ||
            (phase === null && signedVelocity < -0.01);

        if (isEccentric) {
            eccentricSum += currentVelocity;
            eccentricCount++;
            if (currentVelocity > eccentricPeak) eccentricPeak = currentVelocity;
            lastEccentricAvg = eccentricSum / eccentricCount;
        } else if (isConcentric) {
            concentricSum += currentVelocity;
            concentricCount++;
            if (currentVelocity > concentricPeak) concentricPeak = currentVelocity;
            lastConcentricAvg = concentricSum / concentricCount;
        }

        previousY = positionY;
        previousTime = timestamp;

        return getState();
    }

    // Call once after each completed valid repetition
    function completeRep() {
        const repEccentric = eccentricCount > 0 ? eccentricSum / eccentricCount : 0;
        const repConcentric = concentricCount > 0 ? concentricSum / concentricCount : 0;
        // Concentric speed is the primary VBT fatigue indicator; fallback to overall peak
        const repMetric =
            concentricCount > 0
                ? repConcentric
                : currentPeakVelocity;

        const wasBaselineReady = baselineVelocity !== null;
        let fatigueDrop = 0;
        let fatigueWarning = false;

        if (repMetric > 0) {
            if (!wasBaselineReady) {
                repBaselines.push(repMetric);
                if (repBaselines.length === baselineReps) {
                    let sum = 0;
                    for (let i = 0; i < repBaselines.length; i++) {
                        sum += repBaselines[i];
                    }
                    baselineVelocity = sum / baselineReps;
                }
                // Do NOT compare calibration reps against their own baseline
            } else if (baselineVelocity > 0) {
                fatigueDrop = Math.max(
                    0,
                    ((baselineVelocity - repMetric) / baselineVelocity) * 100
                );
                fatigueWarning = fatigueDrop >= fatigueDropThreshold;
            }
        }

        lastEccentricAvg = repEccentric;
        lastConcentricAvg = repConcentric;
        lastDropPercent = Math.round(fatigueDrop);
        lastFatigueWarning = fatigueWarning;

        const result = {
            repVelocity: round3(repMetric),
            eccentric: round3(repEccentric),
            concentric: round3(repConcentric),
            peakVelocity: round3(currentPeakVelocity),
            baselineVelocity:
                baselineVelocity !== null ? round3(baselineVelocity) : null,
            baselineReady: baselineVelocity !== null,
            calibratedReps: repBaselines.length,
            fatigueDrop: lastDropPercent,
            fatigueWarning
        };

        // Reset per-rep accumulators
        currentPeakVelocity = 0;
        eccentricSum = 0;
        eccentricCount = 0;
        eccentricPeak = 0;
        concentricSum = 0;
        concentricCount = 0;
        concentricPeak = 0;

        return result;
    }

    function getState() {
        const current = round3(currentVelocity);
        const eccentric = round3(
            eccentricCount > 0 ? eccentricSum / eccentricCount : lastEccentricAvg
        );
        const concentric = round3(
            concentricCount > 0 ? concentricSum / concentricCount : lastConcentricAvg
        );
        const peak = round3(currentPeakVelocity);
        const baseline = baselineVelocity !== null ? round3(baselineVelocity) : null;

        return {
            current,
            eccentric,
            concentric,
            eccentricPeak: round3(eccentricPeak),
            concentricPeak: round3(concentricPeak),
            peak,
            baseline,
            baselineReady: baselineVelocity !== null,
            calibratedReps: repBaselines.length,
            dropPercent: lastDropPercent,
            fatigueWarning: lastFatigueWarning,
            // Legacy fields kept for existing callers
            velocity: current,
            peakVelocity: peak,
            baselineVelocity: baseline
        };
    }

    function reset() {
        previousY = null;
        previousTime = null;
        currentVelocity = 0;
        currentPeakVelocity = 0;
        eccentricSum = 0;
        eccentricCount = 0;
        eccentricPeak = 0;
        lastEccentricAvg = 0;
        concentricSum = 0;
        concentricCount = 0;
        concentricPeak = 0;
        lastConcentricAvg = 0;
        repBaselines = [];
        baselineVelocity = null;
        lastDropPercent = 0;
        lastFatigueWarning = false;

        return getState();
    }

    return {
        update,
        completeRep,
        getState,
        reset
    };
}