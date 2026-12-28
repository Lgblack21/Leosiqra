#!/usr/bin/env node
// Menulis template email siap tempel di Resend (3 template × 3 bahasa).
//   node scripts/email/ekspor.mjs <folder-tujuan>
// 1-kode-verifikasi & 3-support: menu Templates, variabel {{{NAMA}}} dst. 2-ajakan-berlangganan: menu
// Broadcasts, memakai nama kontak & link berhenti berlangganan bawaan Resend.
// Harga ikut STANDARD_PRICING dan batas AI ikut TIER_LIMITS (src/lib/paket.ts).
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { build } from 'esbuild';

const tujuan = process.argv[2];
if (!tujuan) {
  console.error('Pakai: node scripts/email/ekspor.mjs <folder-tujuan>');
  process.exit(1);
}
const { outputFiles } = await build({
  stdin: { contents: "export * from './src/lib/email/template'; export * from './src/lib/paket';", resolveDir: fileURLToPath(new URL('../../', import.meta.url)), loader: 'ts' },
  bundle: true,
  write: false,
  format: 'esm',
});
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString('base64')}`);

const paket = m.PAID_TIERS.map((t) => ({
  nama: m.TIER_LABEL[t],
  harga: `Rp${m.STANDARD_PRICING.monthly[t].toLocaleString('id-ID')}`,
  scan: m.TIER_LIMITS[t].scan,
  chat: m.TIER_LIMITS[t].chat,
  unggulan: t === 'PRO',
}));
const cadangan = { id: 'Sobat Leosiqra', en: 'there', zh: 'Leosiqra 用户' };
for (const bahasa of ['id', 'en', 'zh']) {
  const folder = join(tujuan, bahasa);
  mkdirSync(folder, { recursive: true });
  const semua = {
    '1-kode-verifikasi': m.emailKodeMasuk({ bahasa, nama: '{{{NAMA}}}', kode: '{{{KODE}}}', perangkat: '{{{PERANGKAT}}}', menit: '{{{MENIT}}}' }),
    '2-ajakan-berlangganan': m.emailLangganan({ bahasa, nama: `{{{contact.first_name|${cadangan[bahasa]}}}}`, paket, berhentiUrl: '{{{RESEND_UNSUBSCRIBE_URL}}}' }),
    '3-support': m.emailSupport({ bahasa, nama: '{{{NAMA}}}', pesan: '{{{PESAN}}}', balasan: '{{{BALASAN}}}' }),
  };
  for (const [nama, { subject, html }] of Object.entries(semua)) {
    writeFileSync(join(folder, `${nama}.html`), html);
    console.log(`${bahasa}/${nama}.html  ${(html.length / 1024).toFixed(1)} KB  Subject: ${subject}`);
  }
}
