'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function HutangRedirect() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/kekayaan#hutang');
  }, [router]);
  return null;
}
