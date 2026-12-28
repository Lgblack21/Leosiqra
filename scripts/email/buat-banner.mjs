#!/usr/bin/env node
// Membuat gambar banner email (public/images/email/banner-*-1.jpg, 1200×400 = 2x dari lebar email 600).
//   node scripts/email/buat-banner.mjs
// Logo ikut digambar di dalam banner supaya tidak dibalik warnanya oleh mode gelap aplikasi email.
// Kalau gambarnya berubah, naikkan angka di nama file (di sini dan di src/lib/email/template.ts).
import { mkdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const akar = fileURLToPath(new URL('../../', import.meta.url));
const TUJUAN = `${akar}public/images/email/`;
mkdirSync(TUJUAN, { recursive: true });
const data = (f, jenis) => `data:image/${jenis};base64,${readFileSync(`${akar}public/images/${f}`).toString('base64')}`;

const lambang = data('ikon/lambang.png', 'png');
const tulisan = data('ikon/tulisan-putih.png', 'png');
const layar = `data:image/png;base64,${(await sharp(`${akar}public/images/situs/aplikasi-hp.webp`).png().toBuffer()).toString('base64')}`;

const logo = `<image href="${lambang}" x="72" y="118" width="128" height="128"/><image href="${tulisan}" x="226" y="133" width="356" height="96"/>`;

const perisai = `
  <circle cx="930" cy="190" r="190" fill="url(#cahaya)"/>
  <g filter="url(#bayang)" transform="translate(930 196) rotate(6)">
    <path d="M0-138 112-96V-8C112 66 64 114 0 142-64 114-112 66-112-8V-96Z" fill="url(#kaca)" stroke="#bfe0ff" stroke-opacity=".7" stroke-width="3"/>
    <path d="M0-138V142C-64 114-112 66-112-8V-96Z" fill="#fff" opacity=".12"/>
    <path d="M-30-14V-38a30 30 0 0 1 60 0v24" fill="none" stroke="#fff" stroke-width="13" stroke-linecap="round"/>
    <rect x="-48" y="-16" width="96" height="76" rx="18" fill="#fff"/>
    <circle cx="0" cy="16" r="10" fill="#0865e9"/><rect x="-4.5" y="18" width="9" height="22" rx="4.5" fill="#0865e9"/>
  </g>
  <g filter="url(#bayang)" transform="translate(1040 296) rotate(-5)">
    <rect x="-118" y="-32" width="236" height="64" rx="32" fill="#fff"/>
    ${[-75, -45, -15, 15, 45, 75].map((x) => `<circle cx="${x}" cy="0" r="9" fill="#071b59"/>`).join('')}
  </g>`;

const hp = (x, y, putar, geser) => `
  <g filter="url(#bayang)" transform="translate(${x} ${y}) rotate(${putar})">
    <rect x="-112" y="-20" width="224" height="470" rx="34" fill="#040b26" stroke="#8fc4ff" stroke-opacity=".55" stroke-width="2.5"/>
    <svg x="-102" y="-10" width="204" height="450" viewBox="0 ${geser} 560 1235" preserveAspectRatio="xMidYMin slice"><rect width="560" height="2000" rx="66" fill="#3f6fdc"/><image href="${layar}" width="560" height="1212" clip-path="url(#layar)"/></svg>
  </g>`;
const langganan = `
  <circle cx="930" cy="200" r="210" fill="url(#cahaya)"/>
  ${hp(940, 44, 8, 0)}
  <g filter="url(#bayang)" transform="translate(770 232) rotate(-7)">
    <rect x="-92" y="-46" width="184" height="92" rx="20" fill="#fff"/>
    <rect x="-74" y="-28" width="42" height="56" rx="7" fill="#dcebff"/><path d="M-66-14h26M-66-2h26M-66 10h17" stroke="#0865e9" stroke-width="5" stroke-linecap="round"/>
    <path d="M-8-12h70M-8 10h46" stroke="#b9cbe8" stroke-width="9" stroke-linecap="round"/>
    <circle cx="86" cy="-42" r="22" fill="#12b981"/><path d="m76-42 7 8 13-15" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
  </g>`;

const support = `
  <circle cx="930" cy="190" r="190" fill="url(#cahaya)"/>
  <g filter="url(#bayang)" transform="translate(890 158) rotate(-5)">
    <path d="M-120-78H120a34 34 0 0 1 34 34V30a34 34 0 0 1-34 34H-56l-48 44V64h-16a34 34 0 0 1-34-34V-44a34 34 0 0 1 34-34Z" fill="url(#kaca)" stroke="#bfe0ff" stroke-opacity=".7" stroke-width="3"/>
    <path d="M-104-30H104M-104 4H70M-104 34H20" stroke="#fff" stroke-width="12" stroke-linecap="round" opacity=".92"/>
  </g>
  <g filter="url(#bayang)" transform="translate(1032 268) rotate(5)">
    <path d="M-68-46H68a30 30 0 0 1 30 30V14a30 30 0 0 1-30 30H60v34L22 44H-68a30 30 0 0 1-30-30V-16a30 30 0 0 1 30-30Z" fill="#fff"/>
    <path d="M0 26C-34 6-36-26-15-28-6-29 0-20 0-16 0-20 6-29 15-28 36-26 34 6 0 26Z" fill="#0865e9"/>
  </g>`;

const umum = `<image href="${lambang}" x="345" y="118" width="128" height="128"/><image href="${tulisan}" x="499" y="133" width="356" height="96"/>`;

const svg = (isi) => `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="400" viewBox="0 0 1200 400">
<defs>
  <linearGradient id="dasar" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#0a4bbd"/><stop offset=".45" stop-color="#071b59"/><stop offset="1" stop-color="#040f3a"/></linearGradient>
  <linearGradient id="ombak" x1="0" x2="1"><stop stop-color="#0b4fc4"/><stop offset=".6" stop-color="#2f93ff"/><stop offset="1" stop-color="#0865e9"/></linearGradient>
  <linearGradient id="kaca" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#62b4ff"/><stop offset=".55" stop-color="#1673f2"/><stop offset="1" stop-color="#0646b8"/></linearGradient>
  <radialGradient id="cahaya"><stop stop-color="#48a5ff" stop-opacity=".55"/><stop offset="1" stop-color="#48a5ff" stop-opacity="0"/></radialGradient>
  <clipPath id="layar"><rect width="560" height="1212" rx="66"/></clipPath>
  <filter id="bayang" x="-40%" y="-40%" width="180%" height="190%"><feDropShadow dx="0" dy="14" stdDeviation="16" flood-color="#010824" flood-opacity=".5"/></filter>
</defs>
<rect width="1200" height="400" fill="url(#dasar)"/>
<path d="M0 330C180 280 330 300 520 336S930 330 1200 236V400H0Z" fill="url(#ombak)" opacity=".5"/>
${isi}
<path d="M0 376C220 336 420 352 640 372S1010 384 1200 326V400H0Z" fill="url(#ombak)"/>
</svg>`;

for (const [nama, isi] of Object.entries({ kode: logo + perisai, langganan: logo + langganan, support: logo + support, umum })) {
  await sharp(Buffer.from(svg(isi))).jpeg({ quality: 86, mozjpeg: true, chromaSubsampling: '4:4:4' }).toFile(`${TUJUAN}banner-${nama}-1.jpg`);
}
