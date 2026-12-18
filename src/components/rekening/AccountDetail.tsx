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
import { cn, formatMoney, isIncomingTransaction } from '@/lib/utils';

// Detail satu rekening (pindahan dari halaman Kartu Saya yang dihapus):
// saldo atau limit kartu, siklus tagihan kartu kredit, arus masuk/keluar bulan
// ini, dan transaksi terakhir. Nominal dalam mata uang rekening itu sendiri.
// Catatan Hutang/Piutang (type "debt") bukan arus kas, jadi tidak ikut.

const isIn = (t: Transaction) =>
  isIncomingTransaction(t) || (t.type === 'topup' && Boolean(t.subCategory?.includes('Masuk')));
// Tanggal transaksi dalam WIB (sama dengan cara server mencari "transaksi terakhir").
const wibDay = (d: Date) => new Date(d.getTime() + 7 * 3600e3).toISOString().slice(0, 10);
const ADJ_MAX_DAYS = 60;
const fmtDate = (ymd: string) => {
  const [y, m, d] = ymd.slice(0, 10).split('-').map(Number);
  return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long' }).format(new Date(y, m - 1, d));
};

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
  const acc = account;
  const cur = acc?.currency || 'IDR';
  const { toast } = useFeedback();
  // Form "Sesuaikan saldo": isi saldo sebenarnya (cek m-banking/dompet), selisihnya dicatat.
  const [adjRaw, setAdj] = useState<{ accId: string; actual: string; note: string; rid: string; saving: boolean; error: string; daily: boolean } | null>(null);
  const adj = adjRaw && adjRaw.accId === acc?.id ? adjRaw : null; // form tidak terbawa ke rekening lain
  const bukaAdj = () =>
    setAdj({ accId: acc?.id ?? '', actual: '', note: '', rid: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`, saving: false, error: '', daily: false });
  const adjActual = adj && adj.actual !== '' ? Number(adj.actual) : null;
  const adjDelta = acc && adjActual !== null && Number.isFinite(adjActual) ? Math.round((adjActual - (acc.balance || 0)) * 100) / 100 : null;
  const simpanAdj = async () => {
    if (!acc?.id || !adj || adjActual === null || adjDelta === null || adjDelta === 0 || adj.saving) return;
    setAdj({ ...adj, saving: true, error: '' });
    try {
      const r = await accountService.adjustToActual(acc.id, { actual: adjActual, expected: acc.balance || 0, note: adj.note.trim(), requestId: adj.rid, daily: adj.daily });
      const tanda = `${adjDelta > 0 ? '+' : '−'}${formatMoney(Math.abs(adjDelta), cur)}`;
      toast.success(
        adj.daily
          ? `${adjDelta > 0 ? 'Pemasukan' : 'Pengeluaran'} ${tanda} dicatat${r.days && r.days > 1 ? ` dalam ${r.days} hari` : ''} — saldo ${acc.name} sudah pas`
          : `Saldo ${acc.name} disesuaikan ${tanda}`,
      );
      setAdj(null);
    } catch (e) {
      setAdj((p) => (p ? { ...p, saving: false, error: e instanceof Error ? e.message : 'Gagal menyimpan. Coba lagi.' } : p));
    }
  };
  const money = (n: number) => (hidden ? '••••••' : formatMoney(n, cur));
  // Pratinjau "catat harian": sehari setelah transaksi terakhir rekening ini s.d. hari ini (maks 60 hari).
  const adjPlan = (() => {
    if (!acc || !adj?.daily || adjDelta === null || adjDelta === 0) return null;
    const today = wibDay(new Date());
    const last = transactions
      .filter((t) => t.accountId === acc.id || t.targetAccountId === acc.id)
      .map((t) => wibDay(t.date))
      .filter((d) => d <= today)
      .sort()
      .pop();
    const DAY = 86400e3;
    const endMs = Date.parse(`${today}T00:00:00Z`);
    let startMs = last && last < today ? Date.parse(`${last}T00:00:00Z`) + DAY : endMs;
    startMs = Math.max(startMs, endMs - (ADJ_MAX_DAYS - 1) * DAY);
    const units = Math.round(Math.abs(adjDelta) / (cur === 'IDR' || cur === 'JPY' ? 1 : 0.01));
    const days = Math.max(1, Math.min(Math.round((endMs - startMs) / DAY) + 1, units));
    const from = new Date(endMs - (days - 1) * DAY).toISOString().slice(0, 10);
    return { days, from, to: today, last, perDay: Math.abs(adjDelta) / days };
  })();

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
  const monthName = new Intl.DateTimeFormat('id-ID', { month: 'long' }).format(now);

  return (
    <Modal isOpen={Boolean(acc)} onClose={onClose} title={acc?.name ?? 'Rekening'} maxWidth="max-w-lg">
      {acc && (
        <div className="space-y-5">
          {usage ? (
            <div className="grid grid-cols-3 gap-2 rounded-[20px] bg-slate-50 p-4 text-center">
              <div>
                <p className="fs-12 font-semibold text-slate-500">Terpakai</p>
                <p className="mt-0.5 truncate fs-15 font-extrabold text-rose-600 tabular-nums">{money(usage.used)}</p>
              </div>
              <div>
                <p className="fs-12 font-semibold text-slate-500">Sisa limit</p>
                <p className="mt-0.5 truncate fs-15 font-extrabold text-emerald-600 tabular-nums">
                  {usage.limit > 0 ? money(usage.remaining) : '—'}
                </p>
              </div>
              <div>
                <p className="fs-12 font-semibold text-slate-500">Limit</p>
                <p className="mt-0.5 truncate fs-15 font-extrabold text-slate-900 tabular-nums">
                  {usage.limit > 0 ? money(usage.limit) : '—'}
                </p>
              </div>
            </div>
          ) : (
            <div className="rounded-[20px] bg-slate-50 p-4">
              <p className="fs-13 font-semibold text-slate-500">Saldo saat ini</p>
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
                  <Scale size={15} /> Sesuaikan saldo
                </button>
              ) : (
                <div className="mt-3 space-y-3 rounded-2xl bg-white p-3.5 ring-1 ring-slate-200">
                  <div>
                    <p className="fs-14 font-extrabold text-slate-900">Sesuaikan saldo</p>
                    <p className="fs-12 text-slate-500">
                      Isi saldo yang benar sesuai m-banking atau dompet.{' '}
                      {adj.daily
                        ? 'Selisihnya dicatat sebagai pemasukan/pengeluaran harian.'
                        : 'Selisihnya dicatat sebagai penyesuaian — tidak dihitung pemasukan atau pengeluaran.'}
                    </p>
                  </div>
                  <label className="block">
                    <span className="fs-12 font-semibold text-slate-500">Saldo sebenarnya ({cur})</span>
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
                      <span>{adjDelta === 0 ? 'Sudah sama, tidak ada selisih' : adjDelta > 0 ? 'Saldo naik' : 'Saldo turun'}</span>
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
                      <span className="block fs-13 font-bold text-slate-900">Catat sebagai transaksi harian</span>
                      <span className="block fs-12 text-slate-500">
                        Lama tidak mencatat? Selisihnya dibagi rata per hari sejak transaksi terakhir rekening ini, masuk ke
                        Laporan sebagai {adjDelta !== null && adjDelta > 0 ? 'pemasukan' : 'pengeluaran'} tak tercatat.
                      </span>
                      {adjPlan && (
                        <span className="mt-1.5 block fs-12 font-semibold text-indigo-700">
                          {adjPlan.days > 1
                            ? `${adjPlan.days} hari (${fmtDate(adjPlan.from)} – ${fmtDate(adjPlan.to)}) · ±${formatMoney(adjPlan.perDay, cur)}/hari`
                            : `1 catatan hari ini${adjPlan.last ? ' (transaksi terakhir juga hari ini)' : ''}`}
                          {adjPlan.days === ADJ_MAX_DAYS ? ' · maks 60 hari terakhir' : ''}
                        </span>
                      )}
                    </span>
                  </label>
                  <label className="block">
                    <span className="fs-12 font-semibold text-slate-500">Catatan (opsional)</span>
                    <input
                      value={adj.note}
                      maxLength={120}
                      onChange={(e) => setAdj({ ...adj, note: e.target.value })}
                      placeholder="mis. biaya admin bank, lupa catat"
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 fs-14 text-slate-900 outline-none focus:border-slate-400"
                    />
                  </label>
                  {adj.error && <p className="fs-12 font-semibold text-rose-600">{adj.error}</p>}
                  <div className="flex gap-2">
                    <button type="button" onClick={() => setAdj(null)} className="flex-1 rounded-full bg-slate-100 py-2.5 fs-13 font-bold text-slate-600">
                      Batal
                    </button>
                    <button
                      type="button"
                      onClick={simpanAdj}
                      disabled={adj.saving || adjDelta === null || adjDelta === 0}
                      className="flex-1 rounded-full bg-slate-900 py-2.5 fs-13 font-bold text-white disabled:opacity-40"
                    >
                      {adj.saving ? 'Menyimpan…' : 'Simpan'}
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
                  <CalendarClock size={15} /> Tagihan
                </p>
                <div className="mt-2 grid grid-cols-2 gap-3 fs-13">
                  <div>
                    <p className="text-slate-500">Tagihan tercetak</p>
                    <p className="font-bold text-slate-900 tabular-nums">
                      {cycle.amountDue > 0 ? money(cycle.amountDue) : 'Lunas'}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Minimum bayar</p>
                    <p className="font-bold text-slate-900 tabular-nums">
                      {cycle.amountDue > 0 ? money(cycle.minPayment) : '—'}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Jatuh tempo</p>
                    <p className={cn('font-bold', cycle.overdue ? 'text-rose-600' : 'text-slate-900')}>
                      {fmtDate(cycle.dueDate)}
                      {cycle.amountDue > 0 && (
                        <span className="font-medium">
                          {' '}
                          ·{' '}
                          {cycle.overdue
                            ? `lewat ${Math.abs(cycle.daysUntilDue)} hari`
                            : cycle.daysUntilDue === 0
                              ? 'hari ini'
                              : `${cycle.daysUntilDue} hari lagi`}
                        </span>
                      )}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Cetak berikutnya</p>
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
                Atur tanggal cetak & jatuh tempo kartu ini supaya Leosiqra bisa menghitung tagihan dan mengingatkanmu.{' '}
                <span className="font-bold">Atur sekarang →</span>
              </button>
            ))}

          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-[18px] bg-emerald-50/70 p-3.5">
              <p className="flex items-center gap-1.5 fs-12 font-semibold text-emerald-700">
                <ArrowDownLeft size={14} /> Masuk {monthName}
              </p>
              <p className="mt-0.5 truncate fs-16 font-extrabold text-emerald-700 tabular-nums">{money(monthIn)}</p>
            </div>
            <div className="rounded-[18px] bg-rose-50/70 p-3.5">
              <p className="flex items-center gap-1.5 fs-12 font-semibold text-rose-700">
                <ArrowUpRight size={14} /> Keluar {monthName}
              </p>
              <p className="mt-0.5 truncate fs-16 font-extrabold text-rose-700 tabular-nums">{money(monthOut)}</p>
            </div>
          </div>

          <div>
            <p className="mb-1 fs-13 font-bold uppercase tracking-[0.1em] text-slate-400">Transaksi terakhir</p>
            {recent.length === 0 ? (
              <p className="rounded-[18px] bg-slate-50 py-6 text-center fs-14 text-slate-500">
                Belum ada transaksi di rekening ini.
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
                          {t.note || t.subCategory || t.category}
                        </span>
                        <span className="block truncate fs-12 text-slate-500">
                          {new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short' }).format(
                            new Date(t.date),
                          )}{' '}
                          · {t.category}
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
              href={`/membership/transactions/daily?rekening=${encodeURIComponent(acc.id ?? '')}&periode=semua`}
              className="mt-2 flex items-center justify-center gap-1 rounded-full bg-slate-100 py-2.5 fs-14 font-bold text-slate-700 hover:bg-slate-200"
            >
              Semua transaksi {acc.name} <ChevronRight size={16} />
            </Link>
          </div>

          <div className="flex gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => onEdit(acc)}
              className="flex flex-1 items-center justify-center gap-2 rounded-full bg-white py-2.5 fs-14 font-bold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50"
            >
              <Edit2 size={15} /> Ubah
            </button>
            <button
              type="button"
              onClick={() => onDelete(acc)}
              disabled={deleting}
              className="flex flex-1 items-center justify-center gap-2 rounded-full bg-rose-50 py-2.5 fs-14 font-bold text-rose-600 hover:bg-rose-100 disabled:opacity-50"
            >
              <Trash2 size={15} /> Hapus
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
