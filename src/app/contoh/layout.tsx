import { metaSitus } from '@/lib/metaSitus';

// Mode contoh: aplikasi dengan data rekaan, tanpa akun, bukan halaman konten.
export const metadata = metaSitus({
  title: 'Demo Aplikasi | Leosiqra',
  description:
    'Coba semua fitur Leosiqra dengan data contoh yang bisa diubah, langsung di browser dan tanpa daftar.',
  path: '/contoh',
  index: false,
});

export default function ContohLayout({ children }: { children: React.ReactNode }) {
  return children;
}
