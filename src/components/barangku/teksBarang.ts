import type { AlatTeks } from '@/lib/bahasa/teks';
import type { ItemCategory, warrantyStatus } from '@/lib/itemValue';

// Teks Barangku yang dirakit dari data (kategori, umur, garansi). Yang disimpan tetap nama kategori Indonesia.

export const teksKategoriBarang = (c: ItemCategory, { tr, kat }: AlatTeks) => (c === 'Lainnya' ? kat(c) : tr(c));

/** Umur barang, mis. "8 bulan", "2 tahun 3 bulan". */
export function teksUmur(months: number, { b, tr }: AlatTeks): string {
  if (months === 0) return b === 'id' ? 'Baru' : tr('Kurang dari sebulan');
  const y = Math.floor(months / 12);
  const m = months % 12;
  return [y ? tr('{n} tahun', { n: y }) : '', m ? tr('{n} bulan', { n: m }) : ''].filter(Boolean).join(' ');
}

export function teksGaransi(w: NonNullable<ReturnType<typeof warrantyStatus>>, { tr, tgl }: AlatTeks): string {
  if (w.days < 0) return tr('Garansi habis');
  if (w.days === 0) return tr('Garansi habis hari ini');
  if (w.tone === 'soon') return tr('Garansi {n} hari lagi', { n: w.days });
  return tr('Garansi s/d {a}', {
    a: tgl(new Date(`${w.until}T00:00:00Z`), { month: 'short', year: 'numeric', timeZone: 'UTC' }),
  });
}
