# Catatan Rilis Leosiqra

Sejak 4.13.0 ada **dua jalur nomor versi**:

| Jalur | Dipakai | Sumber | Catatan rilis | Tag GitHub |
|---|---|---|---|---|
| **Web** | situs (`/dashboard` dkk.), PWA, app HP `/app`, Worker | `"version"` di `package.json` | file ini | `web-vX.Y.Z` (sampai 4.12.0: `vX.Y.Z`) |
| **Aplikasi** | APK Android, Google Play, App Store (bungkus native) | `"appVersion"` di `package.json` | `CHANGELOG-APP.md` | `app-vX.Y.Z` |

Labelnya mengikuti cara user membuka Leosiqra: **Web 4.13.0 · build 283**, **PWA 4.13.0 · build 283**,
**Android 1.0.0**, **iOS 1.0.0** (di aplikasi native juga tertulis "isi 4.13.0", karena tampilannya
dimuat dari web). Logikanya di `src/lib/useVersiPlatform.ts`. Versi Aplikasi hanya naik kalau
bagian native berubah — aturannya di bagian atas `CHANGELOG-APP.md`. Bagian di bawah ini tentang
versi Web.

## Arti angka `X.Y.Z`

| Bagian | Naik kalau… | Contoh |
|---|---|---|
| **X** (major) | Perubahan besar yang mengubah cara pakai: desain ulang menyeluruh, pindah fondasi teknis, data/akun perlu dipindah, fitur lama dihapus. Keputusan Bos. | 3.4.2 → 4.0.0 |
| **Y** (minor) | Ada fitur baru atau perubahan yang terasa user. | 3.1.0 → 3.2.0 |
| **Z** (patch) | Perbaikan bug, keamanan, kecepatan, perapian kode — tanpa fitur baru. | 3.1.0 → 3.1.1 |

**Build** (`· build 147`) = nomor run workflow *Deploy main*, naik sendiri tiap deploy.
Jadi deploy kecil berkali-kali tidak wajib menaikkan versi; build-nya yang membedakan.

## Alur rilis

1. Kerjakan di branch `claude/…` seperti biasa.
2. Sebelum minta "gas", naikkan versi di branch itu:
   `npm run versi -- patch|minor|major "ringkasan"` → `package.json`, `package-lock.json`,
   dan kerangka catatan di file ini ikut berubah. Lengkapi catatannya (bahasa user, bukan
   bahasa kode), commit. Beberapa branch yang di-deploy bersamaan cukup satu kenaikan versi.
3. Bos bilang "gas" → merge ke `main` → workflow *Deploy main*.
4. Setelah live, workflow otomatis membuat tag & GitHub Release `web-vX.Y.Z` (isi = catatan
   versi itu dari file ini) dan mengabari Telegram dengan versi + build. Kalau versinya
   sudah pernah dirilis (tidak dinaikkan), tag tidak dibuat ulang — Telegram menyebutnya.
5. Versi lama / catatan yang diubah: jalankan workflow *Sinkron Release* — membuat Release yang belum
   ada (commit versi lama di `.github/release-targets.txt`) dan memperbarui catatan Release yang sudah ada.
6. APK Android (*Rilis APK Android*) memakai **versi Aplikasi** (`appVersion`), bukan versi web,
   dan dirilis sebagai Release `app-vX.Y.Z` berisi `leosiqra-android-X.Y.Z.apk`. Deploy main
   memicunya otomatis kalau `appVersion` dinaikkan (`npm run versi -- app patch|minor|major "…"`).
   Isi app HP ikut web, jadi update web tidak butuh APK baru.

## Peta versi

| Versi | Tanggal | Tonggak |
|---|---|---|
| 1.0.0 | 16 Apr 2026 | Aplikasi pertama (Firebase) |
| 2.0.0 | 22 Apr 2026 | Pindah ke Cloudflare (Worker + D1), login sendiri |
| 2.1.0 | 14 Jul 2026 | Audit keamanan, login Google, dashboard/investasi/pajak dibenahi |
| 2.2.0 | 22 Jul 2026 | Input Cepat, PWA, logo baru, login username |
| 2.3.0 | 29 Jul 2026 | Transaksi berulang otomatis, tabungan otomatis, impor mutasi, insight AI |
| 2.4.0 | 9 Agu 2026 | Aplikasi HP (Android/iOS) dengan tampilan khusus HP |
| 3.0.0 | 27 Sep 2026 | Desain ulang total web, landing & login; Input Cepat pintar |
| 3.0.1 | 27 Okt 2026 | Menu Profil baru, nomor versi mulai tampil di aplikasi |
| 3.0.2 | 3 Nov 2026 | APK Android pertama di GitHub Releases |
| 3.1.0 | 7 Nov 2026 | Usahaku, Koin, Cerita Hari Ini, Fokus bareng Leo, dan lainnya |
| 3.1.1 | 7 Nov 2026 | Perapian kode menyeluruh, validasi kategori transaksi |
| 3.1.2 | 7 Nov 2026 | Pesan jelas saat rekening belum dipilih |
| 3.1.3 | 7 Nov 2026 | Catatan stok tim lebih aman |
| 3.2.0 | 7 Nov 2026 | Halaman Riwayat versi |
| 3.3.0 | 7 Nov 2026 | Makanku & Leo di tiap fitur |
| 3.3.1 | 7 Nov 2026 | Makanku jadi Sehatku, layar penuh |
| 3.4.0 | 7 Nov 2026 | Analisis makanan dari ketikan & bayar koin |
| 3.5.0 | 7 Nov 2026 | Sehatku › Asuransi |
| 3.5.1 | 7 Nov 2026 | Leo beda di tiap tab Sehatku |
| 3.6.0 | 7 Nov 2026 | Sehatku › Cek |
| 3.6.1 | 8 Nov 2026 | Nama Leosiqra beranimasi |
| 3.6.2 | 8 Nov 2026 | Tombol & form catat transaksi baru |
| 3.6.3 | 8 Nov 2026 | Form catat transaksi lebih ringkas |
| 3.6.4 | 8 Nov 2026 | Pilih rekening & kategori lebih rapi |
| 3.6.5 | 8 Nov 2026 | Hasil jual tidak tercatat dua kali, kebocoran biaya AI ditutup |
| 3.6.6 | 8 Nov 2026 | Pengingat Sehatku lebih andal |
| 3.7.0 | 8 Nov 2026 | Stiker cerita: bagikan angka keuanganmu |
| 3.8.0 | 8 Nov 2026 | Stikerku: fitur stiker sendiri, 1 layar + stiker Struk |
| 3.9.0 | 8 Nov 2026 | Sehatku makin lengkap |
| 3.10.0 | 8 Nov 2026 | Kanvas: rencanakan keuangan di papan bebas |
| 3.11.0 | 8 Nov 2026 | Kanvas versi 2 + Cek Keuangan |
| 3.11.1 | 8 Nov 2026 | Perbaikan Kanvas |
| 3.12.0 | 8 Nov 2026 | Semua Fitur yang hidup |
| 3.12.1 | 8 Nov 2026 | Atur fitur pakai tampilan baru |
| 3.12.2 | 8 Nov 2026 | Semua fitur lebih rapi |
| 3.12.3 | 8 Nov 2026 | Fitur lainnya + label PRO |
| 3.13.0 | 9 Nov 2026 | Rapor Keuangan |
| 3.14.0 | 9 Nov 2026 | Peta Belanja |
| 3.15.0 | 9 Nov 2026 | Jejak & lokasi otomatis |
| 3.15.1 | 9 Nov 2026 | AI Scan pakai tanggal & rekening dari struk |
| 3.16.0 | 9 Nov 2026 | Rekap per wilayah & peta 3D |
| 3.16.1 | 9 Nov 2026 | Tombol peta baru & 3D di tab Peta |
| 3.17.0 | 9 Nov 2026 | Ukuran teks & tampilan lebih ramping |
| 3.18.0 | 9 Nov 2026 | Teduh |
| 3.19.0 | 9 Nov 2026 | Tanggal merah & jadwal sholat |
| 3.20.0 | 9 Nov 2026 | Alkitab & data API Indonesia |
| 3.20.1 | 9 Nov 2026 | Pelafalan Alkitab |
| 3.21.0 | 9 Nov 2026 | Teduh baru: renungan harian, Pelajari, audio Al-Qur'an |
| 3.21.1 | 9 Nov 2026 | Foto kamera & galeri di Stikerku bisa disimpan lagi |
| 3.22.0 | 9 Nov 2026 | Menu samping baru |
| 3.22.1 | 9 Nov 2026 | Halaman daftar tidak lagi langsung lompat ke langkah terakhir |
| 3.23.0 | 9 Nov 2026 | Halaman daftar & masuk baru |
| 3.23.1 | 9 Nov 2026 | Langit Teduh mengikuti jam |
| 3.23.2 | 9 Nov 2026 | Halaman Mulai senada tampilan baru |
| 3.23.3 | 9 Nov 2026 | Logo & tata letak halaman masuk/daftar di layar pendek |
| 3.23.4 | 9 Nov 2026 | Panel halaman masuk/daftar tidak lagi berantakan |
| 3.23.5 | 9 Nov 2026 | Panel halaman masuk/daftar diam, form yang bergulir |
| 3.23.6 | 9 Nov 2026 | Masuk, Daftar & Mulai tampil terang dan lebih ringan |
| 3.24.0 | 9 Nov 2026 | Laporan Usahaku + unduh PDF & Excel |
| 3.25.0 | 9 Nov 2026 | Pajak Center baru |
| 3.26.0 | 9 Nov 2026 | Olahragaku |
| 3.27.0 | 10 Nov 2026 | Olahragaku: shift kerja & coach |
| 3.27.1 | 10 Nov 2026 | Video gerakan |
| 3.27.2 | 10 Nov 2026 | Gambar gerakan kembali |
| 3.27.3 | 10 Nov 2026 | Animasi gerakan |
| 3.27.4 | 10 Nov 2026 | Video promo juga ke Instagram & Facebook |
| 3.28.0 | 10 Nov 2026 | Usahaku: pembukuan usaha terpisah |
| 3.28.1 | 11 Nov 2026 | Usahaku: tarik data per tanggal & bulan |
| 3.28.2 | 11 Nov 2026 | Usahaku: daftar toko baru |
| 3.28.3 | 11 Nov 2026 | Usahaku: ganti logo toko |
| 3.28.4 | 15 Nov 2026 | Perbaikan saldo kas Usahaku |
| 3.28.5 | 15 Nov 2026 | Kas tunai Usahaku tidak bisa minus |
| 3.28.6 | 15 Nov 2026 | Laporan Usahaku: perbandingan periode & per jalur jualan |
| 3.29.0 | 16 Nov 2026 | Usahaku: laba dengan modal barang (HPP) |
| 3.29.1 | 16 Nov 2026 | Perbaikan Olahragaku, kas tunai, halaman masuk |
| 3.30.0 | 16 Nov 2026 | Usahaku: bon pelanggan |
| 3.31.0 | 16 Nov 2026 | Usahaku: pesanan & DP |
| 3.32.0 | 16 Nov 2026 | Usahaku: utang ke supplier |
| 3.33.0 | 16 Nov 2026 | Usahaku tampilan baru: menu samping, kasir layar penuh |
| 3.33.1 | 16 Nov 2026 | Kasir: struk muncul saat bayar |
| 3.39.0 | 16 Nov 2026 | Bingkai logo toko ikut gaya logonya |
| 3.40.0 | 16 Nov 2026 | Tim: kas usaha per staf & kartu staf |
| 3.41.0 | 16 Nov 2026 | Aplikasi Tim bisa dipasang di HP |
| 3.41.1 | 16 Nov 2026 | Pasang aplikasi Tim lewat notifikasi |
| 3.42.0 | 17 Nov 2026 | Nilai emas, saham & kripto ikut harga pasar |
| 3.43.0 | 18 Nov 2026 | Form tambah investasi lebih ramah |
| 3.44.1 | 18 Nov 2026 | Kartu staf desain putih |
| 3.45.2 | 18 Nov 2026 | Perbaikan kecil |
| 3.46.0 | 18 Nov 2026 | Sesuaikan saldo rekening |
| 3.46.1 | 28 Nov 2026 | Logo baru aplikasi Tim |
| 3.47.0 | 28 Nov 2026 | Reksa dana & obligasi ikut harga pasar |
| 3.47.1 | 28 Nov 2026 | SBR & ST bisa dipilih |
| 3.47.2 | 29 Nov 2026 | Reksa dana diisi pakai uang |
| 3.47.3 | 29 Nov 2026 | Ringkasan lebih hidup |
| 3.47.4 | 30 Nov 2026 | Kanvas & Jejak Uang lebih rapi |
| 3.48.0 | 3 Des 2026 | Langganan bisa pakai mata uang asing |
| 3.49.0 | 18 Des 2026 | Sesuaikan saldo bisa jadi catatan harian |
| 3.49.1 | 18 Des 2026 | Alamat MCP dibuka di browser langsung ke panduan |
| 3.49.2 | 18 Des 2026 | Pembaruan keamanan Next.js |
| 3.50.0 | 18 Des 2026 | Sesuaikan saldo di aplikasi HP |
| 3.51.0 | 18 Des 2026 | Hapus notifikasi bisa diurungkan |
| 3.52.0 | 18 Des 2026 | Beranda HP lebih hidup |
| 3.53.0 | 18 Des 2026 | Hero Ringkasan ala anime + Leo punya otak sendiri |
| 3.54.0 | 18 Des 2026 | Alkitab dibacakan suara narator |
| 3.55.0 | 18 Des 2026 | APK ikut GitHub, tablet tampil lebar |
| 3.56.0 | 18 Des 2026 | Tombol kembali ke menu utama & Input Cepat baru |
| 3.57.0 | 18 Des 2026 | Bilah HP ikut tema & mode malam lebih rapi |
| 3.57.1 | 18 Des 2026 | Mode malam: lencana Leo, tombol & logo dirapikan |
| 3.58.0 | 18 Des 2026 | Olahragaku jadi aplikasi sendiri |
| 3.58.1 | 18 Des 2026 | PWA selalu ikut versi terbaru |
| 3.58.2 | 18 Des 2026 | Olahragaku tampil baru |
| 3.58.3 | 18 Des 2026 | Olahragaku terang sebagai bawaan |
| 3.59.0 | 19 Des 2026 | Jadwal olahraga & makan sesuai shift |
| 3.59.1 | 19 Des 2026 | Jadwal jadi menu sendiri, lebih ringkas |
| 3.60.0 | 19 Des 2026 | Leosiqra Coin (LSQ) |
| 3.61.0 | 19 Des 2026 | Top up LSQ masuk transaksi |
| 3.62.0 | 19 Des 2026 | Tema warna & Pengaturan baru |
| 3.63.0 | 19 Des 2026 | Pengaturan dua kolom di tablet & laptop |
| 4.0.0 | 19 Des 2026 | Tema & Pengaturan baru |
| 4.1.0 | 19 Des 2026 | Sidebar lebih cantik & diam saat di-scroll |
| 4.2.0 | 19 Des 2026 | Jejak Uang baru & alamat halaman lebih pendek |
| 4.3.0 | 19 Des 2026 | Investasiku baru |
| 4.4.0 | 19 Des 2026 | Kekayaan baru |
| 4.5.0 | 19 Des 2026 | Fokus tampil baru: ruang kerja menghadap Monas |
| 4.6.0 | 19 Des 2026 | Fitur lainnya tampil baru |
| 4.6.1 | 21 Des 2026 | Login muncul di Google |
| 4.6.2 | 21 Des 2026 | Rapikan laporan Google |
| 4.6.3 | 21 Des 2026 | APK Android: update tidak gagal terpasang |
| 4.7.0 | 21 Des 2026 | Siap Play Store & App Store: hapus akun sendiri |
| 4.7.1 | 21 Des 2026 | Keamanan data diperketat |
| 4.8.0 | 21 Des 2026 | Tampilan HP baru |
| 4.9.0 | 21 Des 2026 | Tampilan HP gaya aplikasi bank |
| 4.10.0 | 21 Des 2026 | Beranda HP makin hidup |
| 4.11.0 | 21 Des 2026 | Tema Singa, Kucing, Anjing, Astronot |
| 4.11.1 | 21 Des 2026 | Area jam iPhone ikut warna pita |
| 4.12.0 | 21 Des 2026 | Kepala halaman diam saat di-scroll |
| 4.12.1 | 21 Des 2026 | Tablet APK gak full layar lagi |
| 4.13.0 | 21 Des 2026 | Versi web & aplikasi dipisah |
| 4.13.1 | 21 Des 2026 | Notifikasi push nyala otomatis kalau izin sudah diberi |
| 4.14.0 | 21 Des 2026 | Input Cepat ikut tema Leosiqra & tema nyambung di semua aplikasi |
| 4.15.0 | 21 Des 2026 | Tambah kategori langsung dari HP, dan lebih cepat |
| 4.16.0 | 22 Des 2026 | Layar pembuka & masuk khusus aplikasi |
| 4.17.0 | 22 Des 2026 | Aplikasi HP lebih halus, tanpa glitch |
| 4.18.0 | 22 Des 2026 | Logo baru Leosiqra |
| 4.18.1 | 22 Des 2026 | Layar pembuka lebih bersih |
| 4.18.2 | 22 Des 2026 | Link unduh APK di Pengaturan, termasuk di tablet |
| 4.19.0 | 22 Des 2026 | Usahaku lebih enak dipakai |
| 4.20.0 | 22 Des 2026 | Tutup kasir, retur, arus kas, dan biaya rutin |
| 4.21.0 | 22 Des 2026 | Paket Basic, PRO, dan MAX dengan bonus LSQ |
| 4.22.0 | 22 Des 2026 | Usahaku: invoice, pelanggan, foto nota, varian & barcode |
| 4.23.0 | 22 Des 2026 | Tampilan baru Tim Usahaku |
| 4.24.0 | 22 Des 2026 | Perapian Usahaku dan aplikasi Tim |
| 4.24.1 | 22 Des 2026 | Logo pembuka tampil sebentar dulu |
| 4.25.0 | 22 Des 2026 | Tetap bisa mencatat tanpa internet |
| 4.25.1 | 22 Des 2026 | Keamanan: ganti sandi & Input Cepat khusus input |
| 4.26.0 | 22 Des 2026 | Unduh aplikasi dari website |
| 4.27.0 | 22 Des 2026 | Keamanan ala bank: kunci PIN & sidik jari, persetujuan masuk dari HP |
| 4.28.0 | 22 Des 2026 | Layar depan baru & kunci aplikasi tanpa PIN |
| 4.29.0 | 22 Des 2026 | Leosiqra dalam 3 bahasa (tahap 1) |
| 4.29.1 | 22 Des 2026 | Kunci aplikasi tidak bisa dilewati lewat iklan |
| 4.30.0 | 22 Des 2026 | Kunci otomatis di aplikasi Android & banner baru |
| 4.31.0 | 22 Des 2026 | Isi aplikasi HP dalam 3 bahasa |
| 4.32.0 | 22 Des 2026 | Bahasa Inggris dan Mandarin di web, bagian pertama |
| 4.33.0 | 22 Des 2026 | Bahasa Inggris dan Mandarin di web: Transaksi, Rekening, Kartu Kredit, Anggaran, Transaksi Rutin |
| 4.34.0 | 23 Des 2026 | Investasi, Kekayaan, Tabungan, dan Hutang & Piutang dalam 3 bahasa |
| 4.35.0 | 23 Des 2026 | Pengaturan dan Impor dalam 3 bahasa |
| 4.36.0 | 23 Des 2026 | AI Leo, Kotak Masuk, dan setup awal dalam 3 bahasa |
| 4.36.1 | 23 Des 2026 | Akun lebih aman: verifikasi 2 langkah, status akun, dan pembayaran |
| 4.36.2 | 23 Des 2026 | Aplikasi tidak lagi terkunci saat pindah halaman |
| 4.37.0 | 23 Des 2026 | Pajak, Langganan & Dompet Bersama 3 bahasa |
| 4.40.0 | 23 Des 2026 | Website, halaman masuk, dan halaman daftar tampil baru |
| 4.43.0 | 23 Des 2026 | Website lebih cepat dan lebih mudah ditemukan |
| 4.44.0 | 23 Des 2026 | Barangku dan Koleksiku dalam 3 bahasa |
| 4.45.0 | 23 Des 2026 | Usahaku dalam 3 bahasa, bagian pertama |
| 4.46.0 | 23 Des 2026 | Isi Usahaku dalam 3 bahasa |
| 4.47.0 | 23 Des 2026 | Kasir, Pelanggan, dan Invoice dalam 3 bahasa |
| 4.48.0 | 23 Des 2026 | Usahaku: Stok, Laporan, dan Tim dalam 3 bahasa |
| 4.49.0 | 23 Des 2026 | Usahaku: semua layar dalam 3 bahasa |
| 4.50.0 | 23 Des 2026 | Olahragaku dalam 3 bahasa |
| 4.51.0 | 23 Des 2026 | Panduan Olahragaku & catatan makan dalam 3 bahasa |
| 4.52.0 | 23 Des 2026 | Sehatku dalam 3 bahasa |
| 4.53.0 | 23 Des 2026 | Ladangku dalam 3 bahasa |
| 4.54.0 | 23 Des 2026 | Teduh dalam 3 bahasa |
| 4.55.0 | 23 Des 2026 | Fokus dalam 3 bahasa |
| 4.56.0 | 23 Des 2026 | Cerita dalam 3 bahasa |
| 4.57.0 | 23 Des 2026 | Stikerku dalam 3 bahasa |
| 4.58.0 | 23 Des 2026 | Kanvas dan Cek Keuangan dalam 3 bahasa |
| 4.59.0 | 23 Des 2026 | Peta Belanja dalam 3 bahasa |
| 4.61.0 | 24 Des 2026 | Website dan halaman masuk dalam 3 bahasa |
| 4.62.0 | 24 Des 2026 | Halaman mulai dalam 3 bahasa |
| 4.63.0 | 24 Des 2026 | Leo menjawab dalam bahasa pilihanmu |
| 4.65.0 | 24 Des 2026 | Notifikasi dan email 3 bahasa |
| 4.66.0 | 24 Des 2026 | Demo dengan semua fitur |
| 4.67.0 | 24 Des 2026 | Email baru dengan logo Leosiqra |
| 4.67.1 | 24 Des 2026 | Kode masuk jadi kode verifikasi |
| 4.67.2 | 27 Des 2026 | Video promo juga ke Threads |
| 4.67.3 | 27 Des 2026 | Email kontak resmi Leosiqra |
| 4.68.0 | 27 Des 2026 | Naik paket dipotong sisa langganan |
| 4.68.1 | 27 Des 2026 | Notifikasi tim lewat Discord |
| 4.68.2 | 27 Des 2026 | Gambar promo dari Discord langsung ke Instagram, Facebook, Threads |
| 4.70.0 | 27 Des 2026 | Baca notifikasi bank & e-wallet di HP Android |
| 4.71.0 | 27 Des 2026 | Catat otomatis dari email bank |
| 4.72.0 | 27 Des 2026 | Kirim data keuangan ke emailmu |
| 4.73.0 | 27 Des 2026 | Tutorial teruskan email bank |
| 4.73.1 | 27 Des 2026 | Tutorial email bank: perbaikan langkah Gmail |
| 4.74.0 | 28 Des 2026 | Alamat email bank lebih aman |
| 4.75.0 | 28 Des 2026 | Pengaturan lebih rapi |
| 4.75.1 | 28 Des 2026 | Menu Kirim data ke email lebih gampang ditemukan |
| 4.75.2 | 28 Des 2026 | Kotak Masuk lebih bersih |
| 4.76.0 | 28 Des 2026 | Privasi, syarat, dan refund lebih jelas |
| 4.76.1 | 28 Des 2026 | Info pengelola lebih ringkas |
| 4.77.0 | 28 Des 2026 | Laporkan jawaban AI yang salah |
| 4.77.1 | 28 Des 2026 | Bukti pembayaran tersimpan lebih aman |
| 4.77.14 | 28 Des 2026 | Pengingat dan Leo lebih rapi |
| 4.78.0 | 28 Des 2026 | Aplikasi HP lebih rapi, Statistik baru, Pajak dan Data Pasar masuk aplikasi |
| 4.79.0 | 28 Des 2026 | Notifikasi dan email yang sama jadi satu kartu |
| 4.79.1 | 29 Des 2026 | Batas paket mengikuti masa aktif, cadangan data tiap malam |
| 4.80.0 | 29 Des 2026 | SMS dan OTP diblokir, notifikasi dan email bank opsional |
| 4.80.1 | 29 Des 2026 | Leo duduk di bawah kartu Ringkasan, gambar Tahun Baru dan Isra Mikraj |
| 4.81.0 | 29 Des 2026 | Beranda HP: uang hari ini dan rekening bentuk kartu ATM |
| 4.82.0 | 29 Des 2026 | Permintaan masuk langsung muncul, pindah HP lebih cepat |
| 4.83.0 | 29 Des 2026 | Tanggal merah sekarang ada ceritanya |
| 4.83.1 | 29 Des 2026 | Angka Masuk, Keluar, Net lebih jelas di semua tema |
| 4.83.2 | 29 Des 2026 | Izin baca notifikasi lebih gampang dinyalakan |
| 4.87.0 | 30 Des 2026 | Halaman depan aplikasi: gambar dan bacaan baru |
| 4.88.0 | 30 Des 2026 | Kenalan dengan Olahragaku, Usahaku, dan Input Cepat |
<!-- peta-baru -->

Versi 1.0.0–3.0.2 disusun ulang dari riwayat git pada 7 Nov 2026: dulu angka versi tidak
dinaikkan per fitur (package.json loncat dari 0.1.0 ke 3.0.1), jadi tiap versi lama
mewakili satu era, bukan satu deploy. Tag & GitHub Release versi lama menunjuk ke commit
terakhir di `main` pada tanggal versi itu (3.0.1 & 3.1.0: commit yang menaikkan versinya).

Catatan di bawah tampil juga di aplikasi (Pengaturan › Riwayat versi, app HP: Profil ›
versi), jadi tulis dengan bahasa user. Format tiap entri:
`## X.Y.Z — YYYY-MM-DD — Judul singkat`, lalu daftar poin (`- `); baris lanjutan
menjorok 2 spasi; **tebal** dan `kode` boleh.

<!-- rilis-baru -->

## 4.88.0 — 2026-12-30 — Kenalan dengan Olahragaku, Usahaku, dan Input Cepat

- **Olahragaku, Usahaku, dan Input Cepat sekarang punya halaman kenalan masing-masing**: itu aplikasi apa, buat siapa, isinya apa saja, dan cara memasangnya. Bukanya dari halaman depan aplikasi (ketuk ikonnya di Layanan Lainnya), dari halaman pasang, atau dari bagian bawah website.
- **Cara pasangnya pakai animasi**, dibedakan untuk Android dan iPhone. Dibuka dari komputer, ada QR yang langsung menuju aplikasinya.
- **Dijelaskan juga bahwa ketiganya versi PWA**, dipasang dari Chrome atau Safari, bukan dari Play Store atau App Store.
- Tersedia dalam bahasa Indonesia, Inggris, dan Mandarin.

## 4.87.0 — 2026-12-30 — Halaman depan aplikasi: gambar dan bacaan baru

- **Banner di halaman depan aplikasi punya gambar baru**, dengan judul yang lebih dekat ke keseharian: gaji yang cepat habis, kopi yang ternyata Rp6,6 juta setahun, sampai niat olahraga yang cuma kuat tiga hari.
- **Isinya sekarang bacaan pendek**, bukan daftar poin. Di akhir tiap bacaan ada satu hal kecil yang bisa langsung dicoba.
- **HP dan tablet punya tampilan sendiri.** Di tablet bannernya lebih tinggi, tulisannya lebih besar, dan gambarnya dibuat khusus untuk layar lebar.
- Tersedia dalam bahasa Indonesia, Inggris, dan Mandarin.

## 4.83.2 — 2026-12-29 — Izin baca notifikasi lebih gampang dinyalakan

- Muncul tulisan "Setelan terbatas" waktu menyalakan pembaca notifikasi? Langkah bukanya sekarang ada di bawah tombolnya, satu per satu.
- Kamu juga diberi tahu mana yang perlu dicentang: cukup Notifikasi dan Senyap.

## 4.83.1 — 2026-12-29 — Angka Masuk, Keluar, Net lebih jelas di semua tema

- **Kotak Masuk, Keluar, dan Net di Transaksi (HP) sekarang berlatar putih**, jadi angkanya jelas di semua tema. Dulu hijau dan merahnya tenggelam di tema berwarna terang.
- Hijau dan merah nominal transaksi di HP dibuat lebih tegas.
- Peringatan masa aktif di Profil juga lebih jelas.

## 4.83.0 — 2026-12-29 — Tanggal merah sekarang ada ceritanya

- **Kartu tanggal merah sekarang berisi cerita.** Ketuk kartunya dan kamu dapat artikel kecil tentang hari itu, satu fakta menarik, dan satu tips biar dompet aman. Tidak lagi langsung disodori daftar tanggal setahun.
- **Tiap hari raya punya sampulnya sendiri,** dari lampion Imlek sampai lilin Nyepi. Kalau dua hari raya berdekatan, dua-duanya bisa dibaca di tempat yang sama.
- **Mau intip libur sesudahnya?** Ketuk "Sesudah ini". Daftar lengkapnya tetap ada di "Kalender setahun".
- Tersedia dalam bahasa Indonesia, Inggris, dan Mandarin, di aplikasi HP dan web.

## 4.82.0 — 2026-12-29 — Permintaan masuk langsung muncul, pindah HP lebih cepat

- **Permintaan masuk langsung muncul.** Dulu, sesudah masuk akun di aplikasi, angka persetujuan baru muncul setelah aplikasinya ditutup dan dibuka lagi. Sekarang muncul sendiri, dan notifikasinya tampil di atas layar.
- Kalau aplikasinya sedang terkunci, layar kunci memberi tahu ada yang mau masuk. Buka kuncinya untuk mengizinkan atau menolak.
- **Pindah HP lebih cepat.** Begitu diizinkan, HP baru langsung masuk dan HP lama langsung keluar.

## 4.81.0 — 2026-12-29 — Beranda HP: uang hari ini dan rekening bentuk kartu ATM

- **Beranda di HP sekarang menunjukkan uang masuk dan keluar hari ini**, bukan lagi sebulan. Total saldo tetap di tempatnya, dan angka sebulan ada di halaman Transaksi.
- **Ketuk Total saldo** untuk membuka semua rekeningmu dalam bentuk kartu ATM. Ketuk kartunya untuk melihat isinya.
- **Ketuk Masuk atau Keluar hari ini** untuk melihat transaksinya, lalu ketuk satu transaksi kalau mau mengubah atau menghapusnya.
- **Hijau dan merah di Transaksi lebih terang**, jadi uang masuk dan keluar lebih gampang dibedakan, juga di mode gelap.

## 4.80.1 — 2026-12-29 — Leo duduk di bawah kartu Ringkasan, gambar Tahun Baru dan Isra Mikraj

- Leo di kartu atas Ringkasan (web) sekarang duduk di tepi bawah kartu, tidak melayang di tengah gambar.
- Gambar baru untuk Tahun Baru dan Isra Mikraj di kartu itu.
- Komentar Leo soal pengeluaran hari ini dibetulkan. Kalau sudah lewat rata-rata harianmu, Leo bilang begitu, bukan "masih aman".

## 4.80.0 — 2026-12-29 — SMS dan OTP diblokir, notifikasi dan email bank opsional

- **Baca notifikasi dan email bank sekarang jelas opsional.** Ada peringatan sebelum kamu menyalakannya.
- **SMS tidak dibaca.** Aplikasi SMS, telepon, chat, email, dan pembuat kode tidak bisa dipilih.
- **Notifikasi dan email berisi OTP, PIN, atau kode dibuang** dengan penyaring yang lebih ketat, sebelum disimpan atau dikirim.
- Pintasan iPhone untuk SMS bank dihapus. Kalau sudah terpasang di iPhone-mu, hapus lewat aplikasi Pintasan.

## 4.79.1 — 2026-12-29 — Batas paket mengikuti masa aktif, cadangan data tiap malam

- Batas Dompet Bersama, akun tim Usahaku, dan catat uang lewat AI luar sekarang mengikuti masa aktif paket. Setelah paket habis, batasnya kembali ke Gratis. Dompet, anggota, dan akun tim yang sudah ada tidak dihapus.
- Data Leosiqra disalin tiap malam ke penyimpanan terpisah untuk berjaga-jaga kalau server bermasalah. Salinannya terhapus otomatis setelah 28 hari.

## 4.79.0 — 2026-12-28 — Notifikasi dan email yang sama jadi satu kartu

- **Satu transaksi, satu kartu.** Kalau notifikasi HP dan email bank membahas transaksi yang sama, di Kotak Masuk sekarang jadi satu kartu dan cukup disimpan sekali.
- **Yang datang belakangan tidak muncul lagi.** Kalau kartunya sudah kamu simpan lalu pasangannya baru masuk, Leosiqra tahu itu transaksi yang sama.
- **Yang meragukan tetap dipisah,** karena bisa saja memang dua transaksi dengan nominal sama. Tandanya "Mungkin kembar", dan terlihat tanpa perlu membuka kartunya.

## 4.78.0 — 2026-12-28 — Aplikasi HP lebih rapi, Statistik baru, Pajak dan Data Pasar masuk aplikasi

- **Kepala halaman di HP sekarang seragam**, warnanya menyatu dengan bilah status, dan semua halaman punya tombol kembali.
- **Statistik** punya grafik 6 bulan yang bisa ditekan, rata-rata per hari, jumlah transaksi, sisa uang, dan perbandingan dengan bulan sebelumnya.
- **Pajak Center dan Data Pasar** terbuka di dalam aplikasi, tidak pindah ke versi web lagi.
- Scan struk bisa memakai foto dari galeri.
- Tombol kembali Android menutup lembar yang terbuka dulu, baru pindah halaman.
- Jenis rekening di halaman Rekening memakai bahasa Indonesia.
- Beberapa kartu yang susah dibaca di mode gelap sudah diperbaiki.

## 4.77.14 — 2026-12-28 — Pengingat dan Leo lebih rapi

- Dua pesan pertama ke Leo yang terkirim hampir bersamaan sekarang sama-sama dijawab dan tersimpan.
- Pengingat tagihan kartu kredit, ringkasan kemarin, dan pengingat SPT dijaga supaya tidak terkirim dua kali.
- Catat cepat tanpa kategori sekarang masuk ke Lainnya, tidak lagi gagal.

## 4.77.1 — 2026-12-28 — Bukti pembayaran tersimpan lebih aman

- Foto bukti pembayaran sekarang disimpan langsung di penyimpanan Leosiqra, tidak lagi lewat layanan gambar pihak ketiga.
- Kebijakan Privasi disesuaikan dengan perubahan ini.

## 4.77.0 — 2026-12-28 — Laporkan jawaban AI yang salah

- Jawaban, gambar, dan saran buatan AI sekarang punya tombol **Laporkan**. Kalau isinya salah, berbahaya, atau tidak pantas, kirim ke tim Leosiqra tanpa keluar dari aplikasi.
- Di aplikasi Android dan iPhone, ajakan memasang aplikasi tidak muncul lagi karena aplikasinya sudah terpasang.
- Warna dan ikon bilah status di aplikasi Android sekarang mengikuti tema.
- Cek Keuangan tidak lagi melebar keluar layar HP.

## 4.76.1 — 2026-12-28 — Info pengelola lebih ringkas

- Kartu pengelola di halaman legal dan kontak sekarang lebih ringkas: nama, kota, dan email. NIB dan alamat lengkap tidak ditampilkan.

## 4.76.0 — 2026-12-28 — Privasi, syarat, dan refund lebih jelas

- **Pusat Privasi & Keamanan** di Pengaturan dan Profil aplikasi: atur izin AI dan data kesehatan, hapus riwayat, ekspor data, dan hapus akun dari satu tempat.
- Fitur AI dan data kesehatan sekarang **minta izinmu dulu** saat pertama dipakai. Izinnya terpisah dan bisa dicabut kapan saja. Mencabut izin data kesehatan ikut menghapus datanya.
- Kebijakan Privasi serta Syarat & Ketentuan ditulis ulang, lebih jelas dan tersedia dalam bahasa Inggris. Ditambah halaman cookie, pembayaran, refund, LSQ, cara hapus akun, dan kontak pengaduan.
- **Hapus akun** sekarang juga menghapus semua foto dan catatan di fitur tambahan, lalu memberi nomor acuan dan konfirmasi lewat email.
- Pembaca notifikasi menjelaskan data yang dibaca sebelum izin Android dibuka, dan memberi tahu kalau izinnya sudah dicabut.
- Diperbaiki: tautan kalender gagal dimuat kalau kamu punya transaksi rutin.
- Halaman pembayaran pindah ke `/pembayaran`. Tautan lama tetap jalan.

## 4.75.2 — 2026-12-28 — Kotak Masuk lebih bersih

- Kartu status sumber di atas Kotak Masuk dihapus. Waktu email bank terakhir bisa dilihat di Pengaturan → **Notifikasi & email bank**.
- Kartu **Teruskan email bank** dan **Baca langsung dari HP ini** bisa dibuka dan ditutup lewat panahnya. Yang sudah aktif tertutup dulu.

## 4.75.1 — 2026-12-28 — Menu Kirim data ke email lebih gampang ditemukan

- Di web dan tablet, **Kirim data ke email** sekarang punya menu sendiri di Pengaturan → Profil & akun. Bisa juga dicari lewat kolom cari pengaturan.

## 4.75.0 — 2026-12-28 — Pengaturan lebih rapi

- Menu Pengaturan disusun ulang jadi empat kelompok: **Akun**, **Catat transaksi**, **Keuangan**, dan **Aplikasi**. Susunannya sama di layar lebar dan di HP.
- Mengatur sumber catatan dari bank sekarang ada di menu sendiri: Pengaturan → **Notifikasi & email bank** (di aplikasi HP: Profil). Tautan "Atur sumber" di Kotak Masuk dihapus.
- Hapus semua data pindah ke Privasi & keamanan → **Atur ulang data**, tidak lagi digabung dengan Input Cepat.
- Bahasa, tema, dan pengaturan Leo sekarang jadi satu di **Tampilan & bahasa**.

## 4.74.0 — 2026-12-28 — Alamat email bank lebih aman

- Alamat khusus untuk meneruskan email bank sekarang selalu disembunyikan. Menyalinnya harus pakai kata sandi Leosiqra.
- Begitu terhubung ke satu Gmail, email yang diteruskan dari Gmail lain ditolak. Mau pindah Gmail? Tekan **Ganti alamat**.
- Usulan dari email bank memakai nama tujuan pembayaran sebagai judul, bukan tulisan seperti "PAN".

## 4.73.1 — 2026-12-27 — Tutorial email bank: perbaikan langkah Gmail

- Tutorial meneruskan email bank sekarang lima langkah, dari tujuh. Alamat khususmu ditambahkan langsung dari layar filter Gmail.
- Langkah lama yang menyuruh mengetik alamat di kotak kosong Setelan Gmail dihapus, karena bisa ditolak Gmail.
- Konfirmasi dari Gmail lebih tahan perubahan format. Kalau linknya tidak terbaca, kamu tetap diberi tahu.

## 4.73.0 — 2026-12-27 — Tutorial teruskan email bank

- Mengatur Gmail supaya meneruskan email bank sekarang ada tutorialnya: tujuh langkah bergambar, satu per satu, di web dan
  aplikasi HP. Buka Pengaturan → Pembaca Notifikasi, atau di HP Kotak Masuk → **Atur sumber**.
- Langkahnya mencakup dua tampilan Gmail, dan diingat waktu kamu pindah ke Gmail lalu kembali.
- Tutorial lengkapnya juga bisa dibaca di halaman Panduan, tanpa login.

## 4.72.0 — 2026-12-27 — Kirim data keuangan ke emailmu

- Data transaksimu bisa dikirim ke email akunmu sebagai file CSV yang bisa dibuka di Excel. Di aplikasi HP ada di Profil, di web ada di Pengaturan → Impor / ekspor CSV.
- Pilih bulan ini, 3 bulan, tahun ini, atau semua. Di web bisa juga pakai tanggal sendiri.
- Maksimal 2 kali sehari, dan hanya ke email akunmu sendiri.
- Kalau emailnya tidak kelihatan, cek folder spam. Petunjuknya sekarang juga ada di Laporan bulanan via email.

## 4.71.0 — 2026-12-27 — Catat otomatis dari email bank

- **Email bank sekarang bisa jadi catatan otomatis, gratis di semua perangkat.** Kamu dapat alamat khusus, lalu Gmail
  meneruskan email bankmu ke situ. Leosiqra tidak perlu akses ke Gmail-mu.
- Kamu pilih sendiri sumbernya di Pengaturan → Pembaca Notifikasi: notifikasi HP, email bank, atau dua-duanya. Di HP,
  buka Kotak Masuk → **Atur sumber**.
- Transaksi yang sama dari dua sumber diberi tanda, supaya tidak tersimpan dua kali.
- Isi email tidak disimpan, dan email berisi OTP atau kode dibuang. Email yang formatnya belum dikenal dibaca AI,
  maksimal 10 email per hari. Selebihnya tetap masuk dan kamu isi sendiri.
- Pengaturan di Gmail dilakukan sekali lewat komputer. Yahoo Mail gratis belum bisa, karena tidak bisa meneruskan email.
- **Sambungan lewat pihak ketiga dihentikan:** Gmail, Google Calendar, Google Sheets, Notion, dan Slack versi lama. Sisa
  hari yang sudah kamu bayar dikembalikan otomatis dalam LSQ. Transaksi dan usulan yang sudah ada tetap tersimpan.
- Google Calendar dan Google Sheets sekarang memakai tautan rahasia buatan Leosiqra, gratis dan tanpa login Google.
  Buka **Aplikasi terhubung**, buat tautannya, lalu tempel sekali. Kalendernya juga bisa dipakai di iPhone dan Outlook.
- Pengingat lama di Google Calendar dan salinan lama di Google Sheets tidak dihapus, tapi tidak diperbarui lagi. Kalau
  memakai tautan baru, hapus yang lama supaya tidak dobel.

## 4.70.0 — 2026-12-27 — Baca notifikasi bank & e-wallet di HP Android

- Di aplikasi Android 1.2.0, Leosiqra bisa membaca notifikasi transaksi dari bank dan e-wallet yang kamu pilih.
  Nyalakan di Pengaturan → Pembaca Notifikasi.
- Ada transaksi, Leosiqra memberi notifikasi. Kamu buka, lalu simpan atau tolak. Tidak ada yang tercatat sendiri.
- Teks notifikasi dibaca di HP dan tidak dikirim. Notifikasi berisi OTP atau kode dilewati.
- Baca langsung dari HP khusus Android. Di iPhone, pakai Gmail yang terdaftar di bankmu. Biaya LSQ-nya
  tertulis sebelum kamu menghubungkan, dan gratis di paket PRO dan MAX.
- Email Gmail dan pesan Slack sekarang dicek otomatis 2 kali sehari, sekitar 13.00 dan 21.00 WIB. Butuh cepat?
  Ketuk **Periksa sekarang**, maksimal 3 kali sehari untuk tiap aplikasi.
- Halaman unduhan punya bantuan kalau pemasangan APK diblokir Play Protect.

## 4.68.0 — 2026-12-27 — Naik paket dipotong sisa langganan

- **Naik paket sekarang lebih hemat.** Sisa langgananmu langsung memotong harga paket baru, dan paket barunya aktif penuh sejak pembayaranmu disetujui.
- Potongannya kelihatan sebelum kamu bayar. Kalau sisa langgananmu lebih besar dari harga paket baru, kamu tidak perlu transfer dan lebihnya jadi tambahan hari.
- Turun paket tetap seperti biasa: sisanya jadi tambahan hari, tidak ada uang kembali.

## 4.67.3 — 2026-12-27 — Email kontak resmi Leosiqra

- **Email kontak Leosiqra sekarang memakai alamat resmi @leosiqra.com.** Butuh bantuan, kirim ke support@leosiqra.com.
- Halaman Hubungi Kami juga menampilkan alamat sesuai keperluan: billing@ untuk pembayaran dan langganan, info@ untuk pertanyaan umum, bisnis@ untuk kerja sama dan iklan.

## 4.67.2 — 2026-12-27 — Video promo juga ke Threads

- Video promo Leosiqra yang tayang di Instagram sekarang bisa ikut tayang di Threads @leosiqra_official.
- Tidak ada yang berubah di aplikasimu.

## 4.67.1 — 2026-12-24 — Kode masuk jadi kode verifikasi

- Email berisi kode untuk masuk dari perangkat baru sekarang menyebutnya "kode verifikasi", termasuk di judul emailnya.

## 4.67.0 — 2026-12-24 — Email baru dengan logo Leosiqra

- **Email dari Leosiqra tampil dengan logo dan desain baru.** Berlaku untuk kode masuk, reset password, izin masuk HP baru, dan laporan bulanan.
- Kode masuk lebih besar dan gampang disalin, lengkap dengan perangkat yang mencoba masuk dan batas waktunya.
- Tampilannya mengikuti mode gelap di aplikasi email yang mendukung, dan pas di layar HP.

## 4.66.0 — 2026-12-24 — Demo dengan semua fitur

- **Halaman demo (`/contoh`) dibuat ulang.** Semua fitur sekarang bisa dicoba tanpa daftar, versi web maupun versi HP: transaksi, laporan, anggaran, investasi, tabungan, hutang, usaha, olahraga, cerita, sampai pajak.
- Isinya sudah lengkap dengan data tokoh rekaan bernama Dimas, sekitar enam bulan catatan. Setiap hari bertambah satu atau dua transaksi baru dengan sendirinya.
- Semua boleh ditambah, diubah, atau dihapus. Begitu kamu keluar dari demo, perubahannya terhapus dan akun aslimu tidak tersentuh.
- Demo tersedia dalam Indonesia, English, dan 中文. Jawaban AI, harga saham, dan berita di dalamnya hanya contoh.

## 4.65.0 — 2026-12-24 — Notifikasi dan email 3 bahasa

- Notifikasi di HP dan daftar notifikasi (ikon lonceng) ikut bahasa yang kamu pilih: Indonesia, English, atau Mandarin. Ini termasuk pengingat tagihan, peringatan anggaran, ringkasan harian, serta rekap mingguan dan bulanan.
- Email kode masuk, reset kata sandi, dan laporan bulanan juga ikut bahasamu.
- Nama rekening, kategori buatanmu, dan judul pengingat tetap seperti yang kamu tulis.
- Pilihan bahasa sekarang ikut tersimpan di akun untuk notifikasi. Setelah ganti bahasa, buka Leosiqra sekali lagi supaya notifikasi berikutnya ikut berubah.

## 4.63.0 — 2026-12-24 — Leo menjawab dalam bahasa pilihanmu

- Leo AI menjawab dalam bahasa yang kamu pilih: Indonesia, Inggris, atau Mandarin. Kalau kamu menulis dalam bahasa lain, Leo ikut bahasa pesanmu.
- Olahragaku, Makanku, dan taksir harga Ladangku juga memakai bahasa pilihanmu untuk hasil AI yang baru. Teks iklannya tetap bahasa Indonesia.
- Pesan galat seperti “Nominal tidak valid” sekarang ikut bahasa pilihan, di web dan di HP.

## 4.62.0 — 2026-12-24 — Halaman mulai dalam 3 bahasa

- Halaman mulai (pilih tujuan, pengingat, dan catatan pertama) sekarang tersedia dalam bahasa Indonesia, Inggris, dan Mandarin. Catatan pertama paham tulisan seperti “Coffee 25k” dan “咖啡 2.5万”.
- Halaman izin untuk menghubungkan aplikasi AI ikut bahasa yang kamu pilih.

## 4.61.0 — 2026-12-24 — Website dan halaman masuk dalam 3 bahasa

- **Website Leosiqra** sekarang tampil dalam Indonesia, English, atau 中文: beranda, harga, pertanyaan umum, Hubungi Kami, dan cara pasang aplikasi. Pilih bahasanya lewat tombol bola dunia di atas (di HP ada di dalam menu).
- **Halaman masuk, daftar, dan lupa kata sandi** ikut juga, di website maupun di aplikasi HP, termasuk langkah verifikasi dan pesan kesalahannya.
- Artikel panduan, Kebijakan Privasi, dan Syarat Layanan masih dalam bahasa Indonesia, dan sekarang ada keterangannya kalau kamu memakai bahasa lain.

## 4.60.0 — 2026-12-23 — Aplikasi Tim dan halaman bantuan dalam 3 bahasa

- **Aplikasi Tim** (kasir dan staf lain) sekarang bisa dipakai dalam Indonesia, English, atau 中文. Bahasanya dipilih di layar masuk atau lewat tombol di bawah halaman.
- **Kartu e-money**, **Panduan**, **Riwayat versi**, dan **Hubungi Kami** juga ikut bahasa yang kamu pilih. Isi catatan tiap versi tetap dalam bahasa Indonesia.
- Di aplikasi HP, permintaan izin masuk dari perangkat lain dan tawaran masuk pakai sidik jari atau wajah ikut diterjemahkan, begitu juga layar pembukanya.

## 4.59.0 — 2026-12-23 — Peta Belanja dalam 3 bahasa

- **Peta Belanja** sekarang tampil dalam Indonesia, English, atau 中文, sesuai bahasa yang kamu pilih: tab Peta, Jejak, dan Rekap, termasuk putar ulang perjalanan.
- Pengaturan **Lokasi & privasi** dan zona privat juga ikut.
- Nama tempat, catatan, dan lokasi yang sudah kamu simpan tidak berubah.

## 4.58.0 — 2026-12-23 — Kanvas dan Cek Keuangan dalam 3 bahasa

- **Kanvas** sekarang tampil dalam Indonesia, English, atau 中文, sesuai bahasa yang kamu pilih: diagram arus uang, delapan jenis papan beserta pertanyaan, tugas, hitungan, dan sarannya.
- **Cek Keuangan** (Rapor Keuangan) juga ikut: nilai, tujuh indikator, simulasi "Bagaimana kalau…", dan rencana perbaikannya.
- Jawaban, angka, dan catatan tempelmu tidak berubah. Kanvas yang kamu beri nama sendiri tetap memakai nama itu.

## 4.57.0 — 2026-12-23 — Stikerku dalam 3 bahasa

- Stikerku sekarang tampil dalam Indonesia, Inggris, atau Mandarin, mengikuti bahasa yang kamu pilih. Tulisan di 28 stikernya ikut berganti, jadi gambar yang kamu bagikan memakai bahasa yang sama.
- Catatan transaksi yang kamu tulis sendiri tetap apa adanya.

## 4.56.0 — 2026-12-23 — Cerita dalam 3 bahasa

- Cerita Hari Ini sekarang tampil dalam Indonesia, Inggris, atau Mandarin, mengikuti bahasa yang kamu pilih: halaman tulis, mood, gaya ilustrasi, kalender, dan kumpulan cerita.
- Cerita yang kamu tulis tetap apa adanya. Teks saat kamu membagikan cerita masih memakai judul bahasa Indonesia.

## 4.55.0 — 2026-12-23 — Fokus dalam 3 bahasa

- Fokus sekarang tampil dalam Indonesia, Inggris, atau Mandarin, mengikuti bahasa yang kamu pilih: timer, musik, istirahat, latihan napas, dan rekap.
- Notifikasi sesi selesai dan materi singkat dari Leo ikut bahasa yang sama. Judul kegiatan yang kamu tulis sendiri tidak diubah.

## 4.54.0 — 2026-12-23 — Teduh dalam 3 bahasa

- **Teduh sekarang bisa Bahasa Indonesia, English, dan 中文**, di web maupun di aplikasi HP: beranda, renungan harian, jadwal sholat, pustaka kitab, catatan, dan jeda napas.
- Terjemahan ayat Al-Qur'an, tafsir, dan teks Alkitab tetap Bahasa Indonesia, sesuai sumber resminya.

## 4.53.0 — 2026-12-23 — Ladangku dalam 3 bahasa

- **Ladangku sekarang bisa Bahasa Indonesia, English, dan 中文**, di web maupun di aplikasi HP: ringkasan cuan sampingan, jual barang, tagih teman, dan patungan.
- Pesan WhatsApp dan iklan jualan tetap ditulis dalam Bahasa Indonesia, karena yang membaca teman dan calon pembelimu.

## 4.52.0 — 2026-12-23 — Sehatku dalam 3 bahasa

- **Sehatku sekarang bisa Bahasa Indonesia, English, dan 中文**, di web maupun di aplikasi HP: biaya kesehatan, polis dan klaim asuransi, cek rutin, kartu vaksin, dan panduan Leo.
- Nama polis, klaim, dan catatan yang kamu tulis sendiri tidak diubah. Jawaban Leo masih Bahasa Indonesia.
- Perbaikan: di HP dengan mode gelap, judul halaman Sehatku sekarang terbaca. Sebelumnya tulisannya putih di atas latar terang.

## 4.51.0 — 2026-12-23 — Panduan Olahragaku & catatan makan dalam 3 bahasa

- **Isi Olahragaku lengkap dalam Bahasa Indonesia, English, dan 中文**: penjelasan 20 metode diet, contoh menu harian, soal cek kecocokan, serta langkah dan tips 40 gerakan.
- **Tab Makan** juga ikut bahasa yang kamu pilih: ringkasan kalori, catat makanan, dan panduan singkat dari Leo.
- Nama makanan dan catatan yang kamu tulis sendiri tidak diubah. Saran dan program buatan Leo masih Bahasa Indonesia.

## 4.50.0 — 2026-12-23 — Olahragaku dalam 3 bahasa

- **Olahragaku sekarang bisa bahasa Inggris dan Mandarin**: Program, Jadwal, Kebiasaan, Latihan, Metode, dan Progres ikut bahasa yang kamu pilih, juga di aplikasi Olahragaku yang dipasang terpisah.
- Di aplikasi Olahragaku ada tombol **bahasa** di bagian bawah tab Program.
- Nama gerakan, nama metode diet, contoh menu harian, dan peringatan kesehatan juga diterjemahkan. Kebiasaan yang kamu tulis sendiri tidak diubah.
- Penjelasan panjang tiap metode, langkah tiap gerakan, dan tab Makan masih bahasa Indonesia, menyusul di versi berikutnya. Jawaban dan program buatan Leo juga masih bahasa Indonesia.
- Perbaikan: target kebiasaan yang memakai koma (misalnya 2,5) tidak lagi berubah jadi 25 saat dibuka lalu disimpan ulang.

## 4.49.0 — 2026-12-23 — Usahaku: semua layar dalam 3 bahasa

- Layar Usahaku yang tersisa sekarang bisa dibaca dalam Bahasa Indonesia, English, dan 中文, di web maupun di aplikasi HP: anggota, tagihan, setoran tim, dan laporannya.
- Kartu, file Excel, dan pesan WhatsApp untuk anggotamu tetap Bahasa Indonesia. Nama dan catatan yang kamu tulis sendiri tidak diubah, dan semua hitungan tetap sama.
- Halaman khusus akun tim dan beberapa pesan kesalahan masih Bahasa Indonesia.

## 4.48.0 — 2026-12-23 — Usahaku: Stok, Laporan, dan Tim dalam 3 bahasa

- **Stok, Laporan, dan Tim** di Usahaku sekarang bisa dibaca dalam Bahasa Indonesia, English, dan 中文, di web maupun di aplikasi HP: daftar dan riwayat stok, bahan per produk, laporan usaha beserta PDF-nya, serta akun dan kartu staf.
- File Excel laporan, isi kartu staf, dan info login yang kamu salin untuk timmu tetap Bahasa Indonesia. Nama bahan, satuan, produk, dan catatan yang kamu tulis sendiri tidak diubah.

## 4.47.0 — 2026-12-23 — Kasir, Pelanggan, dan Invoice dalam 3 bahasa

- **Kasir, Pelanggan, dan Invoice** di Usahaku sekarang bisa dibaca dalam Bahasa Indonesia, English, dan 中文, di web maupun di aplikasi HP: katalog dan keranjang, pembayaran, bon, pesanan, jualan lewat marketplace, perbarui harga, tampilan kasir, dan kontak pelanggan.
- Struk, kertas invoice, dan pesan WhatsApp yang diterima pelangganmu tetap Bahasa Indonesia. Nama produk, pelanggan, dan catatan yang kamu tulis sendiri tidak diubah.
- Stok, Laporan, dan Tim masih Bahasa Indonesia, menyusul di rilis berikutnya.

## 4.46.0 — 2026-12-23 — Isi Usahaku dalam 3 bahasa

- **Isi Usahaku** sekarang bisa dibaca dalam Bahasa Indonesia, English, dan 中文, di web maupun di aplikasi HP: Ringkasan, Pesanan & Bon, Biaya (termasuk biaya rutin dan foto nota), Kas, Arus kas, Tutup kasir, dan retur barang.
- Nama kas, pelanggan, produk, dan catatan yang kamu tulis sendiri tidak diubah. Pesan pengingat bon untuk pelanggan juga tetap Bahasa Indonesia.
- Kasir, Pelanggan, Invoice, Stok, Laporan, dan Tim masih Bahasa Indonesia, menyusul di rilis berikutnya.

## 4.45.0 — 2026-12-23 — Usahaku dalam 3 bahasa, bagian pertama

- **Usahaku**, bagian pertama, sekarang bisa dibaca dalam Bahasa Indonesia, English, dan 中文, di web maupun di aplikasi HP: daftar toko, buat toko dan cari ide usaha, menu samping dan menu bawah, serta semua Pengaturan toko (logo, jenis usaha, jalur jualan, produk, varian, kas, dan sambungan website).
- Nama toko, produk, dan kas yang kamu tulis sendiri tidak diubah. Katalog yang disebar ke pembeli juga tetap Bahasa Indonesia.
- Isi Kasir, Ringkasan, Biaya, Stok, Laporan, dan Tim di Usahaku masih Bahasa Indonesia, menyusul di rilis berikutnya.

## 4.44.0 — 2026-12-23 — Barangku dan Koleksiku dalam 3 bahasa

- **Barangku dan Koleksiku** sekarang bisa dibaca dalam Bahasa Indonesia, English, dan 中文, di web maupun di aplikasi HP: daftar, form tambah dan ubah, garansi, kartu Pokémon, sampai impor dari Steam. Nama barang, merek, dan catatan yang kamu tulis sendiri tidak diubah.
- **Diperbaiki:** di mode gelap, tombol Tambah, lencana garansi, dan peringatan garansi hampir habis di dua halaman itu tidak terbaca.
- Usahaku, Olahragaku, Ladangku, dan beberapa fitur lain masih Bahasa Indonesia, menyusul di tahap berikutnya. Pesan error dari server juga belum.

## 4.43.0 — 2026-12-23 — Website lebih cepat dan lebih mudah ditemukan

- Halaman depan terbuka lebih cepat, terutama di HP: ukuran unduhannya berkurang sekitar sepertiga.
- Tautan Leosiqra yang dibagikan di WhatsApp atau media sosial sekarang tampil dengan gambar pratinjau yang besar.
- Tulisan abu-abu dan hijau di website lebih jelas terbaca, dan tabel panduan bisa digeser dengan papan ketik.
- Judul dan tautan di halaman panduan sekarang memakai huruf dan warna biru yang sama dengan halaman lain.
- Aplikasi berbahasa Indonesia mengunduh lebih sedikit data, karena kamus Inggris dan Mandarin hanya diambil saat dipakai.

## 4.40.0 — 2026-12-23 — Website, halaman masuk, dan halaman daftar tampil baru

- Halaman depan leosiqra.com didesain ulang: lebih terang, lebih ringkas, dan langsung menunjukkan tampilan aplikasinya.
- Harga paket Basic, PRO, dan MAX sekarang tampil di halaman depan, lengkap dengan batas tiap paket dan pilihan lama langganan.
- Ada bagian tanya jawab untuk pertanyaan yang paling sering muncul sebelum mendaftar.
- Halaman masuk dan daftar tampil baru. Saat mendaftar, kata sandi diketik dua kali dan kekuatannya langsung terlihat.
- Halaman lupa kata sandi dan buat kata sandi baru lebih jelas, termasuk saat tautan dari email sudah tidak berlaku.
- Tombol dan tulisan di website lebih besar sehingga lebih nyaman dipakai di HP.

## 4.37.0 — 2026-12-23 — Pajak, Langganan & Dompet Bersama 3 bahasa

- **Pajak Center** bisa dibaca dalam Bahasa Indonesia, English, dan 中文: ringkasan, final UMKM 0,5%, SPT Tahunan, harta & utang, sampai jadwal tenggat. Teks yang disalin ke Coretax dan file Excel tetap Bahasa Indonesia, karena formulir pajaknya memang begitu.
- **Langgananku dan Dompet Bersama** ikut 3 bahasa, di web maupun di aplikasi HP. Nama langganan, dompet, dan catatan yang kamu tulis sendiri tidak diubah.
- **Diperbaiki:** di mode gelap, tombol Tambah di Langgananku tidak kelihatan dan beberapa tulisan di kartu ungu Dompet Bersama susah dibaca.
- Barangku, Koleksiku, Usahaku, dan beberapa fitur lain masih Bahasa Indonesia, menyusul di tahap berikutnya. Pesan error dari server juga belum.

## 4.36.2 — 2026-12-23 — Aplikasi tidak lagi terkunci saat pindah halaman

- **Diperbaiki:** aplikasi Android bisa tiba-tiba meminta kata sandi atau sidik jari lagi padahal baru dibuka, misalnya saat melihat Riwayat versi sesudah ada pembaruan. Sekarang kunci yang sudah dibuka tetap terbuka selama aplikasi dipakai.
- Leosiqra tetap terkunci saat aplikasi ditutup, ditinggal lebih dari 1 menit, atau lama tidak disentuh.

## 4.36.1 — 2026-12-23 — Akun lebih aman: verifikasi 2 langkah, status akun, dan pembayaran

- **Verifikasi 2 langkah lebih aman.** Baru aktif setelah kode dari aplikasi authenticator benar, dan kamu mendapat 8 kode pemulihan untuk jaga-jaga kalau HP hilang. Yang sudah memakainya tidak perlu memasang ulang.
- **Akun yang masuk dengan Google** sekarang bisa mematikan verifikasi 2 langkah sendiri, setelah konfirmasi lewat Google dan kode.
- **Akun yang dinonaktifkan** langsung keluar dari semua perangkat. Tautan Google Sheets dan Kalender, akses AI, serta sinkron otomatisnya ikut berhenti.
- **Pembayaran paket** yang sudah disetujui tidak bisa terhitung dua kali.

## 4.36.0 — 2026-12-23 — AI Leo, Kotak Masuk, dan setup awal dalam 3 bahasa

- **AI Leo, Kotak Masuk, dan Fitur lainnya** di web sekarang tersedia dalam Bahasa Indonesia, English, dan 中文. Begitu juga halaman Saran & Kritik dan tombol Leo di Investasiku.
- **Setup awal akun baru** bisa dipilih bahasanya sejak layar pertama. Tur perkenalan dan langkah pasang aplikasi di akhir setup ikut bahasa itu.
- **Diperbaiki:** tur perkenalan hilang begitu sampai di halaman Investasi. Sekarang turnya lanjut sampai selesai.
- Pajak Center, Panduan, Usahaku, Dompet Bersama, dan beberapa fitur lain masih Bahasa Indonesia, menyusul di tahap berikutnya. Isi insight dan pesan error dari server juga belum.

## 4.35.0 — 2026-12-23 — Pengaturan dan Impor dalam 3 bahasa

- **Isi Pengaturan di web sekarang bisa English dan 中文:** Profil, Paket, Preferensi, Notifikasi, Privasi, Target, Tag,
  Cara mencatat, sampai nama dan keterangan tema warna.
- **Impor mutasi dan Aplikasi terhubung ikut:** Gmail, Google Calendar, Google Sheets, Notion, Slack, serta Claude & ChatGPT.
- **Pencarian di Pengaturan** bisa pakai kata Indonesia maupun bahasa yang kamu pilih.
- Tombol keluar di Pengaturan sekarang tertulis "Keluar akun".
- Yang masih bahasa Indonesia di web: Cek saldo e-money, AI Leo, Kotak Masuk, dan fitur tambahan seperti Langgananku dan Koleksiku.

## 4.34.0 — 2026-12-23 — Investasi, Kekayaan, Tabungan, dan Hutang & Piutang dalam 3 bahasa

- **Bagian harta di web sekarang bisa English dan 中文:** Kekayaan, Tabungan, Hutang & Piutang, dan Investasiku
  (termasuk Kabar, SBN, Belajar, Saham, Deposito, dan Investasi Lainnya).
- **Form-formnya ikut:** tambah saham, kripto, emas, deposito, target tabungan, cicilan, dan jatuh tempo.
- **Kartu hitam di form Tambah Rekening** sekarang terbaca jelas di mode gelap.
- Yang masih bahasa Indonesia di web: Barangku, Koleksiku, dan isi Pengaturan. Berita di tab Kabar tetap memakai bahasa aslinya.

## 4.33.0 — 2026-12-22 — Bahasa Inggris dan Mandarin di web: Transaksi, Rekening, Kartu Kredit, Anggaran, Transaksi Rutin

- **Lima bagian web lagi sudah bisa English dan 中文:** Transaksi, Rekening, Kartu Kredit, Anggaran, dan Transaksi berulang,
  termasuk form tambah rekening, transfer, tabungan, hutang/piutang, bayar tagihan kartu, dan sesuaikan saldo.
- **Level & Challenge** di aplikasi HP dan Ringkasan web ikut bahasa pilihanmu.
- Ganti bahasa tetap dari Pengaturan → Tema & tampilan. Bahasa Indonesia tetap bawaannya.
- Yang masih bahasa Indonesia di web: Investasi (termasuk form saham, deposito, dan emas), Kekayaan, dan isi Pengaturan.
  Catatan, nama rekening, dan kategori buatanmu tidak pernah diterjemahkan.

## 4.32.0 — 2026-12-22 — Bahasa Inggris dan Mandarin di web, bagian pertama

- **Versi web sekarang mulai bisa English dan 中文.** Yang sudah: Ringkasan, Jejak Uang, Laporan, menu samping,
  menu bawah di HP, pencarian fitur, form catat transaksi, dan Cek hari. Bahasa Indonesia tetap bawaannya.
- **Ganti bahasa dari Pengaturan → Tema & tampilan.** Pilihannya ikut dengan yang kamu pakai di aplikasi HP pada perangkat yang sama.
- **Pengaturan Kunci aplikasi** ikut bahasa pilihanmu.
- Halaman web lain (Transaksi, Rekening, Investasi, Kekayaan, isi Pengaturan) masih bahasa Indonesia dan menyusul.
  Catatan, nama rekening, dan kategori buatanmu tidak pernah diterjemahkan.

## 4.31.0 — 2026-12-22 — Isi aplikasi HP dalam 3 bahasa

- **Hampir semua halaman uang di aplikasi HP sekarang ada dalam English dan 中文.** Tambahannya: Rekening, Lainnya,
  Profil, Kategori, Notifikasi dan Pengingat, Budget, Tabungan, Hutang & Piutang, Investasi, Transaksi Rutin,
  Kartu Kredit, Kotak Masuk, Keamanan akun, Chat Leo, Scan Struk, Catat Suara, Paket & Top up, Leosiqra Coin, dan Saran.
- **Masih bahasa Indonesia untuk sementara:** Dompet Bersama, Langgananku, Koleksiku, Barangku, Ladangku,
  kartu e-money, Usahaku, Olahragaku, dan fitur tambahan lain. Pengaturan Kunci aplikasi, isi
  notifikasi, dan jawaban Leo juga menyusul.
- Nama kategori bawaan ikut bahasa yang kamu pilih. Kategori, rekening, dan catatan buatanmu sendiri tetap apa adanya.
- Tombol keluar di Profil sekarang bertuliskan **Keluar akun** supaya tidak tertukar dengan uang keluar.

## 4.30.0 — 2026-12-22 — Kunci otomatis di aplikasi Android & banner baru

- **Aplikasi Android sekarang terkunci otomatis, seperti aplikasi bank.** Akunmu tetap tersimpan di HP. Leosiqra
  terkunci lagi kalau ditutup, kalau ditinggal di latar lebih dari 1 menit, atau kalau tidak disentuh selama
  beberapa menit. Waktunya bisa kamu pilih di Profil › Keamanan: 1, 2, 5 (bawaan), atau 10 menit. Buka lagi pakai
  biometrik atau kata sandi akun. Di website dan PWA, kunci tetap pilihan.
- **Biometrik gagal beberapa kali → wajib kata sandi.** Setelah itu tombol biometrik disembunyikan sampai kamu
  masuk dengan kata sandi.
- **Pesan kata sandi salah tidak lagi menyebut sisa percobaan.**
- **Banner di layar depan lebih besar**, satu banner selebar layar, dengan gambar baru. Ketuk untuk membaca info
  fiturnya di dalam aplikasi.
- **Logo pembuka tampil sekitar 2,5 detik**, tidak lagi sekelebat.
- Akun Google yang belum punya kata sandi belum ikut terkunci otomatis sampai membuat kata sandi.

## 4.29.1 — 2026-12-22 — Kunci aplikasi tidak bisa dilewati lewat iklan

- **Perbaikan keamanan.** Di Android, mengetuk banner di layar depan bisa membuka Leosiqra lain di HP
  (versi yang dipasang dari Chrome) yang sudah masuk dan tidak terkunci. Sekarang banner dan **Pusat Bantuan**
  membuka halaman info **di dalam aplikasi**, tanpa keluar ke website dan tanpa menampilkan data akunmu.
  Tombol kembali membawamu ke layar depan.
- **Kunci aplikasi juga bisa dipakai di Leosiqra yang dipasang dari Chrome (Android)**, bukan cuma iPhone.
  Nyalakan lewat Profil › Keamanan. Sifatnya tetap pilihan.

## 4.29.0 — 2026-12-22 — Leosiqra dalam 3 bahasa (tahap 1)

- **Aplikasi HP bisa dipakai dalam English atau 中文.** Yang sudah diterjemahkan: Beranda, menu bawah, Catat,
  Transaksi, Statistik, dan **Input Cepat**. Halaman lainnya menyusul bertahap dan sementara masih bahasa Indonesia.
- **Ganti bahasa** lewat Profil › **Bahasa**, atau ikon bola dunia di Input Cepat. Kalau kamu sudah memilih
  bahasa di layar depan, pilihan itu langsung dipakai. Tanpa memilih apa pun, semuanya tetap bahasa Indonesia.
- **Input Cepat paham kalimat Inggris dan Mandarin**, misalnya `25k coffee bca yesterday` atau `昨天 bca 咖啡 2.5万`.
- Catatan, nama rekening, dan kategori buatanmu sendiri tidak diterjemahkan. Angka rupiah lengkap juga tetap sama.

## 4.28.0 — 2026-12-22 — Layar depan baru & kunci aplikasi tanpa PIN

- **Layar depan aplikasi baru.** Ada banner yang bisa digeser (ketuk untuk membuka website Leosiqra),
  tombol **Pusat Bantuan**, daftar **Layanan Lainnya** (Olahragaku, Usahaku, Input Cepat), dan **Tentang
  Leosiqra** berisi versi aplikasi. Tampil di layar kunci dan saat belum masuk (pilih Masuk atau Buat Akun).
- **Latar baru khas Leosiqra.** Layar pembuka, layar depan, masuk, daftar, dan kata sandi sekarang memakai
  motif daun dari logo Leosiqra. Warnanya ikut tema warna pilihanmu, dan ikut gelap kalau mode gelap dinyalakan.
- **Pilih bahasa: Indonesia, English, atau 中文.** Untuk sekarang berlaku di layar depan, layar masuk, dan
  halaman kata sandi. Isi aplikasi lainnya masih bahasa Indonesia.

- **Layar kunci baru, tanpa PIN.** Tiap Leosiqra dibuka kamu disapa "Halo, NAMAMU" dengan username yang
  disensor (contoh LE*********1). Ketuk **Masuk**, lalu pakai biometrik. Kalau biometrik gagal atau belum
  dinyalakan, masuk pakai kata sandi akun. Ada tombol lihat sandi dan **Reset Password** juga.
- **"Sidik jari" sekarang jadi "Biometrik".** Ikon dan tulisannya ikut HP-mu: Face ID, Touch ID, wajah,
  sidik jari, atau keduanya kalau HP-mu punya dua-duanya. APK Android sekarang juga bisa dibuka pakai wajah.
- **Leosiqra di layar utama iPhone (PWA) sekarang bisa dikunci** pakai Face ID dan kata sandi. Opsional,
  atur di Keamanan akun.
- Sudah sempat pasang PIN? Kuncinya tetap aktif, sekarang dibuka pakai biometrik atau kata sandi akun.
- Biometrik tetap jalan tanpa internet. Kata sandi dicek ke server, jadi butuh internet. Salah kata sandi
  5 kali = keluar dan harus masuk lagi dari awal.
- Akun yang masuk pakai Google perlu membuat kata sandi dulu sebelum menyalakan kunci aplikasi.

## 4.27.0 — 2026-12-22 — Keamanan ala bank: kunci PIN & sidik jari, persetujuan masuk dari HP

- **Satu akun, satu HP aplikasi.** Akun Leosiqra sekarang aktif di satu HP aplikasi (Android/iPhone) saja.
  Pindah ke HP baru? HP lama otomatis keluar, dan PIN serta sidik jari di HP lama ikut terhapus.
  Website, PWA, dan Input Cepat tetap boleh dipakai di banyak perangkat.
- **Masuk dari perangkat baru perlu persetujuan dari HP-mu.** Waktu kamu masuk di website atau HP lain, layar
  menampilkan satu angka. Buka aplikasi Leosiqra di HP, pilih angka yang sama, lalu izinkan. Angka yang salah
  otomatis menolak, jadi tidak bisa asal pencet. Perangkat yang sudah pernah dipakai tidak ditanya lagi.
- **Belum pakai aplikasi, atau HP-nya tidak ada?** Pakai kode 6 angka yang dikirim ke email terdaftar. Daftar
  akun baru tetap langsung jalan tanpa langkah tambahan. Masuk lewat Google juga tidak perlu kode email.
- **Kunci aplikasi pakai PIN, sidik jari, atau Face ID.** Opsional, nyalakan di Keamanan akun. Leosiqra
  terkunci tiap dibuka atau sesudah ditinggal 1 menit, dan tetap terkunci walau tanpa internet. Salah PIN
  5 kali = keluar dan harus masuk lagi pakai sandi. Lupa PIN? Buka dengan kata sandi akun.
- Tidak bisa menyetujui dari HP dan tidak bisa buka email? Hubungi admin. Admin membantu setelah mencocokkan
  identitasmu, dan setiap bantuan tercatat. Admin tidak pernah melihat sandi, PIN, atau kode.

## 4.26.0 — 2026-12-22 — Unduh aplikasi dari website

- **Halaman depan punya bagian unduh aplikasi.** Di Android tombolnya langsung mengunduh APK. Di iPhone kamu diantar ke cara pasang lewat Safari. Dari komputer, tinggal arahkan kamera HP ke QR.
- **Selesai daftar di website, kamu diarahkan memasang aplikasinya.** Data yang baru diisi ikut terbawa karena akunnya sama. Boleh dilewati, website tetap bisa dipakai penuh.
- Daftar pakai Google? Di layar itu kamu bisa sekalian membuat password, karena masuk di APK pakai email dan password.
- Halaman Pasang Aplikasi sekarang mendahulukan APK untuk Android, lengkap dengan langkah pasang dan solusi kalau HP Samsung menolak.

## 4.25.1 — 2026-12-22 — Keamanan: ganti sandi & Input Cepat khusus input

- **Ganti kata sandi sekarang mengeluarkan semua perangkat lain.** Kalau ada yang sempat masuk ke akunmu di
  HP atau komputer lain, begitu kamu ganti sandi dia langsung keluar. Perangkat yang kamu pakai untuk
  mengganti tetap masuk.
- **Input Cepat jadi khusus input.** Masuk lewat Input Cepat sekarang cuma bisa mencatat: lihat rekening dan
  saldonya, pilih kategori, simpan transaksi (termasuk yang tersimpan saat offline), dan membatalkan catatan
  yang baru dibuat. Beranda, laporan, pengaturan, dan data lain tidak bisa dibuka dari situ. Cocok untuk HP
  kasir atau HP keluarga yang ikut mencatat.
- Yang sudah masuk di Input Cepat sebelum versi ini tetap seperti biasa sampai keluar lalu masuk lagi.

## 4.25.0 — 2026-12-22 — Tetap bisa mencatat tanpa internet

- Aplikasi di HP dan tablet (PWA dan APK) tetap bisa dibuka tanpa internet, lengkap dengan saldo dan transaksi terakhirmu.
- Lagi tanpa sinyal? Tetap catat pengeluaran, pemasukan, transfer, dan hutang atau piutang seperti biasa, termasuk lewat Input Cepat. Catatannya tersimpan di HP dan terkirim sendiri begitu aplikasi tersambung lagi.
- Sinyal putus di tengah menyimpan tidak lagi membuat catatan dobel.
- Kalau ada catatan yang ditolak, misalnya karena rekeningnya sudah dihapus, kamu dikabari dan bisa memilih coba lagi atau hapus.
- Yang masih butuh internet: AI (chat, suara, scan struk), tabungan, investasi, dan Usahaku. Buka aplikasinya sekali saat online supaya mode ini siap.

## 4.24.1 — 2026-12-22 — Logo pembuka tampil sebentar dulu

- **Logo Leosiqra kelihatan dulu pas aplikasi dibuka.** Di PWA, APK, dan Input Cepat, layar pembuka sekarang
  tampil sekitar 1,5 detik, kayak aplikasi lain. Dulu kalau belum masuk, layarnya langsung lompat ke halaman
  masuk tanpa sempat kelihatan logonya.
- Kalau HP-nya lambat, logonya gak ditahan lebih lama lagi. Hitungannya mulai dari aplikasi dibuka.

## 4.24.0 — 2026-12-22 — Perapian Usahaku dan aplikasi Tim

- Beberapa perapian di Usahaku dan aplikasi Tim, supaya kerja harian pemilik dan tim lebih cepat.

## 4.23.0 — 2026-12-22 — Tampilan baru Tim Usahaku

- **Tim Usahaku sekarang satu halaman sendiri**, bukan jendela kecil lagi. Kelihatan siapa saja yang aktif, jabatannya, usaha tempat ia bekerja, uangnya masuk ke kas mana, dan kapan terakhir masuk.
- **Tim juga ada di menu tiap usaha.** Anggota yang ditambahkan dari sana langsung terpasang di usaha itu.
- Waktu menambah anggota, tiap jabatan dijelaskan apa yang boleh dan tidak boleh ia lakukan.
- **Aplikasi Tim lebih rapi:** halaman masuk baru, menu bawah bertulisan, dan jabatan terlihat di atas.
- Di komputer, tawaran pasang aplikasi Tim pindah ke pojok supaya tidak menutupi menu.
- Tampilan Usahaku dirapikan. Data, saldo, dan hitungannya tidak berubah.

## 4.22.0 — 2026-12-22 — Usahaku: invoice, pelanggan, foto nota, varian & barcode

- **Invoice bernomor.** Buat dari struk, Riwayat, pesanan, atau bon. Nomornya urut sendiri, sudah menghitung DP, cicilan, dan retur. Bisa dikirim lewat WhatsApp, disimpan sebagai gambar, atau dicetak.
- **Pelanggan.** Nama pembeli terkumpul jadi daftar, lengkap dengan total belanja, riwayat, dan sisa bon. Kontak dan alamatnya bisa kamu lengkapi, dan nama yang dobel bisa digabung.
- **Foto nota.** Waktu mencatat biaya, notanya bisa sekalian difoto. Akun tim juga bisa.
- **Varian produk.** Ukuran, warna, atau rasa tampil sebagai satu kartu di kasir. Harga, stok, dan modalnya tetap terpisah.
- **Barcode dan SKU.** Pindai lewat kamera atau alat scan, barangnya langsung masuk struk.
- Katalog dan stok sekarang muat 500 barang, dan satu struk muat 60 barang.

## 4.21.0 — 2026-12-22 — Paket Basic, PRO, dan MAX dengan bonus LSQ

- **Tiga paket langganan: Basic, PRO, dan MAX.** Bedanya ada di jatah AI per hari, jumlah dompet bersama, dan akun tim Usahaku. Semua paket tetap bisa mencatat, bikin budget, dan lihat laporan.
- **Bonus Leosiqra Coin tiap langganan.** Setiap pembayaran paket yang disetujui dapat LSQ sebesar 10% dari harganya.
- **Pilihan 3 bulan, 6 bulan, dan 1 tahun** dengan potongan harga.
- **Pindah paket tidak menghanguskan sisa masa aktif.** Nilainya dihitung ke paket yang baru, dan perkiraannya tampil sebelum kamu bayar.
- **Tukar LSQ jadi paket mana saja**, dengan harga yang sama seperti bayar 1 bulan. Penukaran tidak dapat bonus.
- Halaman paket sekarang ada di aplikasi HP, jadi tidak lagi pindah ke tampilan web.
- Pelanggan PRO yang masih aktif tetap PRO sampai masa aktifnya habis.

## 4.20.0 — 2026-12-22 — Tutup kasir, retur, arus kas, dan biaya rutin

- **Tutup kasir.** Hitung uang di laci, lalu langsung kelihatan pas, kurang, atau lebih berapa. Nama yang jaga ikut tercatat. Penjualan QRIS dan transfer dipisahkan, jadi tidak dikira uang hilang.
- **Akun tim juga bisa tutup kasir** dari HP masing-masing. Angka yang seharusnya ada tidak ditampilkan sebelum mereka menghitung.
- **Retur.** Ketuk tombol panah di penjualan pada Riwayat, pilih barang yang kembali, lalu tentukan masuk stok lagi atau tidak. Omzet, laba, dan kas ikut menyesuaikan. Kalau penjualannya masih bon, sisa bonnya yang dipotong.
- **Arus kas.** Uang masuk dan keluar usaha per bulan, dirinci dari mana dan untuk apa.
- **Biaya rutin.** Sewa, gaji, listrik, dan internet bisa diingatkan atau dicatat otomatis tiap jatuh tempo.
- Laporan dan file Excel ikut menghitung retur dan selisih kasir.
- Semua ini tersedia juga di paket gratis.

## 4.19.0 — 2026-12-22 — Usahaku lebih enak dipakai

- **Ringkasan toko punya grafik omzet dan produk terlaris.** Sentuh batangnya untuk melihat omzet hari itu.
- **Angka laba sekarang sama dengan Laporan.** Kalau modal barangmu sudah tercatat (PRO), yang tampil laba bersih. Kalau belum, tertulis jelas bahwa modal barang belum dipotong.
- **Kasir langsung menampilkan semua produk**, tidak perlu memilih kategori dulu. Toko dengan lebih dari 40 produk tetap bisa memakai kotak kategori.
- **Menu bawah di HP dan tablet:** Ringkasan, Pesanan, Kasir, Biaya, dan Menu.
- Riwayat dikelompokkan per tanggal, dan tanggalnya ditulis "22 Des".
- Pengaturan toko dibagi jadi Toko, Produk, Kas, dan Website.
- **Mode gelap diperbaiki:** judul halaman terbaca di web, dan latar di HP ikut gelap.
- Usaha simpan pinjam tidak berubah.

## 4.18.2 — 2026-12-22 — Link unduh APK di Pengaturan, termasuk di tablet

- **Link unduh update di Pengaturan** (APK Android) sekarang juga muncul di tablet posisi lebar. Sebelumnya cuma ada di tampilan sempit. Letaknya juga dipindah ke atas, dekat profil.
- Kalau versi terbaru sudah terpasang, link itu **hilang sendiri** dari Pengaturan.
- **APK baru lebih cepat ketahuan**, tidak perlu menunggu sampai 6 jam.
- Kalau pengecekan ke GitHub gagal, aplikasi tidak lagi salah bilang "sudah terbaru".

## 4.18.1 — 2026-12-22 — Layar pembuka lebih bersih

- **Kotak pucat di belakang logo** pada layar pembuka iPhone dihilangkan.
- **Tablet tidak lagi menampilkan layar kosong** setelah layar pembuka. Logonya bertahan sampai Ringkasan siap.
- Logo tidak bergeser lagi saat sapaan nama muncul, dan bilah jam di Android menyatu dengan layar pembuka.

## 4.18.0 — 2026-12-22 — Logo baru Leosiqra

Leosiqra punya wajah baru: huruf L dari dua helai daun, biru tua dengan gelombang biru.

- **Logo baru di semua tempat**: situs, menu samping, halaman masuk, layar pembuka, dan tab browser.
- **Nama Leosiqra sekarang pakai logo tulisannya**, bukan huruf biasa: di menu samping, bagian atas situs,
  halaman masuk, dan Beranda aplikasi HP. Di mode gelap warnanya jadi putih.
- **Input Cepat, Olahragaku, dan Tim ikut serasi.** Latarnya sama-sama biru tua bergelombang, warna
  gelombangnya beda (ungu, hijau, biru muda) supaya gampang dibedakan di layar utama.
- **Ikon di layar utama:** di iPhone, hapus lalu tambahkan lagi ke Layar Utama supaya ikonnya berganti.
  Di Android, ikon PWA berganti sendiri setelah beberapa waktu.

## 4.17.0 — 2026-12-22 — Aplikasi HP lebih halus, tanpa glitch

Aplikasi di HP (PWA dan APK) sekarang terasa lebih seperti aplikasi beneran: gak ada lagi kedipan
dan angka yang loncat-loncat.

- **Pindah tab langsung jadi.** Beranda, Transaksi, Rekening, dan Lainnya tampil seketika, gak
  berkedip pucat dulu. Data yang sudah pernah dimuat langsung muncul, yang terbaru menyusul diam-diam.
- **Saldo gak lagi menghitung dari nol** tiap kali Beranda dibuka. Angka cuma bergerak singkat kalau
  nominalnya memang berubah, misalnya habis catat transaksi.
- **Kartu gak muncul ulang bergeser** setiap balik ke halaman yang sama.
- **Saat catat transaksi, latar ikut buram sampai area jam** di atas layar iPhone, gak ada lagi strip
  biru yang tertinggal.
- **Kategori masuk Menu utama Beranda**, menggantikan Hutang & Piutang. Hutang & Piutang tetap ada di
  Lainnya.
- **Gak ada lagi layar putih saat aplikasi dibuka di iPhone.** Begitu ikon diketuk, langsung tampil
  layar pembuka Leosiqra. Supaya ini aktif, hapus ikon Leosiqra di layar utama lalu tambahkan lagi
  dari Safari (sekali saja).

## 4.16.0 — 2026-12-22 — Layar pembuka & masuk khusus aplikasi

Aplikasi di HP (PWA yang dipasang di layar utama dan APK Android) sekarang punya pintu masuk sendiri,
terpisah dari website.

- **Layar pembuka baru.** Begitu aplikasi dibuka: latar biru muda yang tenang, logo Leosiqra di tengah,
  dan keterangan kecil di bawah. Gak ada lagi animasi titik-titik.
- **Masuk, daftar, dan lupa sandi versi aplikasi.** Logo di atas, form di lembar putih di bawahnya,
  langsung lanjut dari layar pembuka. Halaman perkenalan dan halaman login website gak muncul lagi
  di aplikasi. Kalau ada tautan lama yang masih mengarah ke sana, aplikasi otomatis membuka versinya sendiri.
- **Masuk dengan Google tetap ada di PWA.** Di APK tetap pakai email dan sandi seperti sebelumnya.
- Keluar dari Profil sekarang balik ke layar masuk aplikasi, bukan halaman login website.
- Website di browser gak berubah.

## 4.15.0 — 2026-12-21 — Tambah kategori langsung dari HP, dan lebih cepat

Dulu kategori cuma bisa ditambah dari Pengaturan versi web. Sekarang bisa dari HP, dan nunggunya jauh lebih sebentar.

- **Tombol "+ Baru" di sheet Catat.** Lagi mencatat dan kategorinya belum ada? Geser baris kategori sampai ujung
  (atau buka "Lainnya"), ketuk **+ Baru**, isi nama, selesai. Catatanmu gak hilang, dan kategori barunya langsung
  terpilih.
- **Halaman Kategori di HP.** Ada di **Lainnya › Catat & pantau › Kategori**: tambah, ganti nama, ubah ikon,
  atur subkategori dan anggaran, sama persis dengan Pengaturan di web.
- **Simpan kategori lebih cepat.** Kategori dengan beberapa subkategori sekarang tersimpan dalam sekali kirim,
  bukan satu per satu. Tombolnya juga kasih tanda "Menyimpan…" supaya kelihatan lagi jalan.
- **HP gak lempar ke versi web lagi.** Tautan di aplikasi HP yang dulu membuka versi web (mis. "Kelola kategori" di
  Input Cepat, "Lihat halaman Anggaran", "Aktifkan" verifikasi 2 langkah, foto profil di Input Cepat) sekarang
  membuka halaman versi HP. "Kelola kategori" di Input Cepat terbuka langsung di Input Cepat.
- **Keamanan akun di Profil HP.** Ganti kata sandi, verifikasi 2 langkah, dan perangkat yang masuk ada di
  **Profil › Akun & data**, bareng pintasan ke Kategori.
- **Tanggal cetak kartu kredit diatur dari HP.** Di halaman Kartu Kredit, "Atur tanggal cetak & jatuh tempo"
  membuka formnya di situ, gak pindah ke web.
- **Daftar kategori muncul lebih cepat.** Daftar gak lagi nunggu semua transaksi termuat; angka pemakaiannya
  menyusul. Di sheet Catat, kategori terakhir disimpan di HP jadi langsung tampil tanpa "Memuat kategori…".

## 4.14.0 — 2026-12-21 — Input Cepat ikut tema Leosiqra & tema nyambung di semua aplikasi

Input Cepat sekarang pakai baju yang sama dengan aplikasi utama, dan tema yang kamu pilih ikut ke mana-mana.

- **Input Cepat ikut tema kamu.** Pink Imut, Ninja, Samudra, Singa, Kucing, dan teman-temannya sekarang juga
  tampil di Input Cepat: pita warna di atas, motif di latar, tombol dan pilihan rekening ikut warnanya. Mode gelap
  juga ikut.
- **Pita atas gaya aplikasi HP.** Total keluar dan masuk hari ini pindah ke pita atas, dua-duanya kelihatan
  sekaligus. Ketuk salah satunya untuk lihat rinciannya.
- **Tema tersimpan di akun.** Ganti tema sekali di web, PWA, atau aplikasi Android, nanti tempat lain ikut
  berubah saat dibuka atau saat kamu kembali ke aplikasinya. Tidak perlu pilih ulang di tiap HP.
- Warna hijau untuk pemasukan dan merah untuk pengeluaran tetap sama di semua tema.

## 4.13.1 — 2026-12-21 — Notifikasi push nyala otomatis kalau izin sudah diberi

Banner "Notifikasi push belum aktif" kadang tetap muncul walau notifikasi sudah kamu izinkan. Sekarang beres.

- Kalau izin notifikasi sudah diberi, push langsung nyala sendiri tiap kamu buka Leosiqra (web, PWA,
  iPhone dari Home Screen). Gak perlu ketuk banner lagi. Kalau kamu sengaja mematikannya di
  Pengaturan, tetap mati.
- Kalau notifikasi diblokir di browser, banner sekarang menjelaskan cara mengizinkannya, bukan cuma
  "ketuk untuk menyalakan" yang tidak berbuat apa-apa.
- Di aplikasi Android versi tablet, layar Pengingat dan Pengaturan → Notifikasi sekarang membaca izin
  notifikasi aplikasi, bukan notifikasi browser yang memang tidak ada di aplikasi.

## 4.13.0 — 2026-12-21 — Versi web & aplikasi dipisah

Leosiqra sekarang punya dua nomor versi: **versi Web** (situs dan PWA) yang lanjut dari 4.13.0, dan **versi Aplikasi** (Android dan iOS) yang mulai dari 1.0.0. Yang muncul di layarmu sesuai cara kamu membuka Leosiqra.

- Nomor versi di Pengaturan dan Profil sekarang menyebut asalnya: **Web**, **PWA**, **Android**,
  atau **iOS**. Di aplikasi Android/iOS juga tertulis versi isi tampilan yang sedang dimuat.
- Halaman **Riwayat versi** punya dua tab: **Web & PWA** dan **Android & iOS**. Di aplikasi,
  tab Aplikasi langsung terbuka.
- Pengguna APK lama (4.10.0) akan ditawari update ke **Android 1.0.0**. Angkanya memang mulai
  dari awal, tapi isinya lebih baru dan tinggal ditimpa seperti biasa.

## 4.12.1 — 2026-12-21 — Tablet APK gak full layar lagi

- Di aplikasi Android versi tablet, tampilan web gak lagi menimpa jam di atas dan bilah navigasi di bawah. Halaman
  sekarang mulai di bawah bilah status dan berhenti di atas bilah navigasi, jadi gak ada yang ketutup.

## 4.12.0 — 2026-12-21 — Kepala halaman diam saat di-scroll

- Di aplikasi HP, bagian atas halaman sekarang diam waktu kamu scroll, jadi rasanya lebih kayak aplikasi beneran.
- Beranda: baris Leosiqra, level, pesan, dan notifikasi tetap di atas.
- Transaksi: pita atas sampai baris filter (Semua, Masuk, Keluar, Transfer) diam, yang bergulir cuma daftar transaksinya.
- Rekening: kartu Total saldo tetap kelihatan. Lainnya: kolom Cari fitur tetap di atas.
- Statistik: bulan, total, dan pilihan Pengeluaran/Pemasukan tetap di atas, grafiknya yang bergulir.

## 4.11.1 — 2026-12-21 — Area jam iPhone ikut warna pita

- Di iPhone (Leosiqra yang dipasang dari Safari ke layar utama), area jam sekarang ikut warna pita tema, gak lagi
  putih terpisah. Kalau setelah dibuka ulang masih putih, hapus ikon Leosiqra dari layar utama lalu pasang lagi
  lewat Safari → Bagikan → Tambah ke Layar Utama. Data kamu tetap aman karena tersimpan di akun.
- Halaman tanpa pita (Budget, Profil, Chat AI, dan lainnya) otomatis mulai di bawah jam, jadi gak ada yang ketutup.

## 4.11.0 — 2026-12-21 — Tema Singa, Kucing, Anjing, Astronot

- Empat tema baru: Singa, Kucing, Anjing, dan Astronot. Masing-masing punya warna dan motif sendiri, misalnya
  mahkota dan tapak, wajah kucing dan ikan, tulang dan bola, atau roket dan planet. Tema bawaan sekarang bernama
  Default.
- Warna pita atas dan menu bawah di HP dibuat lebih lembut, tidak terlalu pekat.
- Area di dekat jam sekarang selalu berwarna sama dengan pita atas, di PWA maupun APK.
- Motif latar tidak lagi berganti-ganti saat halaman digulir, karena sekarang ikut bergerak bersama isi.
- Pindah tab terasa lebih mulus: animasinya cukup memudar, dan efek blur yang berat di HP dihapus.

## 4.10.0 — 2026-12-21 — Beranda HP makin hidup

- Kartu Total saldo di HP sekarang memakai ilustrasi yang sama dengan web: tema bulan atau hari raya
  (misalnya Natal), langit yang ikut jam, dan matahari atau bulan yang bergerak.
- Banner baru di Beranda yang bisa digeser ke kiri dan ke kanan: info libur terdekat bergambar, lalu promo
  Leosiqra Coin, PRO, dan ajak teman. Banner pindah sendiri tiap 5 detik. Di versi Play Store atau App Store
  hanya banner libur dan ajak teman yang muncul.
- Tab Aset sekarang bernama Rekening. Judul di bagian atas dibuat biasa dan sedikit lebih kecil.
- Garis lengkung tipis di pita atas dan di latar halaman, warnanya ikut tema.
- Saat aplikasi dibuka, kerangka berkilau dengan bentuk yang sama dengan isinya tampil lebih dulu, lalu
  gambar muncul pelan. Tidak ada lagi kotak kosong yang tiba-tiba terisi.
- Aplikasi Android: area di dekat jam sekarang ikut warna pita atas. Perlu update APK ke versi ini.

## 4.9.0 — 2026-12-21 — Tampilan HP gaya aplikasi bank

- Aplikasi HP (PWA dan APK) sekarang bergaya aplikasi bank. Setiap tab punya pita kepala berwarna tema di atas,
  isinya ada di lembar bersudut bulat, dan bilah status HP ikut warna pita.
- Bilah menu bawah sekarang berwarna penuh, dengan tombol Catat berbentuk belah ketupat di tengah.
- Beranda baru: kartu saldo dengan langit yang ikut jam, ringkasan uang masuk dan keluar bulan ini, pintasan ke
  Jejak transaksi dan Semua rekening, Menu utama berisi 8 fitur, cincin Catatan keuangan (pengeluaran per kategori,
  bisa ganti bulan), dan Kurs mata uang ke rupiah. Kursnya kurs tengah, hanya perkiraan.
- Transaksi, Aset, Statistik, dan Lainnya memakai pita yang sama. Ringkasan bulan dan total saldo ada di pita, dan
  pencarian fitur di Lainnya juga pindah ke pita.

## 4.8.0 — 2026-12-21 — Tampilan HP baru

- Aplikasi HP (PWA dan APK) tampil lebih rapi. Menu bawah sekarang melayang dengan sudut membulat, tombol +
  duduk pas di tengahnya, dan setiap kartu punya bayangan halus supaya terangkat dari latar.
- Halaman Lainnya dikelompokkan per tujuan (Leo AI, Catat & pantau, Tumbuhkan harta, Sehat & tenang, Usaha).
  Kotak "Untukmu hari ini" dihapus supaya menu langsung terlihat. Status kecil di bawah ikon hanya muncul kalau
  ada yang perlu kamu perhatikan.
- Setiap ikon fitur sekarang berbingkai, dengan garis tepi dan cahaya lembut sewarna ikonnya. Bingkai yang sama
  dipakai di Beranda, Aset, dan daftar transaksi.
- Beranda menyapa sesuai jam (pagi, siang, sore, malam). Kotak Assistant diganti Akses cepat (Chat AI, Scan Struk,
  Voice, Statistik), dan Transaksi Terbaru jadi satu kartu yang rapi.
- Statistik: pilihan bulan digabung ke kartu total. Aset: daftar rekening jadi satu kartu per jenis.

## 4.7.1 — 2026-12-21 — Keamanan data diperketat

- Data keuanganmu tidak lagi disimpan di cache browser atau aplikasi. Setelah keluar, orang lain yang memakai
  HP atau komputer yang sama tidak bisa melihat sisa datamu dari cache.
- Aplikasi Android tidak lagi ikut menyalin sesi login ke cadangan Google Drive atau ke HP baru. Di HP baru
  cukup masuk lagi, dan datamu tetap aman di server.
- Perlindungan tambahan di semua halaman: Leosiqra tidak bisa ditampilkan di dalam situs lain, alamat halaman
  tidak bocor ke situs luar, dan kamera, mikrofon serta lokasi hanya bisa dipakai oleh Leosiqra sendiri.
- Persiapan App Store: aplikasi iPhone sekarang punya label privasi resmi Apple. Isinya: Leosiqra tidak melacakmu
  dan tidak memasang iklan.

## 4.7.0 — 2026-12-21 — Hapus akun sendiri, persiapan Play Store & App Store

- **Akun sekarang bisa kamu hapus sendiri.** Di web: Pengaturan → Privasi & keamanan → Hapus akun. Di aplikasi HP: tab Profil, paling bawah. Cukup ketik kata sandi dan frasa HAPUS AKUN. Akun dan semua datanya, termasuk saldo LSQ dan masa PRO, hilang permanen, jadi pikirkan dulu sebelum menekan tombolnya.
- Kebijakan Privasi punya bagian baru, *Hapus akun*, yang menjelaskan langkahnya dan apa saja yang ikut terhapus.
- Persiapan aplikasi di Google Play dan App Store. Versi dari toko memperbarui dirinya lewat toko, dan top up LSQ dilakukan di web. Saldo LSQ yang sudah ada tetap bisa dipakai di aplikasi.

## 4.6.3 — 2026-12-21 — APK Android: update tidak gagal terpasang

- Kalau di HP terpasang Leosiqra versi uji coba, info update sekarang bilang terus terang: versi uji coba harus
  dihapus dulu sebelum versi resmi bisa dipasang (data tetap aman di server, tinggal masuk lagi).
- Info update dan menu Update aplikasi punya panduan "Gagal terpasang?", termasuk cara melewati Auto Blocker di HP Samsung.
- APK uji coba berikutnya bernama "Leosiqra Uji" dan memakai kunci yang sama dengan versi resmi, jadi versi resmi
  bisa langsung menimpanya tanpa "Aplikasi tidak terpasang".

## 4.6.2 — 2026-12-21 — Rapikan laporan Google

- **Google tidak lagi diarahkan ke file teknis.** Alamat server untuk asisten AI dan tombol masuk Google sekarang dilewati Google, dan file pendukung aplikasi (manifest, font) ditandai bukan halaman. Laporan pengindeksan di Search Console jadi lebih bersih, dan perhatian Google tertuju ke halaman yang memang penting.

## 4.6.1 — 2026-12-21 — Login muncul di Google

- **Halaman Masuk sekarang dikenali Google.** Dulu judulnya sama persis dengan beranda, jadi Google menganggapnya halaman kembar dan tidak pernah menampilkannya. Sekarang punya judul sendiri, "Masuk (Login)", dan didaftarkan ke peta situs supaya bisa muncul sebagai tautan di bawah hasil pencarian Leosiqra.
- Halaman Daftar juga dapat judul sendiri.

## 4.6.0 — 2026-12-19 — Fitur lainnya tampil baru

- **Halaman Fitur lainnya lebih rapi.** Sekarang mirip menu aplikasi bank: tiap kelompok (Catat & pantau, Rencanakan, Sehat & tenang, dan lainnya) jadi satu kotak berisi ikon dan nama fitur, empat per baris. Tinggal ketuk ikonnya.
- Di layar lebar kotaknya berjajar dua kolom, jadi semua fitur kelihatan tanpa banyak scroll. Di HP tetap grid ikon, bukan daftar panjang.

## 4.5.0 — 2026-12-19 — Fokus tampil baru: ruang kerja menghadap Monas

- **Fokus sekarang di ruang kerja menghadap Monas.** Latar timer diganti ilustrasi meja kerja dengan jendela ke Monas, dan gambarnya ikut jam: subuh, pagi, siang, senja, malam. Lewat jam 6 sore, Monas di jendela ikut menyala.
- **Timer lebih gampang dibaca.** Angka besar di langit, ada garis progres sesi dan titik jumlah sesi. Pojok kiri atas menampilkan suasana dan jam sekarang.
- **Seluruh halaman ikut suasananya.** Latar halaman memakai ilustrasi yang sama versi buram, panel pilihan dan tombol jadi kaca gelap. Leo duduk di kursi gaming di balik meja: pas fokus dia goyang pelan sambil lirik ke sana-sini, pas istirahat dia ngemil atau main bola.
- Timer, musik, napas tenang, dan rekap cara kerjanya tidak berubah. Berlaku di web dan aplikasi HP.

## 4.4.0 — 2026-12-19 — Kekayaan baru

- **Halaman Kekayaan tampil baru.** Kartu atas sekarang menampilkan kekayaan bersih, aset, kewajiban, dan rasio utang dalam satu baris, dengan grafik jejak kekayaan di sebelahnya (di HP bertumpuk).
- **Komposisi kelihatan sekilas.** Satu bar warna menunjukkan porsi kas, tabungan, investasi, piutang, barang, dan koleksi. Kartu tiap kelompok menampilkan nilainya, dan kalau diketuk langsung lompat ke rinciannya.
- **Kesehatan utang pakai meteran.** Hijau kalau utang masih di bawah 30% aset, kuning sampai 50%, merah di atasnya, lengkap dengan saran singkat.
- **Daftar per kelompok dirapikan.** Tiap kelompok punya warna sendiri, porsi dari total aset, dan tombol Kelola di bawahnya. Cara hitung angkanya tidak berubah.

## 4.3.0 — 2026-12-19 — Investasiku baru

- **Halaman Investasiku tampil baru.** Kartu atas sekarang punya donat alokasi, jadi kelihatan sekilas berapa persen uangmu di saham, deposito, dan lainnya. Modal, untung/rugi, dan jumlah aset ada di satu baris, tombol tambah saham/deposito/lainnya langsung di kartu itu.
- **Portofolio lebih gampang dibaca.** Empat kartu kategori (Semua, Saham, Deposito, Lainnya) menampilkan nilai dan untung/ruginya masing-masing, sekaligus jadi penyaring. Tiap aset punya bar kecil yang menunjukkan porsinya di portofolio.
- **Simulasi hasil dirapikan.** Isian di kiri, hasil dan grafiknya di kanan (di HP bertumpuk). Pilihan produk tidak perlu digeser lagi, semuanya kelihatan.

## 4.2.0 — 2026-12-19 — Jejak Uang baru & alamat halaman lebih pendek

- **Jejak Uang tampil baru.** Di atas ada satu kalimat yang langsung bilang berapa uang masuk, berapa yang sudah keluar, dan berapa persen yang masih tersisa, plus bar warna yang menunjukkan ke mana tiap rupiah pergi.
- Di bawah diagram ada daftar **Ke mana perginya**: tiap kategori lengkap dengan persen, jumlah transaksi, dan naik/turunnya dibanding bulan (atau tahun) sebelumnya. Ketuk kategorinya untuk melihat uangnya habis di mana saja.
- Ada juga **Dari mana datangnya** (sumber pemasukan) dan beberapa catatan singkat dari jejakmu, misalnya kategori paling boros atau total keluar yang naik.
- Kolom "Tanpa keterangan" yang dulu berulang di diagram sudah dibuang. Kolom tempat cuma muncul kalau transaksinya memang punya catatan.
- **Alamat halaman lebih pendek.** `leosiqra.com/membership/dashboard` sekarang cukup `leosiqra.com/dashboard`, begitu juga halaman lain (`/jejak-uang`, `/laporan`, `/tabungan`, …). Tautan lama, bookmark, dan notifikasi lama tetap jalan dan otomatis dibawa ke alamat baru. Dua halaman ganti nama: Hubungi Kami di dalam akun jadi `/bantuan`, Panduan fitur jadi `/panduan-fitur`.

## 4.1.0 — 2026-12-19 — Sidebar lebih cantik & diam saat di-scroll

- **Menu samping gak loncat lagi.** Di tablet dan HP, waktu halaman di-scroll dan bilah alamat browser mengecil, tombol Catat transaksi dan kartu profil di bawah menu dulu ikut bergeser. Sekarang isi menu diam di tempatnya.
- Menggeser jari di atas menu samping cuma menggulir menunya, halaman di sebelahnya gak ikut kegulir.
- **Tampilan menu lebih manis.** Menu yang lagi dibuka disorot dengan warna tema, ada cahaya lembut di bagian atas, dan ikon sedikit bergerak waktu disentuh.

## 4.0.0 — 2026-12-19 — Tema & Pengaturan baru

Leosiqra 4 dimulai dari sini: sekarang kamu bisa mengganti tampilan seluruh aplikasi sesuai seleramu.

- **Pasang tema.** Ada 6 tema: Leosiqra, Pink Imut, Ninja, Samudra, Batik Emas, dan Angkasa. Tiap tema mengganti warna dan motif latar di semua halaman, web maupun aplikasi HP, terang maupun gelap. Hijau untuk pemasukan dan merah untuk pengeluaran tetap sama.
- **Pengaturan baru.** Di tablet dan laptop, Pengaturan jadi halaman lebar dua kolom: semua kategori kelihatan di kiri, isinya terbuka di kanan. Di HP, kartu profil ikut warna tema dan tema bisa dipilih langsung dari menu utama.
- **Cari pengaturan.** Ketik "kata sandi", "CSV", atau "tema", langsung ketemu menunya.

## 3.63.0 — 2026-12-19 — Pengaturan dua kolom di tablet & laptop

- **Pengaturan jadi halaman lebar di tablet dan laptop.** Semua kategori kelihatan sekaligus di kolom kiri: Akun, Tampilan & uang, Catat otomatis, dan Lainnya. Isinya langsung terbuka di kolom kanan, gak perlu bolak-balik dan gulir panjang lagi.
- Kategori yang lagi dibuka ditandai jelas, dan kotak cari ada di atas daftar.
- Di HP tampilannya tetap seperti biasa.

## 3.62.0 — 2026-12-19 — Tema warna & Pengaturan baru

- **Pasang tema.** Ada 6 tema: Leosiqra, Pink Imut, Ninja, Samudra, Batik Emas, dan Angkasa. Tiap tema mengganti warna dan motif latar di semua halaman, di web maupun aplikasi HP, termasuk saat mode gelap.
- Warna hijau untuk pemasukan dan merah untuk pengeluaran tetap sama di semua tema, jadi angka uangmu tetap gampang dibaca.
- **Pengaturan tampil baru.** Kartu profil di atas sekarang ikut warna tema, lengkap dengan Paket, Referral, dan saldo LSQ. Tema bisa langsung dipilih dari menu utama Pengaturan.
- **Cari pengaturan.** Ketik "kata sandi", "CSV", atau "tema" di kotak cari, langsung ketemu menunya.
- Di aplikasi HP, pilih tema dari Profil › Tampilan. Tema disimpan per perangkat, sama seperti mode gelap.

## 3.61.0 — 2026-12-19 — Top up LSQ otomatis masuk transaksi

- **Beli Leosiqra Coin langsung tercatat.** Waktu top up LSQ, pilih rekening yang kamu pakai buat bayar. Setelah admin menyetujui, pembeliannya otomatis masuk transaksi harian sebagai pengeluaran (Hiburan › Langganan) di tanggal kamu bayar, dan saldo rekeningnya ikut berkurang.
- Gak mau dicatat? Pilih "Jangan catat ke transaksi" di formulirnya.
- Tercatat sekali per pembelian, walaupun tombol setujunya diklik dua kali.

## 3.60.0 — 2026-12-19 — Koin sekarang bernama Leosiqra Coin (LSQ)

- **Koin Leo sekarang Leosiqra Coin, disingkat LSQ.** Satu mata uang untuk semua yang berbayar di Leosiqra: tukar PRO, ilustrasi AI, analisis makanan, program Olahragaku, sampai aktivasi aplikasi terhubung.
- **Kartu dompet baru.** Saldo tampil di kartu ala dompet koin, lengkap dengan ticker LSQ dan daftar harga tiap fitur di bawahnya.
- **Ada juga di aplikasi HP.** Buka menu Lainnya › Leosiqra Coin untuk lihat saldo, top up, tukar PRO, dan kode referralmu.
- Kursnya tetap: 1 LSQ = Rp1 saat top up lewat transfer bank. Saldo lama tidak berubah sama sekali.
- LSQ hanya berlaku di dalam Leosiqra. Tidak bisa dicairkan jadi uang dan tidak bisa dikirim ke akun lain, dan nilainya tidak naik-turun.
- Pengaman saldo diperketat: top up yang disetujui admin sekarang pasti masuk (tidak bisa "nyangkut" kalau koneksi putus), dan potongan saldo dari semua fitur lewat satu jalur yang sama.

## 3.59.1 — 2026-12-19 — Jadwal jadi menu sendiri, lebih ringkas

- **Jadwal sekarang punya menu sendiri** di bawah (ikon kalender), jadi tab Program kembali pendek.
- **Lebih ringkas di HP.** Satu baris per jadwal; ketuk barisnya untuk lihat menu lengkap, tempat belinya, atau cara olahraganya. Jadwal yang berikutnya ditandai, yang sudah lewat dibuat pudar.
- Jam kerja cukup satu baris ("Kerja sampai 06.00"), pilihan shift tinggal Pagi / Siang / Malam / Libur.

## 3.59.0 — 2026-12-19 — Jadwal olahraga & makan sesuai shift

- **Jadwal harian di Olahragaku.** Di tab Program sekarang ada jadwal hari ini (dan besok): jam bangun, makan, olahraga, sampai tidur, menyesuaikan shift kerjamu. Shift pagi, siang, malam, atau libur tinggal ketuk, jadwalnya langsung ikut berubah.
- **Olahraganya jelas.** Jalan santai, jalan cepat, kekuatan ringan, atau istirahat aktif, lengkap dengan durasi dan caranya. Jamnya dipilih supaya tidak mepet sesudah makan besar.
- **Makan apa, belinya di mana.** Menu mengikuti pola makanmu (dari program aktif, atau pilih sendiri) dan memakai makanan yang gampang dicari: warteg, rumah makan padang, gerobak bubur, minimarket, pasar. Bosan? Ketuk "Ganti menu".

## 3.58.3 — 2026-12-18 — Olahragaku terang sebagai bawaan

- **Aplikasi Olahragaku sekarang terang sebagai bawaan**, walaupun HP atau Leosiqra-mu sedang mode malam. Mau gelap? Ketuk tombol bulan di samping logo; pilihanmu diingat dan tidak mengubah tema Leosiqra.

## 3.58.2 — 2026-12-18 — Olahragaku tampil baru

- **Kartu "Hari ini" di Olahragaku.** Sapaan sesuai jam, tiga cincin progres (kebiasaan hari ini, latihan 7 hari terakhir, hari beruntun 🔥), tombol cepat ke Centang, Latihan, Makan, dan Timbang.
- **Lencana.** Langkah pertama, 3/7/30 hari beruntun, rajin latihan, timbang rutin, dan semua kebiasaan hari ini beres. Terbuka sendiri dari catatanmu.
- Warna Olahragaku sekarang biru-toska, senada dengan logonya.
- Aplikasi Olahragaku yang dipasang di layar utama tidak bisa di-zoom atau tergeser ke kiri-kanan, jadi terasa seperti aplikasi sungguhan.
- **Grafik berat badan di Progres lebih jelas di HP.** Angka berat, tanggal, dan garis target sekarang terbaca, ada skala kg di samping, dan berat terakhir ditandai.
- Daftar timbangan tampil 6 catatan terbaru dulu. Sisanya bisa dibuka lewat **Lihat semua**.
- Mode malam di Olahragaku versi HP tidak lagi menyisakan latar terang di belakang kartu, dan judul halamannya terbaca lagi.

## 3.58.1 — 2026-12-18 — PWA selalu ikut versi terbaru

- **Aplikasi yang terpasang di layar utama sekarang ikut versi terbaru sendiri.** Leosiqra, Input Cepat, Olahragaku, dan aplikasi HP mengecek versi tiap kali dibuka atau kembali dari latar belakang. Kalau ada versi baru, halaman langsung dimuat ulang, jadi kamu tidak lagi melihat desain lama.
- Kalau kamu sedang mengisi sesuatu waktu versi baru keluar, isianmu tidak dibuang: muncul tombol **Muat ulang** di atas, tinggal ketuk kalau sudah selesai.
- **Foto profil di app HP dan Input Cepat sekarang sama dengan di web.** Foto atau avatar Leo yang kamu pilih di Pengaturan langsung tampil di sana, tidak lagi foto lama.
- Sekali ini saja, tutup dulu aplikasinya sampai benar-benar keluar (geser dari daftar aplikasi terbaru), lalu buka lagi. Sesudah itu pembaruan berikutnya masuk sendiri.

## 3.58.0 — 2026-12-18 — Olahragaku jadi aplikasi sendiri

- **Olahragaku bisa dipasang sebagai aplikasi sendiri.** Buka menu Olahragaku, ketuk **Jadikan aplikasi sendiri di layar utama**, lalu pasang. Ikonnya logo Olahragaku sendiri, jadi tidak tertukar dengan Leosiqra. Bisa di Android maupun iPhone.
- **Isinya khusus olahraga.** Program, Makan, Latihan, Metode, dan Progres ada semua, tapi tidak ada jalan ke menu keuangan. Akun dan datanya tetap sama dengan Leosiqra, jadi yang kamu catat di satu tempat langsung muncul di tempat lain.
- Menu Olahragaku di dalam Leosiqra tetap ada seperti biasa.
- **Tab baru: Kebiasaan.** Bikin daftar kebiasaan sehatmu sendiri atau pilih contoh (jalan 3.000 langkah, minum 8 gelas air, tidur 7 jam, gym, bangun pagi, makan sehat, dan lainnya). Tiap kebiasaan punya target harian dan target berapa hari dalam sebulan.
- Centang tiap hari, atau isi angkanya (misal jumlah langkah). Kalau sudah sampai target, otomatis tercentang. Hari yang sudah lewat masih bisa diisi sampai 2 bulan ke belakang.
- **Tabel bulan** kebiasaan × tanggal, dan **Ringkasan**: grafik progres harian, progres per minggu, Top 10 kebiasaan, progres tiap kebiasaan, plus hitungan hari beruntun 🔥.
- Jumlah langkah sementara diisi manual (salin dari Google Fit, Samsung Health, atau jam pintarmu).

## 3.57.1 — 2026-12-18 — Mode malam: lencana Leo, tombol & logo dirapikan

- **Lencana Leo di pojok kanan atas** (Olahragaku, Makan, Sehatku, Teduh, dan lainnya) tidak lagi punya lingkaran ganda yang melenceng, dan surainya tidak keluar dari lingkaran.
- **Tombol yang hilang di mode malam muncul lagi.** Misalnya "Lihat metode diet" di Olahragaku, yang sebelumnya putih di atas putih. Kartu hijau dan oranye sekarang tetap memakai teks gelap supaya mudah dibaca.
- Kartu gelap di Peta Belanja, Fitur lainnya, Kanvas, Usahaku, dan Olahragaku tidak lagi berubah jadi terang dengan teks putih di mode malam.
- Logo asuransi di Sehatku dan logo bank di kartu rekening tetap di atas latar putih saat mode malam, jadi logo yang gelap tetap kelihatan.

## 3.57.0 — 2026-12-18 — Bilah HP ikut tema & mode malam lebih rapi

- **Bilah ungu di bawah layar hilang.** Bilah navigasi dan status bar HP/tablet sekarang menyatu dengan latar Leosiqra: terang saat mode terang, gelap saat mode malam, dan ikut pilihan tema di Pengaturan.
- **Mode malam lebih menyeluruh.** Jejak Uang, Usahaku, Fitur lainnya, Rapor Keuangan, Aplikasi terhubung, Dompet Bersama, Impor, Kanvas, Peta Belanja, Panduan, Saran, Hubungi kami, Riwayat versi, Fokus, Teduh, Makan, Olahraga, dan Sehatku tidak lagi tampil putih terang di samping menu yang sudah gelap.
- **Logo bercahaya di mode malam.** Logo Leosiqra di menu samping sekarang berpendar lembut, jadi tetap kelihatan di latar gelap.
- Kartu ajakan "Pasang Leosiqra di HP" ikut gelap saat mode malam.

## 3.56.0 — 2026-12-18 — Tombol kembali ke menu utama & Input Cepat baru

- **Input Cepat tampil baru.** Nominal sekarang ada di kartu besar berwarna (merah muda untuk pengeluaran, hijau untuk pemasukan), rekening dipilih dari deretan kartu yang tinggal digeser dan diketuk, dan ada tombol kembali ke menu utama di pojok kiri atas.
- Di tablet dan komputer, Input Cepat memakai dua kolom: nominal di kiri, rekening dan kategori di kanan, plus daftar catatan terakhir hari ini. Tidak ada lagi ruang kosong lebar di kiri-kanan.
- **Sudah masuk? Halaman publik tidak lagi menawarkan Masuk/Daftar.** Di halaman depan, Kebijakan Privasi, Pasang Aplikasi, dan halaman publik lainnya, tombolnya berganti jadi "Kembali ke menu utama" yang membawa kamu ke tampilan yang pas untuk perangkatmu.
- Halaman Pasang Aplikasi tidak lagi mengira tablet Android sebagai komputer.

## 3.55.0 — 2026-12-18 — APK ikut GitHub, tablet tampil lebar

- **Di tablet, Leosiqra sekarang tampil seperti versi web**, lengkap dengan menu samping dan Ringkasan lebar. Berlaku di aplikasi Android, aplikasi yang dipasang dari Chrome, maupun browser biasa. Di HP tetap tampilan HP. Mau tetap tampilan HP di tablet? Buka leosiqra.com/app?tampilan=hp sekali, nanti diingat di perangkat itu.
- **Aplikasi Android bisa dicek update-nya sendiri.** Ada menu Update aplikasi di Pengaturan, dengan tanda NEW kalau versi baru sudah keluar. Ketuk, unduh, lalu pilih Update. Datamu tetap aman. Info update di layar muncul paling banyak sekali sehari.
- Isi aplikasi (fitur, tampilan, perbaikan) tetap langsung terbaru tanpa pasang ulang. Update APK cuma perlu kalau bagian aplikasinya sendiri berubah.

## 3.54.0 — 2026-12-18 — Suara Alkitab lebih alami

- **Tombol Dengarkan di Alkitab sekarang memakai suara baca yang jauh lebih alami**, bukan lagi suara bawaan HP yang kaku. Intonasinya mengalir seperti orang membaca, sama di semua perangkat, dan ayat berikutnya sudah disiapkan selagi ayat ini dibacakan, jadi hampir tanpa jeda. Jeda, lanjut, dan kecepatan 0,9×/1×/1,2× tetap ada.
- Suaranya disiapkan bertahap, Perjanjian Baru dulu lalu Perjanjian Lama. Kalau pasal yang kamu buka belum siap, Leosiqra otomatis kembali ke suara bawaan perangkat, jadi tombolnya tetap jalan.

## 3.53.0 — 2026-12-18 — Ringkasan ala anime + Leo punya otak sendiri

- **Kartu sapaan di Ringkasan web sekarang berlatar ilustrasi ala anime.** Tiap bulan beda tempat di Indonesia: Januari Danau Toba, Desember Gunung Bromo, bulan lain menyusul. Siang tampil cerah, sore kemerahan, malam gelap dengan bulan dan bintang.
- **Tiap tanggal merah punya tema sendiri.** Mulai seminggu sebelum hari H sampai dua hari sesudahnya. Natal ada teras bersalju dan pohon Natal, Tahun Baru ada kembang api di atas kota. Imlek, Ramadan, Lebaran, Wafat Yesus, Paskah, Waisak, Nyepi dan lainnya juga punya hiasan. Saat Imlek, hewan shio tahun itu duduk di sebelah Leo. Bisa dimatikan lewat Pengaturan → Tema musiman.
- **Leo sekarang punya kemauan sendiri.** Dia celingak-celinguk, menggeliat pagi-pagi, menguap, melamun mikirin jajan, lompat-lompat, dan tidur kalau sudah malam. Saat Natal dia menangkap salju, malam Tahun Baru begadang nonton kembang api, Imlek pamer angpao. Waktu puasa dia baru makan setelah maghrib. Kalau kamu pergi sebentar lalu balik, Leo melambai menyapa.
- Tanggal libur 2027 sudah mengikuti SKB 3 Menteri. Nyepi 2027 dibetulkan jadi 8 Maret.

## 3.52.0 — 2026-12-18 — Beranda HP lebih hidup

- **Kartu saldo di aplikasi HP sekarang punya langit sendiri.** Warnanya ikut jam: biru cerah pagi dan siang, jingga sore, malam berbintang, lengkap dengan kota dan pepohonan seperti di Ringkasan web.
- **Leo ikut nongol di Beranda.** Dia duduk di sebelah namamu, pakai aksesoris hari raya kalau lagi musimnya, dan menutup mata waktu saldo disembunyikan.
- **Transaksi di HP pakai emoji kategori.** Daftar di Beranda dan tab Transaksi menampilkan 🍛, 🛵, 💡 dan teman-temannya, sama seperti di web, jadi lebih gampang dibaca sekilas. Rekening di Beranda dan tab Aset juga menampilkan logo bank atau e-wallet-nya.
- **Notifikasi yang mirip dilipat.** Pengingat yang datang tiap hari, misalnya "Tagihan hari ini", sekarang cukup tampil yang terbaru. Sisanya bisa dibuka lewat "notifikasi serupa sebelumnya". Berlaku di lonceng web dan aplikasi HP.
- Angka ringkas di Statistik HP sekarang ditulis sama seperti di web (Rp1,07 jt, Rp439 rb), dan panah Pemasukan/Pengeluaran di Beranda HP searah dengan tab lainnya.

## 3.51.0 — 2026-12-18 — Hapus notifikasi bisa diurungkan

- **Notifikasi sekarang bisa dihapus.** Ketuk tanda silang di sebelah kanan notifikasi, atau di HP cukup geser notifikasinya ke kiri atau kanan. Notifikasinya meluncur keluar dan daftarnya merapat dengan halus.
- **Salah hapus? Tinggal urungkan.** Selama beberapa detik muncul tombol Urungkan di bawah layar, dan notifikasinya kembali ke tempat semula. Hapusnya juga tidak permanen di server: notifikasi cuma disembunyikan, lalu ikut terbuang sendiri seperti biasa setelah 60 hari.
- Berlaku di lonceng web maupun halaman Notifikasi di aplikasi HP.

## 3.50.0 — 2026-12-18 — Sesuaikan saldo di aplikasi HP

- **Sesuaikan saldo sekarang ada di aplikasi HP.** Buka tab Aset, ketuk rekeningnya, lalu ketik saldo yang tertera di m-banking atau dompetmu. Selisihnya kelihatan dulu sebelum disimpan.
- **Bisa langsung jadi catatan harian.** Centang "Catat sebagai transaksi harian" kalau lama tidak mencatat: selisihnya dibagi rata per hari sejak transaksi terakhir rekening itu (paling banyak 60 hari), sama seperti di web.
- Kartu kredit tidak bisa disesuaikan dari sini. Tagihannya tetap dibetulkan lewat edit kartu.

## 3.49.2 — 2026-12-18 — Pembaruan keamanan Next.js

- **Pembaruan keamanan di balik layar.** Fondasi web Leosiqra (Next.js) naik ke versi 16.4.6 yang menutup beberapa celah keamanan yang diumumkan pembuatnya. Tidak ada yang berubah di tampilan atau cara pakai, dan data kamu tidak tersentuh.

## 3.49.1 — 2026-12-18 — Alamat MCP dibuka di browser langsung ke panduan

- **Alamat MCP tidak lagi berujung halaman error.** Kalau `www.leosiqra.com/mcp` dibuka langsung di browser, sekarang langsung diarahkan ke Panduan MCP yang menjelaskan cara menyambungkannya ke Claude atau ChatGPT. Sambungan MCP yang sudah jalan tidak berubah.

## 3.49.0 — 2026-12-18 — Sesuaikan saldo bisa jadi catatan harian

- **Selisih saldo bisa dicatat sebagai transaksi harian.** Di Rekening → Sesuaikan saldo sekarang ada centang "Catat sebagai transaksi harian". Cocok kalau beberapa minggu lupa mencatat: selisihnya dibagi rata per hari, mulai sehari setelah transaksi terakhir di rekening itu sampai hari ini (paling banyak 60 hari terakhir).
- **Masuk ke Laporan.** Kalau saldo asli lebih kecil, selisihnya tercatat sebagai pengeluaran "Pengeluaran tak tercatat". Kalau lebih besar, jadi pemasukan "Pemasukan tak tercatat". Sebelum disimpan, kelihatan dulu dibagi ke berapa hari dan kira-kira berapa per hari.
- **Tanpa centang, sama seperti dulu.** Selisih dicatat sebagai penyesuaian netral yang tidak dihitung pemasukan atau pengeluaran, pas untuk membetulkan salah ketik saldo.

## 3.48.0 — 2026-12-03 — Langganan bisa pakai mata uang asing

- **Harga langganan bisa dalam dolar, euro, dan mata uang lain.** Di form langganan sekarang ada pilihan mata uang di samping harga. Misalnya ChatGPT US$19,99 tinggal pilih USD lalu ketik 19,99.
- **Langsung kelihatan kira-kira berapa Rupiah.** Di bawah harga muncul perkiraan Rupiah dengan kurs hari ini. Kalau dibayar dari rekening Rupiah seperti BCA, ada catatan bahwa tagihan dipotong dalam Rupiah dan jumlah pastinya bisa beda sedikit karena kurs dan biaya bank.
- **Total per bulan dan per tahun tetap dalam Rupiah.** Langganan mata uang asing ikut dihitung setelah dikonversi, jadi totalnya tidak lagi salah anggap $20 sebagai Rp20. Di daftar, harga tampil di mata uang aslinya dengan perkiraan Rupiah per bulan di bawahnya.

## 3.47.4 — 2026-11-30 — Kanvas & Jejak Uang lebih rapi

- **Jejak Uang lebih mudah dibaca.** Nama kategori dan nominal di tengah diagram sekarang punya latar putih lembut, jadi tidak tenggelam di aliran warna. Di HP tulisannya lebih besar dan nama kategori tidak lagi terpotong. Ringkasan Masuk/Keluar/Sisa di atasnya memakai gaya yang sama dengan halaman keuangan lain.
- **Kanvas tampil lebih cantik.** Tiap kotak kategori punya ikon, angkanya lebih besar, kotak judul kolom memakai warna gradien, dan kartu Sisa lebih menonjol.
- **Kanvas di HP terbaca tanpa harus zoom.** Diagram sekarang dibuka selebar layar dari bagian atas, lalu tinggal digeser ke bawah. Nominal di HP ditulis ringkas (mis. 8,5 jt) supaya tidak terpotong.

## 3.47.3 — 2026-11-29 — Ringkasan lebih hidup

- **Pemandangan kota di Ringkasan dibuat ulang.** Kotanya sekarang berlapis: gedung di kejauhan bergeser pelan, ada jalan dengan mobil yang lewat dan lampu jalan, dan pesawat berkedip saat sore dan malam. Suasananya tetap ikut jam: pagi, siang, sore, malam.
- **Angka selalu terbaca.** Kota diturunkan dan diberi bayangan lembut di sisi tulisan, jadi jendela gedung tidak lagi menabrak sapaan dan angka pengeluaran hari ini.
- **Kartu Saldo, Keluar, dan Masuk lebih rapi**, dengan ikon berwarna. Di HP, Saldo bersih tampil penuh dan tidak terpotong lagi.
- **Empat halaman keuangan sekarang seragam.** Ringkasan, Transaksi, Laporan, dan Rekening memakai lebar yang sama, dan ringkasan Keluar/Masuk/Selisih tampil dengan gaya yang sama.

## 3.47.2 — 2026-11-29 — Reksa dana diisi pakai uang

- **Tambah reksa dana sekarang cukup isi uangnya**, mis. Rp 1.000.000 — tidak perlu tahu berapa unit. Leosiqra menghitung unitnya dari NAB saat beli (otomatis terisi NAB terbaru, bisa diganti kalau belinya di tanggal lain), dan modal tercatat pas sebesar uang yang kamu belikan.
- **Pilihan Manual juga pakai rupiah**: isi total dibeli dan, kalau tahu, nilai sekarang.

## 3.47.1 — 2026-11-28 — SBR & ST bisa dipilih

- **SBR dan Sukuk Tabungan (ST) sekarang ada pilihannya.** Di Tambah investasi → Obligasi / SBN, pilih **SBR / ST**. Ada 18 seri yang masih berjalan, dari SBR012 sampai ST017. Pilih serinya, isi nominal, selesai.
- **Kupon otomatis terisi sesuai yang berlaku sekarang.** SBR dan ST memakai kupon mengambang yang ikut BI Rate dan tidak pernah turun di bawah batas minimalnya. Leosiqra mengisi kupon saat ini plus tanggal jatuh temponya. Kalau angka di bukti belimu berbeda, tinggal diganti.
- **Perkiraan kupon bersih per bulan langsung terlihat**, sudah dipotong pajak 10%. Nilai investasinya selalu sebesar nominal, karena SBR dan ST memang tidak diperjualbelikan. Kupon dan jatuh tempo juga tampil di daftar investasimu.

## 3.47.0 — 2026-11-28 — Reksa dana & obligasi ikut harga pasar

- **Reksa dana sekarang bisa dipilih dari daftar.** Waktu menambah investasi, ketik nama reksa danamu (mis. "sucor money") dan pilih dari lebih dari 1.500 produk. Nilainya ikut NAB terbaru setiap hari kerja, tanpa perlu kamu perbarui sendiri.
- **Obligasi & SBN juga.** Pilih serinya (ORI, SR, FR, PBS, sampai obligasi korporasi), isi nominal dan harga belinya. Nilainya ikut harga pasar terakhir, dan Leosiqra menampilkan kupon, jadwal pembayaran kupon, tanggal jatuh tempo, serta perkiraan kupon bersih setelah pajak.
- **SBR dan ST tetap bisa dicatat** lewat pilihan Manual. Karena tidak diperdagangkan, nilainya mengikuti nominal.
- **Catatan lama tidak dirusak.** Reksa dana yang dulu kamu catat dengan nama yang persis sama ikut diperbarui otomatis, tapi hanya kalau angkanya masuk akal. Selain itu tetap seperti yang kamu isi.

## 3.46.1 — 2026-11-28 — Logo baru aplikasi Tim

- **Aplikasi Tim tampil baru.** Ikonnya sekarang berwarna navy dan emas, senada dengan Leosiqra, dan tetap rapi di layar utama Android maupun iPhone.
- **Ada animasi pembuka.** Setiap kali aplikasi Tim dibuka, logonya muncul sebentar sebelum masuk ke aplikasi. Kalau HP kamu diatur untuk mengurangi gerakan, animasinya dibuat singkat. Ketuk layar untuk melewatinya.

## 3.46.0 — 2026-11-18 — Sesuaikan saldo rekening

- **Saldo rekening bisa dicocokkan dengan saldo asli.** Buka Rekening, ketuk rekeningnya, lalu pilih **Sesuaikan saldo**. Isi saldo yang tertera di m-banking atau dompetmu. Leosiqra menunjukkan selisihnya dulu sebelum disimpan.
- **Selisihnya tetap tercatat.** Penyesuaian muncul di riwayat rekening sebagai "Penyesuaian saldo", lengkap dengan catatan kalau kamu isi (misalnya biaya admin bank). Penyesuaian tidak dihitung sebagai pemasukan atau pengeluaran, jadi laporan bulananmu tidak berubah.
- **Salah sesuaikan? Hapus saja.** Kalau baris penyesuaian dihapus, saldo rekening kembali seperti sebelumnya.

## 3.45.2 — 2026-11-18 — Perbaikan kecil

- Perbaikan dan perapian kecil di Usahaku.

## 3.44.1 — 2026-11-18 — Kartu staf desain putih

- **Kartu staf tampil baru.** Latarnya putih bersih, warna tema usahamu jadi aksen tipis, foto punya bingkai putih
  dengan bayangan lembut, dan QR di kotak putih sendiri. Lebih enak dicetak dan dikirim lewat WhatsApp.
- Tulisan "Dibuat dengan Leosiqra" di kartu dihapus.

## 3.43.0 — 2026-11-18 — Form tambah investasi lebih ramah

- **Tambah investasi sekarang pakai satu form yang lebih mudah**, dari mana pun dibuka: tombol **+ Saham** dan
  **+ Lainnya** di Investasiku, halaman Saham dan Investasi Lainnya, sampai Kekayaan. Pilih jenisnya lewat ikon (Saham
  Indonesia, Kripto, Saham AS, Emas, Reksa dana, Obligasi, Deposito, Lainnya), lalu cari kode saham atau koin dengan harga
  live. Gak ada lagi isian membingungkan seperti "Tipe transaksi", "Kategori investasi", satuan yang diketik sendiri, atau
  upload logo.
- **Mencatat emas jadi lebih jelas.** Form memberi tahu bahwa nilai emas ikut harga otomatis, menampilkan harga emas per
  gram hari ini, dan ada tombol **Pakai sebagai harga beli**.
- Rekening yang saldonya paling besar langsung terpilih. Kalau tombol simpan belum aktif, di atasnya ada keterangan apa
  yang masih kurang (misalnya "Tinggal isi jumlah gram, isi harga beli").
- Di aplikasi HP, label isian jadi kalimat biasa (bukan huruf kapital kecil), dan nominal besar tampil dengan pemisah
  ribuan supaya gak salah ketik nol.
- Edit dan jual investasi yang sudah ada tetap memakai form sebelumnya.

## 3.42.0 — 2026-11-17 — Nilai emas, saham & kripto ikut harga pasar

- **Nilai emas, saham, dan kripto sekarang ikut harga pasar.** Sebelumnya nilai investasi berhenti di harga saat kamu
  mencatatnya. Sekarang nilainya diperbarui otomatis setiap kali halaman Investasi dibuka (paling sering tiap 3 jam) dan
  sekali sehari jam 10 pagi. Tombol **Perbarui** ada di bawah kartu nilai portofolio.
- **Emas pakai harga emas dunia per gram**, dirupiahkan dengan kurs hari ini. Angka ini perkiraan dan bisa beda dari
  harga Antam. Kalau mau angka yang pas, ketuk **Pakai harga buyback Antam** lalu isi harga buyback per gram (lihat di
  logammulia.com atau butik). Harga itu dipakai untuk semua emasmu sampai kamu ubah atau kembalikan ke harga dunia.
- Saham Indonesia dan saham AS ikut harga terakhir bursa, kripto ikut harga di CoinGecko. Deposito, reksa dana, dan
  investasi lain yang kamu isi sendiri tetap seperti yang kamu catat.
- Yang berubah cuma **nilai sekarang**. Modal, saldo rekening, dan riwayat transaksimu tidak ikut berubah.

## 3.41.1 — 2026-11-16 — Pasang aplikasi Tim lewat notifikasi

- **Ajakan pasang aplikasi Tim sekarang muncul seperti notifikasi** dari atas layar, beberapa detik setelah halaman Tim
  dibuka. Ketuk **Pasang** untuk langsung memasang (Android) atau melihat langkahnya (iPhone). **Nanti**, tanda silang,
  atau usap ke atas menyembunyikannya selama 7 hari. Gak muncul lagi kalau Tim sudah dibuka dari layar utama.
- Judul halaman masuk Tim sekarang "Akun tim dari pemilik usaha", bukan cuma kasir.

## 3.41.0 — 2026-11-16 — Aplikasi Tim bisa dipasang di HP

- **Aplikasi Tim bisa dipasang di HP.** Buka leosiqra.com/tim, ketuk **Pasang aplikasi Tim**, dan ikon hijau "TIM"
  muncul di layar utama Android maupun iPhone. Ikonnya terpisah dari aplikasi Leosiqra, jadi gak ketuker. Di iPhone,
  pasangnya lewat Safari (Bagikan › Tambahkan ke Layar Utama), lalu masuk sekali lagi dari aplikasinya.

## 3.40.0 — 2026-11-16 — Tim: kas usaha per staf & kartu staf

- **Uang tim masuk ke kas usaha yang kamu pilih.** Untuk tiap usaha yang dipegang, kamu tentukan kasnya (misalnya
  Laci atau BCA Usaha). Penjualan yang dicatat kasir langsung masuk ke kas itu dan tercatat atas nama orangnya.
  Rekening pribadi cuma diminta kalau ada usaha yang belum punya buku usaha.
- **Foto dan kartu staf.** Tiap anggota tim dapat nomor staf (STF-001, dst.). Tambahkan fotonya di **Atur**, lalu ketuk
  **Kartu staf** untuk unduh, kirim lewat WhatsApp, atau cetak. Kartunya cuma memuat nama, jabatan, nomor staf, dan
  usaha; fotonya privat.
- Mengganti jabatan seseorang otomatis mengeluarkan dia dari aplikasi Tim, jadi dia masuk lagi dengan tampilan
  yang sesuai.

## 3.39.0 — 2026-11-16 — Bingkai logo toko ikut gaya logonya

- **Bingkai logo toko ikut gaya logonya.** Logo berlatar penuh (misalnya lingkaran emas di kotak hitam) sekarang mengisi
  kotaknya dengan bingkai warna yang sama, gak lagi ditempel di kotak putih. Logo transparan tetap di bingkai terang.
  Berlaku di daftar toko, menu toko, kasir, aplikasi tim, dan pengaturan.

## 3.33.1 — 2026-11-16 — Kasir: struk muncul saat bayar

- **Panel kanan kasir sekarang keranjang.** Isinya cuma barang, jumlah, total, dan tombol **Bayar**, jadi gak penuh
  pilihan lagi.
- **Cara bayar & struk muncul saat Bayar.** Ketuk **Bayar**, baru keluar jendela pembayaran (cara bayar, kas,
  pembeli, bon/pesanan). Setelah **Bayar & catat**, struknya langsung tampil, siap disalin dan dikirim ke pembeli.
- Begitu penjualan tercatat, keranjang langsung kosong. Menutup jendela struk pakai × gak bikin penjualan yang sama
  bisa tercatat dua kali.

## 3.33.0 — 2026-11-16 — Usahaku tampilan baru: menu samping, kasir layar penuh

- **Daftar toko lebih bersih.** Halaman Usahaku sekarang cuma menampilkan toko-tokomu (logo, nama, jenis usaha,
  status buku usaha). Angka uang pindah ke dalam masing-masing toko. Tombol **Tim** dan **Buat toko** tetap di atas.
- **Menu samping di dalam toko.** Ringkasan, Kasir, Pesanan & Bon, Biaya, Kas, Stok, Laporan, dan Pengaturan punya
  tempat sendiri. Di HP, menunya dibuka lewat tombol ☰ di kiri atas. Angka kecil di menu menandakan berapa yang
  masih menunggu, misalnya pesanan yang belum diambil atau utang ke supplier.
- **Ringkasan** menampilkan daftar **Perlu ditindaklanjuti** yang bisa langsung diketuk ke bagiannya.
- **Kasir baru, khusus jualan.** Tampilannya sekarang seperti mesin kasir: bar atas tipis (nama toko, tanggal, total
  hari ini), katalog di kiri, struk menempel di kanan di tablet dan laptop. Total dan tombol **Bayar & catat** selalu
  kelihatan di bawah panel, gak perlu gulir. Di HP, keranjang ada di bawah dan tinggal ketuk **Bayar**. Biaya dan stok
  gak ada lagi di kasir (sudah di menu toko). Harga, tampilan, katalog, dan transaksi hari ini ada di tombol ⋯.
- **Pengaturan** tampil sebagai halaman biasa, bukan jendela kecil lagi.
- **Foto produk di kasir.** Di Kelola → Produk & harga, ketuk kotak foto di sebelah nama produk untuk mengunggah
  gambar. Fotonya tampil kecil di kartu kasir, jadi produk lebih cepat dikenali. Produk yang belum punya foto tetap
  tampil rapi dengan inisial namanya. Sinkron harga dari website atau AI tidak menghapus foto yang sudah ada.

## 3.32.0 — 2026-11-16 — Usahaku: utang ke supplier

- **Utang ke supplier.** Tepung datang hari ini, bayarnya dua minggu lagi? Saat catat biaya, nyalakan **Belum dibayar
  (utang ke supplier)**, isi nama supplier dan jatuh tempo. Biayanya langsung dihitung (laba & stok benar), tapi kas
  belum berkurang. (PRO)
- Beranda punya kartu **Utang ke supplier**: sisa per supplier, yang hampir jatuh tempo kuning, yang telat merah.
  Tombol **Bayar** bisa dicicil — tidak bisa melebihi sisa, dan kas tunai tetap tidak bisa minus.
- Pengingat otomatis **3 hari & 1 hari** sebelum jatuh tempo (ikut pengaturan notifikasi tagihan).
- Laporan & Excel menampilkan utang yang belum lunas.

## 3.31.0 — 2026-11-16 — Usahaku: pesanan & DP

- **Pesanan & DP.** Kue dipesan Senin, diambil Sabtu? Di struk kasir ketuk **Jadikan pesanan**, isi nama pemesan, tanggal
  ambil, dan DP kalau ada. DP langsung masuk kas, tapi pesanannya **belum dihitung omzet** sampai diambil. (PRO)
- Beranda punya kartu **Pesanan**, diurutkan dari yang paling dekat diambil ("hari ini", "besok", yang telat merah).
  Tombolnya: **+ DP**, **Diambil**, **Batal**.
- **Diambil**: pesanan jadi penjualan di hari itu, DP otomatis dihitung sebagai pembayaran. Sisanya bisa dibayar
  sekarang, atau langsung jadi bon pelanggan. Stok bahan (resep) berkurang saat diambil, bukan saat dipesan.
- **Batal**: pilih DP dikembalikan ke pemesan (kas berkurang) atau ditahan (dicatat sebagai pendapatan "DP hangus").
- Laporan & Excel menampilkan pesanan yang belum diambil dan DP yang sedang kamu pegang.

## 3.30.0 — 2026-11-16 — Usahaku: bon pelanggan

- **Bon pelanggan.** Pelanggan ambil barang sekarang, bayar nanti? Di kasir pilih cara bayar **Bon · bayar nanti**, isi
  nama (WA & jatuh tempo boleh dikosongkan). Penjualannya langsung masuk omzet, kas baru bertambah saat pelanggan bayar.
- Beranda punya kartu **Bon pelanggan**: siapa saja yang belum bayar, sisanya berapa, dan yang lewat jatuh tempo ditandai
  merah. Tombol **Terima bayaran** bisa dipakai untuk cicilan — tidak bisa melebihi sisa bon — dan bon otomatis lunas
  saat pembayarannya cukup. Tombol **Ingatkan** membuka WhatsApp dengan pesan penagihan yang sopan.
- Laporan menampilkan berapa bon yang belum lunas dan sisanya; Excel ikut.
- Pesan pengingat (juga di Tagih) kini menyapa "Bu Rina", bukan cuma "Bu".

## 3.29.1 — 2026-11-16 — Perbaikan Olahragaku, kas tunai, halaman masuk

- **Olahragaku:** kalau AI sempat gangguan dan koinmu sudah dikembalikan, evaluasi mingguan & tanya coach sekarang bisa
  dicoba lagi saat itu juga — dulu terkunci "sedang disusun" sampai minggu berikutnya.
- **Usahaku:** catat biaya dari kas tunai juga tidak bisa melebihi isi laci, sama seperti ambil uang & pindah kas.
  Kas bank, e-wallet, dan marketplace tetap boleh minus.
- Halaman masuk & daftar dirapikan untuk mesin pencari (satu judul utama per halaman).

## 3.29.0 — 2026-11-16 — Usahaku: laba dengan modal barang (HPP)

- **Laba yang sebenarnya, bukan cuma omzet dikurangi belanja.** Isi harga modal tiap produk (⚙️ Pengaturan › Produk),
  atau biarkan dihitung dari resep × harga beli bahan di Stok. Mulai sekarang tiap penjualan mencatat modalnya sendiri,
  jadi laporan menampilkan **laba kotor**, **laba bersih**, dan **laba per produk** — kelihatan produk mana yang
  sebenarnya untung tipis. (PRO)
- **Modal per pesanan** untuk top up, pulsa, dan dropship: di struk kasir ketuk "Isi modal pesanan ini", masukkan harga
  beli ke supplier. Tidak terlihat oleh akun tim. (PRO)
- Belanja stok (Bahan & Stok) tidak lagi dihitung dua kali: di laporan laba, belanja itu dianggap persediaan dan baru
  mengurangi laba saat barangnya laku.
- Penjualan lama yang belum punya modal bisa **diperkirakan** pakai harga modal sekarang — hanya tampilan, datanya tidak
  diubah. Laporan juga menunjukkan berapa persen omzet yang sudah punya modal.
- Per jalur jualan kini menampilkan modal dan laba (kalau semua penjualannya sudah punya modal).
- Excel: blok laba dengan modal barang di Ringkasan, kolom Modal & Laba di lembar Produk.

## 3.28.6 — 2026-11-15 — Laporan Usahaku: perbandingan periode & per jalur jualan

- **Laporan Usahaku kini membandingkan dengan periode sebelumnya.** Omzet, biaya, laba, dan jumlah transaksi
  diberi tanda naik/turun (mis. 1–15 Nov dibanding 1–15 Okt).
- **Per jalur jualan:** omzet tiap jalur (Offline, WA, Shopee, …), plus potongan marketplace dan uang yang benar-benar
  diterima — jadi kelihatan jalur mana yang untungnya paling tipis. Ikut masuk ke Excel (lembar "Per jalur").
- **Penjualan marketplace yang belum cair** ditandai jelas: berapa, perkiraan uang masuk, dan sejak kapan.
- Label "Laba kotor" diganti **"Laba (dasar kas)"** — angkanya omzet − biaya yang tercatat, belum dikurangi modal
  barang. Laba kotor yang sebenarnya (dengan HPP) menyusul.

## 3.28.5 — 2026-11-15 — Kas tunai Usahaku tidak bisa minus

- **Kas tunai tidak bisa minus lagi.** Ambil uang ke rekening pribadi atau pindah ke kas lain dari kas
  tunai kini ditolak kalau melebihi isinya — uang di laci memang tidak bisa diambil lebih dari yang ada.
  Kalau ternyata ada penjualan yang lupa dicatat, tombol **Catat penjualan yang lupa** langsung membuka kasir.
- Kas bank, e-wallet, saldo marketplace, dan deposit supplier tetap boleh minus (cukup diberi peringatan),
  karena pemasukannya sering tercatat belakangan.

## 3.28.4 — 2026-11-15 — Perbaikan saldo kas Usahaku

- **Saldo kas usaha tetap benar** saat menghapus catatan lama. Catatan yang memakai kas yang sudah dihapus kini
  tidak bisa dihapus (dulu saldonya pindah ke kas yang tersembunyi, dan toko jadi tidak bisa dihapus) — catat
  koreksinya sebagai catatan baru.
- Menghapus penjualan marketplace yang baru saja **cair** kini ikut mengembalikan uang cairnya dari kas.

## 3.28.3 — 2026-11-11 — Usahaku: ganti logo toko

- **Logo toko** kini mudah diganti di Usahaku › ⚙️ Pengaturan: **unggah gambar** dari galeri, atau **Buat logo**
  otomatis (huruf atau emoji toko, 8 pilihan warna, bentuk kotak/bulat) — sekali ketuk langsung terpasang. Logo
  tampil di daftar toko, judul toko, kasir, struk, dan laporan.

## 3.28.2 — 2026-11-11 — Usahaku: daftar toko baru

- Halaman daftar Usahaku dirombak: ringkasan semua toko (omzet, laba bulan ini, total kas usaha) dan kartu toko
  yang lebih rapi — jenis usaha, status "Kas usaha terpisah", stok menipis, omzet hari ini/bulan ini & laba, plus
  tombol **Buka toko**. Angka toko yang sudah pakai kas usaha kini ikut terhitung.

## 3.28.1 — 2026-11-11 — Usahaku: tarik data per tanggal & bulan

- Beranda Usahaku bisa **tarik data per tanggal & bulan**: Hari ini, Kemarin, Bulan ini, Bulan lalu, pilih bulan,
  atau rentang tanggal sendiri (maks ±13 bulan). Omzet, laba (dengan rincian potongan & biaya), dan riwayat ikut
  rentang yang dipilih.

## 3.28.0 — 2026-11-10 — Usahaku: pembukuan usaha terpisah

- **Usahaku jadi menu sendiri** (layar penuh: Beranda · Kasir · Stok · Laporan · ⚙️ Pengaturan), tidak lagi di
  dalam Ladangku. Ladangku tinggal Jual barang & Tagih.
- **Uang usaha terpisah dari uang pribadi.** Aktifkan buku usaha: tiap usaha punya **kas usaha** sendiri (kas toko,
  rekening bank usaha, saldo marketplace, deposit supplier). Penjualan & biaya masuk kas usaha, tidak lagi tercampur
  di pemasukan/pengeluaran pribadi. Data lama tetap aman.
- **Setor modal & ambil uang usaha**: pindahkan uang antara rekening pribadi dan kas usaha (tercatat sebagai
  transfer, bukan pemasukan/pengeluaran). Bisa juga pindah antar kas usaha.
- **Kasir 2 tipe jualan**: *Langsung* (IG, WA, offline, website — tanpa biaya, pilih Tunai/Transfer/QRIS/COD) dan
  *Marketplace* (Shopee, Tokopedia, TikTok Shop, dll) dengan **biaya admin diisi sendiri** per baris, otomatis
  ditotal. Uang marketplace bisa ditandai "belum cair" lalu **Cair** saat dananya masuk.
- **Harga reseller** per produk + sakelar "Pembeli reseller" di kasir.
- **12 jenis usaha** (kuliner, online shop, kelontong, jasa, kue, top up game & produk digital, dropship, fotokopi,
  sewa, pertanian, freelance, lainnya) dengan jalur jualan & tips yang menyesuaikan.
- Laporan Usahaku ikut menghitung potongan marketplace; Pajak Center ikut membaca omzet dari buku usaha.

## 3.27.4 — 2026-11-10 — Video promo juga ke Instagram & Facebook

- Video tips keuangan harian Leosiqra kini bisa terbit otomatis di **Instagram** dan **Halaman Facebook** Leosiqra,
  selain YouTube. Tidak ada perubahan di aplikasimu.

## 3.27.3 — 2026-11-10 — Ilustrasi gerakan bergerak

- 21 gerakan di Olahragaku › Latihan kini punya **ilustrasi yang bergerak** saat dibuka (mis. jalan kaki, sepeda
  statis, tinju sambil duduk, bird-dog, shoulder press, peregangan). Gerakan lain menampilkan gambar posisi awal,
  dan semua tetap dilengkapi video contoh.

## 3.27.2 — 2026-11-10 — Gambar gerakan kembali

- Perpustakaan gerakan di Olahragaku › Latihan kembali bergambar: tiap gerakan menampilkan ilustrasi posisi awal
  (ringan, ±5 KB per gambar), lalu video contoh di bawahnya untuk gerakan lengkap.

## 3.27.1 — 2026-11-10 — Video contoh tiap gerakan

- Tiap gerakan di Olahragaku › Latihan kini punya **video contoh** dari fisioterapis & pelatih tepercaya — ketuk untuk
  memutar (yang dimuat dulu hanya gambar kecil, jadi hemat kuota). Gerakan yang belum punya video cocok memakai tombol
  "Cari video di YouTube".
- Ilustrasi bergambar sementara tidak ditampilkan supaya tidak ada contoh gerakan yang keliru.

## 3.27.0 — 2026-11-10 — Olahragaku: kerja shift & coach Leo

- **Kerja shift**: atur jam kerjamu (sampai 4 shift, mis. pagi 05–15, sore 15–01, malam 19–05), lalu tiap hari tinggal
  ketuk "hari ini shift apa". Jendela makan otomatis buka 1 jam sebelum shift mulai (bisa diubah per shift).
- **Arahan makan hari ini** (PRO, selama program): Leo menyusun apa yang sebaiknya kamu makan di sisa hari ini — sesuai
  shift, jendela makan, target, dan yang sudah kamu catat. Gratis 1× sehari; susun ulang 300 koin.
- **Evaluasi mingguan** (1.500 koin): skor, hal yang sudah bagus, yang perlu diperbaiki, dan saran minggu depan dari
  catatan makan, latihan, dan timbanganmu.
- **Tanya coach**: 3 pertanyaan gratis per hari untuk PRO, berikutnya 300 koin.
- **Pengingat jendela makan**: notifikasi saat jendela buka dan 1 jam sebelum tutup, ikut shift hari itu. Bisa dimatikan.
- **Gerakan latihan** kini punya animasi ilustrasi dan tombol "Lihat video di YouTube".
- Koin dikembalikan otomatis kalau Leo gagal menyusun menu atau evaluasi, atau AI sedang gangguan.

## 3.26.0 — 2026-11-09 — Olahragaku: diet & berat badan

- Fitur baru **Olahragaku** (menu Fitur lainnya, web & HP) — teman diet untuk yang mau menurunkan berat badan,
  termasuk yang baru mulai.
- **Kenali tubuhmu**: isi berat, tinggi, umur, aktivitas, dan kondisi kesehatan → Leo menghitung IMT (patokan
  Kemenkes), kebutuhan kalori harian, target kalori yang aman, protein harian, lingkar perut berisiko, dan perkiraan
  waktu capai berat target. Data dari cek status gizi di Sehatku langsung terisi.
- **20 metode diet** untuk dipilih — Isi Piringku, Porsi Tangan, Defisit Kalori, Tinggi Protein, jendela makan
  12:12 sampai 20:4, 5:2, Mediterania, DASH, Keto, dan lainnya. Tiap metode ada penjelasan, contoh menu sehari,
  kelebihan & tantangan, lalu beberapa pertanyaan untuk melihat apakah metode itu cocok untukmu.
- **Aman lebih dulu**: metode yang berisiko untuk kondisimu (mis. puasa panjang untuk penderita maag atau pengguna
  obat diabetes) dikunci dan diganti saran metode lain. Metode tingkat lanjut terbuka setelah kamu terbiasa.
- **Progres**: catat timbangan & lingkar perut, lihat grafik berat menuju target.
- **Makanku pindah ke Olahragaku** (tab Makan). Sehatku kini khusus Cek kesehatan & Asuransi.
- **Program 4 minggu oleh Leo (PRO, 5.000 koin)**: setelah metode dinyatakan cocok, Leo menyusun program khusus
  untukmu — contoh menu tiap minggu (sesuai jendela makanmu), latihan harian yang naik pelan, fokus & tips mingguan.
  Target kalori & protein tetap dari hitunganmu. Kalau Leo gagal menyusun, koin dikembalikan otomatis.
- **Latihan**: latihan hari ini dari programmu (cara tiap gerakan, tandai selesai), catat latihan lain, riwayat
  latihan dengan perkiraan menit & kalori, dan **perpustakaan 40 gerakan** yang ditandai aman untuk kondisi & alatmu
  (banyak versi duduk di kursi untuk pemula, lutut sakit, atau berat badan tinggi).
- Tab Makan menampilkan jendela makan (buka/tutup), kalori & protein hari ini dibanding target programmu.
- Membaca semua metode diet, kuis kecocokan, perpustakaan gerakan, dan catat latihan bisa dipakai akun Gratis.

## 3.25.0 — 2026-11-09 — Pajak Center baru

- **PPh final UMKM 0,5%**: omzet otomatis dari Usahaku & pemasukan Usaha & Freelance, batas Rp500 jt/tahun bebas
  pajak, PPh per bulan, tandai sudah setor, koreksi omzet per bulan, pengingat batas 7 tahun & Rp4,8 M.
- **Asisten SPT Tahunan**: status PTKP, gaji (otomatis dari kategori Gaji atau isi dari bukti potong A1), biaya jabatan
  5% (maks Rp6 jt), iuran pensiun/JHT, zakat resmi, laba usaha (pembukuan) — hasil kurang/lebih bayar per lapisan
  tarif, plus tombol salin angka untuk diisi di Coretax.
- **Kalender pajak**: tenggat setor bulanan & lapor SPT, otomatis digeser bila jatuh di akhir pekan/tanggal merah,
  hitung mundur & tandai selesai.
- Daftar dokumen SPT, harta/utang/piutang, dan unduh Excel (.xlsx).
- Setelan pajak kini **tersimpan di akun** (bukan hanya di perangkat).
- Perbaikan: penghasilan neto tidak lagi dihitung dari "semua pemasukan dikurangi semua pengeluaran" — belanja
  harian bukan pengurang pajak.

## 3.24.0 — 2026-11-09 — Laporan Usahaku + unduh PDF & Excel

- Usahaku punya halaman **Laporan** per toko (tombol "Laporan & unduh" di samping Buka kasir): omzet, biaya,
  laba & margin, grafik per hari/bulan, produk terlaris, biaya per jenis, penjualan per kasir, rincian penjualan &
  biaya, dan stok bahan — memakai logo dan warna tema tokomu.
- Pilih periode: bulan ini, bulan lalu, 3 bulan, tahun ini, atau tanggal bebas.
- **Unduh PDF** (lewat dialog cetak → Simpan sebagai PDF) dan **Unduh Excel** (.xlsx: Ringkasan, Penjualan per
  item, Produk, Biaya, Per hari/bulan, Stok — angka bisa langsung dihitung).

## 3.23.6 — 2026-11-09 — Masuk, Daftar & Mulai tampil terang dan lebih ringan

- Halaman Masuk, Daftar, dan Mulai kembali bertema terang yang bersih: latar putih dengan cahaya pastel lembut,
  aksen emas, dan kartu fitur yang bergerak.
- Animasi berjalan mulus tanpa kedip di tablet & HP — efek blur yang berat sudah tidak dipakai.

## 3.23.5 — 2026-11-09 — Panel halaman masuk/daftar diam, form yang bergulir

- Di tablet & laptop, panel biru-emas di halaman Masuk dan Daftar kini diam di tempat; hanya form yang bergulir,
  jadi logo dan animasi selalu terlihat.

## 3.23.4 — 2026-11-09 — Panel halaman masuk/daftar tidak lagi berantakan

- Panel kiri halaman Masuk & Daftar kembali rapi di tablet/laptop: tidak ada celah kosong besar di bawah logo,
  dan logo tidak hilang saat halaman digulir.
- Animasi kembali dan selalu terlihat, juga di tablet: pita kartu fitur yang berjalan di bawah judul, ikon
  keunggulan yang melayang, dan badge "Gratis 14 hari" yang berkilau.

## 3.23.3 — 2026-11-09 — Logo & tata letak halaman masuk/daftar di layar pendek

- Logo di halaman Masuk, Daftar, dan Mulai kini hanya lambang LS yang tajam (tanpa tulisan kecil yang terpotong),
  dan nama Leosiqra ditulis polos.
- Di tablet/laptop berlayar pendek, isi panel kiri tidak lagi saling bertumpuk; kartu dekorasi disembunyikan bila
  ruangnya tidak cukup.

## 3.23.2 — 2026-11-09 — Halaman Mulai senada tampilan baru

- Halaman Mulai (pengenalan sebelum daftar) kini memakai panel biru-emas yang sama dengan halaman Daftar & Masuk,
  dengan mockup HP yang bersinar dan logo baru di pojok kiri.

## 3.23.1 — 2026-11-09 — Langit Teduh mengikuti jam

- Langit di atas halaman Teduh kini berubah halus mengikuti jam: subuh, pagi, siang, golden hour, matahari
  terbenam di balik bukit, sampai malam berbintang dengan bulan sabit.
- Sapaan (pagi/siang/sore/malam) kini selaras dengan langitnya — tidak lagi "Selamat malam" dengan matahari masih
  bersinar.

## 3.23.0 — 2026-11-09 — Halaman daftar & masuk baru

- Tampilan baru halaman Daftar dan Masuk: di laptop ada panel biru-emas khas Leosiqra berisi keunggulan
  utama dan kartu fitur yang bergerak pelan, form di sisi kanan.
- Di HP: bagian atas bergradien dengan judul dan ringkasan keunggulan, form menumpuk rapi di bawahnya.
- Isi dan cara daftar/masuk tidak berubah (Google, email, password, WhatsApp opsional).

## 3.22.1 — 2026-11-09 — Halaman daftar tidak lagi langsung lompat ke langkah terakhir

- Tombol "Daftar Gratis" kini selalu membuka halaman sambutan. Kalau kamu pernah mengisi pilihan awal
  sebelumnya, ada pilihan "Lanjutkan daftar" atau "Mulai dari awal" (sebelumnya langsung loncat ke langkah
  terakhir tanpa penjelasan).
- Di langkah terakhir ada tombol "Ulangi dari awal".

## 3.22.0 — 2026-11-09 — Menu samping baru

- Menu samping (web) lebih rapi: tiap menu punya ikon berwarna, menu yang sedang dibuka ditandai kartu
  dan garis aksen, label grup lebih jelas.
- Tombol "Cari fitur…" (Ctrl K) di atas menu untuk membuka fitur apa pun dengan cepat, plus tombol Tanya Leo.
- Kartu profil baru dengan label paket Gratis/PRO.
- Mode gelap: tombol "Catat transaksi" tidak lagi berubah putih tanpa tulisan.

## 3.21.1 — 2026-11-09 — Foto kamera & galeri di Stikerku bisa disimpan lagi

- Stikerku: gambar dengan latar foto dari Kamera atau Galeri kini bisa disimpan dan dibagikan lagi
  (sebelumnya muncul "Gagal membuat gambar").
- Foto besar diperkecil dulu di perangkat, jadi pembuatan gambar lebih ringan di HP. Foto tetap tidak diunggah.
- Foto yang tidak bisa dibuka (mis. format HEIC di browser yang belum mendukung) sekarang diberi pesan yang jelas.

## 3.21.0 — 2026-11-09 — Teduh baru: renungan harian, Pelajari, audio Al-Qur'an

- **Teduh tampil baru, layar penuh** (seperti Ladangku) dengan menu melayang di bawah: Beranda · Renungan · Baca · Tema
  · Simpan.
  - **Langit yang hidup** di beranda: warnanya ikut waktu (fajar, pagi, siang, senja, malam), matahari/bulan bergerak
    ke posisinya, bintang berkelip di malam hari, awan melayang pelan. Untuk Islam ada tanggal Hijriah.
  - Kartu muncul berurutan, angka & cincin progres beranimasi, nomor ayat Al-Qur'an dalam bingkai bintang segi delapan.
    Animasi otomatis mati bila HP-mu memakai "kurangi gerakan".
- **Renungan harian (Islam & Kristen/Katolik)** — berganti setiap hari: ayat hari ini, tafsir ringkas (Islam) atau
  konteks perikop (Alkitab), satu pertanyaan untuk direnungkan, satu langkah kecil untuk keuanganmu, dan **catatan
  renunganmu** (hanya tersimpan di HP-mu).
- **Pelajari** di setiap ayat:
  - Al-Qur'an: **tafsir ringkas Al-Mukhtasar**, **kata per kata** (Arab, latin, arti), dan **catatanku**.
  - Alkitab: **ayat terkait** (rujukan silang yang paling banyak dipakai), **konteks perikop**, dan **catatanku**.
- **Jeda sejenak** — latihan napas tenang 1 menit dengan lingkaran yang mengembang & mengempis (dzikir untuk Islam).
- **Audio murattal Al-Qur'an sudah bisa diputar** — 9 pilihan qari (Mishary al-Afasy, Abdul Basit, as-Sudais, dan
  lainnya), per ayat atau satu surah. Juga tersedia tombol **Dengarkan** di renungan.

## 3.20.1 — 2026-11-09 — Pelafalan Alkitab

- **Alkitab — Dengarkan lebih enak didengar**: kata "Allah" kini diucapkan "Alah" (bukan "Alloh"), kata kapital
  seperti TUHAN dibaca biasa (tidak dieja), dan aplikasi memilih suara bahasa Indonesia paling natural yang tersedia
  di perangkatmu. Teks yang tampil tetap persis sesuai Alkitab TB.

## 3.20.0 — 2026-11-09 — Alkitab & data API Indonesia

- **Baru di Teduh: Alkitab untuk umat Kristen & Katolik** — Alkitab Terjemahan Baru (© Lembaga Alkitab Indonesia).
  - **66 kitab**, baca per pasal lengkap dengan judul perikop. Pasal yang sudah dibaca ditandai.
  - **Ayat hari ini**, **hari berturut-turut**, **progres menuju tamat Alkitab**, dan **lanjutkan** dari pasal
    terakhir.
  - **Tandai** dan **bagikan** ayat.
  - **Dengarkan**: ayat dibacakan dengan suara bawaan perangkatmu dan ayat yang sedang dibaca disorot.
  - **Firman untuk urusan uangmu**: persembahan & perpuluhan, utang, hidup cukup, rencana & menabung, jangan kuatir,
    bekerja, harta & hati.
  - **Persembahan bulan ini** dihitung dari catatan keuanganmu, dan bisa langsung dicatat.
  - Untuk umat Katolik: kitab-kitab Deuterokanonika belum tersedia.
- **Jadwal sholat resmi Kemenag per kab/kota**: cari dan pilih kab/kotamu (514 kab/kota). Pakai lokasi GPS tetap
  bisa, dihitung di perangkatmu.
- **Tanggal merah ter-update otomatis** mengikuti data terbaru, tanpa menunggu pembaruan aplikasi.

## 3.19.0 — 2026-11-09 — Tanggal merah & jadwal sholat

- **Baru: Tanggal merah** — libur nasional & cuti bersama 2026–2027 sesuai SKB 3 Menteri.
  - Kartu **Libur berikutnya** di Ringkasan (web) dan Beranda (HP): kapan, berapa hari, dan tanda **libur panjang**.
  - Saran keuangan: transfer & bayar tagihan sebelum bank tutup, dan ajakan **menyiapkan anggaran liburan**
    menjelang libur panjang.
  - **Kalender tanggal merah** setahun penuh, lengkap dengan daftar libur panjang.
  - **Transaksi rutin** yang jatuh di tanggal merah atau akhir pekan kini diberi peringatan, beserta hari kerja
    sebelumnya yang paling aman untuk bayar.
- **Baru di Teduh: Jadwal sholat** hari ini dan hitung mundur ke sholat berikutnya (Imsak sampai Isya).
  - Dihitung langsung di perangkatmu dengan metode Kemenag, tanpa koneksi ke layanan lain.
  - Lokasi diambil sekali dari GPS atau pilih kota; hanya disimpan di perangkatmu.

## 3.18.0 — 2026-11-09 — Teduh

- **Baru: Teduh** — ruang tenang untuk hatimu, di tengah urusan uang. Dirancang untuk semua agama yang diakui di
  Indonesia; tahap pertama: **Al-Qur'an lengkap**.
  - Pilih agamamu saat pertama membuka. Pilihan ini **hanya disimpan di perangkatmu**, tidak dikirim ke server.
    Kristen, Katolik, Hindu, Buddha, dan Konghucu segera hadir setelah teks kitab dari sumber resmi berizin siap.
  - **114 surah** dengan teks Arab, terjemahan Kemenag RI, dan catatan kakinya. Cari nama surah atau langsung ke
    ayat (mis. 2:255).
  - **Ayat hari ini**, **hari berturut-turut membaca**, dan **progres menuju khatam**. Ayat tercatat dibaca saat
    kamu membacanya.
  - **Lanjutkan bacaan** dari ayat terakhir, **tandai ayat** favorit, dan **bagikan** ayat.
  - **Ayat untuk urusan uangmu**: rezeki, syukur, sedekah & zakat, utang, tidak boros, tenang saat sulit, harta &
    amanah — lengkap dengan tombol ke fitur keuangan terkait.
  - **Sedekah bulan ini** dihitung dari catatan keuanganmu, dan bisa langsung dicatat.
  - **Murattal per ayat**: ayat yang dibacakan tersorot dan layar ikut bergulir, ulangi ayat 3×/5× untuk hafalan,
    atur kecepatan, dan pilih qari. Audio akan aktif setelah layanannya tersambung.
  - Sumber: teks Al-Qur'an dari Tanzil Project (tanzil.net) dan terjemahan Kementerian Agama RI dari QuranEnc.com,
    tanpa diubah.

## 3.17.0 — 2026-11-09 — Ukuran teks & tampilan lebih ramping

- **Tampilan lebih ramping**: teks dan judul di seluruh aplikasi (web & HP) sedikit diperkecil supaya lebih rapi
  dan lebih banyak isi muat di layar. Judul diperkecil sedikit lebih banyak dari teks biasa.
- **Baru: Ukuran teks Kecil / Sedang / Besar** — atur sesukamu:
  - Web: Pengaturan › **Tampilan** (sebelumnya "Mode gelap").
  - Aplikasi HP: Profil › Preferensi.
  - Berlaku di semua halaman dan tersimpan di perangkat itu. Teks sekecil apa pun tetap terbaca (minimal 9px).

## 3.16.1 — 2026-11-09 — Tombol peta baru & 3D di tab Peta

- **3D kini ada di semua tab Peta Belanja**, bukan hanya Rekap. Di tab Peta, tiap tempat jadi tiang setinggi
  nominal belanjanya. Saat diperbesar sampai level jalan, gedung-gedung tampil 3D.
- **Tombol peta baru** di pojok kanan:
  - **3D** untuk memiringkan peta.
  - **Lapisan kepadatan** untuk melihat area yang paling sering dan paling besar belanjanya.
  - **Lokasiku** untuk melihat posisimu sekarang. Hanya ditampilkan, tidak disimpan.
  - **Kompas** untuk kembali menghadap utara.
- Peta lebih bersih: tombol +/− dan bar keterangan besar diganti satu baris kredit kecil di pojok.

## 3.16.0 — 2026-11-09 — Rekap per wilayah & peta 3D

- **Baru: Rekap** di Peta Belanja: lihat wilayah mana yang paling banyak menghabiskan uangmu.
  - **Wilayah terboros** per periode (30 hari / 3 bulan / 1 tahun), lengkap dengan porsi belanjanya.
  - Peringkat semua wilayah (kecamatan) dengan nominal, jumlah tempat, dan **naik/turun dibanding periode
    sebelumnya**. Wilayah yang baru kamu datangi ikut ditandai.
  - **Radius belanja**: 80% belanjamu terjadi dalam berapa km dari pusat belanjamu.
  - Ketuk wilayah untuk melihat tempat-tempat teratas di sana dan langsung menuju ke wilayahnya di peta.
- **Peta 3D**: tiap wilayah jadi tiang yang tingginya sesuai nominal belanja. Makin tinggi dan makin ungu, makin
  boros. Bisa ganti 2D/3D kapan saja.
- Nama wilayah diambil dari data OpenStreetMap. Kalau kecamatannya belum terdata, wilayah ditampilkan per
  kelurahan.

## 3.15.1 — 2026-11-09 — AI Scan pakai tanggal & rekening dari struk

- **AI Scan & Voice (aplikasi HP) kini memakai tanggal dari struk.** Dulu transaksi selalu tercatat hari ini walau
  struknya dari beberapa hari lalu atau kamu bilang "kemarin". Sekarang tanggalnya terisi otomatis dan bisa diubah
  sebelum disimpan.
- **Rekening yang kamu sebut ikut dipakai** (mis. "pakai GoPay"). Dulu selalu kembali ke rekening pertama.

## 3.15.0 — 2026-11-09 — Jejak & lokasi otomatis

- **Baru: Jejak** di Peta Belanja: lihat perjalanan belanjamu dalam satu hari.
  - Pilih hari, lalu lihat urutan tempat yang kamu datangi lengkap dengan jam, nominal, dan perkiraan jarak serta
    waktu tempuh (jalan kaki atau kendaraan).
  - **Putar ulang perjalanan**: titik berjalan dari tempat ke tempat di peta, garis rute tergambar perlahan, dan
    uang yang terpakai bertambah setiap kali tiba. Bisa dijeda, dihentikan, dan dipercepat 2× atau 4×.
- **Lokasi otomatis saat mencatat** (bisa dinyalakan di 🛡️ Lokasi & privasi):
  - Saat mencatat pengeluaran hari ini, lokasimu diambil sekali dan ditempel ke transaksinya. Kamu bisa
    menghapus atau mengubahnya sebelum menyimpan.
  - Kalau kamu pernah ke tempat itu, namanya langsung disarankan.
  - Hanya dipakai kalau sinyal lokasi cukup akurat. Tidak ada pelacakan di latar belakang.
  - Berlaku di Catat transaksi (web), aplikasi HP, Input Cepat, dan AI Scan/Voice.
- **Zona privat Rumah & Kantor** dengan radius 100/200/500 m:
  - Di dalam zona, lokasi otomatis tidak menyimpan titik apa pun.
  - Titik zona hanya tersimpan di perangkatmu, tidak pernah dikirim ke server.
  - Ada tombol untuk menghapus lokasi lama yang terlanjur tersimpan di dalam zona.
- **Struk dibaca alamatnya**: saat scan struk, nama dan alamat toko dibaca AI lalu ditandai di peta (kalau lokasi
  otomatis tidak dipakai).
- **Hapus semua lokasiku**: satu tombol untuk menghapus semua lokasi. Transaksinya tetap utuh.
- Perbaikan: pin di Peta Belanja kadang tergeser dari titik sebenarnya kalau tempatnya banyak.

## 3.14.0 — 2026-11-09 — Peta Belanja

- **Baru: Peta Belanja** — lihat ke mana uangmu dibelanjakan, langsung di peta:
  - Setiap tempat jadi **pin dengan emoji kategori**, jumlah kunjungan, dan total belanjanya; ketuk pin untuk melihat
    semua transaksimu di tempat itu.
  - **Ringkasan per periode** (30 hari / 3 bulan / 1 tahun): total belanja, jumlah tempat, kunjungan, dan tempat baru.
  - **Tempat langgananmu**: tempat yang paling sering kamu datangi.
  - Cari tempat atau saring per kategori.
- **Tandai lokasi transaksi** dengan tiga cara: pakai lokasimu sekarang, cari nama tempat, atau geser peta ke pinnya.
  - Saat mencatat pengeluaran ada tombol **📍 Tandai lokasi di sini**.
  - Di Peta Belanja ada daftar **Lengkapi lokasi** untuk pengeluaran 30 hari terakhir yang belum punya tempat.
- **Privasi**: lokasi hanya disimpan saat kamu menandainya sendiri. Leosiqra tidak melacak posisimu. Lokasi ikut
  terhapus saat transaksinya dihapus.

## 3.13.0 — 2026-11-09 — Rapor Keuangan

- **Cek Keuangan kini menjadi Rapor Keuangan**:
  - **Nilai 0–100 dan huruf A–E** dari tujuh indikator: arus kas, menabung rutin, dana darurat, cicilan, utang
    dibanding aset, harta yang bertumbuh, dan kebiasaan mencatat — lengkap dengan naik/turun dari bulan lalu.
  - **Langsung bisa dinilai** tanpa menunggu sebulan penuh: kalau belum ada bulan penuh, nilai dihitung sebagai
    perkiraan dari bulan berjalan.
  - Setiap indikator bisa dibuka untuk melihat **rumus dengan angka aslimu**, kenapa penting, dan cara memperbaikinya.
  - **Grafik masuk vs keluar 6 bulan**.
  - **Simulasi "Bagaimana kalau…"**: geser pangkas pengeluaran / tambahan pemasukan, lihat nilai baru, sisa per bulan,
    dan berapa bulan lagi dana darurat 3× tercapai.
  - **Rencana perbaikan** berurutan dari yang paling berdampak, langsung ke fitur yang tepat (Kanvas, Transaksi
    rutin, Investasiku).
- Halaman Fitur & menu menampilkan nilai rapormu (mis. "Nilai 72 · B sehat").

## 3.12.3 — 2026-11-08 — Fitur lainnya + label PRO

- Menu samping kini memuat **6 fitur** (sampai Ladangku), lalu tombol **Fitur lainnya** untuk sisanya.
- Halaman **Fitur lainnya** hanya berisi fitur yang belum ada di menu samping, jadi tidak ada yang dobel; kolomnya
  menyesuaikan isi supaya tetap rapi.
- Label **PRO** untuk akun Gratis pada fitur yang jatahnya lebih besar di paket PRO: AI Leo (50 chat/hari), Sehatku
  (analisis makanan 10×/hari), Cerita Hari Ini (10 ilustrasi AI/bulan), Dompet Bersama (5 dompet, 10 anggota), dan
  Ladangku (5 akun tim). Fiturnya tetap bisa dipakai dengan akun Gratis.

## 3.12.2 — 2026-11-08 — Semua fitur lebih rapi

- **Menu samping lebih ringkas**: hanya 5 fitur teratas (plus fitur yang sedang dibuka); sisanya lewat tombol
  **Semua fitur** yang menunjukkan berapa fitur lainnya.
- Halaman **Semua fitur** dirapikan: hanya tombol fitur, dikelompokkan dalam kolom yang tertata dengan urutan tetap,
  lengkap dengan status singkat tiap fitur. Tanpa sakelar on/off dan tanpa animasi yang mengganggu.
- Cari fitur tetap bisa dari mana saja dengan **Ctrl + K**.

## 3.12.1 — 2026-11-08 — Atur fitur pakai tampilan baru

- **Atur fitur** di menu samping kini membuka halaman Semua fitur yang baru langsung dalam mode Atur: sakelar
  tampil/sembunyi per fitur, dikelompokkan per tujuan, lengkap dengan status tiap fitur.
- Pop-up Pengaturan → Fitur yang lama diberi tombol ke tampilan baru.

## 3.12.0 — 2026-11-08 — Semua Fitur yang hidup

- Halaman **Semua fitur** dirombak total:
  - **Status langsung di tiap fitur** dari datamu sendiri — Kekayaan "Bersih Rp…", Kanvas "3 kanvas · Beli Rumah",
    Cek Keuangan "4 dari 5 aman", Langganan per bulan, transaksi rutin berikutnya, catatan hari ini, rantai Fokus.
  - **Untukmu hari ini** bersama Leo: saran yang paling berguna sekarang (mis. dana darurat masih tipis, lanjutkan
    kanvas, catat hari ini).
  - **Fitur kamu** tampil sebagai kartu besar dengan grafik mini dan cincin progres.
  - Fitur dikelompokkan **per tujuan**: Catat & pantau, Tumbuhkan harta, Rencanakan, Sehat & tenang, Usaha, Leo,
    Bantuan — kini semua fitur tampil, termasuk yang belum dipasang di menu.
  - Lencana **Baru** untuk fitur terbaru dan ajakan **Coba** untuk fitur yang belum pernah kamu buka.
  - **Atur menu** langsung di halaman: sakelar tampil/sembunyi per fitur.
- **Cari fitur dari mana saja**: tekan **Ctrl + K** (⌘ + K di Mac) di web, ketik, lalu Enter.
- Aplikasi HP: halaman **Lainnya** kini punya "Untukmu hari ini", kolom cari, status singkat, dan lencana Baru.

## 3.11.1 — 2026-11-08 — Perbaikan Kanvas

- Diagram **Dari catatanmu** di Kanvas kembali tampil (sebelumnya kosong di 3.11.0).
- Tab kanvas dibuat lebih ringkas dan tidak terpotong lagi; tab yang aktif kini terlihat jelas.
- Tombol periode dan navigasi bab tidak lagi menutupi bagian atas diagram saat "pas layar".
- Di web, saat menjawab kartu Kanvas **sidebar meluncur keluar dan digantikan panel jawaban**; setelah panel ditutup
  (✕ atau tombol Esc) sidebar kembali. Isi panel lebih ringkas dan keyboard tidak langsung muncul.
- Bab yang hanya berisi hitungan (mis. Hitungan KPR) kini ikut dihitung selesai, sehingga kartu akhir bisa terbuka.

## 3.11.0 — 2026-11-08 — Kanvas versi 2 + Cek Keuangan

- **Kanvas dirombak**: semua kanvas kini ada di satu layar dengan tab (Dari catatanmu · kanvasmu · + Kanvas baru),
  langsung di dalam menu web. Tiap bab punya warna sendiri, kartu ringkas yang tinggal diketuk, dan panel jawab
  bersama Leo: pilih jawaban, "Lewati dulu", atau "Batalkan jawabanku". Setelah menjawab, otomatis lanjut ke kartu
  berikutnya.
- **Navigasi bab** di atas papan: ketuk nomor bab untuk meluncur ke sana, dan lihat bab mana yang sudah selesai.
- **Persiapan Nikah 7 bab**: Pendapatan, Keuangan bersama, Tanggungan & rumah, Pengeluaran, Aset, Pajak & pra-nikah,
  Utang & cicilan — diakhiri tabel **Arus Kas Keluarga** dan **Neraca Keluarga** yang terisi dari catatanmu, lalu
  kartu **Rencana keluarga** berisi langkah berikutnya yang muncul dari jawabanmu.
- Semua papan lain (Dana Darurat, KPR, Pensiun, Pendidikan, Lunas Utang, Usaha) ikut memakai tampilan baru.
- Fitur baru **Cek Keuangan**: periksa menabung rutin, dana darurat, utang dibanding aset, cicilan dibanding
  pemasukan, dan harta bersih — dengan status Aman/Waspada dan saran perbaikannya.
- Catatan: isian papan Persiapan Nikah dari versi 3.10.0 tidak terbawa karena pertanyaannya diganti.

## 3.10.0 — 2026-11-08 — Kanvas: rencanakan keuangan di papan bebas

- Fitur baru **Kanvas** (menu Fitur di web, grid Lainnya di aplikasi HP): papan bebas yang bisa digeser,
  di-zoom (cubit di HP, Ctrl+scroll di komputer), dan disusun ulang dengan tombol **Rapikan**.
- **Arus Uangku**: diagram dari catatanmu sendiri — uang masuk dari mana, lewat rekening mana, habis ke kategori
  apa. Pilih bulan ini, bulan lalu, atau 3 bulan. Transfer, beli investasi & utang-piutang tidak dihitung.
- **7 papan rencana siap pakai**: Persiapan Nikah, Dana Darurat, Beli Rumah (KPR), Pensiun, Dana Pendidikan Anak,
  Lunas Utang, dan Mulai Usaha — plus Kanvas kosong. Tiap papan berisi bab-bab dengan angka dari catatanmu,
  pertanyaan untuk dijawab, hitungan otomatis (cicilan KPR, target dana darurat, dana pensiun, titik impas, dll.),
  daftar cek (izin OJK, penjaminan LPS, legalitas rumah), tugas, serta tabel Neraca & Arus Kas Keluarga.
- Tambah **catatan tempel** berwarna di mana saja. Jawabanmu tersimpan di akun, jadi bisa dilanjutkan dari HP atau
  komputer.

## 3.9.0 — 2026-11-08 — Sehatku makin lengkap

- **Pajak Center** kini punya rekap **Kesehatan & Asuransi** setahun: total biaya kesehatan per jenis, premi,
  klaim yang cair, dan daftar polis — lengkap dengan penjelasan mana yang masuk SPT (polis bernilai tunai di daftar
  harta) dan bahwa biaya berobat tidak mengurangi pajak.
- **Pengingat klaim macet**: klaim asuransi yang sudah 14 hari "diajukan" tanpa kabar dikirimi notifikasi untuk
  menghubungi asuransi, dan diberi tanda "Belum ada kabar N hari" di layar Asuransi.
- **Cek kesehatan dengan angka**: catat tensi, gula darah, berat/tinggi/lingkar perut, dan kolesterol, lalu lihat
  grafik trennya dari waktu ke waktu. IMT dihitung otomatis dengan klasifikasi Kemenkes.
- **Stikerku bulan lalu**: pilihan baru "Bln lalu" untuk membagikan rekap bulan sebelumnya. Notifikasi rekap
  tanggal 1 kini langsung membuka stikernya (kalau Stikerku menyala).

## 3.8.0 — 2026-11-08 — Stikerku: fitur stiker sendiri, 1 layar + stiker Struk

- **Stikerku** kini fitur sendiri (menu Fitur di web, grid Lainnya di aplikasi HP), tidak lagi
  tab di Cerita Hari Ini. Dari Cerita tetap ada pintasan di menu bawah.
- Tampilan satu layar: halaman tidak menggulir — kanvas & pengaturan diam, hanya daftar stiker yang
  digeser (di HP satu baris ke samping, di layar lebar ke bawah). Tablet mendatar memakai tampilan
  kanvas kiri + panel kanan.
- Stiker baru **Struk**: struk kertas bergerigi berisi daftar belanja, total, jumlah transaksi,
  kategori terbanyak, barcode, dan cap "TERCATAT" bergambar Leo. Total 28 stiker.

## 3.7.0 — 2026-11-08 — Stiker cerita: bagikan angka keuanganmu

- Tab baru **Stiker** di Cerita Hari Ini (web & aplikasi HP): pilih foto hari ini dari kamera atau
  galeri (atau latar warna), tempel stiker angka keuanganmu, lalu bagikan ke Story atau simpan.
- 27 stiker dalam 5 kelompok — Angka (angka besar, neon, papan skor, tiket, kalender sobek,
  koran Harian Leo), Grafik (batang, donat kategori, podium, speedometer, hari tanpa belanja),
  Leo (Leo bilang, Leo pegang papan, cap Leosiqra, meteran mood, polaroid), Gaya (nota warung,
  chat dari Leo, boarding pass, HUD game, kartu member, sticky note) dan Label.
- Stiker bisa digeser, diputar & diperbesar; rentang Hari ini / Minggu ini / Bulan ini; ukuran
  Story 9:16 atau Post 4:5 (gambar 1080 px); "Sembunyikan nominal" untuk hanya menampilkan
  jumlah & persen.
- Angka sama dengan Ringkasan: beli investasi & transfer tidak dihitung sebagai pengeluaran.
- Gambar dibuat di perangkatmu; foto tidak diunggah ke server.

## 3.6.6 — 2026-11-08 — Pengingat Sehatku lebih andal

- Pengingat cek kesehatan tahunan dan premi asuransi tetap terkirim walau banyak pengguna jatuh
  tempo di hari yang sama; yang belum kebagian hari ini diingatkan besok.
- Beberapa premi yang jatuh tempo bersamaan digabung jadi satu notifikasi.
- Cek kesehatan bertanggal 29 Februari kini ikut diingatkan setahun kemudian.
- Klaim asuransi tidak bisa dicatat cair dengan nominal Rp0; bayar premi dari dua perangkat
  sekaligus tidak lagi membuat jadwal jatuh tempo meleset.

## 3.6.5 — 2026-11-08 — Perbaikan uang & biaya AI

- Hasil jual barang tidak lagi tercatat dua kali: menjual lewat Barangku otomatis menutup
  iklannya di Ladangku, dan tombol "Laku" menolak barang yang sudah terjual (sebelumnya saldo &
  pemasukan bisa bertambah dua kali lipat).
- Jatah AI harian (scan struk, Makanku) tetap terpakai kalau AI sudah membaca tapi hasilnya
  "bukan struk/makanan"; kalau layanan AI sedang gangguan, jatah tetap dikembalikan.
- Ilustrasi AI Cerita: jatah PRO hanya untuk PRO yang masih aktif.
- Pesan galat ilustrasi Cerita tidak lagi menampilkan detail teknis; periode polis asuransi
  divalidasi lebih ketat; foto Makanku yang terlalu besar ditolak lebih awal.

## 3.6.4 — 2026-11-08 — Pilih rekening & kategori lebih rapi

- **Pilih rekening** di form Catat transaksi kini berupa daftar dengan logo bank/e-wallet dan sisa saldonya
  (kartu kredit menampilkan sisa limit). Rekening pertama langsung terpilih, dan pilihan "Tanpa rekening" dihapus
  supaya saldo selalu ikut tercatat.
- **Pilih kategori** lebih rapi: ada ikon tiap kategori, sub kategori dipilih langsung dari daftar.
- Perbaikan: daftar kategori kadang kosong saat form dibuka tepat setelah halaman dimuat.

## 3.6.3 — 2026-11-08 — Form catat transaksi lebih ringkas

- Form **Catat transaksi** dibuat lebih ringkas dan rapi: ukurannya lebih kecil, tulisan & tombol tidak kebesaran,
  dan semua isian muat satu layar tanpa perlu scroll — di komputer maupun HP.

## 3.6.2 — 2026-11-08 — Tombol & form catat transaksi baru

- Tombol **Catat transaksi** di menu samping tampil baru: gelap dengan ikon oranye khas Leo (shortcut **N** tetap jalan).
- Form transaksi dirombak: nominal besar di atas, pilih Pemasukan/Pengeluaran sekali ketuk, tanggal cepat
  **Hari ini / Kemarin**, rekening tinggal pilih kartunya, dan tombol simpan langsung menampilkan jumlahnya.
  Detail cicilan dilipat supaya form lebih ringkas. Di HP, form muncul dari bawah.

## 3.6.1 — 2026-11-08 — Nama Leosiqra beranimasi

- Nama **Leosiqra** di menu samping kini beranimasi: hurufnya muncul satu per satu, kilau warna lewat sesekali, dan
  bergelombang saat disorot. Mati otomatis kalau perangkatmu memakai pengaturan "kurangi gerakan".

## 3.6.0 — 2026-11-07 — Sehatku › Cek

- Tab **Cek** di Sehatku:
  - **Rapor cek tahunanmu** — berapa cek rutin yang masih berlaku, mana yang belum pernah atau sudah lewat setahun.
  - **Cek rutin** sesuai usia & jenis kelaminmu, mengikuti isi paket Cek Kesehatan Gratis (CKG) dari petunjuk teknis
    resmi Kemenkes 2026: tekanan darah, gula darah, status gizi, TBC, kanker (sesuai usia), mata, telinga, gigi, jiwa,
    hepatitis, dan lainnya. Catat tanggal, tempat, hasil, dan biayanya — biaya otomatis masuk ke biaya kesehatan.
  - **Pengingat** seminggu sebelum genap setahun dari cek terakhir.
  - **Cek Kesehatan Gratis**: cara daftar (SATUSEHAT Mobile / WA Chatbot Kemenkes), persiapan, dan yang perlu dibawa.
  - **Kartu vaksinku** — catat dosis vaksin dewasa yang sudah kamu terima.

## 3.5.1 — 2026-11-07 — Leo beda di tiap tab Sehatku

- Sehatku punya tiga Leo berbeda, masing-masing dengan materi & pertanyaan sendiri: **Leo si Koki** (Makan),
  **Leo si Pelindung** berperisai biru (Asuransi: polis, premi, klaim), dan **Leo si Dokter** dengan stetoskop (Cek:
  cek kesehatan rutin). Obrolan dengan Leo terpisah per tab.

## 3.5.0 — 2026-11-07 — Sehatku › Asuransi

- Tab **Asuransi** di Sehatku:
  - **Biaya kesehatan tahun ini** — total & grafik per bulan dari transaksi kategori Kesehatan, rincian obat/dokter/
    RS/lab/premi, dan tombol **Catat biaya kesehatan** langsung dari halaman ini.
  - **Polisku** — kartu asuransi bergaya kartu fisik (warna & logo perusahaan) yang bisa digeser. Simpan BPJS, asuransi swasta, atau dari kantor: premi, periode, jatuh tempo, uang pertanggungan,
    nomor polis (hanya kamu yang lihat), plus catatan pribadi (agen, cara klaim, RS langganan). Pengingat H-3 & H-1
    sebelum premi jatuh tempo. **Bayar premi** mencatat pengeluaran dan memajukan jatuh tempo otomatis.
  - **Klaim** — lacak reimburse Diajukan → Disetujui → Cair; saat cair, uangnya langsung tercatat sebagai pemasukan.
  - **Kenali asuransinya** — grid logo 23 perusahaan asuransi + BPJS (logo resmi dari situs masing-masing, inisial bila
    belum tersedia): call center, WhatsApp, email, jam layanan, tautan cara klaim
    & RS rekanan yang dibaca dari situs resminya (dengan tanggal baca), iuran BPJS Kesehatan, tombol **Ini asuransiku**.
- Leo si Perawat di tab Asuransi: materi singkat & tanya-jawab soal asuransi dan biaya berobat.

## 3.4.0 — 2026-11-07 — Analisis makanan dari ketikan & bayar koin

- Sehatku › Makan: Leo kini juga bisa menghitung kalori, protein, karbohidrat, dan lemak **dari ketikan** — tulis
  menunya (mis. "nasi goreng telur + es teh manis") lalu tekan **Hitung pakai Leo**. Catatan lama juga bisa dihitung
  ulang.
- Analisis makanan (foto atau ketikan) gratis 1× per hari (PRO 10×). Setelah itu 200 koin per analisis; kalau
  analisisnya gagal, jatah atau koinnya otomatis dikembalikan.

## 3.3.1 — 2026-11-07 — Makanku jadi Sehatku, layar penuh

- Makanku kini jadi tab **Makan** di fitur baru **Sehatku** — layar penuh seperti Ladangku, dengan menu
  melayang di bawah. Tab Asuransi dan Cek sudah terlihat dan segera hadir. Alamat lama otomatis dialihkan.

## 3.3.0 — 2026-11-07 — Makanku & Leo di tiap fitur

- Fitur baru **Makanku**: foto piringmu, Leo mengenali menunya lalu menaksir kalori, protein, karbohidrat, dan
  lemak, plus skor keseimbangan gizi dan satu tips kecil. Harga (perkiraan Leo, bisa diubah) bisa langsung dicatat
  sebagai pengeluaran Makanan & Minuman dari rekening pilihanmu. Ada lingkaran kalori vs target harian, grafik
  Minggu ini, total belanja makan, dan hari beruntun. Bisa juga catat manual tanpa foto. Analisis foto: FREE 3×,
  PRO 30× per hari.
- **Leo di tiap fitur:** tombol Leo di Makanku, Cerita Hari Ini, Fokus, Ladangku, dan Investasiku kini membuka
  popup — Leo dengan gaya berbeda per halaman, materi singkat, pertanyaan yang pas, dan obrolan langsung di
  halaman itu tanpa pindah ke AI Leo.

## 3.2.0 — 2026-11-07 — Halaman Riwayat versi

- Halaman baru **Riwayat versi**: semua versi Leosiqra dari 1.0.0 sampai sekarang dalam satu timeline,
  dikelompokkan per generasi, lengkap dengan apa yang baru di tiap versi. Buka dari Pengaturan › Riwayat versi
  (web) atau ketuk nomor versi di Profil (app HP).
- Catatan rilis semua versi lama dirapikan supaya enak dibaca.

## 3.1.3 — 2026-11-07 — Catatan stok tim lebih aman

- Usahaku › Stok: akun tim hanya bisa membatalkan catatan stok yang benar-benar dibuat akunnya sendiri.
  Dulu dicocokkan dari nama, jadi akun tim baru yang namanya sama bisa membatalkan catatan akun tim lama.

## 3.1.2 — 2026-11-07 — Pesan jelas saat rekening belum dipilih

- Mencatat transaksi tanpa memilih rekening kini ditolak dengan pesan jelas ("Rekening wajib dipilih."),
  bukan "Terjadi kesalahan pada server.".

## 3.1.1 — 2026-11-07 — Perapian kode & perbaikan kecil

- Nomor versi & build tampil di Pengaturan dan Profil app HP (`v3.1.1 · build N`).
- Mencatat transaksi tanpa kategori kini ditolak dengan pesan jelas ("Kategori wajib dipilih."),
  bukan "Terjadi kesalahan pada server.".
- Di balik layar: seluruh kode dirapikan (format seragam, komentar yang tidak perlu dibuang).
  Tampilan dan perilaku aplikasi tidak berubah — sudah dibandingkan halaman per halaman.

## 3.1.0 — 2026-11-07 — Usahaku, Koin, Cerita, Fokus & banyak lagi

- **Usahaku:** kasir untuk semua jenis usaha (katalog berkategori, struk, data pembeli), stok bahan & resep,
  akun tim kasir dengan login sendiri, sambungkan website (penjualan tercatat otomatis), update harga manual
  atau dari website, logo & gambar kategori, tampilan kasir bisa diatur — termasuk lewat AI milikmu.
- **Ladangku:** jual barang nganggur (taksir harga + tulis iklan), Tagih (ingatkan lewat WA, Patungan, Nyicil).
- **Koin Leo:** satu jenis koin yang bisa dibeli, ditukar PRO atau fitur AI; kuota AI harian FREE vs PRO;
  halaman pembayaran lebih rapi.
- **Fitur baru:** Cerita Hari Ini (jurnal dengan mood, foto, ilustrasi AI, dan kalender), Fokus bareng Leo
  (timer fokus, musik, latihan napas), Koleksiku (kartu Pokémon, inventaris Steam CS2), Barangku (barang milik
  + garansi), Langgananku (pantau langganan + Radar).
- **Keuangan:** Skor Kesehatan Finansial, jatuh tempo hutang/piutang + pengingat H-3 & H-1, pengingat anggaran
  & tagihan rutin, pengingat sebelum masa PRO/coba habis.
- **App HP:** tag transaksi, tabungan bergaya web, login tidak perlu diulang, beli/jual investasi & transfer
  tidak lagi dihitung pemasukan/pengeluaran.
- Mode gelap untuk lebih banyak halaman web; perbaikan keamanan pengingat & foto barang.

## 3.0.2 — 2026-11-03 — APK Android pertama

- APK Android resmi pertama, bisa diunduh dari GitHub Releases.

## 3.0.1 — 2026-10-27 — Menu Profil baru

- Menu Profil baru; nomor versi mulai tampil di aplikasi.
- Sudah hadir di era ini: Koin & Referral, Kotak Masuk dari Gmail (usulan transaksi otomatis), Impor dari
  PDF/Excel/CSV/tangkapan layar, coba tanpa akun (`/mulai`), kartu kredit tampil seperti kartu fisik,
  sambungkan ke Claude/ChatGPT (MCP), Dompet Bersama, Insight Mingguan AI, laporan bulanan lewat email.

## 3.0.0 — 2026-09-27 — Desain ulang total

- Tampilan web, navigasi, dan halaman transaksi didesain ulang; landing page, login, kontak, privasi & syarat
  ikut tampilan baru; animasi halus di seluruh aplikasi.
- Aplikasi terpasang (PWA) membuka tampilan HP; Transaksi, Transfer, Anggaran, Berulang, Investasi di app HP.
- Input Cepat pintar: ketik bebas, suara, scan struk, favorit, urungkan.
- Keamanan: 2FA wajib setelah login Google, pembayaran PRO tahan manipulasi.
- AI Leosiqra: bahasa santai, konteks lebih pintar, tampilan chat baru.
- APK Android bertanda tangan untuk Google Play.

## 2.4.0 — 2026-08-09 — Aplikasi HP

- Aplikasi Android/iOS dengan tampilan khusus HP: splash screen, sembunyikan saldo, keypad tambah transaksi,
  mode gelap, tombol kembali Android.

## 2.3.0 — 2026-07-29 — Otomatisasi & impor

- Transaksi berulang benar-benar dijalankan (bukan cuma pengingat); tabungan target otomatis.
- Impor mutasi bank/e-wallet dari CSV dan e-statement PDF BCA.
- AI Leosiqra memberi insight sendiri (pengeluaran tak biasa, laju anggaran, tren bulanan) dan bisa mencari
  info terkini.

## 2.2.0 — 2026-07-22 — Input Cepat & PWA

- Input Cepat dengan splash screen, juga untuk Android; Leosiqra bisa dipasang seperti aplikasi (PWA).
- Logo baru, login dengan username, AI lebih paham data kamu, tab di halaman profil.
- Pemilih mata uang dunia, logo otomatis untuk bank/investasi, sisa limit kartu kredit, Reset Semua Data.

## 2.1.0 — 2026-07-14 — Keamanan & login Google

- Audit keamanan menyeluruh; login & daftar dengan Google.
- Dashboard bulanan/tahunan, Investasi (Saham/Deposito/Lainnya), Pajak Center, dan Data Pasar dibenahi dan
  dipercantik; perbaikan transaksi dobel.

## 2.0.0 — 2026-04-22 — Pindah ke Cloudflare

- Seluruh aplikasi pindah dari Firebase ke Cloudflare dengan sistem login sendiri — lebih cepat dan lebih
  terkendali.

## 1.0.0 — 2026-04-16 — Aplikasi pertama

- Leosiqra lahir: pencatat keuangan pribadi pertama (berbasis Firebase).
