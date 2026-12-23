'use client';

import type { ReactNode } from 'react';
import { MessageCircle, Search, X } from 'lucide-react';
import type { Pegang } from '@/lib/services/shopLoanService';
import type { StatusPinjaman } from '@/lib/usaha/pinjaman';
import { cn, formatIDR } from '@/lib/utils';
import { useTeks } from '@/lib/bahasa/teks';

// Potongan tampilan usaha Pinjaman, dipakai Ringkasan/Tagihan/Laporan pemilik dan aplikasi Tim (/tim).
// Hanya menggambar: semua angka dihitung pemanggilnya. Biru tua + emas = warna Kartu Pinjaman (KartuPinjaman.tsx).

export const panelCls = 'rounded-[26px] bg-white ring-1 ring-slate-100 dark:bg-slate-900 dark:ring-slate-800';
export const NAVY_BG = 'linear-gradient(120deg, #14377a 0%, #0f2a5c 45%, #0a1c42 100%)';
export const EMAS = 'linear-gradient(90deg, #c9a227, #f3d77a, #c9a227)';

/** Panel utama biru tua dengan garis emas, senada dengan Kartu Pinjaman. */
export function PanelUtama({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <section className={cn('web-keep relative overflow-hidden rounded-[28px] text-white', className)} style={{ background: NAVY_BG }}>
      {children}
      <span aria-hidden className="absolute inset-x-0 bottom-0 h-1" style={{ background: EMAS }} />
    </section>
  );
}

export type Angka = { label: string; nilai: string; ket?: string; tone?: string };
/** Deretan angka dalam satu panel. Di HP angka pertama selebar layar kalau jumlahnya ganjil. */
export function DeretAngka({ items }: { items: Angka[] }) {
  return (
    <dl
      className={cn(
        panelCls,
        'grid grid-cols-2 gap-x-4 gap-y-4 p-4 md:p-5 lg:gap-x-0 lg:divide-x lg:divide-slate-100 lg:dark:divide-slate-800',
        items.length === 5 ? 'lg:grid-cols-5' : 'lg:grid-cols-4',
      )}
    >
      {items.map((a, i) => (
        <div key={a.label} className={cn('min-w-0 lg:px-4 lg:first:pl-0 lg:last:pr-0', i === 0 && items.length % 2 === 1 && 'col-span-2 lg:col-span-1')}>
          <dt className="fs-12 font-semibold text-slate-500 dark:text-slate-400">{a.label}</dt>
          <dd className={cn('mt-0.5 break-words fs-17 font-extrabold tabular-nums tracking-tight min-[380px]:fsh-20', a.tone ?? 'text-slate-900 dark:text-white')}>{a.nilai}</dd>
          {a.ket && <dd className="fs-11 leading-snug text-slate-500 dark:text-slate-400">{a.ket}</dd>}
        </div>
      ))}
    </dl>
  );
}

export type KelompokLancar = { key: string; label: string; n: number; ket?: string; onClick?: () => void };
const WARNA_LANCAR = ['bg-emerald-500', 'bg-amber-400', 'bg-orange-500', 'bg-rose-600'];
/** Kelancaran: satu batang dibagi menurut jumlah orang + keterangan (urut: lancar, 1–7, 8–30, >30 hari). */
export function BatangLancar({ items }: { items: KelompokLancar[] }) {
  const { tr } = useTeks();
  const isi = (k: KelompokLancar, i: number) => (
    <>
      <span className="flex items-center gap-2 fs-12 font-semibold text-slate-600 dark:text-slate-300">
        <span aria-hidden className={cn('h-2.5 w-2.5 shrink-0 rounded-full', WARNA_LANCAR[i])} /> {k.label}
      </span>
      <span className="text-right lg:mt-1 lg:block lg:text-left">
        <span className="fs-15 font-extrabold tabular-nums text-slate-900 dark:text-white">{k.n === 1 ? tr('1 orang') : tr('{n} orang', { n: k.n })}</span>
        {k.ket && <span className="block fs-12 tabular-nums text-slate-500 dark:text-slate-400">{k.ket}</span>}
      </span>
    </>
  );
  const cls = 'flex w-full items-center justify-between gap-3 rounded-xl px-2 py-2 text-left lg:block';
  return (
    <div>
      <div aria-hidden className="flex h-3 gap-0.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
        {items.map((k, i) => k.n > 0 && <span key={k.key} className={WARNA_LANCAR[i]} style={{ flexGrow: k.n }} />)}
      </div>
      <ul className="-mx-2 mt-2 grid lg:mt-3 lg:grid-cols-4">
        {items.map((k, i) => (
          <li key={k.key}>
            {k.onClick && k.n > 0 ? (
              <button type="button" onClick={k.onClick} className={cn(cls, 'hover:bg-slate-50 dark:hover:bg-slate-800/60')}>
                {isi(k, i)}
              </button>
            ) : (
              <div className={cls}>{isi(k, i)}</div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

const chipCls = 'inline-block shrink-0 whitespace-nowrap rounded-md px-1.5 py-0.5 fs-11 font-bold';
export function ChipStatus({ lunas, telat }: { lunas?: boolean; telat: number }) {
  const { tr } = useTeks();
  if (lunas) return <span className={cn(chipCls, 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300')}>{tr('Lunas')}</span>;
  if (telat > 30) return <span className={cn(chipCls, 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-200')}>{tr('Telat {n} hari', { n: telat })}</span>;
  if (telat > 0) return <span className={cn(chipCls, 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200')}>{tr('Telat {n} hari', { n: telat })}</span>;
  return <span className={cn(chipCls, 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300')}>{tr('Lancar')}</span>;
}

/** Kotak angsuran Ke-1 … Ke-N dalam bentuk kecil: hijau = sudah dibayar, merah = lewat tanggal, abu = belum waktunya. */
export function KotakAngsuran({ count, tertutup, lewat, pct }: { count: number; tertutup: number; lewat: number; pct: number }) {
  if (count > 31)
    return (
      <span aria-hidden className="block h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
        <span className="block h-full bg-emerald-500" style={{ width: `${pct}%` }} />
      </span>
    );
  return (
    <span aria-hidden className="flex gap-[3px]">
      {Array.from({ length: count }, (_, i) => (
        <span key={i} className={cn('h-2 flex-1 rounded-[3px]', i < tertutup ? 'bg-emerald-500' : i < lewat ? 'bg-rose-400' : 'bg-slate-200 dark:bg-slate-700')} />
      ))}
    </span>
  );
}

/** Inisial untuk aplikasi Tim (penagih tidak menerima foto anggota). */
export function Inisial({ nama, className }: { nama: string; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn('flex shrink-0 items-center justify-center rounded-full bg-slate-100 fs-13 font-extrabold text-slate-600 dark:bg-slate-800 dark:text-slate-300', className)}
    >
      {nama.slice(0, 2).toUpperCase()}
    </span>
  );
}

/** Satu orang yang harus ditagih: siapa, berapa, telat berapa lama, lalu Ingatkan / Terima. */
export function BarisTagihan({
  avatar,
  nama,
  ket,
  st,
  hariIni,
  wa,
  onBuka,
  onTerima,
  aksi,
}: {
  avatar: ReactNode;
  nama: string;
  ket: string;
  st: StatusPinjaman;
  /** Angsuran hari ini (sudah dihitung pemanggil); 0 = tidak ada jadwal hari ini. */
  hariIni: number;
  wa: string | null;
  onBuka: () => void;
  onTerima: () => void;
  aksi?: ReactNode;
}) {
  const { tr } = useTeks();
  return (
    <li className="px-4 py-3.5 md:flex md:items-center md:gap-5 md:px-5">
      <button type="button" onClick={onBuka} className="flex w-full min-w-0 items-start gap-3 text-left md:flex-1 md:items-center">
        {avatar}
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span className="max-w-full truncate fs-15 font-extrabold text-slate-900 dark:text-white">{nama}</span>
            {st.telat > 0 && <ChipStatus telat={st.telat} />}
          </span>
          <span className="block fs-12 leading-snug text-slate-500 dark:text-slate-400">{ket}</span>
          {(hariIni > 0 || st.nunggakKali > 0) && (
            <span className="block fs-12 leading-snug text-slate-500 dark:text-slate-400">
              {hariIni > 0 && tr('hari ini {a}', { a: formatIDR(hariIni) })}
              {hariIni > 0 && st.nunggakKali > 0 && ' + '}
              {st.nunggakKali > 0 && <b className="text-rose-600 dark:text-rose-300">{tr('nunggak {n}×', { n: st.nunggakKali })}</b>}
            </span>
          )}
        </span>
        <span className="shrink-0 text-right">
          <span className="block fs-16 font-extrabold tabular-nums text-slate-900 dark:text-white">{formatIDR(st.tagihan)}</span>
          <span className="block fs-11 tabular-nums text-slate-500 dark:text-slate-400">{tr('sisa {a}', { a: formatIDR(st.sisa) })}</span>
        </span>
      </button>
      <div className="mt-3 flex gap-2 md:mt-0 md:shrink-0">
        {aksi}
        {wa && (
          <a
            href={wa}
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-slate-100 px-3.5 fs-13 font-bold text-slate-700 hover:bg-slate-200 md:flex-none dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <MessageCircle size={15} /> {tr('Ingatkan')}
          </a>
        )}
        <button type="button" onClick={onTerima} className="h-10 flex-1 rounded-xl bg-emerald-600 px-4 fs-13 font-bold text-white hover:bg-emerald-700 md:flex-none">
          {tr('Terima')}
        </button>
      </div>
    </li>
  );
}

/** Kepala halaman tagihan: harus ditagih vs sudah diterima. */
export function KepalaTagihan({ kiri, kanan }: { kiri: Angka; kanan: Angka }) {
  return (
    <PanelUtama className="px-4 pb-5 pt-4 md:px-6 md:pb-6 md:pt-5">
      <dl className="grid grid-cols-2 gap-4 divide-x divide-white/15">
        {[kiri, kanan].map((a, i) => (
          <div key={a.label} className={cn('min-w-0', i && 'pl-4')}>
            <dt className="fs-12 font-semibold text-white/75">{a.label}</dt>
            <dd className={cn('mt-1 break-words fs-16 font-extrabold tabular-nums leading-tight tracking-tight min-[380px]:fsh-20 md:fsh-28', i === 1 && 'text-emerald-300')}>{a.nilai}</dd>
            {a.ket && <dd className="mt-0.5 fs-12 text-white/75">{a.ket}</dd>}
          </div>
        ))}
      </dl>
    </PanelUtama>
  );
}

export function Kosong({ children }: { children: ReactNode }) {
  return <p className="rounded-[26px] border-2 border-dashed border-slate-200 p-8 text-center fs-13 text-slate-500 dark:border-slate-800 dark:text-slate-400">{children}</p>;
}

/** Cocokkan kata pencarian dengan nama / nomor anggota / WA (0812… = 62812…). */
export const cocok = (q: string, ...isi: (string | null | undefined)[]) => {
  const k = q.trim().toLowerCase();
  if (!k) return true;
  const angka = k.replace(/\D/g, '').replace(/^(0|62)/, '');
  return isi.some((v) => v && (v.toLowerCase().includes(k) || (angka.length >= 4 && /^[\d\s+-]+$/.test(k) && v.replace(/\D/g, '').includes(angka))));
};

/** Kotak cari + saringan. pilihan = [id, label, jumlah]. */
export function CariSaring({ q, onQ, pilihan, nilai, onPilih }: { q: string; onQ: (v: string) => void; pilihan: [string, string, number][]; nilai: string; onPilih: (v: string) => void }) {
  const { tr } = useTeks();
  return (
    <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
      <label className="relative block lg:w-72 lg:shrink-0">
        <Search size={17} aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          value={q}
          onChange={(e) => onQ(e.target.value)}
          enterKeyHint="search"
          aria-label={tr('Cari nama, nomor anggota, atau WA')}
          placeholder={tr('Cari nama, nomor, atau WA')}
          className="h-11 w-full rounded-xl bg-white pl-10 pr-10 fs-14 text-slate-900 outline-none ring-1 ring-slate-200 placeholder:text-slate-500 focus:ring-2 focus:ring-emerald-600 dark:bg-slate-900 dark:text-white dark:ring-slate-700 dark:placeholder:text-slate-400"
        />
        {q && (
          <button type="button" onClick={() => onQ('')} aria-label={tr('Hapus pencarian')} className="absolute right-1 top-1 flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white">
            <X size={16} />
          </button>
        )}
      </label>
      <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 py-0.5 no-scrollbar md:mx-0 md:flex-wrap md:px-0" role="group" aria-label={tr('Saring')}>
        {pilihan.map(([id, label, n]) => (
          <button
            key={id}
            type="button"
            aria-pressed={nilai === id}
            onClick={() => onPilih(id)}
            className={cn(
              'h-9 shrink-0 rounded-full px-3.5 fs-12 font-bold tabular-nums',
              nilai === id ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900' : 'bg-white text-slate-600 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700',
            )}
          >
            {label} {n}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Aplikasi Tim: uang tunai usaha yang sedang dipegang dan belum disetor ke pemilik. */
export function KartuPegang({ p }: { p: Pegang }) {
  const { tr } = useTeks();
  return (
    <section className={cn(panelCls, 'flex items-center justify-between gap-3 px-4 py-3.5')}>
      <div className="min-w-0">
        <p className="fs-13 font-bold text-slate-900 dark:text-white">{tr('Uang tunai yang kamu pegang')}</p>
        <p className="fs-12 text-slate-500 dark:text-slate-400">{p.last ? tr('Setoran terakhir {a}, {t}', { a: formatIDR(p.last.amount), t: p.last.date.split('-').reverse().join('/') }) : tr('Belum ada setoran tercatat')}</p>
      </div>
      <p className={cn('shrink-0 fs-17 font-extrabold tabular-nums', p.held < 0 ? 'text-rose-600' : 'text-slate-900 dark:text-white')}>{formatIDR(p.held)}</p>
    </section>
  );
}
