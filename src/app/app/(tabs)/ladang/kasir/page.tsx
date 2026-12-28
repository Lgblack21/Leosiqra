'use client';

import { useEffect } from 'react';

export default function AppLegacyUsahaKasirPage() {
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('id');
    window.location.replace(`/app/usahaku${id ? `?id=${encodeURIComponent(id)}#kasir` : ''}`);
  }, []);
  return null;
}
