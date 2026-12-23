import type { Metadata } from 'next';
import Link from 'next/link';
import { Merek } from '@/components/situs/Merek';
import { Gelombang } from '@/components/situs/Gelombang';
import { tombolBiru, tombolGaris } from '@/components/situs/gaya';

export const metadata: Metadata = { title: 'Halaman Tidak Ditemukan · Leosiqra' };

export default function NotFound() {
  return (
    <div className="situs relative flex min-h-dvh flex-col items-center overflow-hidden bg-brand-soft px-5 py-10 text-center">
      <Gelombang className="h-[22vh] opacity-60" />
      <header className="relative">
        <Merek />
      </header>
      <main className="relative my-auto max-w-lg py-12">
        <p className="fs-15 font-bold text-brand-blue">404</p>
        <h1 className="mt-3 text-3xl font-extrabold tracking-[-0.03em] text-brand-navy text-balance sm:text-4xl">
          Halaman ini tidak ditemukan
        </h1>
        <p className="mt-4 leading-relaxed text-slate-600">
          Alamatnya mungkin salah ketik atau halamannya sudah dipindah. Data akun Anda tidak terpengaruh.
        </p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link href="/" className={tombolBiru}>
            Ke halaman depan
          </Link>
          <Link href="/hubungi-kami" className={tombolGaris}>
            Hubungi kami
          </Link>
        </div>
      </main>
    </div>
  );
}
