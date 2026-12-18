'use client';

import { OlahragakuShell } from '@/components/olahraga/OlahragakuShell';

// Olahragaku sebagai aplikasi sendiri (PWA terpisah). Isinya komponen yang sama dengan
// /membership/olahraga & /app/olahraga, tanpa jalan keluar ke halaman Leosiqra lain.
export default function OlahragakuPage() {
  return <OlahragakuShell />;
}
