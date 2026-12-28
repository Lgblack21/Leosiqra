'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useDiToko } from '@/lib/useDiToko';

const PEMASARAN = new Set(['/', '/install']);

export function JagaToko() {
  const diToko = useDiToko();
  const router = useRouter();
  const jalur = (usePathname() ?? '/').replace(/(.)\/+$/, '$1');
  useEffect(() => {
    if (diToko && PEMASARAN.has(jalur)) router.replace('/app');
  }, [diToko, jalur, router]);
  return null;
}
