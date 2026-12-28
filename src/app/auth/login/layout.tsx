import { metaSitus } from '@/lib/metaSitus';

export const metadata = metaSitus({
  title: 'Masuk (Login) · Leosiqra',
  description:
    'Masuk ke akun Leosiqra dengan email atau Google untuk lanjut mencatat keuangan pribadi dan harian Anda.',
  path: '/auth/login',
});

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return children;
}
