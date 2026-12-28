'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, useReducedMotion } from 'framer-motion';
import { ChevronLeft } from 'lucide-react';
import { EntranceBackdrop, EntranceFooter, Wordmark, useBarDepan, useGelapDepan } from '@/components/app/AppEntrance';
import { StatusBarShield } from '@/components/app/AppTopBand';
import { useTema } from '@/lib/tema';
import { useTeks } from '@/lib/bahasa/teks';

// Kerangka layar masuk / daftar / lupa sandi KHUSUS aplikasi (PWA + APK):
// latar sama dengan layar pembuka, logo di atas, lalu lembar putih berisi form.
// Tidak ada panel Leo, tidak ada halaman perkenalan — rasanya seperti aplikasi
// bank, bukan website. Web di browser tetap memakai /auth/*.
export function AppAuthLayout({
  title,
  subtitle,
  backHref,
  onBack,
  compact = false,
  children,
  bottom,
  footer,
}: {
  title: string;
  subtitle?: string;
  /** Tombol kembali di kiri atas (daftar / lupa sandi). */
  backHref?: string;
  /** Tombol kembali tanpa pindah halaman (mis. dari form masuk ke layar depan). */
  onBack?: () => void;
  /** Logo lebih kecil supaya form panjang (daftar) tetap muat. */
  compact?: boolean;
  children: React.ReactNode;
  /** Baris di bawah form, mis. "Belum punya akun? Daftar". */
  bottom?: React.ReactNode;
  /** Pengganti catatan kaki bawaan (mis. versi terjemahan). */
  footer?: React.ReactNode;
}) {
  const router = useRouter();
  const reduce = useReducedMotion();
  const { tr } = useTeks();
  const iosShield = useIosStandaloneShield();

  // Bilah status Android (APK & Chrome) ikut warna atas latar.
  useBarDepan();
  const gelap = useGelapDepan();

  return (
    <main className={`relative flex min-h-[100dvh] flex-col overflow-x-hidden ${gelap ? 'dark' : ''}`} style={{ colorScheme: gelap ? 'dark' : 'light' }}>
      <EntranceBackdrop className="fixed" />
      {iosShield && <StatusBarShield color={iosShield} className="z-[60]" />}

      {(backHref || onBack) && (
        <button
          type="button"
          onClick={() => (onBack ? onBack() : window.history.length > 1 ? router.back() : router.replace(backHref ?? '/masuk'))}
          aria-label={tr('Kembali')}
          className="absolute left-4 top-[calc(env(safe-area-inset-top)+12px)] z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/70 text-slate-700 shadow-sm ring-1 ring-white backdrop-blur active:scale-95 dark:bg-white/10 dark:text-slate-200 dark:ring-white/10"
        >
          <ChevronLeft size={22} />
        </button>
      )}

      <motion.div
        className={`relative flex justify-center ${
          compact ? 'pt-[calc(env(safe-area-inset-top)+40px)] pb-7' : 'pt-[calc(env(safe-area-inset-top)+9vh)] pb-[5vh]'
        }`}
        initial={reduce ? false : { opacity: 0, y: 28, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
      >
        <Wordmark size={compact ? 52 : 72} tagline={!compact} putih={gelap} />
      </motion.div>

      <motion.section
        className="relative mt-auto rounded-t-[32px] bg-white dark:bg-[#0f1629] px-6 pt-7 pb-[calc(env(safe-area-inset-bottom)+20px)] shadow-[0_-18px_48px_-22px_rgba(30,58,138,0.35)]"
        initial={reduce ? false : { opacity: 0, y: 60 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
      >
        <div className="mx-auto w-full max-w-sm">
          <h1 className="fsh-24 font-extrabold tracking-tight text-slate-900 dark:text-white">{title}</h1>
          {subtitle && <p className="mt-1 fs-14 font-medium text-slate-500 dark:text-slate-400">{subtitle}</p>}
          <div className="mt-6">{children}</div>
          {bottom && <div className="mt-6 text-center fs-14 font-medium text-slate-500">{bottom}</div>}
          {footer ?? <EntranceFooter className="mt-7 fs-11 text-slate-400" />}
        </div>
      </motion.section>
    </main>
  );
}

// iPhone PWA memakai status bar tembus (teks putih, disimpan saat dipasang dari /app),
// jadi area jam diberi warna pita tema supaya jamnya tetap terbaca — sama seperti splash.
export function useIosStandaloneShield() {
  const { info } = useTema();
  const [on, setOn] = useState(false);
  useEffect(() => {
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    const standalone =
      (navigator as Navigator & { standalone?: boolean }).standalone === true ||
      window.matchMedia('(display-mode: standalone)').matches;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- deteksi perangkat setelah hydrate (static export)
    setOn(ios && standalone);
  }, []);
  return on ? info.pita.light : null;
}

// Gaya kolom & tombol bersama halaman masuk aplikasi.
export const appField =
  'flex items-center gap-3 rounded-2xl bg-slate-100 px-4 ring-2 ring-transparent transition-shadow focus-within:bg-white focus-within:ring-[#1E3A8A] dark:bg-white/5 dark:focus-within:bg-white/10 dark:focus-within:ring-blue-400';
export const appInput =
  'min-w-0 flex-1 bg-transparent py-4 fs-15 font-semibold text-slate-900 outline-none placeholder:font-medium placeholder:text-slate-400 dark:text-white dark:placeholder:text-slate-500';
export const appPrimaryBtn =
  'flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-[#1E3A8A] fs-16 font-extrabold text-white shadow-lg shadow-blue-900/25 dark:bg-blue-600 dark:shadow-none transition-all active:scale-[0.98] disabled:opacity-50 disabled:shadow-none';
export const appLink = 'font-extrabold text-[#1E3A8A] dark:text-blue-300';
