'use client';

import Link from 'next/link';
import { Account } from '@/lib/services/accountService';
import { StaggerList, StaggerItem } from '@/components/app/FadeIn';
import { useBalanceVisibility } from '@/lib/hooks/useBalanceVisibility';
import { AccountLogo } from '@/components/app/AccountLogo';
import { useTeks } from '@/lib/bahasa/teks';

interface WalletListProps {
  accounts: Account[];
}

const formatBalance = (amount: number, currency: string) => {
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

// Kartu wallet statis — belum ada halaman detail wallet.
export function WalletList({ accounts }: WalletListProps) {
  const { tr } = useTeks();
  const [hidden] = useBalanceVisibility();
  return (
    <div>
      <div className="mb-3 flex items-center justify-between px-1">
        <h2 className="text-sm font-black text-slate-900 dark:text-white">{tr('Rekening Saya')}</h2>
        <Link href="/app/wallet" className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
          {tr('Lihat semua')}
        </Link>
      </div>
      <StaggerList className="-mx-5 flex snap-x gap-3 overflow-x-auto px-5 pb-2 pt-0.5 [scrollbar-width:none]">
        {accounts.map((acc) => (
          <StaggerItem key={acc.id} className="shrink-0 snap-start scroll-ml-5">
            <div className="w-40 rounded-3xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-4">
              <AccountLogo account={acc} className="app-ikon h-10 w-10 rounded-[14px] text-slate-400" />
              <p className="text-xs font-bold text-slate-500 dark:text-slate-400 mt-3 truncate">{acc.name}</p>
              <p className="text-sm font-black text-slate-900 dark:text-white mt-0.5 tabular-nums truncate">
                {hidden ? `${acc.currency} ••••` : formatBalance(acc.balance, acc.currency)}
              </p>
            </div>
          </StaggerItem>
        ))}
      </StaggerList>
    </div>
  );
}
