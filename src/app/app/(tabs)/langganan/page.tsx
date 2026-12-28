'use client';

import { LanggananView } from '@/components/langganan/LanggananView';
import { useTeks } from '@/lib/bahasa/teks';
import { AppJudul } from '@/components/app/AppJudul';

export default function AppLanggananPage() {
  const { tr } = useTeks();
  return (
    <div className="max-w-md mx-auto px-5 pt-8 pb-8 space-y-5">
      <AppJudul judul={tr('Langgananku')} />
      <LanggananView variant="app" />
    </div>
  );
}
