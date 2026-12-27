'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { lightTap } from '@/lib/haptics';
import { FadeIn } from '@/components/app/FadeIn';
import { WebViewFrame } from '@/components/app/WebViewFrame';
import { PusatPrivasi } from '@/components/privasi/PusatPrivasi';
import { PermissionsView } from '@/components/settings/PrivacyViews';
import { HapusAkunButton } from '@/components/settings/HapusAkun';
import { useTeks } from '@/lib/bahasa/teks';
import { useTeksPrivasi } from '@/lib/legal/teksPrivasi';

// Pusat Privasi versi HP. Komponennya sama dengan Pengaturan › Privasi & keamanan di web.
export default function AppPrivasiPage() {
  const { tr } = useTeks();
  const tp = useTeksPrivasi();
  const router = useRouter();
  const [izin, setIzin] = useState(false);
  return (
    <div className="mx-auto max-w-md space-y-5 px-5 pb-10 pt-8">
      <FadeIn>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              lightTap();
              if (izin) setIzin(false);
              else window.history.back();
            }}
            aria-label={tr('Kembali')}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <ArrowLeft size={18} />
          </button>
          <h1 className="text-xl font-black text-slate-900 dark:text-white">{izin ? tp('perangkat') : tr('Privasi & keamanan')}</h1>
        </div>
      </FadeIn>
      <WebViewFrame>
        {izin ? (
          <PermissionsView openNotifications={() => router.push('/app/profile')} />
        ) : (
          <div className="space-y-6">
            <PusatPrivasi
              bukaSumber={() => router.push('/app/catat-otomatis')}
              bukaIzinPerangkat={() => setIzin(true)}
              bukaEkspor={() => router.push('/app/profile')}
            />
            <HapusAkunButton afterPath="/masuk" />
          </div>
        )}
      </WebViewFrame>
    </div>
  );
}
