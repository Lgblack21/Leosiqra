import { FEATURES } from "./content.mjs";

export const BENTUK = [
  { id: "chat", label: "Obrolan dua teman", hook: "chat", cta: "kartu", susunan: ["chat", "device", "device", "cta"],
    guide: "Buka dengan scene chat: dua teman ngobrol soal masalahnya, 3–4 balon pendek. Lalu app menjawab masalah itu di dua rekaman." },
  { id: "langkah", label: "Tutorial 3 langkah", hook: "layar", cta: "kiri", susunan: ["hook", "device", "device", "device", "cta"],
    guide: "Hook berisi hasil akhirnya. Tiga scene device dengan field langkah 1, 2, 3. Tiap teks diawali kata kerja: Buka, Ketuk, Lihat." },
  { id: "dulu-sekarang", label: "Dulu vs sekarang", hook: "emoji", cta: "tengah", susunan: ["split", "layar", "device", "cta"],
    guide: "Buka dengan scene split: tiga hal repot di kiri, tiga hal beres di kanan. Lalu bukti di layar aplikasi." },
  { id: "sehari", label: "Sehari bareng satu fitur", hook: "layar", cta: "kartu", susunan: ["hook", "device", "device", "layar", "cta"],
    guide: "Ikuti satu orang dari pagi sampai malam. Dua device punya field jam (07.00, 12.30), malamnya layar penuh dengan jam di depan teksnya." },
  { id: "komentar", label: "Balas komentar", hook: "komentar", cta: "kiri", susunan: ["komentar", "layar", "device", "cta"],
    guide: "Buka dengan pertanyaan pendek yang wajar ditanyakan calon pengguna, ditulis sebagai pertanyaan umum tanpa nama akun. Jawab langsung dengan rekaman layar." },
  { id: "kuis", label: "Tebak dulu", hook: "emoji", cta: "tengah", susunan: ["hook", "quiz", "layar", "cta"],
    guide: "Satu tebakan soal fiturnya atau hitungan pendek yang benar, lalu jawabannya ditunjukkan di layar aplikasi." },
  { id: "layar", label: "Layar penuh", hook: "layar", cta: "kartu", susunan: ["layar", "layar", "layar", "cta"],
    guide: "Tanpa pembuka. Aplikasi langsung tampil penuh sejak detik nol, teks pendek menunjuk apa yang sedang dilihat." },
  { id: "tur", label: "Tur beberapa fitur", hook: "emoji", cta: "tengah", susunan: ["hook", "mozaik", "device", "device", "cta"],
    guide: "Satu tema, fitur hari ini ditambah dua fitur yang sekeluarga. Mozaik memperlihatkan daftarnya, lalu dua rekaman." },
];

export const URUTAN = [
  "langganan", "usahaku", "rapor", "olahraga", "bersama", "savings", "inbox", "peta", "fokus", "kanvas", "debt",
  "stiker", "barang", "scan", "budget", "cerita", "market", "quick", "ladang", "sehat", "ai", "kartu", "transactions",
  "makan", "voice", "wallet", "recurring", "level", "stats", "tax", "offline",
];

const PALET = ["cream", "sunset", "ocean", "mint", "indigo", "rose", "emerald", "neon", "grape", "midnight"];
const LATAR = ["dots", "studio", "waves", "blobs", "bokeh", "grid", "rays"];
const TRANSISI = ["tembus", "kubus", "flip", "whip", "zoom", "rise", "wipe", "slide", "blur", "spin"];
const TEKS = ["sapu", "balik", "jatuh", "pop"];
const HURUF = ["Bricolage Grotesque", "Plus Jakarta Sans", "Archivo Black", "Poppins", "Space Grotesk", "DM Serif Display"];
const SUBTITEL = ["pill", "karaoke", "bold"];
const AWAL = Date.UTC(2026, 11, 29);
const HARI = 86_400_000;

export const tanggalWIB = (d = new Date()) => new Date(d.getTime() + 7 * 3_600_000).toISOString().slice(0, 10);
const ambil = (arr, n) => arr[((n % arr.length) + arr.length) % arr.length];

export const rencana = (tanggal = tanggalWIB()) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggal) || Number.isNaN(Date.parse(`${tanggal}T00:00:00Z`))) throw new Error(`tanggal tidak valid: ${tanggal}`);
  const n = Math.round((Date.parse(`${tanggal}T00:00:00Z`) - AWAL) / HARI);
  const bentuk = ambil(BENTUK, n);
  return {
    tanggal,
    fitur: FEATURES.find((f) => f.id === ambil(URUTAN, n)),
    bentuk,
    style: { palette: ambil(PALET, n), background: ambil(LATAR, n), transition: ambil(TRANSISI, n), font: ambil(HURUF, n), subtitle: ambil(SUBTITEL, n), teks: ambil(TEKS, n) },
  };
};

export const kalender = (dari = tanggalWIB(), jumlah = 31) =>
  Array.from({ length: jumlah }, (_, i) => rencana(new Date(Date.parse(`${dari}T00:00:00Z`) + i * HARI).toISOString().slice(0, 10)));

if (process.argv[1] === import.meta.filename) {
  const [a, b] = process.argv.slice(2);
  if (a === "kalender") for (const r of kalender(b || undefined)) console.log(`${r.tanggal}  ${r.bentuk.label.padEnd(26)} ${r.fitur.name}`);
  else {
    const r = rencana(a);
    console.log(JSON.stringify({ tanggal: r.tanggal, fitur: r.fitur, bentuk: r.bentuk, style: r.style }, null, 2));
  }
}
