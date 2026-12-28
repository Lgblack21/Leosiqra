'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function MarketDataRedirect() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/investment#pasar');
  }, [router]);
  return null;
}
