'use client';

import { Suspense } from 'react';
import { UsahakuApp } from '@/components/usahaku/UsahakuApp';

export default function UsahakuPage() {
  return (
    <Suspense fallback={null}>
      <UsahakuApp variant="web" />
    </Suspense>
  );
}
