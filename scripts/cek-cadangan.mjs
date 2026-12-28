#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import initSqlJs from 'sql.js';

const BATAS_PERINTAH = 100_000;

export const bukaCadangan = async (sql) => {
  const catatan = /\n-- jumlah (\{.*\})\s*$/.exec(sql);
  if (!catatan) throw new Error('Berkas terpotong: baris jumlah di akhir tidak ada.');
  const jumlah = JSON.parse(catatan[1]);
  const SQL = await initSqlJs();
  const db = new SQL.Database();
  db.run('BEGIN');
  db.run(sql);
  db.run('COMMIT');
  const satu = (q) => db.exec(q)[0]?.values[0][0];
  for (const [tabel, harus] of Object.entries(jumlah)) {
    const ada = satu(`SELECT COUNT(*) FROM "${tabel}"`);
    if (ada !== harus) throw new Error(`${tabel}: seharusnya ${harus} baris, yang masuk ${ada}.`);
  }
  if (satu('PRAGMA integrity_check') !== 'ok') throw new Error('Pemeriksaan isi database gagal.');
  return { db, jumlah };
};

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const berkas = process.argv[2];
  if (!berkas) {
    console.error('Pakai: npm run cek:cadangan -- <berkas.sql>');
    process.exit(1);
  }
  const sql = readFileSync(berkas, 'utf8');
  const { db, jumlah } = await bukaCadangan(sql);
  db.close();
  const panjang = sql.split(/\);\n(?=INSERT INTO |CREATE |-- jumlah )/).filter((b) => Buffer.byteLength(b) > BATAS_PERINTAH).length;
  console.log(`Cadangan utuh: ${Object.keys(jumlah).length} tabel, ${Object.values(jumlah).reduce((a, b) => a + b, 0)} baris.`);
  if (panjang) console.log(`${panjang} baris lebih dari 100 KB, D1 menolaknya. Masukkan baris itu terpisah.`);
}
