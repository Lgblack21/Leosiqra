'use client';

import { LadangView } from '@/components/ladang/LadangView';
import { useTeks } from '@/lib/bahasa/teks';
import { AppJudul } from '@/components/app/AppJudul';

export default function AppLadangPage() {
  const { tr } = useTeks();
  return (
    <div className="max-w-md mx-auto px-5 pt-8 pb-8 space-y-5">
      <AppJudul judul={tr('Ladangku')} />
      <LadangView variant="app" />
    </div>
  );
}
