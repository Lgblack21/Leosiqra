'use client';

import Link from 'next/link';
import { useSignedInHome } from '@/lib/useSignedInHome';
import { Merek } from '@/components/situs/Merek';

type Tautan = [label: string, href: string];

const KOLOM: { judul: string; isi: Tautan[] }[] = [
  {
    judul: 'Produk',
    isi: [
      ['Fitur', '/#fitur'],
      ['Harga', '/#harga'],
      ['Lihat demo', '/contoh'],
      ['Input Cepat', '/input-cepat'],
      ['Unduh aplikasi', '/install'],
    ],
  },
  {
    judul: 'Panduan',
    isi: [
      ['Catatan keuangan pribadi', '/catatan-keuangan-pribadi'],
      ['Catatan keuangan harian', '/catatan-keuangan-harian'],
      ['Semua panduan', '/panduan'],
    ],
  },
  {
    judul: 'Bantuan',
    isi: [
      ['Pertanyaan umum', '/#bantuan'],
      ['Hubungi kami', '/hubungi-kami'],
      ['Kebijakan privasi', '/privacy'],
      ['Syarat layanan', '/terms'],
    ],
  },
];

// Footer semua halaman publik website.
export const LandingFooter = () => {
  const homeHref = useSignedInHome();
  const akses: Tautan[] = homeHref
    ? [['Kembali ke menu utama', homeHref]]
    : [
        ['Login', '/auth/login'],
        ['Daftar gratis', '/auth/register'],
      ];
  return (
    <footer className="situs bg-brand-navy px-5 pb-10 pt-16 text-white sm:px-6">
      <div className="mx-auto max-w-7xl">
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-[1.6fr_1fr_1.2fr_1fr_1fr]">
          <div className="col-span-2 md:col-span-1">
            <Merek putih />
            <p className="mt-4 max-w-[280px] fs-14 leading-relaxed text-white/75">
              Aplikasi pencatat keuangan pribadi, investasi, dan usaha. Bisa dipakai di web, Android, dan iPhone.
            </p>
          </div>
          {[...KOLOM, { judul: 'Akun', isi: akses }].map((k) => (
            <div key={k.judul}>
              <h2 className="fs-14 font-bold text-white">{k.judul}</h2>
              <ul className="mt-3">
                {k.isi.map(([label, href]) => (
                  <li key={href}>
                    <Link
                      href={href}
                      className="inline-flex min-h-9 items-center py-1.5 fs-14 leading-snug text-white/75 transition-colors hover:text-white"
                    >
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className="mt-12 border-t border-white/15 pt-6 fs-13 leading-relaxed text-white/70">
          Leosiqra adalah alat pencatatan. Bukan bank, bukan layanan pembayaran, dan bukan saran investasi.
        </p>
      </div>
    </footer>
  );
};
