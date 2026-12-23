'use client';

import { useEffect, useState } from 'react';
import { Loader2, Minus, Plus, Undo2 } from 'lucide-react';
import type { BookEntry, ShopBook } from '@/lib/services/shopBookService';
import { shopOpsService, type ReturInfo } from '@/lib/services/shopOpsService';
import type { Shop } from '@/lib/services/shopService';
import { accountEmoji } from '@/lib/usaha/jenis';
import { cn, formatIDR, toLocalDateString } from '@/lib/utils';
import { fieldCls, labelCls } from '@/components/ladang/UsahaView';
import { useFmtDay } from '@/lib/usaha/tanggal';
import { useTeks } from '@/lib/bahasa/teks';

// Retur sebuah penjualan: pilih barang yang balik, uang keluar dari kas (atau memotong bon), omzet berkurang.
export function ReturForm({ shop, entry, book, onDone }: { shop: Shop; entry: BookEntry; book: ShopBook; onDone: (m: string) => void }) {
  const { tr, trBebas } = useTeks();
  const fmtDay = useFmtDay();
  const kas = book.accounts.filter((a) => !a.archived);
  const [info, setInfo] = useState<ReturInfo | null>(null);
  const [qty, setQty] = useState<Record<number, number>>({});
  const [manual, setManual] = useState<number | null>(null);
  const [restock, setRestock] = useState(true);
  const [kasId, setKasId] = useState((kas.find((a) => a.id === entry.accountId) ?? kas.find((a) => a.isDefault) ?? kas[0])?.id ?? '');
  const [date, setDate] = useState(toLocalDateString());
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [requestId] = useState(() => crypto.randomUUID());

  useEffect(() => {
    let alive = true;
    shopOpsService
      .retur(shop.id, entry.id)
      .then((d) => {
        if (!alive) return;
        setInfo(d);
        const sisa = d.items.filter((x) => x.left > 0);
        if (sisa.length === 1 && sisa[0].left === 1) setQty({ [sisa[0].i]: 1 });
      })
      .catch((e) => alive && setError(e instanceof Error ? e.message : 'Gagal memuat penjualan.'));
    return () => {
      alive = false;
    };
  }, [shop.id, entry.id]);

  if (!info)
    return error ? (
      <p role="alert" className="fs-13 font-semibold text-rose-600">{trBebas(error)}</p>
    ) : (
      <div className="h-48 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-800" />
    );

  const max = Math.max(0, info.amount - info.returned);
  if (info.belumCair)
    return (
      <p className="rounded-2xl bg-amber-50 p-3.5 fs-13 leading-relaxed text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">
        {tr('Uang penjualan ini belum cair. Kalau semua barangnya balik, hapus saja penjualannya. Kalau cuma sebagian, tandai cair dulu di Pesanan & Bon, lalu catat returnya.')}
      </p>
    );
  if (max === 0) return <p className="fs-13 text-slate-600 dark:text-slate-300">{tr('Semua barang di penjualan ini sudah diretur.')}</p>;

  // Nominal mengikuti harga yang benar-benar dibayar (penjualan bisa berdiskon), dan bisa diubah.
  const totalHarga = info.items.reduce((a, x) => a + x.price * x.qty, 0);
  const pilih = info.items.reduce((a, x) => a + x.price * (qty[x.i] ?? 0), 0);
  const semua = info.items.length > 0 && info.items.every((x) => (qty[x.i] ?? 0) === x.left);
  const hitung = !info.items.length ? max : semua ? max : totalHarga ? Math.min(max, Math.round((pilih / totalHarga) * info.amount)) : 0;
  const amount = manual ?? hitung;
  const potongBon = Math.min(amount, info.sisaBon);
  const cash = amount - potongBon;
  const k = kas.find((a) => a.id === kasId);
  const kurang = k?.kind === 'kas' && cash > k.balance;

  const save = async () => {
    const items = Object.entries(qty).filter(([, n]) => n > 0).map(([i, n]) => ({ i: Number(i), qty: n }));
    if (info.items.length && !items.length) return setError('Pilih barang yang dikembalikan.');
    if (amount < 1) return setError('Isi nominal yang dikembalikan.');
    if (amount > max) return setError(tr('Paling banyak {a}.', { a: formatIDR(max) }));
    setBusy(true);
    setError('');
    try {
      const r = await shopOpsService.simpanRetur(shop.id, entry.id, { requestId, amount, items, restock, accountId: kasId, date, note: note.trim() });
      const uang = [r.cash ? tr('{a} keluar dari {b}', { a: formatIDR(r.cash), b: k?.name ?? tr('kas') }) : '', r.potongBon ? tr('bon berkurang {a}', { a: formatIDR(r.potongBon) }) : ''].filter(Boolean).join(', ');
      onDone(tr('Retur dicatat: {a}.', { a: `${uang}${r.stok ? `, ${tr('stok kembali')}` : ''}` }));
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : 'Gagal menyimpan.');
      setBusy(false);
    }
  };

  const step = 'flex h-9 w-9 items-center justify-center rounded-full bg-white text-slate-700 ring-1 ring-slate-200 disabled:opacity-30 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-700';
  return (
    <div className="space-y-3">
      <p className="fs-13 text-slate-600 dark:text-slate-300">
        {tr('Penjualan {t}, {a}', { t: fmtDay(entry.date), a: formatIDR(info.amount) })}
        {entry.buyer ? ` · ${entry.buyer}` : ''}
        {info.returned > 0 && ` · ${tr('sudah diretur {a}', { a: formatIDR(info.returned) })}`}
      </p>
      {info.items.length > 0 && (
        <ul className="divide-y divide-slate-200/70 rounded-2xl bg-slate-50 px-3 dark:divide-slate-700 dark:bg-slate-800/60">
          {info.items.map((x) => {
            const n = qty[x.i] ?? 0;
            const set = (v: number) => {
              setQty((q) => ({ ...q, [x.i]: v }));
              setManual(null);
            };
            return (
              <li key={x.i} className="flex items-center gap-3 py-2.5">
                <span className="min-w-0 flex-1">
                  <span className="block truncate fs-13 font-bold text-slate-800 dark:text-slate-100">{x.name}</span>
                  <span className="block fs-12 text-slate-500 dark:text-slate-400">
                    {formatIDR(x.price)} · {x.left ? tr('bisa diretur {n}', { n: x.left }) : tr('sudah diretur semua')}
                  </span>
                </span>
                <button type="button" onClick={() => set(n - 1)} disabled={n < 1} aria-label={tr('Kurangi {a}', { a: x.name })} className={step}>
                  <Minus size={15} />
                </button>
                <span className="w-6 text-center fs-14 font-extrabold tabular-nums text-slate-900 dark:text-white">{n}</span>
                <button type="button" onClick={() => set(n + 1)} disabled={n >= x.left} aria-label={tr('Tambah {a}', { a: x.name })} className={step}>
                  <Plus size={15} />
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <label className="flex cursor-pointer items-start gap-2.5 rounded-2xl p-3 ring-1 ring-slate-200 dark:ring-slate-700">
        <input type="checkbox" checked={restock} onChange={(e) => setRestock(e.target.checked)} className="mt-0.5 h-4 w-4 accent-emerald-600" />
        <span>
          <span className="block fs-13 font-bold text-slate-800 dark:text-slate-100">{tr('Barangnya bisa dijual lagi')}</span>
          <span className="block fs-12 text-slate-500 dark:text-slate-400">
            {restock ? tr('Stok dan modalnya kembali.') : tr('Barang rusak: stok tidak kembali, modalnya jadi kerugian.')}
          </span>
        </span>
      </label>
      <div className="grid grid-cols-2 gap-2">
        <label className="block">
          <span className={labelCls}>{tr('Uang yang dikembalikan')}</span>
          <input
            value={amount ? amount.toLocaleString('id-ID') : ''}
            onChange={(e) => setManual(Number(e.target.value.replace(/\D/g, '').slice(0, 10)) || 0)}
            inputMode="numeric"
            placeholder={tr('Rp 0')}
            className={cn(fieldCls, 'tabular-nums')}
          />
        </label>
        <label className="block">
          <span className={labelCls}>{tr('Tanggal')}</span>
          <input type="date" value={date} min={entry.date} max={toLocalDateString()} onChange={(e) => setDate(e.target.value)} className={fieldCls} />
        </label>
      </div>
      {potongBon > 0 && (
        <p className="rounded-2xl bg-amber-50 px-3 py-2.5 fs-12 text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">
          {cash > 0
            ? tr('Bon ini belum lunas, jadi {a} memotong sisa bon dan {b} dikembalikan dari kas.', { a: formatIDR(potongBon), b: formatIDR(cash) })
            : tr('Bon ini belum lunas, jadi {a} memotong sisa bon. Kas tidak berubah.', { a: formatIDR(potongBon) })}
        </p>
      )}
      {cash > 0 && (
        <label className="block">
          <span className={labelCls}>{tr('Diambil dari kas')}</span>
          <select value={kasId} onChange={(e) => setKasId(e.target.value)} className={fieldCls}>
            {kas.map((a) => (
              <option key={a.id} value={a.id}>
                {accountEmoji(a.kind)} {a.name} · {formatIDR(a.balance)}
              </option>
            ))}
          </select>
        </label>
      )}
      <label className="block">
        <span className={labelCls}>{tr('Alasan (opsional)')}</span>
        <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={80} placeholder={tr('Mis. salah ukuran')} className={fieldCls} />
      </label>
      {(error || kurang) && (
        <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 fs-12 font-semibold text-rose-600 dark:bg-rose-500/10">
          {error ? trBebas(error) : tr('Saldo {a} cuma {b}. Pilih kas lain.', { a: k?.name ?? '', b: formatIDR(k?.balance ?? 0) })}
        </p>
      )}
      <button
        type="button"
        onClick={save}
        disabled={busy || kurang}
        className="flex w-full items-center justify-center gap-2 rounded-full bg-slate-900 py-3.5 fs-14 font-extrabold text-white hover:bg-slate-800 disabled:opacity-50 dark:bg-white dark:text-slate-900"
      >
        {busy ? <Loader2 size={16} className="animate-spin" /> : <Undo2 size={16} />} {tr('Simpan retur')}
      </button>
    </div>
  );
}
