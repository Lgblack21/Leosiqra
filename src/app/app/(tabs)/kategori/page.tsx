'use client';

import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { lightTap } from '@/lib/haptics';
import { FadeIn } from '@/components/app/FadeIn';
import { KategoriSection } from '@/components/settings/CategoryBudgetViews';
import { WebViewFrame } from '@/components/app/WebViewFrame';
import { useTeks, type Teks } from '@/lib/bahasa/teks';

// Kategori & anggaran versi HP — komponen sama dengan Pengaturan › Kategori di web,
// jadi tambah/ubah/hapus kategori, subkategori, ikon & anggaran selalu sama di kedua UI.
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
    // Balik ke daftar = buang tumpukan, bukan menambah langkah.
    setStack((s) => (v === 'kategori' ? ['kategori'] : [...s.filter((x) => x !== v), v]));
    window.scrollTo({ top: 0 });
  };
  const back = () => {
    lightTap();
    if (stack.length > 1) setStack((s) => s.slice(0, -1));
    else window.history.back();
  };
  return (
    <div className="mx-auto max-w-md space-y-5 px-5 pb-10 pt-8">
      <FadeIn>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={back}
            aria-label={tr('Kembali')}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <ArrowLeft size={18} />
          </button>
          <h1 className="text-xl font-black text-slate-900 dark:text-white">{tr(TITLE[view])}</h1>
        </div>
      </FadeIn>
      <WebViewFrame>
        <KategoriSection view={view} go={go} />
      </WebViewFrame>
    </div>
  );
}
