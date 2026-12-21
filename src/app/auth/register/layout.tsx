import type { Metadata } from 'next';

// Judul sendiri supaya tidak dianggap duplikat beranda oleh Google.
export const metadata: Metadata = {
  title: 'Daftar Akun · Leosiqra',
  description: 'Buat akun Leosiqra gratis 14 hari, tanpa kartu kredit. Daftar dengan email atau Google.',
  alternates: { canonical: '/auth/register' },
};

export default function RegisterLayout({ children }: { children: React.ReactNode }) {
  return children;
}
