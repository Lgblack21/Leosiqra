import { metaSitus } from '@/lib/metaSitus';
import { DataHalaman } from '@/components/situs/DataHalaman';

const DESKRIPSI =
  'Unduh APK Leosiqra untuk Android, atau pasang di layar utama iPhone lewat Safari. Input Cepat bisa dipasang berdampingan.';

export const metadata = metaSitus({
  title: 'Pasang Aplikasi Leosiqra & Input Cepat di HP | Leosiqra',
  description: DESKRIPSI,
  path: '/install',
});

export default function InstallLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <DataHalaman path="/install" nama="Pasang Aplikasi Leosiqra" deskripsi={DESKRIPSI} />
      {children}
    </>
  );
}
