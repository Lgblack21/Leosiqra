import { metaSitus } from '@/lib/metaSitus';

// Dibuka dari tautan email (berisi token), bukan untuk mesin pencari.
export const metadata = metaSitus({
  title: 'Buat Kata Sandi Baru · Leosiqra',
  description:
    'Buat kata sandi baru untuk akun Leosiqra lewat tautan yang dikirim ke email Anda.',
  path: '/auth/reset-password',
  index: false,
});

export default function ResetPasswordLayout({ children }: { children: React.ReactNode }) {
  return children;
}
