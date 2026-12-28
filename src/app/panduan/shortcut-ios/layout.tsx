import { metaSitus } from '@/lib/metaSitus';

export const metadata = metaSitus({
  title: 'Shortcut iPhone untuk Catat Cepat | Leosiqra',
  description:
    'Shortcut iPhone sudah diganti dengan Input Cepat, halaman web untuk mencatat transaksi di iPhone maupun Android.',
  path: '/panduan/shortcut-ios',
  index: false,
});

export default function ShortcutIosLayout({ children }: { children: React.ReactNode }) {
  return children;
}
