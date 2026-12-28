/**
 * Dokumen legal ditulis sebagai teks biasa dua bahasa. Bentuk `isi`: `## id | Judul` membuka bagian baru,
 * `- ` daftar, `1. ` langkah, `| a | b |` tabel (baris pertama = judul kolom), selain itu paragraf.
 * **tebal** dan [tautan](/alamat) boleh dipakai. ID bagian sama di kedua bahasa supaya tautan #… tetap jalan.
 */
export type BahasaLegal = 'id' | 'en';
export type Dokumen = {
  path: string;
  judul: Record<BahasaLegal, string>;
  intro: Record<BahasaLegal, string>;
  isi: Record<BahasaLegal, string>;
};
