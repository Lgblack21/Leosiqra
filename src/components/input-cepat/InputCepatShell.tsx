'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { ThemeProvider, useTheme } from '@/context/ThemeContext';
import { StatusBarShield, usePitaColor } from '@/components/app/AppTopBand';
import { useLangDokumen } from '@/lib/bahasa/teks';
import { WEB_BAR } from '@/lib/themeColor';

/**
 * Kerangka PWA Input Cepat: tema warna & mode gelap yang SAMA dengan web dan aplikasi HP
 * (localStorage leosiqra-theme / leosiqra-tema, tema juga disinkron ke akun — lihat lib/tema.ts).
 * Mode gelap memakai scope .web-dark (bukan .dark) karena komponen bersama di sini
 * (CategorySelect, Modal, kalkulator nominal) belum punya varian dark: — .web-dark
 * memetakan ulang warnanya tanpa perlu diubah satu per satu.
 */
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
  // HTML statis dibuat tanpa tahu mode perangkat, dan React tidak membetulkan atribut
  // yang beda saat hidrasi — jadi kelas gelap dipasang setelah terpasang di browser.
  const [terpasang, setTerpasang] = useState(false);
  useEffect(() => setTerpasang(true), []);
  return (
    <div className={terpasang && resolvedTheme === 'dark' ? 'web-dark' : undefined}>
      <StatusBarShield color={pita} />
      {children}
    </div>
  );
}
