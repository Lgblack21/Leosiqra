'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { LogIn } from 'lucide-react';
import { auth } from '@/lib/cf-client';
import { onAuthStateChanged } from '@/lib/cf-auth';
import { ThemeProvider, useTheme } from '@/context/ThemeContext';
import { APP_BAR } from '@/lib/themeColor';
import { OlahragaApp } from '@/components/olahraga/OlahragaApp';
import { OlahragakuInstall } from '@/components/install/OlahragakuInstall';
import { useTeks } from '@/lib/bahasa/teks';

// Olahragaku sebagai aplikasi sendiri (/olahragaku, manifest & ikon sendiri). Akun sama dengan Leosiqra
// (cookie sesi), tapi aplikasinya terkunci di Olahragaku: tidak ada tombol kembali ke menu Leosiqra, dan
// tautan apa pun ke halaman Leosiqra lain (mis. dari jawaban Leo) ditahan. Tautan luar (YouTube) tetap
// dibuka di browser. Tema sendiri (bawaan terang, tombol matahari/bulan di header). Pengecualian: halaman masuk (/auth/*) saat belum login.
const BOLEH = /^\/(olahragaku|auth)(\/|\?|#|$)/;

export function OlahragakuShell() {
  const { tr } = useTeks();
  const [state, setState] = useState<'loading' | 'ok' | 'unauth'>('loading');
  const [blocked, setBlocked] = useState(false);

  useEffect(
    () =>
      onAuthStateChanged(auth, (u) => {
        setState(u ? 'ok' : 'unauth');
      }),
    [],
  );

  // Tampilan terkunci seperti aplikasi: tidak bisa digeser kiri-kanan (zoom dikunci NoZoomGuard + html.no-zoom).
  // `clip` (bukan hidden) supaya html/body tidak jadi wadah gulir sendiri — sticky & scroll tetap normal.
  useEffect(() => {
    const els = [document.documentElement, document.body];
    const saved = els.map((el) => [el.style.overflowX, el.style.overscrollBehaviorX] as const);
    els.forEach((el) => {
      el.style.overflowX = 'clip';
      el.style.overscrollBehaviorX = 'none';
    });
    return () =>
      els.forEach((el, i) => {
        el.style.overflowX = saved[i][0];
        el.style.overscrollBehaviorX = saved[i][1];
      });
  }, []);

  // Kunci navigasi: fase capture di document jalan sebelum handler React/Next Link di root.
  useEffect(() => {
    let timer = 0;
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
      if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
      const url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin || BOLEH.test(url.pathname)) return;
      e.preventDefault();
      e.stopPropagation();
      setBlocked(true);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setBlocked(false), 3500);
    };
    document.addEventListener('click', onClick, true);
    return () => {
      document.removeEventListener('click', onClick, true);
      window.clearTimeout(timer);
    };
  }, []);

  if (state === 'loading') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <span className="relative h-20 w-20 overflow-hidden rounded-[24px] shadow-xl shadow-emerald-500/20">
          <Image src="/images/ikon/olahragaku-192.png" alt={tr('Olahragaku')} fill sizes="80px" priority />
        </span>
      </div>
    );
  }

  if (state === 'unauth') {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-slate-50 px-6 text-center">
        <span className="relative h-16 w-16 overflow-hidden rounded-2xl shadow-lg shadow-emerald-500/20">
          <Image src="/images/ikon/olahragaku-192.png" alt="" fill sizes="64px" priority />
        </span>
        <div>
          <h1 className="text-xl font-black text-slate-900">{tr('Masuk dulu')}</h1>
          <p className="mt-1 max-w-xs text-sm font-medium text-slate-500">
            {tr('Olahragaku pakai akun Leosiqra. Login sekali, setelah itu langsung bisa dipakai dari layar utama.')}
          </p>
        </div>
        <a
          href="/auth/login?next=/olahragaku"
          className="inline-flex items-center gap-2 rounded-full bg-slate-950 px-8 py-3.5 text-sm font-black text-white shadow-lg hover:bg-slate-800"
        >
          <LogIn size={16} /> {tr('Masuk dengan akun Leosiqra')}
        </a>
        <OlahragakuInstall />
      </div>
    );
  }

  return (
    <ThemeProvider barColors={APP_BAR} storageKey="olahragaku-theme" fallback="light">
      <Themed>
        <div className="min-h-screen overflow-x-clip bg-slate-50 dark:bg-slate-950">
          <OlahragaApp variant="mandiri" />
        </div>
        {blocked ? (
          <div className="fixed inset-x-0 top-[calc(env(safe-area-inset-top)+12px)] z-[95] flex justify-center px-4">
            <div className="max-w-sm rounded-2xl bg-slate-900 px-4 py-2.5 text-center fs-13 font-semibold text-white shadow-xl dark:bg-white dark:text-slate-900">
              {tr('Halaman itu ada di aplikasi Leosiqra. Olahragaku khusus olahraga & makan.')}
            </div>
          </div>
        ) : null}
      </Themed>
    </ThemeProvider>
  );
}

function Themed({ children }: { children: React.ReactNode }) {
  const { resolvedTheme } = useTheme();
  return <div className={resolvedTheme === 'dark' ? 'dark' : ''}>{children}</div>;
}
