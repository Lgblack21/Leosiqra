'use client';

import { cn } from '@/lib/utils';

// Bahan bersama layar pembuka & masuk/daftar khusus aplikasi (PWA + APK):
// latar biru-muda berlapis gelombang lembut, logo + tulisan LEOSIQRA, dan
// catatan kecil di bawah. Sengaja selalu terang (tidak ikut mode gelap) supaya
// splash → layar masuk terasa satu aplikasi yang sama, bukan halaman website.

export const ENTRANCE_TOP = '#E3ECFA';

export function EntranceBackdrop({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn('pointer-events-none absolute inset-0 overflow-hidden', className)}>
      <div
        className="absolute inset-0"
        style={{ background: `linear-gradient(180deg, ${ENTRANCE_TOP} 0%, #EAF1FC 38%, #F4F8FE 62%, #FFFFFF 82%)` }}
      />
      {/* Gelombang besar seperti kain tipis — putih transparan di atas biru muda. */}
      <svg className="absolute inset-x-0 top-0 h-[78%] w-full" viewBox="0 0 400 640" preserveAspectRatio="none">
        <path d="M-40 250 C 60 170, 150 330, 260 300 S 420 150, 460 190 L 460 -20 L -40 -20 Z" fill="#FFFFFF" fillOpacity="0.28" />
        <path d="M-40 420 C 40 330, 170 300, 250 360 S 380 470, 460 380 L 460 640 L -40 640 Z" fill="#FFFFFF" fillOpacity="0.32" />
        <path d="M300 -20 C 420 80, 440 260, 380 420 S 420 600, 460 640 L 460 -20 Z" fill="#FFFFFF" fillOpacity="0.18" />
      </svg>
      <div
        className="absolute -left-24 top-[30%] h-72 w-72 rounded-full blur-3xl"
        style={{ background: 'rgba(59,130,246,0.14)' }}
      />
      <div
        className="absolute -right-20 top-[8%] h-64 w-64 rounded-full blur-3xl"
        style={{ background: 'rgba(202,138,4,0.10)' }}
      />
    </div>
  );
}

/** Logo + tulisan LEO(biru)SIQRA(emas). `size` = tinggi emblem dalam px. */
export function Wordmark({ size = 76, tagline = true }: { size?: number; tagline?: boolean }) {
  return (
    <div className="flex flex-col items-center">
      {/* eslint-disable-next-line @next/next/no-img-element -- harus tampil di HTML statis sebelum JS jalan */}
      <img
        src="/images/logo-emblem.png"
        alt=""
        width={size}
        height={size}
        style={{ width: size, height: size }}
        className="object-contain drop-shadow-[0_10px_22px_rgba(30,58,138,0.22)]"
      />
      <p
        className="mt-3 font-black leading-none tracking-[0.06em]"
        style={{ fontSize: Math.round(size * 0.42) }}
        aria-label="Leosiqra"
      >
        <span style={{ color: '#1E3A8A' }}>LEO</span>
        <span
          style={{
            background: 'linear-gradient(180deg, #E0A526 0%, #B7791F 100%)',
            WebkitBackgroundClip: 'text',
            backgroundClip: 'text',
            color: 'transparent',
          }}
        >
          SIQRA
        </span>
      </p>
      {tagline && (
        <p className="mt-2 fs-11 font-bold uppercase tracking-[0.34em] text-[#1E3A8A]/70">Catatan Keuangan</p>
      )}
    </div>
  );
}

export function EntranceFooter({ className }: { className?: string }) {
  return (
    <p className={cn('text-center fs-12 font-medium leading-relaxed text-slate-500', className)}>
      Leosiqra adalah aplikasi pencatat keuangan pribadi,
      <br />
      bukan bank dan bukan layanan pembayaran.
    </p>
  );
}
