import type { AlatTeks } from '@/lib/bahasa/teks';

/** Nominal ringkas di Cerita: "Rp1,5 jt" / "Rp150 rb"; bahasa lain memakai bentuk ringkas aplikasi. */
export const uangRingkas = (n: number, { b, ringkas }: AlatTeks): string => {
  if (b !== 'id') return ringkas(n);
  if (n >= 1e6) return `Rp${(n / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 1 })} jt`;
  if (n >= 1e3) return `Rp${Math.round(n / 1e3)} rb`;
  return `Rp${n.toLocaleString('id-ID')}`;
};
