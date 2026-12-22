#!/usr/bin/env node
// Membuat ulang gambar layar pembuka dari tampilan BrandSplash yang sebenarnya, supaya peralihannya mulus:
// public/splash (iPhone PWA), drawable splash Android, dan Splash iOS.
//   npm run build && node scripts/logo/buat-splash.mjs   (butuh Playwright)
// Ukuran tiap file mengikuti file yang sudah ada. HTML /app dibuka TANPA JavaScript = splash diam.
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const { chromium } = createRequire(import.meta.url)('playwright');
const akar = fileURLToPath(new URL('../../', import.meta.url));
const out = join(akar, 'out');
const JENIS = { '.html': 'text/html', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
const server = createServer((req, res) => {
  let p = join(out, normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)));
  if (!extname(p)) p = `${p}.html`;
  if (!existsSync(p)) return res.writeHead(404).end();
  let isi = readFileSync(p);
  // Ikon splash sistem Android (288dp, yang terlihat lingkaran 192dp di tengah): lambang + tulisan saja, latar tembus.
  if (req.url.endsWith('?ikon'))
    isi = `${isi}`.replace('</head>', '<style>html,body{background:transparent!important}[role=status] p,[role=status] [aria-hidden]{visibility:hidden}[role=status] img{box-shadow:none!important}</style></head>');
  if (req.url.endsWith('?polos')) isi = `${isi}`.replace('</head>', '<style>[role=status] p.text-slate-500{visibility:hidden}</style></head>');
  res.writeHead(200, { 'content-type': JENIS[extname(p)] ?? 'application/octet-stream' }).end(isi);
}).listen(0);
const url = `http://localhost:${server.address().port}/app`;

const RES = join(akar, 'android/app/src/main/res');
const IOS = join(akar, 'ios/App/App/Assets.xcassets/Splash.imageset');
const KEPADATAN = { ldpi: 0.75, mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
const target = [
  ...readdirSync(join(akar, 'public/splash')).map((f) => {
    const w = parseInt(f, 10);
    return { file: join(akar, 'public/splash', f), skala: w === 750 || w === 828 ? 2 : 3 };
  }),
  ...readdirSync(RES)
    .filter((d) => existsSync(join(RES, d, 'splash.png')))
    .map((d) => ({ file: join(RES, d, 'splash.png'), skala: KEPADATAN[d.split('-').pop()] ?? 1 })),
  ...readdirSync(IOS)
    .filter((f) => f.endsWith('.png'))
    .map((f) => ({ file: join(IOS, f), skala: 2, tanpaCatatan: true })), // dipotong tengah di layar tegak → tanpa catatan kaki
];

const browser = await chromium.launch();
const cache = new Map();
for (const { file, skala, tanpaCatatan } of target) {
  const { width, height } = await sharp(readFileSync(file)).metadata();
  const kunci = `${width}x${height}@${skala}${tanpaCatatan ? 't' : ''}`;
  if (!cache.has(kunci)) {
    const ctx = await browser.newContext({
      javaScriptEnabled: false,
      viewport: { width: Math.ceil(width / skala), height: Math.ceil(height / skala) },
      deviceScaleFactor: skala,
    });
    const page = await ctx.newPage();
    await page.goto(tanpaCatatan ? `${url}?polos` : url, { waitUntil: 'networkidle' });
    const foto = await page.screenshot();
    cache.set(kunci, await sharp(foto).resize(width, height, { fit: 'cover' }).png({ palette: true, quality: 92 }).toBuffer());
    await ctx.close();
  }
  writeFileSync(file, cache.get(kunci));
}
{
  const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 412, height: 916 }, deviceScaleFactor: 4 });
  const page = await ctx.newPage();
  await page.goto(`${url}?ikon`, { waitUntil: 'networkidle' });
  mkdirSync(join(RES, 'drawable-xxxhdpi'), { recursive: true });
  await page.screenshot({ path: join(RES, 'drawable-xxxhdpi/splash_ikon.png'), omitBackground: true, clip: { x: 62, y: 314, width: 288, height: 288 } });
}
await browser.close();
server.close();
console.log(`${target.length} gambar pembuka dibuat.`);
