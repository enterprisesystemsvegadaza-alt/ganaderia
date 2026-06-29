import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useAuth } from './auth';
import { supabase, FarmSettings } from './supabase';

interface SettingsContextType {
  settings: FarmSettings | null;
  loading: boolean;
  updateSettings: (newSettings: FarmSettings) => void;
}

const SettingsContext = createContext<SettingsContextType>({
  settings: null,
  loading: true,
  updateSettings: () => {},
});

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<FarmSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const { user, loading: authLoading } = useAuth();

  useEffect(() => {
    if (authLoading) return;

    if (!user?.id) {
      setSettings(null);
      setLoading(false);
      return;
    }

    void loadSettings(user.id);
  }, [authLoading, user?.id]);

  const loadSettings = async (userId: string) => {
    setLoading(true);

    const { data: userSettings, error } = await supabase
      .from('farm_settings')
      .select('*')
      .eq('updated_by', userId)
      .maybeSingle();

    if (error) {
      console.error('Error loading farm settings:', error);
      setSettings(null);
      setLoading(false);
      return;
    }

    if (userSettings) {
      setSettings(userSettings as FarmSettings);
      setLoading(false);
      return;
    }

    const { data: legacySettings } = await supabase
      .from('farm_settings')
      .select('*')
      .eq('id', '00000000-0000-0000-0000-000000000001')
      .maybeSingle();

    if (legacySettings) {
      setSettings({ ...(legacySettings as FarmSettings), updated_by: userId });
    } else {
      setSettings(null);
    }

    setLoading(false);
  };

  const updateSettings = (newSettings: FarmSettings) => {
    setSettings(newSettings);
  };

  return (
    <SettingsContext.Provider value={{ settings, loading, updateSettings }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  return useContext(SettingsContext);
}
