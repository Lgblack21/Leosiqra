'use client';

import { useRouter } from 'next/navigation';
import { NotificationReaderView } from '@/components/settings/NotificationReaderView';
import { WebViewFrame } from '@/components/app/WebViewFrame';
import { useTeks } from '@/lib/bahasa/teks';
import { AppJudul } from '@/components/app/AppJudul';

export default function AppCatatOtomatisPage() {
  const { tr } = useTeks();
  const router = useRouter();
  return (
    <div className="mx-auto max-w-md space-y-5 px-5 pb-10 pt-8">
      <AppJudul judul={tr('Notifikasi & email bank')} />
      <WebViewFrame>
        <NotificationReaderView
          openShortcut={() => router.push('/dashboard?pengaturan=shortcut')}
          openHref={(h) => router.push(h)}
        />
      </WebViewFrame>
    </div>
  );
}
