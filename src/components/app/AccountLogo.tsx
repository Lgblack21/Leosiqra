'use client';

import { LogoImage } from '@/components/ui/LogoImage';
import { matchIndonesianInstitutionLogo } from '@/lib/indonesianBanks';
import { EXTERNAL_WALLET_ID } from '@/lib/services/transferService';
import type { Account } from '@/lib/services/accountService';
import { cn } from '@/lib/utils';

// Logo bank/e-wallet rekening (logo tersimpan → tebakan dari nama → emoji jenis).
// Dipakai lembar Catat transaksi, Beranda & Aset di /app.
const ACCOUNT_EMOJI: Record<string, string> = { 'E-Wallet': '📱', Cash: '💵', 'Credit Card': '💳', Investment: '📈' };

export function AccountLogo({ account, className }: { account: Account; className?: string }) {
  const external = account.id === EXTERNAL_WALLET_ID;
  const emoji = external ? '👛' : (ACCOUNT_EMOJI[account.type] ?? '🏦');
  const logo = external
    ? undefined
    : account.logoUrl || matchIndonesianInstitutionLogo(account.name, account.type) || undefined;
  return (
    <span
      className={cn(
        'flex shrink-0 items-center justify-center overflow-hidden bg-white fs-16 dark:bg-slate-700',
        className,
      )}
    >
      {logo ? (
        <LogoImage
          src={logo}
          alt={account.name}
          fallbackText={account.name.slice(0, 3).toUpperCase()}
          fallbackIcon={
            <span aria-hidden className="flex h-full w-full items-center justify-center bg-white dark:bg-slate-700">
              {emoji}
            </span>
          }
          className="h-full w-full object-contain p-[12%]"
        />
      ) : (
        <span aria-hidden>{emoji}</span>
      )}
    </span>
  );
}
