import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

type ThemeMode = 'light' | 'dark';

interface TenantBranding {
  primaryColor: string;
  primaryGradientFrom: string;
  primaryGradientTo: string;
  companyName: string;
  logoUrl?: string;
}

interface ThemeContextType {
  mode: ThemeMode;
  toggleMode: () => void;
  setMode: (mode: ThemeMode) => void;
  branding: TenantBranding;
  updateBranding: (branding: Partial<TenantBranding>) => void;
}

const defaultBranding: TenantBranding = {
  primaryColor: '#f97316',
  primaryGradientFrom: '#FF7A18',
  primaryGradientTo: '#FF3D00',
  companyName: 'CallMe',
  logoUrl: undefined,
};

const ThemeContext = createContext<ThemeContextType | null>(null);

function applyThemeVars(mode: ThemeMode, branding: TenantBranding) {
  const root = document.documentElement;
  root.setAttribute('data-theme', mode);

  root.style.setProperty('--color-primary', branding.primaryColor);
  root.style.setProperty('--gradient-from', branding.primaryGradientFrom);
  root.style.setProperty('--gradient-to', branding.primaryGradientTo);

  if (mode === 'dark') {
    root.style.setProperty('--bg-primary', '#0f0f11');
    root.style.setProperty('--bg-secondary', '#1a1a1f');
    root.style.setProperty('--bg-card', 'rgba(30, 30, 35, 0.7)');
    root.style.setProperty('--bg-card-solid', 'rgba(30, 30, 35, 0.9)');
    root.style.setProperty('--bg-sidebar', 'rgba(20, 20, 24, 0.8)');
    root.style.setProperty('--border-color', 'rgba(255, 255, 255, 0.08)');
    root.style.setProperty('--text-primary', '#f0f0f0');
    root.style.setProperty('--text-secondary', '#9ca3af');
    root.style.setProperty('--text-muted', '#6b7280');
    root.style.setProperty('--shadow-glass', '0 8px 32px 0 rgba(0, 0, 0, 0.3)');
  } else {
    root.style.setProperty('--bg-primary', '#fafafa');
    root.style.setProperty('--bg-secondary', '#ffffff');
    root.style.setProperty('--bg-card', 'rgba(255, 255, 255, 0.5)');
    root.style.setProperty('--bg-card-solid', 'rgba(255, 255, 255, 0.8)');
    root.style.setProperty('--bg-sidebar', 'rgba(255, 255, 255, 0.35)');
    root.style.setProperty('--border-color', 'rgba(255, 255, 255, 0.3)');
    root.style.setProperty('--text-primary', '#111827');
    root.style.setProperty('--text-secondary', '#6b7280');
    root.style.setProperty('--text-muted', '#9ca3af');
    root.style.setProperty('--shadow-glass', '0 8px 32px 0 rgba(249, 115, 22, 0.08)');
  }
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem('callme-theme-mode');
    return (saved === 'dark' ? 'dark' : 'light') as ThemeMode;
  });

  const [branding, setBranding] = useState<TenantBranding>(() => {
    const saved = localStorage.getItem('callme-branding');
    return saved ? { ...defaultBranding, ...JSON.parse(saved) } : defaultBranding;
  });

  useEffect(() => {
    applyThemeVars(mode, branding);
  }, [mode, branding]);

  const setMode = useCallback((m: ThemeMode) => {
    setModeState(m);
    localStorage.setItem('callme-theme-mode', m);
  }, []);

  const toggleMode = useCallback(() => {
    setMode(mode === 'light' ? 'dark' : 'light');
  }, [mode, setMode]);

  const updateBranding = useCallback((partial: Partial<TenantBranding>) => {
    setBranding(prev => {
      const next = { ...prev, ...partial };
      localStorage.setItem('callme-branding', JSON.stringify(next));
      return next;
    });
  }, []);

  return (
    <ThemeContext.Provider value={{ mode, toggleMode, setMode, branding, updateBranding }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}
