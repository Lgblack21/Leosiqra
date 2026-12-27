import { metaSitus } from '@/lib/metaSitus';
import { DataHalaman } from '@/components/situs/DataHalaman';

const DESKRIPSI =
  'Hubungi tim Leosiqra lewat WhatsApp atau email untuk pertanyaan, kendala akun, atau pembayaran paket.';

// Halaman kontak adalah client component, jadi metadatanya ditaruh di sini.
export const metadata = metaSitus({
  title: 'Hubungi Kami: Bantuan Akun & Paket | Leosiqra',
  description: DESKRIPSI,
  path: '/hubungi-kami',
});

export default function HubungiKamiLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <DataHalaman path="/hubungi-kami" nama="Hubungi Kami" deskripsi={DESKRIPSI} jenis="ContactPage" />
      {children}
    </>
  );
}
