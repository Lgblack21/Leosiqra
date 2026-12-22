'use client';

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowDownRight,
  ArrowUpRight,
  ChevronDown,
  ChevronRight,
  CreditCard,
  Eye,
  EyeOff,
  HandCoins,
  Landmark,
  Layers,
  Package,
  PiggyBank,
  Plus,
  Scale,
  Sparkles,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { accountService, type Account } from '@/lib/services/accountService';
import { transactionService, type Transaction } from '@/lib/services/transactionService';
import { investmentService, type Investment } from '@/lib/services/investmentService';
import { savingsService, type Saving } from '@/lib/services/savingsService';
import { savingsGoalService, type SavingsGoal } from '@/lib/services/savingsGoalService';
import { exchangeRateService, type ExchangeRates } from '@/lib/services/exchangeRateService';
import { itemService } from '@/lib/services/itemService';
import { categoryMeta, itemCurrentValue, type Item } from '@/lib/itemValue';
import { collectibleService } from '@/lib/services/collectibleService';
import { marketImage, unitValueIdr, type Collectible } from '@/lib/collectibles';
import { subscribeToCollectionChanges } from '@/lib/cf-firestore';
import { getCardCycle } from '@/lib/creditCard';
import { computeNetWorth, netWorthTrail } from '@/lib/netWorth';
import { targetColor, targetIcon } from '@/lib/targets';
import { useModal } from '@/context/ModalContext';
import { LogoImage } from '@/components/ui/LogoImage';
import { cn, formatIDR } from '@/lib/utils';
import type { KekayaanTab } from '@/components/kekayaan/KekayaanShell';
import { useTeks, type Teks } from '@/lib/bahasa/teks';

// Semua angka dari lib/netWorth (rumus sama dengan Rekening, Investasiku & panel Hutang).

const HIDE_KEY = 'leosiqra-hide-balance'; // sama dengan halaman Rekening
const RANGES = [
  { id: 30, label: '1B' },
  { id: 90, label: '3B' },
  { id: 365, label: '1T' },
] as const;
const GROUP = {
  cash: { label: 'Kas & rekening', color: '#38bdf8', icon: Wallet },
  savings: { label: 'Tabungan', color: '#f472b6', icon: PiggyBank },
  investments: { label: 'Investasi', color: '#818cf8', icon: TrendingUp },
  piutang: { label: 'Piutang', color: '#34d399', icon: HandCoins },
  items: { label: 'Barang', color: '#f59e0b', icon: Package },
  collectibles: { label: 'Koleksi', color: '#a855f7', icon: Layers },
} as const;
type GroupId = keyof typeof GROUP;
const TYPE_EMOJI: Record<string, string> = {
  'Bank Account': '🏦',
  'E-Wallet': '📱',
  Cash: '💵',
  'Investment Account': '📈',
};
const TYPE_LABEL: Record<string, Teks> = {
  'Bank Account': 'Bank',
  'E-Wallet': 'E-wallet',
  Cash: 'Tunai',
  'Investment Account': 'Rekening investasi',
};
const INV_EMOJI: Record<string, string> = { Saham: '📈', Deposito: '🏦', Lainnya: '🪙' };
const shortId = (n: number) => {
  const a = Math.abs(n);
  const s = n < 0 ? '−' : '';
  if (a >= 1e9) return `${s}Rp${(a / 1e9).toLocaleString('id-ID', { maximumFractionDigits: 2 })} M`;
  if (a >= 1e6) return `${s}Rp${(a / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 2 })} jt`;
  if (a >= 1e3) return `${s}Rp${Math.round(a / 1e3)} rb`;
  return `${s}${formatIDR(a)}`;
};
const HARI_BULAN: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' };

export function RingkasanKekayaan({ go, onAddAccount }: { go: (t: KekayaanTab) => void; onAddAccount: () => void }) {
  const { b: bahasa, tr, trBebas, kat, tgl, ringkas } = useTeks();
  const short = (n: number) => (bahasa === 'id' ? shortId(n) : ringkas(n).replace('-', '−'));
  const fmtDay = (d: Date) => tgl(d, HARI_BULAN);
  const dueLabel = (iso: string, days: number) => {
    const [y, m, d] = iso.split('-').map(Number);
    const sisa = days <= 0 ? tr('hari ini') : days === 1 ? tr('besok') : tr('{n} hari lagi', { n: days });
    return `${fmtDay(new Date(y, m - 1, d))} · ${sisa}`;
  };
  const reduce = useReducedMotion();
  const { openModal } = useModal();
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [investments, setInvestments] = useState<Investment[]>([]);
  const [savings, setSavings] = useState<Saving[]>([]);
  const [goals, setGoals] = useState<SavingsGoal[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [collectibles, setCollectibles] = useState<Collectible[]>([]);
  const [fx, setFx] = useState<ExchangeRates>({});
  const [loaded, setLoaded] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [range, setRange] = useState<number>(30);

  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- preferensi lokal baru terbaca setelah hydrate (static export)
      setHidden(localStorage.getItem(HIDE_KEY) === '1');
    } catch {
      /* storage diblokir */
    }
    exchangeRateService.getLatestRates().then(setFx).catch(console.error);
    let alive = true;
    const loadAccounts = () =>
      accountService
        .getUserAccounts('session')
        .then((v) => alive && setAccounts(v))
        .catch(console.error);
    const loadTrx = () =>
      transactionService
        .getUserTransactions('session')
        .then((v) => alive && setTransactions(v))
        .catch(console.error);
    const loadInv = () =>
      investmentService
        .getUserInvestments('session')
        .then((v) => alive && setInvestments(v))
        .catch(console.error);
    const loadSav = () => {
      savingsService
        .getUserSavings('session')
        .then((v) => alive && setSavings(v))
        .catch(console.error);
      savingsGoalService
        .getUserSavingsGoals()
        .then((v) => alive && setGoals(v))
        .catch(() => alive && setGoals([]));
    };
    // Barangku (migrasi 0023) — gagal/tabel belum ada = dianggap kosong, ringkasan tetap tampil.
    const loadItems = () =>
      itemService
        .list()
        .then((v) => alive && setItems(v))
        .catch(() => alive && setItems([]));
    const loadCol = () =>
      collectibleService
        .list()
        .then((v) => alive && setCollectibles(v.items))
        .catch(() => alive && setCollectibles([]));
    Promise.allSettled([loadAccounts(), loadTrx(), loadInv(), loadSav(), loadItems(), loadCol()]).then(
      () => alive && setLoaded(true),
    );
    const unsubs = [
      subscribeToCollectionChanges('accounts', loadAccounts),
      subscribeToCollectionChanges('transactions', () => {
        loadTrx();
        loadAccounts();
      }),
      subscribeToCollectionChanges('investments', loadInv),
      subscribeToCollectionChanges('savings', () => {
        loadSav();
        loadAccounts();
      }),
      subscribeToCollectionChanges('items', loadItems),
      subscribeToCollectionChanges('collectibles', loadCol),
    ];
    return () => {
      alive = false;
      unsubs.forEach((u) => u());
    };
  }, []);

  const toggleHidden = () =>
    setHidden((h) => {
      try {
        localStorage.setItem(HIDE_KEY, h ? '0' : '1');
      } catch {
        /* abaikan */
      }
      return !h;
    });
  const money = (n: number) => (hidden ? 'Rp ••••••' : formatIDR(Math.round(n)));
  const shortM = (n: number) => (hidden ? '••••' : short(n));

  const activeItems = useMemo(
    () =>
      items
        .filter((i) => i.status === 'aktif')
        .map((it) => ({
          it,
          value: exchangeRateService.convert(itemCurrentValue(it), it.currency || 'IDR', 'IDR', fx),
        }))
        .sort((a, b) => b.value - a.value),
    [items, fx],
  );
  const colRows = useMemo(
    () => collectibles.map((c) => ({ c, value: unitValueIdr(c, fx) * c.quantity })).sort((a, b) => b.value - a.value),
    [collectibles, fx],
  );
  const nw = useMemo(
    () =>
      computeNetWorth({
        accounts,
        transactions,
        investments,
        savings,
        toIdr: (n, c) => exchangeRateService.convert(n, c || 'IDR', 'IDR', fx),
        itemsValueIdr: activeItems.reduce((s, x) => s + x.value, 0),
        collectiblesValueIdr: colRows.reduce((s, x) => s + x.value, 0),
      }),
    [accounts, transactions, investments, savings, fx, activeItems, colRows],
  );
  const t = nw.totals;
  const trail = useMemo(() => netWorthTrail(t.net, transactions, range), [t.net, transactions, range]);
  const delta = trail.length ? t.net - trail[0].value : 0;
  const cycles = useMemo(
    () =>
      nw.cards
        .map((c) => ({ ...c, cycle: getCardCycle(c.account, transactions) }))
        .sort((a, b) => (a.cycle?.daysUntilDue ?? 999) - (b.cycle?.daysUntilDue ?? 999)),
    [nw.cards, transactions],
  );
  const comp = (Object.keys(GROUP) as GroupId[])
    .map((id) => ({ id, ...GROUP[id], value: Math.max(0, t[id]) }))
    .filter((g) => g.value > 0);
  const compTotal = comp.reduce((s, g) => s + g.value, 0);
  const debtRatio = t.assets > 0 ? t.liabilities / t.assets : 0;
  const share = (v: number) => (t.assets > 0 && v > 0 ? (v / t.assets) * 100 : null);
  const jump = (id: string) =>
    document.getElementById(`grup-${id}`)?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });

  if (!loaded) {
    return (
      <div className="space-y-4">
        <div className="h-[340px] animate-pulse rounded-[32px] bg-slate-200/70" />
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_360px]">
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-40 animate-pulse rounded-[26px] bg-white" />
            ))}
          </div>
          <div className="h-80 animate-pulse rounded-[26px] bg-white" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <section className="web-keep relative overflow-hidden rounded-[28px] bg-slate-950 p-5 text-white shadow-[0_24px_60px_-28px_rgba(2,6,23,0.7)] md:p-7">
        <span
          aria-hidden
          className="pointer-events-none absolute -right-24 -top-28 h-72 w-72 rounded-full bg-emerald-500/25 blur-3xl"
        />
        <span
          aria-hidden
          className="pointer-events-none absolute -bottom-32 -left-20 h-72 w-72 rounded-full bg-sky-500/20 blur-3xl"
        />
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              'linear-gradient(rgba(255,255,255,.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.6) 1px, transparent 1px)',
            backgroundSize: '28px 28px',
            maskImage: 'radial-gradient(ellipse at 75% 30%, black, transparent 70%)',
            WebkitMaskImage: 'radial-gradient(ellipse at 75% 30%, black, transparent 70%)',
          }}
        />
        <div className="relative grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] xl:items-center">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-1.5 rounded-full bg-white/10 py-1 pl-2.5 pr-1 fs-11 font-bold uppercase tracking-wider text-white/75 ring-1 ring-white/10">
              <Sparkles size={12} className="text-emerald-300" /> {tr('Kekayaan bersih')}
              <button
                type="button"
                onClick={toggleHidden}
                aria-label={hidden ? tr('Tampilkan angka') : tr('Sembunyikan angka')}
                className="rounded-full p-1 text-white/60 hover:bg-white/10 hover:text-white"
              >
                {hidden ? <EyeOff size={13} /> : <Eye size={13} />}
              </button>
            </p>
            <p
              className={cn(
                'mt-2 fsh-36 font-extrabold leading-none tracking-tight tabular-nums md:fsh-48',
                t.net < 0 && 'text-rose-300',
              )}
            >
              {money(t.net)}
            </p>
            <p
              className={cn(
                'mt-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 fs-13 font-bold',
                delta >= 0 ? 'bg-emerald-400/15 text-emerald-300' : 'bg-rose-400/15 text-rose-300',
              )}
            >
              {delta >= 0 ? <ArrowUpRight size={15} /> : <ArrowDownRight size={15} />}
              {delta >= 0 ? tr('Naik') : tr('Turun')} {shortM(Math.abs(delta))}
              <span className="font-medium text-white/50">
                {tr(range === 30 ? 'dalam 30 hari' : range === 90 ? 'dalam 3 bulan' : 'dalam 1 tahun')}
              </span>
            </p>
            <dl className="mt-5 grid max-w-md grid-cols-3 divide-x divide-white/10 rounded-2xl bg-white/[0.06] py-3 ring-1 ring-white/10">
              {[
                { k: tr('Aset'), v: shortM(t.assets), tone: 'text-emerald-300' },
                { k: tr('Kewajiban'), v: shortM(t.liabilities), tone: t.liabilities > 0 ? 'text-rose-300' : '' },
                { k: tr('Utang/aset'), v: t.liabilities > 0 ? `${Math.round(debtRatio * 100)}%` : '0%', tone: '' },
              ].map((s) => (
                <div key={s.k} className="min-w-0 px-3 text-center">
                  <dt className="fs-11 font-semibold text-white/50">{s.k}</dt>
                  <dd className={cn('truncate fs-15 font-extrabold tabular-nums', s.tone)}>{s.v}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="min-w-0 rounded-[22px] bg-white/[0.04] p-3 ring-1 ring-white/10 md:p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="fs-12 font-semibold text-white/60">{tr('Jejak kekayaan')}</p>
              <div role="tablist" aria-label={tr('Rentang waktu')} className="flex gap-1 rounded-full bg-white/10 p-1">
                {RANGES.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    role="tab"
                    aria-selected={range === r.id}
                    onClick={() => setRange(r.id)}
                    className={cn(
                      'rounded-full px-3 py-1 fs-12 font-bold',
                      range === r.id ? 'bg-emerald-300 text-slate-950' : 'text-white/70 hover:text-white',
                    )}
                  >
                    {tr(r.label)}
                  </button>
                ))}
              </div>
            </div>
            <TrailChart points={trail} up={delta >= 0} hidden={hidden} reduce={Boolean(reduce)} />
          </div>
        </div>
        <p className="relative mt-4 border-t border-white/10 pt-3 fs-11 text-white/40">
          {tr(
            'Garis = perkiraan dari pemasukan & pengeluaran yang tercatat. Naik-turun harga investasi & saldo yang diubah manual tidak ikut.',
          )}
        </p>
      </section>

      <section className="rounded-[26px] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] ring-1 ring-slate-100 md:p-5">
        <div className="flex items-end justify-between gap-2">
          <div>
            <h2 className="fs-18 font-extrabold tracking-tight text-slate-900">{tr('Komposisi')}</h2>
            <p className="fs-12 text-slate-500">{tr('Ketuk kartu untuk lompat ke rinciannya')}</p>
          </div>
          <p className="fs-12 font-semibold tabular-nums text-slate-500">
            {tr('Total aset')} <span className="font-extrabold text-slate-900">{shortM(t.assets)}</span>
          </p>
        </div>
        {compTotal > 0 && (
          <div className="mt-3 flex h-3 gap-0.5 overflow-hidden rounded-full bg-slate-100">
            {comp.map((g, i) => (
              <motion.span
                key={g.id}
                title={tr(g.label)}
                initial={reduce ? false : { width: 0 }}
                animate={{ width: `${(g.value / compTotal) * 100}%` }}
                transition={{ duration: 0.7, delay: i * 0.06 }}
                className="h-full first:rounded-l-full last:rounded-r-full"
                style={{ background: g.color }}
              />
            ))}
          </div>
        )}
        {compTotal <= 0 && t.liabilities <= 0 ? (
          <p className="mt-3 rounded-2xl bg-slate-50 px-4 py-6 text-center fs-13 text-slate-500">
            {tr('Belum ada aset tercatat. Mulai dari rekening, tabungan, atau investasi yang kamu punya.')}
          </p>
        ) : (
          <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-6">
            {[
              ...comp.map((g) => ({
                id: g.id as string,
                label: tr(g.label),
                icon: g.icon,
                color: g.color,
                value: g.value,
                note: tr('{a}% dari aset', {
                  a: ((p) => (p > 0 && p < 1 ? '<1' : Math.round(p)))((g.value / compTotal) * 100),
                }),
                neg: false,
              })),
              {
                id: 'kewajiban',
                label: tr('Kewajiban'),
                icon: Landmark,
                color: '#fb7185',
                value: t.liabilities,
                note:
                  t.liabilities > 0
                    ? tr('{n} tagihan & utang', { n: cycles.length + nw.hutang.length })
                    : tr('Bebas utang 🎉'),
                neg: true,
              },
            ].map((g, i) => (
              <motion.button
                key={g.id}
                type="button"
                onClick={() => jump(g.id)}
                initial={reduce ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
                className="relative overflow-hidden rounded-[20px] bg-white p-3.5 text-left ring-1 ring-slate-100 transition-all hover:-translate-y-0.5 hover:shadow-md"
              >
                <span
                  aria-hidden
                  className="pointer-events-none absolute -bottom-8 -right-8 h-20 w-20 rounded-full opacity-15"
                  style={{ background: g.color }}
                />
                <span
                  className="flex h-9 w-9 items-center justify-center rounded-xl"
                  style={{ background: `${g.color}26`, color: g.color }}
                >
                  <g.icon size={17} />
                </span>
                <span className="mt-2 block fs-12 font-semibold text-slate-500">{g.label}</span>
                <span
                  className={cn(
                    'block truncate fs-16 font-extrabold tabular-nums',
                    g.neg && g.value > 0 ? 'text-rose-600' : 'text-slate-900',
                  )}
                >
                  {g.neg && g.value > 0 ? '−' : ''}
                  {shortM(g.value)}
                </span>
                <span className="block truncate fs-11 font-semibold text-slate-400">{g.note}</span>
              </motion.button>
            ))}
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        <div className="space-y-4">
          <Group
            icon={Wallet}
            id="cash"
            color={GROUP.cash.color}
            share={share(t.cash)}
            title={tr('Kas & rekening')}
            total={money(t.cash)}
            count={nw.cash.length}
            action={
              <Link
                href="/rekening"
                className="inline-flex items-center gap-0.5 rounded-full px-2.5 py-1 fs-12 font-bold text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              >
                {tr('Buka Rekening')} <ChevronRight size={14} />
              </Link>
            }
          >
            {nw.cash.length === 0 ? (
              <Empty text={tr('Belum ada rekening.')} onAdd={onAddAccount} label={tr('Tambah akun')} />
            ) : (
              nw.cash.map(({ account, value }) => (
                <Row
                  key={account.id}
                  href="/rekening"
                  icon={
                    <LogoImage
                      src={account.logoUrl}
                      alt={account.name}
                      fallbackText={account.name.slice(0, 3).toUpperCase()}
                      fallbackIcon={
                        <span aria-hidden className="fs-18">
                          {TYPE_EMOJI[account.type] ?? '🏦'}
                        </span>
                      }
                      className="h-full w-full object-cover"
                    />
                  }
                  title={account.name}
                  sub={`${TYPE_LABEL[account.type] ? tr(TYPE_LABEL[account.type]) : account.type}${account.purpose === 'nabung' ? ` · ${tr('🐷 Nabung')}` : account.purpose === 'belanja' ? ` · ${tr('🛒 Belanja')}` : ''}${account.currency && account.currency !== 'IDR' ? ` · ${account.currency}` : ''}`}
                  value={money(value)}
                  negative={value < 0}
                />
              ))
            )}
          </Group>

          {!(goals.length === 0 && t.savings <= 0) && (
            <Group
              icon={PiggyBank}
              id="savings"
              color={GROUP.savings.color}
              share={share(t.savings)}
              title={tr('Tabungan')}
              total={money(t.savings)}
              count={goals.length}
              action={
                <button
                  type="button"
                  onClick={() => go('tabungan')}
                  className="inline-flex items-center gap-0.5 rounded-full px-2.5 py-1 fs-12 font-bold text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                >
                  {tr('Kelola')} <ChevronRight size={14} />
                </button>
              }
            >
              {goals.length === 0 ? (
                <Empty
                  text={t.savings > 0 ? tr('Tabungan tanpa target.') : tr('Belum ada tabungan.')}
                  onAdd={() => go('tabungan')}
                  label={tr('Buat target')}
                />
              ) : (
                goals.slice(0, 5).map((g) => {
                  const pct = g.targetAmount ? Math.min(100, (g.currentTotal / g.targetAmount) * 100) : null;
                  return (
                    <li key={g.id}>
                      <button
                        type="button"
                        onClick={() => go('tabungan')}
                        className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-slate-50"
                      >
                        <span
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl fs-18"
                          style={{ background: `${targetColor(g)}1f` }}
                        >
                          {targetIcon(g)}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate fs-14 font-semibold text-slate-900">{g.name}</span>
                          {pct !== null ? (
                            <span className="mt-1 flex items-center gap-2">
                              <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                                <span
                                  className="block h-full rounded-full"
                                  style={{ width: `${pct}%`, background: targetColor(g) }}
                                />
                              </span>
                              <span className="fs-11 font-semibold tabular-nums text-slate-500">
                                {Math.floor(pct)}%
                              </span>
                            </span>
                          ) : (
                            <span className="block fs-12 text-slate-500">{tr('Tanpa nominal target')}</span>
                          )}
                        </span>
                        <span className="whitespace-nowrap fs-14 font-bold tabular-nums text-slate-900">
                          {money(g.currentTotal)}
                        </span>
                      </button>
                    </li>
                  );
                })
              )}
            </Group>
          )}

          {nw.investments.length > 0 && (
            <Group
              icon={TrendingUp}
              id="investments"
              color={GROUP.investments.color}
              share={share(t.investments)}
              title={tr('Investasi')}
              total={money(t.investments)}
              count={nw.investments.length}
              action={
                <Link
                  href="/investment"
                  className="inline-flex items-center gap-0.5 rounded-full px-2.5 py-1 fs-12 font-bold text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                >
                  {tr('Buka Investasiku')} <ChevronRight size={14} />
                </Link>
              }
            >
              {nw.investments.length === 0 ? (
                <Empty
                  text={tr('Belum ada investasi.')}
                  onAdd={() => openModal('investasi_lain')}
                  label={tr('Tambah investasi')}
                />
              ) : (
                nw.investments
                  .slice()
                  .sort((a, b) => b.value - a.value)
                  .slice(0, 6)
                  .map(({ inv, value, cost }) => {
                    const gain = value - cost;
                    return (
                      <Row
                        key={inv.id}
                        href="/investment"
                        icon={
                          <span aria-hidden className="fs-18">
                            {INV_EMOJI[inv.type] ?? '🪙'}
                          </span>
                        }
                        title={inv.name}
                        sub={
                          <>
                            {inv.stockCode || (inv.type === 'Lainnya' ? kat(inv.type) : trBebas(inv.type))}
                            {cost > 0 && Math.abs(gain) >= 1 && !hidden && (
                              <span className={gain >= 0 ? 'text-emerald-600' : 'text-rose-600'}>
                                {' '}
                                · {gain >= 0 ? '+' : '−'}
                                {short(Math.abs(gain)).replace('−', '')} ({gain >= 0 ? '+' : '−'}
                                {Math.abs((gain / cost) * 100).toLocaleString('id-ID', { maximumFractionDigits: 1 })}%)
                              </span>
                            )}
                          </>
                        }
                        value={money(value)}
                      />
                    );
                  })
              )}
            </Group>
          )}

          {activeItems.length > 0 && (
            <Group
              icon={Package}
              id="items"
              color={GROUP.items.color}
              share={share(t.items)}
              title={tr('Barangku')}
              total={money(t.items)}
              count={activeItems.length}
              action={
                <button
                  type="button"
                  onClick={() => go('barangku')}
                  className="inline-flex items-center gap-0.5 rounded-full px-2.5 py-1 fs-12 font-bold text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                >
                  {tr('Kelola')} <ChevronRight size={14} />
                </button>
              }
            >
              {activeItems.length === 0 ? (
                <Empty
                  text={tr('HP, motor, laptop yang kamu punya belum dicatat.')}
                  onAdd={() => go('barangku')}
                  label={tr('Catat barang')}
                />
              ) : (
                activeItems.slice(0, 5).map(({ it, value }) => {
                  const M = categoryMeta(it.category);
                  return (
                    <Row
                      key={it.id}
                      onClick={() => go('barangku')}
                      icon={<M.icon size={18} className="text-amber-600" />}
                      title={it.name}
                      sub={[it.brand, it.category && trBebas(it.category)].filter(Boolean).join(' · ')}
                      value={money(value)}
                    />
                  );
                })
              )}
            </Group>
          )}

          {colRows.length > 0 && (
            <Group
              icon={Layers}
              id="collectibles"
              color={GROUP.collectibles.color}
              share={share(t.collectibles)}
              title={tr('Koleksiku')}
              total={money(t.collectibles)}
              count={colRows.length}
              action={
                <button
                  type="button"
                  onClick={() => go('koleksi')}
                  className="inline-flex items-center gap-0.5 rounded-full px-2.5 py-1 fs-12 font-bold text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                >
                  {tr('Kelola')} <ChevronRight size={14} />
                </button>
              }
            >
              {colRows.slice(0, 5).map(({ c, value }) => (
                <Row
                  key={c.id}
                  onClick={() => go('koleksi')}
                  icon={
                    marketImage(c) ? (
                      // eslint-disable-next-line @next/next/no-img-element -- kartu TCGdex
                      <img src={marketImage(c) ?? ''} alt="" className="h-full w-auto rounded-sm object-contain" />
                    ) : (
                      <Layers size={18} className="text-violet-600" />
                    )
                  }
                  title={c.quantity > 1 ? `${c.name} ×${c.quantity}` : c.name}
                  sub={[c.setName, c.number && `#${c.number}`].filter(Boolean).join(' · ') || tr('Koleksi')}
                  value={money(value)}
                />
              ))}
            </Group>
          )}

          {nw.piutang.length > 0 && (
            <Group
              icon={HandCoins}
              id="piutang"
              color={GROUP.piutang.color}
              share={share(t.piutang)}
              title={tr('Piutang')}
              total={money(t.piutang)}
              count={nw.piutang.length}
              action={
                <button
                  type="button"
                  onClick={() => go('hutang')}
                  className="inline-flex items-center gap-0.5 rounded-full px-2.5 py-1 fs-12 font-bold text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                >
                  {tr('Kelola')} <ChevronRight size={14} />
                </button>
              }
            >
              {nw.piutang.length === 0 ? (
                <Empty
                  text={tr('Tidak ada uang yang dipinjam orang.')}
                  onAdd={() => openModal('hutang_piutang')}
                  label={tr('Catat piutang')}
                />
              ) : (
                nw.piutang.slice(0, 5).map((p) => (
                  <Row
                    key={p.id}
                    onClick={() => go('hutang')}
                    icon={
                      <span aria-hidden className="fs-18">
                        🤝
                      </span>
                    }
                    title={p.name}
                    sub={`${tr('Sejak {t}', { t: fmtDay(p.date) })}${p.remaining < p.total - 0.5 ? ` · ${tr('sisa dari {a}', { a: shortM(p.total) })}` : ''}`}
                    value={money(p.remaining)}
                  />
                ))
              )}
            </Group>
          )}

          <Group
            icon={Landmark}
            id="kewajiban"
            color="#fb7185"
            title={tr('Kewajiban')}
            total={t.liabilities > 0 ? `−${money(t.liabilities)}` : money(0)}
            count={cycles.length + nw.hutang.length}
            action={
              <button
                type="button"
                onClick={() => go('hutang')}
                className="inline-flex items-center gap-0.5 rounded-full px-2.5 py-1 fs-12 font-bold text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              >
                {tr('Kelola')} <ChevronRight size={14} />
              </button>
            }
          >
            {cycles.length + nw.hutang.length === 0 ? (
              <Empty
                text={tr('Tidak ada utang. 🎉')}
                onAdd={() => openModal('hutang_piutang')}
                label={tr('Catat hutang')}
              />
            ) : (
              <>
                {cycles
                  .filter((c) => c.used > 0.5)
                  .map(({ account, used, cycle }) => (
                    <Row
                      key={account.id}
                      href="/rekening"
                      icon={<CreditCard size={18} className="text-rose-500" />}
                      title={account.name}
                      sub={
                        cycle && cycle.amountDue > 0
                          ? tr('Jatuh tempo {a}', { a: dueLabel(cycle.dueDate, cycle.daysUntilDue) })
                          : tr('Kartu kredit · terpakai')
                      }
                      value={`−${money(used)}`}
                      negative
                    />
                  ))}
                {nw.hutang.slice(0, 5).map((h) => (
                  <Row
                    key={h.id}
                    onClick={() => go('hutang')}
                    icon={
                      <span aria-hidden className="fs-18">
                        🧾
                      </span>
                    }
                    title={h.name}
                    sub={`${h.note ? trBebas(h.note) : tr('Hutang')} · ${tr('sejak {t}', { t: fmtDay(h.date) })}`}
                    value={`−${money(h.remaining)}`}
                    negative
                  />
                ))}
              </>
            )}
          </Group>

          {(() => {
            const empties = [
              goals.length === 0 &&
                t.savings <= 0 && {
                  label: 'Tabungan',
                  icon: PiggyBank,
                  tone: 'bg-pink-50 text-pink-600',
                  on: () => go('tabungan'),
                },
              nw.investments.length === 0 && {
                label: 'Investasi',
                icon: TrendingUp,
                tone: 'bg-indigo-50 text-indigo-600',
                on: () => openModal('investasi_lain'),
              },
              activeItems.length === 0 && {
                label: 'Barang',
                icon: Package,
                tone: 'bg-amber-50 text-amber-600',
                on: () => go('barangku'),
              },
              colRows.length === 0 && {
                label: 'Koleksi',
                icon: Layers,
                tone: 'bg-violet-50 text-violet-600',
                on: () => go('koleksi'),
              },
              nw.piutang.length === 0 && {
                label: 'Piutang',
                icon: HandCoins,
                tone: 'bg-emerald-50 text-emerald-600',
                on: () => openModal('hutang_piutang'),
              },
            ].filter(Boolean) as { label: Teks; icon: typeof Wallet; tone: string; on: () => void }[];
            if (!empties.length) return null;
            return (
              <section className="rounded-[24px] border-2 border-dashed border-slate-200 p-4">
                <p className="fs-13 font-semibold text-slate-500">
                  {tr('Belum dicatat — tambahkan supaya kekayaanmu lengkap')}
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {empties.map((e) => (
                    <button
                      key={e.label}
                      type="button"
                      onClick={e.on}
                      className="flex items-center gap-2 rounded-full bg-slate-50 py-1.5 pl-1.5 pr-3.5 fs-13 font-bold text-slate-700 ring-1 ring-slate-100 hover:bg-slate-100"
                    >
                      <span className={cn('flex h-7 w-7 items-center justify-center rounded-full', e.tone)}>
                        <e.icon size={14} />
                      </span>
                      {tr(e.label)}
                      <Plus size={13} className="text-slate-400" />
                    </button>
                  ))}
                </div>
              </section>
            );
          })()}
        </div>

        <aside className="space-y-4 lg:sticky lg:top-4">
          <section className="rounded-[24px] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] ring-1 ring-slate-100">
            <h3 className="flex items-center gap-2 fs-16 font-bold text-slate-900">
              <Scale size={17} className="text-slate-400" /> {tr('Kesehatan utang')}
            </h3>
            <div className="relative mx-auto mt-3 flex max-w-[220px] justify-center">
              <Gauge ratio={debtRatio} reduce={Boolean(reduce)} />
              <span className="absolute inset-x-0 bottom-0 text-center">
                <span className="block fsh-26 font-extrabold leading-none tabular-nums text-slate-900">
                  {t.liabilities > 0 ? `${Math.round(debtRatio * 100)}%` : '0%'}
                </span>
                <span className="fs-11 font-semibold text-slate-400">{tr('utang dari aset')}</span>
              </span>
            </div>
            <p
              className={cn(
                'mt-3 rounded-2xl px-3 py-2 text-center fs-12 font-semibold',
                t.liabilities <= 0 || debtRatio <= 0.3
                  ? 'bg-emerald-50 text-emerald-700'
                  : debtRatio > 0.5
                    ? 'bg-rose-50 text-rose-700'
                    : 'bg-amber-50 text-amber-700',
              )}
            >
              {t.liabilities <= 0
                ? tr('Bebas utang — mantap.')
                : debtRatio > 0.5
                  ? tr('Cukup berat, prioritaskan pelunasan.')
                  : debtRatio > 0.3
                    ? tr('Masih wajar, jangan bertambah.')
                    : tr('Sehat. Pertahankan.')}
            </p>
          </section>

          {cycles.some((c) => c.cycle && c.cycle.amountDue > 0) && (
            <section className="rounded-[24px] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] ring-1 ring-slate-100">
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-2 fs-16 font-bold text-slate-900">
                  <CreditCard size={17} className="text-slate-400" /> {tr('Tagihan kartu')}
                </h3>
                <Link
                  href="/rekening"
                  className="inline-flex items-center gap-0.5 rounded-full px-2.5 py-1 fs-12 font-bold text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                >
                  {tr('Semua')}
                </Link>
              </div>
              <ul className="mt-3 space-y-2">
                {cycles
                  .filter((c) => c.cycle && c.cycle.amountDue > 0)
                  .slice(0, 3)
                  .map(({ account, cycle }) => (
                    <li
                      key={account.id}
                      className={cn(
                        'flex items-center justify-between gap-2 rounded-2xl px-3 py-2.5',
                        (cycle?.daysUntilDue ?? 99) <= 3 ? 'bg-rose-50' : 'bg-slate-50',
                      )}
                    >
                      <span className="min-w-0">
                        <span className="block truncate fs-13 font-semibold text-slate-900">{account.name}</span>
                        <span className="fs-11 text-slate-500">
                          {cycle && dueLabel(cycle.dueDate, cycle.daysUntilDue)}
                        </span>
                      </span>
                      <span className="whitespace-nowrap fs-13 font-bold tabular-nums text-slate-900">
                        {money(
                          exchangeRateService.convert(cycle?.amountDue ?? 0, account.currency || 'IDR', 'IDR', fx),
                        )}
                      </span>
                    </li>
                  ))}
              </ul>
            </section>
          )}

          <section className="web-keep relative overflow-hidden rounded-[24px] bg-slate-950 p-5 text-white">
            <span
              aria-hidden
              className="pointer-events-none absolute -right-16 -top-16 h-44 w-44 rounded-full bg-emerald-500/20 blur-3xl"
            />
            <h3 className="relative fs-16 font-bold">{tr('Tambah ke kekayaan')}</h3>
            <p className="relative fs-12 text-white/60">{tr('Yang belum dicatat belum ikut terhitung.')}</p>
            <div className="relative mt-3 grid grid-cols-2 gap-2">
              {(
                [
                  { label: 'Akun', emoji: '🏦', on: onAddAccount },
                  { label: 'Target tabungan', emoji: '🐷', on: () => go('tabungan') },
                  { label: 'Investasi / emas', emoji: '🪙', on: () => openModal('investasi_lain') },
                  { label: 'Hutang / piutang', emoji: '🤝', on: () => openModal('hutang_piutang') },
                  { label: 'Barang (HP, motor, laptop)', emoji: '📦', on: () => go('barangku') },
                ] satisfies { label: Teks; emoji: string; on: () => void }[]
              ).map((a) => (
                <button
                  key={a.label}
                  type="button"
                  onClick={a.on}
                  className="flex items-center gap-2 rounded-2xl bg-white/10 px-3 py-2.5 text-left fs-12 font-semibold hover:bg-white/15 last:odd:col-span-2"
                >
                  <span aria-hidden className="fs-16">
                    {a.emoji}
                  </span>
                  <span className="min-w-0 flex-1 leading-tight">{tr(a.label)}</span>
                  <Plus size={14} className="shrink-0 text-white/60" />
                </button>
              ))}
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}

function Group({
  id,
  icon: Icon,
  color,
  title,
  total,
  count,
  share,
  action,
  children,
}: {
  id: string;
  icon: typeof Wallet;
  color: string;
  title: string;
  total: string;
  count: number;
  share?: number | null;
  action: ReactNode;
  children: ReactNode;
}) {
  const { tr } = useTeks();
  const [open, setOpen] = useState(true);
  return (
    <section
      id={`grup-${id}`}
      className="relative scroll-mt-4 overflow-hidden rounded-[24px] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] ring-1 ring-slate-100"
    >
      <span aria-hidden className="absolute inset-x-0 top-0 h-1" style={{ background: color }} />
      <div className="flex items-center gap-3 px-4 pb-3 pt-4">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="flex min-w-0 flex-1 items-center gap-3 text-left"
        >
          <span
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl"
            style={{ background: `${color}26`, color }}
          >
            <Icon size={20} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-1.5">
              <span className="truncate fs-16 font-extrabold tracking-tight text-slate-900">{title}</span>
              {count > 0 && (
                <span className="rounded-full bg-slate-100 px-1.5 py-0.5 fs-11 font-bold tabular-nums text-slate-500">
                  {count}
                </span>
              )}
            </span>
            {share != null && (
              <span className="block fs-12 font-semibold text-slate-400">
                {tr('{a}% dari aset', { a: share < 1 ? '<1' : Math.round(share) })}
              </span>
            )}
          </span>
          <span className="whitespace-nowrap fs-16 font-extrabold tabular-nums text-slate-900">{total}</span>
          <ChevronDown
            size={18}
            className={cn('shrink-0 text-slate-400 transition-transform', !open && '-rotate-90')}
          />
        </button>
      </div>
      {open && (
        <>
          <ul className="space-y-1 px-2 pb-2">{children}</ul>
          <div className="flex justify-end border-t border-slate-100 px-4 py-2.5">{action}</div>
        </>
      )}
    </section>
  );
}

function Row({
  icon,
  title,
  sub,
  value,
  negative,
  href,
  onClick,
}: {
  icon: ReactNode;
  title: string;
  sub: ReactNode;
  value: string;
  negative?: boolean;
  href?: string;
  onClick?: () => void;
}) {
  const body = (
    <>
      <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-slate-50 ring-1 ring-slate-100">
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate fs-14 font-semibold text-slate-900">{title}</span>
        <span className="block truncate fs-12 text-slate-500">{sub}</span>
      </span>
      <span
        className={cn('whitespace-nowrap fs-14 font-bold tabular-nums', negative ? 'text-rose-600' : 'text-slate-900')}
      >
        {value}
      </span>
      <ChevronRight
        size={16}
        className="shrink-0 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-slate-500"
      />
    </>
  );
  const cls =
    'group flex w-full items-center gap-3 rounded-2xl px-2.5 py-2.5 text-left transition-colors hover:bg-slate-50';
  return (
    <li>
      {href ? (
        <Link href={href} className={cls}>
          {body}
        </Link>
      ) : (
        <button type="button" onClick={onClick} className={cls}>
          {body}
        </button>
      )}
    </li>
  );
}

function Empty({ text, onAdd, label }: { text: string; onAdd: () => void; label: string }) {
  return (
    <li className="flex items-center justify-between gap-3 rounded-2xl bg-slate-50 px-3 py-3">
      <span className="fs-13 text-slate-500">{text}</span>
      <button
        type="button"
        onClick={onAdd}
        className="flex shrink-0 items-center gap-1 rounded-full bg-slate-900 px-3 py-1.5 fs-12 font-semibold text-white hover:bg-slate-800"
      >
        <Plus size={13} /> {label}
      </button>
    </li>
  );
}

function Gauge({ ratio, reduce }: { ratio: number; reduce: boolean }) {
  // Setengah lingkaran: 0% (kiri) … 100%+ (kanan). Warna ikut ambang yang sama dengan teks saran.
  const p = Math.min(1, Math.max(0, ratio));
  const color = ratio > 0.5 ? '#f43f5e' : ratio > 0.3 ? '#f59e0b' : '#10b981';
  const L = Math.PI * 40;
  return (
    <svg viewBox="0 0 100 56" className="h-auto w-full max-w-[220px]" aria-hidden>
      <path
        d="M10 50 A40 40 0 0 1 90 50"
        fill="none"
        stroke="rgba(148,163,184,0.2)"
        strokeWidth="10"
        strokeLinecap="round"
      />
      <motion.path
        d="M10 50 A40 40 0 0 1 90 50"
        fill="none"
        stroke={color}
        strokeWidth="10"
        strokeLinecap="round"
        strokeDasharray={`${L} ${L}`}
        initial={reduce ? false : { strokeDashoffset: L }}
        animate={{ strokeDashoffset: L * (1 - Math.max(p, 0.001)) }}
        transition={{ duration: 0.9, ease: 'easeOut' }}
      />
    </svg>
  );
}

function TrailChart({
  points,
  up,
  hidden,
  reduce,
}: {
  points: { date: Date; value: number }[];
  up: boolean;
  hidden: boolean;
  reduce: boolean;
}) {
  const { tr, tgl } = useTeks();
  const fmtDay = (d: Date) => tgl(d, HARI_BULAN);
  const [hover, setHover] = useState<number | null>(null);
  if (points.length < 2) return null;
  const W = 600;
  const H = 150;
  const vals = points.map((p) => p.value);
  const min = Math.min(...vals);
  const max = Math.max(...vals);
  const span = max - min || Math.max(1, Math.abs(max) * 0.05);
  const x = (i: number) => (i / (points.length - 1)) * W;
  const y = (v: number) => 12 + (1 - (v - min) / span) * (H - 24);
  const line = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join(' ');
  const area = `${line} L${W},${H} L0,${H} Z`;
  const color = up ? '#34d399' : '#fb7185';
  const h = hover ?? points.length - 1;
  return (
    <div className="relative mt-5">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        className="h-[110px] w-full touch-pan-y sm:h-[150px] md:h-[180px]"
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          setHover(
            Math.max(
              0,
              Math.min(points.length - 1, Math.round(((e.clientX - r.left) / r.width) * (points.length - 1))),
            ),
          );
        }}
        onPointerLeave={() => setHover(null)}
        role="img"
        aria-label={tr('Grafik jejak kekayaan bersih')}
      >
        <defs>
          <linearGradient id="nw-fill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.35" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={area} fill="url(#nw-fill)" />
        <motion.path
          d={line}
          fill="none"
          stroke={color}
          strokeWidth="2.5"
          vectorEffect="non-scaling-stroke"
          strokeLinejoin="round"
          initial={reduce ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.9, ease: 'easeOut' }}
        />
        <line x1={x(h)} x2={x(h)} y1="0" y2={H} stroke="white" strokeOpacity="0.15" vectorEffect="non-scaling-stroke" />
      </svg>
      <span
        className="pointer-events-none absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full ring-4 ring-white/15"
        style={{
          left: `${(h / (points.length - 1)) * 100}%`,
          top: `${(y(points[h].value) / H) * 100}%`,
          background: color,
        }}
      />
      <div className="mt-2 flex items-center justify-between fs-11 text-white/50">
        <span>{fmtDay(points[0].date)}</span>
        <span className="rounded-full bg-white/10 px-2.5 py-1 font-semibold text-white tabular-nums">
          {fmtDay(points[h].date)} · {hidden ? <>{tr('Rp ••••')}</> : formatIDR(points[h].value)}
        </span>
        <span>{fmtDay(points[points.length - 1].date)}</span>
      </div>
    </div>
  );
}
