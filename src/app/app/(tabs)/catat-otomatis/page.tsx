'use client';

import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { lightTap } from '@/lib/haptics';
import { FadeIn } from '@/components/app/FadeIn';
import { NotificationReaderView } from '@/components/settings/NotificationReaderView';
import { WebViewFrame } from '@/components/app/WebViewFrame';
import { useTeks } from '@/lib/bahasa/teks';

// Pembaca Notifikasi versi HP — komponen sama dengan Pengaturan › Pembaca Notifikasi di web:
// pilih sumber catatan otomatis (notifikasi HP, email bank, atau dua-duanya).
export default function AppCatatOtomatisPage() {
  const { tr } = useTeks();
  const router = useRouter();
  return (
    <div className="mx-auto max-w-md space-y-5 px-5 pb-10 pt-8">
      <FadeIn>
        <div className="flex items-center gap-3">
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
          <h1 className="text-xl font-black text-slate-900 dark:text-white">{tr('Pembaca Notifikasi')}</h1>
        </div>
      </FadeIn>
      <WebViewFrame>
        <NotificationReaderView
          openShortcut={() => router.push('/dashboard?pengaturan=shortcut')}
          openHref={(h) => router.push(h)}
        />
      </WebViewFrame>
    </div>
  );
}
