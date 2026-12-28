'use client';

import { useEffect, useState } from 'react';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { AmountKeypad } from '@/components/app/AmountKeypad';
import { accountService, type Account } from '@/lib/services/accountService';
import { transactionService, type Transaction } from '@/lib/services/transactionService';
import { auth } from '@/lib/cf-client';
import { ADJ_MAX_DAYS, adjustDailyPlan, adjustDelta, newAdjustRequestId } from '@/lib/balanceAdjust';
import { cn, formatMoney } from '@/lib/utils';
import { lightTap } from '@/lib/haptics';
import { TeksBebas, useTeks } from '@/lib/bahasa/teks';

interface Props {
  account: Account | null;
  onClose: () => void;
  /** Dipanggil setelah tersimpan, dengan kalimat ringkas untuk ditampilkan. */
  onDone: (message: string) => void;
}

// "Sesuaikan saldo" versi HP — endpoint & aturan sama dengan AccountDetail web
// (POST /api/member/accounts/:id/adjust): selisih dicatat netral sebagai
// penyesuaian, atau (centang harian) sebagai pemasukan/pengeluaran tak tercatat
// dibagi per hari. requestId tetap selama sheet terbuka = aman ditekan dua kali.
export function AdjustBalanceSheet({ account, onClose, onDone }: Props) {
  if (!account)
    return (
      <BottomSheet isOpen={false} onClose={onClose}>
        {null}
      </BottomSheet>
    );
  // key = form baru (nominal, centang, requestId) tiap ganti rekening.
  return <AdjustBalanceForm key={account.id} account={account} onClose={onClose} onDone={onDone} />;
}

function AdjustBalanceForm({ account, onClose, onDone }: Props & { account: Account }) {
  const { tr, tgl } = useTeks();
  const fmtDate = (ymd: string) => {
    const [y, m, d] = ymd.slice(0, 10).split('-').map(Number);
    return tgl(new Date(y, m - 1, d), { day: 'numeric', month: 'short' });
  };
  const [actual, setActual] = useState('');
  const [note, setNote] = useState('');
  const [daily, setDaily] = useState(false);
  const [rid] = useState(newAdjustRequestId);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [transactions, setTransactions] = useState<Transaction[] | null>(null);

  // Transaksi hanya perlu untuk pratinjau "catat harian" (tanggal transaksi terakhir).
  useEffect(() => {
    if (!daily || transactions) return;
    transactionService
      .getUserTransactions(auth.currentUser?.uid ?? '')
      .then(setTransactions)
      .catch(() => setTransactions([]));
  }, [daily, transactions]);

  const cur = account.currency || 'IDR';
  const balance = account.balance || 0;
  const actualNum = actual !== '' ? Number(actual) : null;
  const delta = adjustDelta(actualNum, balance);
  const plan =
    daily && account.id && delta !== null && delta !== 0 && transactions
      ? adjustDailyPlan(account.id, cur, delta, transactions)
      : null;

  const submit = async () => {
    if (!account.id || actualNum === null || delta === null || delta === 0 || busy) return;
    setBusy(true);
    setError('');
    try {
      const r = await accountService.adjustToActual(account.id, {
        actual: actualNum,
        expected: balance,
        note: note.trim(),
        requestId: rid,
        daily,
      });
      lightTap();
      const tanda = `${delta > 0 ? '+' : '−'}${formatMoney(Math.abs(delta), cur)}`;
      onDone(
        daily
          ? tr(
              r.days && r.days > 1
                ? '{t} {a} dicatat dalam {n} hari — saldo {r} sudah pas'
                : '{t} {a} dicatat — saldo {r} sudah pas',
              { t: tr(delta > 0 ? 'Pemasukan' : 'Pengeluaran'), a: tanda, n: r.days ?? 1, r: account.name },
            )
          : tr('Saldo {r} disesuaikan {a}', { r: account.name, a: tanda }),
      );
      onClose();
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : tr('Gagal menyimpan. Coba lagi.'));
      setBusy(false);
    }
  };

  return (
    <BottomSheet
      isOpen
      onClose={onClose}
      title={tr('Sesuaikan saldo')}
      footer={
        <div className="pb-[env(safe-area-inset-bottom)]">
          <AmountKeypad value={actual} onChange={setActual} currencySymbol={cur} />
          <div className="px-5 pb-4">
            <button
              type="button"
              onClick={submit}
              disabled={busy || delta === null || delta === 0}
              className="w-full py-4 rounded-2xl bg-indigo-600 text-white font-black text-sm disabled:opacity-40 active:scale-[0.98] transition-all"
            >
              {busy ? tr('Menyimpan...') : tr('Simpan')}
            </button>
          </div>
        </div>
      }
    >
      <div className="space-y-3">
        {error && (
          <div className="rounded-2xl bg-rose-50 dark:bg-rose-500/10 px-4 py-3 text-xs font-bold text-rose-600 dark:text-rose-400">
            <TeksBebas isi={error} />
          </div>
        )}

        <div className="rounded-3xl bg-slate-50 dark:bg-slate-800/60 p-4 grid grid-cols-2 gap-3">
          <div className="min-w-0">
            <p className="fs-10 font-bold text-slate-400 uppercase tracking-wider">{tr('Tercatat')}</p>
            <p className="text-sm font-black text-slate-900 dark:text-white tabular-nums truncate">
              {formatMoney(balance, cur)}
            </p>
          </div>
          <div className="min-w-0">
            <p className="fs-10 font-bold text-slate-400 uppercase tracking-wider">{tr('Saldo sebenarnya')}</p>
            <p className="text-sm font-black text-indigo-600 dark:text-indigo-400 tabular-nums truncate">
              {actualNum !== null ? formatMoney(actualNum, cur) : '—'}
            </p>
          </div>
        </div>

        <p className="px-1 text-xs text-slate-500 dark:text-slate-400">
          {tr('Ketik saldo {r} sesuai m-banking atau dompet.', { r: account.name })}{' '}
          {daily
            ? tr('Selisihnya dicatat sebagai pemasukan/pengeluaran harian.')
            : tr('Selisihnya dicatat sebagai penyesuaian, tidak dihitung pemasukan atau pengeluaran.')}
        </p>

        {delta !== null && (
          <p
            className={cn(
              'flex justify-between rounded-2xl px-4 py-2.5 text-xs font-black',
              delta === 0
                ? 'bg-slate-50 text-slate-500 dark:bg-slate-800/60 dark:text-slate-400'
                : delta > 0
                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400'
                  : 'bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-400',
            )}
          >
            <span>
              {delta === 0 ? tr('Sudah sama, tidak ada selisih') : delta > 0 ? tr('Saldo naik') : tr('Saldo turun')}
            </span>
            {delta !== 0 && (
              <span className="tabular-nums">
                {delta > 0 ? '+' : '−'}
                {formatMoney(Math.abs(delta), cur)}
              </span>
            )}
          </p>
        )}

        <label
          className={cn(
            'flex items-start gap-3 rounded-2xl border px-4 py-3 transition-colors',
            daily
              ? 'bg-indigo-50 border-indigo-200 dark:bg-indigo-500/10 dark:border-indigo-500/30'
              : 'bg-white border-slate-100 dark:bg-slate-900 dark:border-slate-800',
          )}
        >
          <input
            type="checkbox"
            checked={daily}
            onChange={(e) => {
              lightTap();
              setDaily(e.target.checked);
              setError('');
            }}
            className="mt-0.5 h-4 w-4 shrink-0 accent-indigo-600"
          />
          <span className="min-w-0">
            <span className="block text-xs font-black text-slate-900 dark:text-white">
              {tr('Catat sebagai transaksi harian')}
            </span>
            <span className="block fs-11 text-slate-500 dark:text-slate-400">
              {tr(
                delta !== null && delta > 0
                  ? 'Lama tidak mencatat? Selisihnya dibagi rata per hari sejak transaksi terakhir rekening ini, masuk ke laporan sebagai pemasukan tak tercatat.'
                  : 'Lama tidak mencatat? Selisihnya dibagi rata per hari sejak transaksi terakhir rekening ini, masuk ke laporan sebagai pengeluaran tak tercatat.',
              )}
            </span>
            {daily && delta !== null && delta !== 0 && (
              <span className="mt-1 block fs-11 font-bold text-indigo-700 dark:text-indigo-300">
                {!plan
                  ? tr('Menghitung…')
                  : plan.days > 1
                    ? tr('{a} hari ({b} – {c}) · ±{d}/hari', {
                        a: plan.days,
                        b: fmtDate(plan.from),
                        c: fmtDate(plan.to),
                        d: formatMoney(plan.perDay, cur),
                      })
                    : plan.last
                      ? tr('1 catatan hari ini (transaksi terakhir juga hari ini)')
                      : tr('1 catatan hari ini')}
                {plan && plan.days === ADJ_MAX_DAYS ? ` ${tr('· maks 60 hari terakhir')}` : ''}
              </span>
            )}
          </span>
        </label>

        <input
          value={note}
          maxLength={120}
          onChange={(e) => setNote(e.target.value)}
          placeholder={tr('Catatan (opsional), mis. biaya admin bank')}
          className="w-full rounded-2xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3 text-sm text-slate-900 dark:text-white outline-none focus:border-indigo-300"
        />
      </div>
    </BottomSheet>
  );
}
