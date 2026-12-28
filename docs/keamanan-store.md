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
| Hapus akun mandiri dari aplikasi & web (+ URL publik untuk Play) | PR #29; halaman publik `/delete-account` (4.76.0, anchor lama `/privacy#hapus-akun` tetap ada) |
| Secret hanya di env Cloudflare, tidak di repo | `wrangler secret`, dicek pemindai |

## Google Play — Data safety

- **Apakah aplikasi mengumpulkan atau membagikan data pengguna?** Ya (mengumpulkan).
- **Dienkripsi saat dikirim?** Ya (semua lewat HTTPS).
- **Pengguna bisa minta data dihapus?** Ya — di aplikasi (Profil → Hapus akun) dan
  URL: `https://www.leosiqra.com/delete-account?lang=en`.
- **URL kebijakan privasi:** `https://www.leosiqra.com/privacy?lang=en`.
- **Persetujuan (4.76.0):** AI pihak ketiga dan data kesehatan minta izin terpisah sebelum dipakai (`cloudflare/src/izin.ts`),
  sesuai Apple 5.1.2(i) dan User Data Play. Reviewer bisa mencabutnya di Pengaturan › Privasi & keamanan.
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

## Google Play — Pembaca Notifikasi bank (akses notifikasi)

Keputusan Bos 27 Des 2026: fitur ini ikut di rilis Play pertama dan di APK unduhan website (sejak Aplikasi 1.2.0).

**Tidak menambah jenis data di tabel Data safety.** Nominal, jenis, nama toko, nama aplikasi, dan waktu
masuk "Info keuangan lainnya" yang sudah ada (opsional untuk fitur ini). Teks notifikasi dan daftar aplikasi
terpasang hanya diolah di HP dan tidak dikirim, jadi menurut definisi Play tidak "dikumpulkan".
**Jangan** mengirim keduanya ke server/AI tanpa memperbarui formulir ini, `/privacy`, dan layar persetujuan.

**Kalau Play Console / reviewer menanyakan alasan izin (Inggris, siap tempel):**

> Leosiqra is a personal finance tracker. With the user's explicit consent, the optional "Pembaca Notifikasi"
> (Notification Reader) feature uses notification access to detect transaction alerts from the bank and e-wallet
> apps that the user selects, so the user does not have to type each transaction. The notification text is
> processed on the device only and is never uploaded. Notifications from apps the user did not select are ignored,
> SMS, phone, chat, email and authenticator apps are blocked and cannot be selected, and notifications recognised as
> containing one-time passwords, PINs or codes are discarded on the device. Only the amount, direction, merchant or
> counterparty name, app name and time are sent to the user's own account as a suggestion. Nothing is recorded until
> the user taps Save; the user can also reject it. The app remains fully usable without this permission. Leosiqra does
> not provide loans, payments, banking or investment services and does not move money.

**Langkah untuk reviewer (kolom App access, bersama akun demo):**

> 1. Sign in with the demo account. 2. Open Settings (Pengaturan) > Notifikasi & email bank. 3. Read the disclosure and tap
> "Aktifkan Notification Reader", then enable access for Leosiqra. 4. Tick a bank or e-wallet app installed on the device
> (tap "Bankku tidak ada di daftar" to pick another app; SMS, chat and email apps are not listed). 5. When that app posts a transaction notification containing a
> rupiah amount, Leosiqra shows its own notification; tap it to save or reject the transaction.

- **Video:** siapkan rekaman layar langkah 2–5 dari HP asli (nama, nomor rekening, saldo ditutup) kalau diminta.
- **Deskripsi toko:** sebutkan fiturnya, mis. "Opsional: baca notifikasi transaksi dari bank dan e-wallet pilihanmu,
  lalu simpan atau tolak."
- **Fitur keuangan (Financial features):** Leosiqra hanya pencatat, tidak memberi pinjaman, pembayaran, atau jual beli
  investasi. Pilihan di formulirnya dicek lagi saat mengisi. Penyedia jasa keuangan
  [wajib akun organisasi](https://support.google.com/googleplay/android-developer/answer/13634885), jadi deskripsi
  toko jangan memberi kesan menyediakan jasa itu (mis. pinjaman di Usahaku = catatan milik pengguna).

## Google Play — formulir dan aturan lain (dicek 28 Des 2026)

- **Konten buatan AI:** wajib ada tombol lapor di dalam aplikasi
  ([aturan](https://support.google.com/googleplay/android-developer/answer/13985936)). Komponennya
  `src/components/ai/LaporAi.tsx`, hasilnya di Admin › Saran (kategori "Laporan AI"). **Layar baru yang menampilkan
  teks atau gambar buatan AI wajib memakainya.**
- **Financial features declaration** ([aturan](https://support.google.com/googleplay/android-developer/answer/13849271)):
  wajib diisi semua aplikasi. Leosiqra pencatat, tidak menyediakan pinjaman, pembayaran, atau investasi.
- **Health apps declaration** ([aturan](https://support.google.com/googleplay/android-developer/answer/14738291)):
  pilih aktivitas & kebugaran serta nutrisi & berat badan (Olahragaku, Sehatku). Deskripsi toko wajib memuat
  "Leosiqra is not a medical device and does not diagnose, treat, cure, or prevent any medical condition."
  ([aturan](https://support.google.com/googleplay/android-developer/answer/16679511)).
- **Lokasi:** izin COARSE + FINE sejak Aplikasi 1.3.0 (iPhone sejak 1.4.0), hanya saat aplikasi dibuka (Peta Belanja, Jadwal Sholat).
  Tidak ada izin latar belakang, jadi tidak perlu formulir lokasi latar belakang.
- **ID iklan:** tidak dipakai. **Umur:** 18+, sesuai Syarat & Ketentuan.
- **Akun pribadi baru:** 12 penguji ikut closed test 14 hari berturut-turut sebelum boleh rilis
  ([aturan](https://support.google.com/googleplay/android-developer/answer/14151465)).
- **Build toko** (`LeosiqraStore/play|ios` di user agent) tidak boleh menampilkan harga, cara bayar, atau unduhan APK.
  Pakai `useDiToko()`; ajakan memasang aplikasi disembunyikan dengan `useAplikasiAsli()` (`src/lib/useDiToko.ts`).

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
