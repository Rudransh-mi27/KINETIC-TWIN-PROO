import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useOutletContext } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  RotateCcw,
  Save,
  Volume2,
  VolumeX,
  Info,
  ShieldAlert,
} from 'lucide-react';
import WebcamPanel from '../components/WebcamPanel';
import { createBiomechanicsEngine } from '../engine/biomechanicsEngine';
import { EXERCISES, getExerciseById } from '../utils/exercises';
import { formatDuration, getStatusDotClass } from '../utils/formatters';
import { saveSession } from '../services/api';
import { useFeedback } from '../hooks/useFeedback';
import { useSettings } from '../context/SettingsContext';
import { getPostureCue } from '../utils/voicePrompts';
import { stopSpeaking } from '../services/tts';

/**
 * Maps frontend/backend exercise IDs to Member 3's biomechanics engine names.
 * Frontend/Backend: "squat" | "pushup" | "deadlift" | "bicepCurl"
 * Engine:           "squat" | "pushup" | "deadlift" | "bicep_curl"
 */
function toEngineExercise(exerciseId) {
  return exerciseId === 'bicepCurl' ? 'bicep_curl' : exerciseId;
}

function toBackendExercise(engineExercise) {
  return engineExercise === 'bicep_curl' ? 'bicepCurl' : engineExercise;
}

function getPrimaryAngleMeta(angles, exerciseId) {
  if (!angles) return { label: 'Primary Angle', value: null };
  if (exerciseId === 'pushup' || exerciseId === 'bicepCurl') {
    return { label: 'Elbow Angle', value: angles.elbow };
  }
  if (exerciseId === 'deadlift') {
    return { label: 'Hip Angle', value: angles.hip };
  }
  return { label: 'Knee Angle', value: angles.knee };
}

function mapOverlaySeverity(frame) {
  if (!frame) return 'normal';
  if (
    frame.meta?.severity === 'high' ||
    frame.alerts?.some((a) => a.severity === 'danger')
  ) {
    return 'danger';
  }
  if (
    frame.meta?.severity === 'caution' ||
    frame.alerts?.some((a) => a.severity === 'warning')
  ) {
    return 'warning';
  }
  return 'normal';
}

export default function LiveWorkout() {
  const { isLight } = useOutletContext();
  const navigate = useNavigate();
  const { settings, updateSetting } = useSettings();
  const {
    triggerAlert,
    announceRep,
    announceSessionStart,
    announceFatigue,
    announceSessionSaved,
    resetFeedbackState,
    unlockAudio,
  } = useFeedback();

  const [selectedExerciseId, setSelectedExerciseId] = useState('squat');
  const [cameraActive, setCameraActive] = useState(false);
  const [poseStatus, setPoseStatus] = useState('idle');

  const [liveFrame, setLiveFrame] = useState(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [feedbackLog, setFeedbackLog] = useState([]);
  const [currentCue, setCurrentCue] = useState(null);

  const [saving, setSaving] = useState(false);
  const [saveResult, setSaveResult] = useState(null);

  const engineRef = useRef(null);
  if (!engineRef.current) {
    engineRef.current = createBiomechanicsEngine({
      exercise: toEngineExercise(selectedExerciseId),
    });
  }

  const prevRepsRef = useRef(0);
  const prevFatigueRef = useRef(false);
  const submittedRef = useRef(false);
  const sessionStartRef = useRef(null);

  const selectedExercise = getExerciseById(selectedExerciseId);
  const engineExercise = toEngineExercise(selectedExerciseId);

  // Stop any playing voice cue when component unmounts
  useEffect(() => {
    return () => {
      stopSpeaking();
    };
  }, []);

  // Elapsed workout timer while camera is active and exercise is supported
  useEffect(() => {
    if (!cameraActive || !selectedExercise.backendSupported) {
      if (!cameraActive) {
        stopSpeaking();
      }
      return;
    }
    if (!sessionStartRef.current) {
      sessionStartRef.current = Date.now();
    }
    announceSessionStart(selectedExercise.label);
    const interval = window.setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - sessionStartRef.current) / 1000));
    }, 500);
    return () => window.clearInterval(interval);
  }, [cameraActive, selectedExercise.backendSupported, selectedExercise.label, announceSessionStart]);

  const appendLog = useCallback((entry) => {
    setFeedbackLog((prev) => [
      { id: `${Date.now()}-${Math.random()}`, time: new Date().toLocaleTimeString(), ...entry },
      ...prev.slice(0, 14),
    ]);
  }, []);

  const handleBeforeCameraStart = useCallback(() => {
    // Unlock audio/speech synthesis directly on the user click event
    unlockAudio();
  }, [unlockAudio]);

  const handlePoseFrame = useCallback(
    (poseResult) => {
      const engine = engineRef.current;
      if (!engine || !selectedExercise.backendSupported) return null;

      const frame = engine.processFrame(poseResult);
      setLiveFrame(frame);

      // 1. Rep completion voice & log
      if (frame.reps > prevRepsRef.current) {
        prevRepsRef.current = frame.reps;
        announceRep(frame.reps);

        const completed = frame.meta?.completedRep;
        const repVel =
          completed?.repVelocity ?? completed?.peakVelocity ?? frame.velocity?.current ?? null;
        const repMsg =
          completed?.feedback?.length > 0 && completed?.riskFlags?.length > 0
            ? `Rep ${frame.reps}: ${completed.feedback[0]}`
            : `Rep ${frame.reps} completed${repVel > 0 ? ` · ${repVel.toFixed(2)} m/s` : ''}`;

        const severity =
          completed?.severity === 'high'
            ? 'danger'
            : completed?.severity === 'caution'
            ? 'warning'
            : 'safe';

        appendLog({ severity, message: repMsg });
      }

      // 2. Fatigue warning (spoken once per set)
      if (!prevFatigueRef.current && frame.meta?.fatigueDetected) {
        prevFatigueRef.current = true;
        announceFatigue();
        appendLog({
          severity: 'warning',
          message:
            frame.meta.message ||
            `Velocity drop detected (${Math.round(frame.velocity?.dropPercent ?? 0)}%).`,
        });
      }

      // 3. Structured live posture/danger alerts with cooldown
      const postureAlerts = (frame.alerts || []).filter((a) => a.type !== 'fatigue_drop');
      if (postureAlerts.length > 0) {
        const topAlert =
          postureAlerts.find((a) => a.severity === 'danger') || postureAlerts[0];
        setCurrentCue(topAlert);

        const spokenCue = getPostureCue(
          topAlert.type,
          selectedExerciseId,
          settings.voiceLanguage
        );
        const fired = triggerAlert(spokenCue, topAlert.severity);
        if (fired) {
          appendLog({
            severity: topAlert.severity,
            message: topAlert.message,
          });
        }
      } else if (frame.meta?.trackingOk && frame.meta?.feedback?.length > 0 && !frame.meta.feedback[0].toLowerCase().includes('good')) {
        setCurrentCue({
          severity: frame.meta.severity === 'high' ? 'danger' : 'warning',
          message: frame.meta.feedback[0],
        });
      } else {
        setCurrentCue(null);
      }

      const primary = getPrimaryAngleMeta(frame.angles, selectedExerciseId);
      return {
        landmarks: frame.landmarks?.raw ?? null,
        angle: primary.value,
        exercise: engineExercise,
        severity: mapOverlaySeverity(frame),
      };
    },
    [
      selectedExerciseId,
      selectedExercise.backendSupported,
      engineExercise,
      settings.voiceLanguage,
      announceRep,
      announceFatigue,
      triggerAlert,
      appendLog,
    ]
  );

  const handleResetSession = () => {
    engineRef.current?.reset();
    prevRepsRef.current = 0;
    prevFatigueRef.current = false;
    setLiveFrame(null);
    setElapsedSec(0);
    setFeedbackLog([]);
    setCurrentCue(null);
    setSaveResult(null);
    submittedRef.current = false;
    sessionStartRef.current = cameraActive ? Date.now() : null;
    resetFeedbackState();
  };

  const handleSelectExercise = (id) => {
    setSelectedExerciseId(id);
    engineRef.current?.setExercise(toEngineExercise(id));
    prevRepsRef.current = 0;
    prevFatigueRef.current = false;
    setLiveFrame(null);
    setElapsedSec(0);
    setFeedbackLog([]);
    setCurrentCue(null);
    setSaveResult(null);
    submittedRef.current = false;
    sessionStartRef.current = cameraActive ? Date.now() : null;
    resetFeedbackState();
  };

  const handleSaveSession = async () => {
    if (submittedRef.current || saving) return;
    setSaveResult(null);

    if (!selectedExercise.backendSupported) {
      setSaveResult({
        type: 'error',
        message: import.meta.env.DEV
          ? `"${selectedExercise.label}" is not yet confirmed in the backend API enum (squat, pushup, deadlift, bicepCurl).`
          : `"${selectedExercise.label}" is not available yet.`,
      });
      return;
    }

    const summary = engineRef.current?.getSessionSummary();
    if (!summary || !Array.isArray(summary.reps) || summary.reps.length === 0) {
      setSaveResult({
        type: 'error',
        message: 'Complete at least one tracked repetition before saving the session.',
      });
      return;
    }

    const payload = {
      ...summary,
      exercise: toBackendExercise(summary.exercise || engineExercise),
      durationSec: Math.max(1, summary.durationSec || elapsedSec),
    };

    submittedRef.current = true;
    setSaving(true);

    try {
      const response = await saveSession(payload);
      const savedId = response?.data?.id || response?.id || null;
      setSaveResult({
        type: 'success',
        message: 'Workout session confirmed and saved.',
        sessionId: savedId,
      });
      announceSessionSaved({
        totalReps: payload.totalReps,
        riskScore: payload.riskScore,
      });

      if (savedId) {
        window.setTimeout(() => {
          navigate(`/app/reports/${encodeURIComponent(savedId)}`);
        }, 700);
      }
    } catch (err) {
      submittedRef.current = false;
      setSaveResult({
        type: 'error',
        message:
          err?.message ||
          'Failed to save session right now. Your local rep log is still preserved below.',
      });
    } finally {
      setSaving(false);
    }
  };

  const primaryAngle = getPrimaryAngleMeta(liveFrame?.angles, selectedExerciseId);
  const currentReps = liveFrame?.reps ?? 0;
  const currentPhase = liveFrame?.phase ?? 'standby';
  const velocityDrop = liveFrame?.velocity?.dropPercent ?? 0;
  const displayVelocity =
    liveFrame?.velocity?.concentric > 0
      ? liveFrame.velocity.concentric
      : liveFrame?.velocity?.current > 0
      ? liveFrame.velocity.current
      : null;

  const cardSurface = isLight
    ? 'bg-white border-kinetic-borderLight text-kinetic-ink shadow-cardLight'
    : 'bg-kinetic-card/85 border-kinetic-border text-kinetic-text shadow-soft';

  return (
    <div className="space-y-6">
      {/* Exercise Selector Bar */}
      <div className={`rounded-2xl border p-4 sm:p-5 ${cardSurface}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className={`text-xs font-semibold uppercase tracking-wider ${isLight ? 'text-luxe-ink' : 'text-kinetic-accent'}`}>
              Select Exercise
            </p>
            <p className={`text-xs mt-0.5 ${isLight ? 'text-kinetic-inkMuted' : 'text-kinetic-muted'}`}>
              {selectedExercise.cameraAngleHint}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                updateSetting(
                  'voiceLanguage',
                  settings.voiceLanguage === 'hinglish' ? 'en' : 'hinglish'
                )
              }
              title="Switch voice coaching language"
              className={`inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                isLight
                  ? 'border-kinetic-borderLight bg-kinetic-surface text-kinetic-ink hover:border-teal-600/40'
                  : 'border-white/10 bg-white/5 text-kinetic-accentLight hover:bg-white/10'
              }`}
            >
              {settings.voiceLanguage === 'hinglish' ? 'Hinglish' : 'English'}
            </button>

            <button
              type="button"
              onClick={() => updateSetting('voiceEnabled', !settings.voiceEnabled)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                settings.voiceEnabled
                  ? isLight
                    ? 'border-luxe-ink bg-luxe-ink text-luxe-lime'
                    : 'border-kinetic-accent/40 bg-kinetic-accent/15 text-kinetic-accentLight'
                  : isLight
                  ? 'border-slate-200 bg-slate-100 text-slate-600'
                  : 'border-white/10 bg-white/5 text-kinetic-muted'
              }`}
            >
              {settings.voiceEnabled ? (
                <Volume2 className="h-3.5 w-3.5" />
              ) : (
                <VolumeX className="h-3.5 w-3.5" />
              )}
              Voice {settings.voiceEnabled ? 'On' : 'Off'}
            </button>

            <button
              type="button"
              onClick={handleResetSession}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                isLight
                  ? 'border-slate-200 text-slate-700 hover:bg-slate-100'
                  : 'border-white/10 text-kinetic-muted hover:bg-white/10 hover:text-kinetic-text'
              }`}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {EXERCISES.map((ex) => {
            const active = selectedExerciseId === ex.id;
            return (
              <button
                key={ex.id}
                type="button"
                onClick={() => handleSelectExercise(ex.id)}
                className={`flex flex-col items-start rounded-xl border px-3.5 py-2.5 text-left transition-all ${
                  active
                    ? ex.backendSupported
                      ? 'border-kinetic-accent bg-kinetic-accent/15 text-kinetic-text shadow-sm'
                      : 'border-amber-400/60 bg-amber-500/15 text-amber-100'
                    : isLight
                    ? 'border-kinetic-borderLight bg-kinetic-surface/70 text-kinetic-ink hover:border-teal-600/30'
                    : 'border-white/10 bg-white/[0.03] text-kinetic-muted hover:bg-white/[0.07]'
                } ${active && isLight && ex.backendSupported ? '!text-luxe-ink !bg-luxe-lime/25 !border-luxe-ink' : ''}`}
              >
                <span className="text-sm font-bold">{ex.label}</span>
                <span
                  className={`mt-0.5 text-[10px] font-medium ${
                    ex.backendSupported
                      ? active
                        ? isLight
                          ? 'text-luxe-ink/80'
                          : 'text-kinetic-accentLight'
                        : isLight
                        ? 'text-kinetic-inkMuted'
                        : 'text-kinetic-muted'
                      : 'text-amber-400'
                  }`}
                >
                  {ex.backendSupported ? ex.category : 'Coming Soon'}
                </span>
              </button>
            );
          })}
        </div>

        {!selectedExercise.backendSupported && (
          <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-amber-400/35 bg-amber-500/10 p-3 text-xs text-amber-200">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-300" />
            <span>
              {import.meta.env.DEV ? (
                <>
                  <strong>Exercise Not Supported Yet:</strong> The backend contract currently
                  accepts <code className="font-mono">squat</code>,{' '}
                  <code className="font-mono">pushup</code>,{' '}
                  <code className="font-mono">deadlift</code>, and{' '}
                  <code className="font-mono">bicepCurl</code>. Rep counting and session submission
                  remain disabled until backend support is confirmed.
                </>
              ) : (
                'This exercise is coming soon. Tracking and saving are currently unavailable for it.'
              )}
            </span>
          </div>
        )}
      </div>

      {/* Main Split Workspace */}
      <div className="grid gap-6 xl:grid-cols-12">
        {/* Camera + Canvas Panel */}
        <div className="xl:col-span-8 space-y-4">
          <WebcamPanel
            engineExercise={engineExercise}
            isTrackingEnabled={selectedExercise.backendSupported}
            onBeforeStart={handleBeforeCameraStart}
            onCameraStateChange={setCameraActive}
            onPoseFrame={handlePoseFrame}
            onPoseStatusChange={setPoseStatus}
            light={isLight}
          />

          {/* Non-medical Disclaimer */}
          <div
            className={`flex items-start gap-2.5 rounded-2xl border p-3.5 text-xs leading-relaxed ${
              isLight
                ? 'border-kinetic-borderLight bg-white text-kinetic-inkMuted'
                : 'border-kinetic-border bg-white/[0.03] text-kinetic-muted'
            }`}
          >
            <Info className={`h-4 w-4 shrink-0 mt-0.5 ${isLight ? 'text-luxe-ink' : 'text-kinetic-accent'}`} />
            <span>
              Angle calculations, velocity estimates, and posture alerts are application
              estimates derived from 2D webcam landmarks. They are <strong>not</strong> medically
              validated posture or injury assessments.
            </span>
          </div>
        </div>

        {/* Live Telemetry Column */}
        <div className="xl:col-span-4 space-y-4">
          {/* Primary Counters */}
          <div className={`rounded-2xl border p-5 ${cardSurface}`}>
            <div className="flex items-center justify-between">
              <span className={`text-xs font-semibold uppercase tracking-wider ${isLight ? 'text-kinetic-inkMuted' : 'text-kinetic-muted'}`}>
                Live Rep Counter
              </span>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                  currentPhase === 'down' || currentPhase === 'bottom'
                    ? isLight
                      ? 'border-sky-500/40 bg-sky-100 text-sky-800'
                      : 'border-sky-400/35 bg-sky-500/15 text-sky-300'
                    : currentPhase === 'up'
                    ? isLight
                      ? 'border-emerald-500/40 bg-emerald-100 text-emerald-800'
                      : 'border-emerald-400/35 bg-emerald-500/15 text-emerald-300'
                    : isLight
                    ? 'border-luxe-ink/15 bg-luxe-stoneAlt text-kinetic-inkMuted'
                    : 'border-white/15 bg-white/5 text-kinetic-muted'
                }`}
              >
                {cameraActive && selectedExercise.backendSupported
                  ? currentPhase
                  : 'standby'}
              </span>
            </div>

            <div className="mt-3 flex items-baseline justify-between">
              <p className="font-mono text-5xl font-bold tracking-tight">
                {currentReps}
              </p>
              <div className="text-right">
                <p className={`text-[11px] font-medium ${isLight ? 'text-kinetic-ink' : 'text-kinetic-muted'}`}>Workout Timer</p>
                <p className={`font-mono text-lg font-semibold ${isLight ? 'text-kinetic-ink' : 'text-kinetic-accentLight'}`}>
                  {formatDuration(elapsedSec)}
                </p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2.5 text-xs">
              <div
                className={`rounded-xl p-3 ${
                  isLight ? 'bg-kinetic-surface' : 'bg-white/[0.04]'
                }`}
              >
                <p className={isLight ? 'font-medium text-kinetic-ink' : 'text-kinetic-muted'}>{primaryAngle.label}</p>
                <p className="mt-1 font-mono text-lg font-semibold">
                  {primaryAngle.value !== null && primaryAngle.value !== undefined
                    ? `${Math.round(primaryAngle.value)}°`
                    : '—'}
                </p>
              </div>

              <div
                className={`rounded-xl p-3 ${
                  isLight ? 'bg-kinetic-surface' : 'bg-white/[0.04]'
                }`}
              >
                <p className={isLight ? 'font-medium text-kinetic-ink' : 'text-kinetic-muted'}>Back Tilt</p>
                <p className="mt-1 font-mono text-lg font-semibold">
                  {liveFrame?.angles?.backTilt !== null &&
                  liveFrame?.angles?.backTilt !== undefined
                    ? `${Math.round(liveFrame.angles.backTilt)}°`
                    : '—'}
                </p>
              </div>

              <div
                className={`rounded-xl p-3 ${
                  isLight ? 'bg-kinetic-surface' : 'bg-white/[0.04]'
                }`}
              >
                <p className={isLight ? 'font-medium text-kinetic-ink' : 'text-kinetic-muted'}>Velocity</p>
                <p className="mt-1 font-mono text-lg font-semibold">
                  {displayVelocity !== null ? `${displayVelocity.toFixed(2)}` : '—'}
                </p>
              </div>

              <div
                className={`rounded-xl p-3 ${
                  isLight ? 'bg-kinetic-surface' : 'bg-white/[0.04]'
                }`}
              >
                <p className={isLight ? 'font-medium text-kinetic-ink' : 'text-kinetic-muted'}>Velocity Drop</p>
                <p
                  className={`mt-1 font-mono text-lg font-semibold ${
                    liveFrame?.meta?.fatigueDetected
                      ? 'text-rose-400'
                      : velocityDrop >= 25
                      ? 'text-amber-400'
                      : ''
                  }`}
                >
                  {liveFrame?.velocity?.baselineReady
                    ? `${Math.round(velocityDrop)}%`
                    : poseStatus === 'ready' && cameraActive
                    ? 'Calibrating'
                    : '—'}
                </p>
              </div>
            </div>

            {liveFrame?.meta?.message && cameraActive && (
              <p
                className={`mt-3 rounded-xl px-3 py-2 text-[11px] font-medium ${
                  liveFrame.meta.severity === 'high'
                    ? 'bg-rose-500/15 text-rose-200 border border-rose-400/30'
                    : liveFrame.meta.severity === 'caution'
                    ? 'bg-amber-500/15 text-amber-200 border border-amber-400/30'
                    : isLight
                    ? 'bg-kinetic-surface text-kinetic-inkMuted'
                    : 'bg-white/[0.04] text-kinetic-muted'
                }`}
              >
                {liveFrame.meta.message}
              </p>
            )}

            {/* Save Session Button */}
            <button
              type="button"
              onClick={handleSaveSession}
              disabled={
                saving ||
                submittedRef.current ||
                !selectedExercise.backendSupported ||
                currentReps === 0
              }
              className={`btn-primary mt-5 w-full py-3 ${
                isLight ? 'disabled:bg-luxe-stoneAlt disabled:text-luxe-inkMuted disabled:opacity-100' : ''
              }`}
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              {saving
                ? import.meta.env.DEV
                  ? 'Saving to Backend…'
                  : 'Saving Session…'
                : `Stop & Save Session (${currentReps} reps)`}
            </button>

            {saveResult && (
              <div
                className={`mt-3 rounded-xl border p-3 text-xs leading-relaxed ${
                  saveResult.type === 'success'
                    ? 'border-emerald-400/35 bg-emerald-500/10 text-emerald-200'
                    : 'border-rose-400/35 bg-rose-500/10 text-rose-200'
                }`}
              >
                <div className="flex items-start gap-2">
                  {saveResult.type === 'success' ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-300" />
                  ) : (
                    <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-rose-300" />
                  )}
                  <div>
                    <p>{saveResult.message}</p>
                    {saveResult.sessionId && (
                      <Link
                        to={`/app/reports/${encodeURIComponent(saveResult.sessionId)}`}
                        className="mt-1.5 inline-block font-semibold underline hover:text-white"
                      >
                        View Detailed Report →
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Real-Time Feedback Panel */}
          <div className={`rounded-2xl border p-5 ${cardSurface}`}>
            <h3 className="text-sm font-bold flex items-center gap-2">
              <ShieldAlert className={`h-4 w-4 ${isLight ? 'text-luxe-ink' : 'text-kinetic-accent'}`} />
              Real-Time Feedback
            </h3>

            {currentCue && (
              <div
                className={`mt-3 rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
                  currentCue.severity === 'danger'
                    ? 'border-rose-400/40 bg-rose-500/15 text-rose-200'
                    : 'border-amber-400/40 bg-amber-500/15 text-amber-200'
                }`}
              >
                {currentCue.message}
              </div>
            )}

            <div className="mt-3 max-h-56 overflow-y-auto space-y-2 pr-1">
              {feedbackLog.length === 0 ? (
                <p className={`text-xs ${isLight ? 'font-medium text-kinetic-ink' : 'text-kinetic-muted'}`}>
                  Rep completions and posture alerts will appear here once camera tracking detects
                  movement. No values are simulated.
                </p>
              ) : (
                feedbackLog.map((item) => (
                  <div
                    key={item.id}
                    className={`flex items-start gap-2.5 rounded-xl border px-3 py-2 text-xs ${
                      isLight
                        ? 'border-kinetic-borderLight bg-kinetic-surface/60'
                        : 'border-white/5 bg-white/[0.03]'
                    }`}
                  >
                    <span
                      className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${getStatusDotClass(
                        item.severity
                      )}`}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="leading-snug">{item.message}</p>
                      <p className={`mt-0.5 font-mono text-[10px] ${isLight ? 'font-medium text-kinetic-ink' : 'text-kinetic-muted'}`}>{item.time}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Recorded Form Cues */}
          <div className={`rounded-2xl border p-5 ${cardSurface}`}>
            <h3 className={`text-xs font-bold uppercase tracking-wider ${isLight ? 'text-kinetic-ink' : 'text-kinetic-muted'}`}>
              Setup & Form Checklist
            </h3>
            <ul className="mt-3 space-y-2 text-xs">
              {selectedExercise.formCues.map((cue) => (
                <li key={cue} className="flex items-start gap-2">
                  <CheckCircle2 className={`h-3.5 w-3.5 shrink-0 mt-0.5 ${isLight ? 'text-emerald-700' : 'text-kinetic-accent'}`} />
                  <span className={isLight ? 'font-medium text-kinetic-ink' : 'text-kinetic-muted'}>
                    {cue}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
