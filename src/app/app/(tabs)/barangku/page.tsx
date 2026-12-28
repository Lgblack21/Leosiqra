'use client';

import { BarangkuView } from '@/components/barangku/BarangkuView';
import { useTeks } from '@/lib/bahasa/teks';
import { AppJudul } from '@/components/app/AppJudul';

export default function AppBarangkuPage() {
  const { tr } = useTeks();
  return (
    <div className="max-w-md mx-auto px-5 pt-8 pb-8 space-y-5">
      <AppJudul judul={tr('Barangku')} />
      <BarangkuView variant="app" />
    </div>
  );
}
