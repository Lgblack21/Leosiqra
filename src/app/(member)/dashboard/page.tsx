'use client';

import { KabarSyarat } from '@/components/privasi/KabarSyarat';
import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  ArrowDownLeft,
  ArrowUpRight,
  CreditCard,
  FileCheck,
  Globe,
  HandCoins,
  Landmark,
  Mic,
  PiggyBank,
  Plus,
  ScanLine,
  Send,
  Sparkles,
  Wallet,
  CalendarRange,
  Building2,
  Banknote,
  BellRing,
} from 'lucide-react';
import { cn, formatIDR, formatMoney, isIncomingTransaction, isInvestmentFlow } from '@/lib/utils';
import { MonthPicker } from '@/components/ui/MonthPicker';
import { Modal } from '@/components/ui/Modal';
import { Skeleton } from '@/components/ui/Skeleton';
import { LogoImage } from '@/components/ui/LogoImage';
import { AnimatedNumber } from '@/components/app/AnimatedNumber';
import { useLeoPrefs } from '@/lib/useLeoPrefs';
import { currentHoliday, SEASON_INFO, zodiacFor } from '@/lib/season';
import { useModal } from '@/context/ModalContext';
import { openSettings } from '@/lib/settingsPanel';
import { auth } from '@/lib/cf-client';
import { transactionService, Transaction } from '@/lib/services/transactionService';
import { investmentService, Investment } from '@/lib/services/investmentService';
import { savingsService, Saving } from '@/lib/services/savingsService';
import { accountService, Account } from '@/lib/services/accountService';
import { budgetService, Budget } from '@/lib/services/budgetService';
import { exchangeRateService, ExchangeRates } from '@/lib/services/exchangeRateService';
import { isCreditAccountType, computeCreditUsage, getCardCycle } from '@/lib/creditCard';
import { subscribeToCollectionChanges } from '@/lib/cf-firestore';
import { categoryVisual, useCategoryStyles } from '@/lib/categoryEmoji';
import { GamificationStrip } from '@/components/GamificationStrip';
import { WeeklyInsights } from '@/components/WeeklyInsights';
import { SecurityNudge } from '@/components/SecurityNudge';
import { LeoBuddy, type LeoTip } from '@/components/dashboard/LeoBuddy';
import { SkyScene, skyPeriod } from '@/components/dashboard/SkyScene';
import { holidayTheme, monthTheme, skyGradient } from '@/components/dashboard/scene/theme';
import { heroImage } from '@/components/dashboard/scene/images';
import { ZodiacBuddy } from '@/components/dashboard/scene/ZodiacBuddy';
import { SpendPaceChart, type PacePoint } from '@/components/dashboard/SpendPaceChart';
import { HealthScoreCard } from '@/components/dashboard/HealthScoreCard';
import { computeHealthScore } from '@/lib/healthScore';
import { computeNetWorth } from '@/lib/netWorth';
import { reminderService, type Reminder } from '@/lib/services/reminderService';
import { HeaderSlot } from '@/components/Header';
import { LiburCard } from '@/components/libur/LiburCard';
import { useTeks, type Teks } from '@/lib/bahasa/teks';

// Ringkasan (dashboard member): kartu sapaan hari ini → catatan hari ini →
// pengeluaran bulan terpilih per kategori + budget → transaksi terbaru →
// kartu fitur (saldo, tabungan, investasi, tagihan kartu, hutang, pajak…).
// Semua nominal dalam IDR (amountIDR yang dikonversi saat disimpan).

const greeting = (h: number): Teks =>
  h >= 4 && h < 11
    ? 'Selamat pagi'
    : h >= 11 && h < 15
      ? 'Selamat siang'
      : h >= 15 && h < 18
        ? 'Selamat sore'
        : 'Selamat malam';
const sameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
const toIdrAmount = (t: { amount: number; amountIDR?: number }) => Number(t.amountIDR) || Number(t.amount) || 0;
// Belanja & pemasukan riil: beli/jual investasi tidak ikut (lihat isInvestmentFlow).
const isSpend = (t: Transaction) => t.type === 'pengeluaran' && !isInvestmentFlow(t);
const isIncome = (t: Transaction) => t.type === 'pemasukan' && !isInvestmentFlow(t);
const BAR_COLORS = [
  'bg-indigo-600',
  'bg-violet-500',
  'bg-sky-500',
  'bg-emerald-500',
  'bg-amber-500',
  'bg-pink-500',
  'bg-slate-400',
];
const card = 'rounded-[24px] bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04)]';

export default function MonthlyDashboard() {
  const { tr, trBebas, kat, libur, tgl, ringkas: short } = useTeks();
  // Ikon/warna kategori pilihan user (Pengaturan → Kategori & Anggaran).
  useCategoryStyles();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  // Semua transaksi (tanpa filter bulan) — dipakai siklus tagihan kartu
  // kredit, yang tanggal cetaknya bisa jatuh di bulan sebelumnya.
  const [allTransactions, setAllTransactions] = useState<Transaction[]>([]);
  const [investments, setInvestments] = useState<Investment[]>([]);
  const [savings, setSavings] = useState<Saving[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  // Catatan Hutang "Kartu Kredit" yang belum lunas — dipakai untuk tagihan
  // kartu yang dicatat cara lama (tanpa rekening kartu kredit).
  const [unpaidCardDebts, setUnpaidCardDebts] = useState<Transaction[]>([]);
  const [otherDebts, setOtherDebts] = useState(0);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [accountsLoaded, setAccountsLoaded] = useState(false);
  const [fxRates, setFxRates] = useState<ExchangeRates>({});
  const [showAccountsModal, setShowAccountsModal] = useState(false);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  // Jam & tanggal dari perangkat, baru diketahui setelah hydrate (static export).
  const [now, setNow] = useState<Date | null>(null);
  const leo = useLeoPrefs();
  const holiday = now && leo.seasonal ? currentHoliday(now) : null;
  const season = holiday?.season ?? null;
  const { openModal } = useModal();

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sapaan & "hari ini" mengikuti jam perangkat
    setNow(new Date());
    const loadBudgets = () => budgetService.getUserBudgets('session').then(setBudgets).catch(console.error);
    loadBudgets();
    reminderService
      .list()
      .then(setReminders)
      .catch(() => setReminders([]));
    return subscribeToCollectionChanges('budgets', loadBudgets);
  }, []);

  // Saldo Bersih = total saldo semua rekening saat ini, tidak terikat bulan
  // yang dipilih di MonthPicker (sama seperti "Total Saldo" di Profile).
  useEffect(() => {
    const loadAccounts = () =>
      accountService
        .getUserAccounts('session')
        .then(setAccounts)
        .catch(console.error)
        .finally(() => setAccountsLoaded(true));
    loadAccounts();
    exchangeRateService.getLatestRates().then(setFxRates).catch(console.error);
    // getUserAccounts cuma fetch sekali, bukan live subscription — refetch
    // manual tiap ada tambah/edit/hapus rekening di mana pun (modal, halaman
    // lain) supaya nggak perlu reload manual.
    return subscribeToCollectionChanges('accounts', loadAccounts);
  }, []);

  useEffect(() => {
    let active = true;
    const loadTransactionsAndInvestments = () => {
      setLoading(true);
      Promise.all([
        transactionService.getUserTransactions('session'),
        investmentService.getUserInvestments('session'),
        savingsService.getUserSavings('session'),
      ])
        .then(([allTransactions, allInvestments, allSavings]) => {
          if (!active) return;
          const periodTransactions = allTransactions.filter((t) => {
            const d = new Date(t.date);
            return d.getMonth() === selectedMonth && d.getFullYear() === selectedYear;
          });
          setTransactions(periodTransactions);
          setAllTransactions(allTransactions);
          setInvestments(allInvestments);
          setSavings(allSavings);

          // Ringkasan hutang dihitung otomatis dari catatan Hutang yang belum lunas
          // (jenisnya disimpan di subCategory oleh DebtModal): Kartu Kredit vs lainnya.
          const unpaidDebts = allTransactions.filter(
            (t) => t.type === 'debt' && t.category === 'Hutang' && t.paymentStatus !== 'lunas',
          );
          const sumIDR = (list: typeof unpaidDebts) =>
            list.reduce((s, t) => s + (Number(t.amountIDR) || Number(t.amount) || 0), 0);
          setUnpaidCardDebts(unpaidDebts.filter((t) => t.subCategory === 'Kartu Kredit'));
          setOtherDebts(sumIDR(unpaidDebts.filter((t) => t.subCategory !== 'Kartu Kredit')));
        })
        .catch((err) => {
          console.error('Gagal memuat dashboard member:', err);
          if (!active) return;
          setTransactions([]);
          setInvestments([]);
          setSavings([]);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    };
    loadTransactionsAndInvestments();
    // getUserTransactions/getUserInvestments/getUserSavings cuma fetch sekali —
    // refetch manual tiap ada input/hapus transaksi, investasi, atau tabungan
    // di mana pun.
    const unsubTrx = subscribeToCollectionChanges('transactions', loadTransactionsAndInvestments);
    const unsubInv = subscribeToCollectionChanges('investments', loadTransactionsAndInvestments);
    const unsubSav = subscribeToCollectionChanges('savings', loadTransactionsAndInvestments);
    return () => {
      active = false;
      unsubTrx();
      unsubInv();
      unsubSav();
    };
  }, [selectedMonth, selectedYear]);

  const totalPemasukan = useMemo(
    () => transactions.filter(isIncome).reduce((s, t) => s + toIdrAmount(t), 0),
    [transactions],
  );
  const totalPengeluaran = useMemo(
    () => transactions.filter(isSpend).reduce((s, t) => s + toIdrAmount(t), 0),
    [transactions],
  );
  const totalInvestasi = useMemo(
    () => investments.reduce((s, i) => s + (Number(i.amountIDR) || Number(i.amountInvested) || 0), 0),
    [investments],
  );
  // Saldo Tabungan bersifat all-time (total setoran aktif di fitur Tabungan).
  const totalTabunganSaldo = useMemo(
    () =>
      savings.reduce((s, item) => {
        const amt = Number(item.amountIDR) || item.amount;
        return item.transactionType === 'Penarikan' ? s - amt : s + amt;
      }, 0),
    [savings],
  );
  const totalSaldoRekening = useMemo(
    () =>
      accounts.reduce(
        (s, a) => s + exchangeRateService.convert(a.balance || 0, a.currency || 'IDR', 'IDR', fxRates),
        0,
      ),
    [accounts, fxRates],
  );

  // Tagihan Kartu Kredit = total terpakai semua rekening kartu kredit + catatan
  // Hutang "Kartu Kredit" lama yang belum lunas & TIDAK menempel ke rekening
  // kartu (supaya tidak terhitung dobel). Lihat lib/creditCard.ts.
  const creditCardBills = useMemo(() => {
    const creditAccounts = accounts.filter((a) => isCreditAccountType(a.type));
    const creditIds = new Set(creditAccounts.map((a) => a.id));
    const cardsUsed = creditAccounts.reduce(
      (s, a) => s + exchangeRateService.convert(computeCreditUsage(a).used, a.currency || 'IDR', 'IDR', fxRates),
      0,
    );
    const legacyDebts = unpaidCardDebts
      .filter((t) => !t.accountId || !creditIds.has(t.accountId))
      .reduce((s, t) => s + (Number(t.amountIDR) || Number(t.amount) || 0), 0);
    return cardsUsed + legacyDebts;
  }, [accounts, fxRates, unpaidCardDebts]);

  // Jatuh tempo terdekat di antara kartu yang siklusnya diatur & masih punya tagihan.
  const nearestDue = useMemo(() => {
    const cycles = accounts
      .filter((a) => isCreditAccountType(a.type))
      .map((a) => ({ account: a, cycle: getCardCycle(a, allTransactions) }))
      .filter((x): x is { account: Account; cycle: NonNullable<typeof x.cycle> } =>
        Boolean(x.cycle && x.cycle.amountDue > 0),
      );
    cycles.sort((a, b) => a.cycle.daysUntilDue - b.cycle.daysUntilDue);
    return cycles[0] ?? null;
  }, [accounts, allTransactions]);
  const dueLabel = (() => {
    if (!nearestDue) return null;
    const { cycle, account } = nearestDue;
    const [y, m, d] = cycle.dueDate.split('-').map(Number);
    const date = tgl(new Date(y, m - 1, d), { day: 'numeric', month: 'short' });
    if (cycle.overdue)
      return tr('{x}: lewat jatuh tempo {n} hari ({d})', { x: account.name, n: Math.abs(cycle.daysUntilDue), d: date });
    if (cycle.daysUntilDue === 0) return tr('{x}: jatuh tempo hari ini', { x: account.name });
    return tr('{x}: jatuh tempo {d} · {n} hari lagi', { x: account.name, d: date, n: cycle.daysUntilDue });
  })();

  const accountName = useMemo(() => new Map(accounts.map((a) => [a.id, a.name])), [accounts]);
  // Arus kas saja — catatan hutang/piutang (type "debt") bukan transaksi kas.
  const cashFlow = useMemo(() => allTransactions.filter((t) => t.type !== 'debt'), [allTransactions]);
  const todays = useMemo(() => (now ? cashFlow.filter((t) => sameDay(new Date(t.date), now)) : []), [cashFlow, now]);
  const todaysSpend = todays.filter(isSpend);
  const spentToday = todaysSpend.reduce((s, t) => s + toIdrAmount(t), 0);
  const recent = useMemo(
    () =>
      [...cashFlow]
        .sort(
          (a, b) =>
            new Date(b.date).getTime() - new Date(a.date).getTime() ||
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        )
        .slice(0, 8),
    [cashFlow],
  );

  // "Biasanya jam segini": pengeluaran yang paling sering dicatat (createdAt)
  // di jam yang sama (±1 jam) dalam 60 hari terakhir — pintasan untuk mencatat lagi.
  const usual = useMemo(() => {
    if (!now) return [];
    const since = now.getTime() - 60 * 86400e3;
    const hour = now.getHours();
    const count = new Map<string, { n: number; sum: number }>();
    for (const t of cashFlow) {
      const d = new Date(t.createdAt);
      if (!isSpend(t) || Number.isNaN(d.getTime()) || d.getTime() < since || Math.abs(d.getHours() - hour) > 1)
        continue;
      const key = (t.note || t.subCategory || t.category || '').trim();
      if (!key) continue;
      const c = count.get(key) ?? { n: 0, sum: 0 };
      count.set(key, { n: c.n + 1, sum: c.sum + toIdrAmount(t) });
    }
    return [...count.entries()]
      .filter(([, c]) => c.n >= 2)
      .sort((a, b) => b[1].n - a[1].n)
      .slice(0, 2)
      .map(([title, c]) => ({ title, avg: Math.round(c.sum / c.n / 1000) * 1000 }));
  }, [cashFlow, now]);

  // Bulan terpilih vs bulan sebelumnya (pengeluaran, IDR).
  const isCurrentMonth = now ? selectedMonth === now.getMonth() && selectedYear === now.getFullYear() : false;
  const monthLabel = tgl(new Date(selectedYear, selectedMonth), { month: 'long' });
  const prevMonthLabel = tgl(new Date(selectedYear, selectedMonth - 1), { month: 'long' });

  // Ke mana uangmu: pengeluaran bulan terpilih per kategori + budget bulanan kategori itu.
  const categories = useMemo(() => {
    const byCat = new Map<string, number>();
    for (const t of transactions)
      if (isSpend(t)) byCat.set(t.category || 'Lainnya', (byCat.get(t.category || 'Lainnya') ?? 0) + toIdrAmount(t));
    const monthlyBudget = new Map(
      budgets
        .filter((b) => b.type === 'pengeluaran' && b.period === 'monthly')
        .map((b) => [b.category, Number(b.amount) || 0]),
    );
    return [...byCat.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([category, spent]) => ({ category, spent, budget: monthlyBudget.get(category) ?? 0 }));
  }, [transactions, budgets]);
  const maxCat = Math.max(1, ...categories.map((c) => c.spent));
  const overBudget = categories.reduce(
    (s, c) => (c.budget > 0 && c.spent > c.budget ? s + (c.spent - c.budget) : s),
    0,
  );
  const outsideBudget = categories.reduce((s, c) => (c.budget > 0 ? s : s + c.spent), 0);
  const hasBudgets = categories.some((c) => c.budget > 0);

  const getIconForType = (type: string) => {
    switch (type) {
      case 'Bank Account':
        return <Building2 size={18} className="text-white" />;
      case 'E-Wallet':
        return <Wallet size={18} className="text-white" />;
      case 'Cash':
        return <Banknote size={18} className="text-white" />;
      case 'Investment Account':
        return <Landmark size={18} className="text-white" />;
      case 'Credit Card':
        return <CreditCard size={18} className="text-white" />;
      default:
        return <Building2 size={18} className="text-white" />;
    }
  };
  const getBgForType = (type: string) => {
    switch (type) {
      case 'Bank Account':
        return 'bg-blue-600';
      case 'E-Wallet':
        return 'bg-indigo-600';
      case 'Cash':
        return 'bg-emerald-500';
      case 'Investment Account':
        return 'bg-slate-900';
      case 'Credit Card':
        return 'bg-rose-500';
      default:
        return 'bg-blue-500';
    }
  };

  const txTitle = (t: Transaction) => t.note || kat(t.subCategory || t.category);
  // `date` cuma tanggal (YYYY-MM-DD); jam diambil dari waktu dicatat (createdAt).
  const txLine = (t: Transaction, withDate: boolean) => {
    const created = new Date(t.createdAt);
    const time = Number.isNaN(created.getTime()) ? '' : tgl(created, { hour: '2-digit', minute: '2-digit' });
    const day = withDate ? tgl(new Date(t.date), { day: 'numeric', month: 'short' }) : '';
    const acc = accountName.get(t.accountId);
    return [day, time, kat(t.category), acc].filter(Boolean).join(' · ');
  };
  const TxRow = ({ t, withDate = false }: { t: Transaction; withDate?: boolean }) => {
    const incoming = isIncomingTransaction(t) || (t.type === 'topup' && Boolean(t.subCategory?.includes('Masuk')));
    // Pindah dana antar rekening sendiri / ke tabungan & investasi (termasuk beli
    // investasi yang dicatat sebagai pengeluaran): netral, bukan belanja.
    const transfer = !incoming && (t.type !== 'pengeluaran' || isInvestmentFlow(t));
    const visual = categoryVisual(t.category, t.type);
    return (
      <div className="flex items-center gap-3.5 py-3">
        <span
          className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-full fsh-20', visual.tile)}
          aria-hidden
        >
          {visual.emoji}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate fs-15 font-semibold text-slate-900">{txTitle(t)}</p>
          <p className="truncate fs-12 text-slate-500">{txLine(t, withDate)}</p>
        </div>
        <p
          className={cn(
            'shrink-0 fs-15 font-bold tabular-nums',
            incoming ? 'text-emerald-600' : transfer ? 'text-slate-500' : 'text-slate-900',
          )}
        >
          {incoming ? '+' : transfer ? '' : '−'}
          {formatIDR(toIdrAmount(t))}
        </p>
      </div>
    );
  };

  const firstName = auth.currentUser?.displayName?.split(' ')[0];
  const statsLoading = loading && allTransactions.length === 0;

  // Skor kesehatan finansial: kas + tabungan vs pengeluaran, hutang & kartu, kebiasaan mencatat.
  const health = useMemo(() => {
    const nw = computeNetWorth({
      accounts,
      transactions: allTransactions,
      investments,
      savings,
      toIdr: (amount, currency) => exchangeRateService.convert(amount, currency || 'IDR', 'IDR', fxRates),
    });
    return computeHealthScore({
      tr,
      transactions: allTransactions,
      budgets,
      liquid: nw.totals.cash + nw.totals.savings,
      liabilities: nw.totals.liabilities,
      today: now ?? undefined,
    });
  }, [accounts, allTransactions, investments, savings, budgets, fxRates, now, tr]);

  const budgetedCats = useMemo(
    () =>
      new Set(
        budgets
          .filter((b) => b.type === 'pengeluaran' && b.period === 'monthly' && Number(b.amount) > 0)
          .map((b) => b.category),
      ),
    [budgets],
  );
  const monthlyBudgetTotal = useMemo(
    () =>
      budgets
        .filter((b) => b.type === 'pengeluaran' && b.period === 'monthly')
        .reduce((s, b) => s + (Number(b.amount) || 0), 0),
    [budgets],
  );

  // Kumulatif pengeluaran per tanggal: bulan terpilih vs bulan sebelumnya.
  const pace = useMemo(() => {
    const days = new Date(selectedYear, selectedMonth + 1, 0).getDate();
    const pm = new Date(selectedYear, selectedMonth - 1, 1);
    const prevDays = new Date(pm.getFullYear(), pm.getMonth() + 1, 0).getDate();
    const curr = new Array<number>(days + 1).fill(0);
    // Hanya kategori yang punya anggaran bulanan — untuk jatah harian.
    const budgeted = new Array<number>(days + 1).fill(0);
    const prev = new Array<number>(Math.max(days, prevDays) + 1).fill(0);
    for (const t of cashFlow) {
      if (!isSpend(t)) continue;
      const d = new Date(t.date);
      if (d.getFullYear() === selectedYear && d.getMonth() === selectedMonth) {
        curr[d.getDate()] += toIdrAmount(t);
        if (budgetedCats.has(t.category || 'Lainnya')) budgeted[d.getDate()] += toIdrAmount(t);
      } else if (d.getFullYear() === pm.getFullYear() && d.getMonth() === pm.getMonth())
        prev[d.getDate()] += toIdrAmount(t);
    }
    const lastDay = isCurrentMonth && now ? now.getDate() : days;
    let a = 0;
    let b = 0;
    let prevAtLastDay = 0;
    let beforeToday = 0;
    let budgetedBeforeToday = 0;
    for (let day = 1; day < lastDay; day++) budgetedBeforeToday += budgeted[day];
    const data: PacePoint[] = [];
    for (let day = 1; day <= days; day++) {
      a += curr[day];
      if (day <= prevDays) b += prev[day];
      if (day === lastDay - 1) beforeToday = a;
      if (day === Math.min(lastDay, prevDays)) prevAtLastDay = b;
      data.push({ day, now: day <= lastDay ? a : null, prev: day <= prevDays ? b : null });
    }
    return {
      data,
      days,
      lastDay,
      prevAtLastDay,
      beforeToday: lastDay > 1 ? beforeToday : 0,
      budgetedBeforeToday,
      budgetedToday: budgeted[lastDay] ?? 0,
    };
  }, [cashFlow, selectedMonth, selectedYear, isCurrentMonth, now, budgetedCats]);
  const spentToDate = pace.data[pace.lastDay - 1]?.now ?? 0;
  const paceDiff = spentToDate - pace.prevAtLastDay;
  const dailyAvg = isCurrentMonth && pace.lastDay > 1 ? Math.round(pace.beforeToday / (pace.lastDay - 1)) : 0;
  // Jatah hari ini = sisa anggaran bulan ini (kategori beranggaran, sebelum
  // hari ini) dibagi sisa hari. Dibandingkan dengan belanja hari ini di
  // kategori yang sama — kategori tanpa anggaran tidak ikut dihitung.
  const dailyAllowance =
    isCurrentMonth && monthlyBudgetTotal > 0
      ? Math.max(0, Math.round((monthlyBudgetTotal - pace.budgetedBeforeToday) / (pace.days - pace.lastDay + 1)))
      : null;
  const budgetedToday = pace.budgetedToday;

  // Segera: pengingat aktif ≤30 hari + tagihan kartu kredit yang tercetak.
  const upcoming = useMemo(() => {
    if (!now) return [];
    const start = new Date(now);
    start.setHours(0, 0, 0, 0);
    const items: {
      id: string;
      title: string;
      amount: number | null;
      days: number;
      kind: 'reminder' | 'card';
      href?: string;
    }[] = [];
    for (const r of reminders) {
      if (!r.active) continue;
      const due = new Date(r.dueAt);
      if (Number.isNaN(due.getTime())) continue;
      due.setHours(0, 0, 0, 0);
      const days = Math.round((due.getTime() - start.getTime()) / 86400e3);
      if (days >= 0 && days <= 30) items.push({ id: r.id, title: r.title, amount: r.amount, days, kind: 'reminder' });
    }
    for (const a of accounts) {
      if (!isCreditAccountType(a.type)) continue;
      const cycle = getCardCycle(a, allTransactions);
      if (!cycle || cycle.amountDue <= 0) continue;
      items.push({
        id: `card-${a.id}`,
        title: tr('Tagihan {x}', { x: a.name }),
        amount: exchangeRateService.convert(cycle.amountDue, a.currency || 'IDR', 'IDR', fxRates),
        days: cycle.daysUntilDue,
        kind: 'card',
        href: '/rekening',
      });
    }
    return items.sort((x, y) => x.days - y.days);
  }, [reminders, accounts, allTransactions, fxRates, now, tr]);
  const dueText = (days: number) =>
    days < 0
      ? tr('lewat {n} hari', { n: Math.abs(days) })
      : days === 0
        ? tr('hari ini')
        : days === 1
          ? tr('besok')
          : tr('{n} hari lagi', { n: days });

  // Kata-kata Leo — semua dari data asli, urut dari yang paling penting.
  const tips: LeoTip[] = (() => {
    if (statsLoading) return [{ id: 'load', text: tr('Bentar ya, aku hitung dulu keuanganmu…'), mood: 'watch' }];
    const list: LeoTip[] = [];
    // Hari H hari raya: Leo menyapa duluan.
    if (holiday?.isDay)
      list.push({
        id: `raya-${holiday.season}`,
        mood: 'happy',
        text:
          trBebas(SEASON_INFO[holiday.season].greeting) ||
          tr('Selamat memperingati {x} 🌙', { x: libur(holiday.name) }),
      });
    const over = categories
      .filter((c) => c.budget > 0 && c.spent > c.budget)
      .sort((a, b) => b.spent - b.budget - (a.spent - a.budget));
    if (over[0])
      list.push({
        id: 'over',
        mood: 'sad',
        text: tr('Waduh, {x} udah lewat anggaran {a} di {m}. Rem dikit, yuk.', {
          x: kat(over[0].category),
          a: short(over[0].spent - over[0].budget),
          m: monthLabel,
        }),
        action: { label: tr('Lihat anggaran'), href: '/budget' },
      });
    const soon = upcoming.find((u) => u.days <= 7);
    if (soon)
      list.push({
        id: `soon-${soon.id}`,
        mood: 'watch',
        text: tr('Jangan lupa: {x} — {d}.', {
          x: `${soon.title}${soon.amount ? ` ${short(soon.amount)}` : ''}`,
          d: dueText(soon.days),
        }),
        action: soon.href
          ? { label: tr('Lihat'), href: soon.href }
          : { label: tr('Pengingat'), onClick: () => openSettings('pengingat') },
      });
    if (isCurrentMonth && now) {
      if (todaysSpend.length === 0 && now.getHours() >= 10)
        list.push({
          id: 'today-empty',
          mood: 'watch',
          text: tr('Hari ini belum ada catatan. Tadi bayar apa aja?'),
          action: { label: tr('Catat'), onClick: () => openModal('harian') },
        });
      else if (dailyAllowance === 0)
        list.push({
          id: 'budget-gone',
          mood: 'sad',
          text: tr('Anggaran {m} udah habis sebelum hari ini. Sisa {n} hari — tahan dulu yang nggak penting, ya.', {
            m: monthLabel,
            n: pace.days - pace.lastDay + 1,
          }),
          action: { label: tr('Lihat anggaran'), href: '/budget' },
        });
      else if (dailyAllowance !== null && budgetedToday > dailyAllowance)
        list.push({
          id: 'today-over',
          mood: 'sad',
          text: tr('Hari ini udah {a} dari jatah harian {b}. Besok lebih hemat ya!', {
            a: short(budgetedToday),
            b: short(dailyAllowance),
          }),
        });
      else if (dailyAvg > 0 && spentToday > dailyAvg * 1.5)
        list.push({
          id: 'today-high',
          mood: 'sad',
          text: tr('Hari ini {a} — lebih tinggi dari rata-rata harianmu {b}.', {
            a: short(spentToday),
            b: short(dailyAvg),
          }),
        });
      else if (spentToday > 0)
        list.push({
          id: 'today-ok',
          mood: 'happy',
          text: dailyAllowance
            ? tr('Mantap! Hari ini {a}, masih aman di bawah jatah {b}.', {
                a: short(spentToday),
                b: short(dailyAllowance),
              })
            : dailyAvg > 0
              ? tr('Mantap! Hari ini {a}, masih aman di bawah rata-rata {b}.', {
                  a: short(spentToday),
                  b: short(dailyAvg),
                })
              : tr('Mantap! Hari ini {a}, masih aman.', { a: short(spentToday) }),
        });
      if (pace.prevAtLastDay > 0 && Math.abs(paceDiff) >= 1000) {
        list.push(
          paceDiff < 0
            ? {
                id: 'pace',
                mood: 'happy',
                text: tr('Sampai tanggal {n}, kamu {a} lebih hemat dari {m}. Pertahankan!', {
                  n: pace.lastDay,
                  a: short(-paceDiff),
                  m: prevMonthLabel,
                }),
              }
            : {
                id: 'pace',
                mood: 'sad',
                text: tr('Sampai tanggal {n}, pengeluaranmu {a} lebih banyak dari {m}.', {
                  n: pace.lastDay,
                  a: short(paceDiff),
                  m: prevMonthLabel,
                }),
                action: { label: tr('Tanya Leo kenapa'), href: '/ai-leosiqra' },
              },
        );
      }
      if (usual[0])
        list.push({
          id: 'usual',
          mood: 'idle',
          text: tr('Biasanya jam segini kamu catat {x} (~{a}). Mau dicatat sekarang?', {
            x: kat(usual[0].title),
            a: short(usual[0].avg),
          }),
          action: { label: tr('Catat'), onClick: () => openModal('harian') },
        });
    }
    const top = categories[0];
    if (top && totalPengeluaran > 0)
      list.push({
        id: 'top',
        mood: 'idle',
        text: tr('Paling banyak di {m} buat {x}: {a} ({p}%).', {
          m: monthLabel,
          x: kat(top.category),
          a: short(top.spent),
          p: Math.round((top.spent / totalPengeluaran) * 100),
        }),
        action: { label: tr('Tanya Leo'), href: '/ai-leosiqra' },
      });
    if (list.length === 0)
      list.push({
        id: 'hi',
        mood: 'happy',
        text: tr('Halo, aku Leo! Catat transaksimu, nanti aku bantu jagain dompetmu.'),
        action: { label: tr('Catat'), onClick: () => openModal('harian') },
      });
    return list.slice(0, 5);
  })();

  // Warna langit kartu sapaan ikut jam (hex, bukan kelas slate/indigo, supaya
  // tidak ikut dibalik mode gelap). Atas gelap → cakrawala terang, teks putih
  // tetap terbaca di bagian atas.
  const period = skyPeriod(now?.getHours() ?? 12);
  // Latar: tema alam Indonesia per bulan; tanggal merah (H-7 s.d. H+2) punya tema sendiri
  // (ikut tombol Tema musiman, sama seperti aksesoris Leo). Ilustrasi dipakai kalau sudah ada.
  const month = monthTheme(now ?? new Date(2026, 0, 15));
  const place = month.place;
  const theme = holidayTheme(holiday);
  const heroImg = (holiday && heroImage(`hari/${holiday.key}`)) || heroImage(`bulan/${month.slug}`);
  const sky = skyGradient(period, theme);

  const yesterday = now ? new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1) : null;
  const dayLabel = (d: Date) =>
    now && sameDay(d, now)
      ? tr('Hari ini')
      : yesterday && sameDay(d, yesterday)
        ? tr('Kemarin')
        : tgl(d, { weekday: 'long', day: 'numeric', month: 'short' });
  const recentGroups = (() => {
    const groups: { label: string; items: Transaction[] }[] = [];
    recent.forEach((t) => {
      const label = dayLabel(new Date(t.date));
      const g = groups[groups.length - 1];
      if (g && g.label === label) g.items.push(t);
      else groups.push({ label, items: [t] });
    });
    return groups;
  })();

  const features: {
    href?: string;
    onClick?: () => void;
    icon: React.ElementType;
    tile: string;
    label: string;
    value: string;
    caption: string;
  }[] = [
    {
      onClick: () => setShowAccountsModal(true),
      icon: Wallet,
      tile: 'bg-indigo-600',
      label: tr('Saldo bersih'),
      value: accountsLoaded ? formatIDR(totalSaldoRekening) : '…',
      caption: tr('{n} rekening & dompet', { n: accounts.length }),
    },
    {
      href: '/kekayaan#tabungan',
      icon: PiggyBank,
      tile: 'bg-pink-500',
      label: tr('Tabungan'),
      value: formatIDR(totalTabunganSaldo),
      caption: tr('{n} catatan tabungan', { n: savings.length }),
    },
    {
      href: '/investment',
      icon: Landmark,
      tile: 'bg-violet-500',
      label: tr('Investasiku'),
      value: formatIDR(totalInvestasi),
      caption: tr('{n} investasi aktif', { n: investments.filter((i) => i.status === 'Active').length }),
    },
    {
      href: '/rekening',
      icon: CreditCard,
      tile: 'bg-rose-500',
      label: tr('Tagihan kartu'),
      value: formatIDR(creditCardBills),
      caption: dueLabel ?? tr('Tidak ada tagihan tercetak'),
    },
    {
      href: '/kekayaan#hutang',
      icon: HandCoins,
      tile: 'bg-amber-500',
      label: tr('Hutang lain'),
      value: formatIDR(otherDebts),
      caption: otherDebts > 0 ? tr('Belum lunas') : tr('Tidak ada hutang'),
    },
    {
      href: '/pajak-center',
      icon: FileCheck,
      tile: 'bg-emerald-500',
      label: tr('Pajak Center'),
      value: tr('SPT tahunan'),
      caption: tr('Harta, utang & penghasilan setahun'),
    },
    {
      href: '/laporan',
      icon: CalendarRange,
      tile: 'bg-sky-500',
      label: tr('Laporan'),
      value: String(selectedYear),
      caption: tr('Tren, kategori & tempat teratas'),
    },
    {
      href: '/investment#pasar',
      icon: Globe,
      tile: 'bg-slate-700',
      label: tr('Data pasar'),
      value: tr('Kurs & saham'),
      caption: tr('Pantau harga terbaru'),
    },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-12 md:space-y-8">
      <KabarSyarat />
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="fsh-28 font-extrabold tracking-tight text-slate-900 md:fsh-36">{tr('Ringkasan')}</h1>
          <p className="fs-14 text-slate-500">
            {now ? tgl(now, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : ' '}
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            href="/input-cepat"
            className="flex items-center gap-2 rounded-full bg-white px-4 py-2.5 fs-14 font-semibold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50"
          >
            <ScanLine size={16} /> <span className="hidden sm:inline">{tr('Struk')}</span>
          </Link>
          <Link
            href="/input-cepat"
            className="flex items-center gap-2 rounded-full bg-white px-4 py-2.5 fs-14 font-semibold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50"
          >
            <Mic size={16} /> <span className="hidden sm:inline">{tr('Suara')}</span>
          </Link>
          <HeaderSlot />
        </div>
      </div>

      <section
        className={cn(
          'relative min-h-[270px] overflow-hidden rounded-[28px] bg-gradient-to-b p-5 pb-6 text-white shadow-[0_28px_60px_-30px_rgba(79,70,229,0.85)] ring-1 ring-white/10 md:min-h-[320px] md:rounded-[32px] md:p-8 md:pb-8',
          sky,
        )}
      >
        {/* Matahari/bulan, awan, kota & hutan — tanpa blur (lihat SkyScene). */}
        <SkyScene now={now} place={place} theme={theme} image={heroImg} />
        {season && !theme && (
          <div aria-hidden className="pointer-events-none absolute inset-0 hidden md:block">
            {SEASON_INFO[season].deco.map((d, i) => (
              <span
                key={i}
                className="leo-season-float absolute select-none fsh-22 opacity-70"
                style={{ left: `${[82, 90, 96][i]}%`, top: `${[7, 17, 5][i]}%`, animationDelay: `${i * 0.9}s` }}
              >
                {d}
              </span>
            ))}
          </div>
        )}
        <div className="relative grid grid-cols-1 gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,410px)] md:items-end md:gap-6">
          <div className="min-w-0">
            <p className="fsh-24 font-extrabold leading-tight tracking-tight md:fsh-28">
              {tr(now ? greeting(now.getHours()) : 'Halo')}
              {firstName ? `, ${firstName}` : ''}.
            </p>
            <p className="mt-3 fs-12 font-semibold uppercase tracking-[0.14em] text-white/70 md:mt-4">
              {tr('Keluar hari ini')}
            </p>
            {statsLoading ? (
              <div className="mt-2 h-14 w-56 animate-pulse rounded-2xl bg-white/20" />
            ) : (
              <p className="mt-1 fsh-40 font-extrabold leading-none tracking-tight tabular-nums md:fsh-48">
                <AnimatedNumber value={spentToday} format={formatIDR} />
              </p>
            )}
            <p className="mt-2 fs-14 text-white/80">
              {todaysSpend.length > 0
                ? tr('dari {n} pembayaran', { n: todaysSpend.length })
                : tr('Belum ada pengeluaran hari ini')}
            </p>
            {!statsLoading && dailyAllowance === 0 && (
              <p className="mt-4 inline-flex rounded-full bg-white/15 px-3 py-1 fs-12 font-semibold text-white/90">
                {tr('Anggaran {m} sudah habis', { m: monthLabel })}
              </p>
            )}
            {!statsLoading && !!dailyAllowance && (
              <div className="mt-4 max-w-sm">
                <div className="flex justify-between fs-12 font-semibold text-white/80">
                  <span>{tr('Jatah anggaran hari ini {a}', { a: short(dailyAllowance) })}</span>
                  <span>
                    {budgetedToday > dailyAllowance
                      ? tr('lewat {a}', { a: short(budgetedToday - dailyAllowance) })
                      : tr('sisa {a}', { a: short(dailyAllowance - budgetedToday) })}
                  </span>
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/20">
                  <div
                    className={cn('h-full rounded-full', budgetedToday > dailyAllowance ? 'bg-[#fda4af]' : 'bg-white')}
                    style={{ width: `${Math.min(100, (budgetedToday / dailyAllowance) * 100)}%` }}
                  />
                </div>
              </div>
            )}
            <Link
              href="/ai-leosiqra"
              className="mt-4 flex w-full max-w-md items-center gap-3 rounded-full bg-white/95 py-1.5 pl-4 pr-1.5 text-slate-400 shadow-lg transition-colors hover:bg-white md:mt-5"
            >
              <Sparkles size={16} className="text-indigo-500" />
              <span className="flex-1 truncate fs-14">{tr('Tanya Leo apa aja soal uangmu…')}</span>
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-600 text-white">
                <Send size={15} />
              </span>
            </Link>
          </div>
          {leo.showMascot && (
            <>
              <LeoBuddy
                tips={tips}
                season={season}
                theme={theme}
                size={124}
                mascotClassName="h-auto w-[96px] md:w-[124px]"
                companion={
                  theme === 'imlek' && now ? (
                    <ZodiacBuddy zodiac={zodiacFor(now)} className="sky-float h-auto w-[50px] md:w-[64px]" />
                  ) : null
                }
              />
            </>
          )}
        </div>
      </section>

      <SecurityNudge />

      <section className="grid grid-cols-2 gap-2.5 md:grid-cols-3 md:gap-4">
        <button
          type="button"
          onClick={() => setShowAccountsModal(true)}
          className={cn(
            card,
            'group col-span-2 min-w-0 p-4 text-left transition-all hover:-translate-y-0.5 hover:shadow-md md:col-span-1 md:p-5',
          )}
        >
          <span className="flex items-center gap-2 fs-12 font-semibold text-slate-500 md:fs-13">
            <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Wallet size={15} />
            </span>
            {tr('Saldo bersih')}
          </span>
          <span
            className={cn(
              'mt-2 block truncate fsh-22 font-extrabold tracking-tight tabular-nums md:fsh-24',
              totalSaldoRekening < 0 ? 'text-rose-600' : 'text-slate-900',
            )}
          >
            {accountsLoaded ? formatIDR(totalSaldoRekening) : '…'}
          </span>
          <span className="mt-0.5 block truncate fs-11 text-slate-400 md:fs-12">
            {tr('{n} rekening', { n: accounts.length })}
          </span>
        </button>
        <Link
          href="/transactions/daily"
          className={cn(card, 'min-w-0 p-4 transition-all hover:-translate-y-0.5 hover:shadow-md md:p-5')}
        >
          <span className="flex items-center gap-2 fs-12 font-semibold text-slate-500 md:fs-13">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
              <ArrowUpRight size={15} />
            </span>
            <span className="truncate">{tr('Keluar {m}', { m: monthLabel })}</span>
          </span>
          <span className="mt-1.5 block truncate fs-15 font-extrabold tracking-tight text-slate-900 tabular-nums md:fsh-24">
            {formatIDR(totalPengeluaran)}
          </span>
          {pace.prevAtLastDay > 0 ? (
            <span
              className={cn(
                'mt-0.5 block truncate fs-11 font-semibold md:fs-12',
                paceDiff > 0 ? 'text-rose-600' : 'text-emerald-600',
              )}
            >
              {paceDiff > 0 ? '▲' : '▼'} {tr('{a} vs {m}', { a: short(Math.abs(paceDiff)), m: prevMonthLabel })}
            </span>
          ) : (
            <span className="mt-0.5 block truncate fs-11 text-slate-400 md:fs-12">
              {tr('{n} transaksi', { n: transactions.filter(isSpend).length })}
            </span>
          )}
        </Link>
        <Link
          href="/transactions/daily"
          className={cn(card, 'min-w-0 p-4 transition-all hover:-translate-y-0.5 hover:shadow-md md:p-5')}
        >
          <span className="flex items-center gap-2 fs-12 font-semibold text-slate-500 md:fs-13">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <ArrowDownLeft size={15} />
            </span>
            <span className="truncate">{tr('Masuk {m}', { m: monthLabel })}</span>
          </span>
          <span className="mt-1.5 block truncate fs-15 font-extrabold tracking-tight text-emerald-600 tabular-nums md:fsh-24">
            {formatIDR(totalPemasukan)}
          </span>
          <span className="mt-0.5 block truncate fs-11 text-slate-400 md:fs-12">
            {totalPemasukan > 0
              ? tr('selisih {a}', {
                  a: `${totalPemasukan - totalPengeluaran >= 0 ? '+' : '−'}${short(Math.abs(totalPemasukan - totalPengeluaran))}`,
                })
              : tr('belum ada pemasukan')}
          </span>
        </Link>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3 px-1">
          <h2 className="fsh-20 font-extrabold tracking-tight text-slate-900 md:fsh-22">
            {tgl(new Date(selectedYear, selectedMonth), { month: 'long', year: 'numeric' })}
            {isCurrentMonth && now ? (
              <span className="ml-2 fs-14 font-semibold text-slate-400">{tr('hari ke-{n}', { n: now.getDate() })}</span>
            ) : null}
          </h2>
          <MonthPicker
            value={{ month: selectedMonth, year: selectedYear }}
            onChange={({ month, year }) => {
              setSelectedMonth(month);
              setSelectedYear(year);
            }}
          />
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className={cn(card, 'p-5 md:p-6')}>
            <div className="flex items-baseline justify-between">
              <p className="fs-16 font-bold text-slate-900">{tr('Ke mana uangmu')}</p>
              <Link href="/budget" className="fs-13 font-bold text-indigo-600 hover:underline">
                {tr('Anggaran')}
              </Link>
            </div>
            {statsLoading ? (
              <div className="mt-4 space-y-3">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-10" />
                ))}
              </div>
            ) : categories.length === 0 ? (
              <p className="py-8 text-center fs-14 text-slate-500">
                {tr('Belum ada pengeluaran di {m}.', { m: monthLabel })}
              </p>
            ) : (
              <ul className="mt-4 space-y-3.5">
                {categories.slice(0, 6).map((c, i) => {
                  const over = c.budget > 0 && c.spent > c.budget;
                  const width = c.budget > 0 ? Math.min(100, (c.spent / c.budget) * 100) : (c.spent / maxCat) * 100;
                  const visual = categoryVisual(c.category, 'pengeluaran');
                  return (
                    <li key={c.category} className={cn('flex items-center gap-3', i >= 4 && 'hidden md:flex')}>
                      <span
                        className={cn(
                          'flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl fs-18',
                          visual.tile,
                        )}
                        aria-hidden
                      >
                        {visual.emoji}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-3">
                          <span className="truncate fs-14 font-semibold text-slate-800">{kat(c.category)}</span>
                          <span
                            className={cn(
                              'shrink-0 fs-14 font-bold tabular-nums',
                              over ? 'text-rose-600' : 'text-slate-900',
                            )}
                          >
                            {short(c.spent)}
                            {c.budget > 0 && <span className="font-medium text-slate-400"> / {short(c.budget)}</span>}
                          </span>
                        </div>
                        <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={cn(
                              'h-full rounded-full',
                              over ? 'bg-rose-500' : BAR_COLORS[i % BAR_COLORS.length],
                            )}
                            style={{ width: `${Math.max(2, width)}%` }}
                          />
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
            {hasBudgets && (overBudget > 0 || outsideBudget > 0) && (
              <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-100 pt-4 fs-13">
                {overBudget > 0 && (
                  <span className="rounded-full bg-rose-50 px-3 py-1 font-bold text-rose-600">
                    {tr('Lewat anggaran {a}', { a: short(overBudget) })}
                  </span>
                )}
                {outsideBudget > 0 && (
                  <span className="rounded-full bg-slate-100 px-3 py-1 font-semibold text-slate-600">
                    {tr('{a} di luar anggaran', { a: short(outsideBudget) })}
                  </span>
                )}
              </div>
            )}
          </div>

          <div className={cn(card, 'p-5 md:p-6')}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="fs-16 font-bold text-slate-900">{tr('Ritme pengeluaran')}</p>
              <span className="flex items-center gap-3 fs-12 font-semibold text-slate-500">
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-indigo-500" />
                  {monthLabel}
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-slate-400" />
                  {prevMonthLabel}
                </span>
              </span>
            </div>
            <p className="mt-1 fs-13 text-slate-500">
              {pace.prevAtLastDay > 0
                ? tr('Sampai tanggal {n}: {a} vs {b} di {m}.', {
                    n: pace.lastDay,
                    a: short(spentToDate),
                    b: short(pace.prevAtLastDay),
                    m: prevMonthLabel,
                  })
                : tr('Total keluar sampai tanggal {n}: {a}.', { n: pace.lastDay, a: short(spentToDate) })}
            </p>
            {statsLoading ? (
              <Skeleton className="mt-4 h-52" />
            ) : (
              <div className="mt-3">
                <SpendPaceChart
                  data={pace.data}
                  budget={monthlyBudgetTotal}
                  monthShort={monthLabel}
                  prevShort={prevMonthLabel}
                />
              </div>
            )}
          </div>
        </div>
      </section>

      {!statsLoading && <HealthScoreCard result={health} />}

      <LiburCard />

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <div className={cn(card, 'p-5 md:p-6')}>
          <div className="flex items-baseline justify-between">
            <p className="fs-16 font-bold text-slate-900">{tr('Catatan terbaru')}</p>
            <Link href="/transactions/daily" className="fs-13 font-bold text-indigo-600 hover:underline">
              {tr('Lihat semua')}
            </Link>
          </div>
          {statsLoading ? (
            <div className="mt-3 space-y-2">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-12" />
              ))}
            </div>
          ) : recent.length === 0 ? (
            <div className="mt-4 flex flex-col items-center gap-3 rounded-2xl bg-slate-50 py-6 text-center">
              <p className="fs-14 text-slate-500">{tr('Belum ada transaksi. Yuk catat yang pertama.')}</p>
              <button
                type="button"
                onClick={() => openModal('harian')}
                className="rounded-full bg-indigo-600 px-5 py-2.5 fs-14 font-bold text-white"
              >
                {tr('Catat sekarang')}
              </button>
            </div>
          ) : (
            <div className="mt-2">
              {recentGroups.map((g, gi) => (
                <div key={g.label} className={cn(gi >= 3 && 'hidden md:block')}>
                  <p className="mt-3 fs-11 font-bold uppercase tracking-[0.12em] text-slate-400">{g.label}</p>
                  <div className="divide-y divide-slate-100">
                    {g.items.map((t, i) => (
                      <TxRow key={t.id || i} t={t} />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className={cn(card, 'p-5 md:p-6')}>
          <div className="flex items-baseline justify-between">
            <p className="fs-16 font-bold text-slate-900">{tr('Segera')}</p>
            <button
              type="button"
              onClick={() => openSettings('pengingat')}
              className="fs-13 font-bold text-indigo-600 hover:underline"
            >
              {tr('Pengingat')}
            </button>
          </div>
          {upcoming.length === 0 ? (
            <div className="mt-4 flex flex-col items-center gap-2 rounded-2xl bg-slate-50 px-4 py-6 text-center">
              <BellRing size={22} className="text-slate-400" />
              <p className="fs-14 text-slate-500">{tr('Tidak ada tagihan atau pengingat 30 hari ke depan.')}</p>
              <button
                type="button"
                onClick={() => openSettings('pengingat')}
                className="mt-1 flex items-center gap-1 rounded-full bg-white px-4 py-2 fs-13 font-bold text-slate-700 ring-1 ring-slate-200"
              >
                <Plus size={14} /> {tr('Buat pengingat')}
              </button>
            </div>
          ) : (
            <ul className="mt-3 space-y-2">
              {upcoming.slice(0, 5).map((u) => {
                const urgent = u.days <= 3;
                const inner = (
                  <>
                    <span
                      className={cn(
                        'flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-2xl leading-none',
                        u.days < 0
                          ? 'bg-rose-500 text-white'
                          : urgent
                            ? 'bg-amber-100 text-amber-700'
                            : 'bg-slate-100 text-slate-600',
                      )}
                    >
                      {u.kind === 'card' ? <CreditCard size={17} /> : <BellRing size={17} />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate fs-14 font-semibold text-slate-900">{u.title}</span>
                      <span
                        className={cn(
                          'block fs-12',
                          u.days < 0
                            ? 'font-bold text-rose-600'
                            : urgent
                              ? 'font-semibold text-amber-700'
                              : 'text-slate-500',
                        )}
                      >
                        {dueText(u.days)}
                      </span>
                    </span>
                    {u.amount ? (
                      <span className="shrink-0 fs-14 font-bold text-slate-900 tabular-nums">
                        {formatIDR(u.amount)}
                      </span>
                    ) : null}
                  </>
                );
                return (
                  <li key={u.id}>
                    {u.href ? (
                      <Link href={u.href} className="flex items-center gap-3 rounded-2xl p-1.5 hover:bg-slate-50">
                        {inner}
                      </Link>
                    ) : (
                      <button
                        type="button"
                        onClick={() => openSettings('pengingat')}
                        className="flex w-full items-center gap-3 rounded-2xl p-1.5 text-left hover:bg-slate-50"
                      >
                        {inner}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      {/* Pintasan fitur (saldo sudah di baris atas) — di HP cukup empat teratas */}
      <section>
        <h2 className="mb-3 px-1 fsh-20 font-extrabold tracking-tight text-slate-900 md:fsh-22">{tr('Fitur kamu')}</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {features.slice(1).map((f, fi) => {
            const inner = (
              <>
                <span
                  className={cn('flex h-10 w-10 items-center justify-center rounded-2xl text-white shadow-sm', f.tile)}
                >
                  <f.icon size={18} />
                </span>
                <p className="mt-3 truncate fs-13 font-semibold text-slate-500">{f.label}</p>
                <p className="truncate fs-16 font-extrabold tracking-tight text-slate-900 tabular-nums md:fs-18">
                  {f.value}
                </p>
                <p className="mt-0.5 truncate fs-12 text-slate-400">{f.caption}</p>
              </>
            );
            const cls = cn(
              card,
              'group block min-w-0 p-4 text-left transition-all hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-18px_rgba(49,46,129,0.4)]',
              fi >= 4 && 'hidden md:block',
            );
            return f.href ? (
              <Link key={f.label} href={f.href} className={cls}>
                {inner}
              </Link>
            ) : (
              <button key={f.label} type="button" onClick={f.onClick} className={cn(cls, 'w-full')}>
                {inner}
              </button>
            );
          })}
        </div>
      </section>

      <div className="hidden space-y-6 md:block md:space-y-8">
        <GamificationStrip />
        <WeeklyInsights target="web" />
      </div>

      <Modal
        isOpen={showAccountsModal}
        onClose={() => setShowAccountsModal(false)}
        title={tr('Rincian Rekening')}
        maxWidth="max-w-lg"
      >
        <div className="space-y-2.5">
          {accounts.length === 0 ? (
            <p className="text-sm text-slate-400 text-center py-6">{tr('Belum ada rekening')}</p>
          ) : (
            accounts.map((acc) => {
              const isCredit = isCreditAccountType(acc.type);
              const credit = isCredit ? computeCreditUsage(acc, transactions) : null;
              const displayAmount = isCredit && credit ? credit.remaining : acc.balance || 0;
              const idrValue = exchangeRateService.convert(displayAmount, acc.currency || 'IDR', 'IDR', fxRates);
              return (
                <div
                  key={acc.id}
                  className="flex items-center gap-3 p-3.5 bg-slate-50 rounded-control border border-slate-100"
                >
                  <div className="w-10 h-10 rounded-xl flex-shrink-0 overflow-hidden bg-white border border-slate-100 flex items-center justify-center">
                    <LogoImage
                      src={acc.logoUrl}
                      alt={acc.name}
                      fallbackText={acc.name.substring(0, 3).toUpperCase()}
                      fallbackIcon={
                        <div className={`w-full h-full flex items-center justify-center ${getBgForType(acc.type)}`}>
                          {getIconForType(acc.type)}
                        </div>
                      }
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-slate-900 truncate">{acc.name}</p>
                    <p className="text-caption text-slate-400 truncate">
                      {isCredit ? tr('Sisa Limit') : trBebas(acc.type)}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-black text-slate-900 whitespace-nowrap tabular-nums">
                      {formatMoney(displayAmount, acc.currency)}
                    </p>
                    {acc.currency && acc.currency !== 'IDR' && (
                      <p className="text-caption text-slate-400 whitespace-nowrap tabular-nums">
                        ≈ {formatIDR(idrValue)}
                      </p>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </Modal>
    </div>
  );
}
