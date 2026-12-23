import { metaSitus } from '@/lib/metaSitus';

// Halaman kontak adalah client component, jadi metadatanya ditaruh di sini.
export const metadata = metaSitus({
  title: 'Hubungi Kami: Bantuan Akun & Paket | Leosiqra',
  description:
    'Hubungi tim Leosiqra lewat WhatsApp atau email untuk pertanyaan, kendala akun, atau pembayaran paket.',
  path: '/hubungi-kami',
});

export default function HubungiKamiLayout({ children }: { children: React.ReactNode }) {
  return children;
}
