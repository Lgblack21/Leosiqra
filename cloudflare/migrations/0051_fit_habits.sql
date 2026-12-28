-- Olahragaku › Kebiasaan (habit tracker). Additive: hanya tabel baru.
-- Boleh dijalankan sebelum/sesudah deploy: tanpa tabel, GET /api/member/fit/habits → ready:false dan simpan → 503
-- (tab Kebiasaan menampilkan "menunggu pembaruan database"; bagian Olahragaku lain tidak terpengaruh).

CREATE TABLE IF NOT EXISTS fit_habits (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  name TEXT NOT NULL,
  emoji TEXT NOT NULL DEFAULT '✅',
  kind TEXT NOT NULL DEFAULT 'cek',      -- 'cek' (ya/tidak) | 'angka' (target harian, mis. 3000 langkah)
  target REAL,                            -- hanya untuk 'angka'
  unit TEXT,                              -- hanya untuk 'angka' (langkah, gelas, jam, menit, …)
  goal_days INTEGER NOT NULL DEFAULT 30,  -- target berapa hari per bulan (dipotong ke jumlah hari bulan itu)
  sort INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  archived_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_fit_habits_user ON fit_habits(user_id);

-- Satu baris per kebiasaan per tanggal (WIB). Simpan ulang = ditimpa (klik ganda aman).
CREATE TABLE IF NOT EXISTS fit_habit_logs (
  user_id TEXT NOT NULL,
  habit_id TEXT NOT NULL,
  date TEXT NOT NULL,
  value REAL NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (user_id, habit_id, date)
);
CREATE INDEX IF NOT EXISTS idx_fit_habit_logs_user_date ON fit_habit_logs(user_id, date);
