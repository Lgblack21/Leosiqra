import { metaSitus } from '@/lib/metaSitus';

// Judul sendiri (bukan judul beranda) dan tetap diindeks: Bos mau tautan Login muncul di bawah hasil Google.
export const metadata = metaSitus({
  title: 'Masuk (Login) · Leosiqra, Aplikasi Catatan Keuangan',
  description:
    'Masuk ke akun Leosiqra dengan email atau Google untuk lanjut mencatat keuangan pribadi dan harian Anda.',
  path: '/auth/login',
});

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return children;
}
