import { useCallback, useRef } from 'react';
import { useSettings } from '../context/SettingsContext';

/**
 * Provides voice feedback (Web Speech API) and buzzer alerts (Web Audio API)
 * with configurable cooldown (3–5 seconds) to avoid repetitive alert spam.
 */
export function useFeedback() {
  const { settings } = useSettings();
  const lastAlertAtRef = useRef(0);
  const lastSpokenRepRef = useRef(0);
  const audioCtxRef = useRef(null);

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
    (text, { priority = false } = {}) => {
      if (!settings.voiceEnabled) return false;
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;

      try {
        if (priority) {
          window.speechSynthesis.cancel();
        }
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = settings.voiceRate || 1.0;
        utterance.pitch = 1.0;
        window.speechSynthesis.speak(utterance);
        return true;
      } catch {
        return false;
      }
    },
    [settings.voiceEnabled, settings.voiceRate]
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
      speak(message, { priority: severity === 'danger' });
      return true;
    },
    [playBuzzer, settings.alertCooldownSec, speak]
  );

  /**
   * Announces a completed repetition count softly via voice if enabled.
   */
  const announceRep = useCallback(
    (repNumber) => {
      if (repNumber === lastSpokenRepRef.current) return;
      lastSpokenRepRef.current = repNumber;
      if (settings.voiceEnabled) {
        speak(`${repNumber}`, { priority: false });
      }
    },
    [settings.voiceEnabled, speak]
  );

  const resetFeedbackState = useCallback(() => {
    lastAlertAtRef.current = 0;
    lastSpokenRepRef.current = 0;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  return {
    playBuzzer,
    speak,
    triggerAlert,
    announceRep,
    resetFeedbackState,
    speechSupported: typeof window !== 'undefined' && 'speechSynthesis' in window,
    audioSupported:
      typeof window !== 'undefined' && Boolean(window.AudioContext || window.webkitAudioContext),
  };
}
