import { useMemo } from 'react';
import { useTeks } from '@/lib/bahasa/teks';
import { parseYmd } from '@/lib/hariLibur';

const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

/** "22 Des" (tahun hanya kalau bukan tahun ini), selalu bahasa Indonesia. */
export const fmtDay = (s: string) => {
  const [y, m, d] = s.split('-').map(Number);
  return `${d} ${BULAN[(m || 1) - 1]}${y !== new Date().getFullYear() ? ` ${y}` : ''}`;
};

/** fmtDay mengikuti bahasa aktif. */
export function useFmtDay(): (s: string) => string {
  const { b, tgl } = useTeks();
  return useMemo(
    () =>
      b === 'id'
        ? fmtDay
        : (s) => {
            const [y, m, d] = s.split('-').map(Number);
            return tgl(new Date(y, (m || 1) - 1, d), {
              day: 'numeric',
              month: 'short',
              ...(y !== new Date().getFullYear() ? { year: 'numeric' as const } : {}),
            });
          },
    [b, tgl],
  );
}

const HARI = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

/** Tanggal jadwal pinjaman: "Sen, 22 Des" / "22 Des" (tahun hanya kalau bukan tahun ini), mengikuti bahasa aktif. */
export function useTglJadwal(): (s: string, hari?: boolean) => string {
  const { b, tgl } = useTeks();
  return useMemo(
    () =>
      (s, hari = false) => {
        if (!s) return '—';
        const d = parseYmd(s);
        const tahun = d.getFullYear() !== new Date().getFullYear();
        if (b === 'id') return `${hari ? `${HARI[d.getDay()]}, ` : ''}${d.getDate()} ${BULAN[d.getMonth()]}${tahun ? ` ${d.getFullYear()}` : ''}`;
        return tgl(d, {
          day: 'numeric',
          month: 'short',
          ...(hari ? { weekday: 'short' as const } : {}),
          ...(tahun ? { year: 'numeric' as const } : {}),
        });
      },
    [b, tgl],
  );
}
