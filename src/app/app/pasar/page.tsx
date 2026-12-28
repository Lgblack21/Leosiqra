'use client';

import { InvestShell } from '@/components/investasi/InvestShell';
import { WebViewFrame } from '@/components/app/WebViewFrame';

export default function AppPasarPage() {
  return (
    <WebViewFrame>
      <div className="min-h-screen bg-slate-50 pt-[env(safe-area-inset-top)]">
        <InvestShell kembali="/app/more" />
      </div>
    </WebViewFrame>
  );
}
