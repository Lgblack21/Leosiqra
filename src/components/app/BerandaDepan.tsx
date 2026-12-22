'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { BookOpen, CalendarCheck, Check, ChevronRight, Dumbbell, Globe, Headphones, Info, Sparkles, X } from 'lucide-react';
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
// Tautan ke website memakai domain tanpa "www": di APK, Capacitor membuka host lain di browser HP
// (bukan di dalam aplikasi, yang sedang terkunci); Worker mengalihkan leosiqra.com → www.
// Banner sengaja hanya berisi fitur & panduan, tanpa harga/pembelian (aturan Play Store & App Store
// untuk barang digital), dan untuk sekarang tetap di kode (belum diatur dari panel admin).
const WEB = 'https://leosiqra.com';

type Banner = {
  url: string;
  ikon: typeof Sparkles;
  latar: string;
  aksen: string;
  judul: Record<Bahasa, string>;
  sub: Record<Bahasa, string>;
};
const BANNER: Banner[] = [
  {
    url: '/',
    ikon: Sparkles,
    latar: 'linear-gradient(135deg, #1E3A8A 0%, #2563EB 55%, #38BDF8 100%)',
    aksen: '#93C5FD',
    judul: { id: 'Catat keuangan tanpa ribet', en: 'Money tracking, made easy', zh: '轻松记账' },
    sub: { id: 'Lihat semua fitur Leosiqra', en: 'See everything Leosiqra can do', zh: '查看 Leosiqra 全部功能' },
  },
  {
    url: '/catatan-keuangan-harian',
    ikon: CalendarCheck,
    latar: 'linear-gradient(135deg, #065F46 0%, #059669 55%, #34D399 100%)',
    aksen: '#A7F3D0',
    judul: { id: 'Biasakan catat tiap hari', en: 'Build a daily money habit', zh: '养成每天记账的习惯' },
    sub: { id: 'Cara mulai catatan keuangan harian', en: 'How to start a daily money log', zh: '如何开始每日记账' },
  },
  {
    url: '/olahragaku',
    ikon: Dumbbell,
    latar: 'linear-gradient(135deg, #9A3412 0%, #EA580C 55%, #FBBF24 100%)',
    aksen: '#FED7AA',
    judul: { id: 'Olahragaku', en: 'Olahragaku', zh: 'Olahragaku 运动' },
    sub: { id: 'Catat olahraga harianmu juga', en: 'Log your daily workouts too', zh: '也来记录每日运动' },
  },
  {
    url: '/panduan/aplikasi-pencatat-pengeluaran',
    ikon: BookOpen,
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
            <a
              href={`${WEB}/hubungi-kami`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-9 items-center gap-1.5 rounded-full bg-white/90 pl-2.5 pr-3 shadow-sm ring-1 ring-white dark:bg-white/10 dark:ring-white/10"
            >
              <Headphones size={16} className="text-[#1E3A8A] dark:text-blue-200" />
              <span className="max-w-[64px] fs-10 font-bold leading-tight text-[#1E3A8A] dark:text-blue-100">{t(b, 'pusatBantuan')}</span>
            </a>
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

        <BannerGeser b={b} />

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
    </div>
  );
}

function BannerGeser({ b }: { b: Bahasa }) {
  const ref = useRef<HTMLDivElement>(null);
  const [aktif, setAktif] = useState(0);
  const disentuh = useRef(false);

  // Geser sendiri tiap 5 detik, berhenti sebentar kalau sedang disentuh.
  useEffect(() => {
    const id = setInterval(() => {
      const el = ref.current;
      if (!el || disentuh.current || document.visibilityState !== 'visible') return;
      const lebar = (el.firstElementChild as HTMLElement | null)?.offsetWidth ?? el.clientWidth;
      const berikut = (Math.round(el.scrollLeft / (lebar + 12)) + 1) % BANNER.length;
      el.scrollTo({ left: berikut * (lebar + 12), behavior: 'smooth' });
    }, 5000);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="mt-5">
      <div
        ref={ref}
        onScroll={(e) => {
          const el = e.currentTarget;
          const lebar = (el.firstElementChild as HTMLElement | null)?.offsetWidth ?? el.clientWidth;
          setAktif(Math.min(BANNER.length - 1, Math.round(el.scrollLeft / (lebar + 12))));
        }}
        onTouchStart={() => (disentuh.current = true)}
        onTouchEnd={() => setTimeout(() => (disentuh.current = false), 4000)}
        className="flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-5 px-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {BANNER.map((x) => {
          const Ikon = x.ikon;
          return (
            <a
              key={x.url}
              href={`${WEB}${x.url}`}
              target="_blank"
              rel="noopener noreferrer"
              className="relative h-[124px] w-[84%] shrink-0 snap-start overflow-hidden rounded-[22px] p-4 text-white shadow-lg shadow-blue-900/15"
              style={{ background: x.latar }}
            >
              {/* Hiasan bentuk sendiri (tanpa gambar dari internet). */}
              <svg aria-hidden className="absolute inset-0 h-full w-full" viewBox="0 0 320 124" preserveAspectRatio="xMaxYMid slice">
                <circle cx="275" cy="30" r="70" fill="#FFFFFF" fillOpacity="0.10" />
                <circle cx="300" cy="135" r="52" fill={x.aksen} fillOpacity="0.22" />
                <path d="M0 100 C 80 80, 150 126, 320 92 L 320 124 L 0 124 Z" fill="#FFFFFF" fillOpacity="0.10" />
              </svg>
              <div className="absolute right-5 top-1/2 flex h-[60px] w-[60px] -translate-y-1/2 items-center justify-center rounded-[18px] bg-white/15 ring-1 ring-white/30">
                <Ikon size={30} strokeWidth={1.8} />
              </div>
              <div className="relative flex h-full max-w-[64%] flex-col justify-between">
                <span className="w-fit rounded-full bg-white/20 px-2 py-0.5 fs-9 font-extrabold tracking-wide">LEOSIQRA</span>
                <div>
                  <p className="fs-15 font-extrabold leading-snug">{x.judul[b]}</p>
                  <p className="mt-0.5 flex items-center gap-0.5 fs-11 font-semibold text-white/85">
                    {x.sub[b]} <ChevronRight size={14} />
                  </p>
                </div>
              </div>
            </a>
          );
        })}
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
