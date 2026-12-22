import { useTeks } from '@/lib/bahasa/teks';
import { formatIDR } from '@/lib/utils';

/** Ringkas: Rp45 rb, Rp1,2 jt, −Rp125 rb (minus ikut diringkas supaya tidak terpotong). */
export const shortRp = (n: number): string => {
  if (n < 0) return `−${shortRp(-n)}`;
  if (n >= 999_500) return `Rp${(n / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 1 })} jt`;
  return n >= 1e3 ? `Rp${Math.round(n / 1e3)} rb` : formatIDR(n);
};

/** Nominal ringkas mengikuti bahasa aktif. */
export function usePendek(): (n: number) => string {
  const { b, ringkas } = useTeks();
  if (b === 'id') return shortRp;
  return (n) => (n < 0 ? `−${ringkas(-n)}` : ringkas(n));
}
