'use client';

import { KabarSyarat } from '@/components/privasi/KabarSyarat';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { accountService, Account } from '@/lib/services/accountService';
import { transactionService, Transaction } from '@/lib/services/transactionService';
import { subscribeToCollectionChanges } from '@/lib/cf-firestore';
import { auth } from '@/lib/cf-client';
import { BalanceCard } from '@/components/app/home/BalanceCard';
import { KartuRekeningSheet } from '@/components/app/home/KartuRekeningSheet';
import { HariIniSheet } from '@/components/app/home/HariIniSheet';
import { TransactionDetailSheet } from '@/components/app/transactions/TransactionDetailSheet';
import type { JenisHarian } from '@/components/app/transactions/txDisplay';
import { WalletList } from '@/components/app/home/WalletList';
import { RecentTransactions } from '@/components/app/home/RecentTransactions';
import { MainMenu } from '@/components/app/home/MainMenu';
import { CashflowCard } from '@/components/app/home/CashflowCard';
import { KursCard } from '@/components/app/home/KursCard';
import { PromoBanners } from '@/components/app/home/Promo';
import { AppTopBand, AppSheet } from '@/components/app/AppTopBand';
import { AppHealthScore } from '@/components/app/home/AppHealthScore';
import { LevelBadge } from '@/components/app/home/LevelBadge';
import { NotificationButton } from '@/components/app/home/NotificationButton';
import { WeeklyInsights } from '@/components/WeeklyInsights';
import { SecurityNudge } from '@/components/SecurityNudge';
import { InboxButton } from '@/components/InboxButton';
import { FadeIn, StaggerList, StaggerItem } from '@/components/app/FadeIn';
import { LeoMascot } from '@/components/mascot/LeoMascot';
import { useLeoPrefs } from '@/lib/useLeoPrefs';
import { currentHoliday } from '@/lib/season';
import { useBalanceVisibility } from '@/lib/hooks/useBalanceVisibility';
import { LogoTulisan } from '@/components/brand/LogoTulisan';
import { useTeks } from '@/lib/bahasa/teks';

export default function AppHomePage() {
  const { tr } = useTeks();
  const router = useRouter();
  const [accounts, setAccounts] = useState<Account[] | null>(() => accountService.cachedUserAccounts() ?? null);
  const [transactions, setTransactions] = useState<Transaction[]>(() => transactionService.cachedUserTransactions() ?? []);
  const [saldoBuka, setSaldoBuka] = useState(false);
  const [harianBuka, setHarianBuka] = useState(false);
  const [jenisHarian, setJenisHarian] = useState<JenisHarian>('pemasukan');
  const [detail, setDetail] = useState<Transaction | null>(null);
  const leo = useLeoPrefs();
  const [hidden] = useBalanceVisibility();
  const [today, setToday] = useState<Date | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setToday(new Date());
  }, []);
  const hour = today?.getHours();
  const greeting =
    hour === undefined
      ? tr('Halo,')
      : hour < 4 || hour >= 18
        ? tr('Selamat malam,')
        : hour < 11
          ? tr('Selamat pagi,')
          : hour < 15
            ? tr('Selamat siang,')
            : tr('Selamat sore,');
  const season = today && leo.seasonal ? (currentHoliday(today)?.season ?? null) : null;

  useEffect(() => {
    const uid = auth.currentUser?.uid ?? '';

    const loadAccounts = () =>
      accountService
        .getUserAccounts(uid)
        .then(setAccounts)
        .catch(() => setAccounts([]));
    const loadTransactions = () =>
      transactionService
        .getUserTransactions(uid)
        .then(setTransactions)
        .catch(() => setTransactions([]));

    loadAccounts();
    loadTransactions();

    const unsubAcc = subscribeToCollectionChanges('accounts', loadAccounts);
    const unsubTrx = subscribeToCollectionChanges('transactions', loadTransactions);
    return () => {
      unsubAcc();
      unsubTrx();
    };
  }, []);

  useEffect(() => {
    if (accounts !== null && accounts.length === 0) {
      router.replace('/app/onboarding');
    }
  }, [accounts, router]);

  const name = auth.currentUser?.displayName || tr('Pengguna');
  const bandTitle = (
    <div className="flex min-w-0 items-center gap-2">
      {leo.showMascot && (
        <LeoMascot size={34} mood={hidden ? 'hide' : 'idle'} season={season} className="shrink-0" />
      )}
      <LogoTulisan tinggi={25} putih className="max-[350px]:!h-[18px] max-[350px]:!w-[67px]" />
    </div>
  );
  const bandActions = (
    <>
      <LevelBadge />
      <InboxButton variant="app" />
      <NotificationButton />
    </>
  );
  const greet = (
    <p className="mt-4 truncate text-[13px] font-semibold text-white/80">
      {greeting} <span className="font-black uppercase tracking-wide text-white">{name}</span>
    </p>
  );

  if (accounts === null) {
    return (
      <div aria-busy="true">
        <AppTopBand title={bandTitle} actions={bandActions} diam="judul">
          {greet}
          <div className="mt-3 overflow-hidden rounded-3xl bg-white/10 ring-1 ring-white/15">
            <div className="app-kerangka h-[164px]" />
            <div className="h-[112px] bg-white dark:bg-slate-900" />
          </div>
        </AppTopBand>
        <AppSheet className="space-y-6">
          <div>
            <div className="app-kerangka mb-3 h-4 w-28 rounded-full" />
            <div className="grid grid-cols-4 gap-y-4 rounded-3xl bg-white px-2 py-4 dark:bg-slate-900">
              {Array.from({ length: 8 }, (_, i) => (
                <div key={i} className="flex flex-col items-center gap-2">
                  <div className="app-kerangka h-[52px] w-[52px] rounded-[18px]" />
                  <div className="app-kerangka h-2.5 w-12 rounded-full" />
                </div>
              ))}
            </div>
          </div>
          <div className="app-kerangka h-[140px] rounded-3xl" />
        </AppSheet>
      </div>
    );
  }

  if (accounts.length === 0) {
    return null;
  }

  return (
    <div>
      <AppTopBand title={bandTitle} actions={bandActions} diam="judul">
        {greet}
        <FadeIn className="mt-3">
          <BalanceCard
            accounts={accounts}
            transactions={transactions}
            onSaldo={() => setSaldoBuka(true)}
            onHarian={(jenis) => {
              setJenisHarian(jenis);
              setHarianBuka(true);
            }}
          />
        </FadeIn>
      </AppTopBand>

      <AppSheet>
        <KabarSyarat className="mb-6" />
        <StaggerList className="space-y-6">
          <StaggerItem>
            <MainMenu />
          </StaggerItem>
          <StaggerItem>
            <PromoBanners />
          </StaggerItem>
          <StaggerItem className="empty:hidden">
            <SecurityNudge />
          </StaggerItem>
          <StaggerItem>
            <h2 className="mb-3 px-1 text-sm font-black text-slate-900 dark:text-white">{tr('Catatan keuangan')}</h2>
            <CashflowCard transactions={transactions} />
          </StaggerItem>
          <StaggerItem>
            <WalletList accounts={accounts} />
          </StaggerItem>
          <StaggerItem className="empty:hidden">
            <WeeklyInsights target="app" />
          </StaggerItem>
          <StaggerItem className="empty:hidden">
            <AppHealthScore accounts={accounts} transactions={transactions} />
          </StaggerItem>
          <StaggerItem>
            <RecentTransactions transactions={transactions} />
          </StaggerItem>
          <StaggerItem>
            <KursCard />
          </StaggerItem>
        </StaggerList>
      </AppSheet>

      <KartuRekeningSheet isOpen={saldoBuka} accounts={accounts} onClose={() => setSaldoBuka(false)} />
      <HariIniSheet
        isOpen={harianBuka}
        jenis={jenisHarian}
        transactions={transactions}
        accounts={accounts}
        onClose={() => setHarianBuka(false)}
        onPilih={(tx) => {
          setHarianBuka(false);
          setDetail(tx);
        }}
      />
      <TransactionDetailSheet tx={detail} accounts={accounts} onClose={() => setDetail(null)} />
    </div>
  );
}
