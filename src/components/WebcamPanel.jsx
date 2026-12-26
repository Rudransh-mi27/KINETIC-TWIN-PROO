import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  CameraOff,
  AlertTriangle,
  Loader2,
  ScanLine,
  VideoOff,
} from 'lucide-react';
import { FilesetResolver, PoseLandmarker } from '@mediapipe/tasks-vision';
import {
  extractLiveAngles,
  POSE_CONNECTIONS,
} from '../utils/poseMath';

const MEDIAPIPE_WASM_CDN =
  'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/wasm';
const MEDIAPIPE_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';

/**
 * WebcamPanel manages real browser camera access, MediaPipe PoseLandmarker
 * initialization (33 body landmarks), HTML5 Canvas skeleton overlay, and
 * emits real joint-angle measurements to its parent via `onMetrics`.
 */
export default function WebcamPanel({
  exerciseId,
  isTrackingEnabled,
  onCameraStateChange,
  onMetrics,
  onPoseStatusChange,
  light = false,
}) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const landmarkerRef = useRef(null);
  const rafRef = useRef(null);
  const lastVideoTimeRef = useRef(-1);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraLoading, setCameraLoading] = useState(false);
  const [cameraError, setCameraError] = useState(null);
  const [poseStatus, setPoseStatus] = useState('idle'); // 'idle' | 'loading' | 'ready' | 'unavailable'
  const [poseError, setPoseError] = useState(null);
  const [landmarkCount, setLandmarkCount] = useState(0);

  const onMetricsRef = useRef(onMetrics);
  const exerciseIdRef = useRef(exerciseId);
  const isTrackingRef = useRef(isTrackingEnabled);

  useEffect(() => {
    onMetricsRef.current = onMetrics;
  }, [onMetrics]);
  useEffect(() => {
    exerciseIdRef.current = exerciseId;
  }, [exerciseId]);
  useEffect(() => {
    isTrackingRef.current = isTrackingEnabled;
  }, [isTrackingEnabled]);

  useEffect(() => {
    onPoseStatusChange?.(poseStatus);
  }, [poseStatus, onPoseStatusChange]);

  const drawOverlay = useCallback((landmarks, metrics) => {
    const canvas = canvasRef.current;
    const video = videoRef.current;
    if (!canvas || !video) return;

    const width = video.videoWidth || 640;
    const height = video.videoHeight || 480;
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }

    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, width, height);

    if (!landmarks || landmarks.length === 0) return;

    // Draw skeleton connections (mirrored X to match CSS-mirrored video)
    ctx.save();
    ctx.lineWidth = Math.max(2.5, width / 260);
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(119, 216, 208, 0.88)';

    POSE_CONNECTIONS.forEach(([startIdx, endIdx]) => {
      const a = landmarks[startIdx];
      const b = landmarks[endIdx];
      if (!a || !b) return;
      if ((a.visibility ?? 1) < 0.35 || (b.visibility ?? 1) < 0.35) return;

      ctx.beginPath();
      ctx.moveTo((1 - a.x) * width, a.y * height);
      ctx.lineTo((1 - b.x) * width, b.y * height);
      ctx.stroke();
    });

    // Draw landmark points (up to all 33 body landmarks)
    landmarks.forEach((lm, index) => {
      if ((lm.visibility ?? 1) < 0.35) return;
      const x = (1 - lm.x) * width;
      const y = lm.y * height;
      const isMajor = index === 11 || index === 12 || index === 23 || index === 24 || index === 25 || index === 26;

      ctx.beginPath();
      ctx.arc(x, y, isMajor ? 5.5 : 3.2, 0, Math.PI * 2);
      ctx.fillStyle = isMajor ? '#F5FAFA' : '#A5E8E2';
      ctx.fill();

      if (isMajor) {
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#102D35';
        ctx.stroke();
      }
    });

    // Draw subtle angle pill beside the primary joint when available
    if (metrics?.primaryAngle !== null && Number.isFinite(metrics?.primaryAngle)) {
      const targetIdx =
        exerciseIdRef.current === 'pushup' || exerciseIdRef.current === 'bicepCurl'
          ? metrics.side === 'left'
            ? 13
            : 14
          : exerciseIdRef.current === 'deadlift'
          ? metrics.side === 'left'
            ? 23
            : 24
          : metrics.side === 'left'
          ? 25
          : 26;
      const joint = landmarks[targetIdx];
      if (joint && (joint.visibility ?? 1) >= 0.45) {
        const jx = (1 - joint.x) * width + 14;
        const jy = joint.y * height - 10;
        const label = `${Math.round(metrics.primaryAngle)}°`;

        ctx.font = '600 13px "JetBrains Mono", monospace';
        const textWidth = ctx.measureText(label).width;
        ctx.fillStyle = 'rgba(16, 45, 53, 0.85)';
        ctx.strokeStyle = 'rgba(119, 216, 208, 0.65)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(jx - 6, jy - 14, textWidth + 12, 22, 6);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#A5E8E2';
        ctx.fillText(label, jx, jy + 1);
      }
    }

    ctx.restore();
  }, []);

  const ensureLandmarker = useCallback(async () => {
    if (landmarkerRef.current) {
      setPoseStatus('ready');
      return landmarkerRef.current;
    }

    setPoseStatus('loading');
    setPoseError(null);
    try {
      const vision = await FilesetResolver.forVisionTasks(MEDIAPIPE_WASM_CDN);
      const landmarker = await PoseLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: MEDIAPIPE_MODEL_URL,
          delegate: 'GPU',
        },
        runningMode: 'VIDEO',
        numPoses: 1,
        minPoseDetectionConfidence: 0.5,
        minPosePresenceConfidence: 0.5,
        minTrackingConfidence: 0.5,
      });
      landmarkerRef.current = landmarker;
      setPoseStatus('ready');
      return landmarker;
    } catch (gpuErr) {
      // Fallback to CPU delegate if WebGL/GPU delegate is unavailable
      try {
        const vision = await FilesetResolver.forVisionTasks(MEDIAPIPE_WASM_CDN);
        const landmarker = await PoseLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: MEDIAPIPE_MODEL_URL,
            delegate: 'CPU',
          },
          runningMode: 'VIDEO',
          numPoses: 1,
        });
        landmarkerRef.current = landmarker;
        setPoseStatus('ready');
        return landmarker;
      } catch (cpuErr) {
        setPoseStatus('unavailable');
        setPoseError(
          'MediaPipe Pose could not load (check internet connectivity for WASM/model assets). Camera preview remains available, but live landmark tracking is paused.'
        );
        return null;
      }
    }
  }, []);

  const runDetectionLoop = useCallback(() => {
    const loop = () => {
      const video = videoRef.current;
      const landmarker = landmarkerRef.current;

      if (
        video &&
        video.readyState >= 2 &&
        landmarker &&
        isTrackingRef.current
      ) {
        const nowMs = performance.now();
        if (video.currentTime !== lastVideoTimeRef.current) {
          lastVideoTimeRef.current = video.currentTime;
          try {
            const results = landmarker.detectForVideo(video, nowMs);
            const landmarks = results?.landmarks?.[0] || null;

            if (landmarks && landmarks.length > 0) {
              setLandmarkCount(landmarks.length);
              const metrics = extractLiveAngles(landmarks, exerciseIdRef.current);
              drawOverlay(landmarks, metrics);
              onMetricsRef.current?.(metrics, nowMs);
            } else {
              setLandmarkCount(0);
              drawOverlay(null, null);
              onMetricsRef.current?.(null, nowMs);
            }
          } catch {
            // Skip isolated frame inference error gracefully
          }
        }
      } else if (!isTrackingRef.current && canvasRef.current) {
        const ctx = canvasRef.current.getContext('2d');
        ctx?.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
      }

      rafRef.current = window.requestAnimationFrame(loop);
    };

    rafRef.current = window.requestAnimationFrame(loop);
  }, [drawOverlay]);

  const stopCamera = useCallback(() => {
    if (rafRef.current) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    if (canvasRef.current) {
      const ctx = canvasRef.current.getContext('2d');
      ctx?.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    }
    lastVideoTimeRef.current = -1;
    setLandmarkCount(0);
    setCameraActive(false);
    onCameraStateChange?.(false);
  }, [onCameraStateChange]);

  const startCamera = useCallback(async () => {
    setCameraError(null);
    setCameraLoading(true);

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraLoading(false);
      setCameraError(
        'Camera API is not supported in this browser. Use a modern browser over HTTPS or localhost.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          facingMode: 'user',
        },
        audio: false,
      });

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      setCameraActive(true);
      onCameraStateChange?.(true);
      setCameraLoading(false);

      // Initialize MediaPipe PoseLandmarker after camera begins
      await ensureLandmarker();
      runDetectionLoop();
    } catch (err) {
      setCameraLoading(false);
      setCameraActive(false);
      onCameraStateChange?.(false);

      if (err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError') {
        setCameraError(
          'Camera permission was denied. Allow webcam access in your browser address bar settings and try again.'
        );
      } else if (err?.name === 'NotFoundError' || err?.name === 'DevicesNotFoundError') {
        setCameraError('No webcam device was found on this computer.');
      } else if (err?.name === 'NotReadableError') {
        setCameraError(
          'Your webcam appears to be in use by another application. Close other video apps and try again.'
        );
      } else {
        setCameraError(err?.message || 'Unable to start the webcam.');
      }
    }
  }, [ensureLandmarker, onCameraStateChange, runDetectionLoop]);

  useEffect(() => {
    return () => {
      stopCamera();
      if (landmarkerRef.current) {
        landmarkerRef.current.close?.();
        landmarkerRef.current = null;
      }
    };
  }, [stopCamera]);

  return (
    <div
      className={`overflow-hidden rounded-3xl border ${
        light
          ? 'bg-white border-kinetic-borderLight shadow-cardLight'
          : 'bg-[#0B2026] border-kinetic-border shadow-glass'
      }`}
    >
      {/* Top toolbar */}
      <div
        className={`flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3 sm:px-5 ${
          light ? 'border-kinetic-borderLight' : 'border-kinetic-border'
        }`}
      >
        <div className="flex flex-wrap items-center gap-2.5 text-xs font-medium">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 ${
              cameraActive
                ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-300'
                : light
                ? 'border-slate-200 bg-slate-100 text-slate-600'
                : 'border-white/10 bg-white/5 text-kinetic-muted'
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                cameraActive ? 'bg-emerald-400 animate-pulse' : 'bg-slate-400'
              }`}
            />
            {cameraActive ? 'Camera Live' : 'Camera Off'}
          </span>

          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 ${
              poseStatus === 'ready'
                ? 'border-kinetic-accent/35 bg-kinetic-accent/15 text-kinetic-accentLight'
                : poseStatus === 'loading'
                ? 'border-amber-400/35 bg-amber-500/15 text-amber-300'
                : poseStatus === 'unavailable'
                ? 'border-rose-400/35 bg-rose-500/15 text-rose-300'
                : light
                ? 'border-slate-200 bg-slate-100 text-slate-600'
                : 'border-white/10 bg-white/5 text-kinetic-muted'
            }`}
          >
            {poseStatus === 'loading' ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <ScanLine className="h-3 w-3" />
            )}
            {poseStatus === 'ready'
              ? `Pose Ready (${landmarkCount}/33 pts)`
              : poseStatus === 'loading'
              ? 'Loading MediaPipe…'
              : poseStatus === 'unavailable'
              ? 'Pose Unavailable'
              : 'Pose Idle'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {!cameraActive ? (
            <button
              type="button"
              onClick={startCamera}
              disabled={cameraLoading}
              className="btn-primary !px-4 !py-2 !text-xs"
            >
              {cameraLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Camera className="h-3.5 w-3.5" />
              )}
              {cameraLoading ? 'Starting…' : 'Start Camera'}
            </button>
          ) : (
            <button
              type="button"
              onClick={stopCamera}
              className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/40 bg-rose-500/15 px-4 py-2 text-xs font-semibold text-rose-200 transition-colors hover:bg-rose-500/25"
            >
              <CameraOff className="h-3.5 w-3.5" />
              Stop Camera
            </button>
          )}
        </div>
      </div>

      {/* Video + Canvas Viewport */}
      <div className="relative aspect-[4/3] sm:aspect-[16/10] w-full bg-[#091A1F] flex items-center justify-center overflow-hidden">
        <video
          ref={videoRef}
          playsInline
          muted
          className={`h-full w-full object-cover mirror-video ${
            cameraActive ? 'opacity-100' : 'opacity-0'
          }`}
        />
        <canvas
          ref={canvasRef}
          className="pointer-events-none absolute inset-0 h-full w-full object-cover"
        />

        {/* Placeholder when camera is inactive */}
        {!cameraActive && !cameraLoading && (
          <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-kinetic-border bg-kinetic-card/70 text-kinetic-accent">
              <VideoOff className="h-7 w-7" />
            </div>
            <h3 className="mt-4 text-base font-bold text-kinetic-text">
              Webcam Feed Not Active
            </h3>
            <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-kinetic-muted">
              Click <strong className="text-kinetic-text">Start Camera</strong> to enable
              on-device MediaPipe 33-landmark pose tracking and live joint-angle overlays.
              Video stays locally in your browser.
            </p>
          </div>
        )}

        {/* Loading overlay */}
        {cameraLoading && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#091A1F]/80 text-center">
            <Loader2 className="h-8 w-8 animate-spin text-kinetic-accent" />
            <p className="mt-3 text-sm font-medium text-kinetic-text">
              Requesting webcam access…
            </p>
          </div>
        )}
      </div>

      {/* Inline error / fallback banners */}
      {(cameraError || poseError) && (
        <div className="space-y-2 border-t border-kinetic-border bg-[#0C242B] p-4">
          {cameraError && (
            <div className="flex items-start gap-2.5 rounded-xl border border-rose-400/35 bg-rose-500/10 p-3 text-xs text-rose-200">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-rose-300" />
              <span>{cameraError}</span>
            </div>
          )}
          {poseError && (
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-400/35 bg-amber-500/10 p-3 text-xs text-amber-200">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-300" />
              <span>{poseError}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
