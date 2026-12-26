import { useCallback, useEffect, useRef, useState } from 'react';
import { useSettings } from '../context/SettingsContext';
import {
  getFatigueCue,
  getMilestoneCue,
  getSessionSavedCue,
  getSessionStartCue,
} from '../utils/voicePrompts';

function pickDefaultVoice(voices) {
  if (!voices || voices.length === 0) return null;

  const lower = (v) => (v.lang || '').toLowerCase();
  const nameLower = (v) => (v.name || '').toLowerCase();
  const findByLang = (prefix) => voices.find((v) => lower(v).startsWith(prefix));

  // Prefer Google Hindi (hi-IN) first
  const googleHindi = voices.find(
    (v) =>
      lower(v).startsWith('hi-in') &&
      (nameLower(v).includes('google') || nameLower(v).includes('hindi') || nameLower(v).includes('हिन्दी'))
  );
  if (googleHindi) return googleHindi;

  return (
    findByLang('hi-in') ||
    findByLang('hi') ||
    findByLang('en-in') ||
    findByLang('en') ||
    voices[0]
  );
}

/**
 * Provides voice feedback (Web Speech API) and buzzer alerts (Web Audio API)
 * with configurable cooldown (3–5 seconds), English/Hinglish coaching cues,
 * defaulting to Google Hindi (hi-IN) when available in the browser.
 */
export function useFeedback() {
  const { settings } = useSettings();
  const lastAlertAtRef = useRef(0);
  const lastSpokenRepRef = useRef(0);
  const fatigueSpokenRef = useRef(false);
  const sessionStartSpokenRef = useRef(false);
  const audioCtxRef = useRef(null);

  const speechSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const audioSupported =
    typeof window !== 'undefined' && Boolean(window.AudioContext || window.webkitAudioContext);

  const [voices, setVoices] = useState([]);

  useEffect(() => {
    if (!speechSupported) return;
    const loadVoices = () => {
      try {
        const list = window.speechSynthesis.getVoices() || [];
        setVoices(list);
      } catch {
        // Ignore browser voice enumeration errors
      }
    };
    loadVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', loadVoices);
    };
  }, [speechSupported]);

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
    (text, { priority = false } = {}) => {
      if (!settings.voiceEnabled || !text) return false;
      if (!speechSupported) return false;

      try {
        if (priority) {
          window.speechSynthesis.cancel();
        }
        const utterance = new SpeechSynthesisUtterance(text);
        const chosenVoice = pickDefaultVoice(voices);
        if (chosenVoice) {
          utterance.voice = chosenVoice;
          utterance.lang = chosenVoice.lang;
        } else {
          utterance.lang = 'hi-IN';
        }
        utterance.rate = settings.voiceRate || 1.0;
        utterance.pitch = 1.0;
        window.speechSynthesis.speak(utterance);
        return true;
      } catch {
        return false;
      }
    },
    [settings.voiceEnabled, settings.voiceRate, speechSupported, voices]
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
   * Announces a completed rep count locally (and plays milestone callout every 5 reps).
   */
  const announceRep = useCallback(
    (repNumber) => {
      if (repNumber === lastSpokenRepRef.current) return;
      lastSpokenRepRef.current = repNumber;
      if (!settings.voiceEnabled) return;

      if (settings.milestonesEnabled && repNumber > 0 && repNumber % 5 === 0) {
        speak(getMilestoneCue(repNumber, settings.voiceLanguage), { priority: false });
      } else {
        speak(`${repNumber}`, { priority: false });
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
      speak(getSessionStartCue(exerciseLabel, settings.voiceLanguage), { priority: true });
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
    speak(getFatigueCue(settings.voiceLanguage), { priority: true });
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
        }),
        { priority: true }
      );
    },
    [settings.voiceLanguage, speak]
  );

  const resetFeedbackState = useCallback(() => {
    lastAlertAtRef.current = 0;
    lastSpokenRepRef.current = 0;
    fatigueSpokenRef.current = false;
    sessionStartSpokenRef.current = false;
    if (speechSupported) {
      window.speechSynthesis.cancel();
    }
  }, [speechSupported]);

  return {
    playBuzzer,
    speak,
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
