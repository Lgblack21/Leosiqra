'use client';

import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { shopOpsService, type ArusRow } from '@/lib/services/shopOpsService';
import type { ShopBook } from '@/lib/services/shopBookService';
import { cn, formatIDR } from '@/lib/utils';
import { useTeks, type Teks } from '@/lib/bahasa/teks';

const card = 'rounded-[26px] bg-white p-4 ring-1 ring-slate-100 md:p-5 dark:bg-slate-900 dark:ring-slate-800';
const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const geser = (m: string, n: number) => new Date(Date.UTC(Number(m.slice(0, 4)), Number(m.slice(5, 7)) - 1 + n, 1)).toISOString().slice(0, 7);

const LABEL: Record<string, Teks> = {
  setor: 'Setor modal',
  ambil: 'Diambil pemilik',
  saldo_awal: 'Saldo awal kas baru',
  bayar_piutang: 'Bon dibayar',
  dp: 'DP pesanan',
  bayar_utang: 'Bayar utang supplier',
  retur: 'Retur ke pembeli',
};
const label = (r: ArusRow): string =>
  r.type === 'jual'
    ? r.cat === 'marketplace'
      ? 'Marketplace cair'
      : 'Penjualan langsung'
    : r.type === 'biaya'
      ? r.cat || 'Lainnya'
      : r.type === 'tutup_kas'
        ? r.cat === 'kurang'
          ? 'Uang kasir kurang'
          : 'Uang kasir lebih'
        : (LABEL[r.type] ?? r.type);

// Uang yang benar-benar masuk dan keluar kas usaha tiap bulan. Beda dengan laba: bon baru dihitung saat
// dibayar, marketplace saat cair, dan setor/ambil uang pemilik ikut.
export function ArusKas({ shopId, book }: { shopId: string; book: ShopBook }) {
  const { b, tr, trBebas, kat, tgl } = useTeks();
  const [data, setData] = useState<{ saldo: number; today: string; rows: ArusRow[] } | null>(null);
  const [error, setError] = useState('');
  const [bulan, setBulan] = useState('');
  useEffect(() => {
    let alive = true;
    shopOpsService
      .arus(shopId)
      .then((d) => alive && setData(d))
      .catch((e) => alive && setError(e instanceof Error ? e.message : 'Gagal memuat arus kas.'));
    return () => {
      alive = false;
    };
    // `book` berubah tiap ada catatan baru → tarik ulang.
  }, [shopId, book]);

  if (!data)
    return error ? (
      <p className={cn(card, 'fs-14 font-semibold text-rose-600')}>{trBebas(error)}</p>
    ) : (
      <div className="h-72 animate-pulse rounded-[28px] bg-slate-200/70 dark:bg-slate-800" />
    );

  const bulanIni = (x: string, panjang: boolean) => {
    const [y, bl] = x.split('-').map(Number);
    if (b === 'id') return panjang ? `${BULAN[bl - 1]} ${y}` : BULAN[bl - 1].slice(0, 3);
    return tgl(new Date(y, bl - 1, 1), panjang ? { month: 'long', year: 'numeric' } : { month: 'short' });
  };
  const kini = data.today.slice(0, 7);
  const m = bulan || kini;
  const awalData = data.rows[0]?.month ?? kini;
  const total = (f: (r: ArusRow) => boolean) => data.rows.filter(f).reduce((a, r) => a + r.total, 0);
  // Saldo dihitung mundur dari saldo kas yang asli, jadi akhir bulan ini selalu sama dengan halaman Kas.
  const akhir = data.saldo - total((r) => r.month > m);
  const isi = data.rows.filter((r) => r.month === m && r.total !== 0);
  const awal = akhir - isi.reduce((a, r) => a + r.total, 0);
  const sisi = (tanda: 1 | -1) => isi.filter((r) => Math.sign(r.total) === tanda).sort((a, b) => Math.abs(b.total) - Math.abs(a.total));
  const jumlah = (l: ArusRow[]) => Math.abs(l.reduce((a, r) => a + r.total, 0));
  const masuk = sisi(1);
  const keluar = sisi(-1);
  const bersih = jumlah(masuk) - jumlah(keluar);

  const enam = Array.from({ length: 6 }, (_, i) => geser(m, i - 5)).filter((x) => x >= awalData);
  const per = enam.map((x) => ({
    m: x,
    masuk: total((r) => r.month === x && r.total > 0),
    keluar: Math.abs(total((r) => r.month === x && r.total < 0)),
  }));
  const max = Math.max(1, ...per.flatMap((p) => [p.masuk, p.keluar]));

  const daftar = (judul: Teks, list: ArusRow[], tone: string, tanda: string) => (
    <section className={card}>
      <p className="flex items-baseline justify-between gap-3">
        <span className="fs-15 font-extrabold text-slate-900 dark:text-white">{tr(judul)}</span>
        <span className={cn('fsh-20 font-black tabular-nums tracking-tight', tone)}>{formatIDR(jumlah(list))}</span>
      </p>
      {list.length ? (
        <ul className="mt-2 divide-y divide-slate-100 dark:divide-slate-800">
          {list.map((r) => (
            <li key={`${r.type}${r.cat}`} className="flex justify-between gap-3 py-2 fs-13">
              <span className="min-w-0 truncate text-slate-600 dark:text-slate-300">{label(r) === 'Lainnya' ? kat('Lainnya') : trBebas(label(r))}</span>
              <span className="shrink-0 font-bold tabular-nums text-slate-900 dark:text-white">
                {tanda}
                {formatIDR(Math.abs(r.total))}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 fs-13 text-slate-500 dark:text-slate-400">{tr('Tidak ada di bulan ini.')}</p>
      )}
    </section>
  );
  const nav = 'flex h-10 w-10 items-center justify-center rounded-full bg-white text-slate-700 ring-1 ring-slate-200 disabled:opacity-30 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-700';

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <button type="button" onClick={() => setBulan(geser(m, -1))} disabled={m <= awalData} aria-label={tr('Bulan sebelumnya')} className={nav}>
          <ChevronLeft size={18} />
        </button>
        <h2 className="fs-16 font-extrabold text-slate-900 dark:text-white">{bulanIni(m, true)}</h2>
        <button type="button" onClick={() => setBulan(geser(m, 1))} disabled={m >= kini} aria-label={tr('Bulan berikutnya')} className={nav}>
          <ChevronRight size={18} />
        </button>
      </div>

      <section className={card}>
        <dl className="grid grid-cols-3 gap-2">
          {(
            [
              ['Awal bulan', awal, ''],
              ['Naik/turun', bersih, bersih < 0 ? 'text-rose-600 dark:text-rose-300' : 'text-emerald-700 dark:text-emerald-300'],
              [m === kini ? 'Sekarang' : 'Akhir bulan', akhir, ''],
            ] as const
          ).map(([k, v, tone]) => (
            <div key={k} className="min-w-0">
              <dt className="truncate fs-12 font-semibold text-slate-500 dark:text-slate-400">{tr(k)}</dt>
              <dd className={cn('fs-14 font-black tabular-nums tracking-tight sm:fsh-20', tone || 'text-slate-900 dark:text-white')}>
                {k === 'Naik/turun' && v > 0 ? '+' : ''}
                {v < 0 ? '−' : ''}
                {formatIDR(Math.abs(v))}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="grid items-start gap-4 lg:grid-cols-2">
        {daftar('Uang masuk', masuk, 'text-emerald-700 dark:text-emerald-300', '+')}
        {daftar('Uang keluar', keluar, 'text-rose-600 dark:text-rose-300', '−')}
      </div>

      <section className={card}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="fs-15 font-extrabold text-slate-900 dark:text-white">{tr('Per bulan')}</p>
          <p className="flex gap-3 fs-12 text-slate-500 dark:text-slate-400">
            <span className="flex items-center gap-1.5">
              <i className="h-2.5 w-2.5 rounded-sm bg-emerald-500" /> {tr('Masuk')}
            </span>
            <span className="flex items-center gap-1.5">
              <i className="h-2.5 w-2.5 rounded-sm bg-rose-400" /> {tr('Keluar')}
            </span>
          </p>
        </div>
        <ul className="mt-3 space-y-3">
          {per.map((p) => (
            <li key={p.m} className="grid grid-cols-[2.5rem_1fr] items-center gap-3">
              <span className="fs-12 font-bold text-slate-500 dark:text-slate-400">{bulanIni(p.m, false)}</span>
              <span className="space-y-1">
                {(
                  [
                    [p.masuk, 'bg-emerald-500'],
                    [p.keluar, 'bg-rose-400'],
                  ] as const
                ).map(([v, warna]) => (
                  <span key={warna} className="flex items-center gap-2">
                    <span className="flex-1">
                      <span className={cn('block h-2 rounded-r', warna)} style={{ width: v ? `max(3px, ${(v / max) * 100}%)` : 0 }} />
                    </span>
                    <span className="w-24 shrink-0 text-right fs-12 tabular-nums text-slate-600 dark:text-slate-300">{formatIDR(v)}</span>
                  </span>
                ))}
              </span>
            </li>
          ))}
        </ul>
      </section>
      <p className="px-1 fs-12 leading-relaxed text-slate-500 dark:text-slate-400">
        {tr('Arus kas beda dengan laba. Bon baru dihitung saat dibayar, marketplace saat cair, dan modal atau uang yang kamu ambil ikut masuk hitungan. Pindah antar kas tidak dihitung.')}
      </p>
    </div>
  );
}
