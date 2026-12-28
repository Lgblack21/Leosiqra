import { readFileSync } from "node:fs";
import { FEATURES } from "./content.mjs";
import { FITUR_LAMA } from "./fitur.mjs";
import { HARI_INTERAKTIF, HARI_SINEMA, hariInteraktif, hariSinema, latarDari } from "./jadwal.mjs";
import { cekSinema, namaWujud, pakaiSinema } from "./sinema/naskah.mjs";

const ISTILAH_GAME = /\b(speedrun|quest|loot|boss|combo|debuff|buff|respawn|spawn|afk|patch notes?|stat screen|save (?:game|point)|checkpoint|fog of war|inventory|farming|season|weekly reset|critical|loadout|hp bar|achievement|unlock|game over|side quest|early game|cooldown|party dompet)\b/i;
const kecil = (t) => String(t ?? "").toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();
const kata = (t) => new Set(kecil(t).split(" ").filter((w) => w.length > 2));
const mirip = (a, b) => {
  const x = kata(a), y = kata(b);
  if (!x.size || !y.size) return 0;
  const sama = [...x].filter((w) => y.has(w)).length;
  return sama / Math.min(x.size, y.size);
};
export const semuaTeks = (s) =>
  [[s.text].flat().join(" "), s.title, s.label, s.question, s.myth, s.fact, s.say, ...(s.items ?? []).map((i) => (typeof i === "string" ? i : i.teks)), ...(s.options ?? []), ...(s.chat ?? []).map((c) => c.teks), s.kiri?.judul, ...(s.kiri?.items ?? []), s.kanan?.judul, ...(s.kanan?.items ?? [])].filter(Boolean).join(" ");
export const pembuka = (s) => (Array.isArray(s?.text) ? s.text.join(" ") : s?.text) || s?.chat?.[0]?.teks || s?.kiri?.judul || s?.question || "";
export const susunan = (scenes) => scenes.map((s) => s.type).join(">");

const cekPembuka = (buka, lama) => {
  const salah = [];
  const kembar = lama.slice(-45).find((h) => h.hook && mirip(h.hook, buka) >= 0.6);
  if (kembar) salah.push(`kalimat pembuka mirip video ${kembar.date}: "${kembar.hook}"`);
  const dua = (t) => kecil(t).split(" ").slice(0, 2).join(" ");
  const awalan = lama.slice(-14).find((h) => h.hook && dua(h.hook) === dua(buka));
  if (awalan) salah.push(`dua kata pertama sama dengan video ${awalan.date}: "${awalan.hook}"`);
  return salah;
};

const cekBedaSinema = (naskah, lama, tanggal) => {
  const salah = cekSinema(naskah), film = lama.filter((h) => h.bentuk === "sinema"), scenes = naskah.scenes ?? [];
  if (!hariSinema(tanggal)) salah.push(`film sinema hanya hari ${HARI_SINEMA}`);
  const game = [...scenes.map(semuaTeks), naskah.caption ?? ""].join(" ").match(ISTILAH_GAME);
  if (game) salah.push(`istilah game "${game[0]}", ganti dengan kata biasa`);
  const wujud = scenes.filter((s) => s.type === "wujud").map(namaWujud), pernah = new Set(film.slice(-3).flatMap((h) => h.wujud ?? []));
  const baru = wujud.filter((w) => !pernah.has(w));
  if (wujud.length && baru.length * 2 < wujud.length) salah.push(`wujud ${wujud.filter((w) => pernah.has(w)).join(", ")} sudah ada di 3 film terakhir, minimal separuh harus baru`);
  const layar = scenes.flatMap((s) => [s.web, s.shot]).filter(Boolean).sort().join(","), sama = film.slice(-4).find((h) => [...(h.shots ?? [])].sort().join(",") === layar);
  if (sama) salah.push(`layar aplikasi yang tampil sama persis dengan film ${sama.date}`);
  if (scenes.length) salah.push(...cekPembuka(pembuka(scenes[0]), lama));
  return salah;
};

export const cekBeda = (naskah, riwayat = [], interaktif = hariInteraktif(process.env.PROMO_TANGGAL || undefined)) => {
  const tanggal = process.env.PROMO_TANGGAL || undefined;
  if (pakaiSinema(naskah)) return cekBedaSinema(naskah, riwayat.filter((h) => h && typeof h === "object"), tanggal);
  const salah = [];
  if (hariSinema(tanggal) && !naskah.cadanganSinema) salah.push(`hari ${HARI_SINEMA} jadwalnya film sinema ("gaya": "sinema"). Video biasa hanya kalau filmnya gagal dibuat, tandai "cadanganSinema": true`);
  const { scenes = [], fitur, bentuk } = naskah;
  const f = FEATURES.find((x) => x.id === fitur);
  if (!f) salah.push(`"fitur" harus salah satu id di content.mjs, sekarang: ${fitur ?? "kosong"}`);
  if (!bentuk) salah.push('"bentuk" kosong, isi nama bentuk videonya, boleh bentuk baru');
  const teks = scenes.map(semuaTeks);
  const game = [...teks, naskah.caption ?? ""].join(" ").match(ISTILAH_GAME);
  if (game && fitur !== "level") salah.push(`istilah game "${game[0]}" bikin isi video tidak jelas, ganti dengan kata biasa`);
  if (f) {
    const depan = kecil(teks.slice(0, 2).join(" "));
    if (!f.kunci.some((k) => depan.includes(k))) salah.push(`dua scene pertama belum menyebut fiturnya (${f.kunci.join(" / ")})`);
    if (f.shots.length) {
      const bukti = scenes.filter((s) => f.shots.includes(s.shot)).length;
      if (!bukti) salah.push(`tidak ada rekaman ${f.name} (shot: ${f.shots.join(", ")})`);
      if (scenes.some((s) => s.type === "phone" && FITUR_LAMA[s.screen] === fitur)) salah.push(`${f.name} sudah punya rekaman asli, jangan pakai ilustrasi phone`);
    }
  }
  const lama = riwayat.filter((h) => h && typeof h === "object");
  const akhir = (n) => lama.slice(-n);
  if (f && akhir(14).some((h) => h.fitur === fitur)) salah.push(`fitur ${f.name} sudah tampil di 14 video terakhir`);
  if (bentuk && akhir(4).some((h) => h.bentuk === bentuk)) salah.push(`bentuk "${bentuk}" sudah dipakai di 4 video terakhir`);
  const urut = susunan(scenes);
  if (akhir(4).some((h) => h.susunan === urut)) salah.push(`susunan scene sama dengan salah satu dari 4 video terakhir (${urut})`);
  const warna = typeof naskah.style?.palette === "string" ? naskah.style.palette : naskah.style?.palette?.name;
  if (warna && akhir(3).some((h) => h.palette === warna)) salah.push(`warna ${warna} sudah dipakai di 3 video terakhir`);
  const latar = naskah.style?.latar?.nama ?? naskah.style?.background;
  if (latar && akhir(5).some((h) => latarDari(h) === latar)) salah.push(`latar ${latar} sudah dipakai di 5 video terakhir`);
  if (!interaktif && scenes.some((s) => s.pilih || s.type === "quiz")) salah.push(`hari ini bukan hari interaktif (${HARI_INTERAKTIF.join(", ")}): hapus pilih A/B dan kuis, tutup dengan ajakan biasa`);
  if (!interaktif && /\bA atau B\b/i.test(teks.join(" "))) salah.push("narasi masih meminta memilih A atau B, padahal hari ini bukan hari interaktif");
  salah.push(...cekPembuka(pembuka(scenes[0]), lama));
  return salah;
};

if (process.argv[1] === import.meta.filename) {
  const berkas = process.argv[2];
  if (!berkas) {
    console.error("Pakai: node beda.mjs <naskah.json>");
    process.exit(2);
  }
  const mentah = JSON.parse(readFileSync(berkas, "utf8"));
  const naskah = mentah.scenes ? mentah : (mentah.script ?? mentah.data?.script ?? mentah);
  let riwayat = [];
  if (process.env.PROMO_SECRET) {
    const { ambilRiwayat } = await import("./api.mjs");
    riwayat = await ambilRiwayat();
  } else console.log("PROMO_SECRET tidak ada: hanya isi naskah yang dicek, riwayat tidak.");
  const salah = cekBeda(naskah, riwayat);
  for (const s of salah) console.log(`❌ ${s}`);
  console.log(salah.length ? "GAGAL: perbaiki dulu." : `✓ beda dari ${riwayat.length} video sebelumnya.`);
  process.exit(salah.length ? 1 : 0);
}
