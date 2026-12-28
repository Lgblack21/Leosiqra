'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useDiToko } from '@/lib/useDiToko';

// Halaman pemasaran website: berisi harga dan unduhan APK, dua hal yang dilarang di dalam aplikasi
// dari Play Store / App Store. Dari sana (mis. logo di halaman Privasi) langsung kembali ke aplikasi.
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
