-- Hapus notifikasi tanpa menghapus permanen (3.51.0): baris hanya ditandai deleted_at,
-- disembunyikan dari lonceng, dan bisa dipulihkan (tombol Urungkan). Baris tetap ikut
-- pembersihan otomatis biasa (>60 hari / >100 per user).
-- Jalankan SEKALI di D1 Console. Kalau muncul "duplicate column name", kolom sudah ada.
ALTER TABLE notifications ADD COLUMN deleted_at TEXT;
