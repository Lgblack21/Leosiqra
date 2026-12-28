#!/usr/bin/env node
// Naikkan versi Leosiqra. Ada dua jalur nomor:
//
// Versi Web (situs + PWA) → "version" di package.json + package-lock.json + CHANGELOG.md
//   npm run versi -- patch "Perbaikan saldo transfer valas"
//   npm run versi -- minor "Fitur Cerita Hari Ini"
//   npm run versi -- major "Tampilan baru seluruh aplikasi"
//
// Versi Aplikasi (APK Android + iOS) → "appVersion" di package.json + CHANGELOG-APP.md.
// Hanya kalau bagian native berubah (android/, ios/, capacitor.config.ts, plugin @capacitor).
//   npm run versi -- app patch "Warna bilah status diperbaiki"
//
// Aturan memilih jenis ada di bagian atas CHANGELOG.md / CHANGELOG-APP.md. Script ini TIDAK
// commit, tag, atau deploy — tag web-vX.Y.Z / app-vX.Y.Z dibuat workflow setelah live.
import { readFileSync, writeFileSync } from 'node:fs';

const args = process.argv.slice(2);
const app = args[0] === 'app';
if (app) args.shift();
const [jenis, ...ringkasan] = args;
if (!['patch', 'minor', 'major'].includes(jenis)) {
  console.error('Pakai: npm run versi -- [app] patch|minor|major "ringkasan singkat"');
  process.exit(1);
}

const pkgPath = new URL('../package.json', import.meta.url);
const lockPath = new URL('../package-lock.json', import.meta.url);
const logPath = new URL(app ? '../CHANGELOG-APP.md' : '../CHANGELOG.md', import.meta.url);

const pkgText = readFileSync(pkgPath, 'utf8');
const pkg = JSON.parse(pkgText);
const kunci = app ? 'appVersion' : 'version';
const lama = pkg[kunci];
const m = /^(\d+)\.(\d+)\.(\d+)$/.exec(lama ?? '');
if (!m) {
  console.error(`"${kunci}" sekarang tidak berformat X.Y.Z: ${lama}`);
  process.exit(1);
}
let [maj, min, pat] = m.slice(1).map(Number);
if (jenis === 'major') [maj, min, pat] = [maj + 1, 0, 0];
else if (jenis === 'minor') [min, pat] = [min + 1, 0];
else pat += 1;
const baru = `${maj}.${min}.${pat}`;

// Ganti hanya baris itu supaya format file lain tidak berubah.
writeFileSync(pkgPath, pkgText.replace(`"${kunci}": "${lama}"`, `"${kunci}": "${baru}"`));
if (!app) {
  // package-lock.json hanya menyimpan "version" (appVersion bukan field npm).
  const lock = readFileSync(lockPath, 'utf8');
  const lockNew = lock
    .replace(new RegExp(`^(  "version": )"${lama}"`, 'm'), `$1"${baru}"`)
    .replace(new RegExp(`^(      "version": )"${lama}"`, 'm'), `$1"${baru}"`);
  writeFileSync(lockPath, lockNew);
}

const tanggal = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const [th, bl, hr] = tanggal.split('-').map(Number);
const log = readFileSync(logPath, 'utf8');
const anchor = '<!-- rilis-baru -->';
const peta = '<!-- peta-baru -->';
const namaLog = app ? 'CHANGELOG-APP.md' : 'CHANGELOG.md';
// CHANGELOG-APP.md tidak punya tabel peta versi — cukup penanda rilis.
for (const a of app ? [anchor] : [anchor, peta]) {
  if (!log.includes(a)) {
    console.error(`${namaLog} tidak punya penanda ${a}`);
    process.exit(1);
  }
}
const judul = ringkasan.join(' ').trim();
if (!judul) console.warn('Tanpa ringkasan — isi judul versi di CHANGELOG.md (tampil di Riwayat versi aplikasi).');
// Satu baris kosong antar-entri; judul ikut tampil di halaman Riwayat versi.
const entri = `${anchor}\n\n## ${baru} — ${tanggal} — ${judul || '(judul singkat)'}\n\n- (tulis perubahan yang terasa user di sini)\n`;
const baris = `| ${baru} | ${hr} ${BULAN[bl - 1]} ${th} | ${judul || '(judul singkat)'} |\n${peta}`;
let logBaru = log.replace(`${anchor}\n`, entri);
if (!app) logBaru = logBaru.replace(peta, baris);
writeFileSync(logPath, logBaru);

console.log(
  `Versi ${app ? 'Aplikasi' : 'Web'} ${lama} → ${baru}. Lengkapi catatan ${baru} di ${namaLog}, lalu commit.`,
);
