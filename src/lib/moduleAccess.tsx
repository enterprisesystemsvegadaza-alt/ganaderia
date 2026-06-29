import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { supabase } from './supabase';
import { useAuth } from './auth';

export interface ModuleAccess {
  id: string;
  module_key: string;
  enabled_for_workers: boolean;
  label: string;
  updated_by: string | null;
}

interface ModuleAccessContextType {
  access: Record<string, ModuleAccess>;
  loading: boolean;
  isModuleEnabled: (moduleKey: string) => boolean;
  refresh: () => void;
}

const ModuleAccessContext = createContext<ModuleAccessContextType>({
  access: {},
  loading: true,
  isModuleEnabled: () => true,
  refresh: () => {},
});

export function ModuleAccessProvider({ children }: { children: ReactNode }) {
  const { profile, user, loading: authLoading } = useAuth();
  const [access, setAccess] = useState<Record<string, ModuleAccess>>({});
  const [loading, setLoading] = useState(true);

  const load = async () => {
    if (!user?.id) {
      setAccess({});
      setLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from('module_access')
      .select('*')
      .eq('updated_by', user.id);

    if (error) {
      console.error('Error loading module access:', error);
      setAccess({});
      setLoading(false);
      return;
    }

    const map: Record<string, ModuleAccess> = {};
    if (data) {
      for (const row of data as ModuleAccess[]) {
        map[row.module_key] = row;
      }
    }

    if (Object.keys(map).length === 0) {
      const { data: fallbackData } = await supabase
        .from('module_access')
        .select('*')
        .is('updated_by', null);

      if (fallbackData) {
        for (const row of fallbackData as ModuleAccess[]) {
          map[row.module_key] = row;
        }
      }
    }

    setAccess(map);
    setLoading(false);
  };

  useEffect(() => {
    if (!authLoading) {
      void load();
    }
  }, [authLoading, user?.id]);

  const isModuleEnabled = (moduleKey: string): boolean => {
    if (!profile) return false;
    if (profile.role === 'admin') return true;
    const entry = access[moduleKey];
    if (!entry) return true;
    return entry.enabled_for_workers;
  };

  const refresh = () => {
    load();
  };

  return (
    <ModuleAccessContext.Provider value={{ access, loading, isModuleEnabled, refresh }}>
      {children}
    </ModuleAccessContext.Provider>
  );
}

export function useModuleAccess() {
  return useContext(ModuleAccessContext);
}
