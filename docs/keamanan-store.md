# Keamanan data & isian privasi Play Store / App Store

Ringkasan lapisan keamanan Leosiqra + jawaban yang dipakai saat mengisi formulir
privasi toko aplikasi. **Isian toko harus sama dengan kenyataan dan dengan
`ios/App/App/PrivacyInfo.xcprivacy`** — kalau ada fitur baru yang mengumpulkan data
jenis baru, perbarui tiga-tiganya (halaman `/privacy`, file ini, privacy manifest).

## Lapisan keamanan yang sudah ada

| Lapisan | Di mana |
|---|---|
| HTTPS wajib + HSTS preload (termasuk subdomain) | `public/_headers`, redirect http→https di Worker |
| Sesi cookie `HttpOnly; Secure; SameSite=Lax`, ditandatangani HMAC, bisa dicabut per perangkat | `cloudflare/src/index.ts` (`requireSession`, `/api/member/sessions`) |
| Setiap API member/admin cek sesi di server, user ID hanya dari sesi (anti-IDOR) | Worker; diaudit rutin dengan skill `security-check` |
| Password PBKDF2 + pepper rahasia, 2FA Authenticator (juga untuk login Google), rate limit login/daftar/reset | Worker |
| CORS sempit (tanpa wildcard), Origin dicek untuk aksi penting | `ALLOWED_ORIGINS` |
| Respons API `Cache-Control: no-store`, `nosniff`, `X-Frame-Options: DENY` | `applySecurityHeaders` di Worker |
| Halaman: anti-iframe (`frame-ancestors 'none'`), `base-uri`/`object-src` dikunci, `Referrer-Policy`, `Permissions-Policy` (kamera/mik/lokasi hanya Leosiqra) | `public/_headers` |
| Lampiran/foto di R2 privat, per user, jenis file dicek dari isi, disajikan dengan CSP sandbox | Worker |
| Android: tanpa cleartext (targetSdk 36, `cleartext: false`), sesi/cookie WebView **tidak ikut cadangan** Google Drive/pindah HP | `AndroidManifest.xml`, `res/xml/*_rules.xml` |
| iOS: privacy manifest, tanpa pelacakan, tanpa enkripsi non-standar | `PrivacyInfo.xcprivacy`, `Info.plist` |
| Hapus akun mandiri dari aplikasi & web (+ URL publik untuk Play) | PR #29 — `/privacy#hapus-akun` |
| Secret hanya di env Cloudflare, tidak di repo | `wrangler secret`, dicek pemindai |

## Google Play — Data safety

- **Apakah aplikasi mengumpulkan atau membagikan data pengguna?** Ya (mengumpulkan).
- **Dienkripsi saat dikirim?** Ya (semua lewat HTTPS).
- **Pengguna bisa minta data dihapus?** Ya — di aplikasi (Profil → Hapus akun) dan
  URL: `https://www.leosiqra.com/privacy#hapus-akun`.
- **Dibagikan ke pihak ketiga?** Tidak. Penyedia layanan yang memproses atas nama
  Leosiqra (Cloudflare hosting, OpenRouter untuk AI, Google untuk login/notifikasi/suara)
  menurut aturan Play **bukan** "berbagi".
- **Wajib atau opsional:** Nama, email, data keuangan = wajib (inti aplikasi).
  Foto, audio, lokasi, kesehatan/kebugaran = opsional (hanya kalau fitur dipakai).

| Kategori Play | Jenis data | Tujuan |
|---|---|---|
| Info pribadi | Nama, Alamat email, ID pengguna | Fungsi aplikasi, Manajemen akun |
| Info keuangan | Info keuangan lainnya (saldo, transaksi, hutang, investasi), Riwayat pembelian (PRO/LSQ) | Fungsi aplikasi |
| Foto & video | Foto (struk, barang, koleksi) | Fungsi aplikasi |
| Audio | Rekaman suara (input suara, tidak disimpan) | Fungsi aplikasi |
| Lokasi | Lokasi akurat (Peta Belanja, opsional) | Fungsi aplikasi |
| Kesehatan & kebugaran | Info kesehatan, Info kebugaran (Olahragaku/Sehatku, opsional) | Fungsi aplikasi |
| Pesan / konten | Konten buatan pengguna lainnya (catatan, Cerita) | Fungsi aplikasi |
| Aktivitas aplikasi | Interaksi aplikasi (statistik kunjungan anonim, bisa dimatikan) | Analitik |
| ID perangkat | Token notifikasi push | Fungsi aplikasi |

## App Store — App Privacy

- **Data Used to Track You:** tidak ada.
- **Data Linked to You** (semua untuk *App Functionality*): Contact Info (Name, Email
  Address), Identifiers (User ID), Financial Info (Other Financial Info), Purchases
  (Purchase History), User Content (Photos, Audio Data, Other User Content),
  Location (Precise Location), Health & Fitness (Health, Fitness).
- **Data Not Linked to You:** Usage Data (Product Interaction) untuk *Analytics*.
- Export compliance: hanya HTTPS standar → `ITSAppUsesNonExemptEncryption = NO` (PR #29).

## Catatan review

- Akun demo untuk reviewer Apple/Google wajib disiapkan (email + sandi) di kolom
  "App access"/"Sign-in information" — tanpa itu review ditolak.
- iOS: aplikasi memuat situs live → pastikan fitur native (scan struk, suara, NFC,
  notifikasi) terlihat di catatan review supaya tidak dianggap "sekadar website" (Apple 4.2).
