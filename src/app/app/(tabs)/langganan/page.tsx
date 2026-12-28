'use client';

import Link from 'next/link';
import { ChevronLeft } from 'lucide-react';
import { FadeIn } from '@/components/app/FadeIn';
import { LanggananView } from '@/components/langganan/LanggananView';
import { useTeks } from '@/lib/bahasa/teks';

export default function AppLanggananPage() {
  const { tr } = useTeks();
  return (
    <div className="max-w-md mx-auto px-5 pt-8 pb-8 space-y-5">
      <FadeIn className="flex items-center gap-2">
        <Link
          href="/app/more"
          aria-label={tr('Kembali')}
          className="w-9 h-9 -ml-2 rounded-full flex items-center justify-center text-slate-500"
        >
          <ChevronLeft size={20} />
        </Link>
        <h1 className="text-xl font-black text-slate-900 dark:text-white">{tr('Langgananku')}</h1>
      </FadeIn>
      <LanggananView variant="app" />
    </div>
  );
}
