// Tulis out/offline-aset.json = daftar berkas yang disimpan di HP supaya aplikasi terpasang
// (PWA/APK) tetap bisa dibuka tanpa internet. Dibaca public/sw.js; dijalankan sesudah build.
// "hp" = tampilan /app + Input Cepat, "web" = halaman utama tampilan web (tablet) + Input Cepat.
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const OUT = fileURLToPath(new URL('../out/', import.meta.url));
// Bagian yang dimuat belakangan (lembar, grafik) ikut disimpan, kecuali pustaka besar yang memang
// butuh internet atau jarang dipakai (peta, Excel, PDF, pemindai).
const MAKS_POTONGAN_TUNDA = 300 * 1024;

// Kamus en/zh (src/lib/bahasa/kamus.ts) dimuat terpisah dan besar, tapi wajib ada tanpa internet.
const KAMUS = /Total saldo\W{1,3}\[/;
// Kamus isi metode & gerakan Olahragaku tidak: halamannya memang butuh internet.
const KAMUS_OLAHRAGA = /pilih jalur yang rata\.\W{1,3}\[/;

const HP = ['/app', '/app/transactions', '/app/wallet', '/app/statistics', '/app/profile', '/app/kategori', '/app/budget', '/app/debts', '/app/savings', '/app/cards', '/app/recurring', '/app/more', '/input-cepat'];
const WEB = ['/app', '/dashboard', '/transactions/input', '/transactions/daily', '/transactions/topup', '/transactions/debt', '/jejak-uang', '/rekening', '/kekayaan', '/laporan', '/cards', '/budget', '/input-cepat'];

const baca = (p) => readFileSync(join(OUT, p), 'utf8');
const ada = (p) => existsSync(join(OUT, p)) && statSync(join(OUT, p)).isFile();

const kumpulkan = (halaman) => {
  const aset = new Set();
  const antre = [];
  const tambah = (p, tunda) => {
    if (aset.has(p) || !ada(p)) return;
    if (tunda && statSync(join(OUT, p)).size > MAKS_POTONGAN_TUNDA && !KAMUS.test(baca(p))) return;
    if (tunda && p.endsWith('.js') && KAMUS_OLAHRAGA.test(baca(p))) return;
    aset.add(p);
    if (/\.(js|css)$/.test(p)) antre.push(p);
  };
  const html = halaman.filter((h) => {
    if (ada(`${h}.html`)) return true;
    console.warn(`tulis-offline: ${h} tidak ada di hasil build, dilewati`);
    return false;
  });
  const txt = [];
  for (const h of html) {
    const isi = baca(`${h}.html`);
    for (const m of isi.matchAll(/_next\/static\/[\w./~-]+\.(?:js|css|woff2)/g)) tambah(`/${m[0]}`);
    for (const m of isi.matchAll(/\/images\/ikon\/[\w./-]+\.(?:png|webp|svg)/g)) if (!m[0].includes('1024')) tambah(m[0]);
    // Data pindah halaman Next (dipakai saat menekan tautan tanpa memuat ulang).
    if (ada(`${h}.txt`)) txt.push(`${h}.txt`);
    const dir = join(OUT, h);
    if (existsSync(dir)) for (const f of readdirSync(dir)) if (/^__next\..*\.txt$/.test(f)) txt.push(`${h}/${f}`);
  }
  while (antre.length) {
    const p = antre.pop();
    const isi = baca(p);
    if (p.endsWith('.css')) {
      for (const m of isi.matchAll(/([\w./~-]+\.woff2)/g)) tambah(`/_next/static/media/${m[1].split('/').pop()}`);
    } else {
      for (const m of isi.matchAll(/static\/chunks\/[\w.~-]+\.(?:js|css)/g)) tambah(`/_next/${m[0]}`, true);
      // Ikon yang dipakai dari kode (mis. layar depan/kunci) juga harus ada tanpa internet.
      for (const m of isi.matchAll(/\/images\/ikon\/[\w./-]+\.(?:png|webp|svg)/g)) if (!m[0].includes('1024')) tambah(m[0]);
    }
  }
  return { halaman: html, aset: [...aset].sort(), txt: txt.sort() };
};

if (!existsSync(OUT)) {
  console.warn('tulis-offline: folder out/ tidak ada, dilewati');
} else {
  const hasil = { hp: kumpulkan(HP), web: kumpulkan(WEB) };
  for (const p of Object.values(hasil)) {
    const h = createHash('sha256');
    for (const f of [...p.halaman.map((x) => `${x}.html`), ...p.txt, ...p.aset]) h.update(f).update(readFileSync(join(OUT, f)));
    p.id = h.digest('hex').slice(0, 16);
  }
  writeFileSync(join(OUT, 'offline-aset.json'), JSON.stringify(hasil) + '\n');
  for (const [nama, p] of Object.entries(hasil)) {
    const mb = [...p.halaman.map((x) => `${x}.html`), ...p.txt, ...p.aset].reduce((s, f) => s + statSync(join(OUT, f)).size, 0) / 1048576;
    console.log(`tulis-offline: ${nama} = ${p.halaman.length} halaman, ${p.aset.length} berkas, ${mb.toFixed(1)} MB`);
  }
}
