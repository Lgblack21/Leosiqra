'use client';

import { InvestShell } from '@/components/investasi/InvestShell';
import { WebViewFrame } from '@/components/app/WebViewFrame';
import { GlobalModalWrapper } from '@/components/GlobalModalWrapper';
import { ModalProvider } from '@/context/ModalContext';

export default function AppPasarPage() {
  return (
    <WebViewFrame>
      <ModalProvider>
        <div className="min-h-screen bg-slate-50 pt-[env(safe-area-inset-top)]">
          <InvestShell kembali="/app/more" />
        </div>
        <GlobalModalWrapper />
      </ModalProvider>
    </WebViewFrame>
  );
}
