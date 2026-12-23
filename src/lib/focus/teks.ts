import type { AlatTeks } from '@/lib/bahasa/teks';
import { FOCUS_KINDS, type FocusKind } from './store';

/** Nama kegiatan. "Baca", "Belajar", dan "Lainnya" punya arti lain di layar lain, jadi punya kunci sendiri. */
export const namaKegiatan = (id: FocusKind, { b, tr, kat, trBebas }: AlatTeks): string => {
  const label = FOCUS_KINDS.find((k) => k.id === id)?.label ?? 'Fokus';
  if (b === 'id') return label;
  if (id === 'belajar') return tr('Kegiatan belajar');
  if (id === 'baca') return tr('Kegiatan membaca');
  if (id === 'lainnya') return kat('Lainnya');
  return trBebas(label);
};

/** Lama fokus: "45 mnt" / "2 j 5 mnt". */
export const lamaFokus = (sec: number, { tr }: AlatTeks): string => {
  const m = Math.round(sec / 60);
  if (m < 60) return tr('{n} mnt', { n: m });
  const h = Math.floor(m / 60);
  return m % 60 ? tr('{a} j {b} mnt', { a: h, b: m % 60 }) : tr('{n} j', { n: h });
};
