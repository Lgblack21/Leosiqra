'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowLeft, BookOpen, CalendarCheck, Check, ChevronRight, Dumbbell, Globe, Headphones, Info, Loader2, Sparkles, X } from 'lucide-react';
import { getPublicContact, type PublicContact } from '@/lib/services/publicContactService';
import { EntranceBackdrop, useBarDepan, useGelapDepan } from '@/components/app/AppEntrance';
import { useIosStandaloneShield } from '@/components/app/AppAuthLayout';
import { StatusBarShield } from '@/components/app/AppTopBand';
import { DAFTAR_BAHASA, setBahasa, t, useBahasa, type Bahasa } from '@/lib/bahasaDepan';
import { useVersiPlatform } from '@/lib/useVersiPlatform';
import { cn } from '@/lib/utils';

// Layar depan aplikasi (APK/iOS + PWA) gaya aplikasi bank: tulisan Leosiqra di kiri atas,
// Pusat Bantuan + bahasa di kanan atas, banner promosi Leosiqra yang bisa digeser (ketuk = halaman
// info di dalam aplikasi), sapaan / tombol di tengah, Layanan Lainnya (logo saja), dan Tentang Leosiqra.
// Dipakai layar kunci (sudah masuk) dan layar /masuk (belum masuk). Semua bahan ada di bundle
// (tanpa gambar dari internet) supaya tetap tampil tanpa internet.
//
// Banner & Pusat Bantuan dibuka sebagai halaman info DI DALAM layar ini (seperti aplikasi bank), tanpa data
// member dan tanpa keluar aplikasi. Dulu banner membuka website: di Android tautan leosiqra.com bisa
// terbuka di PWA Leosiqra yang terpasang (berbagi login dengan Chrome, tanpa kunci), jadi terlihat seperti
// melewati kunci aplikasi (dilaporkan Bos 22 Des 2026). Jangan tautkan ke website dari layar ini.
// Banner sengaja hanya berisi fitur & panduan, tanpa harga/pembelian (aturan Play Store & App Store
// untuk barang digital), dan untuk sekarang tetap di kode (belum diatur dari panel admin).

type Banner = {
  url: string;
  ikon: typeof Sparkles;
  latar: string;
  aksen: string;
  judul: Record<Bahasa, string>;
  sub: Record<Bahasa, string>;
  /** Isi halaman info (dibuka di dalam aplikasi, tanpa data member). */
  isi: Record<Bahasa, string[]>;
};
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
    ikon: Sparkles,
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
    ikon: CalendarCheck,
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
    ikon: Dumbbell,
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

function BannerGeser({ b, onBuka }: { b: Bahasa; onBuka: (i: number) => void }) {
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
        {BANNER.map((x, i) => {
          const Ikon = x.ikon;
          return (
            <button
              type="button"
              key={x.url}
              onClick={() => onBuka(i)}
              className="relative h-[124px] text-left w-[84%] shrink-0 snap-start overflow-hidden rounded-[22px] p-4 text-white shadow-lg shadow-blue-900/15"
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
            </button>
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
  const Ikon = x.ikon;
  return (
    <HalamanInfo judul={x.judul[b]} onTutup={onTutup} kembali={t(b, 'kembali')}>
      <div className="relative mt-4 h-[140px] overflow-hidden rounded-[24px] text-white" style={{ background: x.latar }}>
        <div className="absolute right-5 top-1/2 flex h-[64px] w-[64px] -translate-y-1/2 items-center justify-center rounded-[18px] bg-white/15 ring-1 ring-white/30">
          <Ikon size={32} strokeWidth={1.8} />
        </div>
        <div className="relative max-w-[64%] p-4">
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
