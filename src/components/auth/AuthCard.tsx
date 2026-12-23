'use client';

import { AlertCircle, KeyRound, MailCheck, ShieldCheck, type LucideIcon } from 'lucide-react';
import { Gelombang } from '@/components/situs/Gelombang';
import { PilihBahasaSitus } from '@/components/situs/BahasaSitus';
import { Merek } from '@/components/situs/Merek';
import { cn } from '@/lib/utils';
import { useLangDokumen } from '@/lib/bahasa/teks';

// Kerangka halaman pemulihan sandi (lupa/reset) di website: logo, satu kartu putih di tengah, gelombang di bawah.
const NADA: Record<'sandi' | 'terkirim' | 'gagal' | 'berhasil', { icon: LucideIcon; kelas: string }> = {
  sandi: { icon: KeyRound, kelas: 'bg-brand-soft text-brand-blue ring-indigo-100' },
  terkirim: { icon: MailCheck, kelas: 'bg-brand-soft text-brand-blue ring-indigo-100' },
  gagal: { icon: AlertCircle, kelas: 'bg-amber-50 text-amber-600 ring-amber-100' },
  berhasil: { icon: ShieldCheck, kelas: 'bg-emerald-50 text-emerald-600 ring-emerald-100' },
};

export function AuthCard({
  nada = 'sandi',
  title,
  subtitle,
  children,
}: {
  nada?: keyof typeof NADA;
  title: string;
  subtitle: React.ReactNode;
  children: React.ReactNode;
}) {
  useLangDokumen();
  const { icon: Icon, kelas } = NADA[nada];
  return (
    <div className="situs relative flex min-h-dvh flex-col items-center overflow-hidden bg-brand-soft px-4 py-8 font-sans sm:py-12">
      <Gelombang className="h-[22vh] opacity-60" />
      <header className="relative">
        <Merek />
      </header>
      <PilihBahasaSitus className="absolute right-3 top-7 sm:right-6 sm:top-11" />
      <main className="relative my-auto w-full max-w-[460px] py-8">
        {/* key: kartu masuk lagi dengan halus tiap kali keadaannya berganti (form → terkirim, dst.). */}
        <div
          key={title}
          className="auth-enter rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_24px_60px_-36px_rgba(7,27,89,0.35)] sm:p-10"
        >
          <div className="text-center">
            <span className={cn('mx-auto flex h-14 w-14 items-center justify-center rounded-2xl ring-1', kelas)}>
              <Icon size={26} aria-hidden />
            </span>
            <h1 className="mt-5 fsh-28 font-extrabold leading-tight tracking-[-0.03em] text-brand-navy">{title}</h1>
            <p className="mt-2.5 fs-15 leading-relaxed text-slate-600">{subtitle}</p>
          </div>
          <div className="mt-7 space-y-5">{children}</div>
        </div>
      </main>
    </div>
  );
}
