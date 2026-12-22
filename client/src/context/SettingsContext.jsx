import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../api/client';
import { useAuth } from './AuthContext';

const SettingsContext = createContext(null);

const DEFAULT_SETTINGS = {
  hotel_name: 'GrandStay Hotel & Suites',
  hotel_address: '420 Harbor Boulevard, Downtown District',
  hotel_phone: '+1-555-0100',
  hotel_email: 'concierge@grandstay.local',
  tax_rate: 10,
  currency: 'USD',
  check_in_time: '15:00',
  check_out_time: '12:00',
};

export function SettingsProvider({ children }) {
  const { user } = useAuth();
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);

  const refreshSettings = useCallback(async () => {
    if (!user) return;
    try {
      const res = await api.settings.get();
      if (res?.data) {
        setSettings(res.data);
      }
    } catch {
      // Keep default settings if fetch fails
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      refreshSettings();
    } else {
      setSettings(DEFAULT_SETTINGS);
    }
  }, [user, refreshSettings]);

  return (
    <SettingsContext.Provider value={{ settings, setSettings, refreshSettings }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used inside SettingsProvider');
  return ctx;
}
