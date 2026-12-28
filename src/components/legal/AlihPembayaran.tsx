'use client';

import { useEffect } from 'react';

export function AlihPembayaran() {
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    if (q.has('package') || q.has('tier')) window.location.replace(`/pembayaran${window.location.search}`);
  }, []);
  return null;
}
