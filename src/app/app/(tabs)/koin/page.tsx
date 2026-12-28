'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { lightTap } from '@/lib/haptics';
import { FeedbackProvider } from '@/components/ui/Feedback';
import { CoinSection, type CoinView } from '@/components/settings/CoinViews';
import { LSQ_NAME } from '@/lib/lsq';
import { useTeks, type Teks } from '@/lib/bahasa/teks';
import { AppJudul } from '@/components/app/AppJudul';

const TITLE: Record<CoinView, Teks> = {
  koin: LSQ_NAME,
  referral: 'Referral',
  'koin-riwayat': 'Riwayat LSQ',
  kawanan: 'Kawananmu',
};

function AppKoin() {
  const { tr } = useTeks();
  const router = useRouter();
  const [stack, setStack] = useState<CoinView[]>(['koin']);
  const view = stack[stack.length - 1];
  const go = (v: CoinView) => {
    lightTap();
    setStack((s) => [...s, v]);
    window.scrollTo({ top: 0 });
  };
  const back = () => setStack((s) => s.slice(0, -1));
  return (
    <div className="mx-auto max-w-md space-y-5 px-5 pb-10 pt-8">
      <AppJudul judul={tr(TITLE[view])} kembali={stack.length > 1 ? back : undefined} />
      {view === 'koin' && (
        <button
          type="button"
          onClick={() => go('referral')}
          className="w-full rounded-[22px] bg-indigo-50 px-5 py-3.5 text-left fs-14 font-semibold text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300"
        >
          {tr('Dapat LSQ gratis: ajak teman pakai kodemu →')}
        </button>
      )}
      <div className="rounded-[26px] bg-white p-1 dark:bg-white">
        <CoinSection view={view} go={go} openPaket={() => router.push('/app/paket')} />
      </div>
    </div>
  );
}

export default function AppKoinPage() {
  return (
    <FeedbackProvider>
      <AppKoin />
    </FeedbackProvider>
  );
}
