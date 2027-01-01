import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  CameraOff,
  AlertTriangle,
  Loader2,
  ScanLine,
  VideoOff,
} from 'lucide-react';
import {
  closePoseDetector,
  detectPose,
  initializePoseDetector,
} from '../engine/poseDetector';
import {
  createFramePacer,
  getCameraErrorMessage,
  startWebcam,
  stopWebcam,
} from '../engine/webcamManager';
import { drawSkeletonOverlay } from '../engine/skeletonOverlay';

/**
 * WebcamPanel manages webcam lifecycle, MediaPipe PoseLandmarker detection,
 * ~30 FPS pacing, and canvas skeleton rendering via `src/engine/`.
 *
 * Raw MediaPipe results are passed to `onPoseFrame(poseResult)` so the parent
 * runs `engine.processFrame(poseResult)` once per frame and returns overlay
 * instructions: `{ landmarks, angle, exercise, severity }`.
 */
export default function WebcamPanel({
  engineExercise = 'squat',
  isTrackingEnabled = true,
  onBeforeStart,
  onCameraStateChange,
  onPoseFrame,
  onPoseStatusChange,
  light = false,
}) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const rafRef = useRef(null);
  const runningRef = useRef(false);
  const consecutiveErrorsRef = useRef(0);
  const pacerRef = useRef(createFramePacer(30));

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraLoading, setCameraLoading] = useState(false);
  const [cameraError, setCameraError] = useState(null);
  const [poseStatus, setPoseStatus] = useState('idle'); // 'idle' | 'loading' | 'ready' | 'unavailable'
  const [poseError, setPoseError] = useState(null);
  const [landmarkCount, setLandmarkCount] = useState(0);
  const [fps, setFps] = useState(0);

  const onPoseFrameRef = useRef(onPoseFrame);
  const engineExerciseRef = useRef(engineExercise);
  const isTrackingRef = useRef(isTrackingEnabled);

  useEffect(() => {
    onPoseFrameRef.current = onPoseFrame;
  }, [onPoseFrame]);
  useEffect(() => {
    engineExerciseRef.current = engineExercise;
  }, [engineExercise]);
  useEffect(() => {
    isTrackingRef.current = isTrackingEnabled;
  }, [isTrackingEnabled]);

  useEffect(() => {
    onPoseStatusChange?.(poseStatus);
  }, [poseStatus, onPoseStatusChange]);

  const clearOverlay = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx?.clearRect(0, 0, canvas.width, canvas.height);
  }, []);

  const stopCamera = useCallback(() => {
    runningRef.current = false;
    if (rafRef.current) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    stopWebcam(streamRef.current, videoRef.current);
    streamRef.current = null;
    pacerRef.current.reset();
    clearOverlay();
    setCameraActive(false);
    setCameraLoading(false);
    setLandmarkCount(0);
    setFps(0);
    onCameraStateChange?.(false);
  }, [clearOverlay, onCameraStateChange]);

  const runLoop = useCallback(function loop(now) {
    if (!runningRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;

    if (video && video.readyState >= 2 && pacerRef.current.shouldProcess(now)) {
      let poseResult;
      try {
        poseResult = detectPose(video, now);
        consecutiveErrorsRef.current = 0;
      } catch (err) {
        consecutiveErrorsRef.current += 1;
        pacerRef.current.markProcessed(now);
        if (import.meta.env.DEV) {
          console.error('Pose detection frame error:', err);
        }
        // Circuit breaker: stop immediately on WASM memory errors or repeated failures
        if (err instanceof WebAssembly.RuntimeError || consecutiveErrorsRef.current >= 3) {
          runningRef.current = false;
          if (rafRef.current) {
            window.cancelAnimationFrame(rafRef.current);
            rafRef.current = null;
          }
          clearOverlay();
          closePoseDetector();
          setLandmarkCount(0);
          setFps(0);
          setPoseStatus('unavailable');
          setPoseError(
            import.meta.env.DEV
              ? `Pose tracking stopped due to runtime error: ${err?.message || 'WASM error'}`
              : 'Live pose tracking encountered an error and paused. Please stop and restart the camera.'
          );
          return;
        }
        poseResult = undefined;
      }

      if (poseResult !== undefined) {
        const nextFps = pacerRef.current.markProcessed(now);
        setFps((prev) => (prev === nextFps ? prev : nextFps));

        if (canvas) {
          const width = video.videoWidth || 640;
          const height = video.videoHeight || 480;
          if (canvas.width !== width || canvas.height !== height) {
            canvas.width = width;
            canvas.height = height;
          }
        }

        if (poseResult && poseResult.landmarks?.length > 0) {
          const count = poseResult.landmarks.length;
          setLandmarkCount((prev) => (prev === count ? prev : count));
          const overlay = isTrackingRef.current
            ? onPoseFrameRef.current?.(poseResult)
            : null;

          if (canvas) {
            const ctx = canvas.getContext('2d');
            drawSkeletonOverlay(ctx, canvas, overlay?.landmarks ?? poseResult.landmarks, {
              angle: overlay?.angle ?? null,
              exercise: overlay?.exercise ?? engineExerciseRef.current,
              mirrored: true,
              minVisibility: 0.45,
              severity: overlay?.severity ?? 'normal',
            });
          }
        } else {
          setLandmarkCount((prev) => (prev === 0 ? prev : 0));
          clearOverlay();
          if (isTrackingRef.current) {
            onPoseFrameRef.current?.(null);
          }
        }
      }
    }

    rafRef.current = window.requestAnimationFrame(loop);
  }, [clearOverlay]);

  const startCamera = useCallback(async () => {
    setCameraError(null);
    setPoseError(null);
    setCameraLoading(true);
    // Unlock Web Speech & Web Audio directly inside the user click gesture
    onBeforeStart?.();

    try {
      const stream = await startWebcam(videoRef.current);
      streamRef.current = stream;
      setCameraActive(true);
      setCameraLoading(false);
      onCameraStateChange?.(true);

      setPoseStatus('loading');
      try {
        // Prefer GPU delegate for higher FPS with the full model; falls back to CPU automatically
        await initializePoseDetector({ delegate: 'GPU' });
        consecutiveErrorsRef.current = 0;
        setPoseStatus('ready');
        pacerRef.current.reset();
        runningRef.current = true;
        rafRef.current = window.requestAnimationFrame(runLoop);
      } catch (err) {
        setPoseStatus('unavailable');
        setPoseError(
          import.meta.env.DEV
            ? `MediaPipe Pose failed to initialize: ${err?.message || 'Check network access for WASM/model assets.'}`
            : 'Live pose tracking could not start right now. Camera preview remains active.'
        );
      }
    } catch (err) {
      setCameraLoading(false);
      setCameraActive(false);
      onCameraStateChange?.(false);
      setCameraError(getCameraErrorMessage(err));
    }
  }, [onBeforeStart, onCameraStateChange, runLoop]);

  useEffect(() => {
    // Preload pose model silently when entering /app/workout so Start Camera feels instant
    initializePoseDetector({ delegate: 'GPU' }).catch(() => {
      // Errors are surfaced explicitly when the user clicks Start Camera
    });

    return () => {
      runningRef.current = false;
      if (rafRef.current) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      stopWebcam(streamRef.current, videoRef.current);
      streamRef.current = null;
      closePoseDetector();
    };
  }, []);

  return (
    <div
      className={`overflow-hidden rounded-3xl border ${
        light
          ? 'bg-white border-kinetic-borderLight shadow-cardLight'
          : 'bg-luxe-surface border-kinetic-border shadow-glass'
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
              ? `Pose Ready (${landmarkCount}/33 pts${fps > 0 ? ` · ${fps} fps` : ''})`
              : poseStatus === 'loading'
              ? 'Loading Pose Model…'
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
      <div className="relative aspect-[3/4] sm:aspect-[4/3] lg:aspect-[16/10] w-full bg-[#090B0A] flex items-center justify-center overflow-hidden">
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
          className="pointer-events-none absolute inset-0 h-full w-full object-cover mirror-video"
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
              on-device 33-landmark pose tracking and live joint-angle overlays.
              Video stays locally in your browser.
            </p>
          </div>
        )}

        {/* Body positioning hint when pose model is ready but no body is detected */}
        {cameraActive && poseStatus === 'ready' && landmarkCount === 0 && (
          <div className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full border border-amber-400/40 bg-[#0E110F]/85 px-4 py-1.5 text-xs font-medium text-amber-200 backdrop-blur-sm">
            Step back so your full body is visible in the frame
          </div>
        )}

        {/* Loading overlay */}
        {cameraLoading && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#090B0A]/80 text-center">
            <Loader2 className="h-8 w-8 animate-spin text-kinetic-accent" />
            <p className="mt-3 text-sm font-medium text-kinetic-text">
              Requesting webcam access…
            </p>
          </div>
        )}
      </div>

      {/* Inline error / fallback banners */}
      {(cameraError || poseError) && (
        <div className="space-y-2 border-t border-kinetic-border bg-luxe-dark p-4">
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
