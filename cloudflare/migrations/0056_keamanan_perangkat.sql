-- Keamanan ala aplikasi bank (Desember 2026).
-- Jalankan di D1 Console (membersite_leosiqra_db). Aman diulang (IF NOT EXISTS), hanya MENAMBAH tabel,
-- tidak mengubah/menghapus data lama. Sebelum migrasi ini diterapkan, Worker berjalan seperti dulu
-- (aturan 1 HP, kode email & kunci PIN belum aktif).

-- Satu HP aplikasi (APK/iOS) yang terikat ke akun. user_id PRIMARY KEY = paling banyak 1 HP per akun.
-- PIN & sidik jari/Face ID disimpan di baris ini (hanya hash), jadi ikut hilang saat akun pindah HP.
CREATE TABLE IF NOT EXISTS app_devices (
  user_id TEXT PRIMARY KEY,
  device_id TEXT,                 -- id dari cookie perangkat bertanda tangan (lihat deviceCookie)
  session_id TEXT,                -- sesi aplikasi yang sedang aktif di HP ini
  prev_session_id TEXT,           -- sesi HP lama yang dikeluarkan (untuk pesan "dipakai di HP lain")
  platform TEXT,                  -- android / ios
  label TEXT,                     -- tebakan nama HP dari user agent
  pin_hash TEXT,                  -- PBKDF2 + pepper, sama dengan sandi
  pin_fails INTEGER NOT NULL DEFAULT 0,
  bio_hash TEXT,                  -- SHA-256 rahasia sidik jari/Face ID (rahasia aslinya di Keystore/Keychain HP)
  unlocked_until TEXT,            -- kunci aplikasi: sesi boleh dipakai sampai jam ini
  created_at TEXT NOT NULL,
  last_seen_at TEXT,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_app_devices_prev_session ON app_devices (prev_session_id);

-- Kode sekali pakai yang dikirim ke email (masuk dari HP/perangkat baru) dan izin buka dari admin.
-- Hanya hash kode yang disimpan; admin tidak pernah bisa melihat kodenya.
CREATE TABLE IF NOT EXISTS login_otps (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  purpose TEXT NOT NULL,          -- 'perangkat_baru' | 'izin_admin'
  code_hash TEXT,                 -- NULL untuk izin_admin
  attempts INTEGER NOT NULL DEFAULT 0,
  expires_at TEXT NOT NULL,
  used_at TEXT,
  created_by TEXT,                -- email admin untuk izin_admin
  note TEXT,
  created_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_login_otps_user ON login_otps (user_id, purpose, created_at);

-- Persetujuan masuk dari aplikasi: login website/HP baru menunggu disetujui di HP aplikasi yang
-- terikat. Web menampilkan satu angka, HP aplikasi memilih angka yang sama dari tiga pilihan.
CREATE TABLE IF NOT EXISTS login_approvals (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  angka INTEGER NOT NULL,         -- angka pencocok yang tampil di perangkat yang mau masuk
  pilihan TEXT NOT NULL,          -- JSON tiga angka yang tampil di HP aplikasi
  target TEXT NOT NULL,           -- 'web' | 'app' (pindah HP)
  label TEXT,                     -- tebakan perangkat dari user agent
  lokasi TEXT,                    -- kota/negara kira-kira dari Cloudflare
  ip_hash TEXT,
  status TEXT NOT NULL,           -- 'menunggu' | 'disetujui' | 'ditolak' | 'dipakai'
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL,
  decided_at TEXT,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_login_approvals_user ON login_approvals (user_id, status, created_at);
