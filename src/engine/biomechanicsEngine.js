/**
 * KinetiQ Pro
 * Unified Computer Vision & Biomechanics Engine Orchestrator
 *
 * Exposes one clean, consistent contract per processed frame:
 * {
 *   landmarks: { count, visibleCount, avgVisibility, named, raw, world },
 *   angles:    { knee, leftKnee, rightKnee, elbow, leftElbow, rightElbow, backTilt, shoulder },
 *   reps:      number,
 *   phase:     "standing" | "down" | "bottom" | "up" | ...,
 *   velocity:  { current, eccentric, concentric, peak, baseline, baselineReady, dropPercent, fatigueWarning },
 *   riskFlags: string[],
 *   meta:      { exercise, timestamp, trackingOk, view, kneeWidthRatio, fatigueDetected, formRisk, severity, message, feedback, calibrated, lastRepTiming }
 * }
 */

import {
    calculateAngle,
    calculateAngle3D,
    calculateBackTilt,
    createOneEuroFilter,
    selectBilateralAngle
} from "./angleUtils";
import { createFatigueDetector } from "./fatigueDetector";
import { createFormAnalyzer } from "./formAnalyzer";
import {
    EXPECTED_LANDMARK_COUNT,
    LANDMARK_INDEX,
    formatLandmarks,
    getLandmarkVisibilitySummary
} from "./poseDetector";
import {
    createBicepCurlCounter,
    createDeadliftCounter,
    createPushupCounter,
    createRepCounter
} from "./repCounter";
import { createSessionRecorder } from "./sessionRecorder";
import { createVelocityTracker } from "./velocityTracker";

const SUPPORTED_EXERCISES = new Set(["squat", "pushup", "deadlift", "bicep_curl"]);

function round1(value) {
    return typeof value === "number" && Number.isFinite(value)
        ? Number(value.toFixed(1))
        : null;
}

function getVisibleMidY(a, b, minVisibility) {
    const aOk = a && Number.isFinite(a.y) && (a.visibility ?? 1) >= minVisibility;
    const bOk = b && Number.isFinite(b.y) && (b.visibility ?? 1) >= minVisibility;
    if (aOk && bOk) return (a.y + b.y) * 0.5;
    if (aOk) return a.y;
    if (bOk) return b.y;
    return null;
}

function getVisibleTorsoLength(lShoulder, rShoulder, lHip, rHip, minVisibility, aspectRatio) {
    const leftOk =
        lShoulder && lHip &&
        Number.isFinite(lShoulder.x) && Number.isFinite(lShoulder.y) &&
        Number.isFinite(lHip.x) && Number.isFinite(lHip.y) &&
        (lShoulder.visibility ?? 1) >= minVisibility &&
        (lHip.visibility ?? 1) >= minVisibility;
    const rightOk =
        rShoulder && rHip &&
        Number.isFinite(rShoulder.x) && Number.isFinite(rShoulder.y) &&
        Number.isFinite(rHip.x) && Number.isFinite(rHip.y) &&
        (rShoulder.visibility ?? 1) >= minVisibility &&
        (rHip.visibility ?? 1) >= minVisibility;

    if (!leftOk && !rightOk) return null;

    let sx, sy, hx, hy;
    if (leftOk && rightOk) {
        sx = (lShoulder.x + rShoulder.x) * 0.5;
        sy = (lShoulder.y + rShoulder.y) * 0.5;
        hx = (lHip.x + rHip.x) * 0.5;
        hy = (lHip.y + rHip.y) * 0.5;
    } else if (leftOk) {
        sx = lShoulder.x;
        sy = lShoulder.y;
        hx = lHip.x;
        hy = lHip.y;
    } else {
        sx = rShoulder.x;
        sy = rShoulder.y;
        hx = rHip.x;
        hy = rHip.y;
    }

    const len = Math.hypot((sx - hx) * aspectRatio, sy - hy);
    return len > 0.05 ? len : null;
}

function computeJointAngle(raw, world, aspectRatio, idxA, idxB, idxC, minVis) {
    const a = raw[idxA];
    const b = raw[idxB];
    const c = raw[idxC];
    if (world) {
        const angle3D = calculateAngle3D(
            world[idxA],
            world[idxB],
            world[idxC],
            minVis,
            a,
            b,
            c
        );
        if (angle3D !== null) return angle3D;
    }
    return calculateAngle(a, b, c, minVis, aspectRatio);
}

function computeBilateral(
    raw,
    world,
    aspectRatio,
    lIdxA, lIdxB, lIdxC,
    rIdxA, rIdxB, rIdxC,
    minVis,
    preferDominant = false
) {
    const left = computeJointAngle(raw, world, aspectRatio, lIdxA, lIdxB, lIdxC, minVis);
    const right = computeJointAngle(raw, world, aspectRatio, rIdxA, rIdxB, rIdxC, minVis);
    const leftVis =
        left !== null
            ? ((raw[lIdxA].visibility ?? 1) +
                (raw[lIdxB].visibility ?? 1) +
                (raw[lIdxC].visibility ?? 1)) / 3
            : 0;
    const rightVis =
        right !== null
            ? ((raw[rIdxA].visibility ?? 1) +
                (raw[rIdxB].visibility ?? 1) +
                (raw[rIdxC].visibility ?? 1)) / 3
            : 0;

    return {
        left,
        right,
        leftVis,
        rightVis,
        avg: selectBilateralAngle(left, right, leftVis, rightVis, preferDominant)
    };
}

function resolveBicepCurlElbow(elbowAngles) {
    if (elbowAngles.left !== null && elbowAngles.right !== null) {
        if (elbowAngles.leftVis - elbowAngles.rightVis >= 0.12) return elbowAngles.left;
        if (elbowAngles.rightVis - elbowAngles.leftVis >= 0.12) return elbowAngles.right;
        // Both arms clearly visible: follow the more flexed (active) arm
        return Math.min(elbowAngles.left, elbowAngles.right);
    }
    return elbowAngles.avg;
}

export function createBiomechanicsEngine({
    exercise: initialExercise = "squat",
    minAngleVisibility = 0.5,
    repOptions = {},
    velocityOptions = {},
    fatigueOptions = {},
    formOptions = {}
} = {}) {
    let exercise = SUPPORTED_EXERCISES.has(initialExercise)
        ? initialExercise
        : "squat";

    const squatCounter = createRepCounter(repOptions);
    const pushupCounter = createPushupCounter(repOptions);
    const deadliftCounter = createDeadliftCounter(repOptions);
    const bicepCounter = createBicepCurlCounter();
    const velocityTracker = createVelocityTracker(velocityOptions);
    const fatigueDetector = createFatigueDetector(fatigueOptions);
    const formAnalyzer = createFormAnalyzer(formOptions);
    const sessionRecorder = createSessionRecorder({ exercise });

    const kneeSmoother = createOneEuroFilter({
        minCutoff: 1.0,
        beta: 0.04
    });
    const elbowSmoother = createOneEuroFilter({
        minCutoff: 1.0,
        beta: 0.04
    });
    const pushupElbowSmoother = createOneEuroFilter({
        minCutoff: 1.2,
        beta: 0.05
    });
    const hipSmoother = createOneEuroFilter({
        minCutoff: 1.0,
        beta: 0.04
    });
    const backTiltSmoother = createOneEuroFilter({
        minCutoff: 0.9,
        beta: 0.03
    });

    let repMaxBackTilt = null;
    let repRiskFlags = new Set();

    function getActiveCounterState() {
        switch (exercise) {
            case "pushup":
                return pushupCounter.getState();
            case "deadlift":
                return deadliftCounter.getState();
            case "bicep_curl":
                return bicepCounter.getState();
            default:
                return squatCounter.getState();
        }
    }

    function buildEmptyFrame(timestamp, flag, message) {
        const vel = velocityTracker.getState();
        const fat = fatigueDetector.getState();
        const repState = getActiveCounterState();

        return {
            landmarks: {
                count: 0,
                visibleCount: 0,
                avgVisibility: 0,
                named: null,
                raw: null,
                world: null
            },
            angles: {
                knee: null,
                leftKnee: null,
                rightKnee: null,
                elbow: null,
                leftElbow: null,
                rightElbow: null,
                hip: null,
                leftHip: null,
                rightHip: null,
                backTilt: null,
                shoulder: null,
                bodyLine: null
            },
            reps: repState.reps,
            phase: repState.phase,
            velocity: {
                current: vel.current,
                eccentric: vel.eccentric,
                concentric: vel.concentric,
                peak: vel.peak,
                baseline: vel.baseline,
                baselineReady: vel.baselineReady,
                dropPercent: vel.dropPercent,
                fatigueWarning: vel.fatigueWarning
            },
            riskFlags: [flag],
            alerts: [],
            meta: {
                exercise,
                timestamp,
                trackingOk: false,
                view: "unknown",
                kneeWidthRatio: null,
                fatigueDetected: fat.fatigueDetected,
                formRisk: fat.formRisk,
                severity: fat.severity,
                message: fat.message,
                feedback: [message],
                calibrated: repState.calibrated ?? true,
                lastRepTiming: repState.lastRepTiming ?? null
            }
        };
    }

    function processFrame(poseResult) {
        const timestamp = poseResult?.timestamp ?? performance.now();
        const raw = poseResult?.landmarks;

        if (!raw || raw.length < EXPECTED_LANDMARK_COUNT) {
            return buildEmptyFrame(
                timestamp,
                "TRACKING_LOST",
                "Body not detected. Step into view."
            );
        }

        const lShoulder = raw[LANDMARK_INDEX.leftShoulder];
        const rShoulder = raw[LANDMARK_INDEX.rightShoulder];
        const lWrist = raw[LANDMARK_INDEX.leftWrist];
        const rWrist = raw[LANDMARK_INDEX.rightWrist];
        const lHip = raw[LANDMARK_INDEX.leftHip];
        const rHip = raw[LANDMARK_INDEX.rightHip];

        const world =
            Array.isArray(poseResult?.worldLandmarks) &&
            poseResult.worldLandmarks.length >= EXPECTED_LANDMARK_COUNT
                ? poseResult.worldLandmarks
                : null;

        const aspectRatio =
            Number.isFinite(poseResult?.aspectRatio) && poseResult.aspectRatio > 0
                ? poseResult.aspectRatio
                : 1;

        const isPushup = exercise === "pushup";
        const isBicepCurl = exercise === "bicep_curl";
        const elbowMinVisibility = isPushup
            ? Math.min(minAngleVisibility, 0.4)
            : minAngleVisibility;

        // Compute core joint angles using 3D worldLandmarks when available (2D fallback)
        const kneeAngles = computeBilateral(
            raw, world, aspectRatio,
            LANDMARK_INDEX.leftHip, LANDMARK_INDEX.leftKnee, LANDMARK_INDEX.leftAnkle,
            LANDMARK_INDEX.rightHip, LANDMARK_INDEX.rightKnee, LANDMARK_INDEX.rightAnkle,
            minAngleVisibility,
            true // prefer clearly more visible near leg in side/angled views
        );
        const elbowAngles = computeBilateral(
            raw, world, aspectRatio,
            LANDMARK_INDEX.leftShoulder, LANDMARK_INDEX.leftElbow, LANDMARK_INDEX.leftWrist,
            LANDMARK_INDEX.rightShoulder, LANDMARK_INDEX.rightElbow, LANDMARK_INDEX.rightWrist,
            elbowMinVisibility,
            isPushup || isBicepCurl // prefer clearly more visible arm for push-ups and curls
        );
        const shoulderAngles = computeBilateral(
            raw, world, aspectRatio,
            LANDMARK_INDEX.leftHip, LANDMARK_INDEX.leftShoulder, LANDMARK_INDEX.leftElbow,
            LANDMARK_INDEX.rightHip, LANDMARK_INDEX.rightShoulder, LANDMARK_INDEX.rightElbow,
            minAngleVisibility
        );
        const rawBackTilt = calculateBackTilt(
            lShoulder, rShoulder, lHip, rHip,
            minAngleVisibility,
            aspectRatio
        );

        // Compute exercise-specific secondary angles only when active (lean hot loop)
        const hipAngles =
            exercise === "deadlift"
                ? computeBilateral(
                    raw, world, aspectRatio,
                    LANDMARK_INDEX.leftShoulder, LANDMARK_INDEX.leftHip, LANDMARK_INDEX.leftKnee,
                    LANDMARK_INDEX.rightShoulder, LANDMARK_INDEX.rightHip, LANDMARK_INDEX.rightKnee,
                    minAngleVisibility,
                    true // prefer clearly more visible near hip in side/angled views
                )
                : { left: null, right: null, avg: null };

        let bodyLineAngle = null;
        if (isPushup) {
            const leftLine = computeJointAngle(
                raw, world, aspectRatio,
                LANDMARK_INDEX.leftShoulder,
                LANDMARK_INDEX.leftHip,
                LANDMARK_INDEX.leftAnkle,
                elbowMinVisibility
            );
            const rightLine = computeJointAngle(
                raw, world, aspectRatio,
                LANDMARK_INDEX.rightShoulder,
                LANDMARK_INDEX.rightHip,
                LANDMARK_INDEX.rightAnkle,
                elbowMinVisibility
            );
            bodyLineAngle =
                leftLine !== null && rightLine !== null
                    ? (leftLine + rightLine) * 0.5
                    : leftLine ?? rightLine;
        }

        const smoothedKnee =
            kneeAngles.avg !== null ? kneeSmoother.update(kneeAngles.avg, timestamp) : null;
        const activeElbowRaw = isBicepCurl
            ? resolveBicepCurlElbow(elbowAngles)
            : elbowAngles.avg;
        const activeElbowSmoother = isPushup ? pushupElbowSmoother : elbowSmoother;
        const smoothedElbow =
            activeElbowRaw !== null ? activeElbowSmoother.update(activeElbowRaw, timestamp) : null;
        const smoothedHip =
            hipAngles.avg !== null ? hipSmoother.update(hipAngles.avg, timestamp) : null;
        const smoothedBackTilt =
            rawBackTilt !== null ? backTiltSmoother.update(rawBackTilt, timestamp) : null;

        let repState;
        let justCompletedRep = false;
        let formResult;
        let positionY = null;
        let primaryAngleVisible = false;

        if (exercise === "squat") {
            primaryAngleVisible = smoothedKnee !== null;
            repState = primaryAngleVisible
                ? squatCounter.update(smoothedKnee, timestamp)
                : squatCounter.getState();
            justCompletedRep = Boolean(repState.justCompletedRep);
            formResult = formAnalyzer.analyzeSquat(raw, {
                backTilt: smoothedBackTilt ?? rawBackTilt,
                leftKnee: kneeAngles.left,
                rightKnee: kneeAngles.right,
                aspectRatio
            });
            positionY = getVisibleMidY(lHip, rHip, minAngleVisibility);
        } else if (exercise === "pushup") {
            primaryAngleVisible = smoothedElbow !== null;
            repState = primaryAngleVisible
                ? pushupCounter.update(smoothedElbow, timestamp)
                : pushupCounter.getState();
            justCompletedRep = Boolean(repState.justCompletedRep);
            formResult = formAnalyzer.analyzePushup(raw, {
                bodyLine: bodyLineAngle,
                leftElbow: elbowAngles.left,
                rightElbow: elbowAngles.right,
                aspectRatio
            });
            positionY = getVisibleMidY(lShoulder, rShoulder, elbowMinVisibility);
        } else if (exercise === "deadlift") {
            primaryAngleVisible = smoothedHip !== null;
            repState = primaryAngleVisible
                ? deadliftCounter.update(smoothedHip, timestamp)
                : deadliftCounter.getState();
            justCompletedRep = Boolean(repState.justCompletedRep);
            formResult = formAnalyzer.analyzeDeadlift(raw, {
                backTilt: smoothedBackTilt ?? rawBackTilt,
                leftHip: hipAngles.left,
                rightHip: hipAngles.right,
                leftKnee: kneeAngles.left,
                rightKnee: kneeAngles.right,
                aspectRatio
            });
            positionY = getVisibleMidY(lShoulder, rShoulder, minAngleVisibility);
        } else {
            primaryAngleVisible = smoothedElbow !== null;
            repState = primaryAngleVisible
                ? bicepCounter.update(smoothedElbow, timestamp)
                : bicepCounter.getState();
            justCompletedRep = Boolean(repState.justCompletedRep);
            formResult = formAnalyzer.analyzeBicepCurl(raw, {
                backTilt: smoothedBackTilt ?? rawBackTilt,
                aspectRatio
            });
            positionY = getVisibleMidY(lWrist, rWrist, minAngleVisibility);
        }

        let velocityState = velocityTracker.getState();
        if (primaryAngleVisible && positionY !== null) {
            const torsoScale = getVisibleTorsoLength(
                lShoulder, rShoulder, lHip, rHip,
                isPushup ? elbowMinVisibility : minAngleVisibility,
                aspectRatio
            );
            velocityState = velocityTracker.update(
                positionY,
                timestamp,
                repState.phase,
                torsoScale
            );
        }

        // Update frame-level fatigue/form risk (suppressed on poor visibility)
        let fatigueState = fatigueDetector.updateFrame({
            unsafeAngle: Boolean(formResult.unsafeAngle),
            visibilityOk: Boolean(formResult.valid)
        });

        // Track peak torso lean during the active rep cycle
        if (
            repState.phase !== "standing" &&
            repState.phase !== "top" &&
            repState.phase !== "ready" &&
            repState.phase !== "extended" &&
            smoothedBackTilt !== null
        ) {
            if (repMaxBackTilt === null || smoothedBackTilt > repMaxBackTilt) {
                repMaxBackTilt = smoothedBackTilt;
            }
        }

        // Accumulate active risk flags across the rep so transient warnings are not lost
        for (let i = 0; i < formResult.riskFlags.length; i++) {
            const flag = formResult.riskFlags[i];
            if (flag !== "LOW_VISIBILITY" && flag !== "TRACKING_LOST") {
                repRiskFlags.add(flag);
            }
        }

        let completedRepSummary = null;
        if (justCompletedRep) {
            const velSummary = velocityTracker.completeRep();
            fatigueState = fatigueDetector.completeRep({
                velocityDrop: velSummary.fatigueDrop,
                baselineReady: velSummary.baselineReady
            });
            velocityState = velocityTracker.getState();

            if (fatigueState.fatigueDetected) {
                repRiskFlags.add("FATIGUE_DETECTED");
            }

            completedRepSummary = {
                ...velSummary,
                repNumber: repState.reps,
                minAngle: repState.lastRepTiming?.minAngle ?? null,
                maxBackTilt:
                    repMaxBackTilt !== null
                        ? round1(repMaxBackTilt)
                        : round1(smoothedBackTilt),
                eccentricMs: repState.lastRepTiming?.eccentricMs ?? null,
                concentricMs: repState.lastRepTiming?.concentricMs ?? null,
                totalMs: repState.lastRepTiming?.totalMs ?? null,
                riskFlags: Array.from(repRiskFlags),
                feedback: formResult.feedback.slice(),
                severity: fatigueState.severity
            };

            // Reset per-rep peak trackers for the next rep
            repMaxBackTilt = null;
            repRiskFlags = new Set();
        }

        // Deduplicated merged risk flags array
        const riskFlags = [];
        for (let i = 0; i < formResult.riskFlags.length; i++) {
            const flag = formResult.riskFlags[i];
            if (!riskFlags.includes(flag)) riskFlags.push(flag);
        }
        for (let i = 0; i < fatigueState.riskFlags.length; i++) {
            const flag = fatigueState.riskFlags[i];
            if (!riskFlags.includes(flag)) riskFlags.push(flag);
        }

        // Structured live alert objects for frontend/TTS:
        // { type, severity: "warning" | "danger", repNumber, value, message }
        const isActiveRep =
            repState.phase !== "standing" &&
            repState.phase !== "top" &&
            repState.phase !== "ready" &&
            repState.phase !== "extended";
        const activeRepNumber = isActiveRep ? repState.reps + 1 : Math.max(1, repState.reps);
        const alerts = [];

        if (formResult.riskFlags.includes("EXCESSIVE_TORSO_LEAN") && formResult.torsoLean !== null) {
            const tiltValue = Math.round(formResult.torsoLean);
            const dangerLimit = exercise === "deadlift" ? 75 : 55;
            const severity = tiltValue >= dangerLimit ? "danger" : "warning";
            alerts.push({
                type: "back_tilt",
                severity,
                repNumber: activeRepNumber,
                value: tiltValue,
                message: `Back tilt ${tiltValue}° detected on rep ${activeRepNumber}.`
            });
        }

        if (formResult.riskFlags.includes("KNEE_VALGUS")) {
            const ratioValue = formResult.kneeWidthRatio ?? 0;
            const severity = ratioValue > 0 && ratioValue < 0.6 ? "danger" : "warning";
            alerts.push({
                type: "knee_valgus",
                severity,
                repNumber: activeRepNumber,
                value: ratioValue,
                message: `Knee valgus detected on rep ${activeRepNumber} (ratio ${ratioValue}).`
            });
        }

        if (fatigueState.fatigueDetected) {
            const dropValue = fatigueState.velocityDrop;
            const severity = dropValue >= 50 ? "danger" : "warning";
            const fatigueRep = Math.max(1, repState.reps);
            alerts.push({
                type: "fatigue_drop",
                severity,
                repNumber: fatigueRep,
                value: dropValue,
                message: `Velocity dropped ${dropValue}% below baseline on rep ${fatigueRep}.`
            });
        }

        const visSummary = getLandmarkVisibilitySummary(raw, minAngleVisibility);

        const frameOutput = {
            landmarks: {
                count: visSummary.count,
                visibleCount: visSummary.visibleCount,
                avgVisibility: visSummary.avgVisibility,
                named: formatLandmarks(raw),
                raw,
                world: poseResult?.worldLandmarks ?? null
            },
            angles: {
                knee: round1(smoothedKnee),
                leftKnee: round1(kneeAngles.left),
                rightKnee: round1(kneeAngles.right),
                elbow: round1(smoothedElbow),
                leftElbow: round1(elbowAngles.left),
                rightElbow: round1(elbowAngles.right),
                hip: round1(smoothedHip),
                leftHip: round1(hipAngles.left),
                rightHip: round1(hipAngles.right),
                backTilt: round1(smoothedBackTilt),
                shoulder: round1(shoulderAngles.avg),
                bodyLine: round1(formResult.bodyLineAngle ?? bodyLineAngle)
            },
            reps: repState.reps,
            phase: repState.phase,
            velocity: {
                current: velocityState.current,
                eccentric: velocityState.eccentric,
                concentric: velocityState.concentric,
                peak: velocityState.peak,
                baseline: velocityState.baseline,
                baselineReady: velocityState.baselineReady,
                dropPercent: velocityState.dropPercent,
                fatigueWarning: velocityState.fatigueWarning
            },
            riskFlags,
            alerts,
            meta: {
                exercise,
                timestamp,
                trackingOk: Boolean(formResult.valid),
                view: formResult.view,
                kneeWidthRatio: formResult.kneeWidthRatio,
                fatigueDetected: fatigueState.fatigueDetected,
                formRisk: fatigueState.formRisk,
                severity: fatigueState.severity,
                message: fatigueState.message,
                feedback: formResult.feedback,
                calibrated: repState.calibrated ?? true,
                lastRepTiming: repState.lastRepTiming ?? null,
                completedRep: completedRepSummary
            }
        };

        sessionRecorder.recordFrame(frameOutput);
        return frameOutput;
    }

    function setExercise(nextExercise) {
        exercise = SUPPORTED_EXERCISES.has(nextExercise) ? nextExercise : "squat";
        reset();
        return exercise;
    }

    function reset() {
        squatCounter.reset();
        pushupCounter.reset();
        deadliftCounter.reset();
        bicepCounter.reset();
        velocityTracker.reset();
        fatigueDetector.reset();
        formAnalyzer.reset();
        kneeSmoother.reset();
        elbowSmoother.reset();
        pushupElbowSmoother.reset();
        hipSmoother.reset();
        backTiltSmoother.reset();
        repMaxBackTilt = null;
        repRiskFlags = new Set();
        sessionRecorder.reset(exercise);
    }

    function getSessionSummary() {
        return sessionRecorder.buildPayload();
    }

    function getExercise() {
        return exercise;
    }

    return {
        processFrame,
        getSessionSummary,
        setExercise,
        getExercise,
        reset
    };
}
