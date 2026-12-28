import { FEATURES } from "./content.mjs";
import { fiturDari } from "./fitur.mjs";
import { LATAR } from "./latar.mjs";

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

export const HARI_INTERAKTIF = ["Rabu", "Jumat", "Minggu"];
export const HARI_SINEMA = "Sabtu";
const NAMA_HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
const PALET = ["cream", "sunset", "ocean", "mint", "indigo", "rose", "emerald", "neon", "grape", "midnight"];
const TRANSISI = ["tembus", "kubus", "flip", "whip", "zoom", "rise", "wipe", "slide", "blur", "spin"];
const TEKS = ["sapu", "balik", "jatuh", "pop"];
const HURUF = ["Bricolage Grotesque", "Plus Jakarta Sans", "Archivo Black", "Poppins", "Space Grotesk", "DM Serif Display"];
const SUBTITEL = ["pill", "karaoke", "bold"];
const HARI = 86_400_000;

export const tanggalWIB = (d = new Date()) => new Date(d.getTime() + 7 * 3_600_000).toISOString().slice(0, 10);

const waktu = (tanggal) => {
  const t = /^\d{4}-\d{2}-\d{2}$/.test(tanggal) ? Date.parse(`${tanggal}T00:00:00Z`) : NaN;
  if (Number.isNaN(t)) throw new Error(`tanggal tidak valid: ${tanggal}`);
  return t;
};
export const namaHari = (tanggal) => NAMA_HARI[new Date(waktu(tanggal)).getUTCDay()];
export const hariInteraktif = (tanggal = tanggalWIB()) => HARI_INTERAKTIF.includes(namaHari(tanggal));
export const hariSinema = (tanggal = tanggalWIB()) => namaHari(tanggal) === HARI_SINEMA;
export const latarDari = (h) => h.latar ?? h.style?.split?.("/")[0];

const palingLama = (pilihan, riwayat, baca, n) => {
  const terakhir = new Map();
  riwayat.forEach((h, i) => [baca(h)].flat().forEach((x) => terakhir.set(x, i)));
  return pilihan
    .map((x, i) => ({ x, lalu: terakhir.get(x) ?? -1, i: (i - (n % pilihan.length) + pilihan.length) % pilihan.length }))
    .sort((a, b) => a.lalu - b.lalu || a.i - b.i)
    .map((y) => y.x);
};

export const bahan = (tanggal = tanggalWIB(), riwayat = []) => {
  const n = Math.round(waktu(tanggal) / HARI);
  const lama = riwayat.filter((h) => h && typeof h === "object");
  const interaktif = hariInteraktif(tanggal);
  const potong = (i) => (h) => (h.style?.split?.("/") ?? [])[i];
  return {
    tanggal,
    hari: namaHari(tanggal),
    interaktif,
    fitur: palingLama(URUTAN, lama, fiturDari, n).map((id) => FEATURES.find((f) => f.id === id)),
    bentuk: palingLama(BENTUK.map((b) => b.id), lama, (h) => h.bentuk, n).map((id) => BENTUK.find((b) => b.id === id)).filter((b) => interaktif || b.id !== "kuis"),
    palette: palingLama(PALET, lama, (h) => h.palette, n),
    background: palingLama(Object.keys(LATAR), lama, latarDari, n),
    transition: palingLama(TRANSISI, lama, potong(1), n),
    font: palingLama(HURUF, lama, potong(2), n),
    subtitle: palingLama(SUBTITEL, lama, potong(3), n),
    teks: palingLama(TEKS, lama, (h) => h.teks, n),
  };
};

export const rencana = (tanggal, riwayat) => {
  const b = bahan(tanggal, riwayat);
  const { palette, background, transition, font, subtitle, teks } = b;
  const style = Object.fromEntries(Object.entries({ palette, background, transition, font, subtitle, teks }).map(([k, v]) => [k, v[0]]));
  return { tanggal: b.tanggal, interaktif: b.interaktif, fitur: b.fitur[0], bentuk: b.bentuk[0], style };
};

if (process.argv[1] === import.meta.filename) {
  const { ambilRiwayat } = await import("./api.mjs");
  const riwayat = process.env.PROMO_SECRET ? await ambilRiwayat() : [];
  if (!process.env.PROMO_SECRET) console.log("PROMO_SECRET tidak ada: riwayat tidak ikut dihitung.\n");
  const b = bahan(process.argv[2], riwayat);
  console.log(`${b.hari} ${b.tanggal}: ${b.interaktif ? "HARI INTERAKTIF, boleh pakai pilih A/B dan kuis" : "video biasa, tanpa pilih A/B dan kuis"} (hari interaktif: ${HARI_INTERAKTIF.join(", ")})\n`);
  if (hariSinema(b.tanggal)) {
    console.log(`HARI FILM SINEMA: buat naskah "gaya": "sinema", lihat "Film sinema" di ROUTINE.md. Film sebelumnya:`);
    for (const h of riwayat.filter((x) => x.bentuk === "sinema").slice(-6)) console.log(`- ${h.date} "${h.hook}" | ${h.topic} | wujud ${(h.wujud ?? []).join(", ")} | layar ${(h.shots ?? []).join(", ")} | ${h.palette}`);
    console.log("");
  }
  console.log("Fitur, dari yang paling lama tidak tampil:");
  for (const f of b.fitur) console.log(`- ${f.id}: ${f.name}. ${f.fact} Masalah: ${f.masalah} Rekaman: ${f.shots.join(", ") || "belum ada, pakai phone"}`);
  console.log("\nBentuk yang sudah ada (boleh bikin bentuk baru):");
  for (const x of b.bentuk) console.log(`- ${x.id} (${x.susunan.join(" > ")}): ${x.guide}`);
  for (const k of ["palette", "background", "transition", "font", "subtitle", "teks"]) console.log(`\n${k}, dari yang paling lama tidak dipakai: ${b[k].join(", ")}`);
  console.log("\n10 video terakhir:");
  for (const h of riwayat.slice(-10)) console.log(`- ${h.date} ${fiturDari(h).join("+") || h.topic} | ${h.bentuk ?? h.format} | ${h.palette} | ${latarDari(h) ?? "-"} | "${h.hook ?? ""}"${h.rating ? ` | rating ${h.rating}` : ""}`);
}
