import {
    FilesetResolver,
    PoseLandmarker
} from "@mediapipe/tasks-vision";

const MEDIAPIPE_WASM_VERSION = "1.5.0";
const WASM_BASE_URL = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MEDIAPIPE_WASM_VERSION}/wasm`;
const MODEL_ASSET_URLS = Object.freeze({
    full: "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task",
    heavy: "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_heavy/float16/1/pose_landmarker_heavy.task"
});
const DEFAULT_MODEL = "full";

export const EXPECTED_LANDMARK_COUNT = 33;

// Named MediaPipe BlazePose indices consumed across the engine
export const LANDMARK_INDEX = Object.freeze({
    nose: 0,
    leftShoulder: 11,
    rightShoulder: 12,
    leftElbow: 13,
    rightElbow: 14,
    leftWrist: 15,
    rightWrist: 16,
    leftHip: 23,
    rightHip: 24,
    leftKnee: 25,
    rightKnee: 26,
    leftAnkle: 27,
    rightAnkle: 28,
    leftHeel: 29,
    rightHeel: 30,
    leftFootIndex: 31,
    rightFootIndex: 32
});

// Precomputed once to avoid Object.keys() allocation every frame
const LANDMARK_KEYS = Object.keys(LANDMARK_INDEX);
const LANDMARK_INDICES = LANDMARK_KEYS.map(key => LANDMARK_INDEX[key]);

let poseLandmarker = null;
let initPromise = null;
let activeDelegate = null;
let activeModel = null;
let lastVideoTime = -1;
let lastTimestamp = 0;

async function createLandmarkerWithDelegate(vision, delegate, modelAssetPath) {
    return PoseLandmarker.createFromOptions(vision, {
        baseOptions: {
            modelAssetPath,
            delegate
        },
        runningMode: "VIDEO",
        numPoses: 1,
        minPoseDetectionConfidence: 0.6,
        minPosePresenceConfidence: 0.6,
        minTrackingConfidence: 0.6
    });
}

// Initialize MediaPipe Pose model with deduplication and clean CPU fallback
export async function initializePoseDetector({
    delegate = "CPU",
    model = DEFAULT_MODEL
} = {}) {
    if (poseLandmarker) return poseLandmarker;
    if (initPromise) return initPromise;

    const resolvedModel = Object.prototype.hasOwnProperty.call(MODEL_ASSET_URLS, model)
        ? model
        : DEFAULT_MODEL;
    const modelAssetPath = MODEL_ASSET_URLS[resolvedModel];

    initPromise = (async () => {
        const vision = await FilesetResolver.forVisionTasks(WASM_BASE_URL);

        try {
            poseLandmarker = await createLandmarkerWithDelegate(vision, delegate, modelAssetPath);
            activeDelegate = delegate;
            activeModel = resolvedModel;
        } catch (err) {
            if (delegate === "GPU") {
                console.warn("MediaPipe GPU delegate failed; re-initializing on CPU.", err);
                const freshVision = await FilesetResolver.forVisionTasks(WASM_BASE_URL);
                poseLandmarker = await createLandmarkerWithDelegate(freshVision, "CPU", modelAssetPath);
                activeDelegate = "CPU";
                activeModel = resolvedModel;
            } else {
                throw err;
            }
        }

        lastVideoTime = -1;
        lastTimestamp = 0;
        return poseLandmarker;
    })();

    try {
        return await initPromise;
    } finally {
        initPromise = null;
    }
}

export function getPoseDetectorInfo() {
    return {
        initialized: Boolean(poseLandmarker),
        delegate: activeDelegate,
        model: activeModel
    };
}

// Extract normalized X, Y, Z and visibility without per-frame key allocation
export function formatLandmarks(rawLandmarks) {
    if (!rawLandmarks || rawLandmarks.length < EXPECTED_LANDMARK_COUNT) {
        return null;
    }

    const named = {};

    for (let i = 0; i < LANDMARK_KEYS.length; i++) {
        const pt = rawLandmarks[LANDMARK_INDICES[i]];
        named[LANDMARK_KEYS[i]] = pt
            ? {
                x: pt.x,
                y: pt.y,
                z: pt.z ?? 0,
                visibility: pt.visibility ?? 1
            }
            : null;
    }

    return named;
}

// Compute overall visibility summary across the 33 body landmarks
export function getLandmarkVisibilitySummary(rawLandmarks, minConfidence = 0.5) {
    if (!rawLandmarks || rawLandmarks.length < EXPECTED_LANDMARK_COUNT) {
        return { count: rawLandmarks?.length ?? 0, visibleCount: 0, avgVisibility: 0 };
    }

    let sum = 0;
    let visibleCount = 0;
    const len = rawLandmarks.length;

    for (let i = 0; i < len; i++) {
        const v = rawLandmarks[i]?.visibility ?? 1;
        sum += v;
        if (v >= minConfidence) visibleCount++;
    }

    return {
        count: len,
        visibleCount,
        avgVisibility: Number((sum / len).toFixed(3))
    };
}

/**
 * Detect body landmarks from a video element.
 * Returns:
 *   - undefined when the video frame hasn't advanced (caller can skip work)
 *   - null when no pose with 33 landmarks was detected
 *   - { landmarks, worldLandmarks, timestamp, isNewFrame } when detected
 */
export function detectPose(videoElement, now = performance.now()) {
    if (!poseLandmarker) {
        throw new Error("Pose detector is not initialized");
    }

    if (
        !videoElement ||
        videoElement.readyState < 2 ||
        videoElement.videoWidth === 0 ||
        videoElement.videoHeight === 0
    ) {
        return null;
    }

    // Skip duplicate inference on identical decoded video frames
    const videoTime = videoElement.currentTime;
    if (videoTime === lastVideoTime) {
        return undefined;
    }
    lastVideoTime = videoTime;

    // MediaPipe VIDEO mode requires strictly monotonically increasing timestamps
    const timestamp = now > lastTimestamp ? now : lastTimestamp + 0.01;
    lastTimestamp = timestamp;

    const results = poseLandmarker.detectForVideo(videoElement, timestamp);
    const landmarks = results.landmarks?.[0];

    if (!landmarks || landmarks.length < EXPECTED_LANDMARK_COUNT) {
        return null;
    }

    return {
        landmarks,
        worldLandmarks: results.worldLandmarks?.[0] ?? null,
        aspectRatio: videoElement.videoWidth / videoElement.videoHeight,
        timestamp
    };
}

// Release MediaPipe resources safely
export function closePoseDetector() {
    if (poseLandmarker) {
        try {
            poseLandmarker.close();
        } catch (err) {
            console.warn("Ignoring error while closing pose detector:", err);
        }
        poseLandmarker = null;
    }
    initPromise = null;
    activeDelegate = null;
    activeModel = null;
    lastVideoTime = -1;
    lastTimestamp = 0;
}