import { metaSitus } from '@/lib/metaSitus';

// Mode contoh: aplikasi dengan data rekaan, tanpa akun, bukan halaman konten.
export const metadata = metaSitus({
  title: 'Contoh Aplikasi | Leosiqra',
  description:
    'Coba Leosiqra dengan data contoh: ringkasan harian, transaksi, laporan bulanan, dan dompet, tanpa daftar.',
  path: '/contoh',
  index: false,
});

export default function ContohLayout({ children }: { children: React.ReactNode }) {
  return children;
}
