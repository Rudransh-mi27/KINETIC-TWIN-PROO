/**
 * KinetiQ Pro
 * Repetition State Machines (Shared core for Squat, Push-up, Deadlift, Bicep Curl)
 * Transitions: <startPhase> -> down -> bottom -> up -> <startPhase>
 */

const SQUAT_DEFAULTS = {
    startPhase: "standing",
    standingAngle: 158,
    downEnterAngle: 150,
    bottomEnterAngle: 110,
    bottomExitAngle: 118,
    minRomDeg: 45,
    minHoldFrames: 2,
    minRepDurationMs: 250,
    requireStandingStart: true
};

const PUSHUP_DEFAULTS = {
    startPhase: "top",
    standingAngle: 145,
    downEnterAngle: 135,
    bottomEnterAngle: 110,
    bottomExitAngle: 120,
    minRomDeg: 35,
    minHoldFrames: 2,
    minRepDurationMs: 220,
    requireStandingStart: true
};

const DEADLIFT_DEFAULTS = {
    startPhase: "standing",
    standingAngle: 162,
    downEnterAngle: 152,
    bottomEnterAngle: 105,
    bottomExitAngle: 115,
    minRomDeg: 50,
    minHoldFrames: 2,
    minRepDurationMs: 380,
    requireStandingStart: true
};

const BICEP_CURL_DEFAULTS = {
    startPhase: "extended",
    standingAngle: 145,
    downEnterAngle: 135,
    bottomEnterAngle: 75,
    bottomExitAngle: 85,
    minRomDeg: 50,
    minHoldFrames: 2,
    minRepDurationMs: 250,
    requireStandingStart: true
};

/**
 * Shared angle-cycle state machine parameterized per exercise.
 * Designed to catch both slow and fast FULL reps while strictly rejecting:
 *  - half / shallow reps (strict bottomEnterAngle + minRomDeg)
 *  - single-frame teleport glitches (requires entering "down" before "bottom")
 *  - duplicate / bounce counts (hysteresis gap + reachedBottom reset)
 *  - unrealistically fast twitches (minRepDurationMs measured from real descent start)
 *  - entering frame mid-rep (requireStandingStart calibration)
 */
export function createAngleCycleCounter(options = {}) {
    const {
        startPhase,
        standingAngle,
        downEnterAngle,
        bottomEnterAngle,
        bottomExitAngle,
        minRomDeg = 0,
        minHoldFrames,
        minRepDurationMs,
        requireStandingStart
    } = options;

    let reps = 0;
    let phase = startPhase;
    let reachedBottom = false;
    let isCalibrated = !requireStandingStart;

    let startFrames = 0;
    let maxStartAngle = standingAngle;
    let minAngleInRep = null;
    let repStartTime = null;
    let bottomEnterTime = null;
    let bottomExitTime = null;
    let lastRepTiming = null;

    function resetRepTracking(keepStartAngle = standingAngle) {
        reachedBottom = false;
        maxStartAngle = keepStartAngle;
        minAngleInRep = null;
        repStartTime = null;
        bottomEnterTime = null;
        bottomExitTime = null;
    }

    function finalizeIfValid(angle, timestamp) {
        const durationMs =
            repStartTime !== null ? timestamp - repStartTime : minRepDurationMs;
        const rom =
            minAngleInRep !== null ? maxStartAngle - minAngleInRep : 0;

        let justCompletedRep = false;
        if (durationMs >= minRepDurationMs && rom >= minRomDeg) {
            reps += 1;
            justCompletedRep = true;
            lastRepTiming = {
                totalMs: Math.round(durationMs),
                eccentricMs:
                    repStartTime !== null && bottomEnterTime !== null
                        ? Math.round(Math.max(0, bottomEnterTime - repStartTime))
                        : null,
                concentricMs:
                    bottomExitTime !== null
                        ? Math.round(Math.max(0, timestamp - bottomExitTime))
                        : null,
                romDeg: Math.round(rom),
                minAngle:
                    minAngleInRep !== null ? Number(minAngleInRep.toFixed(1)) : null
            };
        }

        phase = startPhase;
        startFrames = 0;
        resetRepTracking(angle);
        return justCompletedRep;
    }

    function update(angle, timestamp = performance.now()) {
        let justCompletedRep = false;

        if (typeof angle !== "number" || !Number.isFinite(angle)) {
            return { ...getState(), justCompletedRep };
        }

        // Wait until user establishes the extended starting position before counting
        if (!isCalibrated) {
            if (angle >= standingAngle) {
                startFrames++;
                if (startFrames >= minHoldFrames) {
                    isCalibrated = true;
                    phase = startPhase;
                    startFrames = 0;
                    resetRepTracking(angle);
                }
            } else {
                startFrames = 0;
            }
            return { ...getState(), justCompletedRep };
        }

        if (phase === startPhase) {
            if (angle > maxStartAngle) {
                maxStartAngle = angle;
            }
            // Start tracking immediately on crossing downEnterAngle so fast reps never lose frame 1
            if (angle <= downEnterAngle) {
                phase = "down";
                reachedBottom = false;
                repStartTime = timestamp;
                minAngleInRep = angle;
                bottomEnterTime = null;
                bottomExitTime = null;
            }
        } else if (phase === "down") {
            if (minAngleInRep === null || angle < minAngleInRep) {
                minAngleInRep = angle;
            }

            // Require strict depth after already being in "down" (blocks single-frame spike from top)
            if (angle <= bottomEnterAngle) {
                phase = "bottom";
                reachedBottom = true;
                bottomEnterTime = timestamp;
            } else if (angle >= standingAngle) {
                // Aborted / half rep — never reached full depth, reset without counting
                phase = startPhase;
                resetRepTracking(angle);
            }
        } else if (phase === "bottom") {
            if (minAngleInRep === null || angle < minAngleInRep) {
                minAngleInRep = angle;
            }

            // Handle ultra-fast bounce jumping directly from bottom past lockout in one frame
            if (angle >= standingAngle && reachedBottom) {
                bottomExitTime = bottomEnterTime ?? timestamp;
                justCompletedRep = finalizeIfValid(angle, timestamp);
            } else if (angle >= bottomExitAngle) {
                phase = "up";
                bottomExitTime = timestamp;
            }
        } else if (phase === "up") {
            if (angle >= standingAngle && reachedBottom) {
                justCompletedRep = finalizeIfValid(angle, timestamp);
            } else if (angle <= bottomEnterAngle) {
                // Dropped back down before finishing lockout
                phase = "bottom";
                bottomExitTime = null;
                if (minAngleInRep === null || angle < minAngleInRep) {
                    minAngleInRep = angle;
                }
            }
        } else {
            phase = startPhase;
            resetRepTracking(standingAngle);
        }

        return { ...getState(), justCompletedRep };
    }

    function getState() {
        return {
            reps,
            phase,
            reachedBottom,
            calibrated: isCalibrated,
            lastRepTiming
        };
    }

    function reset() {
        reps = 0;
        phase = startPhase;
        isCalibrated = !requireStandingStart;
        startFrames = 0;
        lastRepTiming = null;
        resetRepTracking(standingAngle);
        return getState();
    }

    return { update, getState, reset };
}

// Squat counter (knee angle: standing -> down -> bottom -> up -> standing)
export function createRepCounter(options = {}) {
    return createAngleCycleCounter({ ...SQUAT_DEFAULTS, ...options });
}

// Push-up counter (elbow angle: top -> down -> bottom -> up -> top)
export function createPushupCounter(options = {}) {
    return createAngleCycleCounter({ ...PUSHUP_DEFAULTS, ...options });
}

// Deadlift counter (hip angle: standing -> down -> bottom -> up -> standing)
export function createDeadliftCounter(options = {}) {
    return createAngleCycleCounter({ ...DEADLIFT_DEFAULTS, ...options });
}

// Bicep curl counter (elbow angle: extended -> down -> bottom -> up -> extended)
export function createBicepCurlCounter(options = {}) {
    const counter = createAngleCycleCounter({ ...BICEP_CURL_DEFAULTS, ...options });

    function withAlias(state) {
        return {
            ...state,
            reachedTop: state.reachedBottom
        };
    }

    return {
        update(elbowAngle, timestamp = performance.now()) {
            return withAlias(counter.update(elbowAngle, timestamp));
        },
        getState() {
            return withAlias(counter.getState());
        },
        reset() {
            return withAlias(counter.reset());
        }
    };
}