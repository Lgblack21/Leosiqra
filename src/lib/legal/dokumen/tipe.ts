export type BahasaLegal = 'id' | 'en';
export type Dokumen = {
  path: string;
  judul: Record<BahasaLegal, string>;
  intro: Record<BahasaLegal, string>;
  isi: Record<BahasaLegal, string>;
};
