'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, LayoutGroup, motion } from 'framer-motion';
import { ArrowLeft, Check, ChevronRight, Loader2, Pencil, Plus, Sparkles } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { CardFace } from '@/components/rekening/CardFace';
import { useFeedback } from '@/components/ui/Feedback';
import { accountService, type Account } from '@/lib/services/accountService';
import type { Transaction } from '@/lib/services/transactionService';
import { cardFlowsFromTransactions, computeCreditUsage, getCardCycle, isCreditAccountType } from '@/lib/creditCard';
import { clampCycleDay, daysBetween, dueDateFor, lastStatementDate } from '@/lib/creditCycle';
import { categoryVisual } from '@/lib/categoryEmoji';
import { getCardGradientClass } from '@/lib/cardColors';
import { cn, formatMoney, toLocalDateString } from '@/lib/utils';
import { useTeks } from '@/lib/bahasa/teks';

// Pusat kartu kredit (dibuka dari Rekening). Tampilan utama: tumpukan kartu +
// tagihan 30 hari ke depan; ketuk kartu/tagihan → kartu terbuka (animasi
// layoutId) dengan tagihan tercetak + jatuh tempo, catat "Sudah bayar" (transfer atomik dari
// rekening kas lewat accountService.payCreditCard), belanja siklus berjalan,
// jadwal cetak/jatuh tempo 30 hari ke depan, dan kartu paling longgar dipakai
// hari ini. Semua angka siklus dari lib/creditCard.ts + lib/creditCycle.ts
// (sumber yang sama dengan Ringkasan & cron pengingat).

const pad = (n: number) => String(n).padStart(2, '0');
const ymdAdd = (ymd: string, months: number, day?: number) => {
  const [y, m, d] = ymd.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1 + months, day ?? d));
  return `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}-${pad(dt.getUTCDate())}`;
};
const toDate = (ymd: string) => {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(y, m - 1, d);
};
const shortId = (n: number) =>
  Math.abs(n) >= 1e6
    ? `Rp${(n / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 2 })} jt`
    : Math.abs(n) >= 1e3
      ? `Rp${Math.round(n / 1e3)} rb`
      : formatMoney(n, 'IDR');
const localYmd = (d: Date | string) => (d instanceof Date ? toLocalDateString(d) : toLocalDateString(new Date(d)));
const newRef = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

// Tinggi bagian kartu yang menyembul di tumpukan (cukup untuk logo + nama + chip).
const STRIP = 58;

type Info = { acc: Account; usage: ReturnType<typeof computeCreditUsage>; cycle: ReturnType<typeof getCardCycle> };

export function CreditCardHub({
  open,
  accounts,
  transactions,
  hidden,
  totalIdr,
  initialId,
  onClose,
  onEdit,
  onAdd,
}: {
  open: boolean;
  accounts: Account[];
  transactions: Transaction[];
  hidden: boolean;
  /** Total terpakai semua kartu dalam IDR (sudah dikonversi kurs oleh halaman). */
  totalIdr: number;
  initialId: string | null;
  onClose: () => void;
  onEdit: (a: Account) => void;
  onAdd: () => void;
}) {
  const { b, tr, kat, tgl, ringkas } = useTeks();
  const short = (n: number) => (b === 'id' ? shortId(n) : ringkas(n));
  const fmt = (ymd: string, opt: Intl.DateTimeFormatOptions) => tgl(toDate(ymd), opt);
  // Di tengah kalimat: "in 5 days" (kunci '{n} hari lagi' memakai huruf besar untuk label).
  const lagi = (n: number) => (b === 'id' ? `${n} hari lagi` : tr('sisa {n} hari', { n }));
  const { toast } = useFeedback();
  const [today, setToday] = useState<string | null>(null);
  useEffect(() => setToday(toLocalDateString()), [open]);
  const [selectedId, setSelectedId] = useState<string | null>(initialId);
  const [paying, setPaying] = useState<{ ref: string } | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payFrom, setPayFrom] = useState('');
  const [payDate, setPayDate] = useState('');
  const [saving, setSaving] = useState(false);
  const [paidPop, setPaidPop] = useState(false);

  const day = today ?? '2000-01-01';
  const money = (n: number, cur?: string) => (hidden ? '••••••' : formatMoney(n, cur || 'IDR'));
  const cards: Info[] = useMemo(
    () =>
      accounts
        .filter((a) => isCreditAccountType(a.type))
        .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
        .map((acc) => ({ acc, usage: computeCreditUsage(acc), cycle: getCardCycle(acc, transactions, day) })),
    [accounts, transactions, day],
  );
  const cash = accounts.filter((a) => !isCreditAccountType(a.type));
  // null = tampilan utama (tumpukan kartu); id = detail kartu itu.
  const sel = cards.find((c) => c.acc.id === selectedId);
  const nearest = [...cards]
    .filter((c) => c.cycle && c.cycle.amountDue > 0)
    .sort((a, b) => a.cycle!.daysUntilDue - b.cycle!.daysUntilDue)[0];

  // Kartu paling longgar: belanja hari ini masuk tagihan yang dicetak
  // berikutnya (atau hari ini kalau hari ini tanggal cetak), lalu dibayar di
  // jatuh tempo tagihan itu — makin jauh, makin longgar.
  const roomiest = useMemo(() => {
    if (!today) return null;
    let best: { acc: Account; due: string; days: number } | null = null;
    for (const { acc } of cards) {
      const sd = clampCycleDay(acc.statementDay);
      const dd = clampCycleDay(acc.dueDay);
      if (!sd || !dd) continue;
      const last = lastStatementDate(today, sd);
      const bill = last === today ? today : ymdAdd(last, 1, sd);
      const due = dueDateFor(bill, dd);
      const days = daysBetween(today, due);
      if (!best || days > best.days) best = { acc, due, days };
    }
    return best;
  }, [cards, today]);

  // Jadwal 30 hari ke depan: tanggal cetak & jatuh tempo semua kartu.
  const upcoming = useMemo(() => {
    if (!today) return [];
    const end = ymdAdd(today, 0, Number(today.slice(8)) + 30);
    const list: { date: string; kind: 'cetak' | 'tempo' | 'lewat'; info: Info; amount?: number }[] = [];
    for (const info of cards) {
      const { acc, cycle } = info;
      const sd = clampCycleDay(acc.statementDay);
      const dd = clampCycleDay(acc.dueDay);
      if (!sd || !dd) continue;
      if (cycle?.overdue) list.push({ date: cycle.dueDate, kind: 'lewat', info, amount: cycle.amountDue });
      for (let k = -1; k <= 2; k++) {
        const stmt = ymdAdd(today, k, sd);
        if (stmt >= today && stmt <= end) list.push({ date: stmt, kind: 'cetak', info });
        const due = dueDateFor(stmt, dd);
        if (due >= today && due <= end) {
          const isCurrent = cycle && due === cycle.dueDate;
          list.push({ date: due, kind: 'tempo', info, amount: isCurrent ? cycle.amountDue : undefined });
        }
      }
    }
    return list.sort((a, b) => a.date.localeCompare(b.date) || (a.kind === 'tempo' ? -1 : 1));
  }, [cards, today]);

  const cycleSpend = useMemo(() => {
    if (!sel?.acc.id || !today) return [];
    const from = sel.cycle?.statementDate ?? ymdAdd(today, 0, Number(today.slice(8)) - 30);
    return transactions
      .filter((t) => t.accountId === sel.acc.id && t.type === 'pengeluaran' && localYmd(t.date) > from)
      .sort(
        (a, b) =>
          new Date(b.date).getTime() - new Date(a.date).getTime() ||
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      );
  }, [sel, transactions, today]);
  const unbilled = useMemo(() => {
    if (!sel?.acc.id || !sel.cycle) return null;
    const stmt = sel.cycle.statementDate;
    return cardFlowsFromTransactions(sel.acc.id, transactions)
      .filter((f) => f.date > stmt && f.delta > 0)
      .reduce((s, f) => s + f.delta, 0);
  }, [sel, transactions]);

  const startPay = () => {
    if (!sel) return;
    const suggested = sel.cycle && sel.cycle.amountDue > 0 ? sel.cycle.amountDue : sel.usage.used;
    const sameCur = cash.filter((a) => (a.currency || 'IDR') === (sel.acc.currency || 'IDR'));
    setPayAmount(suggested > 0 ? String(Math.round(suggested)) : '');
    setPayFrom(sameCur[0]?.id ?? '');
    setPayDate(toLocalDateString());
    setPaying({ ref: newRef() });
  };
  const submitPay = async () => {
    if (!sel?.acc.id || !paying) return;
    const amount = Number(payAmount.replace(/[^\d]/g, ''));
    if (!amount || !payFrom || !payDate) return;
    setSaving(true);
    try {
      await accountService.payCreditCard(sel.acc.id, {
        fromAccountId: payFrom,
        amount,
        date: payDate,
        ref: paying.ref,
      });
      setPaying(null);
      setPaidPop(true);
      setTimeout(() => setPaidPop(false), 1600);
      toast.success(
        tr('Pembayaran {a} {b} dicatat.', { a: sel.acc.name, b: formatMoney(amount, sel.acc.currency || 'IDR') }),
      );
    } catch (e) {
      console.error(e);
      // ref tetap sama → coba lagi tidak membayar dua kali.
      toast.error(e instanceof Error && e.message ? e.message : tr('Gagal mencatat pembayaran. Coba lagi.'));
    } finally {
      setSaving(false);
    }
  };
  const rootRef = useRef<HTMLDivElement>(null);
  const toTop = () =>
    requestAnimationFrame(() => rootRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' }));
  const openCard = (id: string | undefined) => {
    if (!id || saving) return;
    setSelectedId(id);
    setPaying(null);
    toTop();
  };
  const closeCard = () => {
    if (saving) return;
    setSelectedId(null);
    setPaying(null);
    toTop();
  };

  const faceProps = (info: Info) => {
    const { acc, usage, cycle } = info;
    const chip =
      cycle && cycle.amountDue > 0
        ? cycle.overdue
          ? tr('Lewat {n} hari', { n: Math.abs(cycle.daysUntilDue) })
          : `${fmt(cycle.dueDate, { day: 'numeric', month: 'short' })} · ${cycle.daysUntilDue === 0 ? tr('hari ini') : tr('{n} hr lagi', { n: cycle.daysUntilDue })}`
        : usage.used > 0
          ? tr('Belum ditagih')
          : tr('Lunas');
    return {
      name: acc.name,
      logoUrl: acc.logoUrl,
      last4: acc.cardLast4,
      network: acc.cardNetwork,
      color: acc.cardColor,
      chip,
      urgent: Boolean(cycle && cycle.amountDue > 0 && (cycle.overdue || cycle.daysUntilDue <= 5)),
      amountLabel:
        cycle && cycle.amountDue > 0
          ? tr('Tagihan {a}', { a: fmt(cycle.statementDate, { month: 'short' }) })
          : tr('Total terpakai'),
      amount: money(cycle && cycle.amountDue > 0 ? cycle.amountDue : usage.used, acc.currency),
    };
  };
  const spring = { type: 'spring' as const, stiffness: 320, damping: 32 };

  return (
    <Modal isOpen={open} onClose={onClose} title={tr('Kartu kredit')} maxWidth="max-w-2xl">
      <div ref={rootRef} className="scroll-mt-24">
        {cards.length === 0 ? (
          <div className="py-8 text-center">
            <p className="fs-15 font-semibold text-slate-900">{tr('Belum ada kartu kredit')}</p>
            <p className="mt-1 fs-13 text-slate-500">
              {tr('Tambahkan kartu supaya tagihan & jatuh temponya terpantau.')}
            </p>
            <button
              type="button"
              onClick={onAdd}
              className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-4 py-2 fs-13 font-bold text-white"
            >
              <Plus size={15} /> {tr('Tambah kartu')}
            </button>
          </div>
        ) : (
          <LayoutGroup>
            {!sel ? (
              <div className="space-y-5">
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex items-end justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="fs-12 font-semibold uppercase tracking-wide text-slate-500">
                      {tr('Total tagihan kartu')}
                    </p>
                    <p className="fsh-26 font-extrabold leading-tight tracking-tight text-slate-900 tabular-nums">
                      {hidden ? 'Rp ••••••' : formatMoney(totalIdr, 'IDR')}
                    </p>
                    {nearest && (
                      <p className="truncate fs-13 text-slate-500">
                        {tr('Terdekat:')} <span className="font-semibold text-slate-700">{nearest.acc.name}</span> ·{' '}
                        {fmt(nearest.cycle!.dueDate, { day: 'numeric', month: 'short' })}
                        {nearest.cycle!.overdue
                          ? ` (${tr('lewat')})`
                          : ` (${nearest.cycle!.daysUntilDue === 0 ? tr('hari ini') : lagi(nearest.cycle!.daysUntilDue)})`}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={onAdd}
                    aria-label={tr('Tambah kartu')}
                    className="flex shrink-0 items-center gap-1.5 rounded-full bg-slate-100 px-3 py-2 fs-13 font-bold text-slate-700 hover:bg-slate-200"
                  >
                    <Plus size={15} /> <span className="hidden sm:inline">{tr('Tambah kartu')}</span>
                  </button>
                </motion.div>

                <div className="mx-auto w-full max-w-[360px]">
                  {/* Tiap kartu ditarik ke atas sampai hanya STRIP px kartu sebelumnya
                    yang terlihat; tinggi kartu = lebar wadah / 1.586 (cqw). */}
                  <div className="@container">
                    {cards.map((info, i) => {
                      const last = i === cards.length - 1;
                      return (
                        <motion.button
                          key={info.acc.id}
                          layoutId={`cc-${info.acc.id}`}
                          type="button"
                          onClick={() => openCard(info.acc.id)}
                          aria-label={tr('Buka kartu {a}', { a: info.acc.name })}
                          transition={spring}
                          whileHover={last ? { y: -3 } : { y: -10 }}
                          whileTap={{ scale: 0.98 }}
                          className="relative block w-full rounded-[20px] text-left shadow-[0_-10px_24px_-14px_rgba(15,23,42,0.55)]"
                          style={i === 0 ? undefined : { marginTop: `calc(${STRIP}px - 100cqw / 1.586)` }}
                        >
                          <CardFace {...faceProps(info)} />
                        </motion.button>
                      );
                    })}
                  </div>
                  <p className="mt-2 text-center fs-12 text-slate-400">{tr('Ketuk kartu untuk membukanya')}</p>
                </div>

                {roomiest && roomiest.days > 0 && (
                  <div className="flex items-start gap-3 rounded-[20px] bg-gradient-to-br from-indigo-50 to-violet-50 p-3.5 ring-1 ring-indigo-100">
                    <span
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white fs-18"
                      aria-hidden
                    >
                      🦁
                    </span>
                    <div className="min-w-0">
                      <p className="flex items-center gap-1 fs-13 font-bold text-indigo-900">
                        <Sparkles size={13} /> {tr('Paling longgar dipakai hari ini')}
                      </p>
                      <p className="fs-13 text-slate-700">
                        {tr('Belanja pakai {a} hari ini, bayarnya {b} — {c}.', {
                          a: roomiest.acc.name,
                          b: fmt(roomiest.due, { day: 'numeric', month: 'short' }),
                          c: lagi(roomiest.days),
                        })}
                      </p>
                      <p className="fs-11 text-slate-500">{tr('Kalau tagihan sebelumnya dibayar penuh.')}</p>
                    </div>
                  </div>
                )}

                {upcoming.length > 0 && (
                  <section>
                    <h3 className="mb-2 fs-15 font-bold text-slate-900">{tr('30 hari ke depan')}</h3>
                    <ul className="overflow-hidden rounded-[20px] bg-slate-50 ring-1 ring-slate-100">
                      {upcoming.map((e, i) => (
                        <motion.li
                          key={`${e.info.acc.id}-${e.kind}-${e.date}-${i}`}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: 0.1 + i * 0.05 }}
                          className="border-b border-slate-100 last:border-b-0"
                        >
                          <button
                            type="button"
                            onClick={() => openCard(e.info.acc.id)}
                            className="group flex w-full items-center gap-3 px-3 py-2.5 text-left hover:bg-white"
                          >
                            <span
                              className={cn(
                                'flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-2xl bg-white ring-1',
                                e.kind === 'lewat' ? 'ring-rose-200' : 'ring-slate-200',
                              )}
                            >
                              <span
                                className={cn(
                                  'fs-15 font-extrabold leading-none',
                                  e.kind === 'lewat' ? 'text-rose-600' : 'text-slate-900',
                                )}
                              >
                                {Number(e.date.slice(8))}
                              </span>
                              <span className="fs-10 font-semibold text-slate-400">
                                {fmt(e.date, { month: 'short' })}
                              </span>
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate fs-14 font-semibold text-slate-900">
                                {e.kind === 'cetak'
                                  ? tr('Tagihan {a} dicetak', { a: e.info.acc.name })
                                  : e.kind === 'lewat'
                                    ? tr('{a} lewat jatuh tempo', { a: e.info.acc.name })
                                    : tr('{a} jatuh tempo', { a: e.info.acc.name })}
                              </span>
                              <span className="block fs-12 text-slate-500">
                                {fmt(e.date, { weekday: 'long' })}
                                {e.kind === 'tempo' && e.date === today ? ` · ${tr('hari ini')}` : ''}
                              </span>
                            </span>
                            {e.amount !== undefined && e.amount > 0 && (
                              <span
                                className={cn(
                                  'shrink-0 fs-14 font-bold tabular-nums',
                                  e.kind === 'lewat' ? 'text-rose-600' : 'text-slate-900',
                                )}
                              >
                                {hidden ? '••••' : short(e.amount)}
                              </span>
                            )}
                            <span
                              aria-hidden
                              className={cn(
                                'h-8 w-1.5 shrink-0 rounded-full',
                                getCardGradientClass(e.info.acc.cardColor, 'Credit Card'),
                              )}
                            />
                            <ChevronRight
                              size={16}
                              className="shrink-0 text-slate-300 transition-transform group-hover:translate-x-0.5"
                            />
                          </button>
                        </motion.li>
                      ))}
                    </ul>
                  </section>
                )}

                <button
                  type="button"
                  onClick={onAdd}
                  className="flex w-full items-center justify-center gap-1.5 rounded-full bg-slate-900 py-3 fs-14 font-bold text-white"
                >
                  <Plus size={16} /> {tr('Tambah kartu')}
                </button>
              </div>
            ) : (
              <div className="space-y-5">
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex items-center justify-between gap-2"
                >
                  <button
                    type="button"
                    onClick={closeCard}
                    disabled={saving}
                    className="flex items-center gap-1.5 rounded-full bg-slate-100 py-1.5 pl-2 pr-3 fs-13 font-bold text-slate-700 hover:bg-slate-200"
                  >
                    <ArrowLeft size={16} /> {tr('Semua kartu')}
                  </button>
                  {cards.length > 1 && (
                    <div className="flex gap-1.5">
                      {cards.map((c) => (
                        <button
                          key={c.acc.id}
                          type="button"
                          onClick={() => openCard(c.acc.id)}
                          aria-label={tr('Pilih {a}', { a: c.acc.name })}
                          className={cn(
                            'h-2 rounded-full transition-all',
                            c === sel ? 'w-6 bg-slate-900' : 'w-2 bg-slate-300 hover:bg-slate-400',
                          )}
                        />
                      ))}
                    </div>
                  )}
                </motion.div>

                <div className="mx-auto w-full max-w-[360px]">
                  <motion.div
                    layoutId={`cc-${sel.acc.id}`}
                    transition={spring}
                    className="relative z-10 rounded-[20px] shadow-[0_24px_44px_-20px_rgba(15,23,42,0.7)]"
                  >
                    <CardFace {...faceProps(sel)} />
                  </motion.div>
                  {cards
                    .filter((c) => c !== sel)
                    .slice(0, 2)
                    .map((c, i) => (
                      <motion.button
                        key={c.acc.id}
                        type="button"
                        onClick={() => openCard(c.acc.id)}
                        aria-label={tr('Pilih {a}', { a: c.acc.name })}
                        initial={{ opacity: 0, y: -14 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.15 + i * 0.06 }}
                        className={cn(
                          'relative mx-auto -mt-3 block h-6 rounded-b-[18px] opacity-90',
                          i === 0 ? 'w-[92%]' : 'w-[84%]',
                          getCardGradientClass(c.acc.cardColor, 'Credit Card'),
                        )}
                        style={{ zIndex: 5 - i }}
                      />
                    ))}
                </div>

                <motion.div
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.12 }}
                  className="space-y-5"
                >
                  {sel && (
                    <section className="relative overflow-hidden rounded-[22px] bg-slate-50 ring-1 ring-slate-100">
                      <AnimatePresence mode="wait" initial={false}>
                        {paying ? (
                          <motion.div
                            key="pay"
                            initial={{ opacity: 0, x: 24 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -24 }}
                            className="space-y-4 p-4"
                          >
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setPaying(null)}
                                disabled={saving}
                                aria-label={tr('Kembali')}
                                className="rounded-full p-1.5 text-slate-500 hover:bg-white"
                              >
                                <ArrowLeft size={17} />
                              </button>
                              <p className="fs-15 font-bold text-slate-900">
                                {tr('Bayar tagihan {a}', { a: sel.acc.name })}
                              </p>
                            </div>
                            <div>
                              <p className="mb-1.5 fs-12 font-semibold text-slate-500">{tr('Nominal')}</p>
                              <div className="flex flex-wrap gap-1.5">
                                {[
                                  sel.cycle && sel.cycle.amountDue > 0
                                    ? { label: tr('Tagihan'), v: sel.cycle.amountDue }
                                    : null,
                                  sel.cycle && sel.cycle.minPayment > 0 && sel.cycle.minPayment < sel.cycle.amountDue
                                    ? { label: tr('Minimum'), v: sel.cycle.minPayment }
                                    : null,
                                  sel.usage.used > 0 &&
                                  (!sel.cycle || Math.round(sel.usage.used) !== Math.round(sel.cycle.amountDue))
                                    ? { label: tr('Semua terpakai'), v: sel.usage.used }
                                    : null,
                                ]
                                  .filter((x): x is { label: string; v: number } => Boolean(x))
                                  .map((o) => (
                                    <button
                                      key={o.label}
                                      type="button"
                                      onClick={() => setPayAmount(String(Math.round(o.v)))}
                                      className={cn(
                                        'rounded-full px-3 py-1.5 fs-12 font-semibold ring-1',
                                        Number(payAmount) === Math.round(o.v)
                                          ? 'bg-slate-900 text-white ring-slate-900'
                                          : 'bg-white text-slate-700 ring-slate-200',
                                      )}
                                    >
                                      {o.label} · {short(o.v)}
                                    </button>
                                  ))}
                              </div>
                              <label className="mt-2 flex items-center gap-2 rounded-2xl bg-white px-4 ring-1 ring-slate-200 focus-within:ring-2 focus-within:ring-indigo-400">
                                <span className="fs-14 text-slate-400">{tr('Rp')}</span>
                                <input
                                  inputMode="numeric"
                                  value={payAmount ? Number(payAmount).toLocaleString('id-ID') : ''}
                                  onChange={(e) => setPayAmount(e.target.value.replace(/[^\d]/g, ''))}
                                  placeholder="0"
                                  aria-label={tr('Nominal pembayaran')}
                                  className="w-full bg-transparent py-2.5 fs-17 font-bold text-slate-900 outline-none"
                                />
                              </label>
                            </div>
                            <div>
                              <p className="mb-1.5 fs-12 font-semibold text-slate-500">{tr('Dibayar dari')}</p>
                              {cash.filter((a) => (a.currency || 'IDR') === (sel.acc.currency || 'IDR')).length ===
                              0 ? (
                                <p className="rounded-2xl bg-amber-50 p-3 fs-13 text-amber-800">
                                  {tr('Belum ada rekening kas dengan mata uang {a}.', { a: sel.acc.currency || 'IDR' })}
                                </p>
                              ) : (
                                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                                  {cash
                                    .filter((a) => (a.currency || 'IDR') === (sel.acc.currency || 'IDR'))
                                    .map((a) => (
                                      <button
                                        key={a.id}
                                        type="button"
                                        onClick={() => setPayFrom(a.id ?? '')}
                                        className={cn(
                                          'rounded-2xl px-3 py-2 text-left ring-1',
                                          payFrom === a.id
                                            ? 'bg-indigo-50 ring-2 ring-indigo-500'
                                            : 'bg-white ring-slate-200',
                                        )}
                                      >
                                        <span className="block truncate fs-13 font-semibold text-slate-900">
                                          {a.name}
                                        </span>
                                        <span
                                          className={cn(
                                            'block truncate fs-11 tabular-nums',
                                            (a.balance || 0) < Number(payAmount || 0)
                                              ? 'text-rose-500'
                                              : 'text-slate-500',
                                          )}
                                        >
                                          {money(a.balance || 0, a.currency)}
                                        </span>
                                      </button>
                                    ))}
                                </div>
                              )}
                            </div>
                            <label className="flex items-center justify-between gap-3 rounded-2xl bg-white px-4 py-2 ring-1 ring-slate-200">
                              <span className="fs-13 font-semibold text-slate-500">{tr('Tanggal bayar')}</span>
                              <input
                                type="date"
                                value={payDate}
                                max={today ?? undefined}
                                onChange={(e) => setPayDate(e.target.value)}
                                className="bg-transparent fs-14 font-semibold text-slate-900 outline-none"
                              />
                            </label>
                            <button
                              type="button"
                              onClick={() => void submitPay()}
                              disabled={saving || !Number(payAmount) || !payFrom || !payDate}
                              className="flex w-full items-center justify-center gap-2 rounded-full bg-slate-900 py-3 fs-14 font-bold text-white disabled:opacity-40"
                            >
                              {saving ? (
                                <Loader2 size={16} className="animate-spin" />
                              ) : (
                                <Check size={16} strokeWidth={3} />
                              )}
                              {Number(payAmount)
                                ? tr('Bayar {a}', { a: formatMoney(Number(payAmount), sel.acc.currency || 'IDR') })
                                : tr('Isi nominal')}
                            </button>
                            <p className="text-center fs-11 text-slate-400">
                              {tr(
                                'Dicatat sebagai transfer: saldo rekening berkurang, tagihan kartu berkurang. Bukan pengeluaran baru.',
                              )}
                            </p>
                          </motion.div>
                        ) : (
                          <motion.div
                            key={`info-${sel.acc.id}`}
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, x: 24 }}
                          >
                            <div className="p-4">
                              {sel.cycle ? (
                                <>
                                  <p className="fs-12 font-semibold text-slate-500">
                                    {tr('Tagihan {a} · dicetak {b}', {
                                      a: fmt(sel.cycle.statementDate, { month: 'long' }),
                                      b: fmt(sel.cycle.statementDate, { day: 'numeric', month: 'short' }),
                                    })}
                                  </p>
                                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                                    <p className="fsh-26 font-extrabold tracking-tight text-slate-900 tabular-nums">
                                      {sel.cycle.amountDue > 0
                                        ? money(sel.cycle.amountDue, sel.acc.currency)
                                        : tr('Lunas')}
                                    </p>
                                    <AnimatePresence>
                                      {paidPop && (
                                        <motion.span
                                          initial={{ scale: 0, rotate: -30 }}
                                          animate={{ scale: 1, rotate: 0 }}
                                          exit={{ opacity: 0 }}
                                          transition={{ type: 'spring', stiffness: 500, damping: 18 }}
                                          className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500 text-white"
                                        >
                                          <Check size={16} strokeWidth={3} />
                                        </motion.span>
                                      )}
                                    </AnimatePresence>
                                  </div>
                                  <p className="mt-0.5 flex flex-wrap items-center gap-2 fs-13 text-slate-500">
                                    {tr('Jatuh tempo')}{' '}
                                    {fmt(sel.cycle.dueDate, { weekday: 'short', day: 'numeric', month: 'short' })}
                                    {sel.cycle.amountDue > 0 && (
                                      <span
                                        className={cn(
                                          'rounded-full px-2 py-0.5 fs-11 font-bold',
                                          sel.cycle.overdue
                                            ? 'bg-rose-100 text-rose-700'
                                            : sel.cycle.daysUntilDue <= 5
                                              ? 'bg-amber-100 text-amber-700'
                                              : 'bg-slate-200 text-slate-600',
                                        )}
                                      >
                                        {sel.cycle.overdue
                                          ? tr('lewat {n} hari', { n: Math.abs(sel.cycle.daysUntilDue) })
                                          : sel.cycle.daysUntilDue === 0
                                            ? tr('hari ini')
                                            : lagi(sel.cycle.daysUntilDue)}
                                      </span>
                                    )}
                                    {sel.cycle.amountDue > 0 && sel.cycle.minPayment > 0 && (
                                      <span className="fs-12">
                                        {tr('min.')} {hidden ? '••••' : short(sel.cycle.minPayment)}
                                      </span>
                                    )}
                                  </p>
                                </>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => onEdit(sel.acc)}
                                  className="w-full rounded-2xl bg-amber-50 p-3 text-left fs-13 text-amber-900 ring-1 ring-amber-100"
                                >
                                  {tr('Atur tanggal cetak & jatuh tempo supaya tagihan dan pengingatnya jalan.')}{' '}
                                  <span className="font-bold">{tr('Atur →')}</span>
                                </button>
                              )}
                              <div className="mt-3 flex gap-2">
                                <button
                                  type="button"
                                  onClick={startPay}
                                  disabled={cash.length === 0}
                                  className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-slate-900 py-2.5 fs-13 font-bold text-white disabled:opacity-40"
                                >
                                  <Check size={15} strokeWidth={3} /> {tr('Sudah bayar')}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onEdit(sel.acc)}
                                  className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-white py-2.5 fs-13 font-bold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100"
                                >
                                  <Pencil size={14} /> {tr('Ubah kartu')}
                                </button>
                              </div>
                            </div>
                            <div aria-hidden className="relative h-4">
                              <span className="absolute -left-2 top-0 h-4 w-4 rounded-full bg-white" />
                              <span className="absolute -right-2 top-0 h-4 w-4 rounded-full bg-white" />
                              <span className="absolute inset-x-4 top-2 border-t-2 border-dashed border-slate-200" />
                            </div>
                            <div className="grid grid-cols-3 gap-2 px-4 pb-4 pt-1">
                              <div className="min-w-0">
                                <p className="fs-11 font-semibold text-slate-500">{tr('Belum ditagih')}</p>
                                <p className="truncate fs-14 font-bold text-slate-900 tabular-nums">
                                  {unbilled === null ? '—' : hidden ? '••••' : short(unbilled)}
                                </p>
                                {sel.cycle && (
                                  <p className="fs-11 text-slate-400">
                                    {tr('cetak {a}', {
                                      a: fmt(sel.cycle.nextStatementDate, { day: 'numeric', month: 'short' }),
                                    })}
                                  </p>
                                )}
                              </div>
                              <div className="min-w-0">
                                <p className="fs-11 font-semibold text-slate-500">{tr('Total terpakai')}</p>
                                <p className="truncate fs-14 font-bold text-slate-900 tabular-nums">
                                  {hidden ? '••••' : short(sel.usage.used)}
                                </p>
                              </div>
                              <div className="min-w-0">
                                <p className="fs-11 font-semibold text-slate-500">{tr('Sisa limit')}</p>
                                <p className="truncate fs-14 font-bold text-emerald-600 tabular-nums">
                                  {sel.usage.limit > 0 ? (hidden ? '••••' : short(sel.usage.remaining)) : '—'}
                                </p>
                              </div>
                              {sel.usage.limit > 0 && (
                                <div className="col-span-3 mt-1 h-1.5 overflow-hidden rounded-full bg-slate-200">
                                  <div
                                    className={cn(
                                      'h-full rounded-full',
                                      sel.usage.used / sel.usage.limit >= 0.9 ? 'bg-rose-500' : 'bg-indigo-500',
                                    )}
                                    style={{
                                      width: `${Math.max(2, Math.min(100, (sel.usage.used / sel.usage.limit) * 100))}%`,
                                    }}
                                  />
                                </div>
                              )}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </section>
                  )}

                  {sel && (
                    <section>
                      <div className="mb-1.5 flex items-baseline justify-between">
                        <h3 className="fs-15 font-bold text-slate-900">
                          {sel.cycle ? tr('Belanja siklus ini') : tr('Belanja 30 hari terakhir')}
                        </h3>
                        <Link
                          href={`/transactions/daily?rekening=${encodeURIComponent(sel.acc.id ?? '')}&periode=semua`}
                          className="flex items-center gap-0.5 fs-12 font-bold text-indigo-600 hover:underline"
                        >
                          {tr('Semua')} <ChevronRight size={14} />
                        </Link>
                      </div>
                      {cycleSpend.length === 0 ? (
                        <p className="rounded-[18px] bg-slate-50 py-5 text-center fs-13 text-slate-500">
                          {sel.cycle
                            ? tr('Belum ada belanja di kartu ini sejak tanggal cetak.')
                            : tr('Belum ada belanja di kartu ini.')}
                        </p>
                      ) : (
                        <ul className="divide-y divide-slate-100 rounded-[18px] bg-white ring-1 ring-slate-100">
                          {cycleSpend.slice(0, 12).map((t, i) => {
                            const v = categoryVisual(t.category, t.type);
                            return (
                              <motion.li
                                key={t.id}
                                initial={{ opacity: 0, x: -12 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: 0.15 + i * 0.04 }}
                                className="flex items-center gap-3 px-3.5 py-2"
                              >
                                <span
                                  className={cn(
                                    'flex h-8 w-8 shrink-0 items-center justify-center rounded-full fs-15',
                                    v.tile,
                                  )}
                                  aria-hidden
                                >
                                  {v.emoji}
                                </span>
                                <span className="min-w-0 flex-1">
                                  <span className="block truncate fs-13 font-semibold text-slate-900">
                                    {t.note || kat(t.subCategory || t.category)}
                                  </span>
                                  <span className="block truncate fs-11 text-slate-500">
                                    {fmt(localYmd(t.date), { day: 'numeric', month: 'short' })} · {kat(t.category)}
                                  </span>
                                </span>
                                <span className="shrink-0 fs-13 font-bold text-slate-900 tabular-nums">
                                  −{money(Number(t.amount) || 0, t.currency)}
                                </span>
                              </motion.li>
                            );
                          })}
                        </ul>
                      )}
                      {cycleSpend.length > 12 && (
                        <p className="mt-1 text-center fs-11 text-slate-400">
                          {tr('+{n} transaksi lain', { n: cycleSpend.length - 12 })}
                        </p>
                      )}
                    </section>
                  )}
                </motion.div>
              </div>
            )}
          </LayoutGroup>
        )}
      </div>
    </Modal>
  );
}
