'use client';

import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { applyBarColor, type BarColors } from '@/lib/themeColor';

export type ThemeMode = 'light' | 'dark' | 'system';
type ResolvedTheme = 'light' | 'dark';

const STORAGE_KEY = 'leosiqra-theme';

interface ThemeContextType {
  theme: ThemeMode;
  resolvedTheme: ResolvedTheme;
  setTheme: (theme: ThemeMode) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const readStoredTheme = (): ThemeMode => {
  if (typeof window === 'undefined') return 'system';
  const stored = window.localStorage.getItem(STORAGE_KEY);
  return stored === 'light' || stored === 'dark' || stored === 'system' ? stored : 'system';
};

const readSystemPrefersDark = (): boolean =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches;

// barColors: warna bilah sistem HP (theme-color) untuk tema terang/gelap —
// disamakan dengan latar halaman supaya tidak ada pita ungu di bawah layar.
export function ThemeProvider({ children, barColors }: { children: ReactNode; barColors?: BarColors }) {
  const [theme, setThemeState] = useState<ThemeMode>(() => readStoredTheme());
  const [systemPrefersDark, setSystemPrefersDark] = useState(() => readSystemPrefersDark());

  useEffect(() => {
    const mql = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (e: MediaQueryListEvent) => setSystemPrefersDark(e.matches);
    mql.addEventListener('change', handleChange);
    return () => mql.removeEventListener('change', handleChange);
  }, []);

  const setTheme = (next: ThemeMode) => {
    setThemeState(next);
    window.localStorage.setItem(STORAGE_KEY, next);
  };

  const resolvedTheme: ResolvedTheme = theme === 'system' ? (systemPrefersDark ? 'dark' : 'light') : theme;

  const barColor = barColors ? barColors[resolvedTheme] : null;
  useEffect(() => {
    if (!barColor) return;
    return applyBarColor(barColor);
  }, [barColor]);

  return <ThemeContext.Provider value={{ theme, resolvedTheme, setTheme }}>{children}</ThemeContext.Provider>;
}

/** Tema yang sedang dipakai, untuk komponen di luar ThemeProvider (mis. banner di root layout). */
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
