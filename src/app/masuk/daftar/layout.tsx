import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Daftar — Leosiqra', robots: { index: false, follow: false } };

export default function DaftarLayout({ children }: { children: React.ReactNode }) {
  return children;
}
