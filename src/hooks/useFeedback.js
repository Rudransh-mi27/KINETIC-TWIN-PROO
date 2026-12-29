import { useCallback, useRef } from 'react';
import { useSettings } from '../context/SettingsContext';
import { speak as ttsSpeak, stopSpeaking } from '../services/tts';
import {
  getFatigueCue,
  getMilestoneCue,
  getSessionSavedCue,
  getSessionStartCue,
} from '../utils/voicePrompts';

/**
 * Provides workout voice coaching via the ElevenLabs TTS backend proxy
 * (`src/services/tts.js`, with automatic Web Speech fallback) and Web Audio
 * buzzer alerts with configurable cooldown (3–5 seconds).
 */
export function useFeedback() {
  const { settings } = useSettings();
  const lastAlertAtRef = useRef(0);
  const lastSpokenRepRef = useRef(0);
  const fatigueSpokenRef = useRef(false);
  const sessionStartSpokenRef = useRef(false);
  const audioCtxRef = useRef(null);

  const speechSupported = true;
  const audioSupported =
    typeof window !== 'undefined' && Boolean(window.AudioContext || window.webkitAudioContext);

  const getAudioContext = useCallback(() => {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioCtx();
    }
    if (audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => {});
    }
    return audioCtxRef.current;
  }, []);

  const unlockAudio = useCallback(() => {
    if (settings.audioEnabled) {
      getAudioContext();
    }
  }, [getAudioContext, settings.audioEnabled]);

  const playBuzzer = useCallback(
    (severity = 'warning') => {
      if (!settings.audioEnabled) return false;
      const ctx = getAudioContext();
      if (!ctx) return false;

      try {
        const oscillator = ctx.createOscillator();
        const gainNode = ctx.createGain();
        oscillator.type = severity === 'danger' ? 'sawtooth' : 'triangle';
        oscillator.frequency.setValueAtTime(
          severity === 'danger' ? 320 : 520,
          ctx.currentTime
        );

        gainNode.gain.setValueAtTime(0.001, ctx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.14, ctx.currentTime + 0.02);
        gainNode.gain.exponentialRampToValueAtTime(
          0.001,
          ctx.currentTime + (severity === 'danger' ? 0.34 : 0.2)
        );

        oscillator.connect(gainNode);
        gainNode.connect(ctx.destination);
        oscillator.start();
        oscillator.stop(ctx.currentTime + (severity === 'danger' ? 0.36 : 0.22));
        return true;
      } catch {
        return false;
      }
    },
    [getAudioContext, settings.audioEnabled]
  );

  const speak = useCallback(
    (text) => {
      if (!settings.voiceEnabled || !text) return false;
      ttsSpeak(text, {
        rate: settings.voiceRate || 1.0,
        language: settings.voiceLanguage || 'en',
      });
      return true;
    },
    [settings.voiceEnabled, settings.voiceLanguage, settings.voiceRate]
  );

  /**
   * Triggers a posture/fatigue alert respecting the configured 3–5s cooldown.
   */
  const triggerAlert = useCallback(
    (message, severity = 'warning', { ignoreCooldown = false } = {}) => {
      const now = Date.now();
      const cooldownMs = (settings.alertCooldownSec || 4) * 1000;
      if (!ignoreCooldown && now - lastAlertAtRef.current < cooldownMs) {
        return false;
      }
      lastAlertAtRef.current = now;
      playBuzzer(severity);
      speak(message);
      return true;
    },
    [playBuzzer, settings.alertCooldownSec, speak]
  );

  /**
   * Announces a completed rep count (and milestone callout every 5 reps).
   */
  const announceRep = useCallback(
    (repNumber) => {
      if (repNumber === lastSpokenRepRef.current) return;
      lastSpokenRepRef.current = repNumber;
      if (!settings.voiceEnabled) return;

      if (settings.milestonesEnabled && repNumber > 0 && repNumber % 5 === 0) {
        speak(getMilestoneCue(repNumber, settings.voiceLanguage));
      } else {
        speak(`${repNumber}`);
      }
    },
    [settings.milestonesEnabled, settings.voiceEnabled, settings.voiceLanguage, speak]
  );

  /**
   * Speaks session start cue once per workout start.
   */
  const announceSessionStart = useCallback(
    (exerciseLabel) => {
      if (sessionStartSpokenRef.current) return;
      sessionStartSpokenRef.current = true;
      unlockAudio();
      speak(getSessionStartCue(exerciseLabel, settings.voiceLanguage));
    },
    [settings.voiceLanguage, speak, unlockAudio]
  );

  /**
   * Speaks fatigue warning once per set.
   */
  const announceFatigue = useCallback(() => {
    if (fatigueSpokenRef.current) return false;
    fatigueSpokenRef.current = true;
    playBuzzer('warning');
    speak(getFatigueCue(settings.voiceLanguage));
    return true;
  }, [playBuzzer, settings.voiceLanguage, speak]);

  /**
   * Speaks post-workout summary after session save succeeds.
   */
  const announceSessionSaved = useCallback(
    ({ totalReps, riskScore }) => {
      speak(
        getSessionSavedCue({
          totalReps,
          riskScore,
          language: settings.voiceLanguage,
        })
      );
    },
    [settings.voiceLanguage, speak]
  );

  const resetFeedbackState = useCallback(() => {
    lastAlertAtRef.current = 0;
    lastSpokenRepRef.current = 0;
    fatigueSpokenRef.current = false;
    sessionStartSpokenRef.current = false;
    stopSpeaking();
  }, []);

  return {
    playBuzzer,
    speak,
    stopSpeaking,
    triggerAlert,
    announceRep,
    announceSessionStart,
    announceFatigue,
    announceSessionSaved,
    resetFeedbackState,
    unlockAudio,
    speechSupported,
    audioSupported,
  };
}
