# Server Leosiqra

Satu Cloudflare Worker dengan D1 (SQLite), R2, dan Durable Object untuk realtime.

| Lokasi | Isi |
|---|---|
| `src/index.ts` | Pintu masuk server dan sebagian besar API |
| `src/*.ts` | Bagian yang sudah dipisah dari `index.ts` |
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
