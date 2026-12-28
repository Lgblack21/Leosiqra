'use client';

import { FadeIn } from '@/components/app/FadeIn';
import { SharedWalletPanel } from '@/components/shared-wallet/SharedWalletPanel';
import { useTeks } from '@/lib/bahasa/teks';

export default function AppDompetBersamaPage() {
  const { tr } = useTeks();
  return (
    <div className="max-w-md mx-auto px-5 pt-8 pb-10 space-y-5">
      <FadeIn>
        <h1 className="text-xl font-black text-slate-900 dark:text-white">{tr('Dompet Bersama')}</h1>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          {tr('Catat uang keluarga atau patungan bareng — terpisah dari keuangan pribadimu.')}
        </p>
      </FadeIn>
      <SharedWalletPanel platform="app" />
    </div>
  );
}
