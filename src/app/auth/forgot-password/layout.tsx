import { metaSitus } from '@/lib/metaSitus';

export const metadata = metaSitus({
  title: 'Lupa Kata Sandi · Leosiqra',
  description:
    'Minta tautan lewat email untuk membuat kata sandi baru akun Leosiqra Anda.',
  path: '/auth/forgot-password',
  index: false,
});

export default function ForgotPasswordLayout({ children }: { children: React.ReactNode }) {
  return children;
}
