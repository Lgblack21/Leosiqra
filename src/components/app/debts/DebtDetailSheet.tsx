'use client';

import { useEffect, useMemo, useState } from 'react';
import { HandCoins, Trash2, CheckCircle2, CalendarClock } from 'lucide-react';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { AmountKeypad, groupDigits } from '@/components/app/AmountKeypad';
import { AccountPicker } from '@/components/app/AccountPicker';
import { transactionService, Transaction } from '@/lib/services/transactionService';
import type { Account } from '@/lib/services/accountService';
import { debtService } from '@/lib/services/debtService';
import { cn, formatMoney } from '@/lib/utils';
import { lightTap } from '@/lib/haptics';
import { dueLabel, type DebtDue } from '@/lib/debtDue';
import { DueDateField } from '@/components/app/debts/DueDateField';
import { TeksBebas, useTeks } from '@/lib/bahasa/teks';

interface Props {
  debt: Transaction | null;
  remaining: number;
  payments: Transaction[];
  accounts: Account[];
  onClose: () => void;
}

export function DebtDetailSheet({ debt, remaining, payments, accounts, onClose }: Props) {
  const teks = useTeks();
  const { tr, trBebas, tgl } = teks;
  const fmtDate = (d: Date | string) => tgl(new Date(d), { day: 'numeric', month: 'short', year: 'numeric' });
  const [paying, setPaying] = useState(false);
  const [amount, setAmount] = useState('');
  const [accountId, setAccountId] = useState('');
  const [needAccount, setNeedAccount] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState('');
  const [editDue, setEditDue] = useState(false);
  const [dueDraft, setDueDraft] = useState<DebtDue | null>(null);

  // Reset hanya saat catatan yang dibuka BERGANTI (id), bukan tiap objeknya
  // diperbarui — setelah bayar, daftar di-refresh otomatis dan pesan sukses
  // jangan ikut hilang.
  const debtId = debt?.id;
  const debtAccountId = debt?.accountId;
  useEffect(() => {
    setPaying(false);
    setAmount('');
    setConfirmDelete(false);
    setError('');
    setDone('');
    setEditDue(false);
  }, [debtId]);
  useEffect(() => {
    // Rekening catatan lama bisa tidak valid ("General") — minta pilih di depan.
    const valid = accounts.some((a) => a.id === debtAccountId);
    setNeedAccount(!valid);
    setAccountId((prev) =>
      valid ? (debtAccountId ?? '') : prev && accounts.some((a) => a.id === prev) ? prev : (accounts[0]?.id ?? ''),
    );
  }, [debtId, debtAccountId, accounts]);

  const history = useMemo(
    () => [...payments].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
    [payments],
  );

  if (!debt)
    return (
      <BottomSheet isOpen={false} onClose={onClose}>
        {null}
      </BottomSheet>
    );

  const isHutang = debt.category === 'Hutang';
  const currency = debt.currency || 'IDR';
  const principal = Number(debt.amount) || 0;
  const paidPct = principal > 0 ? Math.min(100, ((principal - remaining) / principal) * 100) : 0;
  const amountNumber = Number(amount || '0');
  const lunas = remaining <= 0;

  const submitPay = async () => {
    if (!debt.id || amountNumber <= 0) return;
    setBusy(true);
    setError('');
    try {
      const res = await debtService.pay(debt.id, { amount: amountNumber, ...(needAccount ? { accountId } : {}) });
      lightTap();
      setDone(
        res.settled
          ? tr('Lunas! {a} tercatat.', { a: formatMoney(res.paid, currency) })
          : tr('{a} tercatat. Sisa {b}.', {
              a: formatMoney(res.paid, currency),
              b: formatMoney(res.remaining, currency),
            }),
      );
      setPaying(false);
      setAmount('');
    } catch (e) {
      const msg = e instanceof Error && e.message ? e.message : 'Gagal menyimpan pembayaran.';
      if (msg.toLowerCase().includes('pilih rekening')) setNeedAccount(true);
      setError(msg);
    } finally {
      setBusy(false);
    }
  };

  const saveDue = async () => {
    if (!debt.id) return;
    setBusy(true);
    setError('');
    try {
      await transactionService.updateTransaction(debt.id, { due: dueDraft });
      lightTap();
      setEditDue(false);
      setDone(dueDraft ? tr('Jatuh tempo disimpan.') : tr('Jatuh tempo dihapus.'));
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : tr('Gagal menyimpan jatuh tempo.'));
    } finally {
      setBusy(false);
    }
  };
  const due = debt.due ? dueLabel(debt.due, undefined, teks) : null;

  const handleDelete = async () => {
    if (!confirmDelete) {
      lightTap();
      setConfirmDelete(true);
      return;
    }
    setBusy(true);
    try {
      await transactionService.deleteTransaction(debt);
      lightTap();
      onClose();
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : tr('Gagal menghapus.'));
      setBusy(false);
    }
  };

  return (
    <BottomSheet
      isOpen={Boolean(debt)}
      onClose={onClose}
      title={
        paying
          ? isHutang
            ? tr('Bayar Hutang')
            : tr('Terima Pembayaran')
          : isHutang
            ? tr('Detail Hutang')
            : tr('Detail Piutang')
      }
      footer={
        paying ? (
          <div className="pb-[env(safe-area-inset-bottom)]">
            <AmountKeypad value={amount} onChange={setAmount} currencySymbol={currency} />
            <div className="px-5 pb-4">
              <button
                type="button"
                onClick={submitPay}
                disabled={busy || amountNumber <= 0 || (needAccount && !accountId)}
                className="w-full py-4 rounded-2xl bg-indigo-600 text-white font-black text-sm disabled:opacity-40 active:scale-[0.98] transition-all"
              >
                {busy
                  ? tr('Menyimpan...')
                  : tr('Simpan {a} {b}', {
                      a: tr(amountNumber >= remaining ? 'Pelunasan' : 'Cicilan'),
                      b: amountNumber > 0 ? groupDigits(amount) : '',
                    })}
              </button>
            </div>
          </div>
        ) : undefined
      }
    >
      <div className="space-y-4 pb-[calc(env(safe-area-inset-bottom)+16px)]">
        <div className="rounded-3xl bg-slate-50 dark:bg-slate-800/60 p-5">
          <p className="text-xs font-bold text-slate-400">
            {isHutang
              ? tr('Hutang ke {a}', { a: debt.lenderName || '—' })
              : tr('Piutang dari {a}', { a: debt.lenderName || '—' })}
          </p>
          <p
            className={cn(
              'mt-1 text-3xl font-black tabular-nums',
              lunas ? 'text-emerald-600' : isHutang ? 'text-rose-500' : 'text-emerald-600',
            )}
          >
            {lunas ? tr('Lunas') : formatMoney(remaining, currency)}
          </p>
          <p className="text-xs font-medium text-slate-400 tabular-nums">
            {lunas
              ? tr('Pokok {a}', { a: formatMoney(principal, currency) })
              : tr('sisa dari {a}', { a: formatMoney(principal, currency) })}
          </p>
          <div className="mt-3 h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all duration-500"
              style={{ width: `${paidPct}%` }}
            />
          </div>
          <p className="mt-2 fs-11 text-slate-400">
            {debt.subCategory && debt.subCategory !== 'Piutang' ? `${trBebas(debt.subCategory)} · ` : ''}
            {tr('dicatat {t}', { t: fmtDate(debt.date) })}
            {debt.note ? ` · ${debt.note}` : ''}
          </p>
        </div>

        {done && (
          <div className="flex items-center gap-2 rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 px-4 py-3 text-xs font-bold text-emerald-700 dark:text-emerald-400">
            <CheckCircle2 size={16} /> {done}
          </div>
        )}
        {error && (
          <div className="rounded-2xl bg-rose-50 dark:bg-rose-500/10 px-4 py-3 text-xs font-bold text-rose-600 dark:text-rose-400">
            <TeksBebas isi={error} />
          </div>
        )}

        {paying ? (
          <div className="space-y-3">
            <div className="flex gap-2">
              {[
                ['50%', Math.round(remaining / 2)],
                ['Lunasi', remaining],
              ].map(([label, value]) => (
                <button
                  key={label as string}
                  type="button"
                  onClick={() => {
                    lightTap();
                    setAmount(String(value));
                  }}
                  className="px-4 py-2 rounded-full text-xs font-black border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                >
                  {trBebas(label as string)} · {formatMoney(value as number, currency)}
                </button>
              ))}
            </div>
            {needAccount && (
              <AccountPicker
                accounts={accounts}
                value={accountId}
                onChange={setAccountId}
                label={isHutang ? tr('Bayar dari rekening') : tr('Masuk ke rekening')}
              />
            )}
            {!needAccount && (
              <p className="fs-11 text-slate-400 px-1">
                {isHutang ? tr('Dibayar dari') : tr('Masuk ke')} {accounts.find((a) => a.id === accountId)?.name}.
              </p>
            )}
            <button type="button" onClick={() => setPaying(false)} className="text-xs font-bold text-slate-400 px-1">
              {tr('← Kembali ke detail')}
            </button>
          </div>
        ) : (
          <>
            {!lunas && (
              <div className="rounded-2xl border border-slate-100 dark:border-slate-800 p-4">
                {editDue ? (
                  <div className="space-y-3">
                    <DueDateField value={dueDraft} onChange={setDueDraft} />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setEditDue(false)}
                        className="flex-1 py-3 rounded-xl text-xs font-black bg-slate-100 dark:bg-slate-800 text-slate-500"
                      >
                        {tr('Batal')}
                      </button>
                      <button
                        type="button"
                        onClick={saveDue}
                        disabled={busy}
                        className="flex-1 py-3 rounded-xl text-xs font-black bg-indigo-600 text-white disabled:opacity-40"
                      >
                        {busy ? tr('Menyimpan...') : tr('Simpan')}
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      lightTap();
                      setDueDraft(debt.due ?? null);
                      setEditDue(true);
                      setDone('');
                    }}
                    className="w-full flex items-center gap-3 text-left"
                  >
                    <CalendarClock
                      size={18}
                      className={cn('shrink-0', due?.urgent ? 'text-rose-500' : 'text-slate-400')}
                    />
                    <span className="min-w-0 flex-1">
                      <span
                        className={cn(
                          'block text-sm font-bold',
                          due?.urgent ? 'text-rose-600 dark:text-rose-400' : 'text-slate-800 dark:text-slate-100',
                        )}
                      >
                        {due ? due.text : tr('Belum ada jatuh tempo')}
                      </span>
                      <span className="block fs-11 text-slate-400">
                        {due ? tr('Ketuk untuk ubah') : tr('Atur supaya diingatkan H-3 & H-1')}
                      </span>
                    </span>
                    <span className="text-xs font-black text-indigo-600 dark:text-indigo-400">
                      {due ? tr('Ubah') : tr('Atur')}
                    </span>
                  </button>
                )}
              </div>
            )}

            {!lunas && (
              <button
                type="button"
                onClick={() => {
                  lightTap();
                  setPaying(true);
                  setDone('');
                }}
                className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl bg-indigo-600 text-white text-sm font-black active:scale-[0.98] transition-all"
              >
                <HandCoins size={17} /> {isHutang ? tr('Bayar cicilan') : tr('Catat pembayaran masuk')}
              </button>
            )}

            <section>
              <h3 className="text-xs font-black text-slate-500 dark:text-slate-400 mb-2 px-1">
                {tr('Riwayat pembayaran')}
              </h3>
              {history.length === 0 ? (
                <p className="text-xs text-slate-400 px-1">{tr('Belum ada pembayaran.')}</p>
              ) : (
                <ul className="rounded-2xl border border-slate-100 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
                  {history.map((p) => (
                    <li key={p.id} className="flex items-center justify-between px-4 py-3 text-sm">
                      <span>
                        <span className="block font-bold text-slate-800 dark:text-slate-100">
                          {p.subCategory?.endsWith('Lunas') ? tr('Pelunasan') : tr('Cicilan')}
                        </span>
                        <span className="block fs-11 text-slate-400">{fmtDate(p.date)}</span>
                      </span>
                      <span className="font-black tabular-nums text-slate-700 dark:text-slate-200">
                        {formatMoney(p.amount, p.currency || currency)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <button
              type="button"
              onClick={handleDelete}
              disabled={busy}
              className={cn(
                'w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl text-sm font-black transition-colors disabled:opacity-40',
                confirmDelete
                  ? 'bg-rose-500 text-white'
                  : 'bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400',
              )}
            >
              <Trash2 size={15} /> {confirmDelete ? tr('Yakin hapus catatan ini?') : tr('Hapus catatan')}
            </button>
            {confirmDelete && (
              <p className="fs-11 text-center text-slate-500">
                {tr('Riwayat pembayaran yang sudah tercatat tidak ikut terhapus. Tap lagi untuk menghapus.')}
              </p>
            )}
          </>
        )}
      </div>
    </BottomSheet>
  );
}
