import { createContext, useContext, useEffect, useMemo, useState } from 'react';

const STORAGE_KEY = 'kinetictwin_pro_local_prefs_v1';

const DEFAULT_SETTINGS = {
  voiceEnabled: true,
  audioEnabled: true,
  alertCooldownSec: 4, // Configurable between 3 and 5 seconds
  voiceRate: 1.0,
  voiceLanguage: 'en', // 'en' | 'hinglish'
  milestonesEnabled: true,
  workspaceTheme: 'dark', // 'dark' | 'light'
};

const SettingsContext = createContext(null);

function loadInitialSettings() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw);
    return {
      voiceEnabled:
        typeof parsed.voiceEnabled === 'boolean' ? parsed.voiceEnabled : DEFAULT_SETTINGS.voiceEnabled,
      audioEnabled:
        typeof parsed.audioEnabled === 'boolean' ? parsed.audioEnabled : DEFAULT_SETTINGS.audioEnabled,
      alertCooldownSec:
        typeof parsed.alertCooldownSec === 'number'
          ? Math.min(5, Math.max(3, parsed.alertCooldownSec))
          : DEFAULT_SETTINGS.alertCooldownSec,
      voiceRate:
        typeof parsed.voiceRate === 'number'
          ? Math.min(1.4, Math.max(0.8, parsed.voiceRate))
          : DEFAULT_SETTINGS.voiceRate,
      voiceLanguage: parsed.voiceLanguage === 'hinglish' ? 'hinglish' : 'en',
      milestonesEnabled:
        typeof parsed.milestonesEnabled === 'boolean'
          ? parsed.milestonesEnabled
          : DEFAULT_SETTINGS.milestonesEnabled,
      workspaceTheme: parsed.workspaceTheme === 'light' ? 'light' : 'dark',
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(loadInitialSettings);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage quota or private-mode errors gracefully
    }
  }, [settings]);

  const updateSetting = (key, value) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  const resetSettings = () => {
    setSettings(DEFAULT_SETTINGS);
  };

  const value = useMemo(
    () => ({ settings, updateSetting, resetSettings }),
    [settings]
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) {
    throw new Error('useSettings must be used within a SettingsProvider');
  }
  return ctx;
}
