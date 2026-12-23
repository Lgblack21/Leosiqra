'use client';

import { useEffect, useState } from 'react';
import { Trash2, Pencil, ArrowUpRight, Wallet, RefreshCw } from 'lucide-react';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { AccountPicker } from '@/components/app/AccountPicker';
import type { Account } from '@/lib/services/accountService';
import { investmentService, Investment } from '@/lib/services/investmentService';
import { cn, formatMoney, toLocalDateString } from '@/lib/utils';
import { lightTap } from '@/lib/haptics';
import { Field, NumberField, inputClass } from './fields';
import { TeksBebas, useTeks } from '@/lib/bahasa/teks';

interface Props {
  inv: Investment | null;
  accounts: Account[];
  onClose: () => void;
}

type Mode = 'view' | 'sell' | 'edit';

const MATURITY_LABEL: Record<string, string> = {
  cairkan: 'Cairkan ke rekening',
  aro_bunga: 'Bunga cair, pokok diperpanjang',
  aro_full: 'Pokok + bunga diperpanjang',
};

export function InvestmentDetailSheet({ inv, accounts, onClose }: Props) {
  const { tr, trBebas, tgl } = useTeks();
  const fmtDate = (d?: Date) => (d ? tgl(d, { day: 'numeric', month: 'short', year: 'numeric' }) : '—');
  const [mode, setMode] = useState<Mode>('view');
  const [confirm, setConfirm] = useState<'delete' | 'cairkan' | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState('');
  // Jual
  const [qty, setQty] = useState('');
  const [price, setPrice] = useState('');
  const [toAccount, setToAccount] = useState('');
  // Edit ringan
  const [name, setName] = useState('');
  const [platform, setPlatform] = useState('');
  const [currentValue, setCurrentValue] = useState('');

  const invId = inv?.id;
  useEffect(() => {
    setMode('view');
    setConfirm(null);
    setError('');
    setDone('');
    setQty('');
    setPrice('');
  }, [invId]);
  useEffect(() => {
    if (!inv) return;
    setToAccount(accounts.some((a) => a.id === inv.accountId) ? (inv.accountId ?? '') : (accounts[0]?.id ?? ''));
    setName(inv.name);
    setPlatform(inv.platform || '');
    setCurrentValue(String(Math.round((Number(inv.currentValue) || 0) * 100) / 100));
  }, [inv, accounts]);

  if (!inv)
    return (
      <BottomSheet isOpen={false} onClose={onClose}>
        {null}
      </BottomSheet>
    );

  const currency = inv.currency || 'IDR';
  const isStock = inv.type === 'Saham';
  const isDeposit = inv.type === 'Deposito';
  const held = Number(isStock ? inv.sharesCount : inv.quantity) || 0;
  const unit = trBebas(isStock ? 'lembar' : inv.unit || 'unit');
  const invested = Number(inv.amountInvested) || 0;
  const current = Number(inv.currentValue) || 0;
  const gain = current - invested;
  const isBuyRow = inv.transactionType === 'Beli' || inv.transactionType === 'Pembelian';
  const isSaleRow = inv.transactionType === 'Jual' || inv.transactionType === 'Penjualan';
  const canSell = !isDeposit && inv.status === 'Active' && isBuyRow && held > 0;
  const canCairkan = isDeposit && inv.transactionType === 'Penempatan' && inv.status === 'Active';
  const canEditValue = inv.status === 'Active' && isBuyRow;
  const matured = !inv.targetDate || inv.targetDate.getTime() <= Date.now();
  const account = accounts.find((a) => a.id === inv.accountId);

  const n = (s: string) => Number(s) || 0;
  const sellQty = n(qty);
  const proceeds = sellQty * n(price);
  const costSold = held > 0 ? (invested * sellQty) / held : 0;
  const sellValid = sellQty > 0 && sellQty <= held && n(price) > 0 && Boolean(toAccount);

  const run = async (fn: () => Promise<string | void>) => {
    setBusy(true);
    setError('');
    try {
      const msg = await fn();
      lightTap();
      if (msg) setDone(msg);
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : tr('Gagal menyimpan.'));
    } finally {
      setBusy(false);
      setConfirm(null);
    }
  };

  const doSell = () =>
    run(async () => {
      const res = await investmentService.sell(inv.id!, {
        quantity: sellQty,
        price: n(price),
        accountId: toAccount,
        date: toLocalDateString(),
      });
      setMode('view');
      setQty('');
      setPrice('');
      return tr('Terjual — {a} masuk ke {r}', {
        a: formatMoney(res.proceeds, currency),
        r: accounts.find((a) => a.id === toAccount)?.name ?? tr('rekening'),
      });
    });

  const doCairkan = () =>
    run(async () => {
      const res = await investmentService.cairkan(inv.id!);
      return tr('Dicairkan — {a} masuk ke {r}', {
        a: formatMoney(res.total, currency),
        r: account?.name ?? tr('rekening'),
      });
    });

  const doDelete = () =>
    run(async () => {
      await investmentService.hardDeleteInvestment(inv);
      onClose();
    });

  // Edit ringan: nama, platform, nilai sekarang — tidak menyentuh saldo.
  const doEdit = () =>
    run(async () => {
      const cv = n(currentValue);
      // Rasio kurs dari modal (tetap sejak dibeli), bukan dari nilai sekarang
      // yang bisa sudah basi; posisi IDR selalu 1.
      const ratio =
        currency === 'IDR' ? 1 : invested > 0 && Number(inv.amountIDR) > 0 ? Number(inv.amountIDR) / invested : 1;
      await investmentService.updateInvestment(inv.id!, {
        ...(name.trim() && !isStock ? { name: name.trim() } : {}),
        platform: platform.trim(),
        ...(canEditValue && cv > 0
          ? {
              currentValue: cv,
              currentValueIDR: cv * ratio,
              returnPercentage: invested > 0 ? ((cv - invested) / invested) * 100 : 0,
            }
          : {}),
      });
      setMode('view');
      return tr('Tersimpan');
    });

  const fetchLive = async () => {
    try {
      const res = await investmentService.getStockPrice(inv.stockCode || inv.name, inv.exchangeCode || 'IDX');
      if ((res.currency || 'IDR') === currency) setPrice(String(res.price));
      else setError(tr('Harga live dalam {a} — isi harga jual dalam {b}.', { a: res.currency, b: currency }));
    } catch {
      setError(tr('Harga live tidak ditemukan — isi manual.'));
    }
  };

  const title = mode === 'sell' ? tr('Jual {a}', { a: inv.name }) : mode === 'edit' ? tr('Edit Posisi') : inv.name;

  return (
    <BottomSheet
      isOpen
      onClose={onClose}
      title={title}
      footer={
        mode === 'sell' ? (
          <div className="px-5 pt-3 pb-[calc(env(safe-area-inset-bottom)+16px)] border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900">
            <div className="flex justify-between text-xs mb-3 px-1 tabular-nums">
              <span className="text-slate-400">{tr('Hasil {a}', { a: formatMoney(proceeds, currency) })}</span>
              <span className={cn('font-black', proceeds - costSold >= 0 ? 'text-emerald-600' : 'text-rose-500')}>
                {proceeds - costSold >= 0 ? tr('Untung') : tr('Rugi')}{' '}
                {formatMoney(Math.abs(proceeds - costSold), currency)}
              </span>
            </div>
            <button
              type="button"
              onClick={doSell}
              disabled={!sellValid || busy}
              className="w-full py-4 rounded-2xl bg-emerald-600 text-white font-black text-sm disabled:opacity-40 active:scale-[0.98] transition-all"
            >
              {busy ? tr('Menyimpan...') : tr('Jual {a}', { a: sellQty > 0 ? `${sellQty} ${unit}` : '' })}
            </button>
          </div>
        ) : mode === 'edit' ? (
          <div className="px-5 pt-3 pb-[calc(env(safe-area-inset-bottom)+16px)] border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setMode('view')}
              className="py-4 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-black text-sm"
            >
              {tr('Batal')}
            </button>
            <button
              type="button"
              onClick={doEdit}
              disabled={busy}
              className="py-4 rounded-2xl bg-indigo-600 text-white font-black text-sm disabled:opacity-40"
            >
              {busy ? tr('Menyimpan...') : tr('Simpan')}
            </button>
          </div>
        ) : undefined
      }
    >
      <div className="space-y-4 pb-[calc(env(safe-area-inset-bottom)+16px)]">
        {error && (
          <div className="rounded-2xl bg-rose-50 dark:bg-rose-500/10 px-4 py-3 text-xs font-bold text-rose-600 dark:text-rose-400">
            <TeksBebas isi={error} />
          </div>
        )}
        {done && (
          <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 px-4 py-3 text-xs font-bold text-emerald-700 dark:text-emerald-400">
            {done}
          </div>
        )}

        {mode === 'view' && (
          <>
            <div className="rounded-3xl bg-slate-50 dark:bg-slate-800/60 p-5">
              <p className="text-xs font-bold text-slate-400">
                {trBebas(inv.type)}
                {inv.platform ? ` · ${inv.platform}` : ''} · {trBebas(inv.transactionType ?? '—')}
                {inv.status === 'Closed' ? ` ${tr('· Selesai')}` : ''}
              </p>
              <p className="mt-1 text-3xl font-black text-slate-900 dark:text-white tabular-nums">
                {formatMoney(current, currency)}
              </p>
              {invested > 0 && Math.abs(gain) >= 0.005 && (
                <p className={cn('text-xs font-black tabular-nums', gain >= 0 ? 'text-emerald-600' : 'text-rose-500')}>
                  {gain >= 0 ? '+' : '−'}
                  {formatMoney(Math.abs(gain), currency)} ({((gain / invested) * 100).toFixed(2)}%)
                </p>
              )}
              <dl className="mt-4 space-y-1.5 text-xs">
                {(
                  [
                    [tr(isSaleRow ? 'Modal terjual' : isDeposit ? 'Pokok' : 'Modal'), formatMoney(invested, currency)],
                    held > 0 ? [tr('Jumlah'), `${held.toLocaleString('id-ID')} ${unit}`] : null,
                    isStock && inv.pricePerShare
                      ? [tr('Harga beli/lembar'), formatMoney(inv.pricePerShare, currency)]
                      : null,
                    isDeposit
                      ? [
                          tr('Bunga'),
                          tr('{a}%/th · pajak {b}%', { a: inv.returnPercentage ?? 0, b: inv.taxPercentage ?? 0 }),
                        ]
                      : null,
                    isDeposit && inv.targetDate ? [tr('Jatuh tempo'), fmtDate(inv.targetDate)] : null,
                    isDeposit && inv.maturityAction
                      ? [tr('Saat jatuh tempo'), trBebas(MATURITY_LABEL[inv.maturityAction] ?? inv.maturityAction)]
                      : null,
                    [tr('Tanggal'), fmtDate(inv.dateInvested)],
                    [tr('Rekening'), account?.name ?? '—'],
                  ].filter(Boolean) as Array<[string, string]>
                ).map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-3">
                    <dt className="text-slate-400">{k}</dt>
                    <dd className="font-bold text-slate-700 dark:text-slate-200 text-right">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {canSell && (
                <button
                  type="button"
                  onClick={() => {
                    lightTap();
                    setMode('sell');
                    setDone('');
                  }}
                  className="flex items-center justify-center gap-1.5 py-3.5 rounded-2xl bg-emerald-600 text-white text-sm font-black"
                >
                  <ArrowUpRight size={16} /> {tr('Jual')}
                </button>
              )}
              {canCairkan && (
                <button
                  type="button"
                  onClick={() => (confirm === 'cairkan' ? doCairkan() : (lightTap(), setConfirm('cairkan')))}
                  disabled={busy}
                  className={cn(
                    'flex items-center justify-center gap-1.5 py-3.5 rounded-2xl text-sm font-black disabled:opacity-40',
                    confirm === 'cairkan' ? 'bg-amber-500 text-white' : 'bg-emerald-600 text-white',
                  )}
                >
                  <Wallet size={16} /> {confirm === 'cairkan' ? tr('Yakin cairkan?') : tr('Cairkan')}
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  lightTap();
                  setMode('edit');
                  setDone('');
                }}
                className="flex items-center justify-center gap-1.5 py-3.5 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-sm font-black"
              >
                <Pencil size={15} /> {tr('Edit')}
              </button>
            </div>
            {confirm === 'cairkan' && (
              <p className="fs-11 text-center text-slate-500 px-2">
                {matured
                  ? tr('Pokok + bunga masuk ke {a}.', { a: account?.name ?? tr('rekening sumber') })
                  : tr('Belum jatuh tempo ({a}) — bunga HANGUS, hanya pokok {b} yang masuk ke {c}.', {
                      a: fmtDate(inv.targetDate),
                      b: formatMoney(invested, currency),
                      c: account?.name ?? tr('rekening sumber'),
                    })}{' '}
                {tr('Tap lagi untuk lanjut.')}
              </p>
            )}

            <button
              type="button"
              onClick={() => (confirm === 'delete' ? doDelete() : (lightTap(), setConfirm('delete')))}
              disabled={busy}
              className={cn(
                'w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl text-sm font-black transition-colors disabled:opacity-40',
                confirm === 'delete'
                  ? 'bg-rose-500 text-white'
                  : 'bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400',
              )}
            >
              <Trash2 size={15} /> {confirm === 'delete' ? tr('Yakin hapus?') : tr('Hapus catatan')}
            </button>
            {confirm === 'delete' && (
              <p className="fs-11 text-center text-slate-500 px-2">
                {isSaleRow
                  ? tr('Uang hasil jual ditarik lagi dari {a} dan {b} dikembalikan ke posisi asal.', {
                      a: account?.name ?? tr('rekening'),
                      b: unit,
                    })
                  : inv.transactionType === 'Penarikan'
                    ? tr('Dana pencairan ditarik lagi dan deposito asal dibuka kembali.')
                    : tr('Efeknya ke saldo {a} dibatalkan.', { a: account?.name ?? tr('rekening') })}{' '}
                {tr('Tap lagi untuk menghapus.')}
              </p>
            )}
          </>
        )}

        {mode === 'sell' && (
          <>
            <Field
              label={tr('Jumlah dijual ({a})', { a: unit })}
              hint={tr('Dimiliki {a} {b}', { a: held.toLocaleString('id-ID'), b: unit })}
            >
              <div className="flex gap-2">
                <div className="flex-1">
                  <NumberField value={qty} onChange={setQty} ariaLabel={tr('Jumlah dijual')} />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    lightTap();
                    setQty(String(held));
                  }}
                  className="shrink-0 px-4 rounded-2xl border border-slate-200 dark:border-slate-700 text-xs font-black text-slate-600 dark:text-slate-300"
                >
                  {tr('Semua')}
                </button>
              </div>
            </Field>
            <Field label={tr('Harga jual / {a} ({b})', { a: unit, b: currency })}>
              <div className="flex gap-2">
                <div className="flex-1">
                  <NumberField value={price} onChange={setPrice} ariaLabel={tr('Harga jual')} />
                </div>
                {isStock && (
                  <button
                    type="button"
                    onClick={fetchLive}
                    className="shrink-0 px-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 text-xs font-black text-indigo-600 dark:text-indigo-400 flex items-center gap-1"
                  >
                    <RefreshCw size={13} /> {tr('Live')}
                  </button>
                )}
              </div>
            </Field>
            {sellQty > held && (
              <p className="fs-11 font-bold text-rose-500 px-1">{tr('Melebihi jumlah yang dimiliki.')}</p>
            )}
            <AccountPicker
              accounts={accounts}
              value={toAccount}
              onChange={setToAccount}
              label={tr('Uang masuk ke rekening')}
            />
            <button type="button" onClick={() => setMode('view')} className="text-xs font-bold text-slate-400 px-1">
              {tr('← Kembali ke detail')}
            </button>
          </>
        )}

        {mode === 'edit' && (
          <>
            {!isStock && (
              <Field label={tr('Nama')}>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  aria-label={tr('Nama')}
                  className={inputClass}
                />
              </Field>
            )}
            <Field label={tr('Platform / bank')}>
              <input
                value={platform}
                onChange={(e) => setPlatform(e.target.value)}
                aria-label={tr('Platform')}
                className={inputClass}
              />
            </Field>
            {canEditValue && (
              <Field
                label={tr('Nilai sekarang ({a})', { a: currency })}
                hint={tr('Untuk memperbarui untung/rugi. Tidak mengubah saldo rekening.')}
              >
                <NumberField value={currentValue} onChange={setCurrentValue} ariaLabel={tr('Nilai sekarang')} />
              </Field>
            )}
            <p className="fs-11 text-slate-400 px-1">
              {tr(
                'Salah jumlah, harga beli, atau rekening? Hapus catatan ini (saldo kembali otomatis) lalu catat ulang.',
              )}
            </p>
          </>
        )}
      </div>
    </BottomSheet>
  );
}
