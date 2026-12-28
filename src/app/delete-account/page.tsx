import { HalamanLegal } from '@/components/legal/HalamanLegal';
import { MulaiHapusAkun } from '@/components/legal/MulaiHapusAkun';
import { HAPUS_AKUN } from '@/lib/legal/dokumen/kontak';
import { metaSitus } from '@/lib/metaSitus';

export const metadata = metaSitus({
  title: 'Hapus Akun Leosiqra',
  description: 'Cara menghapus akun Leosiqra dan datanya dari website atau aplikasi, serta data yang tetap disimpan.',
  path: '/delete-account',
});

export default function DeleteAccountPage() {
  return (
    <HalamanLegal dok={HAPUS_AKUN}>
      <MulaiHapusAkun />
    </HalamanLegal>
  );
}
