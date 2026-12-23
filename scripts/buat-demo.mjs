// Rakit server demo (/contoh): Worker asli + SQLite di browser → public/demo/*.
// Dijalankan sebelum build/dev. Hasilnya tidak di-commit, selalu mengikuti kode Worker & migrasi terbaru.
import { build } from 'esbuild';
import { copyFileSync, mkdirSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import initSqlJs from 'sql.js';

const AKAR = fileURLToPath(new URL('../', import.meta.url));
const TUJUAN = join(AKAR, 'public/demo');

// Struktur database = skema produksi + semua migrasi. Pernyataan yang sudah tercakup dilewati
// (kolom/tabel sudah ada), sisanya galat sungguhan dan menghentikan build.
const rakitSkema = async () => {
  const SQL = await initSqlJs();
  const db = new SQL.Database();
  const folder = join(AKAR, 'cloudflare/migrations');
  const berkas = [
    join(AKAR, 'cloudflare/schema-production.sql'),
    ...readdirSync(folder)
      .filter((f) => f.endsWith('.sql'))
      .sort()
      .map((f) => join(folder, f)),
  ];
  const migrasi = new SQL.Database();
  for (const f of berkas) {
    const sql = readFileSync(f, 'utf8');
    if (f !== berkas[0]) Array.from(pernyataan(migrasi, sql));
    for (const { teks, galat } of pernyataan(db, sql)) {
      if (galat && !/already exists|duplicate column/i.test(galat)) {
        console.warn(`buat-demo: ${f.split('/').pop()}: ${galat} (${teks.slice(0, 60).replace(/\s+/g, ' ')})`);
      }
    }
  }
  // Kolom yang hanya tertulis di migrasi awal (tabelnya sudah ada di skema produksi) ikut ditambahkan.
  const kolom = (d, t) => new Map((d.exec(`PRAGMA table_info("${t}")`)[0]?.values ?? []).map((k) => [k[1], k]));
  for (const [t] of migrasi.exec("SELECT name FROM sqlite_master WHERE type = 'table'")[0].values) {
    const ada = kolom(db, t);
    for (const [nama, [, , tipe, wajib, bawaan]] of kolom(migrasi, t)) {
      if (ada.has(nama)) continue;
      const tetap = bawaan !== null && !/CURRENT_/.test(bawaan);
      db.run(`ALTER TABLE "${t}" ADD COLUMN "${nama}" ${tipe}${tetap ? `${wajib ? ' NOT NULL' : ''} DEFAULT ${bawaan}` : ''}`);
    }
  }
  migrasi.close();
  const [hasil] = db.exec(
    "SELECT sql FROM sqlite_master WHERE sql IS NOT NULL AND name NOT LIKE 'sqlite_%' ORDER BY CASE type WHEN 'table' THEN 0 WHEN 'index' THEN 1 ELSE 2 END",
  );
  db.close();
  return hasil.values.map(([s]) => s);
};

function* pernyataan(db, sql) {
  // Pemicu (CREATE TRIGGER … BEGIN … END) berisi titik koma, jadi digabung sampai END.
  let teks = '';
  for (const potong of sql.replace(/--.*$/gm, '').split(';')) {
    teks += (teks ? ';' : '') + potong;
    if (!teks.trim()) {
      teks = '';
      continue;
    }
    if (/^\s*create\s+trigger/i.test(teks) && !/\bend\s*$/i.test(teks)) continue;
    let galat = '';
    try {
      db.run(teks);
    } catch (e) {
      galat = e instanceof Error ? e.message : String(e);
    }
    yield { teks: teks.trim(), galat };
    teks = '';
  }
}

const skema = await rakitSkema();
const umum = {
  bundle: true,
  minify: true,
  target: 'es2022',
  platform: 'browser',
  legalComments: 'none',
  logLevel: 'warning',
  tsconfig: join(AKAR, 'tsconfig.json'),
  define: { SKEMA_DEMO: JSON.stringify(skema), 'process.env.NODE_ENV': '"production"' },
  alias: {
    'demo:worker': join(AKAR, 'cloudflare/src/index.ts'),
    'cloudflare:workers': join(AKAR, 'src/demo/shim/cloudflare-workers.ts'),
    '@block65/webcrypto-web-push': join(AKAR, 'src/demo/shim/web-push.ts'),
    '@composio/core': join(AKAR, 'src/demo/shim/composio.ts'),
    'node:buffer': join(AKAR, 'src/demo/shim/buffer.ts'),
  },
  external: ['fs', 'path', 'crypto', 'node:fs', 'node:path', 'node:crypto'],
};

if (process.argv[2] === '--uji') {
  // Versi Node dari server yang sama, untuk memeriksa isi demo tanpa browser.
  await build({
    ...umum,
    minify: false,
    platform: 'node',
    format: 'esm',
    external: ['sql.js'],
    entryPoints: [join(AKAR, 'src/demo/server/inti.ts')],
    outfile: process.argv[3],
  });
} else {
  rmSync(TUJUAN, { recursive: true, force: true });
  mkdirSync(TUJUAN, { recursive: true });
  await Promise.all([
    build({ ...umum, format: 'iife', entryPoints: [join(AKAR, 'src/demo/server/pekerja.ts')], outfile: join(TUJUAN, 'server.js') }),
    build({ ...umum, format: 'iife', entryPoints: [join(AKAR, 'src/demo/pasang.ts')], outfile: join(TUJUAN, 'pasang.js') }),
  ]);
  copyFileSync(join(AKAR, 'node_modules/sql.js/dist/sql-wasm-browser.wasm'), join(TUJUAN, 'sql.wasm'));
}
