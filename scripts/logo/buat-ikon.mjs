#!/usr/bin/env node
// Membuat semua ikon Leosiqra + keluarga (Input Cepat, Olahragaku, Tim) dari satu sumber.
//   node scripts/logo/buat-ikon.mjs
// Sumber: sumber/ikon-asli.png (gambar dari Bos, acuan bentuk), sumber/tulisan-putih.png (logo tulisan),
// sumber/olahragaku-asli.png. Emblem L digambar ulang sebagai vektor supaya tajam di semua ukuran.
// Kalau gambarnya berubah, ganti juga nama file di public/images/ikon: PWA & CDN menyimpan ikon per URL.
// Layar pembuka (public/splash, drawable splash Android, Splash iOS) dibuat oleh buat-splash.mjs.
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const akar = fileURLToPath(new URL('../../', import.meta.url));
const sumber = fileURLToPath(new URL('./sumber/', import.meta.url));
const IKON = `${akar}public/images/ikon/`;
const RES = `${akar}android/app/src/main/res/`;
mkdirSync(IKON, { recursive: true });

// Kanvas = kotak ikon asli (1130×1130, digeser dari gambar 1254×1254 sebesar 60).
const S = 1130;

const WARNA = {
  leosiqra: { a: ['#00308F', '#0A55C4'], b: ['#0B5FE0', '#3B9BFF', '#0A62DE'], c: ['#0A3FC0', '#0030B4'], kilau: '#0043A8' },
  'input-cepat': { a: ['#3A1FA8', '#5B3BD8'], b: ['#6D3BF0', '#A58BFF', '#6A35E6'], c: ['#5226CC', '#3F1AA8'], kilau: '#3A2BB0' },
  olahragaku: { a: ['#006B86', '#0A93A0'], b: ['#0A9DAA', '#3FE0B4', '#12B596'], c: ['#078C92', '#05707F'], kilau: '#005A9A' },
  tim: { a: ['#00589E', '#0A80C8'], b: ['#0B8EDC', '#5BD0FF', '#0F9BE6'], c: ['#0A72BE', '#075A9C'], kilau: '#004F9E' },
};

const latar = (nama) => {
  const w = WARNA[nama];
  return `
  <defs>
    <linearGradient id="dasar" x1="0" y1="0" x2=".25" y2="1">
      <stop offset="0" stop-color="#001E78"/><stop offset=".45" stop-color="#000C56"/><stop offset="1" stop-color="#00104F"/>
    </linearGradient>
    <radialGradient id="kilau" cx=".3" cy="0" r=".62">
      <stop offset="0" stop-color="${w.kilau}"/><stop offset="1" stop-color="${w.kilau}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="wa" x1="0" y1="1" x2=".9" y2="0"><stop offset="0" stop-color="${w.a[0]}"/><stop offset=".6" stop-color="${w.a[1]}"/><stop offset="1" stop-color="${w.a[0]}"/></linearGradient>
    <linearGradient id="wb" x1="0" y1="1" x2="1" y2=".1"><stop offset="0" stop-color="${w.b[0]}"/><stop offset=".62" stop-color="${w.b[1]}"/><stop offset="1" stop-color="${w.b[2]}"/></linearGradient>
    <linearGradient id="wc" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${w.c[0]}"/><stop offset="1" stop-color="${w.c[1]}"/></linearGradient>
  </defs>
  <rect width="${S}" height="${S}" fill="url(#dasar)"/>
  <rect width="${S}" height="${S}" fill="url(#kilau)"/>
  <path d="M0 1070 C140 985 280 946 420 946 C540 946 640 975 760 1022 L700 1130 L0 1130 Z" fill="url(#wa)" opacity=".9"/>
  <path d="M225 1130 C370 1068 480 1072 590 1040 C790 982 890 868 1130 826 L1130 1010 L520 1130 Z" fill="url(#wb)"/>
  <path d="M510 1130 C690 1052 830 960 1130 1012 L1130 1130 Z" fill="url(#wc)"/>`;
};

// Emblem L — koordinat 0–1560, posisi aslinya di kotak ikon: geser (310,175), skala 1/3.
const EMBLEM = `
  <defs>
    <linearGradient id="d1" gradientUnits="userSpaceOnUse" x1="440" y1="330" x2="250" y2="1400"><stop offset="0" stop-color="#fff"/><stop offset=".22" stop-color="#EDF3FF"/><stop offset=".58" stop-color="#8DB2FF"/><stop offset="1" stop-color="#3F87FF"/></linearGradient>
    <linearGradient id="d2" gradientUnits="userSpaceOnUse" x1="1300" y1="1000" x2="560" y2="1520"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#C3D4FF"/><stop offset="1" stop-color="#6EA2FF"/></linearGradient>
    <linearGradient id="d3" gradientUnits="userSpaceOnUse" x1="180" y1="1440" x2="660" y2="800"><stop offset="0" stop-color="#0092FF"/><stop offset=".28" stop-color="#005CFF"/><stop offset=".6" stop-color="#0040E4"/><stop offset="1" stop-color="#3F86FF"/></linearGradient>
  </defs>
  <path d="M647 690 L647 1100 L345 1489 L330 1489 C255 1489 190 1445 140 1372 C170 1240 260 1090 420 1000 Z" fill="url(#d3)"/>
  <path d="M647 70 Q647 58 634 61 C480 92 330 165 215 275 C125 360 78 465 78 575 L78 1195 C78 1262 102 1322 142 1377 C165 1285 222 1215 300 1147 C390 1070 480 1015 550 932 C608 862 647 780 647 690 Z" fill="url(#d1)"/>
  <path d="M328 1489 C368 1310 480 1165 650 1080 C770 1015 885 981 1010 981 L1465 981 Q1475 981 1473 992 C1436 1275 1235 1489 970 1489 Z" fill="url(#d2)"/>`;

const PETIR = `
  <defs><linearGradient id="p1" x1=".6" y1="0" x2=".35" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="#EEF0FF"/><stop offset="1" stop-color="#9C93FF"/></linearGradient>
  <linearGradient id="p2" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C9BBFF"/><stop offset="1" stop-color="#7340FF"/></linearGradient></defs>
  <path d="M610 215 L335 580 L515 580 L455 855 L765 460 L575 460 Z" fill="url(#p1)" stroke="url(#p1)" stroke-width="34" stroke-linejoin="round"/>
  <path d="M700 800 Q700 660 840 660 L900 660 Q912 660 912 672 L912 730 Q912 870 772 870 L712 870 Q700 870 700 858 Z" fill="url(#p2)"/>
  <path d="M806 718 V812 M759 765 H853" stroke="#fff" stroke-width="24" stroke-linecap="round"/>`;

const ORANG = `
  <defs><linearGradient id="t1" x1=".6" y1="0" x2=".4" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#EAF4FF"/><stop offset="1" stop-color="#7FB6FF"/></linearGradient>
  <linearGradient id="t2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5CC4FF"/><stop offset="1" stop-color="#0A6BE8"/></linearGradient></defs>
  <g fill="url(#t2)"><circle cx="345" cy="425" r="82"/><circle cx="785" cy="425" r="82"/>
  <path d="M185 745 C185 610 255 545 350 545 C445 545 500 610 500 745 Z"/><path d="M945 745 C945 610 875 545 780 545 C685 545 630 610 630 745 Z"/></g>
  <circle cx="565" cy="370" r="118" fill="url(#t1)"/>
  <path d="M335 790 C335 610 430 525 565 525 C700 525 795 610 795 790 Q795 812 773 812 L357 812 Q335 812 335 790 Z" fill="url(#t1)" stroke="#000F58" stroke-width="22"/>`;

const svg = (isi, sisi = S) =>
  Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1130" height="1130" viewBox="0 0 ${sisi} ${sisi}">${isi}</svg>`);
const png = (isi) => sharp(svg(isi)).png().toBuffer();
const kosong = () => sharp({ create: { width: S, height: S, channels: 4, background: '#0000' } });
const tempel = (lapis) => kosong().composite(lapis).png().toBuffer();

/** Kecilkan gambar kanvas penuh di sekitar titik tengah, tetap di kanvas 1130 (skala ≤ 1). */
async function skala(buf, k) {
  const n = Math.round(S * k);
  const kecil = await sharp(buf).resize(n, n).toBuffer();
  const o = Math.round((S - n) / 2);
  return tempel([{ input: kecil, left: o, top: o }]);
}

/** Potong ruang kosong, lalu pasang di tengah kanvas dengan sisi terpanjang `sisi`. */
async function tengah(buf, sisi, dy = 0) {
  const { data, info } = await sharp(await sharp(buf).trim().toBuffer())
    .resize(sisi, sisi, { fit: 'inside' })
    .png()
    .toBuffer({ resolveWithObject: true });
  return tempel([{ input: data, left: Math.round((S - info.width) / 2), top: Math.round((S - info.height) / 2) + dy }]);
}

/** Olahragaku: logo asli untuk latar terang → bagian biru tua jadi putih/biru muda, hijau-toska tetap. */
async function olahragaku(y0, y1) {
  const { data, info } = await sharp(`${sumber}olahragaku-asli.png`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const out = Buffer.alloc(data.length);
  const jepit = (v) => Math.min(1, Math.max(0, v));
  for (let y = y0; y < y1; y++) {
    const pinggir = y > 390 ? 100 : 40; // gelombang di pojok bawah logo asli tidak ikut
    for (let x = pinggir; x < info.width - pinggir; x++) {
      const i = (y * info.width + x) * 4;
      const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
      const alfa = jepit((242 - r - 32) / 150);
      const terang = (0.3 * r + 0.59 * g + 0.11 * b) / 255;
      const t = jepit(terang * 1.9);
      const putih = [255 - 125 * t, 255 - 75 * t, 255];
      const hijau = g - r > 0.3 * (255 - r) && g - b > -25;
      const cerah = hijau ? Math.max(1.1, Math.min(1.7, 215 / g)) : 1.1;
      const warna = [r, g, b].map((v) => Math.min(255, v * cerah));
      // Piksel tepi (alfa < 1) sudah tercampur latar putih, warnanya tidak bisa dipercaya → putih saja kecuali hijau.
      const w = hijau ? 1 : alfa < 1 ? 0 : jepit((g - 95) / 35) * jepit((g - b + 90) / 40);
      for (let k = 0; k < 3; k++) out[i + k] = Math.round(putih[k] * (1 - w) + warna[k] * w);
      out[i + 3] = Math.round(alfa * 255);
    }
  }
  return sharp(out, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toBuffer();
}

const bulat = (r) => svg(`<rect width="${S}" height="${S}" rx="${r}" fill="#fff"/>`);
const potong = (buf, r) => sharp(buf).composite([{ input: bulat(r), blend: 'dest-in' }]).png().toBuffer();
const simpan = (buf, n, ke) => sharp(buf).resize(n, n).png({ compressionLevel: 9 }).toFile(ke);
const gabung = (nama, isi) => png(latar(nama)).then((l) => sharp(l).composite([{ input: isi }]).png().toBuffer());

// ---- Isi ikon ----
const emblem = await png(`<g transform="translate(310 175) scale(.33333)">${EMBLEM}</g>`);
const tulisan = await sharp(`${sumber}tulisan-putih.png`).resize({ width: 747 }).toBuffer();
const leosiqra = await tempel([{ input: emblem }, { input: tulisan, left: 213, top: 704 }]);
const petir = await tengah(await png(PETIR), 640, -40);
const orang = await tengah(await png(ORANG), 660, -40);
const cincin = await tengah(await olahragaku(60, 312), 760, -40);
const cincinTulisan = await tengah(await olahragaku(60, 425), 860, -60);

async function keluarga(nama, isi, isiKecil = isi) {
  const penuh = await gabung(nama, isi);
  const rounded = await potong(penuh, 250);
  await simpan(rounded, 192, `${IKON}${nama}-192.png`);
  await simpan(rounded, 512, `${IKON}${nama}-512.png`);
  // Apple & maskable: kotak penuh, sudutnya dipotong sistem. Zona aman maskable = lingkaran 80%.
  await simpan(await gabung(nama, isiKecil), 180, `${IKON}${nama}-180.png`);
  const aman = await gabung(nama, await skala(isiKecil, 0.92));
  await simpan(aman, 192, `${IKON}${nama}-maskable-192.png`);
  await simpan(aman, 512, `${IKON}${nama}-maskable-512.png`);
  return { penuh, rounded };
}

const leo = await keluarga('leosiqra', leosiqra);
await keluarga('input-cepat', petir);
await keluarga('tim', orang);
await keluarga('olahragaku', cincinTulisan, cincin);

// Gambar pratinjau tautan (Open Graph). Logo-new.png = alamat lama, masih dirujuk tautan yang sudah tersebar.
await simpan(leo.penuh, 1024, `${IKON}leosiqra-1024.png`);
await simpan(leo.rounded, 512, `${akar}public/images/Logo-new.png`);

// Lambang L saja: dipakai di samping nama "Leosiqra" (24–40 px) dan tab browser.
const lambang = await potong(await gabung('leosiqra', await tengah(emblem, 690)), 250);
await simpan(lambang, 256, `${IKON}lambang.png`);
await simpan(lambang, 192, `${akar}src/app/icon.png`);
// Badge notifikasi Android: hanya alfanya yang dipakai sistem.
await simpan(await tengah(emblem, 1000), 96, `${IKON}badge.png`);

// Logo tulisan: putih (latar gelap) dan biru tua (latar terang); daunnya tetap biru cerah.
await sharp(`${sumber}tulisan-putih.png`).resize({ width: 720 }).png({ compressionLevel: 9 }).toFile(`${IKON}tulisan-putih.png`);
{
  const { data, info } = await sharp(`${sumber}tulisan-putih.png`).resize({ width: 720 }).raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 4) {
    if (data[i] > 170) data.set([10, 31, 110], i);
  }
  await sharp(data, { raw: info }).png({ compressionLevel: 9 }).toFile(`${IKON}tulisan-biru.png`);
}

// favicon.ico (16/32/48, isi PNG)
{
  const ukuran = [16, 32, 48];
  const isi = await Promise.all(ukuran.map((n) => sharp(lambang).resize(n, n).png().toBuffer()));
  const kepala = Buffer.alloc(6 + 16 * ukuran.length);
  kepala.writeUInt16LE(1, 2);
  kepala.writeUInt16LE(ukuran.length, 4);
  let geser = kepala.length;
  ukuran.forEach((n, i) => {
    const o = 6 + 16 * i;
    kepala.writeUInt8(n, o);
    kepala.writeUInt8(n, o + 1);
    kepala.writeUInt16LE(1, o + 4);
    kepala.writeUInt16LE(32, o + 6);
    kepala.writeUInt32LE(isi[i].length, o + 8);
    kepala.writeUInt32LE(geser, o + 12);
    geser += isi[i].length;
  });
  writeFileSync(`${akar}public/favicon.ico`, Buffer.concat([kepala, ...isi]));
}

// ---- Android & iOS ----
// Ikon adaptif = 108dp, yang terlihat 72dp di tengah. Lapisan depan dipasang dengan inset 16.7% (lihat
// mipmap-anydpi-v26); latar digambar 108dp penuh dengan tepi dicerminkan supaya tidak bolong saat ikon bergerak.
const tepi = Math.round(S / 4);
const latar108 = await sharp(await png(latar('leosiqra')))
  .extend({ top: tepi, bottom: tepi, left: tepi, right: tepi, extendWith: 'mirror' })
  .png()
  .toBuffer();
const lingkaran = await potong(leo.penuh, S / 2);
for (const [d, n] of Object.entries({ ldpi: 36, mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 })) {
  const dir = `${RES}mipmap-${d}/`;
  await simpan(leo.rounded, n, `${dir}ic_launcher.png`);
  await simpan(lingkaran, n, `${dir}ic_launcher_round.png`);
  await simpan(leosiqra, n * 2.25, `${dir}ic_launcher_foreground.png`);
  await simpan(latar108, n * 2.25, `${dir}ic_launcher_background.png`);
}
await sharp(leo.penuh)
  .resize(1024, 1024)
  .removeAlpha() // App Store menolak ikon dengan kanal alfa
  .png()
  .toFile(`${akar}ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png`);
console.log('Ikon selesai dibuat.');
