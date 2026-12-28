'use client';

import { useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Landmark } from 'lucide-react';
import type { Account } from '@/lib/services/accountService';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { CardFace } from '@/components/rekening/CardFace';
import { matchIndonesianInstitutionLogo } from '@/lib/indonesianBanks';
import { computeCreditUsage, isCreditAccountType } from '@/lib/creditCard';
import { JENIS_REKENING } from '@/lib/jenisRekening';
import { warnaKartuBank } from '@/lib/warnaBank';
import { useBalanceVisibility } from '@/lib/hooks/useBalanceVisibility';
import { useTotalSaldo } from '@/lib/hooks/useTotalSaldo';
import { auth } from '@/lib/cf-client';
import { formatIDR, formatMoney } from '@/lib/utils';
import { lightTap } from '@/lib/haptics';
import { useTeks } from '@/lib/bahasa/teks';

const STRIP = 58;

interface Props {
  isOpen: boolean;
  accounts: Account[];
  onClose: () => void;
}

export function KartuRekeningSheet({ isOpen, accounts, onClose }: Props) {
  const { tr, trBebas } = useTeks();
  const [hidden] = useBalanceVisibility();
  const total = useTotalSaldo(accounts);
  const [dipilih, setDipilih] = useState<string | null>(null);
  const terakhir = accounts.length - 1;
  const holder = auth.currentUser?.displayName || undefined;

  return (
    <BottomSheet isOpen={isOpen} onClose={onClose} title={tr('Rekening Saya')}>
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="fs-11 font-bold text-slate-400">{tr('Total saldo')}</p>
          <p className="truncate text-2xl font-black tabular-nums text-slate-900 dark:text-white">
            {hidden ? 'Rp ••••••••' : formatIDR(total)}
          </p>
        </div>
        <p className="shrink-0 pb-1 fs-11 font-bold text-slate-400">{tr('{n} rekening', { n: accounts.length })}</p>
      </div>

      <div className="mx-auto mt-4 w-full max-w-[360px]">
        <div className="@container">
          {accounts.map((acc, i) => {
            const kredit = isCreditAccountType(acc.type);
            const terbuka = i === terakhir || acc.id === dipilih;
            const nominal = hidden
              ? `${acc.currency} ••••`
              : formatMoney(kredit ? computeCreditUsage(acc).used : acc.balance, acc.currency || 'IDR');
            const jenis = JENIS_REKENING[acc.type] ? tr(JENIS_REKENING[acc.type]) : trBebas(acc.type);
            const sebelumnyaTerbuka = i > 0 && accounts[i - 1].id === dipilih;
            return (
              <motion.button
                key={acc.id}
                type="button"
                initial={{ opacity: 0, y: 40 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ type: 'spring', stiffness: 320, damping: 32, delay: Math.min(i, 8) * 0.04 }}
                onClick={() => {
                  lightTap();
                  setDipilih((v) => (v === acc.id ? null : (acc.id ?? null)));
                }}
                aria-label={`${acc.name}, ${nominal}`}
                aria-expanded={terbuka}
                className="relative block w-full rounded-[20px] text-left shadow-[0_-10px_24px_-14px_rgba(15,23,42,0.55)] transition-[margin] duration-300 ease-out"
                style={
                  i === 0 ? undefined : { marginTop: sebelumnyaTerbuka ? '10px' : `calc(${STRIP}px - 100cqw / 1.586)` }
                }
              >
                <CardFace
                  name={acc.name}
                  type={acc.type}
                  logoUrl={acc.logoUrl || matchIndonesianInstitutionLogo(acc.name, acc.type) || undefined}
                  color={acc.cardColor}
                  background={acc.cardColor ? undefined : warnaKartuBank(acc.name, acc.type)}
                  digits={`•••• •••• •••• ${acc.cardLast4 || '••••'}`}
                  network={acc.cardNetwork}
                  holder={holder}
                  chip={terbuka ? jenis : nominal}
                  amountLabel={kredit ? tr('Terpakai') : tr('Saldo')}
                  amount={nominal}
                />
              </motion.button>
            );
          })}
        </div>
        {accounts.length > 1 && (
          <p className="mt-3 text-center fs-12 text-slate-400">{tr('Ketuk kartu untuk membukanya')}</p>
        )}
      </div>

      <Link
        href="/app/wallet"
        onClick={() => {
          lightTap();
          onClose();
        }}
        className="mt-4 flex items-center justify-center gap-2 rounded-2xl bg-slate-100 py-3.5 text-sm font-black text-slate-900 dark:bg-slate-800 dark:text-white"
      >
        <Landmark size={16} /> {tr('Semua rekening')}
      </Link>
    </BottomSheet>
  );
}
