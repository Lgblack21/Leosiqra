'use client';

import { PembayaranView } from '@/components/paket/PembayaranView';
import { useTeks } from '@/lib/bahasa/teks';
import { AppJudul } from '@/components/app/AppJudul';

export default function AppPaketPage() {
  const { tr } = useTeks();
  return (
    <div className="mx-auto max-w-md space-y-4 px-5 pb-10 pt-8">
      <AppJudul judul={tr('Paket')} />
      <PembayaranView sempit />
    </div>
  );
}
