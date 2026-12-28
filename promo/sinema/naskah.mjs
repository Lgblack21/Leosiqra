import { FEATURES } from "../content.mjs";
import { SHOTS, WEB } from "../record.mjs";
import { JENIS_BAGIAN, WUJUD } from "./wujud.mjs";

export const NUANSA = ["biru", "ungu", "toska"];
export const BATAS = { kata: 95, detik: 59 };
const JENIS = ["koin", "wujud", "kumpul", "logo", "laptop", "hp", "berdua", "penutup"];
const DASAR = { koin: 4.2, wujud: 2.7, kumpul: 3.4, logo: 3.3, laptop: 4.2, hp: 4.2, berdua: 3.4, penutup: 7.4 };
const JEDA = { logo: 0.95, penutup: 0.8, koin: 0.5, laptop: 0.7, hp: 0.4 };
const KETUK = 2.4;
const kata = (t) => String(t ?? "").trim().split(/\s+/).filter(Boolean);

export const namaWujud = (s) => (s.tulisan ? "tulisan" : s.bagian ? s.nama || "buatan" : s.wujud);
export const pakaiSinema = (naskah) => naskah?.gaya === "sinema";

const cekBagian = (bagian) => {
  if (!Array.isArray(bagian) || !bagian.length || bagian.length > 60) return "bagian harus berisi 1 sampai 60 benda";
  const angka = (a, n) => Array.isArray(a) && a.length === n && a.every(Number.isFinite);
  for (const b of bagian) {
    if (!JENIS_BAGIAN.includes(b.jenis)) return `jenis "${b.jenis}" tidak dikenal (${JENIS_BAGIAN.join(", ")})`;
    if (b.jenis === "kotak" && !angka(b.ukuran, 3)) return "kotak butuh ukuran [lebar, tinggi, dalam]";
    if (b.jenis === "datar" && !(b.titik?.length >= 3 && b.titik.every((p) => angka(p, 2)) && b.tebal > 0)) return "datar butuh titik [[x, y], …] dan tebal";
    if (!["kotak", "datar"].includes(b.jenis) && !(b.jari > 0)) return `${b.jenis} butuh jari`;
    if (["tabung", "kapsul"].includes(b.jenis) && !(b.tinggi > 0)) return `${b.jenis} butuh tinggi`;
    if (b.jenis === "cincin" && !(b.tebal > 0)) return "cincin butuh tebal";
    for (const k of ["posisi", "putar"]) if (b[k] && !angka(b[k], 3)) return `${k} harus tiga angka`;
  }
  return null;
};

export const cekSinema = (naskah) => {
  const salah = [];
  const s = naskah.scenes ?? [];
  const urut = s.map((x) => JENIS.indexOf(x.type));
  const banyak = (t) => s.filter((x) => x.type === t).length;
  if (urut.some((i) => i < 0)) salah.push(`jenis adegan sinema hanya ${JENIS.join(", ")}`);
  if (urut.some((x, i) => i && x < urut[i - 1])) salah.push(`urutan adegan harus ${JENIS.join(" > ")}`);
  for (const t of ["kumpul", "logo", "penutup"]) if (banyak(t) !== 1) salah.push(`harus ada tepat satu adegan ${t}`);
  if (banyak("koin") > 2) salah.push("adegan koin maksimal dua");
  if (!banyak("wujud") || banyak("wujud") > 5) salah.push("adegan wujud harus satu sampai lima");
  if (!banyak("laptop") && !banyak("hp")) salah.push("harus ada adegan laptop atau hp yang menampilkan aplikasi");
  if (banyak("berdua") > 1) salah.push("adegan berdua maksimal satu");
  if (naskah.nuansa && !NUANSA.includes(naskah.nuansa)) salah.push(`nuansa hanya ${NUANSA.join(", ")}`);
  let punyaWeb = false, punyaHp = false;
  s.forEach((x, i) => {
    const nama = `adegan ${i + 1} (${x.type})`;
    if (x.text !== undefined && !(Array.isArray(x.text) && x.text.length <= 3 && x.text.every((t) => typeof t === "string" && t.trim() && t.length <= 30))) salah.push(`${nama}: text harus daftar 1 sampai 3 baris, tiap baris maksimal 30 huruf`);
    if (x.type !== "logo" && !x.text?.length) salah.push(`${nama}: text kosong`);
    if (x.type === "logo" && x.text) salah.push(`${nama}: logo tidak memakai text`);
    if (!kata(x.say).length) salah.push(`${nama}: say kosong`);
    if (/\d/.test(x.say ?? "")) salah.push(`${nama}: tulis angka di say dengan kata`);
    if (x.type === "wujud") {
      if ([x.wujud, x.bagian, x.tulisan].filter(Boolean).length !== 1) salah.push(`${nama}: isi salah satu dari wujud, bagian, atau tulisan`);
      if (x.wujud && !WUJUD[x.wujud]) salah.push(`${nama}: wujud "${x.wujud}" tidak ada (${Object.keys(WUJUD).join(", ")}), atau buat sendiri lewat bagian`);
      if (x.tulisan && !(Array.isArray(x.tulisan) && x.tulisan.length <= 4 && x.tulisan.every((t) => typeof t === "string" && t.length <= 12))) salah.push(`${nama}: tulisan maksimal 4 baris, 12 huruf per baris`);
      const rusak = x.bagian && cekBagian(x.bagian);
      if (rusak) salah.push(`${nama}: ${rusak}`);
    }
    if (x.web) { punyaWeb = true; if (!WEB[x.web]) salah.push(`${nama}: web "${x.web}" tidak ada (${Object.keys(WEB).join(", ")})`); }
    if (x.shot) { punyaHp = true; if (!SHOTS[x.shot] || SHOTS[x.shot].publik) salah.push(`${nama}: shot "${x.shot}" tidak ada`); }
    if (x.type === "laptop" && !x.web) salah.push(`${nama}: isi web`);
    if (x.type === "hp" && !x.shot) salah.push(`${nama}: isi shot`);
    if (x.type === "berdua" && !(punyaWeb && punyaHp)) salah.push(`${nama}: isi web dan shot, atau tampilkan dulu lewat adegan laptop dan hp`);
  });
  const total = s.reduce((n, x) => n + kata(x.say).length, 0);
  if (total > BATAS.kata) salah.push(`total say ${total} kata, maksimal ${BATAS.kata}`);
  if (naskah.fitur && !FEATURES.some((f) => f.id === naskah.fitur)) salah.push(`fitur "${naskah.fitur}" tidak ada di content.mjs`);
  if (!naskah.topic || !naskah.caption || !(naskah.hashtags?.length >= 5)) salah.push("topic, caption, dan minimal 5 hashtags harus diisi");
  return salah;
};

const kecil = (t) => t.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
const waktuBaris = (x, mulai, lama) => {
  const ucap = kata(x.say).map(kecil), huruf = ucap.map((k) => k.length + 1), semua = huruf.reduce((a, b) => a + b, 0) || 1;
  let dari = 0;
  return (x.text ?? []).map((baris, j) => {
    const awal = kata(baris).map(kecil), i = ucap.findIndex((k, n) => n >= dari && k === awal[0] && (awal.length < 2 || ucap[n + 1] === awal[1]));
    if (i < 0) return +(mulai + j * 0.45).toFixed(3);
    dari = i + 1;
    return +(mulai + (huruf.slice(0, i).reduce((a, b) => a + b, 0) / semua) * lama).toFixed(3);
  });
};

export const aturWaktu = (scenes, lama) => {
  scenes.forEach((x, i) => {
    x.jeda = JEDA[x.type] ?? 0.35;
    x.dur = Math.max(DASAR[x.type], x.jeda + lama[i] + (x.type === "penutup" ? 2.6 : 0.5));
  });
  const kelompok = [["koin", "wujud", "kumpul"], ["logo", "laptop", "hp", "berdua"]];
  for (const jenis of kelompok) {
    const isi = scenes.filter((x) => jenis.includes(x.type)), panjang = isi.reduce((n, x) => n + x.dur, 0);
    const bagi = isi.filter((x) => x.type !== "logo"), kurang = Math.ceil(panjang / KETUK - 0.02) * KETUK - panjang;
    for (const x of bagi) x.dur += kurang / bagi.length;
  }
  let t = 0;
  for (const [i, x] of scenes.entries()) {
    x.start = +t.toFixed(3);
    t += x.dur;
    x.dur = +x.dur.toFixed(3);
    x.waktu = waktuBaris(x, x.start + x.jeda, lama[i]);
  }
  const akhir = scenes.at(-1);
  akhir.waktu = akhir.waktu.map((w, j) => Math.max(w, akhir.start + 1.1 + j * 0.5));
  akhir.waktuAlamat = +Math.min(Math.max(akhir.waktu.at(-1) + 1.3, akhir.start + akhir.jeda + lama.at(-1) - 1), akhir.start + akhir.dur - 2.4).toFixed(3);
  return +t.toFixed(3);
};
