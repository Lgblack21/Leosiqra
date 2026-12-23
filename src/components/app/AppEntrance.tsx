'use client';

import { useEffect, useSyncExternalStore, type ReactNode } from 'react';
import { readResolvedTheme } from '@/context/ThemeContext';
import { useTema } from '@/lib/tema';
import { applyBarColor } from '@/lib/themeColor';
import { t, useBahasa } from '@/lib/bahasaDepan';
import { cn } from '@/lib/utils';

// Bahan bersama layar pembuka & masuk/daftar khusus aplikasi (PWA + APK):
// latar daun Leosiqra (ikut tema warna & mode gelap), logo + tulisan Leosiqra, dan
// catatan kecil di bawah. Sengaja selalu terang (tidak ikut mode gelap) supaya
// splash → layar masuk terasa satu aplikasi yang sama, bukan halaman website.

export const ENTRANCE_TOP = '#EEF3FB';
/** Warna tepi atas latar bawaan — untuk bilah status supaya tidak ada garis sambungan. */
export const ENTRANCE_BAR = '#EEF3FB';

// ── Latar daun Leosiqra ──────────────────────────────────────────────────────
// Bentuk daun diambil dari daun di logo (bukan gelombang). Warnanya ikut tema warna member
// (lib/tema.ts) dan mode gelap; tanpa tema (Default) pakai biru tua & biru logo.
// Layar pembuka (SplashDiam) selalu memakai palet bawaan terang supaya sama dengan gambar
// pembuka iPhone (public/splash) dan splash Android.
type Palet = { atas: string; bawah: string; d1: string; d2: string; d3: string; gelap: boolean };
const BAWAAN_TERANG: Palet = { atas: '#EEF3FB', bawah: '#FFFFFF', d1: '#1E3A8A', d2: '#2563EB', d3: '#38BDF8', gelap: false };
const BAWAAN_GELAP: Palet = { atas: '#0B1222', bawah: '#070B16', d1: '#3B5BDB', d2: '#2563EB', d3: '#38BDF8', gelap: true };

const langgananGelap = (cb: () => void) => {
  const mql = window.matchMedia('(prefers-color-scheme: dark)');
  mql.addEventListener('change', cb);
  window.addEventListener('storage', cb);
  return () => {
    mql.removeEventListener('change', cb);
    window.removeEventListener('storage', cb);
  };
};
/** Mode gelap pilihan member (Pengaturan › Tampilan; bawaan ikut sistem HP). */
export const useGelapDepan = () => useSyncExternalStore(langgananGelap, () => readResolvedTheme() === 'dark', () => false);

/** Palet latar layar depan/masuk sesuai tema warna & mode gelap. */
export function usePaletDepan(): Palet {
  const gelap = useGelapDepan();
  const { tema, info } = useTema();
  if (tema === 'bawaan') return gelap ? BAWAAN_GELAP : BAWAAN_TERANG;
  const [latar, utama, kedua] = info.warna;
  return gelap
    ? { atas: info.bar.dark, bawah: info.bar.dark, d1: utama, d2: kedua, d3: info.pita.light, gelap: true }
    : { atas: latar, bawah: '#FFFFFF', d1: utama, d2: kedua, d3: info.pita.light, gelap: false };
}

/** Bilah status/navigasi HP ikut warna atas latar. */
export function useBarDepan() {
  const p = usePaletDepan();
  useEffect(() => applyBarColor(p.atas), [p.atas]);
}

// Satu daun (ujung di kanan, pangkal di 0,0), mirip daun pada logo.
const DAUN = 'M0 0 C 22 -36, 78 -44, 120 0 C 78 44, 22 36, 0 0 Z';

export function EntranceBackdrop({ className, tetap }: { className?: string; tetap?: boolean }) {
  const dinamis = usePaletDepan();
  const p = tetap ? BAWAAN_TERANG : dinamis;
  const o = p.gelap ? 1.7 : 1; // daun sedikit lebih terang di latar gelap
  const tulang = p.gelap ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.55)';
  const daun = (tr: string, warna: string, op: number, k: string) => (
    <g key={k} transform={tr}>
      <path d={DAUN} fill={warna} fillOpacity={Math.min(0.5, op * o)} />
      <path d="M4 0 C 40 -4, 80 -3, 116 0" stroke={tulang} strokeWidth={1.4} fill="none" />
    </g>
  );
  return (
    <div
      aria-hidden
      className={cn('pointer-events-none absolute inset-0 overflow-hidden', className)}
      style={{ background: `linear-gradient(180deg, ${p.atas} 0%, ${p.bawah} 78%)` }}
    >
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 400 800" preserveAspectRatio="xMidYMid slice">
        {daun('translate(318 -20) rotate(118) scale(2.3)', p.d1, 0.1, 'a')}
        {daun('translate(398 150) rotate(165) scale(1.35)', p.d3, 0.16, 'b')}
        {daun('translate(250 40) rotate(80) scale(0.75)', p.d2, 0.1, 'c')}
        {daun('translate(-40 790) rotate(-38) scale(2.5)', p.d1, 0.1, 'd')}
        {daun('translate(30 640) rotate(-70) scale(1.1)', p.d3, 0.12, 'e')}
        {daun('translate(-10 360) rotate(-15) scale(0.7)', p.d2, 0.09, 'f')}
        {daun('translate(430 470) rotate(152) scale(1.9)', p.d1, 0.09, 'g')}
        {daun('translate(285 560) rotate(-28) scale(0.6)', p.d3, 0.18, 'h')}
        {daun('translate(40 470) rotate(25) scale(0.5)', p.d2, 0.12, 'i')}
      </svg>
    </div>
  );
}

/**
 * Isi layar pembuka yang diam: latar, logo di tengah, catatan kaki. `bawah` (sapaan, label) melayang di bawah logo
 * supaya logo tidak bergeser saat teksnya muncul. Posisi logo dipakai juga oleh gambar pembuka iPhone dan
 * ikon splash Android (scripts/logo/buat-splash.mjs) — ubah di sini, buat ulang gambarnya.
 */
export function SplashDiam({ bawah }: { bawah?: ReactNode }) {
  return (
    <>
      <EntranceBackdrop tetap />
      <div className="relative flex h-full flex-col items-center justify-center px-6 text-center">
        <div className="relative">
          <Wordmark size={84} />
          {bawah && (
            <div className="absolute left-1/2 top-full flex w-[80vw] -translate-x-1/2 flex-col items-center">{bawah}</div>
          )}
        </div>
      </div>
      <div className="absolute inset-x-0 bottom-0 px-6 pb-[calc(env(safe-area-inset-bottom)+20px)]">
        <EntranceFooter />
      </div>
    </>
  );
}

/** Lambang L + logo tulisan Leosiqra (biru tua, untuk latar terang). `size` = tinggi lambang dalam px. */
export function Wordmark({ size = 76, tagline = true, putih = false }: { size?: number; tagline?: boolean; putih?: boolean }) {
  const b = useBahasa();
  return (
    <div className="flex flex-col items-center">
      {/* eslint-disable-next-line @next/next/no-img-element -- harus tampil di HTML statis sebelum JS jalan */}
      <img
        src="/images/ikon/lambang.png"
        alt=""
        width={size}
        height={size}
        style={{ width: size, height: size, borderRadius: '22%', boxShadow: '0 10px 28px rgba(30,58,138,0.22)' }}
        className="object-contain"
      />
      {/* eslint-disable-next-line @next/next/no-img-element -- sama: harus tampil sebelum JS jalan */}
      <img
        src={putih ? '/images/ikon/tulisan-putih.png' : '/images/ikon/tulisan-biru.png'}
        alt="Leosiqra"
        width={Math.round(size * 1.9)}
        height={Math.round((size * 1.9 * 523) / 1943)}
        className="mt-3.5"
        style={{ width: Math.round(size * 1.9), height: 'auto' }}
      />
      {tagline && (
        <p className={`mt-2 fs-11 font-bold uppercase tracking-[0.34em] ${putih ? 'text-white/70' : 'text-[#1E3A8A]/70'}`}>{t(b, 'tagline')}</p>
      )}
    </div>
  );
}

export function EntranceFooter({ className }: { className?: string }) {
  const b = useBahasa();
  return (
    <p className={cn('text-center fs-12 font-medium leading-relaxed text-slate-500', className)}>
      {t(b, 'bukanBank1')}
      <br />
      {t(b, 'bukanBank2')}
    </p>
  );
}
