-- Usahaku › Biaya rutin (sewa, gaji, listrik, dst.) — jadwal biaya per usaha.
-- Additive: hanya 1 tabel baru, tidak mengubah/menghapus data. Boleh dijalankan sebelum atau
-- sesudah deploy (sebelum dijalankan, kartu Biaya rutin menampilkan "menunggu pembaruan database";
-- tutup kasir, retur, dan arus kas tidak butuh migrasi ini).
-- Biayanya sendiri tetap masuk shop_entries dengan entry_key 'exp:rutin:<id>:<tanggal>' (unik),
-- jadi satu jatuh tempo tidak bisa tercatat dua kali.
CREATE TABLE IF NOT EXISTS shop_recurring (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL,
  shop_id TEXT NOT NULL,
  name TEXT NOT NULL,
  kind TEXT NOT NULL,
  amount INTEGER NOT NULL,
  account_id TEXT,
  freq TEXT NOT NULL DEFAULT 'bulanan',
  day INTEGER NOT NULL,
  mode TEXT NOT NULL DEFAULT 'ingatkan',
  next_date TEXT NOT NULL,
  notified_for TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_shop_recurring_shop ON shop_recurring(owner_id, shop_id);
CREATE INDEX IF NOT EXISTS idx_shop_recurring_due ON shop_recurring(next_date);
