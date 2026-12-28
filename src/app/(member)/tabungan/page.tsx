'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function TabunganRedirect() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/kekayaan#tabungan');
  }, [router]);
  return null;
}
