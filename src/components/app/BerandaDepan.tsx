'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowLeft, Check, ChevronRight, Globe, Headphones, Info, Loader2, X } from 'lucide-react';
import { getPublicContact, type PublicContact } from '@/lib/services/publicContactService';
import { EntranceBackdrop, useBarDepan, useGelapDepan } from '@/components/app/AppEntrance';
import { useIosStandaloneShield } from '@/components/app/AppAuthLayout';
import { StatusBarShield } from '@/components/app/AppTopBand';
import { DAFTAR_BAHASA, setBahasa, t, useBahasa, type Bahasa } from '@/lib/bahasaDepan';
import { useVersiPlatform } from '@/lib/useVersiPlatform';
import { cn } from '@/lib/utils';

// Layar depan aplikasi (APK/iOS + PWA) gaya aplikasi bank: tulisan Leosiqra di kiri atas,
// Pusat Bantuan + bahasa di kanan atas, banner promosi Leosiqra yang bisa digeser (ketuk = buka
// website), sapaan / tombol di tengah, Layanan Lainnya (logo saja), dan Tentang Leosiqra.
// Dipakai layar kunci (sudah masuk) dan layar /masuk (belum masuk). Semua bahan ada di bundle
// (tanpa gambar dari internet) supaya tetap tampil tanpa internet.
//
// Banner & Pusat Bantuan dibuka sebagai halaman info DI DALAM layar ini (seperti aplikasi bank), tanpa data
// member dan tanpa keluar aplikasi. Dulu banner membuka website: di Android tautan leosiqra.com bisa
// terbuka di PWA/Chrome yang sudah masuk & tidak terkunci, jadi terlihat seperti melewati kunci (22 Des 2026).
// Banner sengaja hanya berisi fitur & panduan, tanpa harga/pembelian (aturan Play Store & App Store
// untuk barang digital), dan untuk sekarang tetap di kode (belum diatur dari panel admin).

type Banner = {
  url: string;
  latar: string;
  warnaTombol: string;
  aksen: string;
  judul: Record<Bahasa, string>;
  sub: Record<Bahasa, string>;
  tombol: Record<Bahasa, string>;
  /** Isi halaman info (dibuka di dalam aplikasi, tanpa data member). */
  isi: Record<Bahasa, string[]>;
};
const LIHAT = { id: 'Lihat', en: 'See more', zh: '查看' };
const BACA = { id: 'Baca', en: 'Read', zh: '阅读' };
const BANNER: Banner[] = [
  {
    url: '/',
    isi: {
      id: [
        'Catat pemasukan dan pengeluaran dalam hitungan detik, lengkap dengan kategori.',
        'Pantau saldo semua rekening bank, dompet digital, dan uang tunai di satu tempat.',
        'Ada juga tabungan, investasi, utang-piutang, dan kartu kredit.',
        'Tanya Leo, asisten AI, soal keuanganmu kapan saja.',
        'Tetap bisa mencatat tanpa internet; datanya terkirim otomatis begitu online.',
      ],
      en: [
        'Record income and spending in seconds, with categories.',
        'Follow the balance of every bank account, e-wallet and cash in one place.',
        'Savings, investments, debts and credit cards are covered too.',
        'Ask Leo, the AI assistant, about your money any time.',
        'Keep recording offline; entries sync automatically once you are back online.',
      ],
      zh: [
        '几秒钟即可记录收入和支出，并分类整理。',
        '在一个地方查看所有银行账户、电子钱包和现金的余额。',
        '还包括储蓄、投资、借贷和信用卡。',
        '随时向 AI 助手 Leo 询问你的财务问题。',
        '没有网络也能记账，联网后自动同步。',
      ],
    },
    warnaTombol: '#1E3A8A',
    tombol: LIHAT,
    latar: 'linear-gradient(135deg, #1E3A8A 0%, #2563EB 55%, #38BDF8 100%)',
    aksen: '#93C5FD',
    judul: { id: 'Catat keuangan tanpa ribet', en: 'Money tracking, made easy', zh: '轻松记账' },
    sub: { id: 'Lihat semua fitur Leosiqra', en: 'See everything Leosiqra can do', zh: '查看 Leosiqra 全部功能' },
  },
  {
    url: '/catatan-keuangan-harian',
    isi: {
      id: [
        'Catat langsung setelah bertransaksi, selagi masih ingat.',
        'Pakai Input Cepat dari layar utama HP supaya mencatat cukup beberapa ketukan.',
        'Cek rekap harian di malam hari untuk melihat ke mana uangmu pergi.',
        'Mulai dari yang kecil: yang penting rutin, bukan sempurna.',
      ],
      en: [
        'Record right after you spend, while you still remember.',
        'Use Input Cepat from your home screen so it takes just a few taps.',
        'Check the daily summary at night to see where your money went.',
        'Start small: being consistent matters more than being perfect.',
      ],
      zh: [
        '消费后立即记录，趁还记得。',
        '使用主屏幕上的 Input Cepat，几下点击即可完成记录。',
        '晚上查看每日汇总，了解钱花在了哪里。',
        '从小处开始：坚持比完美更重要。',
      ],
    },
    warnaTombol: '#047857',
    tombol: BACA,
    latar: 'linear-gradient(135deg, #065F46 0%, #059669 55%, #34D399 100%)',
    aksen: '#A7F3D0',
    judul: { id: 'Biasakan catat tiap hari', en: 'Build a daily money habit', zh: '养成每天记账的习惯' },
    sub: { id: 'Cara mulai catatan keuangan harian', en: 'How to start a daily money log', zh: '如何开始每日记账' },
  },
  {
    url: '/olahragaku',
    isi: {
      id: [
        'Olahragaku adalah layanan Leosiqra untuk mencatat olahraga harianmu.',
        'Catat jenis gerakan dan durasinya, lalu lihat kebiasaanmu dari hari ke hari.',
        'Buka dari menu Layanan Lainnya sesudah masuk ke Leosiqra.',
      ],
      en: [
        'Olahragaku is the Leosiqra service for logging your daily workouts.',
        'Record exercises and how long you did them, then follow your habit day by day.',
        'Open it from Other Services after you log in to Leosiqra.',
      ],
      zh: [
        'Olahragaku 是 Leosiqra 的运动记录服务。',
        '记录运动项目和时长，逐日查看你的运动习惯。',
        '登录 Leosiqra 后，从“其他服务”打开。',
      ],
    },
    warnaTombol: '#C2410C',
    tombol: LIHAT,
    latar: 'linear-gradient(135deg, #9A3412 0%, #EA580C 55%, #FBBF24 100%)',
    aksen: '#FED7AA',
    judul: { id: 'Olahragaku', en: 'Olahragaku', zh: 'Olahragaku 运动' },
    sub: { id: 'Catat olahraga harianmu juga', en: 'Log your daily workouts too', zh: '也来记录每日运动' },
  },
  {
    url: '/panduan/aplikasi-pencatat-pengeluaran',
    isi: {
      id: [
        'Pilih aplikasi yang mudah dipakai setiap hari; kalau ribet, kebiasaan mencatat cepat berhenti.',
        'Pastikan datamu aman: ada kunci aplikasi, kata sandi, dan tidak meminta PIN bank.',
        'Cari yang bisa mencatat banyak rekening dan tetap jalan tanpa internet.',
        'Pakai kategori yang sederhana dulu, lalu rapikan sambil jalan.',
      ],
      en: [
        'Pick an app that is easy to use daily; if it is a hassle, the habit fades fast.',
        'Make sure your data is safe: an app lock, a password, and it never asks for your bank PIN.',
        'Look for one that handles many accounts and still works offline.',
        'Start with simple categories and refine them as you go.',
      ],
      zh: [
        '选择每天都方便使用的应用；太麻烦的话，记账习惯很快就会中断。',
        '确保数据安全：有应用锁和密码，并且从不索要银行 PIN。',
        '选择支持多个账户、离线也能使用的应用。',
        '先用简单的分类，之后再慢慢调整。',
      ],
    },
    warnaTombol: '#6D28D9',
    tombol: BACA,
    latar: 'linear-gradient(135deg, #581C87 0%, #7C3AED 55%, #C084FC 100%)',
    aksen: '#E9D5FF',
    judul: { id: 'Panduan pencatat pengeluaran', en: 'Expense tracking guide', zh: '支出记录指南' },
    sub: { id: 'Tips memilih & memakai aplikasinya', en: 'Tips to pick and use one well', zh: '选择和使用的技巧' },
  },
];

export function BerandaDepan({ tengah, aksi }: { tengah: ReactNode; aksi: ReactNode }) {
  const b = useBahasa();
  const [pilihBahasa, setPilihBahasa] = useState(false);
  const [tentang, setTentang] = useState(false);
  const [bantuan, setBantuan] = useState(false);
  const [infoBanner, setInfoBanner] = useState<number | null>(null);
  const label = DAFTAR_BAHASA.find((x) => x.kode === b)?.label ?? 'ID';
  const iosShield = useIosStandaloneShield();
  const gelap = useGelapDepan();
  useBarDepan();

  return (
    <div className={cn('relative min-h-full', gelap && 'dark')} style={{ colorScheme: gelap ? 'dark' : 'light' }} lang={b === 'zh' ? 'zh-Hans' : b}>
      <EntranceBackdrop className="fixed" />
      {iosShield && <StatusBarShield color={iosShield} className="z-[60]" />}
      <div className="relative flex min-h-[100dvh] flex-col pb-[calc(env(safe-area-inset-bottom)+16px)] pt-[calc(env(safe-area-inset-top)+14px)]">
        <header className="flex items-center justify-between gap-3 px-5">
          {/* eslint-disable-next-line @next/next/no-img-element -- harus tampil tanpa internet & sebelum JS */}
          <img src={gelap ? '/images/ikon/tulisan-putih.png' : '/images/ikon/tulisan-biru.png'} alt="Leosiqra" width={88} height={24} style={{ width: 88, height: 'auto' }} />
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setBantuan(true)}
              className="flex h-9 items-center gap-1.5 rounded-full bg-white/90 pl-2.5 pr-3 shadow-sm ring-1 ring-white dark:bg-white/10 dark:ring-white/10"
            >
              <Headphones size={16} className="text-[#1E3A8A] dark:text-blue-200" />
              <span className="max-w-[64px] text-left fs-10 font-bold leading-tight text-[#1E3A8A] dark:text-blue-100">{t(b, 'pusatBantuan')}</span>
            </button>
            <button
              type="button"
              onClick={() => setPilihBahasa(true)}
              aria-label={t(b, 'bahasa')}
              className="flex h-9 items-center gap-1 rounded-full bg-white/90 px-2.5 shadow-sm ring-1 ring-white dark:bg-white/10 dark:ring-white/10"
            >
              <Globe size={15} className="text-[#1E3A8A] dark:text-blue-200" />
              <span className="fs-12 font-extrabold text-[#1E3A8A] dark:text-blue-100">{label}</span>
            </button>
          </div>
        </header>

        <BannerGeser b={b} onBuka={setInfoBanner} />

        <div className="mt-5 flex flex-col items-center px-6 text-center">{tengah}</div>

        <div className="mx-auto mt-6 w-full max-w-sm px-8">{aksi}</div>

        <section className="mt-auto pt-8">
          <div className="mx-4 rounded-[26px] bg-white/85 px-4 pb-4 pt-4 shadow-[0_-10px_36px_-20px_rgba(30,58,138,0.35)] ring-1 ring-white dark:bg-white/[0.06] dark:shadow-none dark:ring-white/10">
            <div className="flex items-baseline justify-between px-1">
              <p className="fs-14 font-bold text-slate-800 dark:text-slate-100">{t(b, 'layananLain')}</p>
              <p className="fs-10 font-medium text-slate-400">{t(b, 'segera')}</p>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2.5">
              <Layanan nama="Olahragaku" gambar="/images/ikon/olahragaku-192.png" />
              <Layanan nama="Usahaku" gambar="/images/ikon/tim-192.png" />
              <Layanan nama="Input Cepat" gambar="/images/ikon/input-cepat-192.png" />
            </div>
          </div>
          <button type="button" onClick={() => setTentang(true)} className="mx-auto mt-3 flex items-center gap-1.5 py-1.5 fs-13 font-bold text-[#1E3A8A] dark:text-blue-200">
            <Info size={15} /> {t(b, 'tentang')}
          </button>
        </section>
      </div>

      {pilihBahasa && (
        <Lembar onTutup={() => setPilihBahasa(false)} judul={t(b, 'bahasa')} tutup={t(b, 'tutup')}>
          <div className="space-y-2">
            {DAFTAR_BAHASA.map((x) => (
              <button
                key={x.kode}
                type="button"
                onClick={() => {
                  setBahasa(x.kode);
                  setPilihBahasa(false);
                }}
                className={cn(
                  'flex h-14 w-full items-center justify-between rounded-2xl px-4 fs-15 font-semibold',
                  x.kode === b ? 'bg-blue-50 text-[#1E3A8A] ring-2 ring-[#1E3A8A] dark:bg-blue-500/15 dark:text-blue-100 dark:ring-blue-300' : 'bg-slate-50 text-slate-800 dark:bg-white/5 dark:text-slate-100',
                )}
              >
                {x.nama}
                {x.kode === b && <Check size={20} />}
              </button>
            ))}
          </div>
        </Lembar>
      )}
      {tentang && <Tentang b={b} onTutup={() => setTentang(false)} />}
      {bantuan && <PusatBantuan b={b} onTutup={() => setBantuan(false)} />}
      {infoBanner !== null && <InfoBanner b={b} i={infoBanner} onTutup={() => setInfoBanner(null)} />}
    </div>
  );
}

// Gambar banner: ilustrasi sederhana buatan sendiri (SVG, tanpa gambar dari internet), kanan bawah.
function GambarBanner({ jenis, aksen }: { jenis: number; aksen: string }) {
  const p = { fill: '#FFFFFF' };
  return (
    <svg aria-hidden viewBox="0 0 170 150" className="absolute bottom-0 right-1 h-[88%] w-auto">
      {jenis === 0 && (
        <g>
          {/* HP dengan grafik & koin */}
          <rect x="52" y="14" width="78" height="136" rx="14" fill="#0F172A" fillOpacity="0.25" />
          <rect x="58" y="20" width="66" height="124" rx="10" {...p} fillOpacity="0.95" />
          <rect x="66" y="30" width="34" height="6" rx="3" fill={aksen} />
          <rect x="66" y="42" width="50" height="10" rx="3" fill="#1E3A8A" fillOpacity="0.85" />
          <rect x="68" y="96" width="9" height="24" rx="2" fill="#2563EB" />
          <rect x="82" y="82" width="9" height="38" rx="2" fill="#38BDF8" />
          <rect x="96" y="70" width="9" height="50" rx="2" fill="#1E3A8A" />
          <polyline points="66,78 80,70 92,62 112,52" fill="none" stroke="#10B981" strokeWidth="3" strokeLinecap="round" />
          <circle cx="30" cy="108" r="20" fill="#FBBF24" />
          <circle cx="30" cy="108" r="14" fill="none" stroke="#FFFFFF" strokeOpacity="0.7" strokeWidth="2" />
          <text x="30" y="113" textAnchor="middle" fontSize="13" fontWeight="800" fill="#92400E">Rp</text>
          <circle cx="146" cy="40" r="12" fill="#FBBF24" fillOpacity="0.9" />
          <path d="M136 120 C 146 98, 164 96, 170 100 C 164 116, 150 124, 136 120 Z" fill="#A7F3D0" />
        </g>
      )}
      {jenis === 1 && (
        <g>
          {/* Kalender dengan centang tiap hari */}
          <rect x="34" y="24" width="112" height="112" rx="16" {...p} fillOpacity="0.95" />
          <rect x="34" y="24" width="112" height="28" rx="14" fill="#065F46" />
          <rect x="34" y="40" width="112" height="12" fill="#065F46" />
          <rect x="58" y="14" width="8" height="20" rx="4" fill="#FFFFFF" />
          <rect x="114" y="14" width="8" height="20" rx="4" fill="#FFFFFF" />
          {[0, 1, 2, 3].map((r) =>
            [0, 1, 2, 3].map((c) => {
              const x = 46 + c * 24;
              const y = 60 + r * 18;
              const centang = r * 4 + c < 11;
              return centang ? (
                <g key={`${r}${c}`}>
                  <rect x={x} y={y} width="18" height="13" rx="4" fill="#34D399" />
                  <path d={`M${x + 5} ${y + 7} l3 3 l6 -6`} stroke="#FFFFFF" strokeWidth="2" fill="none" strokeLinecap="round" />
                </g>
              ) : (
                <rect key={`${r}${c}`} x={x} y={y} width="18" height="13" rx="4" fill="#D1FAE5" />
              );
            }),
          )}
          <path d="M140 128 C 150 104, 168 102, 170 106 C 166 122, 154 132, 140 128 Z" fill="#FDE68A" />
        </g>
      )}
      {jenis === 2 && (
        <g>
          {/* Barbel, garis detak jantung, medali */}
          <rect x="20" y="70" width="110" height="10" rx="5" fill="#FFFFFF" fillOpacity="0.9" />
          <rect x="28" y="48" width="16" height="54" rx="6" fill="#7C2D12" />
          <rect x="44" y="56" width="10" height="38" rx="4" fill="#9A3412" />
          <rect x="106" y="48" width="16" height="54" rx="6" fill="#7C2D12" />
          <rect x="96" y="56" width="10" height="38" rx="4" fill="#9A3412" />
          <polyline points="8,124 50,124 62,108 74,140 86,116 98,124 160,124" fill="none" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M132 8 L142 30 L152 8 Z" fill="#2563EB" />
          <circle cx="142" cy="40" r="16" fill="#FBBF24" />
          <path d="M142 31 l3 6 l6 1 l-4.5 4 l1 6 l-5.5 -3 l-5.5 3 l1 -6 l-4.5 -4 l6 -1 Z" fill="#FFFFFF" />
        </g>
      )}
      {jenis === 3 && (
        <g>
          {/* Buku terbuka & kaca pembesar */}
          <path d="M20 46 C 46 36, 70 38, 86 50 L 86 132 C 70 120, 46 118, 20 128 Z" {...p} fillOpacity="0.95" />
          <path d="M152 46 C 126 36, 102 38, 86 50 L 86 132 C 102 120, 126 118, 152 128 Z" fill="#EDE9FE" />
          {[0, 1, 2, 3].map((i) => (
            <g key={i}>
              <rect x="32" y={60 + i * 14} width="42" height="4" rx="2" fill="#7C3AED" fillOpacity="0.45" />
              <rect x="98" y={60 + i * 14} width="42" height="4" rx="2" fill="#7C3AED" fillOpacity="0.3" />
            </g>
          ))}
          <circle cx="132" cy="102" r="20" fill="none" stroke="#FFFFFF" strokeWidth="6" />
          <circle cx="132" cy="102" r="14" fill="#FFFFFF" fillOpacity="0.35" />
          <rect x="146" y="116" width="8" height="26" rx="4" transform="rotate(-45 150 129)" fill="#FFFFFF" />
          <path d="M40 18 l3 8 l8 3 l-8 3 l-3 8 l-3 -8 l-8 -3 l8 -3 Z" fill="#FDE68A" />
        </g>
      )}
    </svg>
  );
}

function BannerGeser({ b, onBuka }: { b: Bahasa; onBuka: (i: number) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [aktif, setAktif] = useState(0);
  const disentuh = useRef(false);
  const JARAK = 10; // gap-2.5
  const indeks = (el: HTMLDivElement) => {
    const lebar = (el.firstElementChild as HTMLElement | null)?.offsetWidth ?? el.clientWidth;
    return Math.round(el.scrollLeft / (lebar + JARAK));
  };

  // Geser sendiri tiap 5 detik, berhenti sebentar kalau sedang disentuh.
  useEffect(() => {
    const id = setInterval(() => {
      const el = ref.current;
      if (!el || disentuh.current || document.visibilityState !== 'visible') return;
      const lebar = (el.firstElementChild as HTMLElement | null)?.offsetWidth ?? el.clientWidth;
      const berikut = (indeks(el) + 1) % BANNER.length;
      el.scrollTo({ left: berikut * (lebar + JARAK), behavior: 'smooth' });
    }, 5000);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="mt-4">
      {/* Satu banner selebar layar (ala aplikasi bank), sisi banner berikutnya sedikit mengintip. */}
      <div
        ref={ref}
        onScroll={(e) => setAktif(Math.min(BANNER.length - 1, indeks(e.currentTarget)))}
        onTouchStart={() => (disentuh.current = true)}
        onTouchEnd={() => setTimeout(() => (disentuh.current = false), 4000)}
        className="flex snap-x snap-mandatory gap-2.5 overflow-x-auto scroll-px-4 px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {BANNER.map((x, i) => (
          <button
            type="button"
            key={x.url}
            onClick={() => onBuka(i)}
            className="relative aspect-[7/3.3] text-left max-h-[190px] w-[calc(100%-12px)] shrink-0 snap-center overflow-hidden rounded-[24px] text-white shadow-lg shadow-blue-900/15"
            style={{ background: x.latar }}
          >
            <svg aria-hidden className="absolute inset-0 h-full w-full" viewBox="0 0 350 165" preserveAspectRatio="xMaxYMid slice">
              <circle cx="300" cy="20" r="90" fill="#FFFFFF" fillOpacity="0.09" />
              <circle cx="330" cy="170" r="70" fill={x.aksen} fillOpacity="0.2" />
              <path d="M0 140 C 90 112, 170 170, 350 128 L 350 165 L 0 165 Z" fill="#FFFFFF" fillOpacity="0.08" />
            </svg>
            <GambarBanner jenis={i} aksen={x.aksen} />
            <div className="relative flex h-full max-w-[56%] flex-col justify-between p-4">
              <span className="w-fit rounded-full bg-white/20 px-2 py-0.5 fs-9 font-extrabold tracking-wide">LEOSIQRA</span>
              <div>
                <p className="fs-17 font-extrabold leading-snug">{x.judul[b]}</p>
                <p className="mt-1 fs-11 font-medium leading-snug text-white/85">{x.sub[b]}</p>
                <span className="mt-2.5 inline-flex items-center gap-0.5 rounded-full bg-white px-3 py-1 fs-11 font-bold" style={{ color: x.warnaTombol }}>
                  {x.tombol[b]} <ChevronRight size={13} />
                </span>
              </div>
            </div>
          </button>
        ))}
      </div>
      <div className="mt-2.5 flex justify-center gap-1.5" aria-hidden>
        {BANNER.map((x, i) => (
          <span key={x.url} className={cn('h-1.5 rounded-full transition-all', i === aktif ? 'w-5 bg-[#1E3A8A] dark:bg-blue-300' : 'w-1.5 bg-slate-300 dark:bg-white/20')} />
        ))}
      </div>
    </div>
  );
}

function Layanan({ nama, gambar, ikon, warna }: { nama: string; gambar?: string; ikon?: ReactNode; warna?: string }) {
  // Sengaja bukan tautan: hanya memperkenalkan layanan. Dipakai dari dalam aplikasi sesudah masuk.
  return (
    <div className="flex flex-col items-center gap-1.5 rounded-2xl bg-slate-50 px-1 py-2.5 dark:bg-white/5">
      {gambar ? (
        // eslint-disable-next-line @next/next/no-img-element -- ikon lokal, harus tampil tanpa internet
        <img src={gambar} alt="" width={36} height={36} className="h-9 w-9 rounded-xl" />
      ) : (
        <span className={cn('flex h-10 w-10 items-center justify-center rounded-xl', warna)}>{ikon}</span>
      )}
      <span className="fs-11 font-semibold text-slate-700 dark:text-slate-200">{nama}</span>
    </div>
  );
}

function Tentang({ b, onTutup }: { b: Bahasa; onTutup: () => void }) {
  const versi = useVersiPlatform();
  return (
    <Lembar onTutup={onTutup} judul={t(b, 'tentang')} tutup={t(b, 'tutup')}>
      {/* eslint-disable-next-line @next/next/no-img-element -- ikon lokal */}
      <img src="/images/ikon/lambang.png" alt="" width={56} height={56} className="h-14 w-14 rounded-2xl shadow" />
      <p className="mt-3 fs-14 leading-relaxed text-slate-600 dark:text-slate-300">{t(b, 'tentangIsi')}</p>
      <div className="mt-4 flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3 dark:bg-white/5">
        <span className="fs-14 font-semibold text-slate-500">{t(b, 'versi')}</span>
        <span className="fs-14 font-bold text-slate-900 dark:text-white">{versi.label}</span>
      </div>
    </Lembar>
  );
}

function Lembar({ judul, tutup, onTutup, children }: { judul: string; tutup: string; onTutup: () => void; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-[10001] flex items-end justify-center bg-slate-900/50" role="dialog" aria-modal="true" aria-label={judul} onClick={onTutup}>
      <div
        className="relative w-full max-w-md rounded-t-3xl bg-white px-6 pb-[calc(env(safe-area-inset-bottom)+20px)] pt-6 dark:bg-slate-900"
        style={{ colorScheme: 'inherit' }}
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" onClick={onTutup} aria-label={tutup} className="absolute right-4 top-4 rounded-full p-1.5 text-slate-400">
          <X size={18} />
        </button>
        <p className="mb-4 fs-17 font-bold text-slate-900 dark:text-white">{judul}</p>
        {children}
      </div>
    </div>
  );
}

function HalamanInfo({ judul, onTutup, kembali, children }: { judul: string; onTutup: () => void; kembali: string; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-[10001] overflow-y-auto" role="dialog" aria-modal="true" aria-label={judul}>
      <EntranceBackdrop className="fixed" />
      <div className="relative mx-auto flex min-h-full max-w-md flex-col px-5 pb-[calc(env(safe-area-inset-bottom)+24px)] pt-[calc(env(safe-area-inset-top)+14px)]">
        <div className="relative flex h-11 items-center justify-center">
          <button
            type="button"
            onClick={onTutup}
            aria-label={kembali}
            className="absolute left-0 flex h-10 w-10 items-center justify-center rounded-full bg-white/80 text-slate-700 shadow-sm ring-1 ring-white dark:bg-white/10 dark:text-slate-200 dark:ring-white/10"
          >
            <ArrowLeft size={20} />
          </button>
          <p className="max-w-[70%] truncate fs-16 font-bold text-slate-900 dark:text-white">{judul}</p>
        </div>
        {children}
      </div>
    </div>
  );
}

function InfoBanner({ b, i, onTutup }: { b: Bahasa; i: number; onTutup: () => void }) {
  const x = BANNER[i];
  return (
    <HalamanInfo judul={x.judul[b]} onTutup={onTutup} kembali={t(b, 'kembali')}>
      <div className="relative mt-4 aspect-[7/3.3] overflow-hidden rounded-[24px] text-white" style={{ background: x.latar }}>
        <GambarBanner jenis={i} aksen={x.aksen} />
        <div className="relative max-w-[56%] p-4">
          <span className="rounded-full bg-white/20 px-2 py-0.5 fs-9 font-extrabold tracking-wide">LEOSIQRA</span>
          <p className="mt-3 fs-17 font-extrabold leading-snug">{x.judul[b]}</p>
        </div>
      </div>
      <p className="mt-5 fs-15 font-semibold text-slate-700 dark:text-slate-200">{x.sub[b]}</p>
      <ul className="mt-3 space-y-2.5">
        {x.isi[b].map((baris) => (
          <li key={baris} className="flex gap-3 rounded-2xl bg-white/85 px-4 py-3 fs-14 leading-relaxed text-slate-700 ring-1 ring-white dark:bg-white/5 dark:text-slate-200 dark:ring-white/10">
            <Check size={18} className="mt-0.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
            {baris}
          </li>
        ))}
      </ul>
      <button type="button" onClick={onTutup} className="mt-auto flex h-12 w-full items-center justify-center rounded-2xl bg-[#1E3A8A] fs-15 font-bold text-white dark:bg-blue-600">
        {t(b, 'kembali')}
      </button>
    </HalamanInfo>
  );
}

function PusatBantuan({ b, onTutup }: { b: Bahasa; onTutup: () => void }) {
  const [kontak, setKontak] = useState<PublicContact | null | 'gagal'>(null);
  useEffect(() => {
    getPublicContact()
      .then((c) => setKontak(c))
      .catch(() => setKontak('gagal'));
  }, []);
  const wa = (() => {
    const raw = kontak && kontak !== 'gagal' ? kontak.whatsapp : null;
    let d = raw?.replace(/\D/g, '') ?? '';
    if (!d) return null;
    if (d.startsWith('0')) d = '62' + d.slice(1);
    else if (!d.startsWith('62')) d = '62' + d;
    return d;
  })();
  const email = kontak && kontak !== 'gagal' ? kontak.billingEmail : null;
  return (
    <HalamanInfo judul={t(b, 'pusatBantuan')} onTutup={onTutup} kembali={t(b, 'kembali')}>
      <ul className="mt-5 space-y-2.5">
        {(['bantuan1', 'bantuan2', 'bantuan3'] as const).map((k) => (
          <li key={k} className="rounded-2xl bg-white/85 px-4 py-3 fs-14 leading-relaxed text-slate-700 ring-1 ring-white dark:bg-white/5 dark:text-slate-200 dark:ring-white/10">
            {t(b, k)}
          </li>
        ))}
      </ul>
      <p className="mt-6 fs-14 font-bold text-slate-800 dark:text-slate-100">{t(b, 'hubungiKami')}</p>
      <div className="mt-2 space-y-2.5">
        {wa && (
          <a href={`https://wa.me/${wa}`} className="flex h-12 items-center justify-center rounded-2xl bg-emerald-600 fs-15 font-bold text-white">
            WhatsApp
          </a>
        )}
        {email && (
          <a href={`mailto:${email}`} className="flex h-12 items-center justify-center rounded-2xl bg-white fs-15 font-bold text-[#1E3A8A] ring-1 ring-slate-200 dark:bg-white/5 dark:text-blue-200 dark:ring-white/10">
            {email}
          </a>
        )}
        {kontak === null && <Loader2 size={20} className="mx-auto animate-spin text-slate-400" />}
        {(kontak === 'gagal' || (kontak !== null && !wa && !email)) && <p className="fs-13 text-slate-500 dark:text-slate-400">{t(b, 'butuhNet')}</p>}
      </div>
    </HalamanInfo>
  );
}
