import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  Camera,
  CheckCircle2,
  Info,
  Moon,
  RefreshCw,
  RotateCcw,
  Sun,
  Volume2,
  Bell,
  Server,
} from 'lucide-react';
import { useSettings } from '../context/SettingsContext';
import { useFeedback } from '../hooks/useFeedback';
import { getVoiceTestCue } from '../utils/voicePrompts';

export default function Settings() {
  const { health, isLight } = useOutletContext();
  const { settings, updateSetting, resetSettings } = useSettings();
  const { playBuzzer, speak, speechSupported, audioSupported } = useFeedback();

  const [cameraPerm, setCameraPerm] = useState('checking'); // 'granted' | 'denied' | 'prompt' | 'unknown'

  const checkCameraPermission = async () => {
    try {
      if (!navigator.permissions?.query) {
        setCameraPerm('unknown');
        return;
      }
      const res = await navigator.permissions.query({ name: 'camera' });
      setCameraPerm(res.state);
    } catch {
      setCameraPerm('unknown');
    }
  };

  useEffect(() => {
    checkCameraPermission();
  }, []);

  const cardSurface = isLight
    ? 'bg-white border-kinetic-borderLight text-kinetic-ink shadow-cardLight'
    : 'bg-kinetic-card/85 border-kinetic-border text-kinetic-text shadow-soft';

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Honest local-storage notice */}
      <div
        className={`flex items-start gap-2.5 rounded-2xl border p-4 text-xs leading-relaxed ${
          isLight
            ? 'border-teal-200 bg-teal-50 text-teal-900'
            : 'border-kinetic-accent/30 bg-kinetic-accent/10 text-kinetic-accentLight'
        }`}
      >
        <Info className="h-4 w-4 shrink-0 mt-0.5" />
        <span>
          Preferences on this page are stored locally in your browser via{' '}
          <code className="font-mono">localStorage</code>. No account or login is required — your
          workout history is automatically tied to this device.
        </span>
      </div>

      {/* Voice & Audio Feedback */}
      <section className={`rounded-2xl border p-6 space-y-5 ${cardSurface}`}>
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold flex items-center gap-2">
              <Volume2 className="h-4 w-4 text-kinetic-accent" />
              Voice & Audio Feedback
            </h2>
            <p className={`text-xs mt-1 ${isLight ? 'text-kinetic-inkMuted' : 'text-kinetic-muted'}`}>
              Configure Web Speech API voice cues and Web Audio API buzzer notifications.
            </p>
          </div>
          <button
            type="button"
            onClick={resetSettings}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
              isLight
                ? 'border-kinetic-borderLight text-kinetic-inkMuted hover:bg-kinetic-surface'
                : 'border-white/10 text-kinetic-muted hover:bg-white/5'
            }`}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>

        {/* Voice toggle */}
        <div className="flex items-center justify-between gap-4 border-t border-white/10 pt-4">
          <div>
            <p className="text-sm font-semibold">Voice Feedback (Web Speech API)</p>
            <p className={`text-xs ${isLight ? 'text-kinetic-inkMuted' : 'text-kinetic-muted'}`}>
              {speechSupported
                ? 'Speaks rep counts and posture cues during live tracking.'
                : 'Not supported in this browser.'}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.voiceEnabled}
            onClick={() => updateSetting('voiceEnabled', !settings.voiceEnabled)}
            className={`relative h-7 w-12 rounded-full transition-colors ${
              settings.voiceEnabled ? 'bg-kinetic-accent' : 'bg-slate-600/60'
            }`}
          >
            <span
              className={`absolute top-1 left-1 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                settings.voiceEnabled ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* Audio buzzer toggle */}
        <div className="flex items-center justify-between gap-4 border-t border-white/10 pt-4">
          <div>
            <p className="text-sm font-semibold">Audio Alert Buzzer (Web Audio API)</p>
            <p className={`text-xs ${isLight ? 'text-kinetic-inkMuted' : 'text-kinetic-muted'}`}>
              {audioSupported
                ? 'Plays subtle tone alerts on posture warnings or fatigue drop.'
                : 'Not supported in this browser.'}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.audioEnabled}
            onClick={() => updateSetting('audioEnabled', !settings.audioEnabled)}
            className={`relative h-7 w-12 rounded-full transition-colors ${
              settings.audioEnabled ? 'bg-kinetic-accent' : 'bg-slate-600/60'
            }`}
          >
            <span
              className={`absolute top-1 left-1 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                settings.audioEnabled ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* Voice language toggle (English / Hinglish) */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-4">
          <div>
            <p className="text-sm font-semibold">Coaching Language</p>
            <p className={`text-xs ${isLight ? 'text-kinetic-inkMuted' : 'text-kinetic-muted'}`}>
              Switch spoken coaching cues between English and Hinglish.
            </p>
          </div>
          <div className="inline-flex rounded-full border border-white/10 bg-black/10 p-1">
            {[
              { id: 'en', label: 'English' },
              { id: 'hinglish', label: 'Hinglish' },
            ].map((lang) => {
              const active = settings.voiceLanguage === lang.id;
              return (
                <button
                  key={lang.id}
                  type="button"
                  onClick={() => updateSetting('voiceLanguage', lang.id)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                    active
                      ? 'bg-kinetic-accent text-kinetic-bg shadow-sm'
                      : isLight
                      ? 'text-kinetic-inkMuted hover:text-kinetic-ink'
                      : 'text-kinetic-muted hover:text-kinetic-text'
                  }`}
                >
                  {lang.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Milestones toggle */}
        <div className="flex items-center justify-between gap-4 border-t border-white/10 pt-4">
          <div>
            <p className="text-sm font-semibold">Milestone Callouts</p>
            <p className={`text-xs ${isLight ? 'text-kinetic-inkMuted' : 'text-kinetic-muted'}`}>
              Speaks encouraging cues every 5th rep (5, 10, 15, …).
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.milestonesEnabled}
            onClick={() => updateSetting('milestonesEnabled', !settings.milestonesEnabled)}
            className={`relative h-7 w-12 rounded-full transition-colors ${
              settings.milestonesEnabled ? 'bg-kinetic-accent' : 'bg-slate-600/60'
            }`}
          >
            <span
              className={`absolute top-1 left-1 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                settings.milestonesEnabled ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* Cooldown slider */}
        <div className="border-t border-white/10 pt-4">
          <div className="flex items-center justify-between text-sm">
            <label htmlFor="cooldown-slider" className="font-semibold flex items-center gap-2">
              <Bell className="h-4 w-4 text-kinetic-accent" />
              Alert Cooldown
            </label>
            <span className="font-mono text-xs font-semibold text-kinetic-accentLight">
              {settings.alertCooldownSec}s
            </span>
          </div>
          <input
            id="cooldown-slider"
            type="range"
            min={3}
            max={5}
            step={0.5}
            value={settings.alertCooldownSec}
            onChange={(e) => updateSetting('alertCooldownSec', Number(e.target.value))}
            className="mt-2.5 w-full accent-kinetic-accent"
          />
          <p className={`mt-1 text-xs ${isLight ? 'text-kinetic-inkMuted' : 'text-kinetic-muted'}`}>
            Recommended 3–5 seconds to prevent continuously repeating cues.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5 pt-1">
          <button
            type="button"
            onClick={() =>
              speak(getVoiceTestCue(settings.voiceLanguage), { priority: true })
            }
            disabled={!settings.voiceEnabled || !speechSupported}
            className={`rounded-full border px-4 py-2 text-xs font-semibold disabled:opacity-40 ${
              isLight
                ? 'border-kinetic-borderLight hover:bg-kinetic-surface'
                : 'border-kinetic-border hover:bg-white/5'
            }`}
          >
            Test Voice Cue
          </button>
          <button
            type="button"
            onClick={() => playBuzzer('warning')}
            disabled={!settings.audioEnabled || !audioSupported}
            className={`rounded-full border px-4 py-2 text-xs font-semibold disabled:opacity-40 ${
              isLight
                ? 'border-kinetic-borderLight hover:bg-kinetic-surface'
                : 'border-kinetic-border hover:bg-white/5'
            }`}
          >
            Test Buzzer
          </button>
        </div>
      </section>

      {/* Theme Preference */}
      <section className={`rounded-2xl border p-6 ${cardSurface}`}>
        <h2 className="text-base font-bold">Workspace Appearance</h2>
        <p className={`text-xs mt-1 ${isLight ? 'text-kinetic-inkMuted' : 'text-kinetic-muted'}`}>
          Switch the dashboard workspace between balanced dark teal and crisp light surfaces.
        </p>

        <div className="mt-4 grid grid-cols-2 gap-3">
          {[
            { id: 'dark', label: 'Deep Teal Dark', icon: Moon },
            { id: 'light', label: 'Clean Surface Light', icon: Sun },
          ].map(({ id, label, icon: Icon }) => {
            const active = settings.workspaceTheme === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => updateSetting('workspaceTheme', id)}
                className={`flex items-center justify-center gap-2 rounded-2xl border py-3.5 text-sm font-semibold transition-all ${
                  active
                    ? 'border-kinetic-accent bg-kinetic-accent/15 text-kinetic-accentLight'
                    : isLight
                    ? 'border-kinetic-borderLight bg-kinetic-surface text-kinetic-inkMuted'
                    : 'border-white/10 bg-white/[0.03] text-kinetic-muted hover:bg-white/5'
                } ${active && isLight ? '!text-kinetic-bg !bg-teal-50 !border-teal-600' : ''}`}
              >
                <Icon className="h-4 w-4" />
                {label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Camera Permission Information */}
      <section className={`rounded-2xl border p-6 ${cardSurface}`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-bold flex items-center gap-2">
              <Camera className="h-4 w-4 text-kinetic-accent" />
              Camera Permission Status
            </h2>
            <p className={`text-xs mt-1 ${isLight ? 'text-kinetic-inkMuted' : 'text-kinetic-muted'}`}>
              Used solely on-device for MediaPipe Pose landmark detection.
            </p>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold capitalize ${
              cameraPerm === 'granted'
                ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-300'
                : cameraPerm === 'denied'
                ? 'border-rose-400/35 bg-rose-500/15 text-rose-300'
                : 'border-white/15 bg-white/5 text-kinetic-muted'
            }`}
          >
            {cameraPerm === 'granted' && <CheckCircle2 className="h-3.5 w-3.5" />}
            {cameraPerm}
          </span>
        </div>
        <button
          type="button"
          onClick={checkCameraPermission}
          className={`mt-4 inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold ${
            isLight
              ? 'border-kinetic-borderLight hover:bg-kinetic-surface'
              : 'border-kinetic-border hover:bg-white/5'
          }`}
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Re-check Permission
        </button>
      </section>

      {/* System Status Section */}
      <section className={`rounded-2xl border p-6 space-y-4 ${cardSurface}`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-bold flex items-center gap-2">
              <Server className="h-4 w-4 text-kinetic-accent" />
              {import.meta.env.DEV ? 'Backend API Configuration' : 'System Status'}
            </h2>
            {import.meta.env.DEV && health.apiBaseUrl ? (
              <p className="mt-1 font-mono text-xs text-kinetic-accentLight break-all">
                {health.apiBaseUrl}
              </p>
            ) : (
              <p className={`mt-1 text-xs font-medium ${isLight ? 'text-kinetic-inkMuted' : 'text-kinetic-muted'}`}>
                {health.status === 'online'
                  ? 'All services operational.'
                  : health.status === 'checking'
                  ? 'Checking service availability…'
                  : 'Service is temporarily unavailable.'}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={health.recheck}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold ${
              isLight
                ? 'border-kinetic-borderLight hover:bg-kinetic-surface'
                : 'border-kinetic-border hover:bg-white/5'
            }`}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${health.status === 'checking' ? 'animate-spin' : ''}`} />
            {import.meta.env.DEV ? 'Check /health' : 'Check Status'}
          </button>
        </div>
      </section>
    </div>
  );
}
