'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Crown, Gift, Sparkles } from 'lucide-react';
import { LeoCoin } from '@/components/coin/LeoCoin';
import { hideDigitalPurchases } from '@/lib/storeBuild';
import { usePlan } from '@/lib/usePlan';
import { lightTap } from '@/lib/haptics';
import { cn } from '@/lib/utils';
import { useTeks, type Teks } from '@/lib/bahasa/teks';
import { LiburCard, useLiburBerikutnya } from '@/components/libur/LiburCard';

// Banner geser di Beranda HP (ala aplikasi bank): info libur bergambar + promo Leosiqra Coin & PRO.
// Build Play Store / App Store: pembelian barang digital disembunyikan (lib/storeBuild),
// jadi di sana hanya promo referral (LSQ gratis) yang tampil.
// Klaim mengikuti fitur nyata: fiturCatalog (jatah PRO) & lib/lsq (1 LSQ = Rp1).

type Slide = {
  key: 'pro' | 'koin' | 'ajak';
  title: Teks;
  text: Teks;
  cta: Teks;
  href: string;
  bg: string;
  art: React.ReactNode;
};

const SLIDES: Record<Slide['key'], Slide> = {
  pro: {
    key: 'pro',
    title: 'Paket Basic, PRO, MAX',
    text: 'Jatah AI lebih besar, dan tiap langganan dapat bonus Leosiqra Coin.',
    cta: 'Lihat paket',
    href: '/app/paket',
    bg: 'from-[#7c2d12] via-[#c2410c] to-[#f59e0b]',
    art: (
      <span className="relative flex h-24 w-24 items-center justify-center rounded-[28px] bg-white/15 ring-1 ring-white/30">
        <Crown size={52} className="text-amber-100 drop-shadow-[0_6px_14px_rgba(0,0,0,0.35)]" fill="currentColor" />
        <Sparkles size={18} className="absolute -right-2 -top-2 text-yellow-200" />
      </span>
    ),
  },
  koin: {
    key: 'koin',
    title: 'Leosiqra Coin',
    text: 'Top up LSQ, lalu tukar jadi paket langganan kapan saja. 1 LSQ = Rp1.',
    cta: 'Top up LSQ',
    href: '/app/koin',
    bg: 'from-[#020617] via-[#1e1b4b] to-[#6d28d9]',
    art: <LeoCoin size={96} className="drop-shadow-[0_10px_20px_rgba(0,0,0,0.45)]" />,
  },
  ajak: {
    key: 'ajak',
    title: 'Ajak teman, dapat LSQ',
    text: 'Bagikan kode referralmu. Teman bergabung, kamu dapat Leosiqra Coin gratis.',
    cta: 'Ajak teman',
    href: '/app/koin',
    bg: 'from-[#064e3b] via-[#0f766e] to-[#22d3ee]',
    art: (
      <span className="flex h-24 w-24 items-center justify-center rounded-[28px] bg-white/15 ring-1 ring-white/30">
        <Gift size={50} className="text-emerald-50 drop-shadow-[0_6px_14px_rgba(0,0,0,0.3)]" />
      </span>
    ),
  },
};

function useSlides(): Slide[] | null {
  const isPro = usePlan();
  const [store, setStore] = useState<boolean | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- penanda toko hanya terbaca di klien
    setStore(hideDigitalPurchases());
  }, []);
  if (store === null || isPro === null) return null;
  if (store) return [SLIDES.ajak];
  return isPro ? [SLIDES.koin, SLIDES.ajak] : [SLIDES.pro, SLIDES.koin, SLIDES.ajak];
}

function SlideCard({ s }: { s: Slide }) {
  const { tr } = useTeks();
  return (
    <Link
      href={s.href}
      onClick={lightTap}
      className={cn(
        'relative flex h-[140px] w-full overflow-hidden rounded-3xl bg-gradient-to-br p-4 text-white',
        s.bg,
      )}
    >
      <span aria-hidden className="absolute -right-6 -top-10 h-40 w-40 rounded-full bg-white/10" />
      <span aria-hidden className="absolute -bottom-16 left-1/3 h-32 w-32 rounded-full bg-white/[0.06]" />
      <span className="relative flex min-w-0 flex-1 flex-col">
        <span className="fs-16 font-black leading-tight">{tr(s.title)}</span>
        <span className="mt-1 line-clamp-2 fs-12 font-medium leading-snug text-white/85">{tr(s.text)}</span>
        <span className="mt-auto inline-flex w-fit items-center rounded-full bg-white px-3 py-1.5 fs-12 font-black text-slate-900 shadow-sm">
          {tr(s.cta)}
        </span>
      </span>
      <span aria-hidden className="relative ml-2 flex shrink-0 items-center">
        {s.art}
      </span>
    </Link>
  );
}

/** Banner geser di Beranda (otomatis pindah tiap 5 detik, berhenti saat disentuh). */
export function PromoBanners() {
  const promos = useSlides();
  const libur = useLiburBerikutnya();
  // Slide pertama = info libur terdekat (kartu bergambar), lalu promo.
  const slides: { key: string; node: React.ReactNode }[] | null = promos
    ? [
        ...(libur ? [{ key: 'libur', node: <LiburCard variant="app" /> }] : []),
        ...promos.map((s) => ({ key: s.key, node: <SlideCard s={s} /> })),
      ]
    : null;
  const count = slides?.length ?? 0;
  const ref = useRef<HTMLDivElement>(null);
  const [idx, setIdx] = useState(0);
  const touched = useRef(false);

  useEffect(() => {
    if (count < 2) return;
    const id = window.setInterval(() => {
      const el = ref.current;
      if (!el || touched.current || document.hidden) return;
      const next = (Math.round(el.scrollLeft / el.clientWidth) + 1) % count;
      el.scrollTo({ left: next * el.clientWidth, behavior: 'smooth' });
    }, 5000);
    return () => window.clearInterval(id);
  }, [count]);

  if (!slides) return <div className="app-kerangka h-[140px] rounded-3xl" />;
  return (
    <section aria-label="Promo">
      <div
        ref={ref}
        onTouchStart={() => (touched.current = true)}
        onScroll={(e) => {
          const el = e.currentTarget;
          setIdx(Math.round(el.scrollLeft / el.clientWidth));
        }}
        className="flex snap-x snap-mandatory overflow-x-auto rounded-3xl [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {slides.map((s) => (
          <div key={s.key} className="w-full shrink-0 snap-center">
            {s.node}
          </div>
        ))}
      </div>
      {slides.length > 1 && (
        <div className="mt-2.5 flex justify-center gap-1.5">
          {slides.map((s, i) => (
            <span
              key={s.key}
              className={cn(
                'h-1.5 rounded-full transition-all duration-300',
                i === idx ? 'w-5 bg-indigo-500' : 'w-1.5 bg-slate-300 dark:bg-slate-700',
              )}
            />
          ))}
        </div>
      )}
    </section>
  );
}
