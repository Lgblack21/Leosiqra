/** Angka acak yang selalu sama untuk kunci yang sama, jadi isi demo konsisten untuk tanggal yang sama. */
export const acak = (kunci: string) => {
  let h = 1779033703 ^ kunci.length;
  for (let i = 0; i < kunci.length; i++) {
    h = Math.imul(h ^ kunci.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  const angka = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    angka,
    antara: (min: number, maks: number, kelipatan = 1) => Math.round((min + angka() * (maks - min)) / kelipatan) * kelipatan,
    pilih: <T,>(isi: readonly T[]) => isi[Math.floor(angka() * isi.length)],
  };
};
