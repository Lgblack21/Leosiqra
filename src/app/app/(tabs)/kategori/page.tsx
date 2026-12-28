'use client';

import { useState } from 'react';
import { lightTap } from '@/lib/haptics';
import { KategoriSection } from '@/components/settings/CategoryBudgetViews';
import { WebViewFrame } from '@/components/app/WebViewFrame';
import { useTeks, type Teks } from '@/lib/bahasa/teks';
import { AppJudul } from '@/components/app/AppJudul';

type View = 'kategori' | 'kategori-detail' | 'kategori-baru';
const TITLE: Record<View, Teks> = {
  kategori: 'Kategori',
  'kategori-detail': 'Detail kategori',
  'kategori-baru': 'Kategori baru',
};

export default function AppKategoriPage() {
  const { tr } = useTeks();
  const [stack, setStack] = useState<View[]>(['kategori']);
  const view = stack[stack.length - 1];
  const go = (v: View) => {
    lightTap();
    setStack((s) => (v === 'kategori' ? ['kategori'] : [...s.filter((x) => x !== v), v]));
    window.scrollTo({ top: 0 });
  };
  const back = () => setStack((s) => s.slice(0, -1));
  return (
    <div className="mx-auto max-w-md space-y-5 px-5 pb-10 pt-8">
      <AppJudul judul={tr(TITLE[view])} kembali={stack.length > 1 ? back : undefined} />
      <WebViewFrame>
        <KategoriSection view={view} go={go} />
      </WebViewFrame>
    </div>
  );
}
