'use client';

import { Check, Mic } from 'lucide-react';
import { Gelombang } from '@/components/situs/Gelombang';
import { useTeks } from '@/lib/bahasa/teks';

const kartuKecil =
  'melayang absolute z-20 hidden items-center gap-3 rounded-2xl bg-white/95 py-2.5 pl-2.5 pr-4 shadow-[0_20px_40px_-16px_rgba(7,27,89,0.55)] ring-1 ring-white sm:flex';

// Tampilan asli aplikasi (tema Astronot, data contoh) di laptop dan HP, di atas panel biru.
// Tangkapan layarnya di public/images/situs, dalam beberapa ukuran (<img> biasa karena situs diekspor statis,
// next/image tidak membuat ukuran kecil). Ukuran bingkai memakai cqw supaya proporsinya sama di semua lebar.
export function HeroVisual() {
  const { tr } = useTeks();
  return (
    <div className="@container relative mx-auto w-full max-w-[760px]">
      <div className="absolute inset-x-0 bottom-0 top-[9%] overflow-hidden rounded-[28px] bg-[linear-gradient(145deg,#0b3fae_0%,#0865e9_48%,#48a5ff_100%)] shadow-[0_40px_80px_-40px_rgba(8,101,233,0.7)] sm:rounded-[36px]">
        <div aria-hidden className="absolute -right-[12%] -top-[30%] aspect-square w-[70%] rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.32),transparent_68%)]" />
        <Gelombang className="h-[42%]" />
      </div>

      <div className="relative px-[6cqw] pb-[10.5cqw]">
        {/* Laptop */}
        <div className="relative mr-[5cqw]">
          <div className="rounded-t-[2.4cqw] bg-[linear-gradient(160deg,#eef2f8,#9aa6ba_45%,#dfe5ee)] p-[0.35cqw] pb-0 shadow-[0_4cqw_7cqw_-3cqw_rgba(4,16,56,0.7)]">
            <div className="relative rounded-t-[2.1cqw] bg-[#0b0d13] p-[1.3cqw] pt-[2.1cqw]">
              <span aria-hidden className="absolute left-1/2 top-[0.8cqw] h-[0.55cqw] w-[0.55cqw] -translate-x-1/2 rounded-full bg-[#2b3345]" />
              <div className="relative overflow-hidden rounded-[0.6cqw]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/situs/dasbor-web-1120.webp"
                  srcSet="/images/situs/dasbor-web-720.webp 720w, /images/situs/dasbor-web-1120.webp 1120w, /images/situs/dasbor-web.webp 1600w"
                  sizes="(min-width: 1280px) 525px, (min-width: 1024px) 41vw, (min-width: 800px) 610px, 76vw"
                  alt={tr('Dashboard Leosiqra di laptop: saldo bersih, pengeluaran, dan pemasukan bulan ini (data contoh)')}
                  width={1600}
                  height={1000}
                  fetchPriority="high"
                  className="block h-auto w-full"
                />
                <span aria-hidden className="absolute inset-0 bg-[linear-gradient(115deg,rgba(255,255,255,0.16)_0%,rgba(255,255,255,0.03)_26%,transparent_26.2%)]" />
              </div>
            </div>
          </div>
          <div aria-hidden className="relative -mx-[4.2cqw]">
            <div className="h-[1.5cqw] rounded-t-[0.3cqw] bg-[linear-gradient(90deg,#8d99ad,#e9edf4_7%,#cfd7e3_50%,#e9edf4_93%,#8d99ad)]">
              <span className="absolute left-1/2 top-0 h-[0.75cqw] w-[13cqw] -translate-x-1/2 rounded-b-[0.7cqw] bg-[#a3aec0]" />
            </div>
            <div className="h-[0.9cqw] rounded-b-[2cqw] bg-[linear-gradient(#aab5c6,#6f7c92)]" />
            <div className="mx-[3cqw] h-[2.4cqw] rounded-[50%] bg-[#041038]/45 blur-[1.2cqw]" />
          </div>
        </div>

        {/* HP */}
        <div className="absolute bottom-[4.5cqw] right-[3.5cqw] z-10 w-[23.5cqw] rounded-[4cqw] bg-[linear-gradient(140deg,#f4f7fb,#8794aa_38%,#d9e0ea_70%,#77849a)] p-[0.35cqw] shadow-[0_5cqw_7cqw_-2cqw_rgba(4,16,56,0.75)]">
          <span aria-hidden className="absolute -right-[0.35cqw] top-[24%] h-[11%] w-[0.4cqw] rounded-r-full bg-[#8794aa]" />
          <div className="rounded-[3.7cqw] bg-[#0b0d13] p-[0.75cqw]">
            <div className="relative overflow-hidden rounded-[3cqw]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/situs/aplikasi-hp.webp"
                srcSet="/images/situs/aplikasi-hp-280.webp 280w, /images/situs/aplikasi-hp.webp 560w"
                sizes="(min-width: 1280px) 140px, (min-width: 1024px) 11vw, (min-width: 800px) 160px, 20vw"
                alt={tr('Aplikasi Leosiqra di HP: total saldo dan menu utama (data contoh)')}
                width={560}
                height={1212}
                decoding="async"
                className="block h-auto w-full"
              />
              <span aria-hidden className="absolute inset-0 bg-[linear-gradient(120deg,rgba(255,255,255,0.18)_0%,transparent_30%)]" />
            </div>
          </div>
        </div>

        {/* Contoh yang terjadi di dalam aplikasi */}
        <div aria-hidden className={`${kartuKecil} bottom-[1.8cqw] left-[4cqw]`}>
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-blue text-white">
            <Mic size={19} />
          </span>
          <span className="leading-tight">
            <span className="block fs-14 font-bold text-brand-ink">{tr('Makan siang Rp35.000')}</span>
            <span className="mt-1 flex items-center gap-1 fs-12 font-semibold text-emerald-700">
              <Check size={13} strokeWidth={3} /> {tr('Tercatat dari suara')}
            </span>
          </span>
        </div>
      </div>
    </div>
  );
}
