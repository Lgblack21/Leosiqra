'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { WelcomeStep } from '@/components/app/onboarding/WelcomeStep';
import { FirstWalletStep } from '@/components/app/onboarding/FirstWalletStep';
import { GuestCarryOver } from '@/components/onboarding/GuestCarryOver';
import { PasangSetelahDaftar } from '@/components/install/UnduhAplikasi';
import { isAppMode } from '@/lib/authNext';
import { loadGuest } from '@/lib/guestOnboarding';
import { useTheme } from '@/context/ThemeContext';
import { useTeks } from '@/lib/bahasa/teks';

type Step = 'welcome' | 'wallet' | 'carry' | 'pasang';

export default function OnboardingPage() {
  const { tr } = useTeks();
  const [step, setStep] = useState<Step>('welcome');
  const router = useRouter();
  const { resolvedTheme } = useTheme();
  const toApp = () => router.replace('/app');
  // Dibuka di browser → arahkan memasang aplikasi dulu (bisa dilewati). Di PWA/APK langsung masuk.
  const selesai = () => (isAppMode() ? toApp() : setStep('pasang'));

  return (
    <div className="min-h-screen bg-[#f5f5f7] dark:bg-slate-950 pb-10 pt-[env(safe-area-inset-top)]">
      {step === 'welcome' && <WelcomeStep onNext={() => setStep('wallet')} />}
      {step === 'wallet' && <FirstWalletStep onDone={() => (loadGuest() ? setStep('carry') : selesai())} />}
      {step === 'carry' && (
        // Datang dari /mulai: simpan pilihan + tawarkan catatan pertama & notifikasi.
        <div className="px-6 pt-12">
          <p className="fs-14 font-semibold text-slate-500 dark:text-slate-400">{tr('Rekening siap')}</p>
          <h1 className="mt-1.5 fsh-34 leading-[1.05] font-black tracking-[-0.03em] text-slate-900 dark:text-white">
            {tr('Hampir selesai.')}
          </h1>
          <p className="mt-3 mb-6 fs-16 leading-relaxed text-slate-500 dark:text-slate-400">
            {tr('Pilihanmu dari tadi sudah tersimpan di akun. Tinggal dua hal kecil ini.')}
          </p>
          <GuestCarryOver onDone={selesai} dark={resolvedTheme === 'dark'} />
        </div>
      )}
      {step === 'pasang' && (
        <div className="mx-auto max-w-xl px-6 pt-12">
          <PasangSetelahDaftar onDone={toApp} />
        </div>
      )}
    </div>
  );
}
