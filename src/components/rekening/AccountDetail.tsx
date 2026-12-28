'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowDownLeft, ArrowUpRight, CalendarClock, ChevronRight, Edit2, Scale, Trash2 } from 'lucide-react';
import { NumberInput } from '@/components/ui/NumberInput';
import { useFeedback } from '@/components/ui/Feedback';
import { accountService } from '@/lib/services/accountService';
import { Modal } from '@/components/ui/Modal';
import type { Account } from '@/lib/services/accountService';
import type { Transaction } from '@/lib/services/transactionService';
import { computeCreditUsage, getCardCycle, isCreditAccountType } from '@/lib/creditCard';
import { categoryVisual } from '@/lib/categoryEmoji';
import { ADJ_MAX_DAYS, adjustDailyPlan, adjustDelta, newAdjustRequestId } from '@/lib/balanceAdjust';
import { cn, formatMoney, isIncomingTransaction } from '@/lib/utils';
import { useTeks } from '@/lib/bahasa/teks';

// Detail satu rekening (pindahan dari halaman Kartu Saya yang dihapus):
// saldo atau limit kartu, siklus tagihan kartu kredit, arus masuk/keluar bulan
// ini, dan transaksi terakhir. Nominal dalam mata uang rekening itu sendiri.
// Catatan Hutang/Piutang (type "debt") bukan arus kas, jadi tidak ikut.

const isIn = (t: Transaction) =>
  isIncomingTransaction(t) || (t.type === 'topup' && Boolean(t.subCategory?.includes('Masuk')));

export function AccountDetail({
  account,
  transactions,
  hidden,
  deleting,
  onClose,
  onEdit,
  onDelete,
}: {
  account: Account | null;
  transactions: Transaction[];
  hidden: boolean;
  deleting: boolean;
  onClose: () => void;
  onEdit: (a: Account) => void;
  onDelete: (a: Account) => void;
}) {
  const { b, tr, trBebas, kat, tgl } = useTeks();
  const fmtDate = (ymd: string) => {
    const [y, m, d] = ymd.slice(0, 10).split('-').map(Number);
    return tgl(new Date(y, m - 1, d), { day: 'numeric', month: 'long' });
  };
  const acc = account;
  const cur = acc?.currency || 'IDR';
  const { toast } = useFeedback();
  // Form "Sesuaikan saldo": isi saldo sebenarnya (cek m-banking/dompet), selisihnya dicatat.
  const [adjRaw, setAdj] = useState<{ accId: string; actual: string; note: string; rid: string; saving: boolean; error: string; daily: boolean } | null>(null);
  const adj = adjRaw && adjRaw.accId === acc?.id ? adjRaw : null; // form tidak terbawa ke rekening lain
  const bukaAdj = () =>
    setAdj({ accId: acc?.id ?? '', actual: '', note: '', rid: newAdjustRequestId(), saving: false, error: '', daily: false });
  const adjActual = adj && adj.actual !== '' ? Number(adj.actual) : null;
  const adjDelta = acc ? adjustDelta(adjActual, acc.balance || 0) : null;
  const simpanAdj = async () => {
    if (!acc?.id || !adj || adjActual === null || adjDelta === null || adjDelta === 0 || adj.saving) return;
    setAdj({ ...adj, saving: true, error: '' });
    try {
      const r = await accountService.adjustToActual(acc.id, { actual: adjActual, expected: acc.balance || 0, note: adj.note.trim(), requestId: adj.rid, daily: adj.daily });
      const tanda = `${adjDelta > 0 ? '+' : '−'}${formatMoney(Math.abs(adjDelta), cur)}`;
      toast.success(
        adj.daily
          ? tr(
              r.days && r.days > 1
                ? '{t} {a} dicatat dalam {n} hari — saldo {r} sudah pas'
                : '{t} {a} dicatat — saldo {r} sudah pas',
              { t: tr(adjDelta > 0 ? 'Pemasukan' : 'Pengeluaran'), a: tanda, n: r.days ?? 1, r: acc.name },
            )
          : tr('Saldo {a} disesuaikan {b}', { a: acc.name, b: tanda }),
      );
      setAdj(null);
    } catch (e) {
      setAdj((p) => (p ? { ...p, saving: false, error: e instanceof Error ? e.message : tr('Gagal menyimpan. Coba lagi.') } : p));
    }
  };
  const money = (n: number) => (hidden ? '••••••' : formatMoney(n, cur));
  // Pratinjau "catat harian": sehari setelah transaksi terakhir rekening ini s.d. hari ini (maks 60 hari).
  const adjPlan =
    acc?.id && adj?.daily && adjDelta !== null && adjDelta !== 0 ? adjustDailyPlan(acc.id, cur, adjDelta, transactions) : null;

  const own = acc ? transactions.filter((t) => t.accountId === acc.id && t.type !== 'debt') : [];
  const now = new Date();
  const thisMonth = own.filter((t) => {
    const d = new Date(t.date);
    return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
  });
  const monthIn = thisMonth.filter(isIn).reduce((s, t) => s + (Number(t.amount) || 0), 0);
  const monthOut = thisMonth.filter((t) => !isIn(t)).reduce((s, t) => s + (Number(t.amount) || 0), 0);
  const recent = [...own]
    .sort(
      (a, b) =>
        new Date(b.date).getTime() - new Date(a.date).getTime() ||
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    )
    .slice(0, 8);

  const credit = acc && isCreditAccountType(acc.type);
  const usage = acc && credit ? computeCreditUsage(acc, transactions) : null;
  const cycle = acc && credit ? getCardCycle(acc, transactions) : null;
  const monthName = tgl(now, { month: 'long' });

  return (
    <Modal isOpen={Boolean(acc)} onClose={onClose} title={acc?.name ?? tr('Rekening')} maxWidth="max-w-lg">
      {acc && (
        <div className="space-y-5">
          {usage ? (
            <div className="grid grid-cols-3 gap-2 rounded-[20px] bg-slate-50 p-4 text-center">
              <div>
                <p className="fs-12 font-semibold text-slate-500">{tr('Terpakai')}</p>
                <p className="mt-0.5 truncate fs-15 font-extrabold text-rose-600 tabular-nums">{money(usage.used)}</p>
              </div>
              <div>
                <p className="fs-12 font-semibold text-slate-500">{tr('Sisa limit')}</p>
                <p className="mt-0.5 truncate fs-15 font-extrabold text-emerald-600 tabular-nums">
                  {usage.limit > 0 ? money(usage.remaining) : '—'}
                </p>
              </div>
              <div>
                <p className="fs-12 font-semibold text-slate-500">{tr('Limit')}</p>
                <p className="mt-0.5 truncate fs-15 font-extrabold text-slate-900 tabular-nums">
                  {usage.limit > 0 ? money(usage.limit) : '—'}
                </p>
              </div>
            </div>
          ) : (
            <div className="rounded-[20px] bg-slate-50 p-4">
              <p className="fs-13 font-semibold text-slate-500">{tr('Saldo saat ini')}</p>
              <p
                className={cn(
                  'mt-0.5 fsh-30 font-extrabold tracking-tight tabular-nums',
                  (acc.balance || 0) < 0 ? 'text-rose-600' : 'text-slate-900',
                )}
              >
                {money(acc.balance || 0)}
              </p>
              {!adj ? (
                <button
                  type="button"
                  onClick={bukaAdj}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 fs-13 font-bold text-slate-700 ring-1 ring-slate-200 hover:ring-slate-300"
                >
                  <Scale size={15} /> {tr('Sesuaikan saldo')}
                </button>
              ) : (
                <div className="mt-3 space-y-3 rounded-2xl bg-white p-3.5 ring-1 ring-slate-200">
                  <div>
                    <p className="fs-14 font-extrabold text-slate-900">{tr('Sesuaikan saldo')}</p>
                    <p className="fs-12 text-slate-500">
                      {tr('Isi saldo yang benar sesuai m-banking atau dompet.')}{' '}
                      {adj.daily
                        ? tr('Selisihnya dicatat sebagai pemasukan/pengeluaran harian.')
                        : tr('Selisihnya dicatat sebagai penyesuaian — tidak dihitung pemasukan atau pengeluaran.')}
                    </p>
                  </div>
                  <label className="block">
                    <span className="fs-12 font-semibold text-slate-500">{tr('Saldo sebenarnya ({a})', { a: cur })}</span>
                    <NumberInput
                      value={adj.actual}
                      onChange={(v) => setAdj({ ...adj, actual: v, error: '' })}
                      placeholder="0"
                      autoFocus
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 fsh-20 font-extrabold tabular-nums text-slate-900 outline-none focus:border-slate-400"
                    />
                  </label>
                  {adjDelta !== null && (
                    <p
                      className={cn(
                        'flex justify-between rounded-xl px-3 py-2 fs-13 font-bold',
                        adjDelta === 0 ? 'bg-slate-50 text-slate-500' : adjDelta > 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700',
                      )}
                    >
                      <span>{adjDelta === 0 ? tr('Sudah sama, tidak ada selisih') : adjDelta > 0 ? tr('Saldo naik') : tr('Saldo turun')}</span>
                      {adjDelta !== 0 && (
                        <span className="tabular-nums">
                          {adjDelta > 0 ? '+' : '−'}
                          {formatMoney(Math.abs(adjDelta), cur)}
                        </span>
                      )}
                    </p>
                  )}
                  <label
                    className={cn(
                      'flex cursor-pointer items-start gap-2.5 rounded-xl px-3 py-2.5 ring-1 transition-colors',
                      adj.daily ? 'bg-indigo-50 ring-indigo-200' : 'bg-slate-50 ring-slate-200',
                    )}
                  >
                    <input
                      type="checkbox"
                      checked={adj.daily}
                      onChange={(e) => setAdj({ ...adj, daily: e.target.checked, error: '' })}
                      className="mt-0.5 h-4 w-4 shrink-0 accent-indigo-600"
                    />
                    <span className="min-w-0">
                      <span className="block fs-13 font-bold text-slate-900">{tr('Catat sebagai transaksi harian')}</span>
                      <span className="block fs-12 text-slate-500">
                        {adjDelta !== null && adjDelta > 0
                          ? tr('Lama tidak mencatat? Selisihnya dibagi rata per hari sejak transaksi terakhir rekening ini, masuk ke Laporan sebagai pemasukan tak tercatat.')
                          : tr('Lama tidak mencatat? Selisihnya dibagi rata per hari sejak transaksi terakhir rekening ini, masuk ke Laporan sebagai pengeluaran tak tercatat.')}
                      </span>
                      {adjPlan && (
                        <span className="mt-1.5 block fs-12 font-semibold text-indigo-700">
                          {adjPlan.days > 1
                            ? tr('{a} hari ({b} – {c}) · ±{d}/hari', {
                                a: adjPlan.days,
                                b: fmtDate(adjPlan.from),
                                c: fmtDate(adjPlan.to),
                                d: formatMoney(adjPlan.perDay, cur),
                              })
                            : tr(
                                adjPlan.last
                                  ? '1 catatan hari ini (transaksi terakhir juga hari ini)'
                                  : '1 catatan hari ini',
                              )}
                          {adjPlan.days === ADJ_MAX_DAYS ? ` ${tr('· maks 60 hari terakhir')}` : ''}
                        </span>
                      )}
                    </span>
                  </label>
                  <label className="block">
                    <span className="fs-12 font-semibold text-slate-500">{tr('Catatan (opsional)')}</span>
                    <input
                      value={adj.note}
                      maxLength={120}
                      onChange={(e) => setAdj({ ...adj, note: e.target.value })}
                      placeholder={tr('mis. biaya admin bank, lupa catat')}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 fs-14 text-slate-900 outline-none focus:border-slate-400"
                    />
                  </label>
                  {adj.error && <p className="fs-12 font-semibold text-rose-600">{trBebas(adj.error)}</p>}
                  <div className="flex gap-2">
                    <button type="button" onClick={() => setAdj(null)} className="flex-1 rounded-full bg-slate-100 py-2.5 fs-13 font-bold text-slate-600">
                      {tr('Batal')}
                    </button>
                    <button
                      type="button"
                      onClick={simpanAdj}
                      disabled={adj.saving || adjDelta === null || adjDelta === 0}
                      className="flex-1 rounded-full bg-slate-900 py-2.5 fs-13 font-bold text-white disabled:opacity-40"
                    >
                      {adj.saving ? tr('Menyimpan…') : tr('Simpan')}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {credit &&
            (cycle ? (
              <div
                className={cn(
                  'rounded-[20px] p-4 ring-1',
                  cycle.overdue ? 'bg-rose-50 ring-rose-100' : 'bg-white ring-slate-200',
                )}
              >
                <p className="flex items-center gap-2 fs-13 font-bold text-slate-700">
                  <CalendarClock size={15} /> {tr('Tagihan')}
                </p>
                <div className="mt-2 grid grid-cols-2 gap-3 fs-13">
                  <div>
                    <p className="text-slate-500">{tr('Tagihan tercetak')}</p>
                    <p className="font-bold text-slate-900 tabular-nums">
                      {cycle.amountDue > 0 ? money(cycle.amountDue) : tr('Lunas')}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">{tr('Minimum bayar')}</p>
                    <p className="font-bold text-slate-900 tabular-nums">
                      {cycle.amountDue > 0 ? money(cycle.minPayment) : '—'}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">{tr('Jatuh tempo')}</p>
                    <p className={cn('font-bold', cycle.overdue ? 'text-rose-600' : 'text-slate-900')}>
                      {fmtDate(cycle.dueDate)}
                      {cycle.amountDue > 0 && (
                        <span className="font-medium">
                          {' '}
                          ·{' '}
                          {cycle.overdue
                            ? tr('lewat {n} hari', { n: Math.abs(cycle.daysUntilDue) })
                            : cycle.daysUntilDue === 0
                              ? tr('hari ini')
                              : b === 'id'
                                ? `${cycle.daysUntilDue} hari lagi`
                                : tr('sisa {n} hari', { n: cycle.daysUntilDue })}
                        </span>
                      )}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">{tr('Cetak berikutnya')}</p>
                    <p className="font-bold text-slate-900">{fmtDate(cycle.nextStatementDate)}</p>
                  </div>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => onEdit(acc)}
                className="w-full rounded-[20px] bg-amber-50 p-4 text-left fs-13 text-amber-900 ring-1 ring-amber-100"
              >
                {tr('Atur tanggal cetak & jatuh tempo kartu ini supaya Leosiqra bisa menghitung tagihan dan mengingatkanmu.')}{' '}
                <span className="font-bold">{tr('Atur sekarang →')}</span>
              </button>
            ))}

          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-[18px] bg-emerald-50/70 p-3.5">
              <p className="flex items-center gap-1.5 fs-12 font-semibold text-emerald-700">
                <ArrowDownLeft size={14} /> {tr('Masuk')} {monthName}
              </p>
              <p className="mt-0.5 truncate fs-16 font-extrabold text-emerald-700 tabular-nums">{money(monthIn)}</p>
            </div>
            <div className="rounded-[18px] bg-rose-50/70 p-3.5">
              <p className="flex items-center gap-1.5 fs-12 font-semibold text-rose-700">
                <ArrowUpRight size={14} /> {tr('Keluar')} {monthName}
              </p>
              <p className="mt-0.5 truncate fs-16 font-extrabold text-rose-700 tabular-nums">{money(monthOut)}</p>
            </div>
          </div>

          <div>
            <p className="mb-1 fs-13 font-bold uppercase tracking-[0.1em] text-slate-400">{tr('Transaksi terakhir')}</p>
            {recent.length === 0 ? (
              <p className="rounded-[18px] bg-slate-50 py-6 text-center fs-14 text-slate-500">
                {tr('Belum ada transaksi di rekening ini.')}
              </p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {recent.map((t) => {
                  const v = categoryVisual(t.category, t.type);
                  const incoming = isIn(t);
                  return (
                    <li key={t.id} className="flex items-center gap-3 py-2.5">
                      <span
                        className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-full fs-17', v.tile)}
                        aria-hidden
                      >
                        {v.emoji}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate fs-14 font-semibold text-slate-900">
                          {t.note || kat(t.subCategory || t.category)}
                        </span>
                        <span className="block truncate fs-12 text-slate-500">
                          {tgl(new Date(t.date), { day: 'numeric', month: 'short' })}{' '}
                          · {kat(t.category)}
                        </span>
                      </span>
                      <span
                        className={cn(
                          'shrink-0 fs-14 font-bold tabular-nums',
                          incoming ? 'text-emerald-600' : 'text-slate-900',
                        )}
                      >
                        {incoming ? '+' : '−'}
                        {money(Number(t.amount) || 0)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
            <Link
              href={`/transactions/daily?rekening=${encodeURIComponent(acc.id ?? '')}&periode=semua`}
              className="mt-2 flex items-center justify-center gap-1 rounded-full bg-slate-100 py-2.5 fs-14 font-bold text-slate-700 hover:bg-slate-200"
            >
              {tr('Semua transaksi {a}', { a: acc.name })} <ChevronRight size={16} />
            </Link>
          </div>

          <div className="flex gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => onEdit(acc)}
              className="flex flex-1 items-center justify-center gap-2 rounded-full bg-white py-2.5 fs-14 font-bold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50"
            >
              <Edit2 size={15} /> {tr('Ubah')}
            </button>
            <button
              type="button"
              onClick={() => onDelete(acc)}
              disabled={deleting}
              className="flex flex-1 items-center justify-center gap-2 rounded-full bg-rose-50 py-2.5 fs-14 font-bold text-rose-600 hover:bg-rose-100 disabled:opacity-50"
            >
              <Trash2 size={15} /> {tr('Hapus')}
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
