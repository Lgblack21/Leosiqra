'use client';

import { AccountSection } from '@/components/settings/AccountSettingsViews';
import { WebViewFrame } from '@/components/app/WebViewFrame';
import { useTeks } from '@/lib/bahasa/teks';
import { AppJudul } from '@/components/app/AppJudul';

export default function AppKeamananPage() {
  const { tr } = useTeks();
  return (
    <div className="mx-auto max-w-md space-y-5 px-5 pb-10 pt-8">
      <AppJudul judul={tr('Keamanan akun')} />
      <WebViewFrame>
        <AccountSection view="keamanan" />
      </WebViewFrame>
    </div>
  );
}
