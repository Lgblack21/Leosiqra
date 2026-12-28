# Server Leosiqra

Satu Cloudflare Worker dengan D1 (SQLite), R2, dan Durable Object untuk realtime.

| Lokasi | Isi |
|---|---|
| `src/index.ts` | Pintu masuk server dan API yang belum dipisah |
| `src/dasar/` | Alat umum: jawaban HTTP, tanggal, kripto, batas percobaan, paket, bahasa |
| `src/akun/` | Login, sesi, Google, 2FA, lupa sandi, perangkat, kunci aplikasi |
| `src/notifikasi/` | Notifikasi push |
| `src/admin/`, `src/mcp/` | Log admin, pencabutan token MCP |
| `tes/` | Tes otomatis |
| `migrations/` | Perubahan database, dijalankan lewat D1 Console |
| `schema-production.sql` | Skema database produksi |
| `maintenance/` | SQL koreksi data yang pernah dijalankan |

## Tes

```bash
npm run cek:server
npm run tes
```

Tes menjalankan server asli di komputer sendiri dengan database kosong. Tidak ada data produksi yang
dibaca atau diubah, dan semua panggilan ke internet diganti jawaban palsu.

Tes jalan otomatis di setiap pull request dan sebelum deploy. Kalau gagal, deploy berhenti.

## Memisah `index.ts`

Berkas yang sudah dipisah tidak boleh mengimpor `index.ts`, dan antarberkas tidak boleh saling impor melingkar.

## Yang wajib dijaga

- `PASSWORD_PEPPER` dan `SESSION_SECRET` jangan diganti atau dihapus. Tanpa nilai yang sama, sandi dan 2FA user tidak bisa diperiksa lagi.
- PBKDF2 di Workers maksimal 100.000 putaran.
- Email yang sudah terdaftar, termasuk akun Google, selalu ditolak saat daftar. Kalau bisa didaftar ulang, akunnya bisa diambil orang.
- Login dengan email tidak dikenal tetap menghitung hash tiruan, dan lupa sandi selalu menjawab sama, supaya orang tidak bisa menebak email yang terdaftar.
- Di produksi, pembatas percobaan yang hilang berarti permintaan ditolak.
- Rute baru untuk Input Cepat harus ditambah di `INPUT_SCOPE_ROUTES` (`akun/akses.ts`). Yang tidak terdaftar ditolak.
