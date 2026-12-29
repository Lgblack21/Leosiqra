'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { useBahasa } from '@/lib/bahasaDepan';
import { ISI_LAYANAN, LAYANAN, TEKS_LAYANAN, URUTAN_LAYANAN, type KunciLayanan } from '@/lib/bahasa/layanan';
import { cn } from '@/lib/utils';

export function LayananLain({ kecuali, className }: { kecuali?: KunciLayanan; className?: string }) {
  const b = useBahasa();
  return (
    <section className={className}>
      <h2 className="fsh-22 font-extrabold leading-tight tracking-[-0.02em] text-brand-navy sm:fsh-28">{TEKS_LAYANAN[b].lain}</h2>
      <ul className={cn('mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2', !kecuali && 'lg:grid-cols-3')}>
        {URUTAN_LAYANAN.filter((k) => k !== kecuali).map((k) => (
          <li key={k}>
            <Link
              href={`/layanan/${k}`}
              className="group flex h-full items-center gap-3.5 rounded-2xl border border-slate-200/80 bg-white p-4 transition-colors hover:border-indigo-300 hover:bg-brand-soft"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={LAYANAN[k].ikon} alt="" width={48} height={48} className="h-12 w-12 shrink-0 rounded-[14px]" />
              <span className="min-w-0 flex-1">
                <span className="block fs-16 font-bold text-brand-navy">{LAYANAN[k].nama}</span>
                <span className="block fs-13 leading-snug text-slate-600">{ISI_LAYANAN[k][b].slogan}</span>
              </span>
              <ArrowRight size={17} aria-hidden className="shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-brand-blue" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
