export type Pengelola = {
  nama: string;
  alamat: string;
  emailPrivasi: string;
  telepon: string;
  pse: string;
};
const BATAS: Record<keyof Pengelola, number> = { nama: 120, alamat: 300, emailPrivasi: 120, telepon: 30, pse: 60 };
const POLA: Partial<Record<keyof Pengelola, RegExp>> = {
  emailPrivasi: /^[^\s@]+@leosiqra\.com$/i,
  telepon: /^\+?[\d\s-]{8,30}$/,
};
export const PENGELOLA_BAWAAN: Pengelola = {
  nama: 'Leowenry Ganda',
  alamat: 'Bogor, Jawa Barat, Indonesia',
  emailPrivasi: 'support@leosiqra.com',
  telepon: '',
  pse: '',
};

export const rapikanPengelola = (v: unknown): Pengelola => {
  const o = v && typeof v === 'object' ? (v as Record<string, unknown>) : {};
  return Object.fromEntries(
    (Object.keys(BATAS) as (keyof Pengelola)[]).map((k) => {
      const isi = typeof o[k] === 'string' ? (o[k] as string).replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').trim().slice(0, BATAS[k]) : '';
      return [k, isi && POLA[k] && !POLA[k]!.test(isi) ? PENGELOLA_BAWAAN[k] : isi || PENGELOLA_BAWAAN[k]];
    }),
  ) as Pengelola;
};
