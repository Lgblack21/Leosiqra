'use client';

import Image from 'next/image';
import Link from 'next/link';
import { LogoTulisan } from '@/components/brand/LogoTulisan';
import { useTeks } from '@/lib/bahasa/teks';

// Lambang + tulisan Leosiqra (gambar resmi), tautan ke beranda.
export function Merek({ putih = false, tinggi = 28 }: { putih?: boolean; tinggi?: number }) {
  const { tr } = useTeks(true);
  return (
    <Link href="/" aria-label={tr('Leosiqra, ke beranda')} className="inline-flex shrink-0 items-center gap-2.5 rounded-lg">
      <Image src="/images/ikon/lambang-112.webp" alt="" width={36} height={36} priority={!putih} className="h-9 w-9 object-contain" />
      <LogoTulisan tinggi={tinggi} putih={putih} />
    </Link>
  );
}
