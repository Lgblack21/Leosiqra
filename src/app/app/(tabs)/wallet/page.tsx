'use client';

import { useEffect, useState } from 'react';
import { AccountLogo } from '@/components/app/AccountLogo';
import { Plus, Wallet as WalletIcon, Eye, EyeOff, ChevronRight, CheckCircle2 } from 'lucide-react';
import { accountService, Account } from '@/lib/services/accountService';
import { subscribeToCollectionChanges } from '@/lib/cf-firestore';
import { auth } from '@/lib/cf-client';
import { exchangeRateService, ExchangeRates } from '@/lib/services/exchangeRateService';
import { AddWalletSheet } from '@/components/app/wallet/AddWalletSheet';
import { AdjustBalanceSheet } from '@/components/app/wallet/AdjustBalanceSheet';
import { isCreditAccountType } from '@/lib/creditCard';
import { AppTopBand, AppSheet } from '@/components/app/AppTopBand';
import { StaggerList, StaggerItem } from '@/components/app/FadeIn';
import { AnimatedNumber } from '@/components/app/AnimatedNumber';
import { useBalanceVisibility } from '@/lib/hooks/useBalanceVisibility';
import { lightTap } from '@/lib/haptics';
import { TeksBebas, useTeks, type Teks } from '@/lib/bahasa/teks';

const GROUPS = [
  { key: 'Cash', label: 'Tunai' },
  { key: 'Bank Account', label: 'Bank' },
  { key: 'E-Wallet', label: 'E-wallet' },
  { key: 'Lainnya', label: 'Lainnya' },
] as const;

const JENIS: Record<string, Teks> = {
  Cash: 'Tunai',
  'Bank Account': 'Rekening bank',
  'E-Wallet': 'E-wallet',
  'Credit Card': 'Kartu Kredit',
  'Investment Account': 'Rekening investasi',
};

const formatAmount = (amount: number, currency: string) => {
  try {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: currency || 'IDR',
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${currency} ${amount}`;
  }
};

const formatIDR = (n: number) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(n);

const canAdjust = (a: Account) => Boolean(a.id) && !isCreditAccountType(a.type);

export default function WalletPage() {
  const { tr, trBebas, kat } = useTeks();
  const [accounts, setAccounts] = useState<Account[]>(() => accountService.cachedUserAccounts() ?? []);
  const [fxRates, setFxRates] = useState<ExchangeRates>({});
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [hidden, toggleHidden] = useBalanceVisibility();
  const [adjustId, setAdjustId] = useState<string | null>(null);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(''), 4000);
    return () => clearTimeout(t);
  }, [notice]);

  useEffect(() => {
    const load = () =>
      accountService
        .getUserAccounts(auth.currentUser?.uid ?? '')
        .then(setAccounts)
        .catch(() => setAccounts([]));
    load();
    return subscribeToCollectionChanges('accounts', load);
  }, []);

  useEffect(() => {
    exchangeRateService
      .getLatestRates()
      .then(setFxRates)
      .catch(() => {});
  }, []);

  const totalBalance = accounts.reduce(
    (sum, acc) => sum + exchangeRateService.convert(acc.balance, acc.currency || 'IDR', 'IDR', fxRates),
    0,
  );

  const knownTypes = new Set<string>(['Cash', 'Bank Account', 'E-Wallet']);
  const grouped = GROUPS.map((g) => ({
    ...g,
    accounts:
      g.key === 'Lainnya' ? accounts.filter((a) => !knownTypes.has(a.type)) : accounts.filter((a) => a.type === g.key),
  })).filter((g) => g.accounts.length > 0);

  return (
    <div>
      <AppTopBand
        diam="semua"
        title={tr('Rekening')}
        actions={
          <button
            type="button"
            onClick={() => setIsAddOpen(true)}
            aria-label={tr('Tambah rekening')}
            className="flex h-9 items-center gap-1.5 rounded-full bg-white/15 px-3.5 fs-12 font-black text-white ring-1 ring-white/25 active:scale-95 transition-transform"
          >
            <Plus size={16} /> {tr('Rekening')}
          </button>
        }
      >
        <div className="mt-4 rounded-3xl bg-white/10 p-5 ring-1 ring-white/15">
          <div className="flex items-center gap-2">
            <p className="text-xs font-bold text-white/75 uppercase tracking-widest">{tr('Total Saldo')}</p>
            <button
              type="button"
              onClick={() => {
                lightTap();
                toggleHidden();
              }}
              className="text-white/75 p-0.5"
              aria-label={hidden ? tr('Tampilkan saldo') : tr('Sembunyikan saldo')}
            >
              {hidden ? <EyeOff size={14} /> : <Eye size={14} />}
            </button>
          </div>
          <p className="text-3xl font-black mt-1 tabular-nums">
            {hidden ? tr('Rp ••••••••') : <AnimatedNumber value={totalBalance} format={formatIDR} />}
          </p>
          <p className="mt-3 inline-flex rounded-full bg-white/15 px-2.5 py-1 fs-11 font-bold text-white/90 ring-1 ring-white/20">
            {tr('{n} rekening', { n: accounts.length })} &middot; {tr('dihitung dalam rupiah')}
          </p>
        </div>
      </AppTopBand>

      <AppSheet className="space-y-6 pb-8">
        {accounts.length === 0 ? (
          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-8 text-center">
            <WalletIcon size={24} className="mx-auto text-slate-300 dark:text-slate-600" />
            <p className="text-xs font-medium text-slate-400 dark:text-slate-500 mt-2">{tr('Belum ada rekening.')}</p>
          </div>
        ) : (
          grouped.map((group) => (
            <div key={group.key}>
              <h2 className="fs-10 font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-2 px-1">
                {group.key === 'Lainnya' ? kat('Lainnya') : tr(group.label)}
              </h2>
              <StaggerList className="overflow-hidden rounded-3xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
                {group.accounts.map((acc) => (
                  <StaggerItem key={acc.id}>
                    <button
                      type="button"
                      disabled={!canAdjust(acc)}
                      onClick={() => {
                        lightTap();
                        setAdjustId(acc.id ?? null);
                      }}
                      className="w-full text-left flex items-center gap-3 px-4 py-3.5 transition-colors active:bg-slate-50 disabled:active:bg-transparent dark:active:bg-slate-800/60"
                    >
                      <AccountLogo account={acc} className="app-ikon h-10 w-10 rounded-[14px] text-slate-400" />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold text-slate-900 dark:text-white truncate">{acc.name}</p>
                        <p className="fs-11 font-medium text-slate-400 dark:text-slate-500">
                          {JENIS[acc.type] ? tr(JENIS[acc.type]) : trBebas(acc.type)} &middot; {acc.currency}
                        </p>
                      </div>
                      <p className="text-sm font-black text-slate-900 dark:text-white tabular-nums shrink-0">
                        {hidden ? `${acc.currency} ••••` : formatAmount(acc.balance, acc.currency)}
                      </p>
                      {canAdjust(acc) && (
                        <ChevronRight size={16} className="-mr-1 shrink-0 text-slate-300 dark:text-slate-600" />
                      )}
                    </button>
                  </StaggerItem>
                ))}
              </StaggerList>
            </div>
          ))
        )}

        {notice && (
          <div className="fixed inset-x-5 bottom-[calc(env(safe-area-inset-bottom)+7.5rem)] z-40 mx-auto max-w-md flex items-center gap-2 rounded-2xl bg-slate-900 px-4 py-3 text-xs font-bold text-white shadow-lg">
            <CheckCircle2 size={16} className="shrink-0 text-emerald-400" />
            <span><TeksBebas isi={notice} /></span>
          </div>
        )}
      </AppSheet>

      <AddWalletSheet isOpen={isAddOpen} onClose={() => setIsAddOpen(false)} />
      <AdjustBalanceSheet
        account={accounts.find((a) => a.id === adjustId) ?? null}
        onClose={() => setAdjustId(null)}
        onDone={setNotice}
      />
    </div>
  );
}
