'use client';

import { BarChart3, Mic, ShieldCheck, type LucideIcon } from 'lucide-react';
import { Gelombang } from '@/components/situs/Gelombang';
import { PilihBahasaSitus } from '@/components/situs/BahasaSitus';
import { Merek } from '@/components/situs/Merek';
import { useLangDokumen, useTeks, type Teks } from '@/lib/bahasa/teks';

// Kerangka halaman masuk & daftar website (aplikasi punya layar sendiri di /masuk).
// - Laptop (≥ lg): panel navy dengan gelombang di kiri, form di kartu putih di kanan.
// - HP/tablet: pita navy tipis berisi logo, form langsung di bawahnya.
const KEUNGGULAN: { icon: LucideIcon; teks: Teks }[] = [
  { icon: Mic, teks: 'Catat lewat ketik, suara, atau foto struk' },
  { icon: BarChart3, teks: 'Saldo, anggaran, dan laporan tersusun otomatis' },
  { icon: ShieldCheck, teks: 'Verifikasi 2 langkah tersedia untuk akun Anda' },
];

export function AuthLayout({
  headline,
  sub,
  judul,
  deskripsi,
  children,
  footer,
}: {
  headline: string;
  sub: string;
  judul: string;
  deskripsi: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  const { tr } = useTeks();
  useLangDokumen();
  // Jeda animasi masuk (CSS .auth-enter) per elemen.
  const d = (k: number) => ({ '--d': `${k * 0.07}s` }) as React.CSSProperties;

  return (
    <div className="situs flex min-h-dvh flex-col bg-white font-sans lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
      <aside className="relative hidden overflow-hidden bg-brand-navy text-white lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:self-start">
        <div
          aria-hidden
          className="absolute inset-0 bg-[radial-gradient(90%_60%_at_85%_0%,rgba(8,101,233,0.5),transparent_70%)]"
        />
        <Gelombang className="h-[34%]" />
        <div className="relative flex h-full flex-col px-12 py-10 xl:px-16">
          <Merek putih />
          <div className="my-auto max-w-lg pb-[22vh] pt-8">
            <p
              style={d(0)}
              className="auth-enter fsh-44 font-extrabold leading-[1.08] tracking-[-0.035em] text-balance xl:fsh-52"
            >
              {headline}
            </p>
            <p style={d(1)} className="auth-enter mt-5 max-w-md fs-17 leading-relaxed text-white/80">
              {sub}
            </p>
            <ul className="mt-9 space-y-4 [@media(max-height:700px)]:hidden">
              {KEUNGGULAN.map((k, i) => (
                <li key={k.teks} style={d(2 + i)} className="auth-enter flex items-center gap-3.5 fs-15 text-white/90">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/10 text-brand-sky ring-1 ring-white/15">
                    <k.icon size={17} aria-hidden />
                  </span>
                  {tr(k.teks)}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </aside>

      <main className="relative flex flex-1 flex-col lg:min-h-dvh lg:bg-brand-soft">
        <div className="relative flex h-[92px] items-start justify-center overflow-hidden bg-brand-navy pt-5 lg:hidden">
          <Gelombang className="h-9" />
          <div className="relative">
            <Merek putih tinggi={26} />
          </div>
          <PilihBahasaSitus putih className="absolute right-3 top-3" />
        </div>

        <PilihBahasaSitus className="absolute right-6 top-6 max-lg:hidden" />
        <div className="flex flex-1 flex-col items-center px-5 pb-10 pt-8 sm:px-8 sm:pt-12 lg:justify-center lg:py-12">
          <div className="w-full max-w-[460px]">
            <div style={d(1)} className="auth-enter lg:rounded-2xl lg:border lg:border-slate-200/80 lg:bg-white lg:p-10 lg:shadow-[0_24px_60px_-36px_rgba(7,27,89,0.35)]">
              <h1 className="fsh-28 font-extrabold leading-tight tracking-[-0.03em] text-brand-navy sm:fsh-32">{judul}</h1>
              <p className="mt-2 fs-15 leading-relaxed text-slate-600">{deskripsi}</p>
              <div className="mt-7">{children}</div>
            </div>
            {footer && <div className="mt-6 text-center fs-13 leading-relaxed text-slate-500">{footer}</div>}
          </div>
        </div>
      </main>
    </div>
  );
}

// Cahaya pastel di latar terang, dipakai /mulai.
export function Aurora() {
  // Cahaya pastel di latar terang. Tanpa filter blur (berat & bikin kedip di tablet): gradasi radial biasa,
  // hanya transform yang bergerak.
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="auth-aurora absolute -left-40 -top-40 h-[640px] w-[640px] rounded-full bg-[radial-gradient(circle,rgba(8,101,233,0.14),transparent_65%)]" />
      <div
        className="auth-aurora absolute -right-32 top-1/4 h-[560px] w-[560px] rounded-full bg-[radial-gradient(circle,rgba(72,165,255,0.2),transparent_65%)]"
        style={{ animationDelay: '-6s' }}
      />
      <div
        className="auth-aurora absolute -bottom-48 left-1/4 h-[600px] w-[600px] rounded-full bg-[radial-gradient(circle,rgba(8,101,233,0.1),transparent_65%)]"
        style={{ animationDelay: '-11s' }}
      />
      <div className="absolute inset-0 bg-[radial-gradient(rgba(8,101,233,0.09)_1px,transparent_1px)] [background-size:22px_22px]" />
    </div>
  );
}

export const GoogleIcon = ({ size = 18 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden>
    <path
      fill="#EA4335"
      d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
    />
    <path
      fill="#4285F4"
      d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
    />
    <path
      fill="#FBBC05"
      d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
    />
    <path
      fill="#34A853"
      d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
    />
  </svg>
);
