'use client';

import { useEffect } from 'react';

export default function LaporanUsahaPage() {
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('id');
    window.location.replace(`/usahaku${id ? `?id=${encodeURIComponent(id)}#laporan` : ''}`);
  }, []);
  return null;
}
