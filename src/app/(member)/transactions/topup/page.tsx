'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function TopUpRedirect() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/transactions/daily?jenis=transfer');
  }, [router]);
  return null;
}
