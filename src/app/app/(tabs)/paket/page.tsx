'use client';

import { ArrowLeft } from 'lucide-react';
import { lightTap } from '@/lib/haptics';
import { PembayaranView } from '@/components/paket/PembayaranView';
import { useTeks } from '@/lib/bahasa/teks';

// Paket langganan & top up LSQ versi HP — komponen sama dengan /pembayaran di web.
export default function AppPaketPage() {
  const { tr } = useTeks();
  return (
    <div className="mx-auto max-w-md space-y-4 px-5 pb-10 pt-8">
      <button
        type="button"
        onClick={() => {
          lightTap();
          window.history.back();
        }}
        aria-label={tr('Kembali')}
        className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200"
      >
        <ArrowLeft size={18} />
      </button>
      <PembayaranView sempit />
    </div>
  );
}
