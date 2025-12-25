import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { modeAccentColors, AppMode } from '@/lib/navigation';

export type { AppMode } from '@/lib/navigation';

interface AppModeContextType {
  appMode: AppMode;
  setAppMode: (mode: AppMode) => void;
}

const AppModeContext = createContext<AppModeContextType | undefined>(undefined);

export function AppModeProvider({ children }: { children: React.ReactNode }) {
  const [appMode, setAppModeState] = useState<AppMode>(() => {
    const stored = localStorage.getItem('pivt-app-mode');
    if (stored && ['manda', 'credit', 'treasury', 'admin'].includes(stored)) {
      return stored as AppMode;
    }
    return 'manda';
  });

  const setAppMode = useCallback((mode: AppMode) => {
    setAppModeState((prev) => {
      console.log('[PIVT] Mode switching from', prev, 'to', mode);
      return mode;
    });
  }, []);

  useEffect(() => {
    localStorage.setItem('pivt-app-mode', appMode);
    // Update CSS accent variable
    document.documentElement.style.setProperty('--accent', modeAccentColors[appMode]);
    document.documentElement.style.setProperty('--ring', modeAccentColors[appMode]);
  }, [appMode]);

  return (
    <AppModeContext.Provider value={{ appMode, setAppMode }}>
      {children}
    </AppModeContext.Provider>
  );
}

export function useAppMode() {
  const context = useContext(AppModeContext);
  if (!context) {
    throw new Error('useAppMode must be used within AppModeProvider');
  }
  return context;
}
