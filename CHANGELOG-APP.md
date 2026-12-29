# Catatan Rilis Aplikasi Leosiqra (Android & iOS)

Versi **Aplikasi** = bungkus native yang dipasang di HP: APK Android (GitHub Releases),
Google Play, dan App Store. Nomornya terpisah dari versi **Web** (`CHANGELOG.md`).
Sumbernya `"appVersion"` di `package.json`, tampil di aplikasi sebagai `Android 1.0.0` / `iOS 1.0.0`.

Isi tampilan aplikasi dimuat langsung dari www.leosiqra.com/app, jadi fitur dan desain baru
ikut versi Web tanpa perlu pasang ulang. Versi Aplikasi cuma naik kalau bagian native berubah:
`android/`, `ios/`, `capacitor.config.ts`, plugin `@capacitor/*`, ikon, izin, splash.

## Arti angka `X.Y.Z`

| Bagian | Naik kalau… |
|---|---|
| **X** (major) | Perubahan besar di bungkus native (ganti fondasi, ID aplikasi, cara login). |
| **Y** (minor) | Kemampuan native baru (plugin, izin, widget, notifikasi jenis baru). |
| **Z** (patch) | Perbaikan native (warna bilah status, ikon, perbaikan crash). |

## Alur rilis

1. Ubah bagian native di branch `claude/…`.
2. `npm run versi -- app patch|minor|major "ringkasan"` → `appVersion` naik + kerangka catatan
   di file ini. Lengkapi catatannya (bahasa user), commit.
3. Bos bilang "gas" → *Deploy main*. Kalau Release `app-vX.Y.Z` belum ada, Deploy main memicu
   *Rilis APK Android* → Release `app-vX.Y.Z` dengan file `leosiqra-android-X.Y.Z.apk`.
   Aplikasi Android lalu menawarkan update sendiri.
4. Google Play / App Store: jalankan *Rilis Google Play* / *Rilis iOS* (versi = `appVersion`).

Nomor build Android (versionCode) = 100.000.000 + (X×1.000.000 + Y×1.000 + Z)×10, jadi selalu
lebih besar dari APK lama yang nomornya masih ikut web (terakhir 4.10.0 = 40.100.000).

<!-- rilis-baru -->

## 1.4.2 — 2026-12-29 — Real-time dan Percakapan mati otomatis di izin notifikasi

- Di izin notifikasi Android, Real-time dan Percakapan (termasuk SMS) sekarang mati sendiri. Yang tercentang cuma Notifikasi dan Senyap. Berlaku di Android 12 ke atas.
- Aplikasi SMS, chat, telepon, email, dan pembuat kode ditahan langsung oleh Android, jadi notifikasinya tidak sampai ke Leosiqra.
- Pesan chat di dalam aplikasi bank atau e-wallet yang kamu pilih juga dilewati.
- Kalau Leosiqra gagal dibuka karena internet mati, aplikasinya sekarang terus mencoba sendiri sampai internet benar-benar jalan lagi.

## 1.4.1 — 2026-12-29 — Aplikasi SMS dan chat diblokir dari pembaca notifikasi

- Aplikasi SMS, telepon, chat, email, dan pembuat kode tidak bisa dipilih lagi di pembaca notifikasi. Kalau pernah dipilih, otomatis dilepas.
- Penyaring OTP, PIN, dan kode di notifikasi bank lebih ketat.

## 1.4.0 — 2026-12-28 — Simpan berkas ke HP, cetak, dan halaman saat internet mati

- **Unduhan tersimpan ke HP:** CSV, Excel, kartu anggota, dan gambar invoice. Di Android masuk ke folder Download atau Pictures/Leosiqra, di iPhone kamu pilih sendiri tempatnya.
- **Cetak dan bagikan** laporan, invoice, dan kartu langsung dari aplikasi.
- Tekan lama ikon Leosiqra untuk langsung Catat transaksi, Scan struk, atau Catat pakai suara.
- Kalau internet mati saat aplikasi dibuka, muncul halaman dengan tombol Coba lagi.
- HP yang Android WebView-nya terlalu lama sekarang diminta memperbaruinya, tidak lagi berhenti di layar pembuka.
- Isi aplikasi tidak terlihat di daftar aplikasi terakhir (Android 13 ke atas dan iPhone).
- iPhone: lokasi untuk Peta Belanja dan Jadwal Sholat, warna bilah status ikut tema, dan geser dari tepi layar untuk kembali. Butuh iOS 16.4 ke atas.

## 1.3.0 — 2026-12-28 — Lokasi di Peta Belanja dan Jadwal Sholat

- **Peta Belanja dan Jadwal Sholat** bisa memakai lokasi HP. Android menanyakan izinnya saat kamu menekan tombol lokasi, dan lokasi tidak dibaca di latar belakang.
- Tablet tanpa GPS atau kamera belakang sekarang bisa memasang Leosiqra.
- Situs lain selalu dibuka di browser HP, bukan di dalam aplikasi.

## 1.2.0 — 2026-12-27 — Baca notifikasi bank & e-wallet

- Leosiqra bisa membaca notifikasi transaksi dari bank dan e-wallet yang kamu pilih, lalu kamu simpan atau tolak.
  Fiturnya mati sampai kamu menyalakannya di Pengaturan → Pembaca Notifikasi.
- Teks notifikasi dibaca di HP dan tidak dikirim. Notifikasi berisi OTP atau kode dilewati.
- Kalau Play Protect memblokir pemasangan, versi 1.1.0 tanpa fitur ini tetap bisa dipakai.

## 1.1.0 — 2026-12-22 — Kunci aplikasi pakai sidik jari / Face ID

- Leosiqra bisa dikunci pakai PIN, sidik jari, atau Face ID (opsional, di Keamanan akun).
- Aplikasi mengenali dirinya ke server, jadi aturan satu akun satu HP dan persetujuan masuk dari HP berlaku.
  Perlu memasang versi ini supaya HP-mu bisa menyetujui permintaan masuk.

## 1.0.3 — 2026-12-22 — Layar pembuka Android menyatu

- Begitu ikon diketuk, logo langsung tampil di tempat yang sama dengan layar pembuka berikutnya,
  jadi tidak ada lagi logo yang bertumpuk atau melompat.

## 1.0.2 — 2026-12-22 — Ikon dan layar pembuka baru

- Ikon aplikasi memakai logo Leosiqra yang baru (Android dan iOS).
- Layar pembuka ikut logo baru, sama dengan layar pembuka di dalam aplikasi.

## 1.0.1 — 2026-12-22 — Layar pembuka Android baru

- Layar pembuka Android sekarang sama persis dengan layar pembuka di dalam aplikasi (latar biru muda,
  logo Leosiqra), jadi gak ada lagi lompatan dari logo lama ke logo baru saat aplikasi dibuka.
- Perbaikan tampilan lain (pindah tab lebih halus, saldo gak hitung dari nol, Kategori di Menu utama)
  ikut versi Web 4.17.0 dan langsung terasa tanpa pasang ulang.

## 1.0.0 — 2026-12-21 — Versi aplikasi sendiri

Mulai sekarang aplikasi Android & iOS punya nomor versi sendiri, terpisah dari versi web. Angkanya mulai lagi dari 1.0.0, tapi isinya sama dengan APK terakhir (4.10.0) dan lebih baru.

- Nomor versi di Profil & Pengaturan sekarang menyebut **Android 1.0.0** atau **iOS 1.0.0**,
  sedangkan isi tampilan yang sedang dimuat tetap tertulis sebagai versi web.
- Warna bilah status ikut warna tema (dari 4.10.0).
- Notifikasi, kamera untuk scan struk, input suara, dan update APK langsung dari aplikasi.
