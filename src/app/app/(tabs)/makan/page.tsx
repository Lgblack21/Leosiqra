'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function AppMakanRedirect() {
  const router = useRouter();
  useEffect(() => router.replace('/app/olahraga#makan'), [router]);
  return null;
}
