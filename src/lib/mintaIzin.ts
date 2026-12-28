import type { JenisIzin } from './persetujuan';

type Penangan = (jenis: JenisIzin) => Promise<boolean>;
let penangan: Penangan | null = null;
const berjalan = new Map<JenisIzin, Promise<boolean>>();

export const pasangPenanganIzin = (fn: Penangan | null) => {
  penangan = fn;
};

export const mintaIzin = (jenis: JenisIzin): Promise<boolean> => {
  if (!penangan) return Promise.resolve(false);
  const ada = berjalan.get(jenis);
  if (ada) return ada;
  const p = penangan(jenis).finally(() => berjalan.delete(jenis));
  berjalan.set(jenis, p);
  return p;
};
