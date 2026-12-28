export type Bahasa = 'id' | 'en' | 'zh';
let kini: Bahasa = 'id';

export const setelBahasa = (b: Bahasa) => {
  kini = b;
};
export const bahasaDemo = () => kini;
/** Pilih teks sesuai bahasa pengunjung saat demo dibuka. */
export const L = (id: string, en: string, zh: string) => (kini === 'en' ? en : kini === 'zh' ? zh : id);
