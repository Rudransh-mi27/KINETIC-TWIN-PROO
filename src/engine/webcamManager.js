/**
 * KinetiQ Pro
 * Reusable Webcam Manager (getUserMedia lifecycle, error handling, ~30 FPS pacing)
 */

const DEFAULT_CONSTRAINTS = {
    video: {
        facingMode: "user",
        width: { ideal: 640, max: 1280 },
        height: { ideal: 480, max: 720 },
        frameRate: { ideal: 30, max: 30 }
    },
    audio: false
};

export function getCameraErrorMessage(error) {
    if (!error) return "Unknown camera error.";

    switch (error.name) {
        case "NotAllowedError":
        case "PermissionDeniedError":
            return "Camera permission denied. Please allow webcam access in your browser settings.";
        case "NotFoundError":
        case "DevicesNotFoundError":
            return "No webcam found. Please connect a camera and try again.";
        case "NotReadableError":
        case "TrackStartError":
            return "Camera is already in use by another application.";
        case "OverconstrainedError":
            return "Camera does not support the requested video settings.";
        case "SecurityError":
            return "Camera access requires a secure context (HTTPS or localhost).";
        case "AbortError":
            return "Camera startup was interrupted. Please try again.";
        default:
            return error.message || "Failed to access webcam.";
    }
}

export async function startWebcam(videoElement, constraints = DEFAULT_CONSTRAINTS) {
    if (!videoElement) {
        throw new Error("Video element is required to start the webcam.");
    }

    if (!navigator?.mediaDevices?.getUserMedia) {
        const err = new Error(
            "Webcam API is not available. Use HTTPS/localhost in a supported browser."
        );
        err.name = "SecurityError";
        throw err;
    }

    let stream;
    try {
        stream = await navigator.mediaDevices.getUserMedia(constraints);
    } catch (err) {
        // Retry with minimal constraints if ideal resolution/frameRate fails
        if (err?.name === "OverconstrainedError") {
            stream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: "user" },
                audio: false
            });
        } else {
            throw err;
        }
    }

    try {
        videoElement.srcObject = stream;
        await videoElement.play();
        return stream;
    } catch (err) {
        stopWebcam(stream, videoElement);
        throw err;
    }
}

export function stopWebcam(stream, videoElement) {
    if (stream) {
        const tracks = stream.getTracks();
        for (let i = 0; i < tracks.length; i++) {
            tracks[i].stop();
        }
    }

    if (videoElement) {
        videoElement.pause?.();
        videoElement.srcObject = null;
    }
}

/**
 * Lightweight rolling FPS estimator with ~30 FPS interval pacing helper.
 */
export function createFramePacer(targetFps = 30) {
    const minIntervalMs = 1000 / targetFps;
    let lastProcessedMs = -1;
    let fpsWindowStart = -1;
    let processedInWindow = 0;
    let currentFps = 0;

    function shouldProcess(now = performance.now()) {
        // Small 2ms tolerance prevents dropping valid 30Hz frames on slight jitter
        if (lastProcessedMs >= 0 && now - lastProcessedMs < minIntervalMs - 2) {
            return false;
        }
        return true;
    }

    function markProcessed(now = performance.now()) {
        lastProcessedMs = now;
        if (fpsWindowStart < 0) fpsWindowStart = now;
        processedInWindow++;

        const elapsed = now - fpsWindowStart;
        if (elapsed >= 1000) {
            currentFps = Math.round((processedInWindow * 1000) / elapsed);
            processedInWindow = 0;
            fpsWindowStart = now;
        }
        return currentFps;
    }

    function getFps() {
        return currentFps;
    }

    function reset() {
        lastProcessedMs = -1;
        fpsWindowStart = -1;
        processedInWindow = 0;
        currentFps = 0;
    }

    return { shouldProcess, markProcessed, getFps, reset };
}
