'use client';

import { ArrowLeft } from 'lucide-react';
import { lightTap } from '@/lib/haptics';
import { FadeIn } from '@/components/app/FadeIn';
import { AccountSection } from '@/components/settings/AccountSettingsViews';
import { WebViewFrame } from '@/components/app/WebViewFrame';
import { useTeks } from '@/lib/bahasa/teks';

// Keamanan akun versi HP (kata sandi, verifikasi 2 langkah, sesi login) — komponen
// sama dengan Pengaturan › Privasi & keamanan di web, tanpa pindah ke versi web.
export default function AppKeamananPage() {
  const { tr } = useTeks();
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
          <h1 className="text-xl font-black text-slate-900 dark:text-white">{tr('Keamanan akun')}</h1>
        </div>
      </FadeIn>
      <WebViewFrame>
        <AccountSection view="keamanan" />
      </WebViewFrame>
    </div>
  );
}
