import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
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
import { EXERCISES, getExerciseById } from '../utils/exercises';
import {
  buildSessionPayload,
  computeSessionRiskScore,
  createInitialTrackerState,
  processPoseFrame,
} from '../utils/repTracker';
import { getPostureCue } from '../utils/voicePrompts';
import { formatDuration, getStatusDotClass } from '../utils/formatters';
import { saveSession } from '../services/api';
import { useFeedback } from '../hooks/useFeedback';
import { useSettings } from '../context/SettingsContext';

export default function LiveWorkout() {
  const { isLight } = useOutletContext();
  const { settings, updateSetting } = useSettings();
  const {
    triggerAlert,
    announceRep,
    announceSessionStart,
    announceFatigue,
    announceSessionSaved,
    resetFeedbackState,
  } = useFeedback();

  const [selectedExerciseId, setSelectedExerciseId] = useState('squat');
  const [cameraActive, setCameraActive] = useState(false);
  const [poseStatus, setPoseStatus] = useState('idle');

  const [liveMetrics, setLiveMetrics] = useState(null);
  const [trackerSnapshot, setTrackerSnapshot] = useState(createInitialTrackerState);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [feedbackLog, setFeedbackLog] = useState([]);
  const [currentCue, setCurrentCue] = useState(null);

  const [saving, setSaving] = useState(false);
  const [saveResult, setSaveResult] = useState(null); // { type: 'success' | 'error', message, sessionId? }

  const trackerRef = useRef(createInitialTrackerState());
  const submittedRef = useRef(false);
  const sessionStartRef = useRef(null);
  const selectedExercise = getExerciseById(selectedExerciseId);

  // Elapsed workout timer while camera is active and exercise is supported
  useEffect(() => {
    if (!cameraActive || !selectedExercise.backendSupported) return;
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

  const handleMetrics = useCallback(
    (metrics, timestampMs) => {
      setLiveMetrics(metrics);
      if (!metrics || !selectedExercise.backendSupported) return;

      const prevFatigue = trackerRef.current.fatigueDetected;
      const { state, completedRep, liveFeedback } = processPoseFrame(
        trackerRef.current,
        metrics,
        selectedExerciseId,
        timestampMs
      );
      trackerRef.current = state;
      setTrackerSnapshot(state);

      if (liveFeedback) {
        setCurrentCue(liveFeedback);
        const spokenCue = getPostureCue(
          liveFeedback.type,
          selectedExerciseId,
          settings.voiceLanguage
        );
        const fired = triggerAlert(spokenCue, liveFeedback.severity);
        if (fired) {
          appendLog({
            severity: liveFeedback.severity,
            message: liveFeedback.message,
          });
        }
      } else {
        setCurrentCue(null);
      }

      if (!prevFatigue && state.fatigueDetected) {
        announceFatigue();
        appendLog({
          severity: 'warning',
          message: `Fatigue drop detected at rep ${state.fatigueAtRep ?? state.repNumber}.`,
        });
      }

      if (completedRep) {
        announceRep(completedRep.repNumber);
        appendLog({
          severity: completedRep.status,
          message: completedRep.alert
            ? completedRep.alert
            : `Rep ${completedRep.repNumber} completed · ${completedRep.velocity} m/s est.`,
        });
      }
    },
    [
      selectedExerciseId,
      selectedExercise.backendSupported,
      settings.voiceLanguage,
      triggerAlert,
      announceFatigue,
      announceRep,
      appendLog,
    ]
  );

  const handleResetSession = () => {
    const fresh = createInitialTrackerState();
    trackerRef.current = fresh;
    setTrackerSnapshot(fresh);
    setLiveMetrics(null);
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
    handleResetSession();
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
    if (trackerSnapshot.reps.length === 0) {
      setSaveResult({
        type: 'error',
        message: 'Complete at least one tracked repetition before saving the session.',
      });
      return;
    }

    const payload = buildSessionPayload(
      trackerRef.current,
      selectedExercise.backendValue,
      Math.max(1, elapsedSec)
    );
    if (submittedRef.current || saving) return;
    setSaving(true);

    try {
      const response = await saveSession(payload);
      const savedId = response?.data?.id || response?.id || null;
      const riskScore = computeSessionRiskScore(payload.reps, payload.fatigueDetected);
      setSaveResult({
        type: 'success',
        message: 'Workout session confirmed and saved.',
        sessionId: savedId,
      });
      announceSessionSaved({ totalReps: payload.totalReps, riskScore });
    } catch (err) {
      submittedRef.current = false;

      setSaveResult({
        type: 'error',
        message: err?.message || 'Failed to save session to backend. Your local rep log is still preserved below.',
      });
    } finally {
      setSaving(false);
    }
  };

  const latestVelocity =
    trackerSnapshot.reps.length > 0
      ? trackerSnapshot.reps[trackerSnapshot.reps.length - 1].velocity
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
            <p className="text-xs font-semibold uppercase tracking-wider text-kinetic-accent">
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
                  ? 'border-kinetic-accent/40 bg-kinetic-accent/15 text-kinetic-accentLight'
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
                } ${active && isLight && ex.backendSupported ? '!text-kinetic-ink !bg-teal-50 !border-teal-600' : ''}`}
              >
                <span className="text-sm font-bold">{ex.label}</span>
                <span
                  className={`mt-0.5 text-[10px] font-medium ${
                    ex.backendSupported
                      ? active
                        ? isLight
                          ? 'text-teal-700'
                          : 'text-kinetic-accentLight'
                        : isLight
                        ? 'text-kinetic-inkMuted'
                        : 'text-kinetic-muted'
                      : 'text-amber-400'
                  }`}
                >
                  {ex.backendSupported ? ex.category : 'Pending Backend Enum'}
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
            exerciseId={selectedExerciseId}
            isTrackingEnabled={selectedExercise.backendSupported}
            onCameraStateChange={setCameraActive}
            onMetrics={handleMetrics}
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
            <Info className="h-4 w-4 shrink-0 mt-0.5 text-kinetic-accent" />
            <span>
              Angle calculations, velocity estimates (normalized from torso length), and posture
              alerts are application estimates derived from 2D webcam landmarks. They are{' '}
              <strong>not</strong> medically validated posture or injury assessments.
            </span>
          </div>
        </div>

        {/* Live Telemetry Column */}
        <div className="xl:col-span-4 space-y-4">
          {/* Primary Counters */}
          <div className={`rounded-2xl border p-5 ${cardSurface}`}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-kinetic-muted">
                Live Rep Counter
              </span>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                  trackerSnapshot.phase === 'eccentric'
                    ? 'border-sky-400/35 bg-sky-500/15 text-sky-300'
                    : trackerSnapshot.phase === 'concentric'
                    ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-300'
                    : 'border-white/15 bg-white/5 text-kinetic-muted'
                }`}
              >
                {cameraActive && selectedExercise.backendSupported
                  ? trackerSnapshot.phase
                  : 'standby'}
              </span>
            </div>

            <div className="mt-3 flex items-baseline justify-between">
              <p className="font-mono text-5xl font-bold tracking-tight">
                {trackerSnapshot.repNumber}
              </p>
              <div className="text-right">
                <p className="text-[11px] text-kinetic-muted">Workout Timer</p>
                <p className="font-mono text-lg font-semibold text-kinetic-accentLight">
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
                <p className="text-kinetic-muted">
                  {liveMetrics?.primaryLabel || 'Primary Angle'}
                </p>
                <p className="mt-1 font-mono text-lg font-semibold">
                  {liveMetrics?.primaryAngle !== null && liveMetrics?.primaryAngle !== undefined
                    ? `${Math.round(liveMetrics.primaryAngle)}°`
                    : '—'}
                </p>
              </div>

              <div
                className={`rounded-xl p-3 ${
                  isLight ? 'bg-kinetic-surface' : 'bg-white/[0.04]'
                }`}
              >
                <p className="text-kinetic-muted">Back Tilt Est.</p>
                <p className="mt-1 font-mono text-lg font-semibold">
                  {liveMetrics?.backTilt !== null && liveMetrics?.backTilt !== undefined
                    ? `${Math.round(liveMetrics.backTilt)}°`
                    : '—'}
                </p>
              </div>

              <div
                className={`rounded-xl p-3 ${
                  isLight ? 'bg-kinetic-surface' : 'bg-white/[0.04]'
                }`}
              >
                <p className="text-kinetic-muted">Last Rep Velocity</p>
                <p className="mt-1 font-mono text-lg font-semibold">
                  {latestVelocity !== null ? `${latestVelocity} m/s` : '—'}
                </p>
              </div>

              <div
                className={`rounded-xl p-3 ${
                  isLight ? 'bg-kinetic-surface' : 'bg-white/[0.04]'
                }`}
              >
                <p className="text-kinetic-muted">Status</p>
                <p className="mt-1 text-sm font-semibold capitalize">
                  {poseStatus === 'ready' && cameraActive
                    ? trackerSnapshot.fatigueDetected
                      ? 'Fatigue Noted'
                      : 'Tracking'
                    : poseStatus === 'unavailable'
                    ? 'Fallback'
                    : 'Idle'}
                </p>
              </div>
            </div>

            {/* Save Session Button */}
            <button
              type="button"
              onClick={handleSaveSession}
              disabled={
                saving ||
                submittedRef.current ||
                !selectedExercise.backendSupported ||
                trackerSnapshot.reps.length === 0
              }
              className="btn-primary mt-5 w-full py-3"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              {saving ? 'Saving to Backend…' : `Save Session (${trackerSnapshot.reps.length} reps)`}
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
              <ShieldAlert className="h-4 w-4 text-kinetic-accent" />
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
                <p className={`text-xs ${isLight ? 'text-kinetic-inkMuted' : 'text-kinetic-muted'}`}>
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
                      <p className="mt-0.5 font-mono text-[10px] text-kinetic-muted">{item.time}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Recorded Form Cues */}
          <div className={`rounded-2xl border p-5 ${cardSurface}`}>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-kinetic-muted">
              Setup & Form Checklist
            </h3>
            <ul className="mt-3 space-y-2 text-xs">
              {selectedExercise.formCues.map((cue) => (
                <li key={cue} className="flex items-start gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 mt-0.5 text-kinetic-accent" />
                  <span className={isLight ? 'text-kinetic-inkMuted' : 'text-kinetic-muted'}>
                    {cue}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Recorded Rep Table for current session */}
      {trackerSnapshot.reps.length > 0 && (
        <section className={`rounded-2xl border p-5 sm:p-6 ${cardSurface}`}>
          <h3 className="text-base font-bold">Recorded Repetitions (Current Session)</h3>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr
                  className={`border-b ${
                    isLight ? 'border-kinetic-borderLight text-kinetic-inkMuted' : 'border-kinetic-border text-kinetic-muted'
                  }`}
                >
                  <th className="py-2.5 pr-4 font-semibold">Rep</th>
                  <th className="py-2.5 px-4 font-semibold">Min Knee θ</th>
                  <th className="py-2.5 px-4 font-semibold">Max Back Tilt</th>
                  <th className="py-2.5 px-4 font-semibold">Eccentric</th>
                  <th className="py-2.5 px-4 font-semibold">Concentric</th>
                  <th className="py-2.5 px-4 font-semibold">Velocity (est.)</th>
                  <th className="py-2.5 pl-4 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="font-mono divide-y divide-white/5">
                {trackerSnapshot.reps.map((rep) => (
                  <tr key={rep.repNumber}>
                    <td className="py-2.5 pr-4 font-semibold">#{rep.repNumber}</td>
                    <td className="py-2.5 px-4">{rep.minKneeAngle}°</td>
                    <td className="py-2.5 px-4">{rep.maxBackTilt}°</td>
                    <td className="py-2.5 px-4">{rep.eccentricSec}s</td>
                    <td className="py-2.5 px-4">{rep.concentricSec}s</td>
                    <td className="py-2.5 px-4">{rep.velocity} m/s</td>
                    <td className="py-2.5 pl-4 font-sans capitalize">
                      <span className="inline-flex items-center gap-1.5">
                        <span className={`h-2 w-2 rounded-full ${getStatusDotClass(rep.status)}`} />
                        {rep.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
