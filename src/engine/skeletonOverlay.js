/**
 * KinetiQ Pro
 * Reusable HTML5 Canvas Skeleton & Live Joint Angle Overlay
 */

import { LANDMARK_INDEX } from "./poseDetector";

export const SKELETON_CONNECTIONS = [
    [11, 12], [11, 13], [13, 15], [12, 14], [14, 16],
    [11, 23], [12, 24], [23, 24],
    [23, 25], [25, 27], [24, 26], [26, 28],
    [27, 29], [29, 31], [28, 30], [30, 32]
];

function pickActiveJointPoint(landmarks, exercise, minVisibility) {
    let leftIdx = LANDMARK_INDEX.leftKnee;
    let rightIdx = LANDMARK_INDEX.rightKnee;

    if (exercise === "pushup" || exercise === "bicep_curl") {
        leftIdx = LANDMARK_INDEX.leftElbow;
        rightIdx = LANDMARK_INDEX.rightElbow;
    } else if (exercise === "deadlift") {
        leftIdx = LANDMARK_INDEX.leftHip;
        rightIdx = LANDMARK_INDEX.rightHip;
    }

    const left = landmarks[leftIdx];
    const right = landmarks[rightIdx];
    const leftVis = left?.visibility ?? 0;
    const rightVis = right?.visibility ?? 0;

    if (left && leftVis >= minVisibility && leftVis >= rightVis) {
        return left;
    }
    if (right && rightVis >= minVisibility) {
        return right;
    }
    return null;
}

/**
 * Draw MediaPipe 33-landmark skeleton + live joint angle badge onto a Canvas.
 * Set `mirrored: true` when the canvas uses CSS `transform: scaleX(-1)` so the
 * angle text stays readable left-to-right.
 */
export function drawSkeletonOverlay(
    ctx,
    canvas,
    landmarks,
    {
        angle = null,
        exercise = "squat",
        mirrored = true,
        minVisibility = 0.5,
        severity = "normal"
    } = {}
) {
    if (!ctx || !canvas) return;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    if (!landmarks || landmarks.length === 0) return;

    const lineColor =
        severity === "danger"
            ? "#ff4d4f"
            : severity === "warning"
                ? "#ffcc00"
                : "#00ff88";

    // Batched bones path
    ctx.strokeStyle = lineColor;
    ctx.lineWidth = Math.max(2.5, w / 220);
    ctx.lineCap = "round";
    ctx.beginPath();

    for (let i = 0; i < SKELETON_CONNECTIONS.length; i++) {
        const [a, b] = SKELETON_CONNECTIONS[i];
        const p1 = landmarks[a];
        const p2 = landmarks[b];
        if (!p1 || !p2 || (p1.visibility ?? 1) < minVisibility || (p2.visibility ?? 1) < minVisibility) {
            continue;
        }
        ctx.moveTo(p1.x * w, p1.y * h);
        ctx.lineTo(p2.x * w, p2.y * h);
    }
    ctx.stroke();

    // Batched joints path
    ctx.fillStyle = "#ffcc00";
    ctx.beginPath();
    for (let i = 0; i < landmarks.length; i++) {
        const pt = landmarks[i];
        if (!pt || (pt.visibility ?? 1) < minVisibility) continue;
        const px = pt.x * w;
        const py = pt.y * h;
        ctx.moveTo(px + 5, py);
        ctx.arc(px, py, 5, 0, Math.PI * 2);
    }
    ctx.fill();

    // Live joint angle pill badge next to the active joint
    if (typeof angle === "number" && Number.isFinite(angle)) {
        const joint = pickActiveJointPoint(landmarks, exercise, Math.min(minVisibility, 0.4));
        if (joint) {
            const label = `${Math.round(angle)}°`;
            const px = joint.x * w;
            const py = joint.y * h;

            ctx.save();
            ctx.translate(px, py);
            if (mirrored) ctx.scale(-1, 1);

            const fontSize = Math.max(14, Math.round(w / 40));
            ctx.font = `bold ${fontSize}px system-ui, Arial, sans-serif`;
            const textWidth = ctx.measureText(label).width;
            const padX = 7;
            const padY = 4;
            const boxW = textWidth + padX * 2;
            const boxH = fontSize + padY * 2;
            const offsetX = 12;
            const offsetY = -boxH * 0.5;

            ctx.fillStyle = "rgba(15, 20, 26, 0.85)";
            ctx.strokeStyle = lineColor;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.roundRect(offsetX, offsetY, boxW, boxH, 6);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = "#ffffff";
            ctx.textBaseline = "middle";
            ctx.fillText(label, offsetX + padX, 0);
            ctx.restore();
        }
    }
}
