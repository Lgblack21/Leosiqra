import { metaSitus } from '@/lib/metaSitus';

// Layar sambutan aplikasi (sebelum daftar), bukan halaman konten, jadi tidak diindeks.
export const metadata = metaSitus({
  title: 'Mulai | Leosiqra',
  description:
    'Mulai catat keuanganmu di Leosiqra: pilih tujuan, cara mencatat, dan buat catatan pertama sebelum membuat akun.',
  path: '/mulai',
  index: false,
});

export default function MulaiLayout({ children }: { children: React.ReactNode }) {
  return children;
}
