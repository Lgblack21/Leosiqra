'use client';

import { useCallback, useEffect, useState } from 'react';
import { Check, Loader2, Trash2 } from 'lucide-react';
import { subscribeToCollectionChanges } from '@/lib/cf-firestore';
import { shopBookService, type ShopBook } from '@/lib/services/shopBookService';
import { shopOpsService, teksSelisih as selisihId, type KasLaci, type TutupKasir as Tutup } from '@/lib/services/shopOpsService';
import type { Shop } from '@/lib/services/shopService';
import { cn, formatIDR } from '@/lib/utils';
import { fieldCls, labelCls } from '@/components/ladang/UsahaView';
import { useFmtDay } from '@/lib/usaha/tanggal';
import { useTeks, type AlatTeks, type Teks } from '@/lib/bahasa/teks';

const card = 'rounded-[26px] bg-white p-4 ring-1 ring-slate-100 md:p-5 dark:bg-slate-900 dark:ring-slate-800';
const digits = (v: string) => v.replace(/\D/g, '').slice(0, 10);
const jam = (iso: string, { tgl }: AlatTeks) => tgl(new Date(iso), { hour: '2-digit', minute: '2-digit' });
const hariWib = (iso: string) => new Date(Date.parse(iso) + 7 * 3600e3).toISOString().slice(0, 10);
export const teksSelisih = (diff: number, { b, tr }: AlatTeks) =>
  b === 'id'
    ? selisihId(diff)
    : diff === 0
      ? tr('Uangnya pas')
      : tr(diff < 0 ? 'Kurang {a}' : 'Lebih {a}', { a: formatIDR(Math.abs(diff)) });

const toneSelisih = (diff: number) =>
  diff === 0
    ? 'text-emerald-700 dark:text-emerald-300'
    : diff < 0
      ? 'text-rose-600 dark:text-rose-300'
      : 'text-amber-600 dark:text-amber-300';

// Hitung uang di laci → langsung ketahuan pas, kurang, atau lebih. Saldo kas disamakan dengan hitungan.
export function TutupKasir({ shop, book, onToast, onKas }: { shop: Shop; book: ShopBook; onToast: (m: string) => void; onKas: () => void }) {
  const alat = useTeks();
  const { tr, trBebas } = alat;
  const fmtDay = useFmtDay();
  const [data, setData] = useState<{ kas: KasLaci[]; history: Tutup[] } | null>(null);
  const [error, setError] = useState('');
  const [kasId, setKasId] = useState('');
  const load = useCallback(
    () =>
      shopOpsService
        .tutup(shop.id)
        .then((d) => {
          setData(d);
          setError('');
        })
        .catch((e) => setError(e instanceof Error ? e.message : 'Gagal memuat.')),
    [shop.id],
  );
  useEffect(() => {
    void load();
    return subscribeToCollectionChanges('shop_book', load);
  }, [load]);

  if (!data)
    return error ? (
      <p className={cn(card, 'fs-14 font-semibold text-rose-600')}>{trBebas(error)}</p>
    ) : (
      <div className="h-72 animate-pulse rounded-[28px] bg-slate-200/70 dark:bg-slate-800" />
    );
  if (!data.kas.length)
    return (
      <div className={card}>
        <p className="fs-15 font-extrabold text-slate-900 dark:text-white">{tr('Belum ada kas tunai')}</p>
        <p className="mt-1 fs-13 text-slate-500 dark:text-slate-400">
          {tr('Tutup kasir menghitung uang di laci, jadi butuh kas berjenis tunai. Tambahkan di Pengaturan, bagian Kas.')}
        </p>
      </div>
    );
  const kas = data.kas.find((k) => k.id === kasId) ?? data.kas.find((k) => book.accounts.some((a) => a.id === k.id && a.isDefault)) ?? data.kas[0];
  const kasName = (id: string) => book.accounts.find((a) => a.id === id)?.name ?? tr('Kas');
  const terakhir = new Set<string>();

  const remove = async (h: Tutup) => {
    if (!window.confirm(tr('Hapus tutup kasir {t}? Saldo {a} kembali seperti sebelum dihitung.', { t: fmtDay(h.date), a: kasName(h.accountId) }))) return;
    try {
      await shopBookService.removeEntry(shop.id, h.id);
      onToast('Tutup kasir dihapus.');
    } catch (e) {
      onToast(e instanceof Error ? e.message : 'Gagal menghapus.');
    }
  };

  return (
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <section className={card}>
        {data.kas.length > 1 && (
          <label className="mb-3 block">
            <span className={labelCls}>{tr('Laci yang dihitung')}</span>
            <select value={kas.id} onChange={(e) => setKasId(e.target.value)} className={fieldCls}>
              {data.kas.map((k) => (
                <option key={k.id} value={k.id}>
                  {k.name}
                </option>
              ))}
            </select>
          </label>
        )}
        <FormTutup
          key={`${kas.id}|${kas.balance}|${kas.nonTunai}|${kas.lastAt}`}
          shop={shop}
          book={book}
          kas={kas}
          onKas={onKas}
          onDone={onToast}
          reload={load}
        />
      </section>

      <section className={card}>
        <p className="fs-15 font-extrabold text-slate-900 dark:text-white">{tr('Riwayat tutup kasir')}</p>
        {data.history.length === 0 ? (
          <p className="mt-2 fs-13 text-slate-500 dark:text-slate-400">
            {tr('Belum pernah. Hitungan pertama jadi titik awal, jadi wajar kalau selisihnya besar.')}
          </p>
        ) : (
          <ul className="mt-2 divide-y divide-slate-100 dark:divide-slate-800">
            {data.history.map((h) => {
              const bisaHapus = !terakhir.has(h.accountId);
              terakhir.add(h.accountId);
              return (
                <li key={h.id} className="flex items-center gap-3 py-2.5">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate fs-13 font-bold text-slate-800 dark:text-slate-100">
                      {fmtDay(h.date)}, {jam(h.createdAt, alat)} · {h.jaga === 'Pemilik' ? tr('Pemilik') : h.jaga}
                    </span>
                    <span className="block fs-12 text-slate-500 dark:text-slate-400">
                      {data.kas.length > 1 && `${kasName(h.accountId)} · `}
                      {tr('dihitung {a}, seharusnya {b}', { a: formatIDR(h.counted), b: formatIDR(h.expected) })}
                    </span>
                  </span>
                  <span className={cn('shrink-0 text-right fs-13 font-extrabold tabular-nums', toneSelisih(h.diff))}>{teksSelisih(h.diff, alat)}</span>
                  {bisaHapus ? (
                    <button
                      type="button"
                      onClick={() => remove(h)}
                      aria-label={tr('Hapus tutup kasir {t}', { t: fmtDay(h.date) })}
                      className="shrink-0 rounded-full p-1.5 text-slate-300 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 size={14} />
                    </button>
                  ) : (
                    <span className="w-[26px] shrink-0" />
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

function FormTutup({
  shop,
  book,
  kas,
  onKas,
  onDone,
  reload,
}: {
  shop: Shop;
  book: ShopBook;
  kas: KasLaci;
  onKas: () => void;
  onDone: (m: string) => void;
  reload: () => Promise<void>;
}) {
  const alat = useTeks();
  const { tr, trBebas } = alat;
  const fmtDay = useFmtDay();
  const tujuan = book.accounts.filter((a) => !a.archived && a.id !== kas.id);
  const [counted, setCounted] = useState('');
  const [nonTunai, setNonTunai] = useState(kas.nonTunai);
  const [toId, setToId] = useState((tujuan.find((a) => a.kind === 'bank' || a.kind === 'ewallet') ?? tujuan[0])?.id ?? '');
  const [jaga, setJaga] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [requestId] = useState(() => crypto.randomUUID());
  const expected = kas.balance - nonTunai;
  const diff = Number(counted) - expected;
  const baris = (k: Teks, v: number, bold = false) => (
    <div className={cn('flex justify-between gap-3 py-1.5 fs-13', bold ? 'font-extrabold text-slate-900 dark:text-white' : 'text-slate-600 dark:text-slate-300')}>
      <dt>{tr(k)}</dt>
      <dd className="tabular-nums">{v < 0 ? `−${formatIDR(-v)}` : formatIDR(v)}</dd>
    </div>
  );

  const save = async () => {
    if (counted === '') return setError('Isi jumlah uang di laci.');
    if (nonTunai > 0 && !toId) return setError('Tambah kas bank atau e-wallet dulu supaya uang QRIS/transfer bisa dipisah.');
    setBusy(true);
    setError('');
    try {
      const r = await shopOpsService.simpanTutup(shop.id, { requestId, kas, counted: Number(counted), nonTunai, toAccountId: nonTunai > 0 ? toId : null, jaga: jaga.trim() });
      onDone(r.diff === 0 ? 'Kasir ditutup. Uangnya pas.' : tr('Kasir ditutup. {a}.', { a: teksSelisih(r.diff, alat) }));
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : 'Gagal menyimpan.');
      setBusy(false);
      await reload();
    }
  };

  return (
    <div className="space-y-3">
      <div>
        <p className="fsh-20 font-extrabold tracking-tight text-slate-900 dark:text-white">{tr('Hitung uang di {a}', { a: kas.name })}</p>
        <p className="fs-13 text-slate-500 dark:text-slate-400">
          {kas.lastAt ? tr('Terakhir ditutup {t}, {j}.', { t: fmtDay(hariWib(kas.lastAt)), j: jam(kas.lastAt, alat) }) : tr('Ini tutup kasir pertama untuk kas ini.')}
        </p>
      </div>
      <label className="block">
        <span className={labelCls}>{tr('Uang di laci sekarang')}</span>
        <input
          value={counted === '' ? '' : Number(counted).toLocaleString('id-ID')}
          onChange={(e) => setCounted(digits(e.target.value))}
          inputMode="numeric"
          placeholder={tr('Rp 0')}
          className={cn(fieldCls, 'fsh-20 font-extrabold tabular-nums')}
        />
      </label>

      <dl className="rounded-2xl bg-slate-50 px-3.5 py-2 dark:bg-slate-800/60">
        {kas.lastAmount !== null && baris('Isi laci waktu tutup terakhir', kas.lastAmount)}
        {kas.lastAmount !== null && baris('Masuk dikurangi keluar sejak itu', expected - kas.lastAmount)}
        {baris('Seharusnya ada', expected, true)}
      </dl>

      {(kas.nonTunai > 0 || nonTunai > 0) && (
        <div className="space-y-2 rounded-2xl bg-sky-50 p-3 ring-1 ring-sky-100 dark:bg-sky-500/10 dark:ring-sky-500/20">
          <p className="fs-12 leading-relaxed text-sky-900 dark:text-sky-200">
            {tr('Ada penjualan QRIS/transfer yang tercatat di kas ini. Uangnya tidak ada di laci, jadi dipindah ke kas lain dan tidak ikut dihitung.')}
          </p>
          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className={labelCls}>{tr('QRIS/transfer')}</span>
              <input
                value={nonTunai.toLocaleString('id-ID')}
                onChange={(e) => setNonTunai(Number(digits(e.target.value)))}
                inputMode="numeric"
                className={cn(fieldCls, 'tabular-nums')}
              />
            </label>
            {tujuan.length ? (
              <label className="block">
                <span className={labelCls}>{tr('Pindah ke')}</span>
                <select value={toId} onChange={(e) => setToId(e.target.value)} className={fieldCls}>
                  {tujuan.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <button type="button" onClick={onKas} className="mt-5 h-12 rounded-xl bg-sky-600 px-3 fs-13 font-bold text-white hover:bg-sky-700">
                {tr('Tambah kas bank')}
              </button>
            )}
          </div>
        </div>
      )}

      <label className="block">
        <span className={labelCls}>{tr('Yang jaga (opsional)')}</span>
        <input value={jaga} onChange={(e) => setJaga(e.target.value)} maxLength={40} placeholder={tr('Nama kasir')} className={fieldCls} />
      </label>

      {counted !== '' && (
        <div role="status" className="rounded-2xl bg-slate-50 p-3.5 dark:bg-slate-800/60">
          <p className={cn('fsh-22 font-black tracking-tight tabular-nums', toneSelisih(diff))}>{teksSelisih(diff, alat)}</p>
          {diff !== 0 && (
            <p className="mt-0.5 fs-12 leading-relaxed text-slate-600 dark:text-slate-300">
              {tr(
                diff < 0
                  ? 'Cek dulu ada penjualan atau biaya yang lupa dicatat. Kalau disimpan, selisih ini mengurangi laba dan saldo kas disamakan dengan hitunganmu.'
                  : 'Cek dulu ada penjualan atau biaya yang lupa dicatat. Kalau disimpan, selisih ini menambah laba dan saldo kas disamakan dengan hitunganmu.',
              )}
            </p>
          )}
        </div>
      )}
      {error && (
        <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 fs-12 font-semibold text-rose-600 dark:bg-rose-500/10">
          {trBebas(error)}
        </p>
      )}
      <button
        type="button"
        onClick={save}
        disabled={busy || counted === ''}
        className="flex w-full items-center justify-center gap-2 rounded-full bg-emerald-600 py-3.5 fs-14 font-extrabold text-white hover:bg-emerald-700 disabled:opacity-50"
      >
        {busy ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />} {tr('Tutup kasir')}
      </button>
    </div>
  );
}
