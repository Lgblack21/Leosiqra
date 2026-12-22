'use client';

import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Search, X, ArrowLeftRight, Receipt, Hash } from 'lucide-react';
import { accountService, Account } from '@/lib/services/accountService';
import { transactionService, Transaction } from '@/lib/services/transactionService';
import { subscribeToCollectionChanges } from '@/lib/cf-firestore';
import { auth } from '@/lib/cf-client';
import { cn, formatIDR, formatMoney, isIncomingTransaction, toLocalDateString } from '@/lib/utils';
import { lightTap } from '@/lib/haptics';
import { AppTopBand, AppSheet } from '@/components/app/AppTopBand';
import { TransactionDetailSheet } from '@/components/app/transactions/TransactionDetailSheet';
import { txKind, txTitle, toIdr } from '@/components/app/transactions/txDisplay';
import { useTags, tagStyle } from '@/lib/useTags';
import { categoryVisual, useCategoryStyles } from '@/lib/categoryEmoji';
import { useTeks } from '@/lib/bahasa/teks';

const FILTERS = ['Semua', 'Masuk', 'Keluar', 'Transfer'] as const;

// Ringkasan bulan di kartu sempit: "Rp 15 jt", "Rp 165 rb" — angka penuh
// tetap tersedia lewat title/tooltip.
type Filter = (typeof FILTERS)[number];

export default function AppTransactionsPage() {
  const { b, tr, kat, tgl, ringkas } = useTeks();
  useCategoryStyles(); // gambar ulang begitu emoji/warna kategori kustom dimuat
  const compactIDR = (n: number) => `${n < 0 ? '−' : ''}${ringkas(Math.abs(n))}`;
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth());
  const [year, setYear] = useState(now.getFullYear());
  const [filter, setFilter] = useState<Filter>('Semua');
  const [query, setQuery] = useState('');
  const [tagFilter, setTagFilter] = useState<string | null>(null);
  const { tags: tagPref, colorOf } = useTags();
  const [searchOpen, setSearchOpen] = useState(false);
  const [transactions, setTransactions] = useState<Transaction[] | null>(() => transactionService.cachedUserTransactions() ?? null);
  const [accounts, setAccounts] = useState<Account[]>(() => accountService.cachedUserAccounts() ?? []);
  const [selected, setSelected] = useState<Transaction | null>(null);

  useEffect(() => {
    const uid = auth.currentUser?.uid ?? '';
    const loadTx = () =>
      transactionService
        .getUserTransactions(uid)
        .then(setTransactions)
        .catch(() => setTransactions([]));
    const loadAcc = () =>
      accountService
        .getUserAccounts(uid)
        .then(setAccounts)
        .catch(() => setAccounts([]));
    loadTx();
    loadAcc();
    const u1 = subscribeToCollectionChanges('transactions', loadTx);
    const u2 = subscribeToCollectionChanges('accounts', loadAcc);
    return () => {
      u1();
      u2();
    };
  }, []);

  const accountName = (id?: string) =>
    id === 'Wallet' ? tr('E-Wallet luar') : accounts.find((a) => a.id === id)?.name || '';

  // Catatan Hutang/Piutang (type "debt") bukan arus uang — punya halamannya sendiri.
  const monthTx = useMemo(
    () =>
      (transactions ?? []).filter((t) => {
        if (t.type === 'debt') return false;
        const d = new Date(t.date);
        return d.getMonth() === month && d.getFullYear() === year;
      }),
    [transactions, month, year],
  );

  const summary = useMemo(() => {
    // Sama dengan txKind: transfer & beli/jual investasi netral.
    const masuk = monthTx.filter((t) => txKind(t) === 'in').reduce((s, t) => s + toIdr(t), 0);
    const keluar = monthTx.filter((t) => txKind(t) === 'out').reduce((s, t) => s + toIdr(t), 0);
    return { masuk, keluar, net: masuk - keluar };
  }, [monthTx]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return monthTx
      .filter((t) => {
        const kind = txKind(t);
        if (filter === 'Masuk' && kind !== 'in') return false;
        if (filter === 'Keluar' && kind !== 'out') return false;
        if (filter === 'Transfer' && kind !== 'transfer') return false;
        if (tagFilter && !(t.tags ?? []).some((x) => x.toLowerCase() === tagFilter.toLowerCase())) return false;
        if (!q) return true;
        return `${t.note ?? ''} ${t.category ?? ''} ${t.subCategory ?? ''} ${accountName(t.accountId)} ${(t.tags ?? []).join(' ')} ${kat(t.category ?? '')} ${kat(t.subCategory ?? '')}`
          .toLowerCase()
          .includes(q);
      })
      .sort(
        (a, b) =>
          new Date(b.date).getTime() - new Date(a.date).getTime() ||
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [monthTx, filter, query, accounts, tagFilter, b]);

  const groups = useMemo(() => {
    const map = new Map<string, Transaction[]>();
    for (const t of visible) {
      const key = toLocalDateString(new Date(t.date));
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(t);
    }
    return [...map.entries()];
  }, [visible]);

  const shiftMonth = (delta: number) => {
    lightTap();
    const d = new Date(year, month + delta, 1);
    setMonth(d.getMonth());
    setYear(d.getFullYear());
  };
  const isCurrentMonth = month === now.getMonth() && year === now.getFullYear();
  const monthLabel = tgl(new Date(year, month, 1), { month: 'long', year: 'numeric' });
  const today = toLocalDateString();
  const yesterday = toLocalDateString(new Date(Date.now() - 86400000));
  const dayLabel = (key: string) => {
    if (key === today) return tr('Hari ini');
    if (key === yesterday) return tr('Kemarin');
    const [y, m, d] = key.split('-').map(Number);
    return tgl(new Date(y, m - 1, d), { weekday: 'long', day: 'numeric', month: 'short' });
  };

  return (
    <div>
      <AppTopBand
        diam="semua"
        bawah={
          <div className="space-y-3">
            {searchOpen && (
              <input
                autoFocus
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={tr('Cari catatan, kategori, rekening...')}
                className="w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-3 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-indigo-500"
              />
            )}

            <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-5 px-5">
              {FILTERS.map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => {
                    lightTap();
                    setFilter(f);
                  }}
                  className={cn(
                    'shrink-0 px-4 py-2 rounded-full text-xs font-black border transition-colors',
                    filter === f
                      ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-transparent'
                      : 'bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-800',
                  )}
                >
                  {tr(f)}
                </button>
              ))}
            </div>
            {tagPref.enabled && tagPref.list.length > 0 && (
              <div className="flex gap-1.5 overflow-x-auto no-scrollbar -mx-5 px-5" aria-label={tr('Filter tag')}>
                {tagPref.list.map((tg) => {
                  const on = tagFilter?.toLowerCase() === tg.name.toLowerCase();
                  return (
                    <button
                      key={tg.name}
                      type="button"
                      aria-pressed={on}
                      onClick={() => {
                        lightTap();
                        setTagFilter(on ? null : tg.name);
                      }}
                      className={cn(
                        'inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 fs-11 font-bold ring-1 transition-colors',
                        on
                          ? tagStyle(tg.color).chip
                          : 'bg-white text-slate-400 ring-slate-200 dark:bg-slate-900 dark:text-slate-500 dark:ring-slate-800',
                      )}
                    >
                      <Hash size={10} strokeWidth={3} /> {tg.name}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        }
        title={tr('Transaksi')}
        actions={
          <button
            type="button"
            onClick={() => {
              lightTap();
              setSearchOpen((v) => !v);
              if (searchOpen) setQuery('');
            }}
            aria-label={searchOpen ? tr('Tutup pencarian') : tr('Cari transaksi')}
            className="w-9 h-9 rounded-full bg-white/15 ring-1 ring-white/25 flex items-center justify-center text-white active:scale-95 transition-transform"
          >
            {searchOpen ? <X size={18} /> : <Search size={18} />}
          </button>
        }
      >
        <div className="mt-4">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              aria-label={tr('Bulan sebelumnya')}
              className="w-9 h-9 rounded-full bg-white/15 ring-1 ring-white/20 flex items-center justify-center active:scale-95 transition-transform"
            >
              <ChevronLeft size={18} />
            </button>
            <p className="text-sm font-black capitalize">{monthLabel}</p>
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              disabled={isCurrentMonth}
              aria-label={tr('Bulan berikutnya')}
              className="w-9 h-9 rounded-full bg-white/15 ring-1 ring-white/20 flex items-center justify-center active:scale-95 transition-transform disabled:opacity-30"
            >
              <ChevronRight size={18} />
            </button>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            {[
              [tr('Masuk'), summary.masuk, 'text-emerald-200'],
              [tr('Keluar'), summary.keluar, 'text-rose-200'],
              [tr('Net'), summary.net, summary.net < 0 ? 'text-rose-200' : 'text-white'],
            ].map(([label, value, cls]) => (
              <div key={label as string} className="rounded-2xl bg-white/10 ring-1 ring-white/15 px-2 py-2.5 min-w-0">
                <p className="fs-10 font-bold text-white/70 uppercase tracking-wider">{label}</p>
                <p
                  className={cn('text-sm font-black tabular-nums truncate', cls as string)}
                  title={formatIDR(value as number)}
                >
                  {compactIDR(value as number)}
                </p>
              </div>
            ))}
          </div>
        </div>
      </AppTopBand>

      <AppSheet className="space-y-5">
        {transactions === null ? (
          <div className="space-y-3 animate-pulse">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-16 rounded-2xl bg-slate-100 dark:bg-slate-800" />
            ))}
          </div>
        ) : groups.length === 0 ? (
          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-10 text-center">
            <Receipt size={26} className="mx-auto text-slate-300 dark:text-slate-600" />
            <p className="mt-3 text-sm font-bold text-slate-600 dark:text-slate-300">
              {query || filter !== 'Semua' || tagFilter ? tr('Tidak ada yang cocok') : tr('Belum ada transaksi di bulan ini')}
            </p>
            <p className="text-xs text-slate-400 mt-1">{tr('Tap tombol + untuk mencatat.')}</p>
          </div>
        ) : (
          <div className="space-y-5">
            {groups.map(([day, items]) => {
              const dayNet = items.reduce((s, t) => {
                const k = txKind(t);
                return k === 'in' ? s + toIdr(t) : k === 'out' ? s - toIdr(t) : s;
              }, 0);
              return (
                <section key={day}>
                  <div className="flex items-center justify-between px-1 mb-2">
                    <h2 className="text-xs font-black text-slate-500 dark:text-slate-400 capitalize">
                      {dayLabel(day)}
                    </h2>
                    {dayNet !== 0 && (
                      <span
                        className={cn(
                          'text-xs font-black tabular-nums',
                          dayNet > 0 ? 'text-emerald-600' : 'text-rose-500',
                        )}
                      >
                        {dayNet > 0 ? '+' : '−'}
                        {formatIDR(Math.abs(dayNet))}
                      </span>
                    )}
                  </div>
                  <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
                    {items.map((t) => {
                      const kind = txKind(t);
                      const incoming = isIncomingTransaction(t);
                      const subtitle =
                        kind === 'transfer'
                          ? `${incoming ? tr('Masuk ke') : tr('Dari')} ${accountName(t.accountId)}`
                          : [kat(t.subCategory || t.category), accountName(t.accountId)].filter(Boolean).join(' · ');
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => {
                            lightTap();
                            setSelected(t);
                          }}
                          className="w-full flex items-center gap-3 px-4 py-3.5 text-left active:bg-slate-50 dark:active:bg-slate-800 transition-colors"
                        >
                          {kind === 'transfer' ? (
                            <span className="app-ikon w-10 h-10 rounded-[14px] flex items-center justify-center shrink-0 bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                              <ArrowLeftRight size={18} />
                            </span>
                          ) : (
                            // Emoji kategori (sama dengan Beranda & Ringkasan web); arah uang dibaca dari warna & tanda nominal.
                            <span
                              aria-hidden
                              className={cn(
                                'app-ikon w-10 h-10 rounded-[14px] flex items-center justify-center shrink-0 fsh-20 dark:bg-slate-800',
                                categoryVisual(t.category, t.type).tile,
                              )}
                            >
                              {categoryVisual(t.category, t.type).emoji}
                            </span>
                          )}
                          <span className="min-w-0 flex-1">
                            <span className="block text-sm font-bold text-slate-900 dark:text-white truncate">
                              {txTitle(t, kat)}
                            </span>
                            <span className="block fs-11 font-medium text-slate-400 dark:text-slate-500 truncate">
                              {subtitle}
                            </span>
                            {t.tags && t.tags.length > 0 && (
                              <span className="mt-1 flex gap-1 overflow-hidden">
                                {t.tags.slice(0, 3).map((n) => (
                                  <span
                                    key={n}
                                    className={cn(
                                      'inline-flex max-w-[96px] items-center gap-0.5 rounded-full px-1.5 py-px fs-10 font-bold ring-1',
                                      tagStyle(colorOf(n)).chip,
                                    )}
                                  >
                                    <Hash size={8} strokeWidth={3} className="shrink-0" />
                                    <span className="truncate">{n}</span>
                                  </span>
                                ))}
                              </span>
                            )}
                          </span>
                          <span
                            className={cn(
                              'text-sm font-black tabular-nums shrink-0',
                              kind === 'in'
                                ? 'text-emerald-600'
                                : kind === 'out'
                                  ? 'text-rose-500'
                                  : 'text-slate-500 dark:text-slate-400',
                            )}
                          >
                            {kind === 'transfer' ? (incoming ? '+' : '−') : kind === 'in' ? '+' : '−'}
                            {formatMoney(t.amount, t.currency || 'IDR')}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </AppSheet>

      <TransactionDetailSheet tx={selected} accounts={accounts} onClose={() => setSelected(null)} />
    </div>
  );
}
