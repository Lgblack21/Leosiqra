'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

const TAB_TO_VIEW: Record<string, string> = {
  akun: 'kontak',
  keamanan: 'privasi',
  notifikasi: 'notifikasi',
  ai: 'ai',
  lainnya: 'reset',
};

export default function RedirectToSettings() {
  const router = useRouter();
  useEffect(() => {
    const tab = new URLSearchParams(window.location.search).get('tab') ?? '';
    router.replace(`/dashboard?pengaturan=${TAB_TO_VIEW[tab] ?? 'profil'}`);
  }, [router]);
  return null;
}
