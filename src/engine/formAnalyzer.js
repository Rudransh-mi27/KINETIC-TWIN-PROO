/**
 * KinetiQ Pro
 * Form Analysis Engine (Visibility-Gated Posture & Normalized Knee Valgus)
 */

import {
    calculateAngle,
    calculateBackTilt,
    isLandmarkValid
} from "./angleUtils";
import { EXPECTED_LANDMARK_COUNT, LANDMARK_INDEX } from "./poseDetector";

const DEFAULT_CONFIG = {
    minVisibility: 0.65,
    sideViewMinVisibility: 0.55,
    maxTorsoLeanDeg: 45,
    maxDeadliftTorsoLeanDeg: 65,
    minSafeKneeAngleDeg: 55,
    minDeadliftKneeAngleDeg: 85,
    minSafeHipAngleDeg: 55,
    minPushupBodyLineDeg: 150,
    hipLineDeviationThreshold: 0.03,
    hipLineDeviationRatioThreshold: 0.06,
    maxKneeAsymmetryDeg: 20,
    maxJointAsymmetryDeg: 20,
    frontViewMinHipToTorsoRatio: 0.28,
    valgusRatioThreshold: 0.72,
    debounceFrames: 3
};

export function createFormAnalyzer(options = {}) {
    const {
        minVisibility,
        sideViewMinVisibility,
        maxTorsoLeanDeg,
        maxDeadliftTorsoLeanDeg,
        minSafeKneeAngleDeg,
        minDeadliftKneeAngleDeg,
        minSafeHipAngleDeg,
        minPushupBodyLineDeg,
        hipLineDeviationThreshold,
        hipLineDeviationRatioThreshold,
        maxKneeAsymmetryDeg,
        maxJointAsymmetryDeg,
        frontViewMinHipToTorsoRatio,
        valgusRatioThreshold,
        debounceFrames
    } = { ...DEFAULT_CONFIG, ...options };

    // Per-flag consecutive frame counters to eliminate single-frame flicker
    let torsoLeanFrames = 0;
    let valgusFrames = 0;
    let deepKneeFrames = 0;
    let asymmetryFrames = 0;
    let hipSagFrames = 0;
    let hipPikeFrames = 0;
    let kneeOverbendFrames = 0;
    let deepHipFrames = 0;

    function resetCounters() {
        torsoLeanFrames = 0;
        valgusFrames = 0;
        deepKneeFrames = 0;
        asymmetryFrames = 0;
        hipSagFrames = 0;
        hipPikeFrames = 0;
        kneeOverbendFrames = 0;
        deepHipFrames = 0;
    }

    function analyzeSquat(landmarks, precomputed = null) {
        if (!landmarks || landmarks.length < EXPECTED_LANDMARK_COUNT) {
            resetCounters();
            return {
                valid: false,
                unsafeAngle: false,
                view: "unknown",
                torsoLean: null,
                kneeWidthRatio: null,
                riskFlags: ["TRACKING_LOST"],
                feedback: ["Please make your full body visible."]
            };
        }

        const leftShoulder = landmarks[LANDMARK_INDEX.leftShoulder];
        const rightShoulder = landmarks[LANDMARK_INDEX.rightShoulder];
        const leftHip = landmarks[LANDMARK_INDEX.leftHip];
        const rightHip = landmarks[LANDMARK_INDEX.rightHip];
        const leftKnee = landmarks[LANDMARK_INDEX.leftKnee];
        const rightKnee = landmarks[LANDMARK_INDEX.rightKnee];
        const leftAnkle = landmarks[LANDMARK_INDEX.leftAnkle];
        const rightAnkle = landmarks[LANDMARK_INDEX.rightAnkle];

        // Require at least one complete side chain so side-view squats don't drop out
        const leftChainOk =
            isLandmarkValid(leftShoulder, sideViewMinVisibility) &&
            isLandmarkValid(leftHip, sideViewMinVisibility) &&
            isLandmarkValid(leftKnee, sideViewMinVisibility) &&
            isLandmarkValid(leftAnkle, sideViewMinVisibility);
        const rightChainOk =
            isLandmarkValid(rightShoulder, sideViewMinVisibility) &&
            isLandmarkValid(rightHip, sideViewMinVisibility) &&
            isLandmarkValid(rightKnee, sideViewMinVisibility) &&
            isLandmarkValid(rightAnkle, sideViewMinVisibility);

        if (!leftChainOk && !rightChainOk) {
            resetCounters();
            return {
                valid: false,
                unsafeAngle: false,
                view: "unknown",
                torsoLean: null,
                kneeWidthRatio: null,
                riskFlags: ["LOW_VISIBILITY"],
                feedback: ["Keep your full body clearly visible."]
            };
        }

        const bothChainsVisible = leftChainOk && rightChainOk;
        const aspectRatio =
            Number.isFinite(precomputed?.aspectRatio) && precomputed.aspectRatio > 0
                ? precomputed.aspectRatio
                : 1;

        const riskFlags = [];
        const feedback = [];

        // 1. Torso / back tilt (reuses angleUtils.calculateBackTilt)
        const torsoLean =
            precomputed?.backTilt ??
            calculateBackTilt(
                leftShoulder,
                rightShoulder,
                leftHip,
                rightHip,
                sideViewMinVisibility,
                aspectRatio
            );

        let unsafeAngle = false;

        if (torsoLean !== null && torsoLean > maxTorsoLeanDeg) {
            torsoLeanFrames++;
        } else {
            torsoLeanFrames = 0;
        }

        if (torsoLeanFrames >= debounceFrames) {
            riskFlags.push("EXCESSIVE_TORSO_LEAN");
            feedback.push("Keep your chest up — excessive forward torso lean.");
            unsafeAngle = true;
        }

        // 2. Knee angles (unsafe hyper-flexion + bilateral asymmetry)
        const leftKneeAngle =
            precomputed?.leftKnee ??
            (leftChainOk
                ? calculateAngle(leftHip, leftKnee, leftAnkle, sideViewMinVisibility, aspectRatio)
                : null);
        const rightKneeAngle =
            precomputed?.rightKnee ??
            (rightChainOk
                ? calculateAngle(rightHip, rightKnee, rightAnkle, sideViewMinVisibility, aspectRatio)
                : null);
        const avgKneeAngle =
            leftKneeAngle !== null && rightKneeAngle !== null
                ? (leftKneeAngle + rightKneeAngle) * 0.5
                : leftKneeAngle ?? rightKneeAngle;

        if (avgKneeAngle !== null && avgKneeAngle < minSafeKneeAngleDeg) {
            deepKneeFrames++;
        } else {
            deepKneeFrames = 0;
        }

        if (deepKneeFrames >= debounceFrames) {
            riskFlags.push("UNSAFE_KNEE_ANGLE");
            feedback.push("Squat depth is extreme — avoid collapsing at the bottom.");
            unsafeAngle = true;
        }

        if (
            bothChainsVisible &&
            leftKneeAngle !== null &&
            rightKneeAngle !== null &&
            avgKneeAngle !== null &&
            avgKneeAngle < 145 &&
            Math.abs(leftKneeAngle - rightKneeAngle) > maxKneeAsymmetryDeg
        ) {
            asymmetryFrames++;
        } else {
            asymmetryFrames = 0;
        }

        if (asymmetryFrames >= debounceFrames) {
            riskFlags.push("KNEE_ASYMMETRY");
            feedback.push("Distribute weight evenly across both legs.");
        }

        // 3. Scale-normalized front-view Knee Valgus detection
        let isFrontView = false;
        let kneeWidthRatio = null;

        if (bothChainsVisible) {
            const shoulderMidX = (leftShoulder.x + rightShoulder.x) * 0.5;
            const shoulderMidY = (leftShoulder.y + rightShoulder.y) * 0.5;
            const hipMidX = (leftHip.x + rightHip.x) * 0.5;
            const hipMidY = (leftHip.y + rightHip.y) * 0.5;

            const hipWidth = Math.abs(leftHip.x - rightHip.x);
            const torsoLength = Math.hypot(shoulderMidX - hipMidX, shoulderMidY - hipMidY);
            isFrontView =
                torsoLength > 1e-4 && hipWidth / torsoLength >= frontViewMinHipToTorsoRatio;

            if (isFrontView) {
                const kneeWidth = Math.abs(leftKnee.x - rightKnee.x);
                const ankleWidth = Math.abs(leftAnkle.x - rightAnkle.x);
                const referenceWidth = Math.max(hipWidth, ankleWidth);

                if (referenceWidth > 1e-4) {
                    kneeWidthRatio = Number((kneeWidth / referenceWidth).toFixed(2));
                    if (kneeWidthRatio < valgusRatioThreshold) {
                        valgusFrames++;
                    } else {
                        valgusFrames = 0;
                    }
                }
            } else {
                // Side view — skip front-view valgus check to prevent false warnings
                valgusFrames = 0;
            }
        } else {
            valgusFrames = 0;
        }

        if (valgusFrames >= debounceFrames) {
            riskFlags.push("KNEE_VALGUS");
            feedback.push("Push your knees outward — inward collapse detected.");
        }

        if (riskFlags.length === 0) {
            feedback.push("Good squat form.");
        }

        return {
            valid: true,
            unsafeAngle,
            view: isFrontView ? "front" : "side",
            torsoLean: torsoLean !== null ? Number(torsoLean.toFixed(1)) : null,
            kneeWidthRatio,
            riskFlags,
            feedback
        };
    }

    function analyzeBicepCurl(landmarks, precomputed = null) {
        if (!landmarks || landmarks.length < EXPECTED_LANDMARK_COUNT) {
            resetCounters();
            return {
                valid: false,
                unsafeAngle: false,
                view: "unknown",
                torsoLean: null,
                kneeWidthRatio: null,
                riskFlags: ["TRACKING_LOST"],
                feedback: ["Please keep your upper body visible."]
            };
        }

        const leftShoulder = landmarks[LANDMARK_INDEX.leftShoulder];
        const rightShoulder = landmarks[LANDMARK_INDEX.rightShoulder];
        const leftElbow = landmarks[LANDMARK_INDEX.leftElbow];
        const rightElbow = landmarks[LANDMARK_INDEX.rightElbow];
        const leftWrist = landmarks[LANDMARK_INDEX.leftWrist];
        const rightWrist = landmarks[LANDMARK_INDEX.rightWrist];
        const leftHip = landmarks[LANDMARK_INDEX.leftHip];
        const rightHip = landmarks[LANDMARK_INDEX.rightHip];

        const leftArmOk =
            isLandmarkValid(leftShoulder, sideViewMinVisibility) &&
            isLandmarkValid(leftElbow, sideViewMinVisibility) &&
            isLandmarkValid(leftWrist, sideViewMinVisibility);
        const rightArmOk =
            isLandmarkValid(rightShoulder, sideViewMinVisibility) &&
            isLandmarkValid(rightElbow, sideViewMinVisibility) &&
            isLandmarkValid(rightWrist, sideViewMinVisibility);

        if (!leftArmOk && !rightArmOk) {
            resetCounters();
            return {
                valid: false,
                unsafeAngle: false,
                view: "unknown",
                torsoLean: null,
                kneeWidthRatio: null,
                riskFlags: ["LOW_VISIBILITY"],
                feedback: ["Keep at least one arm clearly visible."]
            };
        }

        const aspectRatio =
            Number.isFinite(precomputed?.aspectRatio) && precomputed.aspectRatio > 0
                ? precomputed.aspectRatio
                : 1;

        const torsoLean =
            precomputed?.backTilt ??
            calculateBackTilt(
                leftShoulder,
                rightShoulder,
                leftHip,
                rightHip,
                sideViewMinVisibility,
                aspectRatio
            );

        const riskFlags = [];
        const feedback = [];

        if (torsoLean !== null && torsoLean > 20) {
            torsoLeanFrames++;
        } else {
            torsoLeanFrames = 0;
        }

        let unsafeAngle = false;
        if (torsoLeanFrames >= debounceFrames) {
            riskFlags.push("BODY_SWING");
            feedback.push("Avoid swinging your torso during the curl.");
            unsafeAngle = true;
        } else {
            feedback.push("Keep your elbows close to your body.");
        }

        return {
            valid: true,
            unsafeAngle,
            view: leftArmOk && rightArmOk ? "front" : "side",
            torsoLean: torsoLean !== null ? Number(torsoLean.toFixed(1)) : null,
            kneeWidthRatio: null,
            riskFlags,
            feedback
        };
    }

    function analyzePushup(landmarks, precomputed = null) {
        if (!landmarks || landmarks.length < EXPECTED_LANDMARK_COUNT) {
            resetCounters();
            return {
                valid: false,
                unsafeAngle: false,
                view: "unknown",
                torsoLean: null,
                bodyLineAngle: null,
                kneeWidthRatio: null,
                riskFlags: ["TRACKING_LOST"],
                feedback: ["Keep your full body visible in side view."]
            };
        }

        const lShoulder = landmarks[LANDMARK_INDEX.leftShoulder];
        const rShoulder = landmarks[LANDMARK_INDEX.rightShoulder];
        const lHip = landmarks[LANDMARK_INDEX.leftHip];
        const rHip = landmarks[LANDMARK_INDEX.rightHip];
        const lAnkle = landmarks[LANDMARK_INDEX.leftAnkle];
        const rAnkle = landmarks[LANDMARK_INDEX.rightAnkle];

        const leftChainOk =
            isLandmarkValid(lShoulder, sideViewMinVisibility) &&
            isLandmarkValid(lHip, sideViewMinVisibility) &&
            isLandmarkValid(lAnkle, sideViewMinVisibility);
        const rightChainOk =
            isLandmarkValid(rShoulder, sideViewMinVisibility) &&
            isLandmarkValid(rHip, sideViewMinVisibility) &&
            isLandmarkValid(rAnkle, sideViewMinVisibility);

        if (!leftChainOk && !rightChainOk) {
            resetCounters();
            return {
                valid: false,
                unsafeAngle: false,
                view: "unknown",
                torsoLean: null,
                bodyLineAngle: null,
                kneeWidthRatio: null,
                riskFlags: ["LOW_VISIBILITY"],
                feedback: ["Keep shoulder, hip, and ankle visible."]
            };
        }

        // Use the more visible side for plank alignment in side/angled views
        let shoulder, hip, ankle;
        if (leftChainOk && rightChainOk) {
            const leftScore = lShoulder.visibility + lHip.visibility + lAnkle.visibility;
            const rightScore = rShoulder.visibility + rHip.visibility + rAnkle.visibility;
            if (leftScore >= rightScore) {
                shoulder = lShoulder;
                hip = lHip;
                ankle = lAnkle;
            } else {
                shoulder = rShoulder;
                hip = rHip;
                ankle = rAnkle;
            }
        } else if (leftChainOk) {
            shoulder = lShoulder;
            hip = lHip;
            ankle = lAnkle;
        } else {
            shoulder = rShoulder;
            hip = rHip;
            ankle = rAnkle;
        }

        const aspectRatio =
            Number.isFinite(precomputed?.aspectRatio) && precomputed.aspectRatio > 0
                ? precomputed.aspectRatio
                : 1;
        const bodyLineAngle =
            precomputed?.bodyLine ??
            calculateAngle(shoulder, hip, ankle, sideViewMinVisibility, aspectRatio);

        const riskFlags = [];
        const feedback = [];
        let unsafeAngle = false;

        // Determine sag (hip below shoulder-ankle line) vs pike (hip above line)
        // Normalized by shoulder-to-ankle length so camera distance does not skew detection
        if (bodyLineAngle !== null && bodyLineAngle < minPushupBodyLineDeg) {
            const dx = ankle.x - shoulder.x;
            const t =
                Math.abs(dx) > 1e-4
                    ? Math.max(0, Math.min(1, (hip.x - shoulder.x) / dx))
                    : 0.5;
            const expectedLineY = shoulder.y + t * (ankle.y - shoulder.y);
            const deltaY = hip.y - expectedLineY;
            const bodyLength = Math.hypot(
                (ankle.x - shoulder.x) * aspectRatio,
                ankle.y - shoulder.y
            );
            const effectiveThreshold =
                bodyLength > 0.05
                    ? bodyLength * hipLineDeviationRatioThreshold
                    : hipLineDeviationThreshold;

            if (deltaY > effectiveThreshold) {
                hipSagFrames++;
                hipPikeFrames = 0;
            } else if (deltaY < -effectiveThreshold) {
                hipPikeFrames++;
                hipSagFrames = 0;
            } else {
                hipSagFrames = 0;
                hipPikeFrames = 0;
            }
        } else {
            hipSagFrames = 0;
            hipPikeFrames = 0;
        }

        if (hipSagFrames >= debounceFrames) {
            riskFlags.push("HIP_SAG");
            feedback.push("Engage your core — hips are sagging.");
            unsafeAngle = true;
        } else if (hipPikeFrames >= debounceFrames) {
            riskFlags.push("HIP_PIKE");
            feedback.push("Lower your hips to keep a straight plank line.");
            unsafeAngle = true;
        }

        const leftElbow = precomputed?.leftElbow ?? null;
        const rightElbow = precomputed?.rightElbow ?? null;
        const avgElbow =
            leftElbow !== null && rightElbow !== null
                ? (leftElbow + rightElbow) * 0.5
                : leftElbow ?? rightElbow;

        if (
            leftElbow !== null &&
            rightElbow !== null &&
            avgElbow !== null &&
            avgElbow < 145 &&
            Math.abs(leftElbow - rightElbow) > maxJointAsymmetryDeg
        ) {
            asymmetryFrames++;
        } else {
            asymmetryFrames = 0;
        }

        if (asymmetryFrames >= debounceFrames) {
            riskFlags.push("ELBOW_ASYMMETRY");
            feedback.push("Press evenly with both arms.");
        }

        if (riskFlags.length === 0) {
            feedback.push("Good push-up alignment.");
        }

        return {
            valid: true,
            unsafeAngle,
            view: "side",
            torsoLean: null,
            bodyLineAngle: bodyLineAngle !== null ? Number(bodyLineAngle.toFixed(1)) : null,
            kneeWidthRatio: null,
            riskFlags,
            feedback
        };
    }

    function analyzeDeadlift(landmarks, precomputed = null) {
        if (!landmarks || landmarks.length < EXPECTED_LANDMARK_COUNT) {
            resetCounters();
            return {
                valid: false,
                unsafeAngle: false,
                view: "unknown",
                torsoLean: null,
                kneeWidthRatio: null,
                riskFlags: ["TRACKING_LOST"],
                feedback: ["Keep your full body visible."]
            };
        }

        const lShoulder = landmarks[LANDMARK_INDEX.leftShoulder];
        const rShoulder = landmarks[LANDMARK_INDEX.rightShoulder];
        const lHip = landmarks[LANDMARK_INDEX.leftHip];
        const rHip = landmarks[LANDMARK_INDEX.rightHip];
        const lKnee = landmarks[LANDMARK_INDEX.leftKnee];
        const rKnee = landmarks[LANDMARK_INDEX.rightKnee];
        const lAnkle = landmarks[LANDMARK_INDEX.leftAnkle];
        const rAnkle = landmarks[LANDMARK_INDEX.rightAnkle];

        const leftChainOk =
            isLandmarkValid(lShoulder, sideViewMinVisibility) &&
            isLandmarkValid(lHip, sideViewMinVisibility) &&
            isLandmarkValid(lKnee, sideViewMinVisibility);
        const rightChainOk =
            isLandmarkValid(rShoulder, sideViewMinVisibility) &&
            isLandmarkValid(rHip, sideViewMinVisibility) &&
            isLandmarkValid(rKnee, sideViewMinVisibility);

        if (!leftChainOk && !rightChainOk) {
            resetCounters();
            return {
                valid: false,
                unsafeAngle: false,
                view: "unknown",
                torsoLean: null,
                kneeWidthRatio: null,
                riskFlags: ["LOW_VISIBILITY"],
                feedback: ["Keep shoulders, hips, and knees clearly visible."]
            };
        }

        const aspectRatio =
            Number.isFinite(precomputed?.aspectRatio) && precomputed.aspectRatio > 0
                ? precomputed.aspectRatio
                : 1;
        const riskFlags = [];
        const feedback = [];
        let unsafeAngle = false;

        // Torso inclination (normal deadlift hinge reaches ~45°-60°; flag > 65°)
        const torsoLean =
            precomputed?.backTilt ??
            calculateBackTilt(lShoulder, rShoulder, lHip, rHip, sideViewMinVisibility, aspectRatio);

        if (torsoLean !== null && torsoLean > maxDeadliftTorsoLeanDeg) {
            torsoLeanFrames++;
        } else {
            torsoLeanFrames = 0;
        }

        if (torsoLeanFrames >= debounceFrames) {
            riskFlags.push("EXCESSIVE_TORSO_LEAN");
            feedback.push("Maintain a neutral spine — torso is tilted too far forward.");
            unsafeAngle = true;
        }

        // Hip angle (primary hinge angle)
        const leftHipAngle =
            precomputed?.leftHip ??
            calculateAngle(lShoulder, lHip, lKnee, sideViewMinVisibility, aspectRatio);
        const rightHipAngle =
            precomputed?.rightHip ??
            calculateAngle(rShoulder, rHip, rKnee, sideViewMinVisibility, aspectRatio);
        const avgHipAngle =
            leftHipAngle !== null && rightHipAngle !== null
                ? (leftHipAngle + rightHipAngle) * 0.5
                : leftHipAngle ?? rightHipAngle;

        if (avgHipAngle !== null && avgHipAngle < minSafeHipAngleDeg) {
            deepHipFrames++;
        } else {
            deepHipFrames = 0;
        }

        if (deepHipFrames >= debounceFrames) {
            riskFlags.push("UNSAFE_HIP_ANGLE");
            feedback.push("Avoid over-flexing at the bottom of the hinge.");
            unsafeAngle = true;
        }

        // Detect squatting the deadlift instead of hinging
        const leftKneeAngle =
            precomputed?.leftKnee ??
            calculateAngle(lHip, lKnee, lAnkle, sideViewMinVisibility, aspectRatio);
        const rightKneeAngle =
            precomputed?.rightKnee ??
            calculateAngle(rHip, rKnee, rAnkle, sideViewMinVisibility, aspectRatio);
        const avgKneeAngle =
            leftKneeAngle !== null && rightKneeAngle !== null
                ? (leftKneeAngle + rightKneeAngle) * 0.5
                : leftKneeAngle ?? rightKneeAngle;

        if (
            avgKneeAngle !== null &&
            avgHipAngle !== null &&
            avgHipAngle < 140 &&
            avgKneeAngle < minDeadliftKneeAngleDeg
        ) {
            kneeOverbendFrames++;
        } else {
            kneeOverbendFrames = 0;
        }

        if (kneeOverbendFrames >= debounceFrames) {
            riskFlags.push("KNEE_OVERBEND");
            feedback.push("Hinge at the hips rather than squatting the weight.");
        }

        if (
            leftHipAngle !== null &&
            rightHipAngle !== null &&
            avgHipAngle !== null &&
            avgHipAngle < 145 &&
            Math.abs(leftHipAngle - rightHipAngle) > maxJointAsymmetryDeg
        ) {
            asymmetryFrames++;
        } else {
            asymmetryFrames = 0;
        }

        if (asymmetryFrames >= debounceFrames) {
            riskFlags.push("HIP_ASYMMETRY");
            feedback.push("Keep both hips level during the lift.");
        }

        if (riskFlags.length === 0) {
            feedback.push("Good deadlift hinge form.");
        }

        return {
            valid: true,
            unsafeAngle,
            view: leftChainOk && rightChainOk ? "bilateral" : "side",
            torsoLean: torsoLean !== null ? Number(torsoLean.toFixed(1)) : null,
            kneeWidthRatio: null,
            riskFlags,
            feedback
        };
    }

    function reset() {
        resetCounters();
        return {
            valid: false,
            unsafeAngle: false,
            view: "unknown",
            torsoLean: null,
            kneeWidthRatio: null,
            riskFlags: [],
            feedback: []
        };
    }

    return {
        analyzeSquat,
        analyzePushup,
        analyzeDeadlift,
        analyzeBicepCurl,
        reset
    };
}