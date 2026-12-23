'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  ArrowRight,
  Bell,
  Bot,
  Camera,
  Check,
  CreditCard,
  Eye,
  FileText,
  HandCoins,
  Landmark,
  LineChart,
  Mic,
  PiggyBank,
  Repeat,
  Scale,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Store,
  Target,
  Undo2,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { LandingFooter } from '@/components/LandingFooter';
import { getDeveloperInfo, PublicDeveloperInfo } from '@/lib/services/publicContactService';
import { isStandaloneDisplay } from '@/lib/pushNotifications';
import { Reveal } from '@/components/landing/Reveal';
import { HeroVisual } from '@/components/landing/HeroVisual';
import { HargaSection } from '@/components/landing/HargaSection';
import { FaqSection } from '@/components/landing/FaqSection';
import { QuickInputShowcase } from '@/components/landing/QuickInputShowcase';
import { Gelombang } from '@/components/situs/Gelombang';
import { kartu, tombolBiru, tombolGaris, tombolGarisGelap, tombolPutih } from '@/components/situs/gaya';
import { STANDARD_PRICING, TIER_LABEL, buildStandardPackages, packageTier } from '@/lib/paket';
import { OG_GAMBAR } from '@/lib/metaSitus';
import { useSignedInHome } from '@/lib/useSignedInHome';
import { UnduhSection } from '@/components/install/UnduhAplikasi';
import { useTeks, type Teks } from '@/lib/bahasa/teks';

type Butir = { icon: LucideIcon; judul: Teks; isi: Teks };

// Semua klaim di halaman ini mengacu ke fitur yang benar-benar ada di aplikasi.
const KATEGORI: Butir[] = [
  { icon: Wallet, judul: 'Keuangan Pribadi', isi: 'Rekening, kartu kredit, anggaran, tabungan, dan hutang.' },
  { icon: LineChart, judul: 'Investasi & Aset', isi: 'Saham, reksa dana, emas, kripto, dan deposito.' },
  { icon: Store, judul: 'Usahaku', isi: 'Kasir, stok, laba, dan akun tim untuk usaha Anda.' },
  { icon: FileText, judul: 'Pajak Center', isi: 'Estimasi PPh dan ringkasan harta untuk SPT.' },
  { icon: Bot, judul: 'AI Leosiqra', isi: 'Tanya kondisi keuangan, scan struk, catat lewat suara.' },
];

const FITUR: Butir[] = [
  { icon: Wallet, judul: 'Semua rekening', isi: 'Bank, e-wallet, tunai, dan mata uang asing dalam satu saldo.' },
  { icon: CreditCard, judul: 'Kartu kredit', isi: 'Tagihan tercetak, pembayaran minimum, dan pengingat jatuh tempo.' },
  { icon: Target, judul: 'Anggaran', isi: 'Batas per kategori, dengan peringatan sebelum terlewati.' },
  { icon: PiggyBank, judul: 'Tabungan per tujuan', isi: 'Dana darurat, liburan, atau rumah, dengan setoran otomatis.' },
  { icon: HandCoins, judul: 'Hutang & piutang', isi: 'Catat cicilan, lihat sisanya, dan tandai lunas.' },
  { icon: Repeat, judul: 'Transaksi rutin', isi: 'Gaji, langganan, dan tagihan tercatat sendiri tiap periode.' },
  { icon: LineChart, judul: 'Saham & aset', isi: 'Harga terbaru dan untung-rugi tiap aset yang Anda catat.' },
  { icon: Landmark, judul: 'Deposito', isi: 'Bunga bersih dihitung otomatis, cair atau diperpanjang saat jatuh tempo.' },
  { icon: Store, judul: 'Kasir & stok usaha', isi: 'Penjualan, biaya, stok, dan laba usaha terpisah dari uang pribadi.' },
  { icon: Users, judul: 'Dompet bersama', isi: 'Catat pengeluaran bareng pasangan, keluarga, atau teman.' },
  { icon: Bell, judul: 'Notifikasi', isi: 'Ringkasan harian dan pengingat tagihan langsung ke HP.' },
  { icon: Smartphone, judul: 'Android, iPhone & web', isi: 'Satu akun, data yang sama di semua perangkat.' },
];

const CARA_CATAT: Butir[] = [
  { icon: Sparkles, judul: 'Ketik', isi: '“25rb kopi bca kemarin” langsung dipahami.' },
  { icon: Mic, judul: 'Bicara', isi: 'Sebutkan transaksinya, AI yang menuliskan.' },
  { icon: Camera, judul: 'Foto struk', isi: 'Total, nama toko, dan kategori terbaca otomatis.' },
  { icon: Undo2, judul: 'Salah catat? Batalkan', isi: 'Saldo kembali seperti sebelum dicatat.' },
];

const PRINSIP: Butir[] = [
  {
    icon: Scale,
    judul: 'Saldo yang konsisten',
    isi: 'Transaksi dan perubahan saldo disimpan bersamaan, jadi tidak ada catatan yang setengah jadi.',
  },
  {
    icon: Eye,
    judul: 'Data milik Anda',
    isi: 'Catatan terikat ke akun Anda dan hanya terbuka lewat login Anda. Kami tidak menjualnya.',
  },
  {
    icon: ShieldCheck,
    judul: 'Tidak menjanjikan untung',
    isi: 'Leosiqra membantu Anda melihat angka dengan jelas. Keputusannya tetap di tangan Anda.',
  },
];

// Data terstruktur beranda. Harga = daftar paket standar yang juga tampil di #harga (langganan 1 bulan).
const URL_SITUS = 'https://www.leosiqra.com';
const DATA_TERSTRUKTUR = JSON.stringify({
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      '@id': `${URL_SITUS}/#organisasi`,
      name: 'Leosiqra',
      url: URL_SITUS,
      logo: `${URL_SITUS}/images/ikon/leosiqra-512.png`,
    },
    {
      '@type': 'WebSite',
      '@id': `${URL_SITUS}/#situs`,
      name: 'Leosiqra',
      url: URL_SITUS,
      inLanguage: 'id-ID',
      publisher: { '@id': `${URL_SITUS}/#organisasi` },
    },
    {
      '@type': 'SoftwareApplication',
      name: 'Leosiqra',
      url: URL_SITUS,
      applicationCategory: 'FinanceApplication',
      operatingSystem: 'Web, Android, iOS',
      description: 'Aplikasi pencatat keuangan pribadi, investasi, dan usaha dengan masa coba 14 hari.',
      image: `${URL_SITUS}${OG_GAMBAR.url}`,
      publisher: { '@id': `${URL_SITUS}/#organisasi` },
      offers: buildStandardPackages(STANDARD_PRICING)
        .filter((p) => p.durationMonths === 1)
        .map((p) => ({
          '@type': 'Offer',
          name: `Paket ${TIER_LABEL[packageTier(p)]}, 1 bulan`,
          price: String(p.price),
          priceCurrency: 'IDR',
          url: `${URL_SITUS}/#harga`,
        })),
    },
  ],
}).replace(/</g, '\\u003c');

const judulBagian =
  'text-3xl font-extrabold leading-[1.1] tracking-[-0.03em] text-brand-navy text-balance sm:text-5xl';

export default function LandingPage() {
  const { tr } = useTeks();
  // PWA terpasang (Add to Home Screen) memakai UI mobile /app. Termasuk
  // instalasi lama yang start_url-nya masih "/" — tanpa ini mereka mendarat di
  // landing page lalu masuk ke dashboard web desktop.
  useEffect(() => {
    if (isStandaloneDisplay()) window.location.replace('/app');
  }, []);

  const homeHref = useSignedInHome();
  const [developer, setDeveloper] = useState<PublicDeveloperInfo | null>(null);
  useEffect(() => {
    getDeveloperInfo()
      .then(setDeveloper)
      .catch(() => setDeveloper(null));
  }, []);

  // Handoff dari Navbar saat link section diklik dari halaman lain (mis.
  // /hubungi-kami) — target section disimpan di sessionStorage lalu di-scroll
  // ke sini setelah landing page selesai render, tanpa pernah menyentuh URL.
  useEffect(() => {
    const target = sessionStorage.getItem('leosiqra-scroll-target');
    if (target) {
      sessionStorage.removeItem('leosiqra-scroll-target');
      requestAnimationFrame(() => {
        document.getElementById(target)?.scrollIntoView({ behavior: 'smooth' });
      });
    }
  }, []);

  const d = (k: number) => ({ '--d': `${k * 0.08}s` }) as React.CSSProperties;

  return (
    <div className="situs min-h-screen overflow-x-clip bg-white">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: DATA_TERSTRUKTUR }} />
      <Navbar />
      <main>
        <section className="relative overflow-hidden px-5 pb-16 pt-28 sm:px-6 sm:pb-20 sm:pt-36">
          <div
            aria-hidden
            className="absolute inset-0 bg-[linear-gradient(180deg,#eff4fc_0%,#ffffff_78%)]"
          />
          <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.12fr)] lg:gap-10">
            <div className="text-center lg:text-left">
              <h1
                style={d(0)}
                className="auth-enter text-[2.3rem] font-extrabold leading-[1.08] tracking-[-0.04em] text-brand-navy text-balance sm:text-6xl lg:text-[3.35rem] xl:text-6xl"
              >
                {tr('Kelola Keuangan, Investasi, dan Usaha dalam Satu Aplikasi')}
              </h1>
              <p
                style={d(1)}
                className="auth-enter mx-auto mt-6 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg lg:mx-0"
              >
                {tr(
                  'Leosiqra membantu Anda mencatat transaksi, mengelola tabungan, hutang, investasi, usaha, hingga laporan pajak dengan lebih mudah, aman, dan modern.',
                )}
              </p>
              <div style={d(2)} className="auth-enter mt-8 flex flex-col justify-center gap-3 sm:flex-row lg:justify-start">
                <Link href={homeHref ?? '/auth/register'} className={tombolBiru}>
                  {homeHref ? tr('Kembali ke menu utama') : tr('Daftar Gratis')}
                  <ArrowRight size={17} aria-hidden className="transition-transform group-hover:translate-x-1" />
                </Link>
                <Link href="/contoh" className={tombolGaris}>
                  {tr('Lihat Demo')}
                </Link>
              </div>
              <p style={d(3)} className="auth-enter mt-4 fs-14 text-slate-600">
                {tr('Gratis 14 hari, tanpa kartu kredit.')}
              </p>
            </div>
            <div style={d(2)} className="auth-enter">
              <HeroVisual />
            </div>
          </div>
        </section>

        <section aria-label={tr('Yang bisa dikelola di Leosiqra')} className="px-5 sm:px-6">
          <ul
            className={`${kartu} mx-auto grid max-w-7xl grid-cols-1 divide-y divide-slate-100 px-6 sm:px-8 lg:grid-cols-5 lg:divide-x lg:divide-y-0 lg:px-0`}
          >
            {KATEGORI.map((k) => (
              <li key={k.judul} className="flex items-start gap-4 py-5 lg:flex-col lg:gap-3.5 lg:px-6 lg:py-7">
                <k.icon size={26} strokeWidth={1.9} className="mt-0.5 shrink-0 text-brand-blue" aria-hidden />
                <div>
                  <h2 className="fs-16 font-bold text-brand-navy">{tr(k.judul)}</h2>
                  <p className="mt-1 fs-14 leading-relaxed text-slate-600">{tr(k.isi)}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section id="fitur" className="scroll-mt-20 px-5 py-20 sm:px-6 sm:py-28">
          <div className="mx-auto max-w-7xl">
            <Reveal className="max-w-2xl">
              <h2 className={judulBagian}>{tr('Yang Anda catat, Leosiqra yang hitung')}</h2>
              <p className="mt-5 text-base leading-relaxed text-slate-600 sm:text-lg">
                {tr('Pakai yang Anda butuhkan dulu. Fitur lain menunggu di akun yang sama.')}
              </p>
            </Reveal>
            <div className="mt-10 grid grid-cols-1 gap-3 sm:mt-12 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
              {FITUR.map((f, i) => (
                <Reveal key={f.judul} delay={(i % 4) * 0.05} y={16}>
                  <article
                    className={`${kartu} group flex h-full gap-4 p-5 transition-[transform,border-color,box-shadow] duration-300 sm:block sm:p-6 hover:-translate-y-1 hover:border-indigo-300 hover:shadow-[0_24px_44px_-28px_rgba(8,101,233,0.45)]`}
                  >
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand-blue transition-colors duration-300 group-hover:bg-brand-blue group-hover:text-white">
                      <f.icon size={20} aria-hidden />
                    </span>
                    <div className="sm:mt-5">
                      <h3 className="fs-16 font-bold text-brand-navy">{tr(f.judul)}</h3>
                      <p className="mt-1 fs-14 leading-relaxed text-slate-600 sm:mt-1.5">{tr(f.isi)}</p>
                    </div>
                  </article>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        <section id="input-cepat" className="scroll-mt-20 bg-brand-soft px-5 py-20 sm:px-6 sm:py-28">
          <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-14 lg:grid-cols-2">
            <Reveal>
              <h2 className={judulBagian}>{tr('Mencatat cukup beberapa detik')}</h2>
              <p className="mt-5 max-w-lg leading-relaxed text-slate-600">
                {tr('Nominal, kategori, rekening, dan tanggal terisi sendiri. Anda tinggal memeriksa, lalu menyimpan.')}
              </p>
              <ul className="mt-9 space-y-5">
                {CARA_CATAT.map((c) => (
                  <li key={c.judul} className="flex gap-4">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-brand-blue ring-1 ring-slate-200">
                      <c.icon size={19} aria-hidden />
                    </span>
                    <span>
                      <span className="block fs-16 font-bold text-brand-navy">{tr(c.judul)}</span>
                      <span className="block fs-15 text-slate-600">{tr(c.isi)}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </Reveal>
            <Reveal delay={0.1}>
              <QuickInputShowcase />
            </Reveal>
          </div>
        </section>

        <section id="pajak" className="scroll-mt-20 px-5 py-20 sm:px-6 sm:py-28">
          <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 lg:grid-cols-2 lg:gap-16">
            <Reveal>
              <h2 className={judulBagian}>{tr('Bahan SPT tahunan dari catatan Anda')}</h2>
              <p className="mt-5 leading-relaxed text-slate-600">
                {tr(
                  'Harta, penghasilan, dan estimasi PPh dirangkum dari transaksi sepanjang tahun. Pelaporan resminya tetap Anda kirim sendiri lewat',
                )}{' '}
                <a
                  href="https://coretaxdjp.pajak.go.id/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold text-brand-blue hover:underline"
                >
                  coretaxdjp.pajak.go.id
                </a>
                .
              </p>
            </Reveal>
            <Reveal delay={0.08}>
              <ul className={`${kartu} divide-y divide-slate-100 px-6`}>
                {([
                  'Daftar harta dari saldo dan investasi',
                  'Estimasi PPh dengan PTKP',
                  'Ringkasan penghasilan setahun',
                  'Ekspor Excel dan PDF',
                ] satisfies Teks[]).map((x) => (
                  <li key={x} className="flex items-center gap-3.5 py-4 fs-16 font-medium">
                    <Check size={19} className="shrink-0 text-brand-blue" aria-hidden /> {tr(x)}
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>
        </section>

        <HargaSection masuk={Boolean(homeHref)} />

        <section id="tentang" className="scroll-mt-20 px-5 py-20 sm:px-6 sm:py-28">
          <div className="mx-auto max-w-6xl">
            <Reveal className="max-w-3xl">
              <h2 className={judulBagian}>{tr('Tentang Leosiqra')}</h2>
              <p className="mt-5 text-base leading-relaxed text-slate-600 sm:text-lg">
                {tr(
                  'Uang biasanya tersebar di beberapa rekening, dompet digital, kartu, dan investasi. Leosiqra dibuat supaya semuanya terlihat di satu tempat, dalam Bahasa Indonesia, tanpa perlu menyusun spreadsheet.',
                )}
              </p>
            </Reveal>
            <div className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-3 md:gap-10">
              {PRINSIP.map((p, i) => (
                <Reveal key={p.judul} delay={i * 0.07} y={16} className="border-t-2 border-brand-blue pt-6">
                  <p.icon size={24} className="text-brand-blue" aria-hidden />
                  <h3 className="mt-4 fs-18 font-bold text-brand-navy">{tr(p.judul)}</h3>
                  <p className="mt-2 fs-15 leading-relaxed text-slate-600">{tr(p.isi)}</p>
                </Reveal>
              ))}
            </div>
            {developer?.photoUrl && (
              <Reveal
                className={`${kartu} mt-14 flex flex-col items-center gap-6 p-7 text-center sm:flex-row sm:p-9 sm:text-left`}
              >
                <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-full">
                  <Image
                    src={developer.photoUrl}
                    alt={developer.name || tr('Pendiri Leosiqra')}
                    fill
                    className="object-cover"
                  />
                </div>
                <div>
                  {developer.quote && (
                    <p className="fs-18 font-medium leading-relaxed text-brand-ink">&ldquo;{developer.quote}&rdquo;</p>
                  )}
                  <p className="mt-2 fs-14 text-slate-600">
                    {developer.name && <b className="text-brand-navy">{developer.name}, </b>}
                    {tr('pembuat Leosiqra')}
                  </p>
                </div>
              </Reveal>
            )}
          </div>
        </section>

        <UnduhSection />
        <FaqSection />

        <section className="relative overflow-hidden bg-brand-navy px-5 pb-36 pt-20 text-center text-white sm:px-6 sm:pb-44 sm:pt-28">
          <Gelombang className="h-32 sm:h-40" />
          <div className="relative mx-auto max-w-2xl">
            <h2 className="text-3xl font-extrabold leading-[1.1] tracking-[-0.03em] text-balance sm:text-5xl">
              {tr('Mulai dari satu transaksi hari ini')}
            </h2>
            <p className="mx-auto mt-5 max-w-lg leading-relaxed text-white/80">
              {tr('Daftar, isi saldo awal, lalu catat pengeluaran terakhir Anda. Tidak perlu memindahkan catatan lama dulu.')}
            </p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <Link href={homeHref ?? '/auth/register'} className={tombolPutih}>
                {homeHref ? tr('Kembali ke menu utama') : tr('Daftar Gratis')}
              </Link>
              <Link href="/contoh" className={tombolGarisGelap}>
                {tr('Lihat Demo')}
              </Link>
            </div>
          </div>
        </section>
      </main>
      <LandingFooter />
    </div>
  );
}
