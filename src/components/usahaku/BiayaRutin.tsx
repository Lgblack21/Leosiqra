'use client';

import { useCallback, useEffect, useState } from 'react';
import { CalendarClock, Check, Loader2, Plus, Trash2 } from 'lucide-react';
import { subscribeToCollectionChanges } from '@/lib/cf-firestore';
import type { ShopBook } from '@/lib/services/shopBookService';
import { shopOpsService, type BiayaRutin as Rutin } from '@/lib/services/shopOpsService';
import { SHOP_EXPENSE_KINDS, type Shop } from '@/lib/services/shopService';
import { accountEmoji } from '@/lib/usaha/jenis';
import { cn, formatIDR, toLocalDateString } from '@/lib/utils';
import { fieldCls, labelCls } from '@/components/ladang/UsahaView';
import { fmtDay } from './BerandaUsaha';
import { UsahaSheet } from './UsahaSheet';

const HARI = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];
const CONTOH: { name: string; kind: string }[] = [
  { name: 'Sewa tempat', kind: 'Sewa' },
  { name: 'Gaji', kind: 'Gaji' },
  { name: 'Listrik', kind: 'Listrik & Air' },
  { name: 'Internet', kind: 'Operasional' },
];
const jadwal = (r: Rutin) => (r.freq === 'mingguan' ? `tiap ${HARI[r.day - 1]}` : `tiap tanggal ${r.day}`);
const uang = (v: string) => Number(v.replace(/\D/g, '').slice(0, 10)) || 0;
type Sheet = { k: 'form'; row: Rutin | null } | { k: 'catat'; row: Rutin };

export function BiayaRutin({ shop, book, variant, onToast }: { shop: Shop; book: ShopBook; variant: 'web' | 'app'; onToast: (m: string) => void }) {
  const [data, setData] = useState<{ ready: boolean; today: string; items: Rutin[] } | null>(null);
  const [error, setError] = useState('');
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const load = useCallback(
    () =>
      shopOpsService
        .rutin(shop.id)
        .then((d) => {
          setData(d);
          setError('');
        })
        .catch((e) => setError(e instanceof Error ? e.message : 'Gagal memuat biaya rutin.')),
    [shop.id],
  );
  useEffect(() => {
    void load();
    return subscribeToCollectionChanges('shop_book', load);
  }, [load]);
  const done = (m: string) => {
    setSheet(null);
    onToast(m);
  };
  const items = data?.items ?? [];
  const perBulan = items.reduce((a, r) => a + (r.freq === 'mingguan' ? (r.amount * 52) / 12 : r.amount), 0);

  return (
    <section className="rounded-[26px] bg-white p-4 ring-1 ring-slate-100 dark:bg-slate-900 dark:ring-slate-800">
      <div className="flex items-center gap-3">
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5 fs-15 font-extrabold text-slate-900 dark:text-white">
            <CalendarClock size={16} /> Biaya rutin
          </span>
          <span className="block fs-12 text-slate-500 dark:text-slate-400">
            {items.length ? `Sekitar ${formatIDR(Math.round(perBulan))} per bulan` : 'Sewa, gaji, listrik: diingatkan atau dicatat otomatis'}
          </span>
        </span>
        {data?.ready && (
          <button
            type="button"
            onClick={() => setSheet({ k: 'form', row: null })}
            className="flex shrink-0 items-center gap-1 rounded-full bg-slate-100 px-3.5 py-2 fs-12 font-bold text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
          >
            <Plus size={14} /> Tambah
          </button>
        )}
      </div>
      {error && <p className="mt-2 fs-12 font-semibold text-rose-600">{error}</p>}
      {data && !data.ready && <p className="mt-2 fs-12 text-amber-700 dark:text-amber-300">Belum aktif, menunggu pembaruan database.</p>}
      {items.length > 0 && data && (
        <ul className="mt-2 divide-y divide-slate-100 dark:divide-slate-800">
          {items.map((r) => {
            const tiba = r.nextDate <= data.today;
            return (
              <li key={r.id} className="flex items-center gap-3 py-2.5">
                <button type="button" onClick={() => setSheet({ k: 'form', row: r })} className="min-w-0 flex-1 text-left">
                  <span className="block truncate fs-13 font-bold text-slate-800 dark:text-slate-100">{r.name}</span>
                  <span className="block truncate fs-12 text-slate-500 dark:text-slate-400">
                    <span className={cn(tiba && 'font-bold text-rose-600 dark:text-rose-300')}>{tiba ? 'Jatuh tempo' : 'Berikutnya'} {fmtDay(r.nextDate)}</span>
                    {' · '}
                    {r.mode === 'otomatis' ? 'otomatis' : 'diingatkan'}, {jadwal(r)}
                  </span>
                </button>
                <span className="shrink-0 fs-14 font-extrabold tabular-nums text-slate-900 dark:text-white">{formatIDR(r.amount)}</span>
                {tiba && (
                  <button
                    type="button"
                    onClick={() => setSheet({ k: 'catat', row: r })}
                    className="shrink-0 rounded-full bg-slate-900 px-3 py-1.5 fs-12 font-bold text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900"
                  >
                    Catat
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <UsahaSheet
        variant={variant}
        open={sheet !== null}
        onClose={() => setSheet(null)}
        title={sheet?.k === 'catat' ? `Catat ${sheet.row.name}` : sheet?.row ? 'Ubah biaya rutin' : 'Biaya rutin baru'}
      >
        {sheet?.k === 'form' && <FormRutin shop={shop} book={book} row={sheet.row} onDone={done} />}
        {sheet?.k === 'catat' && <FormCatat shop={shop} book={book} row={sheet.row} onDone={done} />}
      </UsahaSheet>
    </section>
  );
}

const tombol = 'flex w-full items-center justify-center gap-2 rounded-full bg-emerald-600 py-3.5 fs-14 font-extrabold text-white hover:bg-emerald-700 disabled:opacity-50';
const Galat = ({ text }: { text: string }) =>
  text ? (
    <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 fs-12 font-semibold text-rose-600 dark:bg-rose-500/10">
      {text}
    </p>
  ) : null;
function PilihKas({ book, value, onChange }: { book: ShopBook; value: string; onChange: (v: string) => void }) {
  return (
    <label className="block">
      <span className={labelCls}>Dibayar dari kas</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className={fieldCls}>
        {book.accounts
          .filter((a) => !a.archived)
          .map((a) => (
            <option key={a.id} value={a.id}>
              {accountEmoji(a.kind)} {a.name} · {formatIDR(a.balance)}
            </option>
          ))}
      </select>
    </label>
  );
}
const kasAwal = (book: ShopBook, id: string | null) => {
  const l = book.accounts.filter((a) => !a.archived);
  return (l.find((a) => a.id === id) ?? l.find((a) => a.isDefault) ?? l[0])?.id ?? '';
};

function FormRutin({ shop, book, row, onDone }: { shop: Shop; book: ShopBook; row: Rutin | null; onDone: (m: string) => void }) {
  const [name, setName] = useState(row?.name ?? '');
  const [kind, setKind] = useState(row?.kind ?? 'Sewa');
  const [amount, setAmount] = useState(row?.amount ?? 0);
  const [freq, setFreq] = useState<'bulanan' | 'mingguan'>(row?.freq ?? 'bulanan');
  const [day, setDay] = useState(row?.day ?? 1);
  const [mode, setMode] = useState<'otomatis' | 'ingatkan'>(row?.mode ?? 'ingatkan');
  const [kasId, setKasId] = useState(kasAwal(book, row?.accountId ?? null));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [requestId] = useState(() => crypto.randomUUID());
  const run = async (fn: () => Promise<void>, m: string) => {
    setBusy(true);
    setError('');
    try {
      await fn();
      onDone(m);
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : 'Gagal menyimpan.');
      setBusy(false);
    }
  };
  const save = () => {
    if (!name.trim()) return setError('Isi nama biayanya.');
    if (amount < 1) return setError('Isi nominalnya.');
    const input = { name: name.trim(), kind, amount, accountId: kasId, freq, day, mode };
    return run(() => (row ? shopOpsService.ubahRutin(shop.id, row.id, input) : shopOpsService.tambahRutin(shop.id, requestId, input)), row ? 'Biaya rutin diperbarui.' : 'Biaya rutin ditambahkan.');
  };
  return (
    <div className="space-y-3">
      {!row && (
        <div className="flex flex-wrap gap-1.5">
          {CONTOH.map((c) => (
            <button
              key={c.name}
              type="button"
              onClick={() => {
                setName(c.name);
                setKind(c.kind);
              }}
              className="rounded-full bg-slate-100 px-3 py-1.5 fs-12 font-bold text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
            >
              {c.name}
            </button>
          ))}
        </div>
      )}
      <label className="block">
        <span className={labelCls}>Nama</span>
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder="Mis. Sewa kios" className={fieldCls} />
      </label>
      <div className="grid grid-cols-2 gap-2">
        <label className="block">
          <span className={labelCls}>Nominal</span>
          <input value={amount ? amount.toLocaleString('id-ID') : ''} onChange={(e) => setAmount(uang(e.target.value))} inputMode="numeric" placeholder="Rp 0" className={cn(fieldCls, 'tabular-nums')} />
        </label>
        <label className="block">
          <span className={labelCls}>Jenis biaya</span>
          <select value={kind} onChange={(e) => setKind(e.target.value)} className={fieldCls}>
            {SHOP_EXPENSE_KINDS.map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className={labelCls}>Seberapa sering</span>
          <select
            value={freq}
            onChange={(e) => {
              setFreq(e.target.value === 'mingguan' ? 'mingguan' : 'bulanan');
              setDay(1);
            }}
            className={fieldCls}
          >
            <option value="bulanan">Tiap bulan</option>
            <option value="mingguan">Tiap minggu</option>
          </select>
        </label>
        <label className="block">
          <span className={labelCls}>{freq === 'mingguan' ? 'Hari' : 'Tanggal'}</span>
          <select value={day} onChange={(e) => setDay(Number(e.target.value))} className={fieldCls}>
            {Array.from({ length: freq === 'mingguan' ? 7 : 31 }, (_, i) => i + 1).map((d) => (
              <option key={d} value={d}>
                {freq === 'mingguan' ? HARI[d - 1] : d}
              </option>
            ))}
          </select>
        </label>
      </div>
      {freq === 'bulanan' && day > 28 && <p className="fs-12 text-slate-500 dark:text-slate-400">Di bulan yang lebih pendek, dipakai tanggal terakhirnya.</p>}
      <PilihKas book={book} value={kasId} onChange={setKasId} />
      <fieldset className="grid gap-2 sm:grid-cols-2">
        <legend className={labelCls}>Waktu jatuh tempo</legend>
        {(
          [
            ['ingatkan', 'Ingatkan aku', 'Dapat notifikasi, kamu yang mencatat. Cocok kalau nominalnya berubah.'],
            ['otomatis', 'Catat otomatis', 'Langsung tercatat dan saldo kas berkurang.'],
          ] as const
        ).map(([id, t, d]) => (
          <label
            key={id}
            className={cn(
              'flex cursor-pointer items-start gap-2 rounded-2xl p-3 ring-1',
              mode === id ? 'bg-emerald-50 ring-emerald-400 dark:bg-emerald-500/10' : 'ring-slate-200 dark:ring-slate-700',
            )}
          >
            <input type="radio" name="mode-rutin" checked={mode === id} onChange={() => setMode(id)} className="mt-1 accent-emerald-600" />
            <span>
              <span className="block fs-13 font-bold text-slate-800 dark:text-slate-100">{t}</span>
              <span className="block fs-12 text-slate-500 dark:text-slate-400">{d}</span>
            </span>
          </label>
        ))}
      </fieldset>
      <Galat text={error} />
      <button type="button" onClick={save} disabled={busy} className={tombol}>
        {busy ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />} Simpan
      </button>
      {row && (
        <button
          type="button"
          disabled={busy}
          onClick={() => window.confirm(`Hapus jadwal ${row.name}? Biaya yang sudah tercatat tetap ada.`) && run(() => shopOpsService.hapusRutin(shop.id, row.id), 'Jadwal dihapus.')}
          className="flex w-full items-center justify-center gap-1.5 py-2 fs-13 font-bold text-rose-600"
        >
          <Trash2 size={14} /> Hapus jadwal
        </button>
      )}
    </div>
  );
}

function FormCatat({ shop, book, row, onDone }: { shop: Shop; book: ShopBook; row: Rutin; onDone: (m: string) => void }) {
  const [amount, setAmount] = useState(row.amount);
  const [date, setDate] = useState(toLocalDateString());
  const [kasId, setKasId] = useState(kasAwal(book, row.accountId));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const run = async (fn: () => Promise<void>, m: string) => {
    setBusy(true);
    setError('');
    try {
      await fn();
      onDone(m);
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : 'Gagal menyimpan.');
      setBusy(false);
    }
  };
  return (
    <div className="space-y-3">
      <p className="fs-13 text-slate-600 dark:text-slate-300">Jatuh tempo {fmtDay(row.nextDate)}. Ubah nominalnya kalau tagihan bulan ini beda.</p>
      <div className="grid grid-cols-2 gap-2">
        <label className="block">
          <span className={labelCls}>Nominal</span>
          <input value={amount ? amount.toLocaleString('id-ID') : ''} onChange={(e) => setAmount(uang(e.target.value))} inputMode="numeric" className={cn(fieldCls, 'tabular-nums')} />
        </label>
        <label className="block">
          <span className={labelCls}>Tanggal bayar</span>
          <input type="date" value={date} max={toLocalDateString()} onChange={(e) => setDate(e.target.value)} className={fieldCls} />
        </label>
      </div>
      <PilihKas book={book} value={kasId} onChange={setKasId} />
      <Galat text={error} />
      <button
        type="button"
        disabled={busy || amount < 1}
        onClick={() => run(() => shopOpsService.catatRutin(shop.id, row.id, { due: row.nextDate, amount, accountId: kasId, date }), `${row.name} ${formatIDR(amount)} dicatat.`)}
        className={tombol}
      >
        {busy ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />} Catat sebagai biaya
      </button>
      <button
        type="button"
        disabled={busy}
        onClick={() => window.confirm(`Lewati ${row.name} jatuh tempo ${fmtDay(row.nextDate)}? Tidak ada biaya yang dicatat.`) && run(() => shopOpsService.lewatiRutin(shop.id, row.id, row.nextDate), 'Dilewati.')}
        className="w-full py-2 fs-13 font-bold text-slate-500 hover:text-slate-800 dark:text-slate-400"
      >
        Lewati kali ini
      </button>
    </div>
  );
}
