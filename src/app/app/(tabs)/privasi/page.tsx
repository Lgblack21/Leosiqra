'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { WebViewFrame } from '@/components/app/WebViewFrame';
import { PusatPrivasi } from '@/components/privasi/PusatPrivasi';
import { PermissionsView } from '@/components/settings/PrivacyViews';
import { HapusAkunButton } from '@/components/settings/HapusAkun';
import { useTeks } from '@/lib/bahasa/teks';
import { useTeksPrivasi } from '@/lib/legal/teksPrivasi';
import { AppJudul } from '@/components/app/AppJudul';

export default function AppPrivasiPage() {
  const { tr } = useTeks();
  const tp = useTeksPrivasi();
  const router = useRouter();
  const [izin, setIzin] = useState(false);
  return (
    <div className="mx-auto max-w-md space-y-5 px-5 pb-10 pt-8">
      <AppJudul judul={izin ? tp('perangkat') : tr('Privasi & keamanan')} kembali={izin ? () => setIzin(false) : undefined} />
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
