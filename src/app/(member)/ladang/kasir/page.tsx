'use client';

import { useEffect } from 'react';

export default function KasirPage() {
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('id');
    window.location.replace(`/usahaku${id ? `?id=${encodeURIComponent(id)}#kasir` : ''}`);
  }, []);
  return null;
}
