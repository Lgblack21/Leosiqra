import { HalamanLegal } from '@/components/legal/HalamanLegal';
import { AlihPembayaran } from '@/components/legal/AlihPembayaran';
import { KONTAK } from '@/lib/legal/dokumen/kontak';
import { metaSitus } from '@/lib/metaSitus';

export const metadata = metaSitus({
  title: 'Kontak & Pengaduan | Leosiqra',
  description: 'Kontak resmi Leosiqra, cara mengajukan keluhan, serta permintaan akses dan penghapusan data.',
  path: '/contact',
});

export default function ContactPage() {
  return (
    <HalamanLegal dok={KONTAK}>
      <AlihPembayaran />
    </HalamanLegal>
  );
}
