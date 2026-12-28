'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function AnnualRedirect() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/laporan');
  }, [router]);
  return null;
}
