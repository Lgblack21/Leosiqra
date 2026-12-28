'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { ThemeProvider, useTheme } from '@/context/ThemeContext';
import { StatusBarShield, usePitaColor } from '@/components/app/AppTopBand';
import { useLangDokumen } from '@/lib/bahasa/teks';
import { WEB_BAR } from '@/lib/themeColor';

export function InputCepatShell({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider barColors={WEB_BAR} withTema>
      <Bingkai>{children}</Bingkai>
    </ThemeProvider>
  );
}

function Bingkai({ children }: { children: ReactNode }) {
  const { resolvedTheme } = useTheme();
  const pita = usePitaColor();
  useLangDokumen();
  const [terpasang, setTerpasang] = useState(false);
  useEffect(() => setTerpasang(true), []);
  return (
    <div className={terpasang && resolvedTheme === 'dark' ? 'web-dark' : undefined}>
      <StatusBarShield color={pita} />
      {children}
    </div>
  );
}
