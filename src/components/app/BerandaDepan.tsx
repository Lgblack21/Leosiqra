'use client';

import dynamic from 'next/dynamic';
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { ArrowLeft, Check, ChevronRight, Globe, Headphones, Info, Lightbulb, Loader2, X } from 'lucide-react';
import { getPublicContact, type PublicContact } from '@/lib/services/publicContactService';
import { EMAIL_RESMI } from '@/lib/kontak';
import { EntranceBackdrop, useBarDepan, useGelapDepan } from '@/components/app/AppEntrance';
import { useIosStandaloneShield } from '@/components/app/AppAuthLayout';
import { StatusBarShield } from '@/components/app/AppTopBand';
import { DAFTAR_BAHASA, setBahasa, t, useBahasa, type Bahasa } from '@/lib/bahasaDepan';
import type { KunciLayanan } from '@/lib/bahasa/layanan';
import type { ARTIKEL_DEPAN, KunciDepan } from '@/lib/bahasa/artikelDepan';
import { useTombolKembali } from '@/lib/tombolKembali';
import { useVersiPlatform } from '@/lib/useVersiPlatform';
import { cn } from '@/lib/utils';

const IsiLayanan = dynamic(() => import('@/components/layanan/IsiLayanan').then((m) => m.IsiLayanan), {
  ssr: false,
  loading: () => <Loader2 size={22} className="mx-auto my-10 animate-spin text-slate-400" />,
});

type Banner = {
  kunci: KunciDepan;
  gambarHp: string;
  gambarTablet: string;
  latar: string;
  warnaTombol: string;
  label: Record<Bahasa, string>;
  judul: Record<Bahasa, string>;
  sub: Record<Bahasa, string>;
};
const BACA = { id: 'Baca', en: 'Read', zh: '阅读' };
const COBA = { id: 'Coba sekarang', en: 'Try it now', zh: '现在试试' };
const GAGAL_MUAT = { id: 'Artikelnya belum bisa dimuat. Coba lagi', en: 'The article could not be loaded. Try again', zh: '文章暂时无法加载，请重试' };
const BANNER: Banner[] = [
  {
    kunci: 'uang',
    gambarHp: '/images/ikon/depan/uang-hp.webp',
    gambarTablet: '/images/ikon/depan/uang-tablet.webp',
    warnaTombol: '#1E3A8A',
    latar: '#1E40AF',
    label: { id: 'CATAT UANG', en: 'MONEY', zh: '记账' },
    judul: { id: 'Baru gajian, kok udah tipis?', en: 'Just got paid, already broke?', zh: '刚发工资，钱去哪了？' },
    sub: { id: 'Cari tahu uangmu lari ke mana', en: 'Find out where your money went', zh: '看看你的钱花在了哪里' },
  },
  {
    kunci: 'harian',
    gambarHp: '/images/ikon/depan/harian-hp.webp',
    gambarTablet: '/images/ikon/depan/harian-tablet.webp',
    warnaTombol: '#047857',
    latar: '#065F46',
    label: { id: 'KEBIASAAN', en: 'HABIT', zh: '习惯' },
    judul: { id: 'Kopi 25 ribu, setahun Rp6,6\u00a0juta', en: 'Workday coffee, Rp6.6 million a year', zh: '工作日一杯咖啡，一年 660 万盾' },
    sub: { id: 'Jajan kecil yang jarang dihitung', en: 'The small treats nobody adds up', zh: '那些没人细算的小开销' },
  },
  {
    kunci: 'olahraga',
    gambarHp: '/images/ikon/depan/olahraga-hp.webp',
    gambarTablet: '/images/ikon/depan/olahraga-tablet.webp',
    warnaTombol: '#C2410C',
    latar: '#9A3412',
    label: { id: 'OLAHRAGAKU', en: 'OLAHRAGAKU', zh: 'OLAHRAGAKU' },
    judul: { id: 'Niat olahraga cuma kuat 3 hari?', en: 'Workout plans gone by day three?', zh: '运动总是三天打鱼？' },
    sub: { id: 'Buka, latihan hari ini sudah ada', en: 'Open it, today’s workout is ready', zh: '打开就有今天的训练' },
  },
  {
    kunci: 'panduan',
    gambarHp: '/images/ikon/depan/panduan-hp.webp',
    gambarTablet: '/images/ikon/depan/panduan-tablet.webp',
    warnaTombol: '#6D28D9',
    latar: '#581C87',
    label: { id: 'PANDUAN', en: 'GUIDE', zh: '指南' },
    judul: { id: 'Jangan asal pilih aplikasi keuangan', en: 'Don’t pick just any money app', zh: '记账应用别随便选' },
    sub: { id: '5 hal yang perlu dicek dulu', en: '5 things to check first', zh: '先检查这 5 点' },
  },
];

let artikel: typeof ARTIKEL_DEPAN | null = null;
let unduhan: Promise<void> | null = null;
let gagalMuat = false;
const pendengar = new Set<() => void>();
const kabarkan = () => pendengar.forEach((cb) => cb());
const muatArtikel = () => {
  unduhan ??= import('@/lib/bahasa/artikelDepan').then(
    (m) => {
      artikel = m.ARTIKEL_DEPAN;
      gagalMuat = false;
      kabarkan();
    },
    () => {
      unduhan = null;
      gagalMuat = true;
      kabarkan();
    },
  );
};
const pantau = (cb: () => void) => {
  pendengar.add(cb);
  return () => void pendengar.delete(cb);
};

export function BerandaDepan({ tengah, aksi }: { tengah: ReactNode; aksi: ReactNode }) {
  const b = useBahasa();
  const [pilihBahasa, setPilihBahasa] = useState(false);
  const [tentang, setTentang] = useState(false);
  const [bantuan, setBantuan] = useState(false);
  const [layanan, setLayanan] = useState<{ kunci: KunciLayanan; nama: string } | null>(null);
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
          {/* eslint-disable-next-line @next/next/no-img-element */}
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
              <Layanan nama="Olahragaku" onBuka={() => setLayanan({ kunci: 'olahragaku', nama: 'Olahragaku' })} gambar="/images/ikon/olahragaku-192.png" />
              <Layanan nama="Usahaku" onBuka={() => setLayanan({ kunci: 'usahaku', nama: 'Usahaku' })} gambar="/images/ikon/tim-192.png" />
              <Layanan nama="Input Cepat" onBuka={() => setLayanan({ kunci: 'input-cepat', nama: 'Input Cepat' })} gambar="/images/ikon/input-cepat-192.png" />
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
      {layanan && (
        <HalamanInfo judul={layanan.nama} onTutup={() => setLayanan(null)} kembali={t(b, 'kembali')} lebar>
          <div className="py-6">
            <IsiLayanan kunci={layanan.kunci} tingkat={2} />
          </div>
        </HalamanInfo>
      )}
    </div>
  );
}

function GambarBanner({ x }: { x: Banner }) {
  return (
    <>
      <picture>
        <source media="(min-width: 768px)" srcSet={x.gambarTablet} />
        <img src={x.gambarHp} alt="" draggable={false} className="absolute inset-0 h-full w-full object-cover object-right" />
      </picture>
      <span aria-hidden className="absolute inset-0 bg-gradient-to-r from-black/25 via-black/5 to-transparent" />
    </>
  );
}

function BannerGeser({ b, onBuka }: { b: Bahasa; onBuka: (i: number) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [aktif, setAktif] = useState(0);
  const disentuh = useRef(false);
  const JARAK = 10;
  const indeks = (el: HTMLDivElement) => {
    const lebar = (el.firstElementChild as HTMLElement | null)?.offsetWidth ?? el.clientWidth;
    return Math.round(el.scrollLeft / (lebar + JARAK));
  };

  useEffect(() => {
    muatArtikel();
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
            key={x.kunci}
            onClick={() => onBuka(i)}
            className="relative flex min-h-[178px] w-[calc(100%-12px)] shrink-0 snap-center flex-col overflow-hidden rounded-[24px] text-left text-white shadow-lg shadow-blue-900/15 md:min-h-[clamp(200px,30vh,270px)] md:rounded-[30px]"
            style={{ background: x.latar }}
          >
            <GambarBanner x={x} />
            <div className="relative flex max-w-[56%] grow flex-col justify-between gap-2 py-4 pl-4 pr-1 md:max-w-[58%] md:gap-0 md:justify-center md:p-9">
              <span className="w-fit rounded-full bg-white/20 px-2 py-0.5 fs-9 font-extrabold tracking-wide md:px-3 md:py-1 md:fs-11">{x.label[b]}</span>
              <div className="md:mt-4">
                <p className="text-balance fs-17 font-extrabold leading-snug [text-shadow:0_1px_6px_rgba(0,0,0,0.35)] md:fs-28">{x.judul[b]}</p>
                <p className="mt-1 fs-11 font-medium leading-snug text-white/95 [text-shadow:0_1px_5px_rgba(0,0,0,0.5)] md:mt-2 md:fs-15">{x.sub[b]}</p>
                <span className="mt-2 inline-flex items-center gap-0.5 rounded-full bg-white px-3 py-1 fs-11 font-bold md:mt-4 md:px-5 md:py-2 md:fs-14" style={{ color: x.warnaTombol }}>
                  {BACA[b]} <ChevronRight size={13} />
                </span>
              </div>
            </div>
          </button>
        ))}
      </div>
      <div className="mt-2.5 flex justify-center gap-1.5" aria-hidden>
        {BANNER.map((x, i) => (
          <span key={x.kunci} className={cn('h-1.5 rounded-full transition-all', i === aktif ? 'w-5 bg-[#1E3A8A] dark:bg-blue-300' : 'w-1.5 bg-slate-300 dark:bg-white/20')} />
        ))}
      </div>
    </div>
  );
}

function Layanan({ nama, gambar, onBuka }: { nama: string; gambar: string; onBuka: () => void }) {
  return (
    <button type="button" onClick={onBuka} className="flex flex-col items-center gap-1.5 rounded-2xl bg-slate-50 px-1 py-2.5 dark:bg-white/5">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={gambar} alt="" width={36} height={36} className="h-9 w-9 rounded-xl" />
      <span className="fs-11 font-semibold text-slate-700 dark:text-slate-200">{nama}</span>
    </button>
  );
}

function Tentang({ b, onTutup }: { b: Bahasa; onTutup: () => void }) {
  const versi = useVersiPlatform();
  return (
    <Lembar onTutup={onTutup} judul={t(b, 'tentang')} tutup={t(b, 'tutup')}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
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

function HalamanInfo({ judul, onTutup, kembali, lebar, children }: { judul: string; onTutup: () => void; kembali: string; lebar?: boolean; children: ReactNode }) {
  useTombolKembali(true, onTutup);
  return (
    <div className="fixed inset-0 z-[10001] overflow-y-auto" role="dialog" aria-modal="true" aria-label={judul}>
      <EntranceBackdrop className="fixed" />
      <div className={cn('relative mx-auto flex min-h-full max-w-md flex-col px-5 pb-[calc(env(safe-area-inset-bottom)+24px)] pt-[calc(env(safe-area-inset-top)+14px)]', lebar && 'md:max-w-3xl')}>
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
  const isi = useSyncExternalStore(
    pantau,
    () => artikel,
    () => null,
  );
  const gagal = useSyncExternalStore(
    pantau,
    () => gagalMuat,
    () => false,
  );
  useEffect(() => {
    muatArtikel();
  }, []);
  const a = isi?.[x.kunci][b];
  return (
    <HalamanInfo judul="Leosiqra" onTutup={onTutup} kembali={t(b, 'kembali')} lebar>
      <div className="relative mt-4 flex aspect-[7/3.6] shrink-0 flex-col justify-end overflow-hidden rounded-[24px] text-white md:aspect-[3/1] md:rounded-[30px]" style={{ background: x.latar }}>
        <GambarBanner x={x} />
        <div className="relative max-w-[56%] py-4 pl-4 pr-1 md:p-8">
          <span className="rounded-full bg-white/20 px-2 py-0.5 fs-9 font-extrabold tracking-wide md:px-3 md:py-1 md:fs-11">{x.label[b]}</span>
          <h1 className="mt-3 text-balance fs-19 font-extrabold leading-snug md:fs-28">{x.judul[b]}</h1>
        </div>
      </div>
      {a ? (
        <article className="mb-7 mt-5">
          <p className="fs-15 font-medium leading-relaxed text-slate-800 dark:text-slate-100 md:fs-17">{a.pembuka}</p>
          {a.bagian.map((g) => (
            <section key={g.judul} className="mt-6">
              <h2 className="fs-17 font-extrabold leading-snug text-slate-900 dark:text-white">{g.judul}</h2>
              <p className="mt-1.5 fs-15 leading-relaxed text-slate-600 dark:text-slate-300">{g.isi}</p>
            </section>
          ))}
          <div className="mt-7 flex gap-3 rounded-2xl bg-white/85 px-4 py-4 ring-1 ring-white dark:bg-white/5 dark:ring-white/10">
            <Lightbulb size={20} className="mt-0.5 shrink-0 text-amber-500" />
            <div>
              <p className="fs-14 font-extrabold text-slate-900 dark:text-white">{COBA[b]}</p>
              <p className="mt-1 fs-14 leading-relaxed text-slate-700 dark:text-slate-200">{a.coba}</p>
            </div>
          </div>
        </article>
      ) : gagal ? (
        <button type="button" onClick={muatArtikel} className="my-8 fs-14 font-bold text-[#1E3A8A] dark:text-blue-200">
          {GAGAL_MUAT[b]}
        </button>
      ) : (
        <Loader2 size={22} className="mx-auto my-10 animate-spin text-slate-400" />
      )}
      <button type="button" onClick={onTutup} className="mt-auto flex h-12 w-full shrink-0 items-center justify-center rounded-2xl bg-[#1E3A8A] fs-15 font-bold text-white dark:bg-blue-600">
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
  const email = EMAIL_RESMI.support;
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
        <a href={`mailto:${email}`} className="flex h-12 items-center justify-center rounded-2xl bg-white fs-15 font-bold text-[#1E3A8A] ring-1 ring-slate-200 dark:bg-white/5 dark:text-blue-200 dark:ring-white/10">
          {email}
        </a>
        {kontak === null && <Loader2 size={20} className="mx-auto animate-spin text-slate-400" />}
        {kontak !== null && !wa && <p className="fs-13 text-slate-500 dark:text-slate-400">{t(b, 'butuhNet')}</p>}
      </div>
    </HalamanInfo>
  );
}
