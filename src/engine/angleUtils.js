/**
 * KinetiQ Pro
 * Joint Angle Calculation Engine
 */

const RAD_TO_DEG = 180 / Math.PI;
const DEFAULT_MIN_VISIBILITY = 0.5;
const MIN_VECTOR_LENGTH_SQ = 1e-8;

export function isLandmarkValid(point, minVisibility = DEFAULT_MIN_VISIBILITY) {
    if (!point) return false;
    const { x, y, visibility = 1 } = point;
    return (
        Number.isFinite(x) &&
        Number.isFinite(y) &&
        visibility >= minVisibility
    );
}

// Calculate 2D joint angle (in degrees, [0, 180]) at vertex b using Math.atan2.
// Passing aspectRatio (videoWidth / videoHeight) corrects 16:9 horizontal stretch.
export function calculateAngle(
    a,
    b,
    c,
    minVisibility = DEFAULT_MIN_VISIBILITY,
    aspectRatio = 1
) {
    if (
        !isLandmarkValid(a, minVisibility) ||
        !isLandmarkValid(b, minVisibility) ||
        !isLandmarkValid(c, minVisibility)
    ) {
        return null;
    }

    const v1x = (a.x - b.x) * aspectRatio;
    const v1y = a.y - b.y;
    const v2x = (c.x - b.x) * aspectRatio;
    const v2y = c.y - b.y;

    // Guard against coincident landmarks producing unstable atan2(0, 0)
    if (
        v1x * v1x + v1y * v1y < MIN_VECTOR_LENGTH_SQ ||
        v2x * v2x + v2y * v2y < MIN_VECTOR_LENGTH_SQ
    ) {
        return null;
    }

    let angle = Math.abs(
        (Math.atan2(v2y, v2x) - Math.atan2(v1y, v1x)) * RAD_TO_DEG
    );

    if (angle > 180) {
        angle = 360 - angle;
    }

    return angle;
}

function hasValid3DCoords(point) {
    return (
        Boolean(point) &&
        Number.isFinite(point.x) &&
        Number.isFinite(point.y) &&
        Number.isFinite(point.z)
    );
}

/**
 * Calculate 3D joint angle (in degrees, [0, 180]) at vertex b using dot product.
 * Optionally accepts corresponding 2D landmarks (visA, visB, visC) for reliable
 * visibility gating when `a, b, c` are MediaPipe worldLandmarks.
 */
export function calculateAngle3D(
    a,
    b,
    c,
    minVisibility = DEFAULT_MIN_VISIBILITY,
    visA = null,
    visB = null,
    visC = null
) {
    const checkA = visA ?? a;
    const checkB = visB ?? b;
    const checkC = visC ?? c;

    if (
        !isLandmarkValid(checkA, minVisibility) ||
        !isLandmarkValid(checkB, minVisibility) ||
        !isLandmarkValid(checkC, minVisibility)
    ) {
        return null;
    }

    if (!hasValid3DCoords(a) || !hasValid3DCoords(b) || !hasValid3DCoords(c)) {
        return null;
    }

    const v1x = a.x - b.x;
    const v1y = a.y - b.y;
    const v1z = a.z - b.z;
    const v2x = c.x - b.x;
    const v2y = c.y - b.y;
    const v2z = c.z - b.z;

    const mag1Sq = v1x * v1x + v1y * v1y + v1z * v1z;
    const mag2Sq = v2x * v2x + v2y * v2y + v2z * v2z;

    if (mag1Sq < MIN_VECTOR_LENGTH_SQ || mag2Sq < MIN_VECTOR_LENGTH_SQ) {
        return null;
    }

    const dot = v1x * v2x + v1y * v2y + v1z * v2z;
    const cosTheta = Math.max(-1, Math.min(1, dot / Math.sqrt(mag1Sq * mag2Sq)));
    return Math.acos(cosTheta) * RAD_TO_DEG;
}

/**
 * Combine left and right joint angles into one representative value.
 * When preferDominant is true, favors the clearly more visible side so an
 * occluded far limb cannot corrupt the angle in side/angled views.
 */
export function selectBilateralAngle(
    left,
    right,
    leftVis = 1,
    rightVis = 1,
    preferDominant = false
) {
    if (left !== null && right !== null) {
        if (preferDominant) {
            if (leftVis - rightVis >= 0.12) return left;
            if (rightVis - leftVis >= 0.12) return right;
        }
        return (left + right) * 0.5;
    }
    return left ?? right;
}

// Calculate knee angle (hip - knee - ankle)
export function calculateKneeAngle(hip, knee, ankle, minVisibility = DEFAULT_MIN_VISIBILITY) {
    return calculateAngle(hip, knee, ankle, minVisibility);
}

// Calculate elbow angle (shoulder - elbow - wrist)
export function calculateElbowAngle(shoulder, elbow, wrist, minVisibility = DEFAULT_MIN_VISIBILITY) {
    return calculateAngle(shoulder, elbow, wrist, minVisibility);
}

// Calculate shoulder angle (hip - shoulder - elbow)
export function calculateShoulderAngle(hip, shoulder, elbow, minVisibility = DEFAULT_MIN_VISIBILITY) {
    return calculateAngle(hip, shoulder, elbow, minVisibility);
}

// Calculate hip angle (shoulder - hip - knee)
export function calculateHipAngle(shoulder, hip, knee, minVisibility = DEFAULT_MIN_VISIBILITY) {
    return calculateAngle(shoulder, hip, knee, minVisibility);
}

/**
 * Calculate torso/back tilt angle from vertical (0° = completely upright).
 * Supports bilateral midpoints (preferred) or single-side shoulder/hip pair.
 */
export function calculateBackTilt(
    leftShoulder,
    rightShoulder,
    leftHip,
    rightHip,
    minVisibility = DEFAULT_MIN_VISIBILITY,
    aspectRatio = 1
) {
    const leftValid =
        isLandmarkValid(leftShoulder, minVisibility) &&
        isLandmarkValid(leftHip, minVisibility);
    const rightValid =
        isLandmarkValid(rightShoulder, minVisibility) &&
        isLandmarkValid(rightHip, minVisibility);

    if (!leftValid && !rightValid) return null;

    let shoulderX, shoulderY, hipX, hipY;

    if (leftValid && rightValid) {
        shoulderX = (leftShoulder.x + rightShoulder.x) * 0.5;
        shoulderY = (leftShoulder.y + rightShoulder.y) * 0.5;
        hipX = (leftHip.x + rightHip.x) * 0.5;
        hipY = (leftHip.y + rightHip.y) * 0.5;
    } else if (leftValid) {
        shoulderX = leftShoulder.x;
        shoulderY = leftShoulder.y;
        hipX = leftHip.x;
        hipY = leftHip.y;
    } else {
        shoulderX = rightShoulder.x;
        shoulderY = rightShoulder.y;
        hipX = rightHip.x;
        hipY = rightHip.y;
    }

    const dx = (shoulderX - hipX) * aspectRatio;
    const dy = hipY - shoulderY;

    if (dx * dx + dy * dy < MIN_VECTOR_LENGTH_SQ) {
        return null;
    }

    return Math.abs(Math.atan2(dx, dy) * RAD_TO_DEG);
}

/**
 * Compute bilateral joint angle returning left, right, and smart average.
 * When preferDominant is true (e.g., side-view push-ups), favors the clearly
 * more visible side so an occluded far arm/leg cannot corrupt the angle.
 */
export function calculateBilateralAngle(
    leftA,
    leftB,
    leftC,
    rightA,
    rightB,
    rightC,
    minVisibility = DEFAULT_MIN_VISIBILITY,
    aspectRatio = 1,
    preferDominant = false
) {
    const left = calculateAngle(leftA, leftB, leftC, minVisibility, aspectRatio);
    const right = calculateAngle(rightA, rightB, rightC, minVisibility, aspectRatio);

    const leftVis =
        left !== null
            ? ((leftA.visibility ?? 1) + (leftB.visibility ?? 1) + (leftC.visibility ?? 1)) / 3
            : 0;
    const rightVis =
        right !== null
            ? ((rightA.visibility ?? 1) + (rightB.visibility ?? 1) + (rightC.visibility ?? 1)) / 3
            : 0;

    return {
        left,
        right,
        avg: selectBilateralAngle(left, right, leftVis, rightVis, preferDominant)
    };
}

/**
 * Exponential Moving Average (EMA) smoother to suppress single-frame jitter.
 * Higher alpha = more responsive; lower alpha = smoother.
 */
export function createAngleSmoother(alpha = 0.35) {
    let smoothed = null;

    function update(value) {
        if (typeof value !== "number" || !Number.isFinite(value)) {
            return smoothed;
        }
        smoothed = smoothed === null ? value : alpha * value + (1 - alpha) * smoothed;
        return smoothed;
    }

    function reset() {
        smoothed = null;
    }

    return { update, reset };
}

/**
 * Adaptive velocity-aware EMA smoother with optional glitch spike clamping.
 * - Slow/idle motion: lower alpha (smooth, jitter-free).
 * - Fast motion: higher alpha (near-zero lag so fast rep bottoms are never missed).
 * - Unrealistic single-frame jumps (> maxDegPerSec) are clamped to prevent fake reps.
 */
export function createAdaptiveAngleSmoother({
    minAlpha = 0.35,
    maxAlpha = 0.85,
    slowDeltaDeg = 6,
    fastDeltaDeg = 22,
    maxDegPerSec = 600
} = {}) {
    let smoothed = null;
    let lastTimestamp = null;

    function update(value, timestamp = null) {
        if (typeof value !== "number" || !Number.isFinite(value)) {
            return smoothed;
        }

        if (smoothed === null) {
            smoothed = value;
            lastTimestamp = timestamp;
            return smoothed;
        }

        let target = value;
        const delta = value - smoothed;
        const absDelta = Math.abs(delta);

        // Clamp physically impossible single-frame tracking glitches
        if (
            maxDegPerSec > 0 &&
            typeof timestamp === "number" &&
            typeof lastTimestamp === "number" &&
            timestamp > lastTimestamp
        ) {
            const dtSec = Math.min((timestamp - lastTimestamp) / 1000, 0.25);
            const maxStep = maxDegPerSec * dtSec;
            if (dtSec > 0.004 && absDelta > maxStep) {
                target = smoothed + Math.sign(delta) * maxStep;
            }
        }

        const clampedAbsDelta = Math.abs(target - smoothed);
        let alpha = minAlpha;
        if (clampedAbsDelta >= fastDeltaDeg) {
            alpha = maxAlpha;
        } else if (clampedAbsDelta > slowDeltaDeg) {
            const t = (clampedAbsDelta - slowDeltaDeg) / (fastDeltaDeg - slowDeltaDeg);
            alpha = minAlpha + t * (maxAlpha - minAlpha);
        }

        smoothed = alpha * target + (1 - alpha) * smoothed;
        lastTimestamp = timestamp;
        return smoothed;
    }

    function reset() {
        smoothed = null;
        lastTimestamp = null;
    }

    return { update, reset };
}

function smoothingFactor(dtSec, cutoffHz) {
    const r = 2 * Math.PI * cutoffHz * dtSec;
    return r / (r + 1);
}

/**
 * One-Euro Filter for variable-FPS angle smoothing with optional glitch clamping.
 * - Slow/idle motion: low cutoff suppresses jitter smoothly.
 * - Fast motion: cutoff scales with velocity for minimal lag.
 */
export function createOneEuroFilter({
    minCutoff = 1.0,
    beta = 0.04,
    dCutoff = 1.0,
    maxDegPerSec = 1100
} = {}) {
    let prevValue = null;
    let prevDeriv = 0;
    let prevTimestamp = null;

    function update(value, timestamp = null) {
        if (typeof value !== "number" || !Number.isFinite(value)) {
            return prevValue;
        }

        if (prevValue === null) {
            prevValue = value;
            prevDeriv = 0;
            prevTimestamp = timestamp;
            return prevValue;
        }

        let dtSec = 1 / 30;
        if (
            typeof timestamp === "number" &&
            typeof prevTimestamp === "number" &&
            timestamp > prevTimestamp
        ) {
            dtSec = Math.min(Math.max((timestamp - prevTimestamp) / 1000, 1 / 240), 0.25);
        }

        let target = value;
        if (maxDegPerSec > 0 && dtSec > 0.004) {
            const delta = value - prevValue;
            const maxStep = maxDegPerSec * dtSec;
            if (Math.abs(delta) > maxStep) {
                target = prevValue + Math.sign(delta) * maxStep;
            }
        }

        const rawDeriv = (target - prevValue) / dtSec;
        const aDeriv = smoothingFactor(dtSec, dCutoff);
        const smoothedDeriv = aDeriv * rawDeriv + (1 - aDeriv) * prevDeriv;

        const cutoff = minCutoff + beta * Math.abs(smoothedDeriv);
        const aValue = smoothingFactor(dtSec, cutoff);
        const smoothedValue = aValue * target + (1 - aValue) * prevValue;

        prevValue = smoothedValue;
        prevDeriv = smoothedDeriv;
        prevTimestamp = timestamp;
        return smoothedValue;
    }

    function reset() {
        prevValue = null;
        prevDeriv = 0;
        prevTimestamp = null;
    }

    return { update, reset };
}