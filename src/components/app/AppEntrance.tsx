'use client';

import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

// Bahan bersama layar pembuka & masuk/daftar khusus aplikasi (PWA + APK):
// latar biru-muda berlapis gelombang lembut, logo + tulisan Leosiqra, dan
// catatan kecil di bawah. Sengaja selalu terang (tidak ikut mode gelap) supaya
// splash → layar masuk terasa satu aplikasi yang sama, bukan halaman website.

export const ENTRANCE_TOP = '#E3ECFA';
/** Warna tepi atas latar setelah tertimpa gelombang putih — untuk bilah status supaya tidak ada garis sambungan. */
export const ENTRANCE_BAR = '#EBF1FB';

// Semua cahaya & bayangan di sini gradien/box-shadow biasa, BUKAN filter (blur/drop-shadow): Safari iPhone
// menggambar elemen berfilter di lapisan terpisah, dan lapisan itu tampak sebagai kotak pucat di belakang logo.
export function EntranceBackdrop({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn('pointer-events-none absolute inset-0 overflow-hidden', className)}
      style={{
        background: [
          'radial-gradient(circle 240px at 48px calc(30% + 144px), rgba(59,130,246,0.14), rgba(59,130,246,0.07) 45%, transparent)',
          'radial-gradient(circle 230px at calc(100% - 48px) calc(8% + 128px), rgba(56,189,248,0.12), rgba(56,189,248,0.06) 45%, transparent)',
          `linear-gradient(180deg, ${ENTRANCE_TOP} 0%, #EAF1FC 38%, #F4F8FE 62%, #FFFFFF 82%)`,
        ].join(', '),
      }}
    >
      {/* Gelombang besar seperti kain tipis — putih transparan di atas biru muda. */}
      <svg className="absolute inset-x-0 top-0 h-[78%] w-full" viewBox="0 0 400 640" preserveAspectRatio="none">
        <path d="M-40 250 C 60 170, 150 330, 260 300 S 420 150, 460 190 L 460 -20 L -40 -20 Z" fill="#FFFFFF" fillOpacity="0.28" />
        <path d="M-40 420 C 40 330, 170 300, 250 360 S 380 470, 460 380 L 460 640 L -40 640 Z" fill="#FFFFFF" fillOpacity="0.32" />
        <path d="M300 -20 C 420 80, 440 260, 380 420 S 420 600, 460 640 L 460 -20 Z" fill="#FFFFFF" fillOpacity="0.18" />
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
      <EntranceBackdrop />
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
export function Wordmark({ size = 76, tagline = true }: { size?: number; tagline?: boolean }) {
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
        src="/images/ikon/tulisan-biru.png"
        alt="Leosiqra"
        width={Math.round(size * 1.9)}
        height={Math.round((size * 1.9 * 523) / 1943)}
        className="mt-3.5"
        style={{ width: Math.round(size * 1.9), height: 'auto' }}
      />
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
