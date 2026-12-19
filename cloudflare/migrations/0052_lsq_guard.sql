-- Leosiqra Coin (LSQ) — pagar pengaman di level database (defense in depth).
-- Additive: hanya 2 trigger baru di coin_ledger, tidak mengubah/menghapus data.
-- Boleh dijalankan sebelum/sesudah deploy Worker. Worker sudah memotong saldo dengan
-- INSERT…SELECT bersyarat, jadi trigger ini seharusnya TIDAK PERNAH terpicu — gunanya
-- menangkap bug di kode masa depan (mis. fitur baru yang INSERT coin_ledger manual).
--
-- Cek dulu tidak ada saldo minus (harus 0 baris):
--   SELECT user_id, SUM(amount) AS saldo FROM coin_ledger GROUP BY user_id HAVING saldo < 0;
--
-- Batal (kalau perlu):
--   DROP TRIGGER IF EXISTS coin_ledger_no_overdraft;
--   DROP TRIGGER IF EXISTS coin_ledger_append_only;

-- 1) Baris pemotongan yang membuat saldo minus ditolak.
CREATE TRIGGER IF NOT EXISTS coin_ledger_no_overdraft
BEFORE INSERT ON coin_ledger
WHEN NEW.amount < 0
  AND (SELECT COALESCE(SUM(amount), 0) FROM coin_ledger WHERE user_id = NEW.user_id) + NEW.amount < 0
BEGIN
  SELECT RAISE(ABORT, 'lsq_overdraft');
END;

-- 2) Buku besar hanya boleh ditambah, tidak boleh diubah. Koreksi = baris baru
--    (admin_adjust / *_refund). DELETE tidak dikunci supaya hapus akun (ON DELETE
--    CASCADE) tetap jalan.
CREATE TRIGGER IF NOT EXISTS coin_ledger_append_only
BEFORE UPDATE ON coin_ledger
BEGIN
  SELECT RAISE(ABORT, 'lsq_ledger_append_only');
END;
