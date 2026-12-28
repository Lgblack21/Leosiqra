'use client';

import Link from 'next/link';
import { useSignedInHome } from '@/lib/useSignedInHome';
import { useDiToko } from '@/lib/useDiToko';
import { Merek } from '@/components/situs/Merek';
import { useTeks, type Teks } from '@/lib/bahasa/teks';

type Tautan = [label: Teks, href: string];

// `beda`: kunci kamus kalau kata Indonesianya punya arti lain di layar dalam aplikasi.
type Kolom = { judul: Teks; beda?: Teks; isi: Tautan[] };
const KOLOM: Kolom[] = [
  {
    judul: 'Produk',
    beda: 'Produk Leosiqra',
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
    ],
  },
  {
    judul: 'Legal',
    isi: [
      ['Kebijakan privasi', '/privacy'],
      ['Syarat & ketentuan', '/terms'],
      ['Kebijakan cookie', '/cookies'],
      ['Kebijakan pembayaran', '/payment-policy'],
      ['Kebijakan refund', '/refund-policy'],
      ['Kebijakan LSQ', '/lsq-policy'],
      ['Hapus akun', '/delete-account'],
      ['Kontak & pengaduan', '/contact'],
    ],
  },
];

// Footer semua halaman publik website.
export const LandingFooter = () => {
  const { b, tr } = useTeks(true);
  const homeHref = useSignedInHome();
  // Aplikasi dari toko: tanpa harga, unduhan, dan cara bayar di luar toko.
  const diToko = useDiToko();
  const kolom = diToko
    ? KOLOM.filter((k) => k.judul === 'Legal').map((k) => ({ ...k, isi: k.isi.filter(([, h]) => h !== '/payment-policy') }))
    : KOLOM;
  const akses: Tautan[] = homeHref
    ? [['Kembali ke menu utama', homeHref]]
    : [
        ['Login', '/auth/login'],
        ['Daftar gratis', '/auth/register'],
      ];
  return (
    <footer className="situs bg-brand-navy px-5 pb-10 pt-16 text-white sm:px-6">
      <div className="mx-auto max-w-7xl">
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-3 lg:grid-cols-[1.5fr_1fr_1.2fr_1fr_1.2fr_1fr]">
          <div className="col-span-2 md:col-span-3 lg:col-span-1">
            <Merek putih />
            <p className="mt-4 max-w-[280px] fs-14 leading-relaxed text-white/75">
              {tr('Aplikasi pencatat keuangan pribadi, investasi, dan usaha. Bisa dipakai di web, Android, dan iPhone.')}
            </p>
          </div>
          {[...kolom, { judul: 'Akun', beda: undefined, isi: akses } satisfies Kolom].map((k) => (
            <div key={k.judul}>
              <h2 className="fs-14 font-bold text-white">{b !== 'id' && k.beda ? tr(k.beda) : tr(k.judul)}</h2>
              <ul className="mt-3">
                {k.isi.map(([label, href]) => (
                  <li key={href}>
                    <Link
                      href={href}
                      className="inline-flex min-h-9 items-center py-1.5 fs-14 leading-snug text-white/75 transition-colors hover:text-white"
                    >
                      {b !== 'id' && label === 'Harga' ? tr('Harga paket') : tr(label)}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className="mt-12 border-t border-white/15 pt-6 fs-13 leading-relaxed text-white/70">
          {tr('Leosiqra adalah alat pencatatan. Bukan bank, bukan layanan pembayaran, dan bukan saran investasi.')}
        </p>
      </div>
    </footer>
  );
};
