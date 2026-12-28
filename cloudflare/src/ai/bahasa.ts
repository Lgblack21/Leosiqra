import { type BahasaUser } from "../dasar/bahasa";

export const aturanBahasaAi = (b: BahasaUser, khusus = "") =>
  b === "id"
    ? ""
    : `\n\nBAHASA JAWABAN (WAJIB, mengalahkan aturan bahasa di atas): tulis semua teks untuk pengguna dalam ${
        b === "en" ? "bahasa Inggris yang santai dan jelas" : "bahasa Mandarin aksara sederhana yang santai dan jelas (sapa dengan 你)"
      }. Nama dari data pengguna (rekening, kategori, catatan) ditulis apa adanya. Nominal rupiah ditulis lengkap dengan titik ribuan (mis. Rp12.500.000), tanpa kata "juta" atau "ribu".${khusus ? ` ${khusus}` : ""}`;

export const BAHASA_JSON = "Kunci JSON dan nilai pilihan yang sudah ditentukan di atas TIDAK diterjemahkan.";
