'use client';

import { SharedWalletPanel } from '@/components/shared-wallet/SharedWalletPanel';
import { useTeks } from '@/lib/bahasa/teks';
import { AppJudul } from '@/components/app/AppJudul';

export default function AppDompetBersamaPage() {
  const { tr } = useTeks();
  return (
    <div className="max-w-md mx-auto px-5 pt-8 pb-10 space-y-5">
      <AppJudul judul={tr('Dompet Bersama')} />
      <p className="fs-13 text-slate-500 dark:text-slate-400">{tr('Catat uang keluarga atau patungan bareng — terpisah dari keuangan pribadimu.')}</p>
      <SharedWalletPanel platform="app" />
    </div>
  );
}
