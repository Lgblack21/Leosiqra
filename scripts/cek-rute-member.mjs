// Pastikan daftar MEMBER_SEGMENTS (src/lib/memberRoutes.ts) sama dengan folder
// di src/app/(member)/ — kalau lupa, tema & banner tidak kenal halaman baru.
import { readdirSync, readFileSync } from 'node:fs';

const dir = new URL('../src/app/(member)/', import.meta.url);
const folders = readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort();
const src = readFileSync(new URL('../src/lib/memberRoutes.ts', import.meta.url), 'utf8');
const list = [...src.match(/MEMBER_SEGMENTS = \[([\s\S]*?)\]/)[1].matchAll(/'([^']+)'/g)].map((m) => m[1]).sort();
const missing = folders.filter((f) => !list.includes(f));
const extra = list.filter((f) => !folders.includes(f));
if (missing.length || extra.length) {
  console.error(`MEMBER_SEGMENTS tidak cocok dengan src/app/(member)/. Kurang: ${missing.join(', ') || '-'}; lebih: ${extra.join(', ') || '-'}`);
  process.exit(1);
}
