import { Navbar } from '@/components/Navbar';
import { LandingFooter } from '@/components/LandingFooter';
import { IsiLayanan } from '@/components/layanan/IsiLayanan';
import { LayananLain } from '@/components/layanan/LayananLain';
import { LAYANAN, URUTAN_LAYANAN, type KunciLayanan } from '@/lib/bahasa/layanan';
import { metaSitus } from '@/lib/metaSitus';

export const dynamicParams = false;

type Props = { params: Promise<{ nama: string }> };

export const generateStaticParams = () => URUTAN_LAYANAN.map((nama) => ({ nama }));

export async function generateMetadata({ params }: Props) {
  const nama = (await params).nama as KunciLayanan;
  return metaSitus({ title: LAYANAN[nama].judulSeo, description: LAYANAN[nama].ringkasSeo, path: `/layanan/${nama}` });
}

export default async function LayananPage({ params }: Props) {
  const nama = (await params).nama as KunciLayanan;
  return (
    <div className="situs flex min-h-screen flex-col overflow-x-clip bg-white">
      <Navbar />
      <main className="mx-auto w-full max-w-5xl flex-1 px-5 pb-20 pt-28 sm:px-6 sm:pb-28 sm:pt-36">
        <IsiLayanan kunci={nama} />
        <LayananLain kecuali={nama} className="mt-14 sm:mt-20" />
      </main>
      <LandingFooter />
    </div>
  );
}
