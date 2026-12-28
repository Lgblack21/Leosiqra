export const METODE_KEYS = [
  'isi-piringku',
  'porsi-tangan',
  'makan-sadar',
  'kurangi-gula',
  'minim-olahan',
  'defisit-seimbang',
  'tinggi-protein',
  'volume-eating',
  'rendah-karbo',
  'jendela-12-12',
  'jendela-14-10',
  'jendela-16-8',
  'jendela-18-6',
  'jendela-20-4',
  'puasa-5-2',
  'omad',
  'mediterania',
  'dash',
  'nabati',
  'keto',
] as const;
export type MetodeKey = (typeof METODE_KEYS)[number];

export type Kelompok = 'tanpa-hitung' | 'hitung-kalori' | 'puasa' | 'pola-makan';
export type Tingkat = 'pemula' | 'menengah' | 'lanjut';

export type Pertanyaan =
  | {
      id: string;
      jenis: 'sanggup';
      teks: string;
      inti: boolean;
      bilaTidak: string;
    }
  | {
      id: string;
      jenis: 'paham';
      teks: string;
      pilihan: string[];
      benar: number;
      penjelasan: string;
    };

export type Metode = {
  key: MetodeKey;
  nama: string;
  kelompok: Kelompok;
  tingkat: Tingkat;
  hitungKalori: boolean;
  jendela?: { puasa: number; makan: number };
  emoji: string;
  ringkas: string;
  caraKerja: string[];
  contohHari: { jam: string; isi: string }[];
  kelebihan: string[];
  tantangan: string[];
  hasilRealistis: string;
  bilaMungkin: string;
  catatan?: string;
  pertanyaan: Pertanyaan[];
  alternatif: [MetodeKey, MetodeKey];
};

export const KONDISI = [
  { key: 'jantung', label: 'Penyakit jantung / pernah nyeri dada' },
  { key: 'pingsan', label: 'Pernah pingsan atau pusing berat saat olahraga' },
  { key: 'tensi', label: 'Tekanan darah tinggi' },
  { key: 'diabetes_obat', label: 'Diabetes yang pakai obat atau insulin' },
  { key: 'diabetes', label: 'Gula darah tinggi / diabetes tanpa obat' },
  { key: 'ginjal', label: 'Penyakit ginjal' },
  { key: 'maag', label: 'Maag / GERD berat' },
  { key: 'gangguan_makan', label: 'Pernah punya gangguan makan (makan berlebihan, memuntahkan, dll.)' },
  { key: 'hamil', label: 'Sedang hamil atau menyusui' },
  { key: 'sendi', label: 'Nyeri lutut, pinggang, atau punggung' },
] as const;
export type KondisiKey = (typeof KONDISI)[number]['key'];

export const AKTIVITAS = [
  { key: 'duduk', label: 'Banyak duduk', sub: 'Kerja kantoran, jarang jalan', faktor: 1.2 },
  { key: 'ringan', label: 'Ringan', sub: 'Jalan kaki sesekali, olahraga 1–2×/minggu', faktor: 1.375 },
  { key: 'aktif', label: 'Aktif', sub: 'Olahraga 3–5×/minggu atau kerja banyak bergerak', faktor: 1.55 },
  { key: 'sangat', label: 'Sangat aktif', sub: 'Olahraga berat hampir tiap hari / kerja fisik', faktor: 1.725 },
] as const;
export type AktivitasKey = (typeof AKTIVITAS)[number]['key'];

export type Pengalaman = 'belum' | 'pernah' | 'rutin';
export type Alat = 'tanpa' | 'dumbbell' | 'gym';

export type FitProfile = {
  sex: 'l' | 'p';
  birthYear: number;
  heightCm: number;
  weightKg: number;
  waistCm: number | null;
  activity: AktivitasKey;
  goalKg: number | null;
  conditions: KondisiKey[];
  equipment: Alat;
  experience: Pengalaman;
};

export type GerakanKategori = 'kardio' | 'kekuatan' | 'kelenturan';
export type GerakanAlat = 'tanpa' | 'kursi' | 'dumbbell' | 'gym';
export type Gerakan = {
  key: string;
  nama: string;
  emoji: string;
  kategori: GerakanKategori;
  otot: string;
  alat: GerakanAlat;
  tingkat: Tingkat;
  lowImpact: boolean;
  duduk: boolean;
  satuan: 'ulang' | 'detik' | 'menit';
  bawaan: { set: number; jumlah: number };
  met: number;
  cara: string[];
  tips: string;
  hindariKalau: KondisiKey[];
  gambar?: string;
};
