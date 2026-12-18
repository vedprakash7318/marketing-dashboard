import { createContext, useContext, useEffect, useState } from 'react';
import analyticsService from '../services/analyticsService';
import apiClient from '../services/apiClient';

const STORAGE_KEY = 'digicoders_sales_settings_v1';

export const DEFAULT_SETTINGS = {
  inactivityDays: 90,
  recentWarningDays: 45,
  currency: 'INR',
  includePendingRevenue: false,
  compactTables: false,
  defaultDatePreset: 'last_30_days',
  dataSourceMode: 'mock',
  apiBaseUrl: '/api/v1',
  companyName: 'DigiCoders Technologies',
};

const SettingsContext = createContext(null);

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(() => {
    if (typeof window === 'undefined') return DEFAULT_SETTINGS;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return DEFAULT_SETTINGS;
      return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
    } catch {
      return DEFAULT_SETTINGS;
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // ignore storage quota issues
    }
    analyticsService.setMode(settings.dataSourceMode);
    if (settings.apiBaseUrl) {
      apiClient.defaults.baseURL = settings.apiBaseUrl;
    }
  }, [settings]);

  const updateSettings = (patch) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  };

  const resetSettings = () => {
    setSettings(DEFAULT_SETTINGS);
  };

  return (
    <SettingsContext.Provider value={{ settings, updateSettings, resetSettings }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used within SettingsProvider');
  return ctx;
}
