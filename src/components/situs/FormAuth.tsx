'use client';

import { useId, useState } from 'react';
import { AlertCircle, Check, Eye, EyeOff, Lock, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { TeksBebas, useTeks, type Teks } from '@/lib/bahasa/teks';

// Isian & tombol bersama halaman masuk, daftar, lupa sandi, dan reset sandi (website).
const bungkus =
  'isian group flex min-h-[52px] items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 transition-[border-color,box-shadow] duration-200 hover:border-slate-300 focus-within:border-brand-blue focus-within:ring-4 focus-within:ring-brand-blue/15';
// fs-16: di bawah 16px Safari iPhone memperbesar halaman saat kolom diketuk.
const isian =
  'min-w-0 flex-1 bg-transparent py-3 fs-16 font-medium text-brand-ink outline-none placeholder:font-normal placeholder:text-slate-400';
const ikon = 'shrink-0 text-slate-400 transition-colors group-focus-within:text-brand-blue';
const gayaLabel = 'mb-1.5 block fs-14 font-semibold text-brand-ink';

type InputProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, 'className' | 'id'>;

export function KolomTeks({
  judul,
  opsional,
  icon: Icon,
  ...props
}: { judul: string; opsional?: boolean; icon: LucideIcon } & InputProps) {
  const { tr } = useTeks();
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className={gayaLabel}>
        {judul} {opsional && <span className="font-normal text-slate-500">({tr('opsional')})</span>}
      </label>
      <div className={bungkus}>
        <Icon size={18} className={ikon} aria-hidden />
        <input id={id} {...props} className={isian} />
      </div>
    </div>
  );
}

export function KolomSandi({
  judul,
  samping,
  galat,
  ...props
}: { judul: string; samping?: React.ReactNode; galat?: string } & InputProps) {
  const { tr } = useTeks();
  const id = useId();
  const [lihat, setLihat] = useState(false);
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className={gayaLabel}>
          {judul}
        </label>
        {samping}
      </div>
      <div className={bungkus}>
        <Lock size={18} className={ikon} aria-hidden />
        <input
          id={id}
          {...props}
          type={lihat ? 'text' : 'password'}
          autoCapitalize="none"
          spellCheck={false}
          aria-invalid={galat ? true : undefined}
          aria-describedby={galat ? `${id}-galat` : undefined}
          className={isian}
        />
        <button
          type="button"
          // Fokus tetap di kolom sandi saat tombol mata ditekan.
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => setLihat((v) => !v)}
          aria-label={lihat ? tr('Sembunyikan kata sandi') : tr('Tampilkan kata sandi')}
          aria-pressed={lihat}
          className="-mr-2.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:text-brand-blue"
        >
          {lihat ? <EyeOff size={19} /> : <Eye size={19} />}
        </button>
      </div>
      {galat && (
        <p id={`${id}-galat`} className="mt-1.5 fs-13 font-medium text-rose-600">
          <TeksBebas isi={galat} />
        </p>
      )}
    </div>
  );
}

// Yang diwajibkan server hanya minimal 8 karakter; sisanya saran supaya lebih kuat.
export function KekuatanSandi({ sandi }: { sandi: string }) {
  const { tr, trBebas } = useTeks();
  const cek: { label: Teks; ok: boolean }[] = [
    { label: 'Minimal 8 karakter', ok: sandi.length >= 8 },
    { label: 'Huruf besar', ok: /[A-Z]/.test(sandi) },
    { label: 'Angka', ok: /\d/.test(sandi) },
    { label: 'Simbol', ok: /[^A-Za-z0-9]/.test(sandi) },
  ];
  const skor = cek.filter((c) => c.ok).length;
  // Belum 8 karakter = belum diterima server, jadi tidak pernah disebut lebih dari "Lemah".
  const [nama, warna, teks] = !sandi
    ? ['', '', '']
    : !cek[0].ok || skor <= 1
      ? ['Lemah', 'bg-rose-500', 'text-rose-600']
      : skor <= 3
        ? ['Sedang', 'bg-amber-500', 'text-amber-700']
        : ['Kuat', 'bg-emerald-500', 'text-emerald-700'];
  const isi = !sandi ? 0 : nama === 'Lemah' ? 1 : skor;
  return (
    <div className="mt-2.5">
      <div className="flex items-center gap-1.5" aria-hidden>
        {[0, 1, 2, 3].map((k) => (
          <span
            key={k}
            className={cn('h-1.5 flex-1 rounded-full transition-colors duration-300', k < isi ? warna : 'bg-slate-100')}
          />
        ))}
      </div>
      <p role="status" className={cn('mt-2 min-h-[18px] fs-13 font-bold', nama ? teks : 'text-slate-500')}>
        {nama ? tr('Kekuatan: {a}', { a: trBebas(nama) }) : tr('Syarat dan saran kata sandi')}
      </p>
      <div className="mt-1.5 grid grid-cols-2 gap-x-3 gap-y-1.5 fs-13">
        {cek.map((c, i) => (
          <span
            key={c.label}
            className={cn('inline-flex items-center gap-1 transition-colors', c.ok ? 'text-emerald-700' : 'text-slate-500')}
          >
            <Check size={13} strokeWidth={3} className={c.ok ? '' : 'opacity-35'} aria-hidden />
            {tr(c.label)}
            {i === 0 ? ` (${tr('wajib')})` : ''}
          </span>
        ))}
      </div>
    </div>
  );
}

export function PesanGalat({ children }: { children: React.ReactNode }) {
  if (!children) return null;
  return (
    <div
      role="alert"
      className="auth-enter flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 fs-14 font-medium leading-snug text-rose-700"
    >
      <AlertCircle size={17} className="mt-0.5 shrink-0" aria-hidden />
      <div>{children}</div>
    </div>
  );
}

export function Pemutar() {
  return (
    <span
      aria-hidden
      className="h-[18px] w-[18px] animate-spin rounded-full border-2 border-white/35 border-t-white motion-reduce:animate-none"
    />
  );
}

export function TombolKirim({
  sibuk,
  selesai,
  teksSibuk,
  teksSelesai,
  children,
}: {
  sibuk: boolean;
  selesai?: boolean;
  teksSibuk: string;
  teksSelesai?: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="submit"
      disabled={sibuk || selesai}
      className={cn(
        'flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl px-6 fs-16 font-bold text-white transition-all duration-200 active:scale-[0.99]',
        selesai
          ? 'bg-emerald-600'
          : 'bg-brand-blue shadow-[0_12px_26px_-12px_rgba(8,101,233,0.75)] hover:-translate-y-0.5 hover:bg-indigo-700 disabled:translate-y-0 disabled:cursor-wait disabled:opacity-80',
      )}
    >
      {selesai ? (
        <>
          <Check size={19} /> {teksSelesai}
        </>
      ) : sibuk ? (
        <>
          <Pemutar /> {teksSibuk}
        </>
      ) : (
        children
      )}
    </button>
  );
}

export function TombolGoogle({ href, children }: { href: string; children: React.ReactNode }) {
  const { tr } = useTeks();
  return (
    <>
      <div className="my-5 flex items-center gap-3">
        <span className="h-px flex-1 bg-slate-200" />
        <span className="fs-13 text-slate-500">{tr('atau')}</span>
        <span className="h-px flex-1 bg-slate-200" />
      </div>
      <a
        href={href}
        className="flex min-h-[52px] w-full items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white px-6 fs-15 font-bold text-brand-ink transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:bg-slate-50 active:translate-y-0"
      >
        {children}
      </a>
    </>
  );
}
