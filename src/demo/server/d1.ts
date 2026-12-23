import type { Database, SqlValue } from 'sql.js';

// D1 tiruan di atas SQLite (sql.js) supaya kode Worker asli jalan apa adanya di browser.
const BACA = /^\s*(select|pragma|explain)\b/i;

class Pernyataan {
  constructor(
    private db: () => Database,
    private sql: string,
    private nilai: SqlValue[] = [],
  ) {}

  bind(...nilai: unknown[]) {
    const bersih = nilai.map((v) => {
      if (v === undefined) throw new Error("D1_TYPE_ERROR: Type 'undefined' not supported for value 'undefined'");
      return typeof v === 'boolean' ? Number(v) : (v as SqlValue);
    });
    return new Pernyataan(this.db, this.sql, bersih);
  }

  jalankan() {
    const db = this.db();
    const results: Record<string, SqlValue>[] = [];
    let stmt;
    try {
      stmt = db.prepare(this.sql);
      if (this.nilai.length) stmt.bind(this.nilai);
      while (stmt.step()) results.push(stmt.getAsObject() as Record<string, SqlValue>);
    } catch (e) {
      throw new Error(`D1_ERROR: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      stmt?.free();
    }
    const changes = BACA.test(this.sql) ? 0 : db.getRowsModified();
    return { success: true as const, results, meta: { changes, duration: 0, rows_read: 0, rows_written: changes } };
  }

  async all() {
    return this.jalankan();
  }
  async run() {
    return this.jalankan();
  }
  async first(kolom?: string) {
    const baris = this.jalankan().results[0];
    if (!baris) return null;
    return kolom ? (baris[kolom] ?? null) : baris;
  }
  async raw() {
    return this.jalankan().results.map((r) => Object.values(r));
  }
}

export const buatD1 = (db: () => Database) => ({
  prepare: (sql: string) => new Pernyataan(db, sql),
  async batch(daftar: Pernyataan[]) {
    db().run('SAVEPOINT demo_batch');
    try {
      const hasil = daftar.map((p) => p.jalankan());
      db().run('RELEASE demo_batch');
      return hasil;
    } catch (e) {
      db().run('ROLLBACK TO demo_batch');
      db().run('RELEASE demo_batch');
      throw e;
    }
  },
  async exec(sql: string) {
    db().run(sql);
    return { count: 1, duration: 0 };
  },
});
