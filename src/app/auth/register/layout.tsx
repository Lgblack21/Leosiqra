import { metaSitus } from '@/lib/metaSitus';

export const metadata = metaSitus({
  title: 'Daftar Akun · Leosiqra',
  description:
    'Buat akun Leosiqra gratis 14 hari, tanpa kartu kredit. Daftar dengan email atau Google.',
  path: '/auth/register',
  index: false,
});

export default function RegisterLayout({ children }: { children: React.ReactNode }) {
  return children;
}
