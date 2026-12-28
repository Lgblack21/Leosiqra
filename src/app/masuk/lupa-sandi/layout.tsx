import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Lupa sandi — Leosiqra', robots: { index: false, follow: false } };

export default function LupaSandiLayout({ children }: { children: React.ReactNode }) {
  return children;
}
