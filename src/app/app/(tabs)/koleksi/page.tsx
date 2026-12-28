'use client';

import { KoleksiView } from '@/components/koleksi/KoleksiView';
import { useTeks } from '@/lib/bahasa/teks';
import { AppJudul } from '@/components/app/AppJudul';

export default function AppKoleksiPage() {
  const { tr } = useTeks();
  return (
    <div className="max-w-md mx-auto px-5 pt-8 pb-8 space-y-5">
      <AppJudul judul={tr('Koleksiku')} />
      <KoleksiView variant="app" />
    </div>
  );
}
