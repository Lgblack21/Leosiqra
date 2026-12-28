'use client';

import { EmoneyScanner } from '@/components/emoney/EmoneyScanner';
import { useTeks } from '@/lib/bahasa/teks';
import { AppJudul } from '@/components/app/AppJudul';

export default function AppEmoneyPage() {
  const { tr } = useTeks();
  return (
    <div className="max-w-md mx-auto px-5 pt-8 pb-10 space-y-5">
      <AppJudul judul={tr('Kartu e-money')} />
      <p className="fs-13 text-slate-500 dark:text-slate-400">{tr('Baca saldo Mandiri e-money & BNI TapCash lewat NFC, lalu samakan dengan rekeningmu.')}</p>
      <EmoneyScanner />
    </div>
  );
}
