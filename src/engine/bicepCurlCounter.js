export function createBicepCurlCounter() {
    let reps = 0;
    let phase = "ready";
    let reachedTop = false;

    const FLEXED_ANGLE = 65;
    const EXTENDED_ANGLE = 145;

    function update(elbowAngle) {
        if (
            typeof elbowAngle !== "number" ||
            !Number.isFinite(elbowAngle)
        ) {
            return getState();
        }

        // Arm fully extended: starting position
        if (elbowAngle >= EXTENDED_ANGLE) {
            if (reachedTop) {
                reps++;
                reachedTop = false;
            }

            phase = "extended";
        }

        // Arm bending upwards
        else if (elbowAngle <= FLEXED_ANGLE) {
            reachedTop = true;
            phase = "flexed";
        }

        // Arm moving between positions
        else if (reachedTop) {
            phase = "lowering";
        } else {
            phase = "lifting";
        }

        return getState();
    }

    function getState() {
        return {
            reps,
            phase,
            reachedTop
        };
    }

    function reset() {
        reps = 0;
        phase = "ready";
        reachedTop = false;
        return getState();
    }

    return { update, getState, reset };
}