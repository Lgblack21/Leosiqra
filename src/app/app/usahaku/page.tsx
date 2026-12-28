'use client';

import { Suspense } from 'react';
import { UsahakuApp } from '@/components/usahaku/UsahakuApp';

export default function AppUsahakuPage() {
  return (
    <Suspense fallback={null}>
      <UsahakuApp variant="app" />
    </Suspense>
  );
}
