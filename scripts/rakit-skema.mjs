import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import initSqlJs from 'sql.js';

const AKAR = fileURLToPath(new URL('../', import.meta.url));

// Struktur database = skema produksi + semua migrasi. Pernyataan yang sudah tercakup dilewati
// (kolom/tabel sudah ada), sisanya galat sungguhan dan menghentikan build.
export const rakitSkema = async () => {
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
        console.warn(`rakit-skema: ${f.split('/').pop()}: ${galat} (${teks.slice(0, 60).replace(/\s+/g, ' ')})`);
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
