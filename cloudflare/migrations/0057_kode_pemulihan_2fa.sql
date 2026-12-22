-- Kode pemulihan verifikasi 2 langkah (Desember 2026).
-- Jalankan di D1 Console (membersite_leosiqra_db). Aman diulang (IF NOT EXISTS), hanya MENAMBAH satu
-- tabel, tidak mengubah/menghapus data lama. Boleh sebelum atau sesudah deploy Worker: sebelum tabel
-- ini ada, 2FA tetap bisa dipakai, hanya tanpa kode pemulihan.
--
-- Batal (kode pemulihan ikut hilang, kunci authenticator tidak terpengaruh):
--   DROP TABLE IF EXISTS two_factor_recovery_codes;
CREATE TABLE IF NOT EXISTS two_factor_recovery_codes (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  code_hash TEXT NOT NULL,        -- HMAC kode; kode aslinya hanya tampil sekali ke user
  used_at TEXT,                   -- terisi = sudah dipakai
  created_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_two_factor_recovery_user ON two_factor_recovery_codes (user_id, code_hash);
