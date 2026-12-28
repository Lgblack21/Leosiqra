-- Email bank yang diteruskan ke Leosiqra (Desember 2026): satu alamat rahasia per user.
-- Jalankan di D1 Console (membersite_leosiqra_db). Aman diulang (IF NOT EXISTS), hanya MENAMBAH satu
-- tabel, tidak mengubah/menghapus data lama. Sebelum tabel ini ada, fiturnya menjawab "belum aktif"
-- dan bagian lain tetap jalan.
--
-- Batal (semua alamat penerus mati, usulan di Kotak Masuk tidak terpengaruh):
--   DROP TABLE IF EXISTS email_masuk;
CREATE TABLE IF NOT EXISTS email_masuk (
  user_id TEXT PRIMARY KEY,
  kode TEXT NOT NULL UNIQUE,      -- bagian acak dari catat-<kode>@leosiqra.com
  konfirmasi_json TEXT,           -- permintaan penerusan dari Gmail yang menunggu dibuka user
  terakhir_pada TEXT,             -- email bank terakhir yang diterima
  hari TEXT,                      -- tanggal WIB untuk dua hitungan di bawah
  jumlah_email INTEGER NOT NULL DEFAULT 0,
  jumlah_ai INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
