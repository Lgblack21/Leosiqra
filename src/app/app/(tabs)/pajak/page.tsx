'use client';

import { AppJudul } from '@/components/app/AppJudul';
import { WebViewFrame } from '@/components/app/WebViewFrame';
import { PajakCenter } from '@/components/pajak/PajakCenter';
import { useTeks } from '@/lib/bahasa/teks';

export default function AppPajakPage() {
  const { tr } = useTeks();
  return (
    <div className="pt-8">
      <AppJudul judul={tr('Pajak Center')} />
      <WebViewFrame>
        <PajakCenter />
      </WebViewFrame>
    </div>
  );
}
