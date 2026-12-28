'use client';

import { FeedbackPanel } from '@/components/feedback/Feedback';
import { useTeks } from '@/lib/bahasa/teks';
import { AppJudul } from '@/components/app/AppJudul';

export default function AppSaranPage() {
  const { tr } = useTeks();
  return (
    <div className="max-w-md mx-auto px-5 pt-8 pb-10 space-y-5">
      <AppJudul judul={tr('Saran & Kritik')} />
      <p className="fs-13 text-slate-500 dark:text-slate-400">{tr('Bantu kami bikin Leosiqra lebih baik — setiap masukan dibaca langsung.')}</p>
      <FeedbackPanel platform="app" />
    </div>
  );
}
