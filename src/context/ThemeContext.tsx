'use client';

import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { applyBarColor, type BarColors } from '@/lib/themeColor';
import { TemaApplier, useTema } from '@/lib/tema';

export type ThemeMode = 'light' | 'dark' | 'system';
type ResolvedTheme = 'light' | 'dark';

const STORAGE_KEY = 'leosiqra-theme';

interface ThemeContextType {
  theme: ThemeMode;
  resolvedTheme: ResolvedTheme;
  setTheme: (theme: ThemeMode) => void;
  barColor: string | null;
  setBarOverride: (color: string | null) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const readStoredTheme = (key = STORAGE_KEY, fallback: ThemeMode = 'system'): ThemeMode => {
  if (typeof window === 'undefined') return fallback;
  const stored = window.localStorage.getItem(key);
  return stored === 'light' || stored === 'dark' || stored === 'system' ? stored : fallback;
};

const readSystemPrefersDark = (): boolean =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches;

export function ThemeProvider({
  children,
  barColors,
  storageKey = STORAGE_KEY,
  fallback = 'system',
  withTema = false,
}: {
  children: ReactNode;
  barColors?: BarColors;
  storageKey?: string;
  fallback?: ThemeMode;
  withTema?: boolean;
}) {
  const { tema, info: temaInfo } = useTema();
  const [theme, setThemeState] = useState<ThemeMode>(() => readStoredTheme(storageKey, fallback));
  const [systemPrefersDark, setSystemPrefersDark] = useState(() => readSystemPrefersDark());

  useEffect(() => {
    const mql = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (e: MediaQueryListEvent) => setSystemPrefersDark(e.matches);
    mql.addEventListener('change', handleChange);
    return () => mql.removeEventListener('change', handleChange);
  }, []);

  const setTheme = (next: ThemeMode) => {
    setThemeState(next);
    window.localStorage.setItem(storageKey, next);
  };

  const resolvedTheme: ResolvedTheme = theme === 'system' ? (systemPrefersDark ? 'dark' : 'light') : theme;

  const themedBar = withTema && tema !== 'bawaan' ? temaInfo.bar : barColors;
  const [barOverride, setBarOverride] = useState<string | null>(null);
  const barColor = barOverride ?? (themedBar ? themedBar[resolvedTheme] : null);
  useEffect(() => {
    if (!barColor) return;
    return applyBarColor(barColor);
  }, [barColor]);

  return (
    <ThemeContext.Provider value={{ theme, resolvedTheme, setTheme, barColor: barColor ?? null, setBarOverride }}>
      {withTema && <TemaApplier />}
      {children}
    </ThemeContext.Provider>
  );
}

export const readResolvedTheme = (): ResolvedTheme => {
  const t = readStoredTheme();
  return t === 'system' ? (readSystemPrefersDark() ? 'dark' : 'light') : t;
};

export function useTheme() {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}
