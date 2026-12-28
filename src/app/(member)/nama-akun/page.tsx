'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function RedirectToSettings() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/dashboard?pengaturan=kategori');
  }, [router]);
  return null;
}
