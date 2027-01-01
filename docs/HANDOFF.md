# Serah terima antar-session

Catatan bersama untuk semua session Claude Code (dua akun memakai repo yang
sama, tidak ada ingatan yang terbagi selain file ini dan riwayat git).
**Baca di awal session, perbarui di akhir session, commit & push.**

Terakhir diperbarui: 2026-12-28 (web live 4.83.0; aplikasi 1.4.1)

## Siapa sedang kerja

| Akun | Status | Branch | Area |
|---|---|---|---|
| — | — | — | (akun B selesai; main = live 4.45.0) |

Isi baris ini saat mulai (mis. "akun B · aktif · claude/xyz · Worker inbox"),
kosongkan lagi saat selesai. Kalau ada akun lain tercatat aktif di area yang
sama, jangan ubah file yang sama — tanya Bos dulu.

## Menunggu

- **2027-01-01 — 4.90.0 (web + Worker), di-"gas" Bos 1 Jan (PR 149): uang tunai tim sama dengan saldo Kas selama timnya satu orang, dan tombol Catat pengeluaran di menu Kas usaha pinjaman (diminta Bos).** Tanpa SQL, native tidak berubah. Branch `claude/project-thread-qpuwai`. Tanpa catatan di CHANGELOG karena usaha pinjaman tidak boleh disebut di sana.
  Saat anggota kedua masuk, `kunciSetoranSolo` (`usaha/pinjaman-setoran.ts`) menyimpan saldo Kas saat itu sebagai titik awal orang pertama, lalu hitungan per orang jalan lagi. Angka pinjaman dan saldo kas tidak berubah.
- **2027-01-01 — 4.89.0 (web + Worker), di-"gas" Bos 1 Jan (PR 148): poin anggota dipotong kalau telat dan bisa minus, plus catatan beli hadiah (diminta Bos).** Tanpa SQL, native tidak berubah. Branch `claude/project-thread-yrqlm3`. Tanpa catatan di CHANGELOG karena usaha pinjaman tidak boleh disebut di sana.
  -20 poin per angsuran atau bunga yang telat, berlaku juga untuk riwayat lama. Endpoint baru `POST pinjaman/hadiah` (pemilik saja). Sisa pinjaman, angsuran, dan denda tidak berubah.
- **2026-12-30 — 4.88.0 (web saja), di-"gas" Bos 30 Des (PR 147): halaman kenalan Olahragaku, Usahaku, dan Input Cepat di `/layanan/…` plus pop-up di halaman depan aplikasi, dengan animasi cara pasang dan penjelasan PWA (diminta Bos).** Tanpa SQL, Worker dan native tidak berubah. Branch `claude/project-thread-ncz286`.
  Isi di `lib/bahasa/layanan.ts`, tampilan di `components/layanan/`. Usahaku tidak punya PWA sendiri, jadi yang dipasang di sana aplikasi Tim (`/tim`). `/tim?install=1` sekarang langsung membuka panduan pasang.
  Belum: HP asli, dan bahasa Mandarin belum dibaca penutur asli.
- **2026-12-30 — 4.87.0 (web saja), di-"gas" Bos 30 Des (PR 146): banner halaman depan aplikasi pakai gambar Bos, judul dan artikel baru, tampilan HP dan tablet dibedakan (diminta Bos).** Tanpa SQL, Worker dan native tidak berubah. Branch `claude/project-thread-8y6u82`.
  Kode di `BerandaDepan.tsx`, artikel di `lib/bahasa/artikelDepan.ts`. Gambar tablet dibuat dari gambar HP dengan melebarkan latarnya.
  Belum: HP dan tablet asli, dan bahasa Mandarin belum dibaca penutur asli.
- **2026-12-30 — 4.86.0 (web + Worker, panel admin), di-"gas" Bos 30 Des (PR 145): Pengaturan, AI & Saldo, dan Alarm Keamanan minta PIN setiap kali dibuka (diminta Bos).** Tanpa SQL, native tidak berubah. Branch `claude/project-thread-p0fhww`. Tanpa catatan di CHANGELOG karena hanya untuk admin.
  Penjagaannya di server (`keamanan/pintu-pin.ts`) dan layar PIN di `components/admin/PintuPin.tsx`. Keterangan PIN di halaman Alarm dihapus. PIN pertama dibuat di layar PIN itu.
- **2026-12-30 — 4.85.0 (Worker + panel admin), LIVE 30 Des 04.31 WIB (PR 144): masa berlaku token Cloudflare dan PIN di Alarm Keamanan (diminta Bos).** Tanpa SQL, native tidak berubah. Branch `claude/project-thread-p0fhww`. Tanpa catatan di CHANGELOG karena hanya untuk admin.
  Tanggal habis token tampil dan diingatkan ke Discord 7 hari dan 1 hari sebelumnya, juga saat habis. Kunci disembunyikan sesudah tersambung dan hanya terbuka dengan PIN. PIN pertama dibuat di web dengan kode email, menggantinya hanya dari tombol Discord oleh pemilik server. Ada tombol "Ganti secret" untuk webhook GitHub.
  Belum: token Cloudflare asli, tombol dan jendela PIN di Discord sungguhan.
- **2026-12-30 — 4.84.0 (Worker + panel admin), LIVE 30 Des 03.33 WIB (PR 143): alarm keamanan ke Discord #peringatan (diminta Bos).** Tanpa SQL, native tidak berubah. Branch `claude/project-thread-p0fhww`. Tanpa catatan di CHANGELOG karena hanya untuk admin.
  Durable Object baru `AlarmKeamanan` (migrasi `v2` di `wrangler.toml`, jalan otomatis saat deploy). Sesudah live, Bos menyambungkan Cloudflare, webhook GitHub, dan penerusan Gmail di `/admin/alarm`.
  Belum: kiriman asli dari GitHub, Gmail, dan token Cloudflare asli, karena baru bisa sesudah live.
- **2026-12-29 — 4.83.2 (web) + Aplikasi 1.4.2 (native), menunggu "gas": Real-time dan Percakapan mati otomatis di izin notifikasi (diminta Bos).** Tanpa SQL, Worker tidak berubah. Branch `claude/project-thread-rc93rg`. 4.83.1 dipakai PR 141.
  Manifest: `default_filter_types` dan `disabled_filter_types`. Aplikasi terlarang juga didaftarkan ke Android lewat `migrateNotificationFilter`. Langkah "Setelan terbatas" ada di `NotifBankPanel.tsx`.
  Belum: HP Samsung asli.
- **2026-12-29 — 4.83.1 (web saja), menunggu "gas": kotak Masuk/Keluar/Net di Transaksi HP berlatar putih supaya kebaca di semua tema (foto Bos, tema oranye).** Tanpa SQL, Worker dan native tidak berubah. Branch `claude/project-thread-rws2df`.
  Warna hijau/merah jangan dipasang langsung di atas pita tema. Pakai `text-masuk`/`text-keluar` di atas latar putih. Belum: HP asli.
- **2026-12-29 — 4.83.0 (web saja), di-"gas" Bos 29 Des (PR 139): info tanggal merah jadi artikel kecil.** Tanpa SQL, Worker dan native tidak berubah. Branch `claude/project-thread-168s68`.
  Kode di `src/components/libur/`, isi artikel 16 hari libur di `src/lib/bahasa/artikelLibur.ts` (id/en/zh). Kalender lengkap tetap ada di tombol "Kalender setahun".
  Belum: HP asli, dan bahasa Mandarin belum dibaca penutur asli.
- **2026-12-29 — 4.82.0 (web + Worker), di-"gas" Bos 29 Des (PR 138): permintaan masuk langsung muncul di HP, pindah HP lebih cepat.** Tanpa SQL, native tidak berubah. Branch `claude/project-thread-3o6tk5`.
  Penyebab: `KunciAplikasi` ada di layout paling luar dan hanya menanyakan akun sekali saat aplikasi dibuka, sedangkan sesudah login halamannya cuma berpindah. Jadi permintaan masuk dan kunci aplikasi baru aktif setelah aplikasi ditutup. Sekarang login mengabari lewat `kabarkanMasuk()`.
  Belum: HP asli (notifikasi di atas layar dan pindah HP sungguhan).
- **2026-12-29 — 4.81.0 (web saja), di-"gas" Bos 29 Des (PR 137): Beranda HP menampilkan uang masuk dan keluar hari ini, hijau/merah Transaksi lebih terang (diminta Bos).** Tanpa SQL, Worker dan native tidak berubah. Branch `claude/project-thread-rws2df`.
  Angka harian di `BalanceCard.tsx`, total saldo tetap. Warna nominal `/app` sekarang `text-masuk` dan `text-keluar` di `globals.css`. 4.80.0 dipakai branch `claude/project-thread-rc93rg`.
  Total saldo membuka `KartuRekeningSheet` (memakai `CardFace` yang sama dengan kartu kredit, warna bank di `lib/warnaBank.ts`), Masuk/Keluar membuka `HariIniSheet`.
  Belum: dicoba di HP asli, dan logo bank di kartu (berkasnya baru diunduh saat deploy).
- **2026-12-29 — 4.80.1 (web saja), di-"gas" Bos 29 Des (PR 140): Leo duduk di tepi bawah kartu Ringkasan, dan komentarnya soal rata-rata harian dibetulkan.** Tanpa SQL, Worker dan native tidak berubah. Branch `claude/project-thread-puwq5n`.
  Gambar dari Bos: `hari/tahunbaru` diganti, `hari/isra` baru (tampil 3 sampai 7 Januari 2027). Emoji musim disembunyikan kalau gambar hari rayanya ada.
  Teruji: layar dengan data tiruan di lebar 390 sampai 1440. Belum: akun sungguhan.
- **2026-12-29 — 4.80.0 (web + Worker) + Aplikasi 1.4.1 (native), LIVE 29 Des (PR 136): SMS dan OTP diblokir, notifikasi dan email bank opsional (diminta Bos).** Tanpa SQL. Branch `claude/project-thread-rc93rg`.
  `AplikasiTerlarang.java` memblokir aplikasi SMS/telepon/chat/email/pembuat kode di daftar, saat menyimpan pilihan, dan sebelum isi notifikasi dibuka. APK lama ikut dilindungi dari web (`lib/kodeRahasia.ts`). Pintasan iPhone "SMS bank" dihapus karena bertentangan dengan janji "SMS tidak dibaca".
  Belum: HP asli dan OTP bank sungguhan.
- **2026-12-29 — 4.79.1 (Worker saja), di-"gas" Bos 29 Des (PR 134): batas paket ikut masa aktif, dan cadangan database harian.** Tanpa SQL, native dan tampilan tidak berubah. Branch `claude/project-thread-gkw1q6`.
  Batas Dompet Bersama, akun tim, dan alat uang MCP dihitung dengan `tierOf`; `limitTier` dihapus. Cadangan di `cloudflare/src/cadangan.ts` (02.22 WIB, coba ulang 02.32, dicek 02.42) ke bucket R2 `leosiqra-cadangan-db` yang sudah dibuat, privat, hapus otomatis 28 hari. Cara mengembalikan ada di `cloudflare/README.md`.
  Belum: cadangan pertama di produksi (cek bucket sesudah 02.22 WIB) dan latihan mengembalikan ke D1 sungguhan.
- **2026-12-28 — 4.79.0 (web + Worker), di-"gas" Bos 29 Des (PR 133): usulan kembar di Kotak Masuk digabung.** Tanpa SQL, native tidak berubah. Branch `claude/project-thread-croz8m`.
  Kode di `cloudflare/src/kotak-masuk/kembar.ts`, aturan pastinya di `cloudflare/README.md`. Usulan yang pasangannya sudah disimpan ikut ditandai DISIMPAN dengan `transaction_id` yang sama.
  Nama aplikasi bank dari HP dikenali di `bankDariAplikasi` (`src/lib/bankEmail.ts`). Yang tidak dikenal tidak pernah digabung.
  Teruji: 7 tes baru di `kotak-masuk.test.mjs` dan layar dengan data tiruan. Belum: notifikasi dan email bank sungguhan untuk transaksi yang sama.
- **2026-12-28 — 4.78.0 (web) + Aplikasi 1.4.0 (native), LIVE 28 Des (PR 132): Android dan iPhone siap terbit.** Tanpa SQL, Worker tidak berubah. Branch `claude/project-thread-434yi8`.
  Native: `BerkasPlugin` (simpan, bagikan, cetak) di Android dan iPhone, `BilahSistemPlugin` iPhone, halaman galat (`aplikasi-native/`, sekarang jadi `webDir`), pintasan ikon, isi disembunyikan di daftar aplikasi terakhir. iPhone: `AppViewController.swift`, domain terikat (`WKAppBoundDomains`), izin lokasi, bahasa id/en/zh.
  Web: `AppJudul`, `lib/tombolKembali.ts`, `lib/berkas.ts`, `lib/pintasan.ts`, Statistik baru, `/app/pajak`, `/app/pasar`.
  Tes: `AplikasiTest.java` di emulator (API 29, 34, 36) dan `scripts/uji-ios-simulator.sh` di workflow Rilis iOS.
  Belum: HP asli, push di iPhone (butuh akun Apple Developer), kamera, NFC, dan printer sungguhan.
- **2026-12-29 — Tim Konten saja (`promo/`), menunggu "gas" merge, tanpa deploy: film sinema tiap Sabtu (diminta Bos).** Branch `claude/project-thread-u1uvz9`, lanjutan PR 130 dan 131 yang sudah digabung.
  Gaya film brand yang Bos nilai 9 dari 10 sekarang ada di `promo/sinema/` (three.js, musik numpy, naskah JSON), aturannya di `promo/ROUTINE.md` "Film sinema". Suara nomor 3 dibuat lewat workflow `suara-sinema.yml` dengan secret `GEMINI_API_KEY`, jatah gratis, sekali per film.
  `FEATURES` di `promo/content.mjs` juga dibaca Worker untuk caption gambar: daftar 31 fitur ikut di sana saat deploy berikutnya.
- **2026-12-28 — 4.77.15, LIVE 28 Des (PR 129, deploy #368): semua komentar penjelasan di `src/` dan sisa server dihapus (diminta Bos).** Tanpa SQL, native dan tampilan tidak berubah, tanpa catatan di CHANGELOG. Branch `claude/project-thread-a94loa`.
  Yang tersisa hanya komentar `eslint-disable`. Aturan pentingnya di `src/README.md` dan `cloudflare/README.md`: **baca dulu sebelum mengubah, dan aturan baru ditulis di sana, bukan di kode.** PR lain yang menyentuh `src/` kemungkinan bentrok di baris komentar.
- **2026-12-28 — Workflow saja, digabung (PR 128): Deploy main dan Terbitkan artikel antre satu per satu.** Dulu bisa jalan bersamaan dan yang selesai belakangan menimpa yang lain. Sekarang satu grup `rilis-produksi` dengan `queue: max`, dan artikel selalu dibuat dari `main` terbaru.
- **2026-12-28 — 4.77.14 (Worker saja), LIVE 28 Des (PR 127, deploy #367): lima bug lama yang ketemu saat memecah `index.ts`.** Tanpa SQL, native dan tampilan tidak berubah. Branch `claude/project-thread-a94loa`.
  Catat cepat tanpa kategori masuk ke "Lainnya" (dulu 500). Dua pesan Leo pertama yang bersamaan sama-sama tersimpan (dulu satu 500). Pengingat kartu kredit, ringkasan kemarin, dan SPT tidak bisa terkirim dua kali. `/api/realtime` menjawab lagi (belum ada layar yang memakainya).
  Penanda baru: `payload_json.pengingatTagihan` di `accounts`, `metadata_json.prefs.summarySent` di `users`, dan `pengingat/spt-<tanggal>` di R2.
- **2026-12-28 — 4.77.13 (Worker saja), LIVE 28 Des (PR 126, deploy #366): `index.ts` dipecah, bagian 12 dan terakhir (promosi, daftar alamat API, pintu masuk server).** Tanpa SQL, native dan tampilan tidak berubah, tanpa catatan di CHANGELOG. Branch `claude/project-thread-a94loa`.
  `index.ts` tinggal 97 baris (jadwal cron dan pintu masuk), daftar alamat API di `rute.ts`, promosi di `cloudflare/src/promo/`. Kode hanya dipindah. **PR lain yang mengubah `index.ts` harus dipindah ke berkas barunya.** `promo.test.mjs` (17 tes) dan `pintu.test.mjs` (8 tes) dibuat dari kode lama. Tes fokus yang kadang meleset 1 milidetik (menghentikan deploy #364) sudah dibetulkan.
  Belum: posting sungguhan ke IG, FB, YouTube, Threads, Discord, dan Telegram. Di tes diganti jawaban palsu.
- **2026-12-28 — 4.77.12 (Worker saja), LIVE 28 Des (PR 125, deploy #365): `index.ts` dipecah, bagian 11 (Kotak Masuk, laporan, wawasan, pengingat, notifikasi, saran, tautan Sheets/Calendar, logo, kabar).** Tanpa SQL, native dan tampilan tidak berubah, tanpa catatan di CHANGELOG. Branch `claude/project-thread-a94loa`.
  32 berkas baru di `cloudflare/src/{kotak-masuk,laporan,pengingat,notifikasi,akun,uang,investasi,dasar}/`. Kode hanya dipindah. **PR lain yang mengubah bagian ini di `index.ts` harus dipindah ke berkas barunya.** `kotak-masuk.test.mjs` (12 tes), `laporan.test.mjs` (16), dan `pengingat.test.mjs` (11) dibuat dari kode lama. Jam server bisa diatur di tes lewat `s.jam()`.
  Belum: email bank sungguhan lewat Cloudflare Email Routing, email Resend, dan push ke HP. Di tes diganti jawaban palsu.
- **2026-12-28 — 4.77.11 (Worker saja), LIVE 28 Des (PR 124, deploy #363): `index.ts` dipecah, bagian 10 (profil, reset dan hapus akun, kategori, koin, admin).** Tanpa SQL, native dan tampilan tidak berubah, tanpa catatan di CHANGELOG. Branch `claude/project-thread-a94loa`.
  17 berkas baru di `cloudflare/src/{akun,uang,langganan,admin,dompet-bersama}/`. Kode hanya dipindah. **PR lain yang mengubah bagian ini di `index.ts` harus dipindah ke berkas barunya.** `profil.test.mjs` (10 tes) dan `koin-admin.test.mjs` (10 tes) dibuat dari kode lama.
  Belum: hapus gambar Cloudinary dan email Resend sungguhan, di tes diganti jawaban palsu.
- **2026-12-28 — 4.77.10 (Worker saja), LIVE 28 Des (PR 123, deploy #362): `index.ts` dipecah, bagian 9 (Dompet Bersama dan MCP).** Tanpa SQL, native dan tampilan tidak berubah, tanpa catatan di CHANGELOG. Branch `claude/project-thread-a94loa`.
  22 berkas baru di `cloudflare/src/{dompet-bersama,mcp,laporan}/`. Kode hanya dipindah. **PR lain yang mengubah bagian ini di `index.ts` harus dipindah ke berkas barunya.** `dompet-bersama.test.mjs` (6 tes) dan `mcp.test.mjs` (12 tes) dibuat dari kode lama.
  Belum: sambungan sungguhan dari Claude atau ChatGPT.
- **2026-12-28 — 4.77.9 (Worker saja), LIVE 28 Des (PR 122, deploy #361): `index.ts` dipecah, bagian 8 (Barangku, iklan jual, Koleksiku).** Tanpa SQL, native dan tampilan tidak berubah, tanpa catatan di CHANGELOG. Branch `claude/project-thread-a94loa`.
  15 berkas baru di `cloudflare/src/{barang,koleksi}/`. Kode hanya dipindah. **PR lain yang mengubah bagian ini di `index.ts` harus dipindah ke berkas barunya.** `barang.test.mjs` (12 tes, termasuk pengingat garansi dan kabar harga terjadwal) dibuat dari kode lama.
  Belum: layanan luar sungguhan (AI, TCGdex, Steam, Skinport), di tes diganti jawaban palsu.
- **2026-12-28 — 4.77.8 (Worker saja), LIVE 28 Des (PR 121, deploy #360): `index.ts` dipecah, bagian 7 (cerita, fokus, kanvas, pajak, Peta Belanja, Teduh).** Tanpa SQL, native dan tampilan tidak berubah, tanpa catatan di CHANGELOG. Branch `claude/project-thread-a94loa`.
  11 berkas baru di `cloudflare/src/{cerita,fokus,kanvas,pajak,peta,teduh}/`. Kode hanya dipindah. **PR lain yang mengubah bagian ini di `index.ts` harus dipindah ke berkas barunya.** `catatan-harian.test.mjs` (9 tes) dan `tempat-teduh.test.mjs` (7 tes, termasuk cicilan suara terjadwal) dibuat dari kode lama.
  Belum: layanan luar sungguhan (AI, Nominatim, Quran Foundation, API Indonesia, Google TTS), di tes diganti jawaban palsu.
- **2026-12-28 — 4.77.7 (Worker saja), LIVE 28 Des (PR 120, deploy #359): `index.ts` dipecah, bagian 6 (Olahragaku, Makanku, Sehatku).** Tanpa SQL, native dan tampilan tidak berubah, tanpa catatan di CHANGELOG. Branch `claude/project-thread-a94loa`.
  19 berkas baru, sebagian besar di `cloudflare/src/{olahraga,makan,kesehatan}/`. Kode hanya dipindah. **PR lain yang mengubah bagian ini di `index.ts` harus dipindah ke berkas barunya.** `olahraga.test.mjs` (18 tes) dan `sehat.test.mjs` (12 tes, termasuk pengingat harian) dibuat dari kode lama.
  Belum: jawaban AI sungguhan (di tes diganti jawaban palsu).
- **2026-12-28 — 4.77.6 (Worker saja), LIVE 28 Des (PR 119, deploy #358): `index.ts` dipecah, bagian 5 (AI, lampiran struk, preferensi akun).** Tanpa SQL, native dan tampilan tidak berubah, tanpa catatan di CHANGELOG. Branch `claude/project-thread-a94loa`.
  19 berkas baru, sebagian besar di `cloudflare/src/ai/`. Kode hanya dipindah. `ai.test.mjs` (11 tes) dibuat dari kode lama.
  Bug lama yang belum diperbaiki: dua chat Leo pertama yang dikirim bersamaan dari akun baru menjawab 500, dan `quick-transaction` tanpa kategori menjawab 500.
- **2026-12-28 — 4.77.5 (Worker saja), LIVE 28 Des (PR 118, deploy #357): `index.ts` dipecah, bagian 4 (investasi, tabungan, jadwal rutin).** Tanpa SQL, native dan tampilan tidak berubah, tanpa catatan di CHANGELOG. Branch `claude/project-thread-a94loa`.
  16 berkas baru di `cloudflare/src/{investasi,tabungan,uang,promo,dasar}/`. Kode hanya dipindah. `investasi.test.mjs` (11 tes) dan `tabungan.test.mjs` (6 tes) dibuat dari kode lama.
- **2026-12-28 — 4.77.4 (Worker saja), LIVE 28 Des (PR 117, deploy #356): `index.ts` dipecah, bagian 3 (Usahaku dan pinjaman).** Tanpa SQL, native dan tampilan tidak berubah, tanpa catatan di CHANGELOG. Branch `claude/project-thread-a94loa`.
  25 berkas baru, sebagian besar di `cloudflare/src/usaha/`. Kode hanya dipindah, hitungan pinjaman tidak diubah. **PR lain yang mengubah Usahaku di `index.ts` harus dipindah ke berkas barunya.** `pinjaman.test.mjs` (19 tes), `usaha.test.mjs` (15 tes), dan `jadwal-usaha.test.mjs` (8 tes, tugas terjadwal) dibuat dari kode lama sebelum kodenya dipindah.
- **2026-12-28 — 4.77.3 (Worker saja), LIVE 28 Des (PR 116, deploy #355): `index.ts` dipecah, bagian 2 (uang, pembayaran, langganan).** Tanpa SQL, native dan tampilan tidak berubah, tanpa catatan di CHANGELOG. Branch `claude/project-thread-a94loa`.
  23 berkas baru di `cloudflare/src/{uang,langganan,usaha,ai,admin,notifikasi,dasar}/`. Kode hanya dipindah. **PR lain yang mengubah bagian ini di `index.ts` harus dipindah ke berkas barunya.** `keuangan.test.mjs` (12 tes) dan `admin-ai.test.mjs` (2 tes) ditambah; 74 tes lulus di kode lama dan baru.
  Bug lama yang ketemu, belum diperbaiki: `POST /api/member/quick-transaction` tanpa `category` menjawab 500 (kolomnya NOT NULL).
  Belum ada tes: scan kartu, baca mutasi dengan AI, dan bagian lain yang masih di `index.ts`.
- **2026-12-28 — 4.77.2 (Worker saja), LIVE 28 Des (PR 115, deploy #354): `index.ts` dipecah, bagian 1 (alat umum + akun).** Tanpa SQL, native dan tampilan tidak berubah, tanpa catatan di CHANGELOG karena tidak ada yang terlihat user. Branch `claude/project-thread-a94loa`.
  23 berkas baru di `cloudflare/src/{dasar,akun,notifikasi,admin,mcp}/`, tanpa komentar penjelasan (diminta Bos 28 Des). Kode hanya dipindah. **PR lain yang mengubah bagian login di `index.ts` harus dipindah ke berkas barunya.** Aturan yang dulu ada di komentar sekarang di `cloudflare/README.md`.
  `akun.test.mjs` (11 tes: Google, 2FA, kode cadangan, persetujuan HP, kunci aplikasi, Input Cepat, perangkat, push). 60 tes lulus di kode lama dan baru.
  Belum: login Google sungguhan dan push ke HP asli. Kalau bermasalah: revert PR ini lalu deploy, tidak ada data yang berubah bentuk.
  Berikutnya: bagian lain, satu PR per bagian; yang belum punya tes dibuatkan tes dulu.
- **2026-12-28 — tes otomatis server + bersih-bersih repo (PR 114, sudah digabung).** `npm run tes` dan `npm run cek:server` jalan di tiap PR dan sebelum deploy: **tes gagal = deploy berhenti.** Alat bersama di `cloudflare/tes/alat.mjs`, skema dari `scripts/rakit-skema.mjs`.
- **2026-12-28 — 4.77.1 (web + Worker), di-"gas" Bos 28 Des (PR 113): bukti pembayaran pindah ke R2.** Tanpa SQL, native tidak berubah. Branch `claude/project-thread-8c08wr`.
  Kode di `cloudflare/src/bukti-bayar.ts`. Unggah: `POST /api/member/uploads/bukti-bayar` (isi gambar mentah, maks 5 MB, 20 per hari) → R2 `bukti/<userId>/<id>` → `proof_id` saat pembayaran dikirim. `payments.proof_image_url` berisi kunci R2; admin membukanya lewat `GET /api/admin/payments/:id/bukti`. Unggahan yang tidak jadi dikirim dibuang setelah 2 hari (cron 20:38 UTC). Hapus akun ikut menghapusnya, atur ulang data tidak.
  Bukti lama: `PINDAHKAN_BUKTI_LAMA` di `wrangler.toml`. `"1"` = tiap jam menit ke-35 disalin ke R2, aslinya dihapus dari Cloudinary, lalu barisnya diarahkan ke R2. Bos menyetujui pemindahan dan penghapusan aslinya 28 Des, jadi nilainya `"1"`. Gambar di luar folder pemiliknya tidak disentuh.
  Teruji di Worker lokal (27 dari 27) dan layar dengan API tiruan. Belum: Cloudinary sungguhan, HP asli (foto HEIC iPhone).
- **2026-12-28 — 4.77.0 (web + Worker) + Aplikasi 1.3.0 (native), LIVE 28 Des (PR 112, deploy #352): persiapan Google Play.** Tanpa SQL. Branch `claude/project-thread-283692`.
  **Lapor AI:** `components/ai/LaporAi.tsx` → `/api/member/feedback` kategori `ai` → Admin › Saran. Layar baru yang menampilkan teks/gambar AI wajib memakainya (aturan Play).
  **Build toko:** `useDiToko()` menyembunyikan harga, cara bayar, unduhan APK; `JagaToko` mengalihkan `/` dan `/install` ke `/app`. `useAplikasiAsli()` menyembunyikan ajakan memasang di semua aplikasi native.
  **Native:** izin lokasi (Peta Belanja, Jadwal Sholat), perangkat keras ditandai opsional, `allowNavigation` dihapus. `bilahSistem.ts`: plugin Capacitor jangan dikembalikan langsung dari Promise (dianggap thenable, `then()` "not implemented").
  Teruji: semua layar /app dan web member di Chromium dengan jembatan Capacitor asli + plugin tiruan (UA Play), lapor AI sampai masuk D1 lokal. Belum: HP asli (lokasi, warna bilah status).
- **2026-12-28 — 4.76.1 (web + Worker), di-"gas" Bos 28 Des (PR 111, deploy #351): kartu pengelola ringkas, diminta Bos 28 Des.** NIB dihapus dari tipe `Pengelola`, API publik, dan form admin. Nama, kota, dan email bawaan ada di `PENGELOLA_BAWAAN` (`src/lib/legal/pengelola.ts`); isian admin menggantikannya. Tanpa SQL, native tidak berubah.
- **2026-12-28 — 4.76.0 (web + Worker), LIVE 28 Des (deploy #350): legal, privasi, dan hapus akun.** Tanpa SQL, native tidak berubah. Branch `claude/project-thread-0k3nw7`.
  **Izin:** `cloudflare/src/izin.ts` + `src/lib/persetujuan.ts`. Satu gerbang di `routeRequest` menolak rute AI/kesehatan (403 `butuh_izin`) sampai user setuju; klien menampilkan `LembarIzin` lalu mengulang permintaannya. **Rute AI atau kesehatan baru wajib ditambah di `izinUntukRute`.** Isi penjelasan berubah berarti → naikkan `VERSI_IZIN`. Semua user lama akan ditanya sekali.
  **Hapus akun/reset:** `cloudflare/src/hapus-akun.ts`. **Tabel atau folder R2 baru yang menyimpan data user wajib ditambah di daftarnya.** Pembayaran yang disetujui tinggal nominal, paket, tanggal di `admin_logs` (pembukuan).
  **Dokumen legal:** teks dua bahasa di `src/lib/legal/dokumen/*`, kerangka `HalamanLegal`. Ganti isi berarti → ubah tanggal `BERLAKU` dan `VERSI_KETENTUAN`. Identitas pengelola diatur superadmin di Admin › Pengaturan › Identitas Pengelola. **NIB dan alamat lengkap jangan ditulis di repo (publik)**.
  `/contact` sekarang halaman publik; pembayaran member pindah ke `/pembayaran`. Cron harian membersihkan sesi kedaluwarsa, kode lama, dan usulan Kotak Masuk yang sudah diputuskan > 90 hari. Diperbaiki juga: `/api/feed` kalender 500 sejak 4.71.0 kalau ada transaksi rutin.
  Teruji di Worker lokal (hapus akun, izin, riwayat, pengelola, email tanpa izin AI, cron) dan layar HP/web id/en. Belum: hapus gambar Cloudinary sungguhan, email konfirmasi Resend sungguhan, HP asli.
- **2026-12-28 — 4.75.2 (web), diminta Bos 28 Des: kartu status sumber di Kotak Masuk dihapus.** `InboxControls` kini hanya tampil kalau belum ada sumber ("Pilih sumber") atau gagal memuat. Kartu sumber di Pengaturan bisa dibuka-tutup (`KartuSumber`). Tanpa SQL, native & Worker tidak berubah.
- **2026-12-28 — 4.75.1 (web saja), menunggu "gas": menu Kirim data ke email di Pengaturan → Profil & akun.** Tanpa SQL, Worker & native tidak berubah. Tampilan `kirim-email` (`KirimDataView`).
- **2026-12-28 — 4.75.0 (web + satu kalimat notifikasi Worker), di-"gas" Bos 28 Des bareng 4.74.0 (PR 106 + 107): susunan Pengaturan dirapikan.** Tanpa SQL, native tidak berubah. Branch `claude/project-thread-d2zbx0`.
  Susunan menunya satu sumber: `NAV` di `SettingsPanel.tsx`, dipakai menu kiri (layar lebar) dan menu utama HP. Sub-menu baru wajib punya induk di `PARENT` supaya menu kirinya tertandai. View baru: `catat`, `data`, `reset`; `umum` sekarang hanya mata uang, periode, tag. Semua `?pengaturan=<view>` lama tetap jalan.
  "Pembaca Notifikasi" di layar jadi "Notifikasi & email bank" (id view tetap `notif-reader`); di `/app` dibuka dari Profil. Reset data ada di Privasi & keamanan → Atur ulang data; Kebijakan Privasi dan Hubungi Kami sudah disesuaikan.
  Teruji: tsc, build, layar web & HP dengan API tiruan. Belum dicek di HP/tablet asli.
- **2026-12-27 — 4.72.0 (web + Worker), LIVE 27 Des (PR 103, run 52135146605): kirim data transaksi (CSV) ke email akun.** Tanpa SQL, native tidak berubah.
  `POST /api/member/email-data` {from,to} → Resend, selalu ke email akun yang masuk. Jatah 2×/hari per user dan 25/hari untuk semua user, karena kode masuk memakai kuota Resend yang sama (gratis: 100/hari, 3.000/bulan). Klaimnya di `monthly_report_log` dengan period `data/<tanggal>/<n>`. Tombolnya `KirimDataEmail` (web: Impor / ekspor CSV; HP: Profil), rentang di `lib/rentangEkspor.ts`.
  Teruji di Worker lokal dengan Resend tiruan. Belum: email sungguhan (masuk inbox atau spam).
- **2026-12-28 — 4.74.0 (web + Worker), di-"gas" Bos 28 Des: alamat email bank disembunyikan + dikunci ke satu Gmail.** Tanpa SQL, native tidak berubah.
  `GET /api/member/inbox/email` tidak lagi mengirim alamat utuh; `POST …/email/alamat` {password} yang memberikannya (akun Google buat kata sandi dulu). Gmail yang tersambung disimpan di `email_masuk.konfirmasi_json` (`gmail`, `selesai`), dikunci saat user menekan Sudah dikonfirmasi atau email bank pertama masuk, dilepas oleh Ganti alamat.
  Akun penerus dibaca dari pengirim amplop Gmail (`nama+caf_=…@gmail.com`). Kalau tidak diketahui, emailnya tetap diterima supaya email bank user tidak hilang. Format amplop itu sudah cocok dengan satu email BCA sungguhan (log 28 Des 00.28 WIB); penolakan Gmail lain baru teruji lokal.
  Email bank sungguhan pertama masuk 28 Des 00.28 WIB, tapi judulnya "PAN": tabel email BCA jadi tiga baris (label, titik dua, nama), dan pembacanya melewati "Pembayaran Ke" lalu mengambil "Merchant PAN". Sudah diperbaiki di `namaDariLabel`.
- **2026-12-27 — 4.73.0 (web), di-"gas" Bos 27 Des: tutorial teruskan email bank.** Tanpa SQL, native tidak berubah (APK memuat web). Langkahnya di `EmailMasukPanel`, gambarnya `GambarGmail.tsx` (digambar sendiri, dipakai juga di `/panduan/teruskan-email-bank`).
  4.73.1 (di-"gas" Bos 28 Des, PR 105): alur dipendekkan jadi 5 langkah lewat layar filter. Di Gmail Bos (Chrome tablet), Setelan > Penerusan awalnya hanya kotak kosong; alamat yang diketik di situ ditolak ("Alamat penerusan tidak valid. Preferensi Anda tidak disimpan."). "Tambahkan alamat penerusan" di layar aksi filter diterima, dan Gmail bilang link konfirmasi terkirim (27 Des 23.58 WIB). Email konfirmasinya sampai ke Worker (log 27 Des 23.58 dan 28 Des 00.11 WIB, selesai tanpa galat) tapi tidak dikenali; bentuk isinya belum diketahui. Judulnya sekarang tanpa kode angka. Sesudah deploy, minta kirim ulang dari Gmail; kalau link masih tidak terbaca, bentuknya (tanpa token) tercatat di log Worker. `bacaKonfirmasiGmail` dilonggarkan (pengirim @google.com dengan link vf- di host Gmail; konfirmasi resmi yang tidak terbaca tetap ditampilkan). Belum teruji: email konfirmasi dan email bank sungguhan.
- **2026-12-27 — 4.71.0 (web + Worker), LIVE 27 Des (PR 102, run 52134042097; SQL 0058 sudah jalan, catch-all Email Routing sudah aktif): catat otomatis dari email bank yang diteruskan.** Native tidak berubah. Branch `claude/project-thread-484zus`.
  **Urutan wajib:** (1) SQL `cloudflare/migrations/0058_email_masuk.sql` di D1 Console (hanya menambah tabel; boleh sebelum deploy, tanpa itu layarnya menulis "belum aktif"); (2) merge + Deploy main; (3) SESUDAH deploy, Cloudflare → leosiqra.com → Email Routing → Routing rules → Catch-all → Send to a Worker → `membersite-leosiqra`, aktifkan. Aturan tetap (support@, no-reply@, dst.) didahulukan Cloudflare, jadi tidak berubah. Tanpa langkah 3, alamat `catat-…@` menolak semua email.
  Alur: user buat alamat `catat-<12 acak>@leosiqra.com` (`EmailMasukPanel`, di Pengaturan → Pembaca Notifikasi dan `/app/catat-otomatis`) → filter Gmail meneruskan email bank → `worker.email()` → `email-masuk.ts` → `inbox_items` source `email` → Simpan/Tolak. Konfirmasi Gmail (link `vf-` di host Google saja) ditampilkan di panel. Email berlabel jelas dari domain bank di `src/lib/bankEmail.ts` dibaca tanpa AI; sisanya AI, nomor panjang disamarkan. OTP dibuang. Usulan nominal sama dari sumber lain dalam 3 jam ditandai (`kembar`).
  Keputusan Bos: gratis, AI maksimal 10 email per hari per user (`EMAIL_AI_PER_HARI`); lewat dari itu usulan masuk kosong. Sambung langsung ke Gmail (audit CASA Google) nanti kalau user sudah banyak.
  **Composio dicabut semua** (permintaan Bos 27 Des): Gmail, Calendar, Sheets, Notion, Slack, termasuk paket `@composio/core`. Penggantinya tautan rahasia sendiri `/api/feed/…` (`FeedView`, halaman `/aplikasi`) dan email diteruskan. `tutupComposio` jalan tiap 5 menit, satu user per giliran: cabut sambungannya lewat REST Composio, kembalikan LSQ sisa hari (`coin_ledger` kind `app_activation_refund`, kunci per masa aktif), hapus `appActive` + catatan sinkron di metadata_json, kabari user. Acara Google Calendar, spreadsheet, dan halaman Notion yang sudah dibuat sengaja tidak dihapus.
  **Sesudah semua user selesai** (`SELECT COUNT(*) FROM users WHERE json_valid(metadata_json) AND (json_type(metadata_json,'$.appActive') IS NOT NULL OR json_type(metadata_json,'$.calendarSync') IS NOT NULL OR json_type(metadata_json,'$.gmailInbox') IS NOT NULL)` = 0): hapus project di dasbor Composio (sekalian memutus sambungan milik user yang tidak punya catatan di D1), hapus secret `COMPOSIO_API_KEY`, lalu hapus `tutupComposio` dari kode. Jangan hapus secret-nya sebelum itu.
  `mime-ringan.ts` dipakai, bukan postal-mime: paket Free 10 ms CPU per email, postal-mime 10–50 ms di uji lokal.
  Belum teruji: email asli dari Gmail/bank (contoh di tes dikarang), domain pengirim selain BCA/Mandiri/BNI/GoPay belum dicocokkan dengan email asli, CPU di Cloudflare sungguhan (lihat log `EXCEEDED_CPU`).
- **2026-12-27 — 4.69.0 (web + Worker) + APK uji, di-"gas" Bos 27 Des (rilis Play menunggu akun Play Console): baca notifikasi bank/e-wallet langsung di HP Android.** Tanpa SQL (memakai `inbox_items`, source `notif`). 4.69.0 tanpa catatan di CHANGELOG (saat itu baru APK uji).
  Alur: `NotifBankListener` (NotificationListenerService) → hanya paket yang dipilih user → `PembacaTransaksi` (Java murni, di HP; OTP/promo/gagal dibuang) → antrean `NotifBankSimpanan` → notifikasi Leosiqra → `src/lib/notifBank.ts` kirim ke `POST /api/member/inbox/notif` (tanpa teks asli) → Kotak Masuk: Simpan/Tolak. Pengaturan: `NotifBankPanel` di Pembaca Notifikasi. Antrean terikat ke akun; akun lain masuk di HP yang sama → antrean dibuang.
  **Aplikasi 1.2.0 + web 4.70.0:** Bos minta fitur ini ada di semua APK, termasuk unduhan website, setelah diberi tahu Play Protect bisa memblokir APK luar Play yang meminta akses notifikasi. Yang terblokir diarahkan ke APK 1.1.0 (`BantuanBlokir.tsx`), **jangan hapus Release app-v1.1.0**. Uji emulator: `.github/workflows/uji-notifikasi-android.yml`. Isian Play: `docs/keamanan-store.md`.
  **Kotak Masuk Gmail/Slack (4.70.0):** dicek otomatis 2× sehari mulai 13:00 & 21:00 WIB (`cekKotakOtomatis`, satu user per giliran cron, klaim `lastAutoAt`), cek manual maks 3×/hari/aplikasi (`cekManual_*` di metadata_json). Alasannya biaya Composio ($0,002/panggilan, 20.000 gratis/bulan dipakai bareng); harga LSQ tetap. SQL klaim & jadwal teruji lokal, panggilan Composio asli belum.
  Belum teruji: HP asli (izin, notifikasi bank asli, HP yang mematikan service di latar belakang). Contoh teks bank di tes dikarang; OVO/DANA/GoPay/ShopeePay dari dataset publik lama.
- **2026-12-27 — 4.68.2 (Worker + workflow), LIVE 27 Des: gambar promo dari Discord → IG, FB, Threads.** Tanpa SQL, native tidak berubah. **4.68.1 & 4.68.2 sengaja TANPA catatan di CHANGELOG.md** (perubahan belakang layar, arahan Bos: jangan tampil di website); Release-nya dihapus Bos, dan `deploy-main.yml` kini tidak membuat Release untuk versi tanpa catatan.
  Bos mengunggah gambar (PNG/JPG/WEBP ≤ 8 MB, teks pesan = arahan opsional) ke `#gambar-promo`. Cron tiap menit `pollDiscordGambar` (state R2 `promo/discord-gambar.json`; pertama kali hanya menandai pesan terbaru) → hanya dari pemilik server / `DISCORD_OWNER_IDS` → memicu `.github/workflows/gambar-promo.yml` (GITHUB_DISPATCH_TOKEN) → `promo/siapkan-gambar.py` (Pillow: JPEG, bingkai ke rasio 4:5…1,91, lebar ≤ 1440; konversi tidak di Worker karena paket Free 10 ms CPU) → `POST /api/promo/gambar` → simpan R2 `promo/images/g-<pesan>.jpg` → analisis `analisisGambarPromo` (OpenRouter `anthropic/claude-haiku-5.5`, override `PROMO_VISION_MODEL`; `google/gemini-2.5-flash` sudah tidak tersedia) dengan klaim dari `promo/content.mjs` (diimpor Worker) → lolos: antrean `jenis: "gambar"` postAt sekarang + `processPromoQueue` langsung; ditahan: postAt 2099 + tombol 🚀/⛔. Hasil link dibalas di pesan Discord asal.
  Posting gambar: IG `media{image_url}` → publish (run yang sama), FB `/{page}/photos`, Threads `media_type IMAGE` (stepThreads diberi parameter jenis). YouTube dilewati. `processPromoQueue` kini pakai kunci R2 `promo/queue.lock` (5 mnt) supaya cron + gambar tidak posting dobel.
  **Syarat:** Message Content Intent di bot Discord harus ON (kalau OFF, bot membalas petunjuk). Teruji: analisis AI asli (poster → lolos; contoh gambar Bos dengan "Koperasi Digital"/"Bible Center" → ditahan 3 masalah), Pillow 3 rasio, validasi endpoint (401/400) di wrangler dev, tsc, build. Belum teruji: posting gambar asli ke IG/FB/Threads (tes pertama = gambar pertama Bos).
- **2026-12-27 — 4.68.1 (Worker + workflow + promo), LIVE 27 Des (run 52102829800, ikut membawa 4.67.2/4.67.3/4.68.0 yang menunggu): notifikasi tim pindah ke Discord + gambar promo harian.** Tanpa SQL, native tidak berubah. Branch `claude/sharp-hopper-bhzql2`.
  Bot Discord "Leosiqra Developer" (app 1586669011784171624) sudah di server Leosiqra (guild 1534276950078783498); kategori **LEOSIQRA TIM** + 8 channel sudah dibuat, ID-nya di `wrangler.toml` `DISCORD_CHANNELS`. Token bot = GitHub Secret `DISCORD_BOT_TOKEN`; `deploy-main.yml` memasangnya ke Worker (`wrangler secret put`) lalu mendaftarkan Interactions Endpoint URL `…workers.dev/api/promo/discord-interactions` sesudah deploy.
  Semua kiriman `/api/promo/telegram` (make.mjs, workflow, routine) ikut ke Discord; pilih channel dengan field `channel` (`video|gambar|artikel|dev|deploy|laporan|peringatan|admin`), tanpa itu ditebak (video→video, ⚠️/❌→peringatan, lainnya laporan). Telegram tetap jalan paralel; matikan dengan var Worker `NOTIFY_TELEGRAM = "0"` setelah Discord terbukti. Tombol hanya untuk admin server (izin Administrator) atau `DISCORD_OWNER_IDS`.
  Server Discord dirapikan 27 Des (`promo/discord-rapikan.mjs`, idempoten; jalankan lewat workflow sementara karena token cuma di GitHub Secret): channel bot trading lama dihapus, kategori 👋 MULAI / 🎬 KONTEN & PROMOSI / 🛠️ TIM & SISTEM / 🚨 PENTING, nama ber-emoji (ID tetap), ikon server = logo, #👋・selamat-datang + panduan di-pin. Bot lama "Leosiqra Setup" belum keluar (403, role-nya di atas bot kita → Bos kick manual).
  `promo/gambar.mjs` (Sesi 3, lihat ROUTINE.md): foto orang AI via OpenRouter tanpa tulisan + teks/logo asli; saldo OpenRouter sekarang < $1 → 402 → otomatis ilustrasi vektor sampai Bos top up. Teruji live: laporan deploy → #deploy, video + tombol → #konten-video, gambar → #gambar-promo; Interactions Endpoint URL tersimpan (langkah di deploy-main gagal diam-diam pertama kali → kini diulang 4x). Belum teruji: Bos menekan tombol/form catatan di Discord asli; foto AI asli (butuh top up OpenRouter). Token di Network secrets sesi cloud masih 401 (pakai GitHub Secret).
- **2026-12-27 — 4.68.0 (web + Worker), menunggu "gas": naik paket (Basic → PRO/MAX, PRO → MAX) dipotong nilai sisa langganan.** Tanpa SQL, native tidak berubah.
  Dihitung di Worker (`bacaSisaPaket`, `hitungKredit`): hari dari tiket dinilai sebesar harga tiketnya, hari dari admin/tukar LSQ sebesar harga bulanan ÷ 31. Tiketnya membawa `kredit` dan hanya bisa disetujui kalau paket member belum berubah. Lebihnya jadi tambahan hari. Turun paket dan tukar LSQ tetap mengonversi hari.
  Daftar paket di produksi masih empat paket PRO lama (dicek 27 Des), jadi Basic/MAX belum tampil. Admin harus menekan **"Isi & simpan daftar paket"** (sekarang langsung tersimpan). Belum dicek di HP asli.
- **2026-12-27 — 4.67.3 (web + Worker), menunggu "gas": email kontak pribadi diganti alamat resmi @leosiqra.com.** Tanpa SQL, native tidak berubah.
  Alamatnya di `src/lib/kontak.ts` (support, billing, info, bisnis, admin), diteruskan lewat Cloudflare Email Routing. Kolom `admin_settings.billing_email` tidak dipakai lagi untuk tampilan, dan isian "Email Kontak" di admin jadi keterangan saja. Email superadmin dan akun demo tidak lagi ada di kode situs: Worker mencocokkan superadmin lewat SHA-256 (`isSuperadmin`), panel admin membaca `is_superadmin` dari `GET /api/admin/settings`, dan statistik promo mengecualikan akun demo lewat pola `+demo`. Login dan izinnya sama. Alamatnya masih ada di `SETUP.md`, `promo/demo-seed.mjs`, catatan lama di file ini, dan riwayat git (repo publik).
- **2026-12-27 — 4.67.2 (Worker + promo), LIVE 27 Des (PR 97, run 52074060336): video promo juga ke Threads.** Tanpa SQL, native tidak berubah. Kode di `cloudflare/src/threads.ts`, ikut antrean yang sama dengan IG/YT/FB (`item.th`, `ulang: ["th"]`).
  Secret Worker: `THREADS_APP_SECRET` (Threads app secret, bukan app secret Meta) dan `THREADS_ACCESS_TOKEN`. **Urutan: deploy → app secret → token paling akhir**, karena token bisa cuma berlaku 1 jam; cron menukarnya ke 60 hari dalam ±10 menit lalu mengabari Telegram. Perpanjangan tiap ±20 hari, tokennya di R2 `promo/threads-token.json`. Ganti token = ganti secret-nya saja.
  Tanpa `THREADS_ACCESS_TOKEN` tidak ada yang berubah. Begitu token terpasang, video berikutnya di antrean langsung ikut ke Threads. Teruji hanya dengan Threads tiruan; belum dicoba ke Threads asli.
- **2026-12-24 — 4.67.1 (Worker), LIVE 24 Des (PR 96, run 51596656150): sebutan "kode masuk" di email jadi "kode verifikasi" (3 bahasa).** Tanpa SQL, native tidak berubah. Nama template ekspor jadi `1-kode-verifikasi.html`.
- **2026-12-24 — 4.67.0 (web + Worker), LIVE 24 Des (PR 95, run 51593362866): desain email baru + template Resend.** Tanpa SQL, native tidak berubah.
  Kerangka dan isi email di `src/lib/email/template.ts`, dipakai Worker untuk kode masuk, reset password, izin HP baru, dan laporan bulanan. Banner di `public/images/email/` dibuat `scripts/email/buat-banner.mjs` (gambar berubah = ganti nama file).
  Ajakan berlangganan dan support **tidak dikirim oleh aplikasi**: HTML-nya diekspor `node scripts/email/ekspor.mjs <folder>` lalu ditempel di Resend. Bannernya baru tampil setelah deploy. Belum dicek: Gmail/Outlook sungguhan.
- **2026-12-24 — 4.66.0 (web saja; 4.64.0 tidak dipakai), menunggu "gas": demo `/contoh` didesain ulang, semua fitur bisa dibuka.** Tanpa SQL, native & kode Worker tidak berubah.
  Demo = aplikasi asli + kode Worker asli (`cloudflare/src/index.ts`) yang dirakit `scripts/buat-demo.mjs` ke `public/demo/` (otomatis di predev/prebuild) dan jalan di Web Worker browser di atas sql.js. Isi data di `src/demo/server/isi*.ts`, transaksi harian (1–2 per tanggal, tetap per tanggal) di `harian.ts`, pemisah penyimpanan & jaringan di `src/demo/pasang.ts`. Penanda demo di `sessionStorage`, jadi hanya tab itu; keluar atau buka halaman publik = data dibuang.
  Endpoint baru otomatis ikut jalan di demo. Yang memanggil layanan luar baru perlu ditambah di `jaringan.ts`/`TIDAK_BISA` (`inti.ts`), kalau tidak jawabannya 503. Tabel baru harus ada di migrasi. Usaha pinjaman sengaja tidak diisi contoh. Uji cepat: `node scripts/buat-demo.mjs --uji <file>`.
- **2026-12-24 — 4.65.0 (web + Worker), LIVE 24 Des (PR 94, run 51426930010): 3 bahasa tahap 5C bagian 2 = push, daftar notifikasi, email, rekap mingguan & bulanan. Ini bagian terakhir tahap 5.** Tanpa SQL migrasi, native tidak berubah.
  Bahasa akun disimpan di `$.prefs.bahasa` (metadata_json) oleh `simpanBahasaAkun()` saat `GET /api/member/preferences`, dari cookie `leosiqra_bahasa`. Dua perangkat dengan bahasa beda: yang terakhir dibuka yang dipakai. Push dan cron membacanya lewat `sqlBahasa()` di query yang sudah ada.
  Tabel `notifications` tetap menyimpan bahasa Indonesia; push diterjemahkan saat dikirim (`teksNotif`), daftar notifikasi saat tampil (`useTeks().notif`), dua-duanya dari `src/lib/bahasa/polaNotif.ts`. **Mengubah atau menambah kalimat push di Worker = ubah juga barisnya di file itu**, kalau tidak teksnya tampil Indonesia. Pengumuman admin tidak diterjemahkan. Belum dicek: push & email sungguhan di HP/inbox.
- **2026-12-24 — 4.63.0 (web + Worker), LIVE 24 Des (PR 93, run 51407738134): 3 bahasa tahap 5C bagian 1 = jawaban AI & pesan galat server.** Tanpa SQL, native tidak berubah.
  Bahasa dikirim ke Worker lewat cookie `leosiqra_bahasa` (ditulis `lib/bahasaDepan.ts`), dibaca `bahasaUser()`, dan ditambahkan ke ujung prompt oleh `aturanBahasaAi()`. Untuk bahasa Indonesia prompt-nya tidak berubah. Pesan galat Worker tetap Indonesia dan diterjemahkan klien saat tampil: `KAMUS`, atau `lib/bahasa/polaGalat.ts` untuk pesan yang memuat nama/angka. Pesan usaha pinjaman, admin, dan promo belum. Berikutnya: push, email, dan insight dari cron (butuh bahasa tersimpan di akun).
- **2026-12-24 — 4.62.0 (web saja), LIVE 24 Des (PR 91, run 51404509079): 3 bahasa tahap 5B = `/mulai`, `/izinkan-ai`.** Tanpa SQL, native & Worker tidak berubah.
  Catatan pertama di `/mulai` mengirim bahasa ke `parseQuickText`. `/contoh` sengaja belum: halamannya sedang didesain ulang di thread lain. Kamusnya sudah ada, tinggal pasang `useTeks` dan tambah `contoh` ke `SUDAH` (`lib/bahasa/teks.ts`). Belum diterjemahkan: artikel, legal, `/panduan`, dan teks dari Worker (tahap 5C).
- **2026-12-24 — 4.61.0 (web saja), LIVE 24 Des (PR 90, run 51397328688): 3 bahasa tahap 5A = beranda website, `/hubungi-kami`, `/install`, `/auth/*`, `/masuk/daftar`, `/masuk/lupa-sandi`, 2FA, dan langkah perangkat baru.** Tanpa SQL, native & Worker tidak berubah.
  Pilihan bahasa di `components/situs/BahasaSitus.tsx`. Kalimat bertautan ditulis `[label](/path)` di kamus dan dirender `Kaya`. HTML statis (yang dibaca Google) tetap Indonesia. Pesan galat login dari Worker diterjemahkan di klien lewat `trBebas`: kalau kalimat di Worker berubah, kuncinya di kamus ikut diubah. Berikutnya 5B: `/mulai`, `/contoh`, `/izinkan-ai`; 5C: teks Worker lain (galat, push, email) dan jawaban AI.
- **2026-12-23 — 4.60.0 (web saja), LIVE 24 Des (PR 89, run 51393930233): 3 bahasa tahap 4R = aplikasi Tim (`/tim`), kartu e-money, `/panduan-fitur`, `/versi`, `/bantuan`, lembar keamanan di `KunciAplikasi`.** Tanpa SQL, native & Worker tidak berubah.
  Akun tim tidak punya Pengaturan, jadi pilihan bahasanya di layar masuk dan di bawah halaman (`TombolBahasa`). Isi CHANGELOG, Kartu Pinjaman, dan pesan WhatsApp tetap Indonesia. Berikutnya tahap 5: website publik + `/auth/*`, lalu teks Worker (galat, push, email) dan jawaban AI.
- **2026-12-23 — 4.59.0 (web saja), LIVE 23 Des (PR 88, run 51350694386): 3 bahasa tahap 4Q = Peta Belanja (`/peta`, `/app/peta`).** Tanpa SQL, native & Worker tidak berubah.
  Tempat tanpa nama & catatan memakai nama kategori, tampilnya lewat `namaTampil` (`lib/places.ts`). Berikutnya: Tim, e-money, `/panduan-fitur`, `/versi`, `/bantuan`, `/annual`.
- **2026-12-23 — 4.58.0 (web saja), LIVE 23 Des (PR 87, run 51348639409): 3 bahasa tahap 4P = Kanvas (`/kanvas`, `/app/kanvas`) + Cek Keuangan (`/cek-keuangan`, `/app/cek-keuangan`).** Tanpa SQL, native & Worker tidak berubah.
  Isi papan ada di `lib/bahasa/kamusKanvas.ts` (diunduh saat Kanvas dibuka). Pilihan jawaban tetap disimpan dan dibandingkan sebagai teks Indonesia (`templates.ts`), hanya tampilannya yang diterjemahkan.
- **2026-12-23 — 4.57.0 (web saja), LIVE 23 Des (PR 86, run 51339054106): 3 bahasa tahap 4O = Stikerku (`/stiker`, `/app/stiker`).** Tanpa SQL, native & Worker tidak berubah.
  Isi stiker memakai `c.t` (alat teks) di `stickers.tsx`; label periode dari `computeStoryStats(..., teks)`. Nama stiker, grup, dan latar tampil lewat `trBebas`. Berikutnya: Kanvas, Cek Keuangan, Peta, dan fitur tambahan lain.
- **2026-12-23 — 4.56.0 (web saja), LIVE 23 Des (PR 85, run 51337884944): 3 bahasa tahap 4N = Cerita Hari Ini (`/cerita`, `/app/cerita`).** Tanpa SQL, native & Worker tidak berubah; data tersimpan tidak berubah.
  `longDate` di `lib/stories.ts` sekarang minta alat teks (`useTeks()`), dipakai juga tab Makan. Teks yang dibagikan tetap Indonesia.
- **2026-12-23 — 4.55.0 (web saja), "gas" 23 Des, LIVE 23 Des (run 51334732588, PR 84): 3 bahasa tahap 4M = Fokus (`/fokus`, `/app/fokus`).** Tanpa SQL, native & Worker tidak berubah; sesi tersimpan & hitungan tidak berubah.
  Nama kegiatan dan format lama fokus per bahasa: `lib/focus/teks.ts` (menggantikan `fmtMin`). Pola napas, nama musik, dan nama suasana tampil lewat `trBebas`: kalau teksnya diubah, ubah juga kuncinya di `kamus.ts`.
- **2026-12-23 — 4.54.0 (web saja), "gas" 23 Des, LIVE 23 Des (run 51333711046, PR 83): 3 bahasa tahap 4L = Teduh (`/teduh`, `/app/teduh`).** Tanpa SQL, native & Worker tidak berubah; data di perangkat (agama, progres, catatan) tidak berubah.
  Nama kitab Alkitab per bahasa: `lib/teduh/namaKitab.ts`. Teks ayat, terjemahan Kemenag, tafsir, TB, dan teks yang dibagikan tetap Indonesia (tanpa sumber en/zh berizin). Tema & renungan di `lib/teduh/*` tampil lewat `trBebas`: kalau teksnya diubah, ubah juga kuncinya di `kamus.ts` (tsc tidak menangkap).
- **2026-12-23 — 4.53.0 (web saja), "gas" 23 Des, LIVE 23 Des (run 51329463095, PR 82, bareng 4.52.0): 3 bahasa tahap 4K = Ladangku (`/ladang`, `/app/ladang`: LadangView, RingkasView, SellFlow, TagihView).** Tanpa SQL, native & Worker tidak berubah; data tersimpan & hitungan tidak berubah.
  Pesan WA (`reminderText`, rincian patungan), teks iklan, dan hasil taksiran AI sengaja tetap Indonesia. 
- **2026-12-23 — 4.52.0 (web saja), "gas" 23 Des, LIVE 23 Des (ikut 4.53.0, PR 82): 3 bahasa tahap 4J = Sehatku (`/sehat`, `/app/sehat`).** Tanpa SQL, native & Worker tidak berubah; data tersimpan & hitungan tidak berubah.
  Tanggal, rupiah ringkas, dan nama bawaan (jenis polis, subkategori) per bahasa ada di `lib/sehatTampil.ts` (`useTampilSehat()`). Label cek/vaksin yang dikirim ke server tetap Indonesia. Sekalian: latar gelap `/app/sehat` (judul putih di latar terang).
  Belum: jawaban AI. 
- **2026-12-23 — 4.51.0 (web saja), "gas" 23 Des, LIVE 23 Des (run 51310466188, PR 81): 3 bahasa tahap 4I = isi panjang Olahragaku (`metode.ts`, `gerakan.ts`) dan tab Makan (`components/makan/*`).** Tanpa SQL, native & Worker tidak berubah; data tersimpan & hitungan tidak berubah.
  Isi panjang ada di kamus terpisah `lib/bahasa/kamusOlahraga.ts` (832 teks), dimuat saat tab Metode/Latihan dibuka lewat `useKamusOlahraga()`. Kamus ini sengaja tidak ikut paket offline (`tulis-offline.mjs`). Kalau teks di `metode.ts`/`gerakan.ts` diubah, ubah juga kuncinya di sana: tsc tidak menangkapnya.
  Belum: jawaban AI, Mandarin belum dibaca penutur asli. Berikutnya: Sehat, Ladang, Teduh, Fokus, Cerita, dan fitur tambahan lain.
- **2026-12-23 — 4.50.0 (web saja), "gas" 23 Des, LIVE 23 Des (run 51301750879, PR 80): 3 bahasa tahap 4H = layar Olahragaku (`/olahraga`, `/app/olahraga`, `/olahragaku`).** Tanpa SQL, native & Worker tidak berubah; rumus dan data tersimpan tidak berubah.
  Bentuk tampilan per bahasa ada di `lib/olahraga/tampil.ts` (`useTampilFit()`): jadwal, dosis, jam, nama kebiasaan & shift bawaan. Isi `lib/olahraga/*` dan yang disimpan tetap Indonesia. `useTeks()` punya `angka()` baru.
  Sekalian: angka desimal di target kebiasaan (2,5) tidak lagi terbaca 25.
- **2026-12-23 — 4.49.0 (web saja), "gas" 23 Des, LIVE 23 Des (run 51286704340, PR 79): 3 bahasa tahap 4G = layar usaha pinjaman, teks saja.** Tanpa SQL, native & Worker tidak berubah; `lib/usaha/pinjaman.ts` (hitungan) dan data yang dikirim ke server tidak disentuh.
  Kunci kelompok telat, frekuensi, nama level, dan jenis jaminan tetap Indonesia di kode, cuma tampilannya lewat `trBebas()`. Tanggal jadwal lewat `useTglJadwal()`. Isi kartu pinjaman (`KartuPinjaman.tsx`), Excel, dan pesan WA sengaja tetap Indonesia. `/tim` (StaffApp) belum.
  Berikutnya: Olahragaku, Sehat, Ladang, Teduh, Fokus, Cerita, dan fitur tambahan lain; lalu tahap 5 (website, login, teks Worker).
- **2026-12-23 — 4.48.0 (web saja), "gas" 23 Des, LIVE 23 Des (run 51283608788, PR 78): 3 bahasa tahap 4F = Stok, Laporan (layar & PDF), Tim.** Tanpa SQL, native & Worker tidak berubah; data tersimpan & hitungan tidak berubah. Excel laporan, isi kartu staf, info login tim sengaja tetap Indonesia. Halaman /tim (StaffApp) belum masuk `SUDAH`. Berikutnya 4G: layar pinjaman (teks saja).
- **2026-12-23 — 4.47.0 (web saja), "gas" 23 Des, LIVE 23 Des (run 51277074679, PR 77): 3 bahasa tahap 4E = Kasir (termasuk editor tampilan & harga), Pelanggan, Invoice.** Tanpa SQL, native & Worker tidak berubah; data tersimpan & hitungan tidak berubah.
  Isi struk, kertas invoice (`ref={kertas}` di `Invoice.tsx`), pesan WA, dan perintah AI sengaja tetap Indonesia. Nama biaya marketplace disimpan dalam Bahasa Indonesia. Panel struk dicari lewat `aside[data-struk]`, bukan lagi `aria-label`.
  Berikutnya: 4F Stok/Laporan/Tim, 4G layar pinjaman (teks saja).
- **2026-12-23 — 4.46.0 (web saja), "gas" 23 Des, LIVE 23 Des (run 51214233752, PR 76): 3 bahasa tahap 4D = isi Usahaku (Ringkasan, Pesanan & Bon, Biaya, Kas, Arus kas, Tutup kasir, retur, foto nota, biaya rutin).** Tanpa SQL, native & Worker tidak berubah; data tersimpan & hitungan tidak berubah (layar Kas usaha pinjaman ikut diterjemahkan, teks saja).
  `fmtDay` pindah ke `lib/usaha/tanggal.ts` (Indonesia) + `useFmtDay()`; `usePeriodLabel()` di `BerandaUsaha.tsx`. Kategori `Lainnya` tampil lewat `kat()`. Pesan WA ke pelanggan tetap Indonesia.
  Berikutnya: 4E Kasir/Pelanggan/Invoice, 4F Stok/Laporan/Tim, 4G layar pinjaman (teks saja).
- **2026-12-23 — 4.45.0 (web saja), "gas" 23 Des, LIVE 23 Des (run 51210653300, satu PR dengan 4.44.0, PR 73): 3 bahasa tahap 4C = Usahaku bagian pertama (daftar toko, buat toko, menu, Pengaturan toko).** Tanpa SQL, native & Worker tidak berubah; data tersimpan & hitungan tidak berubah.
  `SUDAH` ditambah `usahaku`. Teks `lib/usaha/jenis.ts` bertipe `Teks`, diterjemahkan saat tampil. Nominal ringkas: `usePendek()` di `lib/usaha/pendek.ts`. Teks katalog, brief website, contoh kode, dan perintah AI sengaja tetap Indonesia (perintah AI ditambah permintaan jawab dalam bahasa pengguna).
  Berikutnya: 4D Beranda/Biaya/Kas/Arus kas/Tutup kasir, 4E Kasir/Pelanggan/Invoice, 4F Stok/Laporan/Tim, 4G layar pinjaman (teks saja).
- **2026-12-23 — 4.44.0 (web saja), "gas" 23 Des, LIVE 23 Des (run 51210653300, PR 73): 3 bahasa tahap 4B = Barangku + Koleksiku (tab Kekayaan di web, `/app/barangku`, `/app/koleksi`).** Tanpa SQL, native & Worker tidak berubah; rumus nilai barang/koleksi dan data tersimpan tidak berubah.
  `lib/itemValue.ts`: `warrantyStatus` kini mengembalikan `{until, days, tone}` dan `itemAgeLabel` jadi `itemAgeMonths`; teksnya dirakit di `components/barangku/teksBarang.ts`. Kategori & kondisi disimpan tetap dalam Bahasa Indonesia.
  Sekalian: tombol/lencana yang hilang di mode gelap dikunci warnanya lewat `style`. Berikutnya: Usahaku (dipecah beberapa rilis). Halaman publik & login: redesain sudah live di 4.40.0, terjemahannya menyusul.
- **2026-12-23 — Web 4.43.0 (web saja), "gas" 23 Des, LIVE 23 Des (run 51208081750, PR 75): finishing website publik (SEO, performa, aksesibilitas).** Tanpa SQL, Worker & native tidak berubah. Nomor 4.41.0 dan 4.42.0 tidak pernah rilis (jadi 4.44.0 dan 4.45.0 di PR 73).
  Metadata halaman publik lewat `metaSitus()` (`src/lib/metaSitus.ts`); daftar, lupa, reset = noindex, **login tetap diindeks** (keputusan Bos, sitelink Google). JSON-LD pindah dari layout akar ke beranda + panduan; harga di JSON-LD = `STANDARD_PRICING`.
  Kamus en/zh (`lib/bahasa/kamus.ts`) sekarang `import()` terpisah, hanya diunduh kalau bahasanya bukan Indonesia; `tulis-offline.mjs` tetap menyimpannya untuk mode offline. Jangan impor `KAMUS` sebagai nilai dari komponen (cukup `useTeks()`), nanti 155 KB ikut lagi ke semua halaman.
  Alamat tak dikenal masih menampilkan halaman kosong (404 tanpa isi): `[assets]` di wrangler.toml belum punya `not_found_handling`. Halamannya sudah ada (`app/not-found.tsx`), tapi mengaktifkannya bisa membuat navigasi `/api/auth/google` tidak sampai ke Worker (compat date ≥ 2025-04), jadi uji dulu.
  `Reveal` tanpa framer-motion: HTML statis selalu terlihat, disembunyikan hanya oleh JavaScript.
- **2026-12-23 — Web 4.40.0 (web saja), "gas" 23 Des, LIVE 23 Des (run 51202356452, PR 74): desain ulang website publik + `/auth/*`.** Branch `claude/project-thread-k99li8`. Frontend saja: tanpa SQL, Worker & native tidak berubah. Nomor 4.38.0 dan 4.39.0 tidak pernah rilis (jadi 4.44.0 dan 4.45.0 di PR 73).
  Warna publik lewat kelas `.situs` di akar halaman (`globals.css`): memetakan indigo/violet/slate ke biru merek, jadi komponen bersama ikut biru tanpa diubah. Area member, `/app`, `/masuk` tidak memakainya. Komponen baru di `components/situs/*` dan `components/landing/{HeroVisual,HargaSection,FaqSection}`; `AppShowcase` & `CountUp` dihapus.
  Harga pengunjung = daftar standar `lib/paket.ts` (tidak ada endpoint harga publik); yang sudah login melihat paket dari admin. Kata "Koperasi" dan fitur pinjaman uang tidak dipromosikan (keputusan Bos).
  Belum: uji di HP asli, login Google sungguhan, `/terms` masih menyebut paket lama.
- **2026-12-23 — 4.37.0 (web saja), "gas" 23 Des, LIVE 23 Des (run 51195861905, PR 71): 3 bahasa tahap 4A = Pajak Center, Langgananku, Dompet Bersama (web + `/app/langganan`, `/app/dompet-bersama`).** Tanpa SQL, native & Worker tidak berubah; hitungan pajak dan data tersimpan tidak berubah.
  `SUDAH` ditambah `pajak-center|langganan|dompet-bersama`. Teks salin-ke-Coretax, ekspor Excel, dan `lib/pajak/*` sengaja tetap Indonesia; judul tenggat disusun ulang saat tampil (`judulTenggat`).
  Pesan error di state disimpan dalam Bahasa Indonesia, diterjemahkan saat tampil lewat `trBebas()`. Sekalian: perbaikan mode gelap tombol Tambah Langgananku & teks kartu ungu Dompet Bersama.
  Berikutnya: 4B Barangku + Koleksiku, lalu Usahaku.
- **2026-12-23 — Web 4.36.2 (LIVE 23 Des, run 51195091861, PR 72): APK terkunci saat halaman dimuat ulang.** `KunciAplikasi` menganggap setiap muat ulang penuh (pembaruan otomatis `VersionWatcher`, halaman versi web) sebagai aplikasi baru dibuka. Sekarang ada penanda `leosiqra_kunci_terbuka` di sessionStorage (uid + waktu, berlaku < 1 menit sejak halaman ditinggalkan); server tetap penentu lewat 423. Tanpa SQL, tanpa perubahan native. Belum dicoba di HP asli.
- **2026-12-23 — Tahap 1 audit (S1 akun NONAKTIF, H2 pembayaran dobel, S3 2FA): LIVE sebagai web 4.36.1 (PR #69, Deploy main #308, run 51191327849).** Branch `claude/project-thread-qbqvzq`, web + Worker, native tidak berubah. SQL 0057 dijalankan Bos di D1 Console (belum dikonfirmasi). Belum dicek: login Google dan 2FA di HP asli.
  SQL `0057_kode_pemulihan_2fa.sql` (hanya menambah tabel, boleh sebelum/sesudah deploy; tanpa tabel = 2FA jalan tanpa kode pemulihan).
  NONAKTIF ditolak di `readSession`, semua jalur login, akun tim & webhook toko; ubah status lewat admin mencabut sesi + token MCP. Tiket yang pernah disetujui (`approved_at` terisi) final; pembatalan = `POST /api/admin/payments/:id/batalkan` (keadaan paket sebelum/sesudah ada di `package_json.$.aktivasi`).
  R1/R2 dari pre-deploy review: feed `/api/feed/*` akun NONAKTIF ditolak sama seperti token salah & tautannya dihapus (akun yang diaktifkan lagi membuat tautan baru); lima sinkron Composio menyaring NONAKTIF dan membaca ulang status di antara panggilan keluar, ditumpangkan ke query yang sudah ada (Cloudflare paket Free: 50 query D1 per proses).
  2FA: kunci dari server, `enc1.` = AES-GCM turunan SESSION_SECRET (**ganti SESSION_SECRET = kunci baru tidak terbaca**), kunci lama polos tetap dibaca. Rollback Worker: akun dengan kunci `enc1.` tidak bisa login di Worker lama → lihat laporan `IMPLEMENTASI_TAHAP_1.md` di berkas project.
- **2026-12-22 — 4.36.0 (web saja), "gas" 23 Des, LIVE 23 Des (run 51186023280, PR 70): 3 bahasa tahap 3E (penutup tahap 3) = web AI Leo, Kotak Masuk, `/fitur`, `/saran`, `/onboarding` + tur + layar pasang aplikasi.** Tanpa SQL, native & Worker tidak berubah.
  `SUDAH` ditambah `ai-leosiqra|kotak-masuk|fitur|onboarding|saran`. `UnduhAplikasi` & `FeatureDemo` dipakai juga di `/`, `/install`, `/panduan-fitur`: di sana tetap Indonesia. Popup `LeoGuide` baru topik investasi (topik lain tahap 4).
  Bug lama diperbaiki: `OnboardingTour` tidak dipasang di layout layar penuh, jadi turnya hilang di `/investment` (langkah 4 dari 9).
  Belum: Pajak Center, `/panduan-fitur`, `/versi`, isi insight & pesan error server, tahap 4 (Usahaku, Dompet Bersama, dll.), tahap 5 (website publik, Worker).
- **2026-12-22 — 4.35.0 (web saja), "gas" 22 Des, LIVE 22 Des (run 51164283185, PR 68): 3 bahasa tahap 3D = web panel Pengaturan, `/impor`, `/aplikasi`.** Tanpa SQL, native & Worker tidak berubah.
  `BahasaSelalu` + `useTeks(true)` di `teks.ts`: isi panel Pengaturan ikut pilihan bahasa di semua rute, juga yang belum masuk `SUDAH`. `SUDAH` ditambah `impor|aplikasi`.
  Nama tema & label paket diterjemahkan saat tampil lewat `trBebas()`. Kata konfirmasi `HAPUS SEMUA DATA` dan judul kolom CSV sengaja tetap Indonesia.
  Belum: EmoneyScanner (tahap 4), onboarding, AI Leo, Kotak Masuk & hub fitur di web, pesan error dari server.
- **2026-12-22 — 4.34.0 (web saja), "gas" 22 Des, LIVE 22 Des (run 51130534513, PR 67): 3 bahasa tahap 3C = web Kekayaan, Tabungan, Hutang & Piutang, Investasiku, `/investasi/*`, form saham/kripto/emas/deposito/target.**
  Tanpa SQL, native & Worker tidak berubah; hitungan dan data tersimpan tidak berubah. `SUDAH` ditambah `kekayaan|investment|investasi|tabungan|market-data`. `SegmentedControl` dapat prop opsional `labelOf`.
  Sekalian: kartu warna hitam (`cardColors.ts`) pakai `web-keep` supaya teks putihnya terbaca di mode gelap. Barangku & Koleksiku (tab di Kekayaan) masih Indonesia (tahap 4). Berikutnya: 3D isi Pengaturan, Impor.
- **2026-12-22 — 4.33.0 (web saja), "gas" 22 Des, LIVE 22 Des (run 51123879818, PR 66): 3 bahasa tahap 3B = web Transaksi, Rekening, Kartu Kredit, Anggaran, Transaksi berulang + form-formnya, Level & Challenge.** Tanpa SQL, tanpa perubahan native/Worker. Yang disimpan ke data (kategori, sub kategori, catatan otomatis seperti "Top Up Keluar", jenis hutang, interval) tetap teks Indonesia; hanya tampilannya yang diterjemahkan. Judul kolom Ekspor CSV sengaja tetap Indonesia. Form saham/deposito/emas yang terbuka dari Catat Transaksi masih Indonesia (tahap 3C). Berikutnya: 3C Kekayaan/Investasi/Tabungan, 3D isi Pengaturan & Impor.
- **2026-12-22 — 4.32.0 (web saja), "gas" 22 Des, LIVE 22 Des (run 51112604060): 3 bahasa tahap 3A = web Ringkasan, Jejak Uang, Laporan, menu samping/bawah, Ctrl K, form catat transaksi, panel `KunciAplikasiPengaturan`.**
  Tanpa SQL, native & Worker tidak berubah. `SUDAH` ditambah `dashboard|jejak-uang|laporan`; pilihan bahasa web di Pengaturan → Tema & tampilan (`PilihBahasa`).
  `useTeks()` dapat `bln(i)` (bulan pendek) dan `hari(i)`; `tgl` zh pakai "11月". `ringkas()` en/zh maksimal ±4 angka penting; bentuk Indonesia tidak berubah.
  Menyusul di 3B: /transactions/*, Rekening, Kartu, Investasi, Kekayaan, Budget, Rutin, Tabungan, SettingsPanel dan isinya (di web panelnya masih Indonesia).
- **2026-12-22 — 4.31.0 (web saja), "gas" 22 Des, LIVE 22 Des (run 51105915168) bareng 4.30.0 (PR 63, kunci otomatis + banner): 3 bahasa tahap 2 = halaman uang /app + chat/scan/suara, paket, LSQ, keamanan, Kotak Masuk, notifikasi.** Tanpa SQL,
  native & Worker tidak berubah. Komponen bersama (settings, paket, inbox, AiChat, …) sudah pakai `useTeks()`, tapi di web tetap Indonesia karena regex `SUDAH`.
  Kata bermakna dua: 'Lainnya' = menu More → untuk "lain-lain" pakai `kat('Lainnya')`; 'Keluar' = uang keluar → tombol logout 'Keluar akun'.
  Kata konfirmasi `HAPUS AKUN` sengaja tidak diterjemahkan (dicek server). Belum: dompet bersama, langganan, koleksi, barangku, ladang, e-money (tahap 4), panel `KunciAplikasiPengaturan`.
- **2026-12-22 — 4.29.1 (web saja), LIVE bareng 4.29.0 (Bos bilang "gas"): celah kunci lewat banner ditutup.** Penyebab: banner layar depan
  membuka https://leosiqra.com → di Android tautan itu bisa terbuka di PWA Leosiqra terpasang (WebAPK, berbagi cookie dengan Chrome)
  → `/` di PWA dialihkan ke `/app` → sudah masuk & tanpa kunci (kunci PWA dulu khusus iPhone). Bukan bug server: sesi APK yang terkunci
  tetap ditolak 423; datanya datang dari sesi Chrome/PWA yang memang tidak dikunci. Perbaikan: banner & Pusat Bantuan = halaman info
  di dalam BerandaDepan (tidak ada tautan ke website lagi), `tempatKunci` 'pwa' untuk semua PWA terpasang (Android juga, tetap opsional).
  Tes: /tmp-style Playwright 15 rute + kembali + tab baru + notifikasi + muat ulang, Android & iPhone PWA.
- **2026-12-22 — 4.29.0 (web saja), LIVE bareng 4.29.1: 3 bahasa (id/en/zh) tahap 1 = /app Beranda, menu bawah, Catat, Transaksi, Statistik + /input-cepat.** Tanpa SQL, native tidak berubah.
  Pilihan bahasa tetap satu: `src/lib/bahasaDepan.ts`. Isi aplikasi: `const { tr } = useTeks()` (`src/lib/bahasa/teks.ts`), kuncinya teks Indonesia,
  kamus `src/lib/bahasa/kamus.ts` (teks yang belum ada = tsc gagal). `kat()`/`libur()` menerjemahkan nama BAWAAN saat tampil saja; yang disimpan tetap
  nama asli karena dicocokkan di kode. Aktif hanya di rute pada regex `SUDAH`; komponen bersama di web tetap Indonesia. Halaman baru: bungkus `tr()`, isi kamus.
  Worker: field tambahan `nilai` di insight mingguan, `?bahasa=en|zh` di `/api/member/ai/transcribe` (hanya kalimat prompt).
  `quick/parse.ts` arg ke-3 = bahasa; "1.5m" = 1,5 juta hanya di en/zh, di id tetap 1,5 miliar.
  Tahap berikut: 2) sisa /app, 3) web member, 4) Usahaku/Olahragaku dll., 5) situs publik + teks Worker/email/AI.
- **2026-12-22 — 4.28.0 (web saja), digabung & di-deploy 22 Des setelah "gas" (PR 60): kunci aplikasi tanpa PIN (gaya myBCA) + layar depan + latar daun + bahasa id/en/zh.**
  Layar kunci "Halo, NAMA · username disensor (`sensorLabel`, fallback depan email) · Ganti akun · Masuk"; Masuk = biometrik,
  gagal → halaman kata sandi akun (show/hide, Reset Password → logout + /masuk/lupa-sandi). Sandi SELALU dicek server
  (tidak ada hash sandi di HP), jadi offline cuma biometrik. Endpoint: `/api/member/app-lock` (`/aktif` POST/DELETE {password},
  `/unlock` {password}|{secret}, `/bio`, `/lock`; `/pin` & `/reset` dihapus) + `/api/member/kunci-web` (PWA iPhone cek sandi).
  `app_devices.pin_hash` = penanda aktif ('sandi'); hash PIN 1.1.0 tetap dianggap aktif (dibuka pakai sandi), kecuali akun
  Google tanpa sandi → dimatikan otomatis. Salah 5x (sandi/biometrik) = sesi HP diputus. Android wajah kelas 2 → jalur
  verifyIdentity (bukan Keystore). PWA iPhone: passkey Face ID dicek di HP + sandi via server, salah 5x → logout.
  Layar depan gaya myBCA (`BerandaDepan`, dipakai layar kunci + /masuk sebelum form): banner tetap di kode (fitur/panduan,
  tanpa harga — aturan toko), tautan ke `https://leosiqra.com/...` supaya APK membukanya di browser HP; Layanan Lainnya
  tidak bisa diklik; bahasa id/en/zh (`src/lib/bahasaDepan.ts`) baru untuk layar depan/masuk/sandi, sisanya belum.
  Diuji: Worker lokal (/tmp/uji/uji3.mjs) + Playwright PWA (passkey virtual). Belum diuji di HP asli.
- **2026-12-22 — 4.27.0 (web) + aplikasi 1.1.0, LIVE 22 Des (Deploy main 51069564662). SQL 0056 sudah dikirim ke Bos (cek sudah dijalankan atau belum): keamanan tahap (b).**
  Tabel `app_devices` (1 HP aplikasi per akun, PIN/bio hash), `login_otps` (kode email + izin admin), `login_approvals` (persetujuan masuk).
  Tanpa tabel = semua fitur ini mati (perilaku lama), jadi aman deploy dulu baru SQL. Request aplikasi dikenali UA `LeosiqraApp/android|ios`
  (capacitor.config.ts) → APK lama tanpa penanda = dianggap web. `loginGate`: perangkat tidak dikenal (cookie `_dev`) → persetujuan dari
  HP terikat (angka pencocok, 5 menit, maks 3/10 menit) atau kode email; web dengan 2FA/Google/tanpa RESEND_API_KEY dilewati; Input Cepat
  & daftar tanpa langkah; izin admin (`POST /api/admin/users/:id/izin-perangkat`, ≥3 cek + catatan, log IZIN_HP_BARU) sekali pakai 30 menit.
  Env opsional `AKUN_DEMO` (email dipisah koma) untuk akun peninjau toko. Klien: `components/auth/LoginLanjutan.tsx`,
  `components/app/KunciAplikasi.tsx` (root layout, native saja), `settings/KunciAplikasiPengaturan.tsx`, plugin `@capgo/capacitor-native-biometric@8.9.3`.
  Teruji wrangler dev lokal (53 cek). BELUM dicek: HP asli (sidik jari/Face ID, layar kunci, push persetujuan), email Resend asli.
- **2026-12-22 — 4.26.0 (web) DI-DEPLOY 22 Des setelah "gas", satu deploy dengan 4.25.1 (PR #58 + #57, pastikan di run Deploy main terakhir), tanpa SQL, native tidak berubah: arahkan ke aplikasi dari website.**
  `components/install/UnduhAplikasi.tsx`: bagian `#unduh` di landing, tombol di hero & `/mulai`, dan layar `PasangSetelahDaftar` setelah setup di
  `/onboarding` dan `/app/onboarding`. Android = APK, iPhone = PWA lewat Safari (sementara), komputer = QR ke `/install`. Selalu bisa dilewati, APK TIDAK wajib.
  Tidak tampil di PWA/APK (`isAppMode`). Akun Google diminta membuat password dulu karena APK tidak punya login Google.
  Teruji Playwright + API tiruan. BELUM dicek: unduh & pasang di HP asli.
- **2026-12-22 — 4.25.1 (web) DI-DEPLOY 22 Des bersama 4.26.0 (PR #57), Worker BERUBAH, tanpa SQL: keamanan tahap (a).** Ganti sandi → `DELETE FROM sessions WHERE user_id=? AND id<>?`.
  Sesi Input Cepat = token `<id>.i.<HMAC("input:"+id)>` (cakupan di tanda tangan, tanpa kolom DB); `requireSession` default tolak
  kecuali `INPUT_SCOPE_ROUTES`; PUT/DELETE tx hanya <30 menit sejak `created_at`; GET transaksi 2 hari; `/api/auth/me` hanya kenal
  sesi input kalau header `x-leosiqra-halaman: input-cepat` (dipasang cloudflareApi di /input-cepat). Diuji wrangler dev lokal
  (+ Playwright: /app & /dashboard minta login). Tahap (b) menyusul: PIN/biometrik opsional, 1 HP per akun APK (wajib), OTP email,
  buka bantuan admin + log, data member + WA di admin.

- **2026-12-22 — 4.25.0 (web, sekalian 4.24.1) DI-DEPLOY 22 Des setelah "gas" (PR #56 + #55, pastikan di run Deploy main terakhir), Worker BERUBAH, tanpa SQL, native tidak berubah: input offline + sinkron otomatis (PWA/APK).**
  Branch claude/project-thread-nesnux. Kode di `src/lib/offline/` (simpanan IndexedDB, antrean, tempelan ke daftar/saldo), `SinkronOtomatis.tsx`
  (root layout), `public/sw.js` (berkas aplikasi, jaringan dulu), `scripts/tulis-offline.mjs` → `out/offline-aset.json`. Hanya aktif di aplikasi
  terpasang (`modeAplikasi`), tab browser biasa tidak menyimpan apa pun.
  Anti dobel: klien membuat UUID, Worker memakainya sebagai `transactions.id` (quick-transaction, transfer, transactions); kirim ulang = `duplicate: true`.
  Bisa offline: pengeluaran, pemasukan, transfer/top up, catat hutang/piutang. TIDAK bisa: AI, ubah/hapus catatan lama, bayar hutang, tabungan,
  investasi, rekening/kategori baru, Usahaku. **Usaha pinjaman sengaja tidak diantre dan tidak disalin ke HP** (datanya tidak disentuh).
  Alur yang mengubah saldo lewat beberapa permintaan JANGAN diantre (bisa setengah jadi): pakai `kirimCatatan` hanya untuk satu permintaan atomik.
  AddTransactionModal/TopUpModal/DebtModal (lunas) sekarang lewat endpoint atomik; jalur lama tinggal untuk tanggal depan / beda mata uang.
  Teruji di Worker + D1 lokal dan Playwright (HP & tablet). BELUM dicek: iPhone/Android/APK asli. iOS native (App Store) tidak mendukung service worker.
- **2026-12-22 — 4.24.1 PR (branch claude/logo-pembuka-1797938614, tanpa SQL, native tidak berubah): logo pembuka ±1,6 dtk.**
  BrandSplash: `sisaSplashMs()` = maks(0,7 dtk, 1,6 dtk − performance.now()); AppShell tanpa sesi menunggu itu dulu
  sebelum pindah ke /masuk (dulu langsung, logo tidak kelihatan). Teruji Playwright: masuk ±1,8 dtk, belum masuk ±1,55 dtk.
- **2026-12-22 — 4.24.0 (web) DI-DEPLOY 22 Des setelah "gas" (PR #54, pastikan di run Deploy main terakhir), Worker BERUBAH, SQL 0055 (hanya untuk denda), native tidak berubah: 5 fitur usaha simpan pinjam.**
  Diminta Bos ("gas, denda telat jangan dulu tapi buatkan saja"). Data & hitungan pinjaman lama tidak berubah. CHANGELOG sengaja tidak menyebut pinjaman.
  (1) Setoran tim: tab `setoran`, `SetoranTim.tsx`, Worker `handleLoanTeam`, `shop_entries` jenis `setor_tim` (category mulai/terima/kasih, ref_id = staff).
  Dipegang = uang tunai yang diterima tim - yang dicairkan - disetor + modal. Baru dihitung setelah Bos tekan "Mulai hitung". Saldo kas hanya pindah kalau kasnya beda.
  (2) Cari & saring di Tagihan/Pinjaman/Anggota. (3) Rekap per orang per hari di halaman Setoran tim. (4) `IngatkanUrut.tsx`: WA satu per satu.
  (5) Denda telat MATI bawaan (Pengaturan > Denda, tabel `shop_loan_settings`). Entri `pinjam_denda` terpisah dari angsuran, tidak menambah sisa pinjaman;
  hapus angsuran = dendanya ikut dibatalkan. Belum ada untuk "Bunga saja" dan "Pakai simpanan". Tanpa SQL 0055 semua jalan kecuali menyalakan denda.
  Teruji Worker + D1 lokal (50 cek) dan Playwright + API tiruan. BELUM dicek: D1 asli, HP/APK asli.

- **2026-12-22 — 4.23.0 (web) DI-DEPLOY 22 Des setelah "gas" (PR #53, pastikan di run Deploy main terakhir), Worker/SQL/native tidak berubah: tampilan baru usaha simpan pinjam + Tim.**
  Izin Bos hanya untuk TAMPILAN pinjaman ("redesain aja angka jangan berubah"); data, hitungan, dan perilaku tetap tidak boleh diubah.
  Komponen bersama `components/usahaku/PinjamanUi.tsx` (navy + emas). Usaha pinjaman memakai kerangka & menu bawah yang sama dengan toko.
  Tim = halaman penuh `/usahaku#tim` dan menu Tim di tiap usaha (`TeamManager` prop `variant`). `/tim` (StaffApp) didesain ulang.
  Teks lama "Petugas tidak bisa mencairkan" salah sejak 3.46.1, sudah dikoreksi. CHANGELOG sengaja tidak menyebut pinjaman (aturan 18 Nov).
  Teruji Playwright + API tiruan: 71 layar, semua angka rupiah di 27 layar sama dengan versi lama, isi request 10 aksi identik.
  BELUM dicek: data D1 asli, HP/APK asli.

- **2026-12-22 — 4.22.0 (web) DI-DEPLOY 22 Des setelah "gas" (PR #52, pastikan di run Deploy main terakhir), Worker BERUBAH, SQL 0054, native tidak berubah: Usahaku Tahap 2 (invoice, pelanggan, foto nota, varian/SKU/barcode).**
  Worker `handleShopSales`: `/api/member/shops/:id/(pelanggan|invoice|nota)` + `/api/staff/shops/:id/nota/:entryId`, 404 untuk usaha `pinjaman`.
  Pelanggan = nama di penjualan (party/buyer); `shop_customers` hanya kontak. Invoice: satu nomor per penjualan/pesanan, isinya selalu dibaca dari
  penjualannya; nomor tidak dipakai ulang. Foto nota di R2 `nota/{owner}/{shop}/`, kunci di `payload_json.nota` (tanpa SQL).
  Varian = baris produk biasa + `base`/`variant` (kasir mengelompokkan). Pemindai kamera: `@zxing/browser` (diunduh saat kamera dibuka).
  SQL 0054 boleh sebelum/sesudah deploy; sebelum jalan, invoice & simpan kontak menjawab "menunggu pembaruan database", sisanya tetap jalan.
  D1 Console menolak file berkomentar: tempel per kalimat, tanpa komentar.
  Teruji di Worker + D1 lokal dan Playwright (termasuk kamera tiruan); 28 layar pinjaman identik. BELUM dicek: D1/R2 asli, kamera & cetak di HP/APK asli.

- **2026-12-22 — 4.21.0 (web) DI-DEPLOY 22 Des setelah "gas", satu deploy untuk 4.19.0–4.21.0 (pastikan di run Deploy main terakhir), tanpa SQL, native tidak berubah: paket Basic / PRO / MAX + bonus LSQ.**
  Kolom `users.plan` ber-CHECK FREE/PRO → paket disimpan di `metadata_json $.paket`: BASIC = plan FREE + BASIC, MAX = plan PRO + MAX
  (`tierOf`/`userTier`/`limitTier` di Worker; `src/lib/paket.ts` di klien, batasnya harus sama di dua tempat). Harga di admin ›
  Pengaturan › Member (`proPackages[].tier`; entri tanpa tier = PRO). Bonus `SUB_BONUS_PCT` 10% (ledger `sub_bonus`, sekali per tiket),
  hanya bayar uang. Tukar LSQ = harga 1 bulan paketnya. Pindah paket: sisa hari dikonversi menurut harga (`applyTierStmt`).
  **Setelah deploy: admin harus tekan "Isi daftar paket" lalu Simpan**; sebelum itu yang dijual tetap PRO harga lama.
  Tampilan bayar = `components/paket/PembayaranView` (/contact dan /app/paket). Diskon 3/6/12 bulan 5/10/20% masih usulan.
  Teruji di wrangler dev lokal (25 cek endpoint) & Playwright (mock). BELUM dicek di D1 produksi & HP asli.
- **2026-12-22 — 4.20.0 (web) DI-DEPLOY 22 Des setelah "gas", satu deploy untuk 4.19.0–4.21.0 (pastikan di run Deploy main terakhir), Worker BERUBAH, SQL 0053 (hanya untuk biaya rutin), native tidak berubah: tutup kasir, retur, arus kas, biaya rutin.**
  Satu PR dengan 4.19.0 (PR #50). `shop_entries` dapat jenis baru `tutup_kas` (net = selisih) dan `retur` (amount = omzet batal, net = uang keluar).
  Route `/api/member/shops/:id/(tutup|retur|arus|rutin)` + `/api/staff/shops/:id/tutup`, semuanya 404 untuk usaha `pinjaman`.
  Cron harian 10:00 WIB `processShopRecurring`, kunci `exp:rutin:<id>:<tanggal>` mencegah tercatat dua kali. Migrasi boleh sebelum/sesudah deploy.
  Tutup kasir PERTAMA harus oleh pemilik. Omzet di Pajak Center (`/omzet`) SENGAJA belum dikurangi retur (aturan pajaknya belum dicek).
  Teruji di Worker + D1 lokal (uang, klik ganda, saldo basi, hapus/balik) dan Playwright. BELUM dicek: D1 asli, data asli, HP asli.
- **2026-12-22 — 4.19.0 (web) DI-DEPLOY 22 Des setelah "gas", satu deploy untuk 4.19.0–4.21.0 (pastikan di run Deploy main terakhir), tanpa SQL, Worker & native tidak berubah: tampilan Usahaku.**
  Branch claude/project-thread-ysuop0. `RingkasanGrafik.tsx` (omzet, laba, terlaris dari `/report` + `summarize`, sama dengan Laporan),
  menu bawah <1024px, Pengaturan 4 tab (`ShopDetail bagian`), katalog ≤40 produk langsung tampil.
  **ATURAN BOS: usaha pinjaman (kind `pinjaman`) JANGAN diubah** tampilan/cara kerja/datanya → semua perubahan kerangka dicabang `loanShop`.
  Dibandingkan piksel dengan main (28 layar pinjaman, data tiruan): sama, kecuali beda anti-alias di 1 layar. BELUM dicek: data asli, HP asli.
- **2026-12-22 — 4.18.2 (web) LIVE (deploy main #292), tanpa SQL, native tidak berubah: link unduh APK di Pengaturan.**
  `ApkUpdateCard` dulu hanya di menu Pengaturan sempit, tidak ada di menu kiri layar ≥1024px (tablet mendatar). Sekarang di
  keduanya + /app/profile (di atas), dan hilang kalau versi terpasang sudah terbaru. `apkUpdate.ts`: cache 6 jam diabaikan
  (cek lagi tiap 5 menit) kalau lebih lama dari NATIVE_VERSION; API GitHub gagal → pakai NATIVE_VERSION.
  Teruji Playwright (Capacitor & API di-mock). BELUM dicek di tablet asli.
- **2026-12-22 — DEPLOY #290 (24fd1a3, tanpa SQL, versi tidak dinaikkan): posting ulang IG/FB.** Halaman FB lama terhapus
  (akun Meta Bos sempat banned) → IG/FB gagal 13–21 Des (9 video hanya YT). Bos buat Halaman baru "Leosiqra" + token System
  User baru, ganti secret `IG_ACCESS_TOKEN` & `FB_PAGE_ID` (IG_USER_ID tetap) → `/api/promo/meta-check` IG+FB ok.
  Worker: `POST /api/promo/queue {id, ulang:["ig","fb"], postAt}` mereset HANYA platform tanpa id (YT tidak dobel), item
  harus ada & tidak terjadwal. 9 video dijadwal ulang 2 jam sekali 22/12 08:47 → 23/12 00:47 WIB; video pertama TERBUKTI
  (IG reel/DhO6aajhFOA, FB reel/1608863541008931).
  Patch "terposting sebagian" (Tower dev/fix-kesalahan-posting-sebagian-20261217)
  masih belum di main.

- **2026-12-22 — 4.18.1 (web) + app 1.0.3 DI-DEPLOY setelah "gas" (pastikan di run Deploy main terakhir & Release app-v1.0.3), PR #48, tanpa SQL, native BERUBAH (splash).**
  Kotak pucat di belakang logo splash (Safari iPhone): semua filter blur/drop-shadow & teks memudar di splash diganti
  gradien/box-shadow diam (`SplashDiam` di AppEntrance). Tablet: /app → web member menitip tanda (`lib/splashLanjut.ts`),
  kerangka member melanjutkan splash yang sama lewat `html[data-splash]`. Android: `windowSplashScreenAnimatedIcon` =
  `drawable-xxxhdpi/splash_ikon.png` (dibuat buat-splash.mjs). BELUM dicek di iPhone/tablet asli.
- **2026-12-22 — 4.18.0 (web) + app 1.0.2 LIVE (deploy main #289, APK di Release app-v1.0.2), PR #47, tanpa SQL, native BERUBAH (ikon, splash).**
  Logo baru Leosiqra (huruf L daun, biru tua). Semua ikon dibuat dari `scripts/logo/buat-ikon.mjs` (sumber di
  `scripts/logo/sumber/`) → `public/images/ikon/`, favicon, mipmap Android, AppIcon iOS. Gambar pembuka dari
  `scripts/logo/buat-splash.mjs` (setelah build). Ikon aplikasi memuat tulisan "Leosiqra" (permintaan Bos); di sebelah nama
  pakai `lambang.png` (L) + `components/brand/LogoTulisan.tsx` (logo tulisan, putih di mode gelap); tab browser L saja. Input Cepat, Olahragaku, Tim satu gaya, gelombang beda warna.
  Nama file ikon baru sengaja (PWA/CDN cache per URL); `Logo-new.png` ditimpa logo baru untuk tautan lama.
  Teruji Playwright (mock API). BELUM dicek di HP asli (ikon adaptif Android, ikon iPhone).
- **2026-12-22 — 4.17.0 (web) + app 1.0.1 LIVE (deploy main #288, APK di Release app-v1.0.1), PR #46, tanpa SQL, native BERUBAH (splash).**
  Aplikasi HP lebih halus: tab utama (/app, transactions, wallet, more) tanpa fade (template.tsx); `lib/lastData.ts`
  = cache memori hasil fetch terakhir per uid, dipakai `cachedUserTransactions/cachedUserAccounts` sebagai isi awal
  (stale-while-revalidate) di Beranda, Transaksi, Statistik, Rekening, sheet Catat. AnimatedNumber tidak hitung dari 0
  (langsung angka; animasi hanya saat nominal berubah, dari 0 = loncat). FadeIn/StaggerList animasi hanya kunjungan
  pertama per path. StatusBarShield z-[80] → z-[45] (di bawah BottomSheet z-50, jadi blur sampai area jam).
  Menu utama: Kategori ganti Hutang & Piutang. BrandSplash: logo & footer diam (tanpa fade) supaya sama dengan gambar
  pembuka: `public/splash/*.png` (apple-touch-startup-image, `lib/iosStartupImages.ts`, root + /app layout) dan
  drawable splash Android (semua density, port/land, night = sama terang) — dibuat dari HTML /app tanpa JS via Playwright.
  iPhone perlu tambah ulang ikon ke layar utama supaya gambar pembuka terpakai. Deploy main build APK 1.0.1.
  Teruji Playwright (mock API). BELUM dicek di HP asli.
- **2026-12-22 — 4.16.0 LIVE (deploy main #287, PR #45, tanpa SQL, native tidak berubah): pintu masuk khusus aplikasi.**
  BrandSplash diganti gaya aplikasi bank (latar biru muda bergelombang + emblem + LEOSIQRA + catatan "bukan bank"),
  bahan bersama di `components/app/AppEntrance.tsx`. `/masuk` didesain ulang (`AppAuthLayout`), baru `/masuk/daftar` &
  `/masuk/lupa-sandi`. `isAppMode()` (lib/authNext = standalone PWA atau native): AppShell tanpa sesi → /masuk (dulu PWA
  → /mulai), logout Profil → /masuk, dan /mulai, /auth/login (kecuali google2fa=1), /auth/register, /auth/forgot-password
  langsung pindah ke versi /masuk. Google hanya di PWA (bukan native). LogoUpdateBanner disembunyikan di /masuk.
  Teruji Playwright (standalone di-mock). BELUM dicek di HP asli.
- **2026-12-21 — 4.15.0 LIVE (deploy main #286, PR #44, tanpa SQL, native tidak berubah): tambah kategori di HP + lebih cepat.**
  /app belum punya cara menambah kategori sama sekali. Sekarang: tile "+ Baru" di CategoryGrid (sheet Catat) membuka
  `TambahKategoriSheet` (portal ke body, KategoriBaruView dalam `WebViewFrame` = FeedbackProvider + .web-dark), dan
  halaman `/app/kategori` (KategoriSection) di Lainnya › Catat & pantau. Lambat karena: satu POST per subkategori
  berurutan (+ refetch tiap POST) dan daftar menunggu /transactions?limit=2000. Worker POST /api/member/categories
  terima `subCategories: string[]` (1–30, ≤60 huruf, satu D1 batch, balas `ids`); format lama (subCategory) tetap jalan.
  Jenis+ikon satu PUT preferensi (`setCategoryKindAndStyle`; PUT preferensi baca-lalu-tulis, jangan dua PUT paralel).
  CategoryGrid cache localStorage `leosiqra:kategori:<uid>`. BottomSheet tidak lagi membuka kunci scroll sheet di bawahnya.
  Teruji Playwright (mock API, terang & gelap). BELUM dicek di HP asli.
  Juga di 4.15.0: HP tidak lempar ke web. `useAppLinkGuard` (AppShell + Input Cepat di HP) membelokkan klik <a> ke
  rute web member → padanan /app lewat `appHrefFor`/`APP_EQUIVALENT` (lib/appUrl, juga dipakai notifikasi).
  Halaman baru /app/keamanan (AccountSection keamanan), Profil › Akun & data, CreditCardForm di /app/cards,
  Input Cepat "Kelola kategori" = `KelolaKategoriSheet`. `WebViewFrame` (components/app) = Feedback + .web-dark untuk
  tampilan Pengaturan web di HP. Sengaja masih ke web (belum ada versi HP): Pajak Center, Data Pasar, /aplikasi, /contact.
- **2026-12-21 — 4.14.0 LIVE (deploy main #285, PR #43, tanpa SQL, native tidak berubah): Input Cepat ikut tema + tema sinkron ke akun.**
  Tema sekarang juga disimpan di akun (`$.prefs.tema` di users.metadata_json, PUT/GET /api/member/preferences,
  daftar `PREF_TEMAS` di Worker = `TEMA_IDS` di temaBoot.ts — tambah tema baru di dua tempat). `setTema` kirim ke akun;
  `TemaApplier` (member layout, AppShell, Input Cepat) ambil tema akun saat dibuka & tiap aplikasi aktif lagi (jeda 15 dtk),
  akun menang; akun yang belum punya tema diisi dari perangkat pertama yang buka. Mode gelap TETAP per perangkat.
  /input-cepat: `InputCepatShell` (ThemeProvider withTema + `.web-dark` untuk gelap, StatusBarShield), `AppTopBand`
  (prop baru `wadah`) + `.app-lembar`, temaBoot ikut /input-cepat, status bar iOS black-translucent. Teruji Playwright
  (mock API): Default, Pink Imut, Ninja gelap, Samudra 1024, Kucing, sinkron akun→perangkat & perangkat→akun. BELUM dicek di HP asli.
- **2026-12-21 — 4.13.1 LIVE (deploy main #284, PR #42, tanpa SQL, native tidak berubah): push nyala otomatis.**
  Banner "Notifikasi push belum aktif" tetap muncul walau izin diberi: web/PWA cuma subscribe saat banner diketuk, dan
  tablet APK (tampilan web) cek web push yang tidak ada di WebView. `syncPushSubscription()` (pushNotifications.ts)
  subscribe diam-diam kalau `Notification.permission === 'granted'` (AppShell, member layout, Pengingat, Pengaturan);
  matikan manual disimpan di localStorage `leosiqra:push-mati`. Native pakai `nativePushStatus`/`requestNativePush`.
  Teruji Playwright (PushManager di-stub). BELUM dicek di tablet APK & iPhone PWA asli.
- **2026-12-21 — 4.13.0 LIVE (deploy main #283 bareng 4.12.1; Release web-v4.13.0 + app-v1.0.0 dengan leosiqra-android-1.0.0.apk, Latest = app-v1.0.0; tanpa SQL): versi Web & Aplikasi dipisah.**
  Web (`version`, CHANGELOG.md, tag `web-vX`, lanjut 4.13.0) dipakai situs + PWA; Aplikasi (`appVersion`, CHANGELOG-APP.md,
  tag `app-vX`, mulai 1.0.0) dipakai APK/Play/iOS. Label per platform lewat `useVersiPlatform` (Web/PWA/Android/iOS + "isi
  4.13.0" di native). APK baru: `leosiqra-android-X.Y.Z.apk`, versionCode 100000000 + versi×10 (> APK lama 40100000);
  `apkUpdate.ts` anggap jalur app selalu lebih baru dari APK lama. Deploy main bikin APK kalau Release `app-v<appVersion>`
  belum ada → deploy pertama sesudah merge otomatis merilis app-v1.0.0. /versi punya tab Web & PWA / Android & iOS.
  BELUM dicek di HP asli: update 4.10.0 → Android 1.0.0 (harus menimpa tanpa hapus, kunci sama).

- **2026-12-21 — 4.12.1 LIVE (deploy main #283 bareng 4.13.0, tanpa Release sendiri; tanpa SQL, native tidak berubah): tablet APK tidak full layar.**
  Penyebab: root layout memasang `viewport-fit=cover` untuk SEMUA halaman → Capacitor 8 SystemBars (WebView ≥140)
  meneruskan inset ke web (edge-to-edge), padahal halaman web (dashboard dkk.) tidak memberi jarak safe-area. Root
  sekarang tanpa cover; NoZoomGuard hanya memasang cover di /app, /masuk, /tim, /olahragaku, /input-cepat. Capacitor
  membaca meta saat onPageCommitVisible (tablet pindah ke web lewat location.replace = muat penuh) → WebView diberi
  padding native. Belum dicek di tablet asli. PR 40 (4.13.0, skema versi) bisa bentrok nomor versi.
- **2026-12-21 — 4.12.0 LIVE (deploy main #282; branch claude/project-thread-swqlxo, tanpa SQL, native tidak berubah): kepala tab /app diam (sticky).**
  `AppTopBand` dapat prop `diam` ('judul' = cuma baris judul sticky, dipakai Beranda; 'semua' = seluruh pita sticky +
  lengkungan lembar ikut diam, dipakai Rekening/Lainnya/Transaksi) dan `bawah` (baris ikut diam di atas lembar: filter
  + tag + kolom cari Transaksi). `.app-diam + .app-lembar` menghapus -mt/radius lembar. Statistik juga 'semua' + TxTypeToggle di `bawah`.
- **2026-12-21 — 4.11.1 LIVE (deploy main #281; branch claude/project-thread-swqlxo, tanpa SQL, native tidak berubah): area jam iPhone PWA.**
  iOS PWA terpasang gak ikut `theme-color` → area jam tetap terang. Sekarang /app layout pakai
  `apple-mobile-web-app-status-bar-style=black-translucent`, AppShell menaruh `StatusBarShield` (fixed, tinggi
  `env(safe-area-inset-top)`, warna pita; juga di atas splash), dan `.app-page:not(:has(.app-pita))` diberi padding atas
  env (Budget, Profil, dll.). Onboarding/voice/scan diberi `pt-[env(safe-area-inset-top)]`. Di Android/APK env top = 0,
  jadi tidak berubah. Diverifikasi lewat Chromium `Emulation.setSafeAreaInsetsOverride` (top 59); BELUM dicek di iPhone
  asli. iOS bisa menyimpan gaya status bar saat ikon dipasang → kalau masih putih, pasang ulang ikon.
- **2026-12-21 — 4.11.0 LIVE (deploy main #280; branch claude/project-thread-swqlxo, tanpa SQL, native tidak berubah): tema baru + /app lebih mulus.**
  Tema `singa`/`kucing`/`anjing`/`astronot` (tema.ts + temaBoot TEMA_IDS + blok CSS di globals, motif SVG digambar sendiri;
  palet Tailwind yellow/orange, teal/rose, sky/amber, blue/cyan). `bawaan` tampil sebagai "Default". Tiap tema punya `pita`
  (hex lembut) → warna pita kepala + bilah bawah (inline style) DAN bilah status lewat `setBarOverride` di ThemeContext
  (satu sumber, gantikan trik rAF+canvas 4.9/4.10). `.app-page`/`.app-lembar` tanpa background-attachment fixed,
  tab-enter cuma opacity, backdrop-blur dihapus dari elemen /app. Teruji: tsc, build, Playwright 6 tema terang/gelap (meta = pita).

- **2026-12-21 — 4.10.0 LIVE (deploy main #279, 5dd36bc, PR #36, tanpa SQL, APK leosiqra-4.10.0.apk di Release v4.10.0): masukan Bos untuk /app.**
  BalanceCard = SkyScene web (heroImage bulan/hari + skyGradient). `PromoBanners` (`home/Promo.tsx`): carousel libur bergambar
  (`LiburCard variant="app"` sekarang kartu gambar) + promo PRO/LSQ/ajak teman, toko → hanya libur+ajak (hideDigitalPurchases).
  Popup promo SENGAJA tidak dibuat (Bos: "bukan itu", maunya banner geser). Tab Aset → Rekening. Garis tipis di pita & lembar.
  Kerangka `.app-kerangka` + `FadeImg` (gambar fade-in, juga di SkyScene web). Plugin Android lokal `BilahSistemPlugin`
  (warnai DecorView/status bar + ikon terang/gelap) dipanggil dari `applyBarColor` lewat `lib/bilahSistem.ts`; APK lama diam saja.
  Teruji: tsc, eslint, build, Playwright mock. Belum: plugin native belum diuji di HP (tidak bisa build Android di sesi ini).

- **2026-12-21 — 4.9.0 LIVE (deploy main #278, 29d8297, PR #35, tanpa SQL, native tidak berubah): /app gaya aplikasi bank (referensi myBCA dari Bos).**
  `AppTopBand`/`AppSheet` (`src/components/app/AppTopBand.tsx`): pita kepala bg-indigo-700 (ikut tema) + lembar `.app-lembar`;
  pita memasang `<meta theme-color>` = warna pita (canvas → hex), dipulihkan ke `barColor` ThemeContext saat dilepas
  (ThemeContext sekarang mengekspos `barColor`). Bilah bawah penuh + Fab belah ketupat. Beranda: BalanceCard baru,
  `MainMenu`, `CashflowCard` (aturan hitung = Statistik), `KursCard` (kurs tengah er-api). AssistantMenu dihapus.
  Teruji: tsc, eslint (hanya temuan lama), build, Playwright mock 390px terang/gelap/tema Pink Imut. Belum: status bar APK native
  (warnanya diatur native, bukan theme-color) & HP asli.

- **2026-12-21 — 4.8.0 LIVE (deploy main #277, db99b6a, PR #34, tanpa SQL, native tidak berubah): tampilan HP baru (/app).**
  CSS baru di akhir `globals.css` (hanya `.app-page`): kartu putih ber-border dapat bayangan, cahaya tema di atas halaman,
  `.app-ikon` (bingkai ikon fitur, warna ikut currentColor), `.app-tekan`, `.app-hero`. Dok navigasi bawah melayang + Fab.
  Lainnya: kelompok per tujuan, "Untukmu hari ini" dihapus (`AppSaranStrip.tsx` dihapus), status hanya warn/bad.
  Beranda: sapaan per jam, Akses cepat, Transaksi Terbaru satu kartu. Aset/Statistik/Transaksi: kartu hero seragam.
  Teruji: tsc, build, Playwright mock 390px terang/gelap. Belum: dicoba di HP asli/APK.

- **2026-12-21 — 4.7.1 LIVE (deploy main #276, 7152aea, PR #33 bareng PR #29, tanpa SQL, APK rilis otomatis ✓): keamanan data untuk store.** Worker
  `applySecurityHeaders` (no-store + X-Frame-Options untuk /api,/oauth,/mcp; nosniff + Referrer-Policy semua respons, hanya isi yang
  belum diset), `_headers` + Permissions-Policy/CSP base-uri/object-src, webhook usaha `constantTimeEqual`, Android `allowBackup=false`
  + data_extraction_rules, iOS `PrivacyInfo.xcprivacy` + arm64. Isian Data safety/App Privacy: `docs/keamanan-store.md`.
  `npm audit fix` sengaja TIDAK dijalankan (lockfile berubah ±1.200
  baris, ikut naikkan wrangler) — kerjakan di branch terpisah.

- **2026-12-20 — 4.7.0 LIVE (deploy main #276 bareng PR #33, PR #29, tanpa SQL): Play Store & App Store.** Hapus akun sendiri
  (`POST /api/member/account/delete`, `deleteUserCompletely` dipakai juga oleh hapus user admin; tombol di Pengaturan →
  Privasi & keamanan dan Profil /app; `/privacy#hapus-akun` = URL hapus akun untuk Play). Penanda UA build toko
  (`src/lib/storeBuild.ts`, `capacitor.config.ts` appendUserAgent): Play → cek update APK mati; toko → top up LSQ
  disembunyikan; iOS → daftar Google disembunyikan. Workflow baru `release-play.yml` (AAB → Play) & `release-ios.yml`
  (macOS → TestFlight), versionCode = versi×10 (APK GitHub ikut). Uji build tanpa tanda tangan di Actions lulus (AAB + iOS
  Xcode 26.3). Belum: rilis bertanda tangan (Bos belum punya akun Play Console / Apple Developer + secret).
- **2026-12-21 — 4.6.3 LIVE (deploy main #275, 5871e3f, PR #32, tanpa SQL, apk=tidak): APK update "tidak terpasang".** APK rilis 3.47.3/3.55.0 konsisten
  (kunci sama, versionCode 105/106). Penyebab kuat: APK uji dari *Build APK Android* (paket sama, kunci debug acak, versi 1.0.0)
  tidak bisa ditimpa APK rilis. Sekarang APK uji = kunci rilis + nama "Leosiqra Uji" + versi `X.Y.Z-uji.N`; info update
  mengenali 1.0.0 (suruh hapus dulu) + panduan Auto Blocker Samsung. Teruji: tsc, eslint, build, CI build-android #107 ✓.
  Belum: dicoba di HP Bos. iOS/App Store masih menunggu PR #29.

- **2026-12-21 — 4.6.2 LIVE (deploy main #274, df24f0d, PR #31, tanpa SQL): rapikan Search Console.** robots.txt `Disallow: /api/`, `/mcp`;
  `_headers` X-Robots-Tag noindex untuk manifest PWA & `/_next/static/media/*` (diuji wrangler dev lokal). `/_next/` sengaja tidak diblokir.

- **2026-12-21 — 4.6.1 LIVE (deploy main #273, 881dc3d, PR #30, tanpa SQL): Login untuk sitelink Google.** `/auth/login` & `/auth/register`
  dapat layout metadata sendiri (dulu judulnya sama dengan beranda → dianggap duplikat), `/auth/login` masuk sitemap (0.9).
  Belum: dicek di produksi (sesi cloud tidak bisa akses leosiqra.com); Bos perlu Request indexing di Search Console. PR #29 (4.7.0) masih terbuka.

- **2026-12-19 — 4.6.0 LIVE (deploy main #272, ec49e6e, PR #28, tanpa SQL): Fitur lainnya simpel.** Hanya
  `src/components/fitur/FiturHub.tsx` (/fitur): tiap kelompok tujuan = kotak putih berisi ikon gradien + nama, 4 per baris,
  kotak 2 kolom di ≥768px, HP tetap grid. Bos menolak versi ramai (hero gelap, filter, saran, status) — maunya rapi seperti
  menu aplikasi bank. /app "Lainnya" tidak diubah. Teruji: tsc, eslint, build, Playwright mock (1440 terang/gelap, 1024, HP).

- **2026-12-19 — 4.5.0 LIVE (deploy main #271, 5cf9238, PR #27, tanpa SQL): Fokus tampil baru.** `src/components/fokus/FocusScene.tsx`
  diganti: ilustrasi ruang kerja menghadap Monas per waktu (`public/fokus/{subuh,pagi,siang,senja,malam}.webp`, ±200 KB, slot
  subuh 4–6, pagi 6–10, siang 10–15, senja 15–18, malam 18–4). Gambar = kotak "cover" dihitung manual (cqw/cqh) supaya Leo
  bisa duduk tepat di kursi (koordinat `chair`/`desk`/`laptop` per gambar di `SLOT`, Leo dipotong clip-path di tepi meja & layar laptop). `FocusTimer.tsx`: overlay timer
  + panel kontrol jadi kaca gelap (warna arbitrer supaya tidak dibalik .web-dark). `FocusApp.tsx`: latar halaman = gambar sama diburamkan.
  Logika timer/musik/rekap tidak diubah. Teruji: tsc, eslint, build, Playwright mock (web 1440/1024 terang/gelap, HP, 5 slot, sesi jalan).

- **2026-12-19 — 4.4.0 LIVE (deploy main #270, 26c6452, PR #26, tanpa SQL): Kekayaan baru.** Hanya
  `src/components/kekayaan/RingkasanKekayaan.tsx` (tab Ringkasan; logika hitung lib/netWorth tidak diubah): hero slate-950 (.web-keep)
  angka + Aset/Kewajiban/Utang-aset + grafik jejak (2 kolom ≥1280px), kartu Komposisi (bar bertumpuk + kartu per kelompok, klik =
  scroll ke `#grup-<id>`), kelompok berwarna + "% dari aset", aside: meteran Kesehatan utang (`Gauge`), Tagihan kartu, Tambah.
  Donat komposisi lama dihapus. Tab lain (Tabungan, Hutang, Barangku, Koleksi) tidak diubah. Teruji: tsc, eslint, build,
  Playwright mock (1440 terang/gelap, 1024, HP 390, data kosong).

- **2026-12-19 — 4.3.0 LIVE (deploy main #269, c0f8a2e, PR #25, tanpa SQL): Investasiku baru.** Hanya
  `src/components/investasi/TabInvestasiku.tsx` (tampilan; logika hitung tidak diubah): hero + donat alokasi SVG (`Donut`),
  baris Modal/Untung/Aset, tombol tambah di hero; 4 kartu kategori = filter; baris aset dengan bar porsi + pil untung;
  simulasi 2 kolom (isian kiri, hasil + grafik kanan); ikon di judul kartu samping. /app (HP) tidak punya halaman ini.
  Teruji: tsc, eslint, build, Playwright mock (web terang/gelap/tema Samudra, HP, kosong).

- **2026-12-19 — 4.2.0 LIVE (deploy main #268, 88bd133, PR #24, tanpa SQL): Jejak Uang baru + URL tanpa /membership.**
  `src/app/membership` → `src/app/(member)` (route group): URL web member sekarang `/dashboard`, `/jejak-uang`, dst.
  Bentrok dengan halaman publik → `hubungi-kami` jadi `/bantuan`, `panduan` jadi `/panduan-fitur`. Link lama: `public/_redirects`
  (301 `/membership/*` → `/:splat`, diuji di `wrangler dev` lokal + query ikut). Daftar segmen `src/lib/memberRoutes.ts`
  (`MEMBER_SEGMENTS`, `isMemberPath`, `stripLegacyMemberPrefix`) dipakai temaBoot, InstallBanner, robots, appUrl; dicek di prebuild
  (`scripts/cek-rute-member.mjs`) — folder baru di (member)/ WAJIB ditambah ke daftar. Worker: semua URL push/email jadi tanpa
  /membership (notifikasi lama di D1 tetap jalan lewat redirect). RSC segmen client-nav diuji 200 semua. Kode RSC compat
  "membership" di Worker dibiarkan (tak berbahaya). Jejak Uang: kartu ringkasan + bar alokasi, Sankey tanpa "Tanpa keterangan",
  daftar kategori + naik/turun vs periode lalu + accordion tempat, sumber pemasukan, catatan. Teruji: tsc, eslint, build,
  wrangler dry-run, Playwright mock (web terang/gelap, HP). Belum: redirect /membership/* di produksi dicek manual (sesi cloud tidak bisa akses leosiqra.com).

- **2026-12-19 — 4.0.0 + 4.1.0 LIVE (deploy main #267, 4b63c49, PR #23, tanpa SQL).** 4.0.0 = bump versi tema (be6cb5b, tanpa kode).
  4.1.0 Sidebar: `aside` fixed inset-y-0 (latar penuh), isi dibungkus `relative flex h-svh max-h-full flex-col` supaya blok bawah
  tidak loncat saat bilah alamat browser HP/tablet menyusut; nav `overscroll-contain`; item aktif bergradien indigo (ikut tema), glow atas.
  Teruji: tsc, eslint, build, Playwright mock 1280/900/390 + tema gelap. Belum: dicek di tablet Samsung asli. Release v4.0.0 tidak dibuat
  (dideploy bareng 4.1.0) — jalankan *Sinkron Release* kalau perlu.

- **2026-12-19 — 3.63.0 LIVE (deploy main #266, a60b677, PR #22, tanpa SQL): Pengaturan 2 kolom.** SettingsPanel ≥1024px
  (`useWide`): kiri `wideNav` (kartu profil ringkas, cari, 4 grup kategori, Keluar), kanan = riwayat tanpa 'menu' (kosong → Profil);
  pilihan kiri = `nav()` mulai riwayat baru. HP/sempit tidak berubah. Teruji: tsc, eslint, build, Playwright mock 1480/1024/390, gelap.

- **2026-12-19 — 3.62.0 LIVE (deploy main #265, 0a5f295, PR #21, tanpa SQL): Tema warna + Pengaturan baru.**
  `src/lib/tema.ts` (6 tema: bawaan/imut/ninja/samudra/batik/angkasa, `useTema`, `TemaApplier`) + `temaBoot.ts` (skrip <head>, hanya
  /membership & /app). globals.css blok "Tema warna": `html[data-tema=x]` memetakan ulang skala indigo (utama) & violet/purple (kedua),
  latar `.web-page`/`.app-page` bermotif SVG orisinal; `.web-dark` membaca `--tema-*` (gelap ikut tema). Emerald/rose TIDAK diubah.
  ThemeProvider `withTema` → bilah HP ikut latar tema. SettingsPanel menu: hero bertema + stat, kotak cari, strip tema; ikon baris berwarna.
  AppearanceView: kisi tema (`TemaPicker.tsx`, kartu pakai `data-tema-pratinjau`). /app/profile didesain ulang + strip tema.
  Teruji: tsc, eslint, build, Playwright mock (web terang/gelap, HP terang/gelap, landing tidak ikut tema, cari, ganti tema langsung).
  Belum: grafik dengan warna hex tetap (mis. Laporan) belum ikut tema; halaman /app selain tab tidak dapat motif latar.

- **2026-12-19 — 3.61.0 LIVE (deploy main #264, 61178a0, tanpa SQL): top up LSQ → transaksi harian.** Form `/membership/contact`
  tab LSQ: pilih "Dibayar dari rekening" (rekening IDR; default Bank pertama; '' = jangan catat) → `account_id` divalidasi milik
  sendiri+IDR, disimpan di `package_json.accountId`. Approve (batch yang sama dengan kredit LSQ): INSERT pengeluaran Hiburan›Langganan,
  amount = coins×1 (bukan nominal ketikan member), tanggal = created_at pembayaran (WIB), `related_type='lsq_topup'`,
  `related_id=payment.id` + NOT EXISTS (anti dobel) + `quickTxBalanceStatements`. Tanpa SQL. Teruji: tsc, tsc Worker (1 error lama),
  eslint, build, SQL sqlite (klik ganda/ditolak→disetujui ulang tidak dobel, saldo & total ikut), Playwright mock form.

- **2026-12-19 — 3.60.0 LIVE (deploy main #263, 6a9e496, tanpa SQL; 0052 opsional belum dijalankan): Leosiqra Coin (LSQ).** Koin = mata uang tertutup situs:
  1 LSQ = Rp1 (top up bank), TIDAK bisa dicairkan/dikirim antar akun/naik-turun (Bos setuju, supaya bukan uang elektronik/kripto).
  Worker: lapisan `creditCoins`/`spendCoins`/`spendCoinsStmt`/`refundCoins`/`noCoins` + `LSQ`/`fmtLsq`/`coinPriceList()` (dekat
  COIN_RULES); semua potongan (redeem_pro, app_activation, fit_*, meal_ai, story_ai) lewat situ, akun NONAKTIF tak bisa belanja.
  Approve top up = 1 batch (status + kredit) — dulu bisa DISETUJUI tanpa kredit. `handleCoinWithdraw` (mati, 410) dihapus.
  `/api/member/coins` + `currency`, `prices`. Ringkasan admin: jenis baru/`*_refund` tidak hilang (`coinKindGroup`).
  UI: `src/lib/lsq.ts`, `LsqWalletCard` di CoinViews, rute HP baru `/app/koin` (menu Lainnya), semua teks "koin" fitur → LSQ.
  SQL opsional `0052_lsq_guard.sql` (trigger anti-saldo-minus + ledger append-only; Worker aman tanpa itu) — belum dijalankan.
  Teruji: tsc, tsc Worker (1 error lama baris ~9312, sama dengan main), eslint, build, wrangler dry-run, SQL logika di sqlite
  (idem ganda, saldo kurang, NONAKTIF, trigger), Playwright mock (web panel, /app/koin terang/gelap). Belum: wrangler dev --remote.

- **2026-12-19 — 3.59.1 LIVE (deploy main #262, b371e0c, tanpa SQL): Jadwal jadi tab sendiri.** Tab `jadwal` di `OlahragaApp` (keluar dari Program, permintaan user: terlalu panjang), `JadwalCard` ringkas: satu baris per item + ketuk untuk detail, tanda Berikutnya (jam perangkat), item lewat pudar; `jadwal.ts` kerja jadi satu item "Kerja sampai HH.MM". Nav 7 tab: label aktif hanya ≥430px.
- **2026-12-19 — 3.59.0 LIVE (deploy main #261, 0b4c8f1, tanpa SQL): Jadwal harian Olahragaku.** `src/lib/olahraga/jadwal.ts` `jadwalHari()` (murni, tanpa AI): jam bangun/makan/olahraga/tidur dari shift hari itu (`kerja.hari`, Libur kalau kosong) + pola makan (program aktif `diet_key`/plan, atau pilihan di perangkat `olahragaku-pola`); menu rotasi per tanggal dari daftar makanan gampang dicari (warteg/padang/minimarket/pasar), `geser` = Ganti menu. `JadwalCard` di tab Program setelah HariIniHero; chip shift pakai endpoint lama `PUT /api/member/fit/kerja/hari`. Diverifikasi tsc/eslint/build + Playwright mock (390/360/gelap/web).
- **2026-12-18 — 3.58.3 LIVE (deploy main #260, 4b4782d, tanpa SQL): PWA Olahragaku terang bawaan.** `ThemeProvider` dapat prop `storageKey`/`fallback`; `OlahragakuShell` pakai `olahragaku-theme` bawaan `light` (tidak ikut `leosiqra-theme`/tema HP), tombol matahari/bulan di header varian mandiri, viewport theme-color `/olahragaku` terang. /app/olahraga tetap ikut tema Leosiqra.

- **2026-12-18 — 3.58.2 LIVE (deploy main #259, c103127, tanpa SQL; ikut live 3.58.1 PWA versi): Olahragaku tampil baru.** `HariIniHero` (Program: cincin kebiasaan/latihan 7 hari/streak, aksi cepat, 7 lencana dari data klien), warna biru-toska ikut logo (nav, kartu Kebiasaan), `OlahragakuShell` set `overflow-x: clip` + `overscroll-behavior-x: none` di html/body (zoom sudah dikunci NoZoomGuard). Grafik `ProgresView` ukur lebar kartu (ResizeObserver) → teks terbaca, skala kg, titik terakhir; daftar timbangan 6 + Lihat semua; `OlahragaApp` app variant `bg-slate-50 dark:bg-slate-950` (dulu /app/olahraga gelap tapi latar terang, judul tak terbaca).

- **2026-12-18 — 3.58.0 LIVE (deploy main #258, 7bbc6aa; SQL 0051 dijalankan Bos di D1 Console, tabel belum dicek dari sini). Olahragaku = PWA sendiri + habit tracker.**
  Kebiasaan: `src/lib/olahraga/kebiasaan.ts` (sanitize, template, statistik bulanan), `KebiasaanView.tsx`, Worker `handleFitHabits` (`/api/member/fit/habits*`, catch sendiri → tanpa tabel: ready:false/503, endpoint fit lain aman). Log = 1 baris per kebiasaan per tanggal (upsert), edit maks 62 hari ke belakang, arsip = soft (`archived_at`). Lanjutan diminta Bos: sinkron langkah dari jam/HP (Health Connect di APK Android; Apple Health butuh app iOS native).
  Rute `/olahragaku` (manifest `public/olahragaku-manifest.json`, id/scope `/olahragaku`, ikon dari logo Bos di `public/images/olahragaku-*`;
  maskable & apple = emblem tanpa tulisan). `OlahragakuShell`: cek sesi, layar Masuk (`/auth/login?next=/olahragaku`), `OlahragaApp variant="mandiri"`
  (tanpa tombol kembali), tautan same-origin di luar `/olahragaku|/auth` ditahan + toast. `olahragaku` ditambah ke `sanitizeNext` (klien) &
  `isAppNext` (Worker, login Google). Tombol "Jadikan aplikasi sendiri" di tab Program web & HP → `/olahragaku?install=1`. Notif jendela makan
  masih menuju `/membership/olahraga#makan` (buka app utama). Sudah di-merge dengan main (3.57.1). Teruji: tsc/eslint/build + Playwright
  mock (HP terang/gelap, tablet 1280, belum login, klik tautan luar ditahan). Belum teruji: pasang asli di Android/iPhone.

- **2026-12-18 — 3.57.1 LIVE (deploy main #257, ea919ff, PR #12, tanpa SQL): rapikan mode malam.**
  LeoGuide tombol flex h-11 w-11 (lingkaran ganda), AiOrb clip-path circle; `.web-dark :is(bg-slate-900/800/950):not(.web-keep *)`
  teks gelap; gradien cerah + text-slate-9xx tetap gelap (globals.css); web-keep di 9 kartu bg-slate-950; logo tile bg-[#fff].

- **2026-12-18 — 3.57.0 LIVE (deploy main #256, 212cf18, tanpa SQL): bilah HP + mode malam + logo bercahaya.**
  theme-color ungu → warna latar (`src/lib/themeColor.ts`, ThemeProvider `barColors`), 19 rute baru di `WEB_DARK_READY`,
  pendar `.web-dark .wm-logo`, InstallBanner ikut gelap. Teruji: tsc/eslint/build, Playwright mock. Belum: tablet asli; Pajak/Profil/Cerita/Data pasar/Stikerku belum gelap.

- **2026-12-18 — 3.56.0 LIVE (deploy main #255, a085412, tanpa SQL): header publik + Input Cepat baru.**
  `useSignedInHome()` (`src/lib/useSignedInHome.ts`) cek `/api/auth/me` → Navbar, LandingFooter, hero landing ganti Masuk/Daftar
  jadi "Kembali ke menu utama" (`homePathForDevice()` di `src/lib/device.ts`: HP → /app, tablet/komputer → /membership/dashboard).
  `/input-cepat` didesain ulang (kartu nominal gradien, rekening = kartu geser, dua kolom di md+, tombol kembali). `detectPlatform()`
  kenali tablet Android mode "situs desktop" (UA Linux + layar sentuh) supaya /install tidak bilang "dari komputer". Teruji: tsc,
  eslint, build, Playwright mock (HP 390px, tablet 1480px UA Linux+touch, desktop, anonim). Belum teruji: Galaxy Tab asli.

- **2026-12-18 — 3.55.0 LIVE (deploy main #254, 556b3d5, tanpa SQL; APK `leosiqra-3.55.0.apk` di Release v3.55.0, Rilis APK Android #6): tablet tampil web + update APK dari GitHub.**
  `src/lib/device.ts`: tablet = layar sentuh, sisi terpendek ≥ 600dp → /app dialihkan ke /membership (APK, PWA, browser; desktop tanpa
  pointer coarse tetap /app). Override `?tampilan=hp|web|otomatis` (localStorage `leosiqra_tampilan`). `src/lib/apkUpdate.ts` baca GitHub
  Releases (aset `leosiqra-X.Y.Z.apk`, cache 6 jam) vs `App.getInfo().version`; `ApkUpdatePrompt` (root layout, maks 1x sehari) +
  `ApkUpdateCard` di SettingsPanel & /app/profile (badge NEW). deploy-main punya input `apk` (otomatis/ya/tidak): otomatis = dispatch
  release-android kalau android/, capacitor.config.ts, atau dep @capacitor berubah sejak tag APK terakhir. Teruji: tsc/eslint/build,
  Playwright (Capacitor & GitHub di-mock). Belum teruji: unduh + pasang timpa di tablet asli.

- **2026-12-18 — 3.54.0 LIVE (deploy main #253, dfbb760, tanpa SQL; secret `GOOGLE_TTS_API_KEY` sudah dipasang Bos): suara Alkitab.**
  Suara Alkitab: Google TTS Chirp 3 HD (`id-ID-Chirp3-HD-Charon`, ganti lewat var `ALKITAB_TTS_VOICE`). Endpoint
  `GET /api/member/teduh/alkitab/suara?kitab=&pasal=&ayat=` → MP3 per ayat, teks diambil server, disimpan permanen di R2
  `alkitab-suara/v1/<voice>/<kitab>/<pasal>/<ayat>.mp3`. Kuota karakter/bulan di R2 `alkitab-suara/kuota/YYYY-MM.json`
  (CAS etag, bulan ikut waktu Pasifik), batas 900 rb (`ALKITAB_TTS_MONTHLY_CHARS`, maks 1 jt = gratis Google). Cron menit
  %10==7 nyicil 10 ayat (PB dulu, lalu PL) sampai 800 rb; 100 rb sisanya untuk pasal yang diputar user. Posisi cicilan:
  `alkitab-suara/v1/<voice>/progres.json`. Kuota habis/secret kosong → klien kembali ke Web Speech. ALKITAB_TB_OFF ikut
  mematikan suara. Teruji: tsc, lint, build, wrangler dry-run, Playwright (mock: ayat 1–2 audio, ayat 3 kuota → suara HP),
  logika cron/kuota di Node dengan R2 tiruan. Belum teruji: Google TTS asli (nama suara & kualitas id-ID), R2 asli, CPU
  paket Workers Free. Selesai ±4–5 bulan (TB ±4 jt karakter). Bos pakai Google Cloud dengan billing + budget alert.
  LGBLACK Tower: panel "🔊 Suara Alkitab" di tab Developer (doc `suara/alkitab`). Bos isi batas di Tower (`batasBos`),
  routine Developer menjalankan `node promo/tower.mjs suara [batasBos]` → `PUT/GET /api/promo/suara-alkitab` (x-promo-secret),
  Worker simpan di R2 `alkitab-suara/setelan.json` (0..1 jt, 0 = jeda). Berlaku paling lambat run routine berikutnya (harian).

- **2026-12-18 — 3.53.0 LIVE (deploy main #252, tanpa SQL): hero Ringkasan web ala anime + Leo punya otak sendiri.**
  Latar: tema alam per bulan (`scene/theme.ts` MONTHS) + tema tiap tanggal merah H-7..H+2 (`lib/season.ts` HolidayKey, Wafat
  dipisah dari Paskah; Ramadan = sisa bulan puasa). Ilustrasi di `public/hero/{bulan,hari}/*.webp`, WAJIB didaftarkan di
  `scene/images.ts` HERO_IMAGES (tanpa daftar = tidak dimuat). Ada: bulan 01 Danau Toba & 12 Bromo (AI dari Bos), 04 Wae Rebo +
  hari natal(dari Bos)/tahunbaru (dilukis kode: `scripts/hero-paint`). Sisanya fallback SVG animasi. Prompt sisa gambar: project
  files `hero-anime/prompt-gambar.md` (Bos bikin Februari bulan depan). Leo: 8 aksi baru di LeoMascot + `chooseAction` di LeoBuddy
  (puasa: tidak makan 04.30–18.00). /app tidak pakai SkyScene. Teruji: tsc/lint/build + Playwright (jam dipaku) desktop & HP.
  Belum teruji: performa animasi di HP asli.

- **2026-12-18 — 3.52.0 LIVE (deploy main #251, 952513d, tanpa SQL): Beranda HP lebih hidup.**
  BalanceCard /app pakai langit SkyScene (ikut jam), Leo kecil di header (prefs showMascot/seasonal, tutup mata saat saldo disembunyikan),
  emoji kategori di Transaksi Terbaru & tab Transaksi, `AccountLogo` (dipindah dari AddTransactionSheet) di WalletList & tab Aset,
  NotificationList melipat notifikasi sejenis (URL + emoji pembuka sama) di bawah yang terbaru, `formatShortIDR` di utils
  (Ringkasan web + Statistik/Transaksi HP). Teruji: tsc, build, Playwright dengan API di-mock (terang/gelap, lipat/buka notifikasi).
  Belum teruji: data asli, logo bank asli (mock memblokir domain luar), di HP asli. Lanjutan Leo/latar harian & hari raya → thread lain.

- **2026-12-18 — 3.51.0 di branch claude/project-thread-ixo0jg, BELUM deploy. PERLU SQL: `cloudflare/migrations/0050_notifications_deleted.sql`.**
  Hapus notifikasi (soft delete): `DELETE /api/member/notifications/:id` set `deleted_at`, `POST /:id/restore` mengosongkannya; GET & hitungan
  belum dibaca menyaring `deleted_at IS NULL`. Tanpa migrasi: GET jalan seperti dulu, DELETE → 503 "Hapus notifikasi belum aktif" (UI balikin item).
  UI di `NotificationList.tsx` (dipakai lonceng web + /app/notifikasi): tombol X (desktop muncul saat hover), geser kiri/kanan, animasi keluar
  + toast Urungkan 5 detik. Teruji: tsc, build, SQL di sqlite lokal, Playwright /app/notifikasi dengan API di-mock (hapus/urungkan/geser/reload).
  Belum teruji: D1 asli & di HP asli. Urutan deploy: jalankan SQL 0050 dulu, baru "gas" (urutan sebaliknya juga aman, cuma hapus belum aktif).

- **2026-12-18 — 3.50.0 LIVE (deploy main #249, d18a878, tanpa SQL; ikut live: 3.49.1 /mcp + 3.49.2 Next 16.4.6): Sesuaikan saldo di app HP.**
  /app/wallet: ketuk rekening non-kartu → `AdjustBalanceSheet` (keypad + centang harian + pratinjau), endpoint sama dengan web.
  Hitungan pratinjau dipindah ke `src/lib/balanceAdjust.ts` (dipakai juga AccountDetail web). Teruji: tsc/lint/build + Playwright
  dengan API di-mock (payload daily/expected benar, pratinjau 9 hari). Belum teruji: simpan nyata ke D1 / di HP asli.

- **2026-12-18 — 3.49.2 di PR #4, BELUM deploy (tanpa SQL): upgrade Next 16.4.2 → 16.4.6.**
  next + eslint-config-next dikunci 16.4.6 (advisory Next moderate berlaku s.d. ≤16.4.4; `^16.4.6` bebas resolve ke 16.5.3 → sengaja
  tidak, biar diff lockfile kecil). npm audit: `next` hilang (sisa wrangler/ws/zod/@capacitor/cli dll. belum disentuh).
  Teruji: tsc, build, smoke test Playwright halaman statis (landing, /membership/versi, /app, /app/versi, panduan). Belum diuji: login & data
  asli (butuh Worker). Satu deploy "gas" bisa membawa 3.49.1 (/mcp) + 3.49.2 sekaligus.

- **2026-12-18 — 3.49.1 di main, BELUM deploy (tanpa SQL): /mcp dari browser → 301 ke /panduan/mcp.**
  PR #2 (merge commit). `handleMcp`: GET/HEAD dengan Accept `text/html` (tanpa `text/event-stream`) → 301 + `Vary: Accept` +
  `no-store`; klien MCP (POST / GET event-stream) tetap seperti dulu. Tujuan: Search Console "4xx lainnya" untuk /mcp. Setelah live:
  cek `curl -sI -H 'Accept: text/html' https://www.leosiqra.com/mcp` = 301, lalu Validasi perbaikan di Search Console. Teruji: logika
  di Node (7 kasus), wrangler dry-run, tsc, build. Belum dicek di production. Next 16.4.2 masih kena advisory (build berhenti sekali).

- **2026-12-18 — 3.49.0 LIVE (deploy main #248, tanpa SQL): Sesuaikan saldo → transaksi harian.**
  POST /api/member/accounts/:id/adjust terima `daily: true` → `adjustAsDailyTransactions`: baris `pemasukan`/`pengeluaran` kategori
  "Pemasukan/Pengeluaran tak tercatat", dibagi rata per hari dari H+1 transaksi terakhir rekening (tanggal dibaca WIB:
  `date(substr(date,1,19),'+7 hours')`) s.d. hari ini, maks 60 hari, IDR/JPY per satuan utuh (sisa di hari terakhir). Satu batch:
  baris 1 pegang adjustRef (idempoten + guard saldo expected), baris 2..n `WHERE EXISTS(baris 1)`, saldo + users.total_* sekali
  (simetris dgn buildReversalStatements per baris). Tanpa daily = netral seperti dulu. UI: centang + pratinjau di AccountDetail (web saja,
  /app tidak punya Sesuaikan saldo). Teruji lokal: -800rb/10 hari = 10×80rb; +100rb/3 hari = 33.333/33.333/33.334; kirim ulang =
  duplicate; expected salah = 409; hapus 1 baris → saldo & total balik 80rb; tanpa transaksi → 1 baris hari ini; netral tetap jalan.

- **2026-12-03 — 3.48.0 LIVE (deploy main #247, tanpa SQL): Langganan mata uang asing.**
  Kolom `subscriptions.currency` sudah ada sejak 0024 & Worker sudah menerima `currency` — sebelumnya form tidak mengirimnya. SubEditor: pilihan mata uang (SUB_CURRENCIES), input desimal untuk non-IDR/JPY, perkiraan Rp (exchangeRateService), catatan "dipotong dari <rekening> dalam <mata uang rekening>". LanggananView & useFiturStatus: total dikonversi lewat `subAmountIDR` (kurs belum ada → null, tidak dihitung, bukan dianggap Rp). Teruji lokal: web tambah USD 19,99 dari BCA → tersimpan amount 19.99/USD, total Rp 325.837 @16.300; HP edit sheet OK. Catatan: `next build` sempat berhenti sekali dengan peringatan advisory Next 16.4.2 (moderate, fix ≤16.4.4+); jalan ulang lolos. Upgrade Next belum dilakukan — tanya Bos.

- **2026-11-30 — 3.47.4 LIVE (deploy main #246, tanpa SQL): desain Kanvas & Jejak Uang.**
  JejakUang: StatStrip, label kolom tengah diberi pill putih, font HP 15/13, XS HP [90,184,282]. FlowBoard: FLOW_H 78, ikon
  categoryVisual, head gradien, kolom 310/620, nilai HP pakai short(). Board: prop `fitWidth` (HP = pas lebar, mulai dari atas).
- **2026-11-29 — INSIDEN KEAMANAN GitHub (selesai di sisi akun).** GitHub mendeteksi login mencurigakan ke akun Lgblack21 →
  password direset paksa + akun di-flag ("cannot authorize a third party application"), push Claude 403 beberapa jam. Bos sudah reset
  password/2FA dan mengonfirmasi akun aman. Dicek setelah pulih: main tidak berubah (dc020d8), tidak ada branch yang mengubah
  .github/, workflow di main = 7 yang dikenal, semua commit 7 hari oleh Claude. Deploy #245 sukses (token Cloudflare masih jalan).
  Saran rotasi CLOUDFLARE_API_TOKEN/PROMO_SECRET/secret Actions lain + cek Audit Logs Cloudflare + scan perangkat: **ditutup
  2026-12-18 — Bos menyatakan aman, rotasi TIDAK dilakukan** (secret lama masih dipakai). Jangan tagih lagi kecuali ada tanda baru. Juga: build-android.yml tidak lagi terpicu oleh
  package.json (dulu tiap naik versi → puluhan APK debug).
- **2026-11-29 — 3.47.3 LIVE (run #245, 643d85a, tanpa SQL): desain Ringkasan + 4 halaman keuangan.**
  SkyScene v2: kota jauh bergeser (.sky-drift), jalan + lampu + mobil (.sky-car/-rev), pesawat (.sky-plane), scrim kiri per periode,
  kota diskalakan (CITY = tinggi × 0,5) di viewBox 0 190 1200 210; semua animasi baru mati saat reduced-motion. Hero min-h 270/320.
  Kartu Saldo/Keluar/Masuk berikon, HP: Saldo col-span-2. `StatStrip` (src/components/ui) dipakai Transaksi & Laporan. Lebar 4 halaman
  = max-w-6xl (Laporan dari 5xl, Rekening dari 4xl).
- **2026-11-29 — 3.47.2 LIVE (run #244, cd3cc67, TANPA SQL): reksa dana diisi uang.** AddInvestmentModal: reksa dana otomatis → input
  "Total dibeli (Rp)" + "NAB saat beli" (default NAB terbaru); quantity = uang ÷ NAB (6 desimal), price_per_unit = uang ÷ unit (modal
  pas). Manual → quantity = rupiah, ppu 1, unit 'Rupiah', nilai sekarang (Rp) opsional (penilaian otomatis tidak menyentuh: ppu 1 ≪ NAB).
- **2026-11-28 — 3.47.1 LIVE (run #243, 633d014, TANPA SQL): SBR/ST.** Obligasi › mode "SBR / ST":
  posisi exchange_code 'SBN' (stock_code = seri), quantity = nominal, ppu 1 → refreshInvestmentValues paksa nilai = nominal. Kupon &
  jatuh tempo → investments.payload_json {sbn:{kupon,jatuhTempo,mengambang}} lewat UPDATE terpisah (try/catch: kalau kolom tak ada di
  D1 prod, uang tetap tercatat). Daftar seri statis `src/lib/sbnRitel.ts` (18 seri SBR012T4…ST017T4, diriset 2026-11-28 dgn sumber
  Kemenkeu/DJPPR/KSEI/BI per baris). **Perlu dirawat manual:** tambah seri baru tiap penetapan (SBR016/ST018 dst.) dan ubah `BI_RATE`
  (5,75% sejak 2026-10-21) kalau BI Rate berubah — kupon tampil = max(batas bawah, BI Rate + spread). ST017 terbit 2026-12-09
  (ditandai "terbit 9 Des" sampai tanggal itu).
- **2026-11-28 — 3.47.0 LIVE (run #242, 184d930, TANPA SQL; workflow harga-pasar run #1 sukses = R2 terisi): reksa dana & obligasi/SBN harga otomatis.**
  Sumber: Pasardana (API publik tidak resmi — bisa berubah/diblokir; kalau gagal, nilai tetap yang terakhir). Data mentah 6,6 MB
  (reksa dana) + 20 MB (obligasi) terlalu berat untuk CPU Worker (paket Free) → `scripts/harga-pasar.mjs` meringkas di GitHub Actions
  (`.github/workflows/harga-pasar.yml`, tiap hari 01:23 UTC + manual) lalu POST /api/promo/market-data?kind=funds|bonds
  (x-promo-secret) → R2 `market/funds-v1.json` / `market/bonds-v1.json`. Perangkat: GET /api/member/market/funds|bonds (stream R2,
  disaring di perangkat). Posisi baru simpan kode: reksa dana stock_code = Id Pasardana + exchange_code 'RD'; obligasi stock_code =
  kode seri + 'OBL', quantity = nominal, price_per_unit = harga%/100, unit 'Nominal'. Penilaian (refreshInvestmentValues): RD → NAB
  (USD dikonversi), OBL → nominal × harga%/100 (tanpa harga = 100%). Catatan lama: reksa dana cocok nama hanya kalau ppu 0,2–5× NAB;
  obligasi lama hanya kalau ppu ≤ 2 — selain itu tidak disentuh. Rebook mempertahankan kode RD/OBL. **Setelah deploy: jalankan
  workflow "Harga reksa dana & obligasi" sekali** (R2 masih kosong sebelum itu → daftar di form kosong).
- **2026-11-28 — 3.46.1 LIVE (run #241, 1ecec4a, TANPA SQL).** CHANGELOG cuma logo & animasi Tim
  (aturan tanpa-pinjaman); fitur pinjaman di bawah ikut tanpa catatan rilis.
  - Ikon Tim baru (navy-emas lencana; PNG 512/192/180/maskable di public/images), manifest/theme navy #0f2a5c. `TimSplash`
    (src/components/tim) sekali per sesi, hormati reduced-motion, ketuk untuk lewati.
  - Petugas boleh cairkan pinjaman (staffLoanAllowed POST loans) — server paksa kas = kas Petugas, tanggal hari ini, by = Petugas;
    boleh MENAMBAH foto jaminan (n = jumlah foto) hanya di pinjaman yang pinjam_cair-nya by_staff_id = dia.
  - **Bayar bunga saja** (bulanan): POST loans/:id/bunga {amount, admin?, from_savings?} → entri `pinjam_bunga` (kas +, atau dari
    simpanan → simpanan_pakai payload.bungaId), admin perpanjangan opsional = `pinjam_admin` payload {bungaId, perpanjang}. TIDAK masuk
    LOAN_PAID_SQL (sisa tetap); jadwal index ≥ tertutup mundur 1 bulan (addMonthsYmd). Guard: due_dates_json & paid tak berubah,
    entry_key bunga:<req>. Payload simpan oldDates/newDates. DELETE loans/:id/bunga/:bid (pemilik): hanya bunga terbaru & hanya kalau
    jadwal masih = newDates → kas/simpanan/admin dibalik, jadwal kembali. Hapus pinjaman diblokir kalau ada bunga; hapus entri
    pinjam_bunga lewat Kas diblokir. Petugas boleh (kas dipaksa), tidak boleh dari simpanan. GET pinjaman + laporan kirim `bunga`;
    pendapatan()/rekapLaporan memasukkan bunga sebagai jasa & admin perpanjangan sebagai admin; Kas "Uang kas kita" ikut bunga.
    Tafsiran "tetap ada pilihan potongan dan simpanan": nominal bunga bisa dikurangi (potongan), admin perpanjangan opsional, bunga
    bisa dibayar dari simpanan — BELUM dikonfirmasi Bos; ubah kalau maksudnya lain.
  - **Level/poin anggota** (`poinAnggota` di lib/usaha/pinjaman.ts, dihitung di perangkat, tanpa tabel): +10 angsuran/bunga tepat waktu,
    +50 pinjaman lunas tanpa telat; Perunggu 0 / Perak 200 / Emas 500 / Platinum 1000 (ACC Bos "Ok"). Badge di menu Anggota +
    papan "Level & hadiah anggota". **Hadiah/THR**: POST peminjam/:id/hadiah (pemilik) → biaya category 'Hadiah anggota', ref_id
    anggota, kas −, cashEnough, entry_key hadiah:<req>; GET kirim `hadiah`; tampil di Kas usaha pinjaman; hapus = hapus biaya biasa.
- **2026-11-18 — 3.46.0 LIVE (run #240, e21a6d5, 2026-11-20, tanpa SQL): Sesuaikan saldo rekening.**
  `POST /api/member/accounts/:id/adjust {actual, expected, note, request_id}` (handleAdjustAccountToActual): baris transaksi
  type 'transfer', category 'Penyesuaian saldo', sub_category 'Penyesuaian Masuk/Keluar', target NULL, payload {adjustRef, before, after}
  → netral di semua laporan (sama dengan transfer), dibalik otomatis saat dihapus (side regex di buildReversalStatements; findTransferPair
  tidak memasangkan karena note tanpa "[..]"). Guard: idempoten via adjustRef, 409 kalau saldo berubah sejak dilihat (expected), tolak
  kartu kredit. UI: tombol "Sesuaikan saldo" di AccountDetail (web /membership/rekening). Juga: `/balance` lama kini menolak delta
  non-angka. Belum ada di app /app (wallet) — tambah kalau Bos minta.
- **2026-11-18 — Kas simpan pinjam: Admin/Simpanan nama+nominal + "Uang kas kita" LIVE run #239 3f8b476 (tanpa SQL, TANPA catatan rilis/bump, versi tetap 3.45.2).**
  Permintaan Bos: filter Admin & Simpanan cukup nama + nominal (admin hijau), total admin + cicilan = "Uang kas kita".
  `uangPinjaman()`/`RincianUang` di BerandaUsaha: admin = pinjam_admin + fees 'admin' pinjam_cair (pinjaman lama tanpa fees → seluruh
  `fee` = admin); simpanan = simpanan_masuk (+), tarik/pakai (−). Kartu hijau "Uang kas kita · periode" (admin + cicilan; simpanan
  titipan ditulis terpisah). Ringkasan PinjamanView: kartu hijau uang kas bulan ini; badge Admin hijau, Cicilan teal.
- **2026-11-18 — uang dipisah LIVE run #238 b173a17 tanpa naik versi (tetap 3.45.2, tanpa catatan rilis — permintaan Bos, tanpa SQL): uang dipisah per jenis.**
  Permintaan Bos: "uang admin, tabungan, dan cicilan dibuat terpisah". Dipilih opsi A = pemisahan TAMPILAN (alur kas tidak
  berubah). Ringkasan simpan pinjam (`uangTerpisah()` di PinjamanView): kartu Admin (bulan ini via `pendapatan().admin` + total),
  Cicilan (bulan ini = pokok kembali + jasa, dari-simpanan bila ada, total angsuran & jasa), Simpanan (dipegang = Σ borrower.savings,
  dipotong saat cair, dipakai, sudah diambil). Kas (BerandaUsaha): chip Semua/Pencairan/Admin/Cicilan/Simpanan/Modal & pindah,
  muncul hanya kalau ada entri pinjam_cair/angsuran; Admin & Simpanan juga menangkap potongan di `fees` pinjam_cair (label
  'admin'/'tabungan'). Bos minta rilis ini TIDAK dicatat: tidak bump versi, tidak ada entri CHANGELOG/Release. Opsi B (kas/rekening terpisah sungguhan per jenis) belum dibuat.
- **2026-11-18 — CHANGELOG tanpa pinjaman LIVE (d9cfce9, bersama kode 3.45.2; halaman versi 0 kata "pinjam").** Permintaan Bos: fitur
  simpan pinjam itu untuk dirinya sendiri, bukan produk Leosiqra → catatan versi yang khusus pinjaman DIHAPUS dari
  CHANGELOG (3.34.0–3.38.0, 3.41.2, 3.44.0, 3.45.0, 3.45.1), versi campuran dibersihkan (3.39.0 logo, 3.40.0 kas &
  kartu staf, 3.41.0 PWA Tim, 3.44.1 kartu staf), 3.45.2 jadi "Perbaikan kecil". Mulai sekarang JANGAN menulis fitur
  pinjaman di CHANGELOG. Fitur & kodenya TIDAK dihapus. Keputusan Bos: fitur TETAP terbuka untuk semua user;
  GitHub Release + tag versi pinjaman SUDAH DIHAPUS (Sinkron Release run #2, input baru `hapus_versi`:
  3.34.0–3.38.0, 3.41.2, 3.44.0, 3.45.0, 3.45.1 → 404); catatan Release 3.39.0/3.40.0/3.41.0/3.44.1/3.45.2 diperbarui
  dari CHANGELOG yang bersih.

- **2026-11-18 — 3.45.2 LIVE (tanpa SQL): koreksi jadwal.** Keluhan Bos (Juli Agustina): jadwal mulai 18 padahal bayar
  sejak 17. Jadwal kini boleh `>= disbursed_on` (create & PUT jadwal); PUT jadwal `all:true` boleh mengubah tanggal yang
  sudah tertutup angsuran (uang tak berubah). GeserForm: centang "Ubah juga jadwal yang sudah dibayar". LoanForm:
  angsuran pertama min = tanggal cair. Dites wrangler lokal. Data produksi TIDAK dicek (tidak ada akses D1 dari sesi).
  Smoke live bersih.

- **2026-11-18 — 3.45.1 LIVE (run #236, 97f8958, tanpa SQL): geser jadwal ke tanggal lebih awal.** GeserForm: batas minimum tidak lagi
  hari ini, cukup > tanggal pinjaman & > angsuran terakhir yang sudah tertutup (server memang sudah mengizinkan);
  mode Lebih lambat / Lebih cepat / Pilih tanggal; peringatan kalau tanggal sudah lewat. Dites Playwright lokal;
  smoke live bersih.

- **2026-11-18 — 3.45.0 LIVE (run #235, 1e5841c, tanpa SQL): kartu pinjaman + simpanan peminjam dengan peruntukan.** Kartu Pinjaman
  (`src/components/usahaku/KartuPinjaman.tsx`, contoh kartu kertas Bos, navy+emas): tab default di LoanDetail; kotak
  Ke-1..Ke-N dari `kotakAngsuran()` (pembayaran dibagi berurutan; tanggal & `by_name` pembayaran yang menutup kotak;
  payments GET kini menyertakan `by_name` & `from_savings`); cetak lewat jendela baru + stylesheet halaman.
  Tim: petugas otomatis (PinjamanView sama); penagih: GET `/api/staff/shops/:id/tagihan` kini + kolom kartu & `payments`
  pinjaman aktif (tanpa alamat) → tombol Kartu di StaffTagih. Dites Playwright penagih & petugas. Bos: admin = untuk pemilik, simpanan
  = untuk peminjam, keduanya opsional. LoanForm dibagi kartu Admin / Simpanan / Cicilan. `savings_policy`
  (bebas|lunas|akhir) disimpan di payload `simpanan_masuk`. `SAVINGS_LOCKED_SQL` = simpanan pinjaman aktif ber-policy
  lunas/akhir − yang sudah dipakai; tarik hanya dari (saldo − dikunci). Bayar pakai simpanan: `from_savings:true` →
  angsuran TANPA kas (account_id NULL, payload.fromSavings) + entri `simpanan_pakai` (ref borrower, payload loanId/payId;
  ikut dikurangkan di SAVINGS_SQL); hapus angsuran itu menghapus simpanan_pakai; hapus simpanan_pakai langsung ditolak.
  Petugas: from_savings 403. GET: borrowers.savings_locked, loans.savings_policy/savings_used. Dites wrangler lokal
  (kunci, lunas→tarik, pakai simpanan kas tetap, hapus → kembali, petugas 403) + Playwright form. Smoke live bersih. Jenis usaha kini "Simpan pinjam". **Belum**: data asli, cetak kertas.

- **2026-11-18 — 3.44.1 LIVE (run #234, ad0e522): kartu anggota/staf putih.** Keluhan Bos: kartu ungu gelap jelek, minta putih
  & tanpa "Dibuat dengan Leosiqra". `gambarKartu` (AnggotaView.tsx) digambar ulang: latar putih + glow aksen, motif
  gelombang samar, pita aksen bawah, foto berbingkai bayangan, nomor dalam kapsul aksen, QR berbingkai; teks merek
  dihapus. Dipakai kartu anggota & staf. Dicek render PNG lokal; smoke live bersih.

- **2026-11-18 — 3.44.0 LIVE (run #233, 1a0d923, tanpa SQL, bersama 3.43.0): pinjaman bulanan, bayar lunas,
  tabungan.** `frequency` + `bulanan` (kolom tanpa CHECK); `buatJadwal` bulanan (tgl sama, akhir bulan, libur → maju).
  Loans POST: `total` opsional (syarat angsuran×(kali−1) < total ≤ angsuran×kali → angsuran terakhir lebih kecil),
  `savings` → entri `simpanan_masuk` (TANPA gerak kas; cair net = pokok − admin potong − tabungan; fee + payload.fees).
  Saldo tabungan = SAVINGS_SQL (masuk via loan.borrower − `simpanan_tarik` ref borrower). `POST …/peminjam/:id/tarik`
  (pemilik saja; guard saldo + kas). Bayar lunas: `settle:true, discount` → nominal+potongan = sisa tepat, potongan ≤
  total−pokok; `UPDATE total = total − potongan` + entri `pinjam_diskon` (tanpa kas, payload.payId); hapus angsuran
  pelunasan memulihkan total & menghapus diskon; hapus diskon/simpanan_masuk langsung ditolak; batal tarik → kas +.
  Hapus pinjaman ditolak kalau tabungannya sudah diambil. Petugas: settle tanpa potongan, tarik 403. Catatan: potongan
  menurunkan total → jasa periode lama di Laporan ikut sedikit turun (proporsional). Dites wrangler lokal (semua
  skenario + saldo kas) + Playwright. Smoke live bersih; tarik tanpa login 401. **Belum**: data asli.

- **2026-11-18 — 3.43.0 LIVE (run #233, bersama 3.44.0): form tambah investasi.** Permintaan Bos: kolom input lebih ramah. Hasil
  audit: Catat transaksi (web `AddTransactionModal`, app `AddTransactionSheet`) sudah modern — tidak diubah. Yang
  membingungkan = form lama `OtherInvestmentModal`/`StockInvestmentModal`. Sekarang tambah BARU di GlobalModalWrapper
  (`saham` tanpa data, `investasi_lain`) & tombol Tambah di /membership/investasi/{saham,lainnya} → `AddInvestmentModal`
  (kekayaan) dengan `initialKind`; form lama tetap untuk edit/jual. AddInvestmentModal: rekening otomatis terpilih,
  keterangan "Tinggal …", panduan emas + harga/gram hari ini (dari refresh-prices). App: label sentence case
  (`Field`, `AccountPicker`), `NumberField` → `NumberInput` (pemisah ribuan), petunjuk emas. Dites build + Playwright
  (web emas tersimpan 5 g, app). Catatan: `next build` di sesi agen kadang berhenti dengan
  SecurityFatalError (nudge upgrade Next 16.4.2); ulangi build lolos; di CI tidak terpicu (cek ci-info). Bos belum
  memutuskan upgrade Next.

- **2026-11-18 — 3.42.0 LIVE (run #232, 3870aa5, tanpa SQL): nilai investasi ikut harga pasar.** Keluhan Bos: emas Antam tidak update.
  Akar: TIDAK ada mekanisme update nilai sama sekali (emas manual, saham/kripto hanya saat simpan). Worker:
  `refreshInvestmentValues()` — posisi `Beli/Pembelian` aktif non-deposito; emas (unit gram + kategori/nama emas) =
  `$.goldBuyback` user (metadata_json) atau PAXG×kurs/31,1035; saham = `fetchStockPrice`; kripto = CoinGecko
  `simple/price?symbols=` (cache edge per simbol 15 mnt; simbol dari "(BTC)" di nama atau peta nama umum). Update
  hanya current_value(_idr) dengan klaim `updated_at` — efek buku besar posisi beli cuma dari modal (dicek: hapus
  posisi mengembalikan modal, bukan nilai pasar). Endpoint `POST …/investments/refresh-prices {force}` (3 jam / force
  10 mnt), `PUT …/investments/gold-buyback {price|null}`. Cron 03:00 UTC `refreshAllInvestmentValues` (maks 300
  user). UI `src/components/investasi/NilaiOtomatis.tsx` di web Investasiku & app /app/investments. Dites lokal
  (emas, BBCA, BTC, AAPL USD; saldo & total users tak berubah; buyback; 401). Smoke live bersih; cron 10:00 WIB belum terbukti di produksi. Berikutnya: redesain
  form input (Tambah transaksi & Tambah investasi) — ACC Bos.

- **2026-11-16 — 3.41.2 LIVE (run #231, 79ef88f, tanpa SQL): Pinjaman tanpa admin.** LoanForm: segmen ke-3 `tanpa` → kirim
  `admin_fee 0, admin_mode potong` (Worker sudah menerima 0 dari awal). Detail: "Tanpa admin" kalau adminFee 0.
  Dites lokal: cair penuh, tanpa entri `pinjam_admin`. Smoke live bersih.

- **2026-11-16 — 3.41.1 LIVE (run #230, db18146, tanpa SQL; notif terverifikasi di produksi):** permintaan Bos, pasang aplikasi Tim jangan tombol tapi seperti notif →
  `TimInstall` jadi notifikasi atas (muncul 2,5 dtk, Pasang/Nanti/X/usap ke atas, snooze 7 hari di localStorage
  `leosiqra:tim-install-snooze`), dipasang sekali di `src/app/tim/page.tsx`.

- **2026-11-16 — 3.41.0 LIVE (run #229, 16d3c97, tanpa SQL): Tim di usaha pinjaman —
  jabatan Petugas.** Keluhan Bos: akun tim di usaha pinjaman malah dapat Kasir + Stok. Sekarang role `petugas`
  (STAFF_ROLES), rute `/api/staff/shops/:id/pinjaman/*` → `handleShopLoans(..., actor)` dengan allowlist
  `staffLoanAllowed()` (GET utama, peminjam POST/PUT, foto/KTP GET/PUT, daftar, loans/:id/pay, GET foto jaminan).
  Selain itu 403 "Hanya pemilik…". Angsuran petugas: kas dipaksa `staffKas()`, tanggal hari ini, `by` = staf.
  Role non-kasir ditolak di sale/expense/stock. UI: `PinjamanView` dipakai ulang di `StaffApp` dengan
  `PetugasCtx` (`src/components/usahaku/petugas.ts`) yang menyembunyikan Pinjaman baru/Pinjamkan/geser/hapus/arsip/
  ubah jaminan/kas; `shopLoanService` punya `setLoanApiRoot()`; `usePlan(skip)`. Kasir tidak lagi melihat usaha
  pinjaman. Dites wrangler lokal (izin satu per satu, kas dipaksa, kunci file tidak bocor) + Playwright (petugas
  mobile, kasir@pinjaman, pemilik tetap lengkap).
  + PWA Tim: `public/tim-manifest.json` (id/scope `/tim`), `src/app/tim/layout.tsx` (manifest, apple-touch-icon,
  appleWebApp), ikon `public/images/tim-{180,192,512,maskable-*}.png` (dibuat dari SVG via Playwright), tombol
  `src/components/install/TimInstall.tsx` (login & dalam aplikasi), `InstallApp` + `'tim'`. Chrome CDP:
  installability errors kosong (juga di produksi). **Belum**: pasang di HP Android & iPhone asli; Bos perlu ganti jabatan akun tim pinjaman ke Petugas.

- **2026-11-16 — 3.40.0 LIVE (run #228, e7c4cb8, SQL = 0049 yang sama): Tim —
  penagih, kas usaha per staf, kartu staf.** `shop_staff.kas_json` {shop_id: kas_id}, `staff_no` STF-001 urut,
  `photo_key` (R2 privat `tim/<owner>/<id>/…`), role `kasir|penagih` (role/kas tidak valid → 400, bukan diam-diam
  diganti). `staffKas()` = kas pilihan kalau masih aktif, selain itu kas utama. Rekening pribadi hanya wajib kalau ada
  usaha tanpa buku usaha. Penagih: `GET /api/staff/shops/:id/tagihan` (tanpa alamat/KTP/jaminan), `POST
  …/tagihan/:loanId/bayar` → `recordLoanPayment()` (dipakai bersama handler pemilik, anti-dobel `entry_key`);
  penagih DITOLAK server di sale/expense/stock (403). Ganti jabatan → sesi staf dicabut. Foto staf
  `/api/member/staff/:id/foto` PUT/GET/DELETE, hapus staf ikut hapus foto. UI: `TeamManager.tsx` (jabatan, kas per
  toko, foto, kartu staf via `KartuView` jenis STAF), `StaffApp.tsx` (`StaffTagih` + `TerimaForm`). Dites wrangler
  lokal (validasi, 401/404 foto, 403 penagih, double-tap 409, saldo kas naik, kick sesi) + Playwright (pemilik buat
  penagih → foto → kartu; penagih login mobile → Terima). **Belum**: HP asli, data asli. Smoke live bersih (foto staf & tagihan staf tanpa login → 401).

- **2026-11-16 — 3.39.0 LIVE (run #227, 89eed6a):
  Pinjaman — jaminan.** `shop_loans.collateral_json` {jenis, ket, nilai, photos[kunci R2], returnedAt}; GET mengirim
  `collateral` TANPA kunci (photoCount). Endpoint `…/loans/:id/jaminan` PUT/DELETE, `/jaminan/foto/:n` PUT/GET/DELETE
  (maks 3, urut, simpan bersyarat `collateral_json IS <lama>`), `/jaminan/kembali` POST (undo). Hapus pinjaman ikut
  hapus foto. UI `JaminanView.tsx`. Dites wrangler lokal + Playwright. **Belum**: HP asli. Menunggu "gas".
  + Bingkai logo toko ikut gambar: `src/components/usahaku/LogoUsaha.tsx` (`bacaTepi` = rata-rata warna tepi via canvas,
  Cloudinary CORS `*`), dipakai di 8 tempat (sidebar, daftar toko, kasir 2×, StaffApp 3×, LogoToko) + kartu canvas.

- **2026-11-16 — 3.38.0 LIVE (run #226, 26f2461): Pinjaman — anggota & kartu.**
  **SQL baru `0049_pinjaman_anggota.sql` — SUDAH dijalankan Bos di D1 Console (dikonfirmasi 2026-11-16)** (berisi juga kolom untuk 3.39 jaminan & 3.40
  tim; kode aman sebelum migrasi: `memberReady()` false → cara lama tanpa syarat anggota). Rancangan + ACC:
  `docs/rancangan/usahaku-anggota-jaminan-tim.md`. Worker: kolom anggota di GET (kunci file tidak dikirim),
  `PUT/GET …/peminjam/:id/foto|ktp` (R2 privat `pinjaman/<owner>/<id>/…`, KTP `no-store`), `POST …/daftar`
  (lengkap + consent → `AGT-0001` urut, unique index), arsip menghapus foto & KTP, `loans POST` menolak non-anggota
  (`not_member`). UI `AnggotaView.tsx` (wizard 4 langkah, `gambarKartu` canvas → PNG, dipakai juga untuk kartu staf),
  `src/lib/fotoKecil.ts`. Dites wrangler lokal (aturan, akses KTP 401/404, nomor urut, arsip) + Playwright wizard →
  kartu → unduh. **Belum**: data & HP asli (kamera). Berikutnya: 3.39 jaminan, 3.40 tim.

- **2026-11-16 — 3.37.0 LIVE (run #225, 0dc89ed, tanpa SQL): Pinjaman tahap 2c —
  geser jadwal.** Worker `PUT …/pinjaman/loans/:id/jadwal {due_dates, expected_paid}`: tanggal yang sudah tertutup
  (floor(paid/angsuran)) wajib sama, sisanya valid & urut; UPDATE dijaga `due_dates_json` lama + paid sama (409 kalau
  ada angsuran/jadwal baru). UI `GeserForm` (mundur N hari / mulai dari tanggal; default "mulai" kalau nunggak).
  Dites wrangler lokal (prefix, jumlah, urutan, paid basi, lunas, akun lain) + Playwright. **Tahap 2 selesai**
  (penagih akun tim = nanti).

- **2026-11-16 — 3.36.0 LIVE (run #224, cd700f5, tanpa SQL): Pinjaman tahap 2b —
  notifikasi pagi.** `sendShopLoanDigest` dipanggil dari cron per-menit di 00:00–00:09 UTC (07:00 WIB; trigger cron
  sudah penuh). Hitungan dari `due_dates_json` (json_each) − angsuran, satu push per pemilik, klaim
  `users.metadata_json $.loanDigestSent = tanggal`, toggle baru `prefs.notify.loans` (NOTIFY_KEYS + baris di
  Pengaturan › Notifikasi). Dites wrangler lokal dengan syarat jam dilepas sementara (dikembalikan): isi pesan,
  3× jalan = 1 notifikasi, opt-out, jalur tanpa jadwal hari ini. **Belum**: push sungguhan sampai di HP besok pagi
  (cek 17 Nov 07:00 WIB). Berikutnya: geser jadwal (3.37).

- **2026-11-16 — 3.35.0 LIVE (run #223, 4741fcf, tanpa SQL): Pinjaman tahap 2a
  — Laporan & Excel.** Worker `GET …/pinjaman/laporan?from&to` (pinjaman relevan + paid_before/paid_to + angsuran di
  rentang, maks ±800 hari). Hitungan `rekapLaporan` di `src/lib/usaha/pinjaman.ts` (jasa periode = jasaDiakui(paid_to)
  − jasaDiakui(paid_before)); Excel `src/lib/pinjamanXlsx.ts` (pakai helper `table` dari shopReportXlsx). Dites wrangler
  lokal + Playwright + isi Excel dicocokkan manual. **Berikutnya (ACC)**: notifikasi pagi 07:00 WIB (3.36), geser
  jadwal (3.37); penagih akun tim = nanti.

- **2026-11-16 — 3.34.0 LIVE (run #222, 7f0c02e): Usahaku jenis Pinjaman
  (tahap 1, PRO).** **SQL baru `0048_shop_pinjaman.sql` — Bos jalankan di D1 Console** (kode aman sebelum migrasi:
  halaman tampil "sedang disiapkan", endpoint 503). Worker: `handleShopLoans` (`/api/member/shops/:id/pinjaman`
  GET, `peminjam` POST/PUT/DELETE=arsip, `loans` POST, `loans/:id/pay`, DELETE loan tanpa angsuran); entri
  `pinjam_cair`/`pinjam_admin`/`angsuran` di `shop_entries`; hapus entri: cair/admin ditolak, angsuran → kas balik +
  pinjaman aktif lagi (ditolak kalau peminjam sudah punya pinjaman aktif baru). Unique index parsial = 1 pinjaman
  aktif per peminjam. UI: `PinjamanView.tsx`, hitungan `src/lib/usaha/pinjaman.ts` (jadwal pakai `hariLibur`).
  Dites wrangler lokal (kas kurang, dobel, >sisa, lunas, hapus, admin terpisah, FREE, akun lain 404) + Playwright
  terhadap Worker lokal. **Belum**: data asli; konfirmasi Bos sudah menjalankan SQL 0048; Laporan/Excel & notifikasi pagi (tahap 2).

- **2026-11-16 — 3.33.1 LIVE (run #221, 5935689, frontend saja):** kasir POS — panel
  kanan jadi keranjang (item, total, Bayar); detail bayar + struk di modal/sheet "Pembayaran". `Struk` dapat
  `onSaved` → keranjang dikosongkan begitu tercatat (cegah catat dobel kalau modal ditutup ×). Dites Playwright API
  tiruan (desktop & HP). **Belum**: data asli.

- **2026-11-16 — 3.33.0 LIVE (run #220, ab391de, tanpa SQL, Worker berubah: foto produk):
  tampilan Usahaku baru.** Daftar toko tanpa angka uang (Tim + Buat toko tetap). Di dalam toko ada menu samping
  (`UsahakuApp` TABS: beranda/kasir/tagihan/biaya/kas/stok/laporan/pengaturan, di hash; HP = laci ☰). `BerandaUsaha`
  dapat prop `view` (ringkasan/kas/biaya/tagihan). Kasir = layar POS (`KasirView` prop `onExit` → return awal: bar atas,
  katalog + panel struk `md:` kanan dengan total/tombol bayar menempel (`Struk` prop `panel`), menu ⋯; HP = bar keranjang
  + sheet). Mode kasir lama (non-Usahaku) tidak berubah.
  Foto produk: `ShopProduct.image` (https saja, `productImage` → `safeImageUrl`; data:image ditolak) di products_json,
  unggah via Cloudinary di ProductsForm; `keepProductImages` menjaga foto saat sinkron hook/MCP. **Worker ikut berubah**
  (tanpa SQL). Dites Playwright (unggah tiruan → payload products berisi image). Dites tsc + build + Playwright API tiruan 1366 & 390 px. **Belum**: data asli,
  Capacitor (safe-area) di HP sungguhan, unggah foto ke Cloudinary produksi.

- **2026-11-16 — 3.32.0 LIVE (run #219, 0758ebf, tanpa SQL baru): Usahaku R3 utang ke supplier (PRO). R3 SELESAI**
  (bon 3.30, pesanan & DP 3.31, utang 3.32). Catat biaya "Belum dibayar" → biaya tempo tanpa kas; Beranda kartu Utang
  ke supplier + Bayar (≤ sisa, kas tunai cukup); cron `sendShopUtangReminders` 10:00 WIB H-3/H-1. Dites wrangler lokal
  (--test-scheduled) + Playwright API tiruan. **Belum**: data asli; push pengingat sampai di HP.
  **Sisa Usahaku**: bon/pesanan dari akun tim + izin per akun tim; cek stok bahan di kartu pesanan; R4 (arus kas,
  neraca, impor marketplace, ekspor KUR/pajak).

- **2026-11-16 — 3.31.0 LIVE (run #218, 031c3f0, tanpa SQL baru): Usahaku R3 pesanan & DP (PRO).** Kasir "Jadikan
  pesanan", Beranda kartu Pesanan (+ DP, Diambil → jual bon + DP jadi bayar_piutang, Batal kembalikan/tahan), laporan.
  Desain teknis di `docs/rancangan/usahaku-r3-piutang-pesanan.md` (catatan 3.31). Dites wrangler lokal + Playwright API
  tiruan. **Belum**: data asli; cek stok bahan cukup di kartu pesanan. **Berikutnya (ACC)**: utang supplier (3.32).

- **2026-11-16 — 3.30.0 LIVE (run #217, df02f7f): Usahaku R3 bon pelanggan.** SQL 0047 (`ref_id`, `due_date`, `party`)
  sudah dijalankan Bos. Rancangan R3 + ACC: `docs/rancangan/usahaku-r3-piutang-pesanan.md`. Kasir pemilik "Bon · bayar
  nanti", POST `…/entries/:id/pay` (sisa dicek di batch), Beranda kartu bon + WA, laporan/Excel. Dites wrangler lokal
  (lengkap) + Playwright API tiruan. **Belum**: data asli; bon dari akun tim (UI kasir tim belum ada cara bayar).
  **Berikutnya (sudah ACC)**: pesanan & DP (3.31), lalu utang supplier (3.32).

- **2026-11-16 — 3.29.1 LIVE (run #216, bd9de15, tanpa SQL):** catat biaya dari kas tunai tidak bisa minus (atomik,
  `cashEnough` di `recordBookExpense`, kasir pemilik & tim) + 2 patch routine yang menunggu sejak 10 Nov ikut masuk:
  Olahragaku coba lagi setelah refund (`fitCharge` idem `#n`) & SEO satu `<h1>` di /auth. Antrean merge kini kosong
  dari dua item itu. Olahragaku belum dites ulang end-to-end (butuh AI gagal) — verifikasi = tes SQLite 10 Nov + review.

- **2026-11-16 — 3.29.0 LIVE (run #215, 0e30624): Usahaku R2 HPP.** Rancangan + keputusan Bos:
  `docs/rancangan/usahaku-hpp.md`. **SQL `cloudflare/migrations/0046_shop_costs.sql` — Bos bilang sudah dijalankan (2026-11-16)** (`SELECT name FROM sqlite_master WHERE name='shop_costs'`). Tanpa tabel: modal resep & modal per pesanan
  tetap jalan, kolom harga modal manual tampil "Modal · segera" (GET costs ready=false), PUT → 503.
  - Worker: `shop_costs` (pemilik saja — sengaja bukan `products_json` karena dikirim ke akun tim), `GET/PUT …/costs`
    (PUT PRO), `costSources/productUnitCosts/saleCost`, modal dikunci di `shop_entries.payload_json` (items[].cost,
    cogs, cogsSrc), `modal` per pesanan di POST …/sale (PRO, teks wajib angka), report kirim `costs` (harga modal saat
    ini, untuk toggle perkiraan — tidak menulis DB).
  - UI: laporan (laba kotor/bersih, cakupan, laba per produk & jalur, "Bahan & Stok" = persediaan), Pengaturan ›
    Produk kolom Harga modal, kasir "+ Isi modal pesanan ini", Excel.
  - Dites wrangler dev lokal + Playwright API tiruan. **Belum**: dengan data/akun asli; penjualan kasir TIM & webhook
    hanya dapat modal dari produk (tidak ada modal per pesanan); MCP tools belum tahu harga modal.

- **2026-11-15 — 3.28.6 LIVE (run #214, ae413be, tanpa SQL/Worker): laporan Usahaku** — badge naik/turun vs periode
  pembanding (`previousRange` di `src/lib/shopReport.ts`), per jalur jualan (+ lembar Excel "Per jalur"), banner belum
  cair, label "Laba kotor" → "Laba (dasar kas)". Dites Playwright dengan API tiruan (/app 1280 & 390) + unduhan Excel.
  **Belum**: dilihat dengan data asli; render /membership dengan API tiruan gagal (redirect onboarding — butuh mock
  lebih lengkap). **Berikutnya**: rancangan detail HPP (R2) untuk ACC Bos sebelum dikerjakan. Juga sesi ini:
  `docs/otak/gaya-tulis.md` (gaya tulis Bos) + Tower `otak/bersama.gayaTulis`.

- **2026-11-15 — 3.28.5 LIVE (run #213, 3b82e2d, tanpa SQL): kas tunai Usahaku tidak bisa minus** (keputusan Bos
  opsi 2). Ambil/pindah dari kas `kind='kas'` ditolak 409 `{code:'kas_kurang'}` kalau saldo kurang — syarat di INSERT
  baris buku (`cashEnough`), atomik. Bank/e-wallet/marketplace/deposit tetap boleh minus. UI TransferForm: Simpan
  dikunci + tombol "Catat penjualan yang lupa" (buka kasir). Dites wrangler dev --local (termasuk 2 klik bersamaan).
  **Belum**: tampilan kotak merah belum dilihat di browser; catat BIAYA dari kas tunai masih bisa bikin minus (di luar
  permintaan Bos). Juga sesi ini: `docs/otak/cara-berpikir.md` (model berpikir Bos) + Tower `otak/bersama.caraBerpikir`.

- **2026-11-15 — 3.28.4 LIVE (run #212, db8d406, tanpa SQL): fix saldo kas Usahaku** (temuan routine Dev 15-11).
  Hapus catatan buku yang memakai kas terarsip → 409 (dulu membalik saldo kas tersembunyi → total kas salah & usaha
  tak bisa dihapus); hapus penjualan membaca status/kas/net di dalam batch (race dengan "cair"). Dites wrangler dev
  --local (D1 schema-production + 0027–0045). Masih 🟡: ambil/pindah tidak cek saldo kas cukup (kas bisa minus).
  Akses GitHub akun routine sempat 403 → Bos menyambungkan Claude GitHub App (Only select repositories) → push jalan.
  Routine 11–14 Nov gagal usage limit (Bos: dibiarkan).

- **2026-11-10 — USAHAKU R1 PEMBUKUAN — 3.28.0 LIVE (run #208), 3.28.1 LIVE (filter tanggal). SQL 0045: Bos diminta jalankan (belum dikonfirmasi dengan query). Butuh SQL `cloudflare/migrations/0045_usaha_buku.sql`
  (Bos jalankan di D1 Console; tanpa SQL kode tetap jalan cara lama: book_ready=false).** Rancangan & keputusan Bos:
  `docs/rancangan/usahaku-pembukuan.md`.
  - Worker: tabel `shop_accounts` (kas usaha) + `shop_entries` (jual/biaya/setor/ambil/pindah/saldo_awal; amount=omzet
    kotor, fee=potongan marketplace, net=masuk kas, status menunggu=belum cair), kolom `shops.kind`/`channels_json`.
    Usaha dengan ≥1 kas usaha → `recordShopSale/Expense` menulis ke buku usaha (tidak ke transaksi pribadi); tanpa kas
    = cara lama. Kasir tim & webhook website → kas utama (is_default). Endpoint `/api/member/shops/:id/{book,accounts,
    transfer,entries/:eid[/settle]}`, `/api/member/shops/omzet?year=` (Pajak). Setor/ambil = transaksi pribadi type
    `transfer` (payload.shopEntryId) — dikunci dari hapus/ubah nominal di halaman transaksi (409) selama entri ada.
    Hapus usaha ditolak kalau kas masih bersaldo. Semua mutasi saldo bersyarat baris buku ada (entry_key unik → anti dobel).
  - UI: `src/components/usahaku/{UsahakuApp,BerandaUsaha,PengaturanUsaha,UsahaSheet}.tsx`, rute `/membership/usahaku` &
    `/app/usahaku` (FULLSCREEN), fitur baru `usahaku` (Worker PREF_FEATURES; pengguna Ladangku otomatis dapat Usahaku).
    Kasir (`KasirView` embedded, `Struk` + `BookSaleFields`): Langsung/Marketplace, biaya per baris, cair nanti, kas,
    harga reseller. `src/lib/usaha/jenis.ts` = 12 jenis toko (daftar terbuka). Tautan lama `/ladang/kasir|laporan` &
    `#usaha` dialihkan.
  - Dites lokal (wrangler dev --local, D1 dari schema-production + 0027–0033/0036/0045): saldo kas & pribadi cocok
    hitung manual (setor/ambil/pindah/cair/hapus balik), dobel ditolak, user lain 404, tanpa login 401, kasir tim &
    webhook masuk kas utama, laporan + omzet. Playwright web 1280 + Pixel 7 + iPhone 13: 0 error JS.
  - **3.28.3 LIVE**: `src/components/usahaku/LogoToko.tsx` di Pengaturan — unggah (Cloudinary,
    `uploadToCloudinary`) atau logo SVG otomatis (data URL ≤8.000, lolos `safeImageUrl`) → `style.logoUrl`. Logo juga
    di judul toko. Unggah Cloudinary belum dites (tidak ada di lokal); logo otomatis dites Playwright.
  - **3.28.2 LIVE**: daftar toko dirombak (UsahaView: hero gelap + kartu putih, tombol "Buka toko"
    bukan "Kasir"); GET /api/member/shops kini mengirim book_kas/book_day/book_month/book_cost per toko.
  - **3.28.1 LIVE**: Beranda tarik data per tanggal/bulan (`GET …/book?from&to` + `period` sum,
    maks 400 hari, 1.000 catatan). Akun tim tetap hanya `/tim` (kasir/biaya/stok usaha yang diberikan) — dicek:
    sesi tim ke `/api/member/*` = 401.
  - **Belum**: Ringkas Ladangku masih hanya menghitung penjualan lama (transaksi pribadi); HPP/laba per produk = R2;
    pesanan/DP/utang-piutang usaha = R3; impor Excel marketplace & neraca = R4. Kasir tim belum bisa pilih cara bayar
    (default tunai). Metrik R1 belum dicek dengan data produksi.

- **2026-11-10 — POSTING OTOMATIS IG + FACEBOOK — 3.27.4 LIVE (run #207, commit 2328f02). Secret IG_ACCESS_TOKEN/IG_USER_ID/FB_PAGE_ID sudah dipasang Bos; /api/promo/meta-check → enabled ig+yt+fb, IG ok @leosiqra_official, FB ok Halaman Leosiqra.**
  - Setup Meta (dikerjakan Bos, dipandu): app dev **Leosiqra Poster** (ID 971281122297773) di portofolio **Leosiqra**
    (business 1073773095480351, login FB "Leowenry Ganda"). Halaman FB **Leosiqra** (1434319926429016) & IG
    **@leosiqra_official** (IG user id 17841401198522641) MILIK portofolio lain **"Leo Wendry Siagian"**
    (734862643700163, login IG) → dibagikan ke Leosiqra sebagai mitra (akses penuh). Pengguna sistem **Leosiqra Poster**
    (61596122503801, Admin) diberi app + Halaman (Konten/Insight dll) + IG. Token System User (EAA…, tidak kedaluwarsa)
    sudah dibuat & disimpan Bos di catatan HP — JANGAN minta ditempel di chat.
  - Kode: `IG_ACCESS_TOKEN` berawalan `EAA` → semua panggilan lewat graph.facebook.com, tanpa ig_refresh_token.
    `FB_PAGE_ID` (baru) → Reels di Halaman (`stepFacebook`: start + unggah via file_url → cron berikutnya cek status →
    finish PUBLISHED). `enabled.fb`, Telegram ikut baris Facebook. `GET /api/promo/meta-check` (x-promo-secret) =
    cek token tanpa posting (baca username IG & nama Halaman). Dites wrangler dev lokal dengan token palsu → Meta 400
    "Invalid OAuth access token" (artinya jalur graph.facebook.com benar), tanpa secret 401.
  - (Selesai 10 Nov malam) **Urutan aman**: gas deploy dulu → Bos pasang 3 secret di Cloudflare (tipe *Secret*): `IG_ACCESS_TOKEN`,
    `IG_USER_ID=17841401198522641`, `FB_PAGE_ID=1434319926429016` → cek `/api/promo/meta-check` → video berikutnya
    di antrean (default 19:00 WIB) terposting ke IG + FB + YouTube. Antrean saat ini bersih (30 terposting, 1 batal),
    jadi tidak ada posting massal. **TERBUKTI 10 Nov 22:40 WIB**: video "Perjalanan Leosiqra" (naskah manual
    `promo/out/draft-perjalanan.json`, seed 1164027366) terbit ke YT (shorts/8ImMGKUtA_E), IG (reel/DfkO3aHE7EG),
    FB (reel/2365031984249809) — 2 putaran cron (container/unggah → publish). make.mjs kini pakai alimiter setelah
    loudnorm (render pertama gagal QA clipping -0.1 dBFS).
  - Metrik FB belum dikumpulkan (IG & YT sudah). `promo/setup-instagram.mjs` = cara lama (Instagram Login), tak dipakai.

- **2026-11-10 — RINGKASAN SESI OLAHRAGAKU (akun ini, 9–10 Nov) — baca ini dulu kalau lanjut Olahragaku.**
  - **Live**: 3.26.0 (R1+R2, run #202) → 3.27.0 (R3, run #203) → 3.27.1 (video, run #204) → **3.27.2 (gambar posisi
    awal statis, run #205, cek live: /olahraga/gerakan/*.webp 200 ±3–6 KB)**. Tidak ada yang menunggu deploy.
  - **SQL**: hanya 0044 (`fit_*`), sudah dijalankan Bos. Shift kerja & pengingat pakai `users.metadata_json`
    (`$.fitKerja`, `$.fitRemind`); target Makanku `$.mealTarget` ikut target program.
  - **Fitur**: profil tubuh + hitungan (hitung.ts), 20 metode + kuis (metode.ts/rules.ts), program 4 minggu AI
    (PRO, 5.000 koin), tab Latihan (40 gerakan, gerakan.ts), menu harian (gratis 1×/hari, ulang 300), evaluasi mingguan
    (1.500), tanya coach (3 gratis/hari, lalu 300), shift kerja (≤4 shift, jendela buka 1 jam sebelum shift),
    pengingat jendela makan (cron menit 0), video YouTube per gerakan (video.ts), gambar posisi awal (gambar.ts).
    Rancangan & keputusan Bos: `docs/rancangan/olahragaku.md`.
  - **Saldo OpenRouter Bos HABIS (10 Nov dini hari)** → program/menu/evaluasi/tanya coach membalas "AI sedang
    gangguan" dan koin member DIKEMBALIKAN otomatis (kecuali tanya coach jawaban kosong). Isi saldo = langsung jalan.
  - **Ilustrasi AI**: 138/160 dibuat (R2 `olahraga/gerakan/<key>/<0-3>`) sebelum saldo habis. Frame 2–4 TIDAK dipakai
    (orang berganti, plank lutut tergambar plank penuh, teks ngawur). Frame 1 dicek visual & bagus → dikecilkan
    384 px WebP (±5 KB) ke `public/olahraga/gerakan/<key>.webp` (35 file). **Belum ada gambar** (saldo habis):
    peregangan-hamstring-duduk, rotasi-bahu, cat-cow, child-pose, peregangan-pinggang-duduk (peregangan-dada sudah).
    Kalau saldo ada & mau lengkap: Admin › Olahragaku → "Buat yang belum ada" cukup frame 1 (frame lain tak dipakai —
    bisa diubah tombolnya agar hanya frame 0), lalu unduh `/api/fit/gerakan/<key>/0`, kecilkan dengan sharp
    (`resize(384).webp({quality:78})`), simpan ke public/olahraga/gerakan, tambah key di `src/lib/olahraga/gambar.ts`.
  - **3.27.3 — LIVE (run #206, commit 35155ec, tanpa SQL; cek live: /versi 3.27.3, frame webp 200)**: Bos minta ilustrasi bergerak. Semua 138 frame dicek visual satu per satu →
    21 gerakan dianimasikan dengan frame yang lolos (`ANIMASI_GERAKAN` di `src/lib/olahraga/gambar.ts`, file
    `public/olahraga/gerakan/<key>-<frame>.webp`, 46 file, 235 KB), 14 tetap statis karena frame lanjutannya salah
    peraga (plank-lutut, glute-bridge, calf-raise, angkat-kaki-samping, lunge, wall-sit, row-dumbbell, bicep-curl,
    leg-press, lat-pulldown, seated-row, march-duduk, ayun-lengan-duduk, push-up-dinding). Dites Playwright Pixel 7.
  - **Video**: 38/40 (semua bahasa Inggris, kanal fisioterapis/RS/pelatih). Kosong: naik-turun-tangga, wall-sit.
    Belum ditonton manusia: ayun-lengan-duduk, row-dumbbell, peregangan-dada, tinju-duduk, jalan-cepat, tendang-duduk.
  - **Belum terverifikasi di produksi**: kualitas program/menu/evaluasi/jawaban dari AI asli (belum ada yang beli
    program sungguhan), notifikasi pengingat jendela (lonceng & push), alur bayar koin nyata.
  - **Ide berikutnya (belum diminta)**: menu harian otomatis tiap pagi, rekam video sendiri untuk 10 gerakan utama
    (Tim Konten), video berbahasa Indonesia, statistik latihan mingguan, ganti 2 video kosong.

- **2026-11-10 — 3.27.1 Video gerakan — LIVE (run #204, commit 4e55562). Tanpa SQL.** Cek live: /versi 3.27.1, olahraga 200,
  chunk berisi youtube-nocookie. Branch `claude/friendly-galileo-omr8xf`.
  - Ilustrasi AI (Admin › Olahragaku) dibuat 138/160 sebelum saldo OpenRouter Bos habis, tapi **tidak layak**: orang
    berganti antar frame, plank lutut tergambar plank penuh, teks ngawur, ±800 KB/gambar. → TIDAK ditampilkan
    (gambar tetap di R2 `olahraga/gerakan/*`, endpoint & halaman admin tetap ada dengan catatan). Jangan lanjut buat.
  - Pengganti: `src/lib/olahraga/video.ts` — 40 gerakan, 38 video YouTube (kurasi web search, semua lolos oEmbed 200,
    kanal fisioterapis/RS/pelatih: NHS Plymouth, Margaret Martin PT, NASM, SilverSneakers, AskDoctorJo, NUH, dll.;
    semua bahasa Inggris), `naik-turun-tangga` & `wall-sit` = null (variasi di video tak pasti sama) → tombol cari.
    `GerakanMedia`: thumbnail i.ytimg.com dulu, iframe youtube-nocookie saat diketuk. Dites Playwright Pixel 7.
  - Belum ditonton manusia (dipilih dari judul/kanal): ayun-lengan-duduk, row-dumbbell (versi bangku), peregangan-dada,
    jalan-cepat (kanal kecil), tinju-duduk (workout 5 menit), tendang-duduk ≈ angkat-kaki-duduk. Cek & ganti di video.ts.

- **2026-11-10 — 3.27.0 Olahragaku R3 — LIVE (run #203, commit d963821). Tanpa SQL** (pakai tabel 0044 + `users.metadata_json`).
  Cek live: /versi 3.27.0, /membership|app|admin/olahraga 200, PUT /api/member/fit/kerja & admin gambar 401 tanpa login.
  Branch `claude/friendly-galileo-omr8xf`. Keputusan Bos: video = animasi ilustrasi AI (A) + tombol cari YouTube (B);
  menu harian gratis 1×/hari selama program (ulang 300); shift → jendela buka 1 jam sebelum shift mulai.
  - Worker: `$.fitKerja` {mode, shifts≤4, hari{tanggal→shift}, ingatkan} via `PUT /api/member/fit/kerja[/hari]`;
    `POST /fit/menu` (id `menu:<uid>:<tgl>` gratis; `ulang:true` 300 koin), `/fit/coach/eval` (1.500, idem & unik per
    minggu Senin), `/fit/coach/ask` (3 gratis/hari, lalu 300; jawaban kosong tidak di-refund); `fitCharge`/`fitRefund`/
    `fitAiJson`; `sendFitWindowReminders` di cron tiap menit saat menit 0 (klaim `$.fitRemind`, maks 40/run);
    `POST /api/admin/fit/gerakan-gambar` (admin, `generateStoryImage` → R2 `olahraga/gerakan/<key>/<0-3>`) + publik
    `GET /api/fit/gerakan/:key/:frame`. Harga di konstanta Worker (`FIT_EVAL_PRICE` dll.), dikirim ke klien lewat GET /fit.
  - Frontend: `program.ts` (sanitizeKerja, jendelaHari, sanitizeMenuHarian, sanitizeEvaluasi, senin), `KerjaCard`,
    `CoachCard` (di bawah kartu program), `GerakanMedia` (4 frame bergantian + link YouTube), `/admin/olahraga` (tombol
    "Buat yang belum ada", berurutan, lewati yang sudah ada; ±Rp650/gambar, 160 gambar).
  - Dites lokal (mock OpenRouter + gambar PNG tiruan, D1 lokal, Playwright Pixel 7 & 1280): menu gratis/duplikat/ulang
    −300/refund, evaluasi −1.500 + duplikat, tanya 3 gratis lalu −300, provider 500 → refund, jawaban kosong tidak
    refund, jam di luar jendela dibuang, shift malam → jendela 18–02 di prompt, admin gambar 403/200/skip, gambar
    publik 200 & key aneh 404, cron klaim `2026-11-10|buka` sekali; 0 error JS. **Belum dites**: notifikasi lonceng
    (tabel `notifications` tidak ada di D1 lokal), kualitas gambar & teks AI asli.
  - **Setelah deploy (Bos)**: buka Admin › Olahragaku → "Buat yang belum ada" (±160 gambar, ±Rp104 rb).

- **2026-11-09 — 3.26.0 Olahragaku (Rilis 1 + 2 dari 3) — LIVE (run #202, commit 4e44ae8). SQL 0044 dijalankan Bos
  (belum diverifikasi lewat query oleh dev).** Cek live: /membership/olahraga & /app/olahraga 200, /api/member/fit 401
  tanpa login, /versi 3.26.0. **Berikutnya: Bos uji beli 1 program dengan AI asli.** Branch
  `claude/friendly-galileo-omr8xf` (juga membawa c6fe32e langkah unshallow routine + triase audit 09-11).
  Rancangan & keputusan Bos: `docs/rancangan/olahragaku.md` (bagian 9).
  - **MIGRASI 0044 (`cloudflare/migrations/0044_olahraga.sql`)**, additive: `fit_profiles`, `fit_weights`
    (UNIQUE user+tanggal), `fit_programs` (index unik parsial 1 aktif/user), `fit_workouts`, `fit_coach` — 3 terakhir untuk
    R2/R3. Tanpa 0044: GET → ready:false (+prefill), tulis → 503, klien simpan di localStorage `leosiqra-olahraga`.
  - Worker `handleMemberFit` (`/api/member/fit*`): requireSession, `sanitizeFitProfile` (whitelist dari
    `src/lib/olahraga/types.ts`), FREE hanya 7 hari riwayat timbangan, prefill dari `$.healthProfile` + cek status-gizi
    Sehatku, `deleteFitForUser` dipanggil di reset data & hapus user admin. PREF_FEATURES + "olahraga".
  - Frontend: `src/lib/olahraga/{types,hitung,rules,metode,api}.ts` (hitung = Mifflin-St Jeor, IMT Kemenkes, batas
    1.200/1.500 kkal, maks 1%/minggu; rules = kunci metode per kondisi + tingkat lanjut butuh "rutin"; metode = 20
    metode, 104 pertanyaan), `components/olahraga/*`, rute `/membership/olahraga` & `/app/olahraga`, fitur id
    `olahraga`. **Makanku pindah ke Olahragaku** (tab Makan); Sehatku = Asuransi + Cek, `#makan` lama dialihkan;
    alias fitur lama `makan` → `olahraga`. Kebijakan privasi + poin data kesehatan.
  - Keputusan Bos: FREE hanya baca metode (+kuis); mengikuti = PRO + 5.000 koin (program AI, R2). Tombol "Ikuti" saat
    ini: FREE web → panel Paket, PRO → "segera hadir" (nonaktif). App HP tidak punya halaman beli PRO → teks saja.
  - Dites lokal (wrangler dev --local https + D1 skema produksi + 0033/0037–0040/0044, Playwright 1280 & Pixel 7):
    401 tanpa login, sebelum 0044 ready:false/503, validasi (tanggal 2026-02-30 ditolak — bug ketemu & diperbaiki),
    FREE 7 hari / PRO semua, IDOR hapus timbangan user lain → 404, hapus semua; UI: prefill dari Sehatku, hitungan
    cocok manual (P 36 th 158 cm 92,5 kg → BMR 1.572, TDEE 1.886, target 1.386), 5 metode terkunci untuk maag+pemula,
    kuis → hasil, saran alternatif hanya metode yang boleh, timbangan tersimpan, sehat#makan → olahraga#makan, HP tanpa
    overflow, 0 error JS (selain beacon Cloudflare Insights di localhost).
  - **R2 (sesi yang sama)**: `POST /api/member/fit/programs` (PRO, `PROGRAM_PRICE` 5.000 koin di `src/lib/olahraga/program.ts`,
    debit atomik idem `fit_program:<uid>:<request_id>` → OpenRouter gemini-2.5-flash/lite max_tokens 9000, 2 percobaan →
    `sanitizePlan` → batch tutup program lama + insert + set `$.mealTarget`; gagal → refund `refund:<idem>`),
    `/programs/:id/end`, `/fit/workouts` (kkal MET server). `src/lib/olahraga/gerakan.ts` 40 gerakan (tanpa gambar),
    `gerakanAman` (alat, kondisi, IMT ≥30/sendi → low-impact, jantung/pingsan → duduk/peregangan/MET ≤3). UI: sheet
    bayar di detail metode, kartu program aktif (tab Program), tab Latihan, `MakanBanner`. Dites dengan mock OpenRouter
    (salinan index.ts, URL di-sed ke 127.0.0.1:8790): FREE 403, terkunci/kuis 400 tanpa potong, AI ngawur & 500 →
    refund, sukses 6.000→1.000, id sama tanpa potong, koin kurang 402, klik ganda bersamaan 1× potong + 409, IDOR 404,
    gerakan palsu dibuang, dosis dibatasi, menu di luar jendela dibuang; Playwright Pixel 7 & 1280 alur beli → latihan →
    banner, 0 error JS. **Belum dites dengan model asli** (kualitas program Gemini sungguhan + waktu respons, timeout 90 s).
  - Belum: ilustrasi gerakan (butuh OpenRouter key di sesi atau dibuat setelah deploy), R3 (evaluasi mingguan
    1.500, tanya coach 3/hari lalu 300, pengingat jendela makan). Fakta konten yang perlu dicek Bos/ahli: batas gula
    50 g, protein 1,2–1,6 g/kg berat target, keto 20–50 g karbo, tahap 5:2 800 kkal (karangan, bukan standar).

- **2026-11-09 — 3.25.0 Pajak Center baru — LIVE (run #201, commit e9d2355, Release v3.25.0). MIGRASI 0043 SUDAH
  dijalankan Bos (dikonfirmasi 2026-11-09).**
  Branch `claude/pajak-center-20261109`.
  - **MIGRASI 0043 (`cloudflare/migrations/0043_tax_settings.sql`)**: tabel `tax_settings(user_id, year, data_json,
    updated_at, PK(user_id,year))`. Tanpa 0043: GET → ready:false, PUT → 503 not_ready, klien simpan di localStorage
    (`leosiqra-pajak-<tahun>`); setelan lama (`pajak-center-marital-status`, `-dependents`, `-pph21-<tahun>`) ikut terbawa.
  - Worker `handleMemberTax` (`/api/member/tax/settings?year=`): requireSession, `sanitizeTaxSettings` (whitelist,
    clamp, bulan 01–12, dokumen TAX_DOC_KEYS), maks 16 KB (413).
  - Frontend: `src/lib/pajak/rules.ts` (SEMUA angka aturan: PTKP, tarif Pasal 17, biaya jabatan 5%/6 jt, UMKM 0,5% /
    Rp500 jt / Rp4,8 M / 7 th, tenggat + geser hari kerja via hariLibur), `settings.ts`, `pajakXlsx.ts`,
    `components/pajak/PajakCenter.tsx` (5 tab). page.tsx lama (1197 baris) diganti; PajakKesehatan tetap dipakai.
  - Mode usaha `final` TIDAK masuk tarif progresif; `pembukuan` = omzet − Biaya Usaha masuk neto. Neto lama (semua
    pemasukan − pengeluaran) DIBUANG — salah untuk karyawan.
  - Dites: 18 kasus hitung manual (esbuild + node) cocok; E2E wrangler dev lokal (gaji 135 jt, omzet 675,85 jt, zakat
    2,5 jt) → UMKM 879.270, PKP 72,5 jt, PPh 4.875.000 cocok; setelan tersimpan di akun & bertahan reload; xlsx 4 sheet;
    HP 390 tanpa overflow; API tanpa tabel/401/400/413/sanitasi. Belum: cetak PDF dicek visual (pakai window.print biasa).

- **2026-11-09 — 3.24.0 Laporan Usahaku + PDF/Excel — LIVE (run #200, commit 0f7aad0, Release v3.24.0). Tanpa SQL.**
  Branch `claude/usaha-laporan-20261109`. (Rilis 2 berikutnya: Pajak Center baru — lihat "Langkah berikutnya".)
  - Worker `GET /api/member/shops/:id/report?from&to` (BACA SAJA, di handleShopRoutes → requireSession + cek
    `shops.user_id`): penjualan dengan items/pembeli/kasir/sumber dari payload_json, biaya per jenis, bahan & riwayat
    stok; maks ±400 hari & 5.000 transaksi (`truncated`). Dites wrangler dev lokal: 401 tanpa login, 404 toko user lain.
  - Frontend: `src/lib/shopReport.ts` (fetch + `summarize`), `components/ladang/LaporanUsaha.tsx` (rute
    `/membership/ladang/laporan?id=` & `/app/ladang/laporan?id=`), tombol "Laporan & unduh" di UsahaView.
    PDF = `window.print()` dengan CSS cetak (hanya `#laporan-sheet`, rincian mulai halaman 2).
    Excel = `src/lib/shopReportXlsx.ts`, **dependency baru `exceljs@4.4.0`** dimuat lewat import() build browser
    `exceljs/dist/exceljs.min.js` (shim tipe `src/types/exceljs-browser.d.ts`).
  - Dites E2E (wrangler dev --local + out, 21 penjualan/3 biaya): angka cocok manual (omzet 854.000, biaya 475.000),
    xlsx 6 sheet dibuka openpyxl, PDF 3 halaman, web 1280 & HP 390, 0 error JS.
  - Tes lokal: D1 lokal dibuat dari `cloudflare/schema-production.sql` + migrasi 0027/0029–0033/0036 + `ALTER TABLE
    accounts ADD sort_order`; butuh `.dev.vars` SESSION_SECRET (di-gitignore) dan `wrangler dev --local-protocol https`.

- **2026-11-09 — Tema TERANG untuk landing, /mulai, masuk & daftar (ikut 3.23.6) — LIVE (run #199, commit 0eae434,
  Release v3.23.6). Tanpa SQL.** Branch `claude/tema-terang-20261109` (berisi juga perbaikan blur 3.23.6 + hapus ScrollTilt).
  - Bos: "jangan hitam-hitam, buat putih, bersih tapi tetap keren". Navy dibuang: `Aurora` kini pastel
    (indigo .18 / amber .2 / ungu .14 + titik indigo), panel/pita auth & aside /mulai = gradien `#eef0ff → white →
    #fff5e4`, teks slate. Landing: hero terang, judul `.lp-ink` (indigo→ungu→emas, globals.css), tombol utama emas,
    kotak fakta putih, lengkung SVG dihapus, CTA penutup kartu pastel. `Navbar variant="clean"` (dulu "dark") = kaca
    putih + lambang LS + tombol emas.
  - Dites 1280×656 (landing, masuk, daftar, mulai) & 390×844: 0 error JS; gulir landing 60 fps/0 jank, login 60 fps.

- **2026-11-09 — 3.23.6 + landing: animasi tanpa kedip — LIVE (run #199). Tanpa SQL.**
  Branch `claude/landing-flicker-20261109`.
  - Bos: demo landing kedap-kedip/lag. Penyebab: blur yang di-render ulang tiap frame — `Aurora` (blob `blur-[90px]`
    yang bergerak), glow `blur-3xl` di belakang AppShowcase, transisi layar demo `filter: blur(6px)`, heroItem
    `filter: blur(10px)`, dan `backdrop-blur` di Navbar dark (fixed, di atas konten bergerak), tombol, kotak fakta,
    serta `FinanceChips`.
  - Semua diganti: Aurora = `radial-gradient` tanpa filter (hanya transform bergerak), glow = radial-gradient,
    transisi demo = opacity+y, Navbar dark = latar hampir pekat tanpa backdrop-filter, chip = `bg-white` tanpa blur.
  - Ukur rAF 12 s di 1280×656 (headless): landing 20 fps/±70 jank → 60 fps/0 jank; /auth/login 17 fps/93 jank →
    60 fps/0 jank. ATURAN: jangan pakai `filter: blur` / `backdrop-blur` pada elemen yang bergerak atau di atasnya.
  - Rekaman layar Bos (run #198): saat digulir jendela demo SEBAGIAN KOSONG/PUTIH → penyebab `ScrollTilt` (rotateX 3D
    + perspective + useSpring ikut scroll) pada lapisan 1120×680. ScrollTilt DIHAPUS (file juga). Gulir terus 8 s:
    20 fps/30 jank → 60 fps/0 jank. Jangan pasang transform 3D yang mengikuti scroll di elemen besar.

- **2026-11-09 — Landing: demo AppShowcase tampilan baru, pita kartu dicabut — LIVE (run #198). TANPA naik
  versi. Tanpa SQL.** Branch `claude/landing-showcase-20261109`.
  - Bos: hero ngelag karena pita kartu (`.auth-ticker` + FinanceChips ber-backdrop-blur) → pita & Leo di atas mockup
    DIHAPUS dari landing. Jangan tambah animasi berat di hero landing; ubah yang sudah ada.
  - `AppShowcase.tsx`: sidebar mockup pakai lambang `logo-emblem.png`, ubin ikon berwarna (`tint` per SCREENS, senada
    Sidebar.tsx), item aktif kartu putih + garis aksen, tombol "Catat transaksi" gelap + kartu profil PRO; header
    "Cari fitur… Ctrl K" + tombol Leo gradien (ganti "Tambah Cepat" hijau). Tinggi item tetap 42 px/langkah (kursor
    animasi bergantung ini). Tab HP pakai ikon bulat berwarna. `.auth-aurora` + `will-change: transform`.
  - Dites Playwright 1280×656 & 390×844: kursor tetap pas di menu, halaman tidak tergulir sendiri, 0 error JS.

- **2026-11-09 — Landing page (/) baru — LIVE (run #197). TANPA naik versi (keputusan Bos: landing di
  luar versi aplikasi) → CHANGELOG tidak disentuh, Release tidak dibuat. Tanpa SQL.** Branch `claude/landing-baru-20261109`.
  - Hero gelap navy-emas (`Aurora` dari AuthLayout), badge `.auth-shine`, judul sans + `.lp-gold` (globals.css), CTA
    emas, pita `.auth-ticker` berisi FinanceChips, AppShowcase + Leo mengintip + 2 kartu `paper-float`, FACTS kaca gelap,
    lengkung SVG ke bagian terang; marquee teks diberi berlian emas; CTA penutup navy + Aurora + tombol emas.
  - `Navbar variant="dark"` dirombak (dulu gaya Dark Luxury, tidak dipakai): kaca navy, lambang `logo-emblem.png`, link
    putih/amber, tombol Daftar emas. Halaman publik lain tetap `light`.
  - Bug lama diperbaiki: `AppShowcase` (HP) memanggil `scrollIntoView` tiap tab demo berganti → halaman ikut tergulir
    (sekarang 287 px saat dibuka). Kini hanya deretan tab yang digeser (`box.scrollTo`).
  - Dites Playwright 1280×656, 1440×900, 390×844: tanpa overflow-x, tanpa error JS, HP tidak lagi tergulir sendiri.
  - Banner "Pasang Leosiqra di HP" (komponen lama) masih menutup pojok kanan bawah — tidak diubah.

- **2026-11-09 — 3.23.5 Panel auth diam (sticky), form bergulir — LIVE (run #196, commit 380549f, Release v3.23.5). Tanpa SQL.**
  Branch `claude/auth-panel-diam-20261109`. Permintaan Bos: panel diam, form yang geser.
  - Aside `lg:sticky lg:top-0 lg:h-screen lg:self-start` (self-start wajib di grid supaya sticky jalan), isi tetap rata
    atas tanpa overflow-y. Layar ≤ 620px tinggi: subjudul keunggulan disembunyikan, pita & header dirapatkan.
  - Dites Playwright (gulir 500px di kolom form): 1280×656 login/daftar, 1100×540, 1440×900 → panel top 0, tombol
    kembali tetap di y=40 (540: y=24), keunggulan terakhir masih di dalam layar; HP tidak terpengaruh; 0 error JS.

- **2026-11-09 — 3.23.4 Perbaikan panel auth (regresi 3.23.3) — LIVE (run #195, commit 0f6dc0f, Release v3.23.4). Tanpa SQL.**
  Branch `claude/auth-panel-fix-20261109`.
  - 3.23.3 membuat panel `lg:sticky lg:h-screen lg:overflow-y-auto` + isi `justify-center` → di layar Bos (±1280×656)
    celah kosong besar di bawah logo & panel menggulir sendiri (logo hilang). Bos kecewa ("tambah hancur").
  - Sekarang panel ikut tinggi halaman (`lg:min-h-screen`, tanpa sticky/overflow), isi rata atas
    (`pt-[clamp(28px,7vh,72px)]`), kartu dekorasi `mt-auto` & tetap disembunyikan bila tinggi < 860px.
  - Dites Playwright 1280×656 (login, daftar, + gulir), 1100×540, 1440×900: tidak ada celah/tumpukan, 0 error JS.
  - Bos protes animasi hilang (kartu dekorasi tersembunyi < 860px). Diganti pita `.auth-ticker` (Tx/Voice/Budget/Balance
    ×2, 42 s) TEPAT DI BAWAH JUDUL (bukan di dasar panel — dasar panel = dasar halaman, di bawah layar), ikon PERKS
    `paper-float`, badge `.auth-shine` + `.auth-twinkle`. Layar < 760px tinggi: paragraf sub disembunyikan.
    Dites: pita terlihat & bergerak di 1280×656 (login & daftar) dan 1440×900.
  - PELAJARAN: tes di ukuran layar Bos (tablet landscape ±1280×650) DAN dalam keadaan digulir sebelum minta "gas".

- **2026-11-09 — 3.23.3 Logo & layar pendek halaman auth — LIVE (run #194, commit eaab081, Release v3.23.3). Tanpa SQL.**
  Branch `claude/auth-logo-20261109`.
  - Laporan Bos (tablet ±1100×540 CSS px): logo jelek, nama "Leo/siqra" dua warna jelek, panel kiri bertumpuk.
  - Aset baru `public/images/logo-emblem.png` (256 px, potongan lambang dari Logo-new.png, latar transparan) dipakai
    di `Brand` AuthLayout & header /mulai (tile putih). Nama polos "Leosiqra".
  - Panel brand: `lg:overflow-y-auto`, header & isi `shrink-0`, kartu dekorasi `[@media(max-height:860px)]:hidden`.
  - Dites Playwright 1100×540 (login, daftar, mulai), 1280×720, 1440×900, 390×844: tidak bertumpuk, 0 error JS.

- **2026-11-09 — 3.23.1 Langit Teduh + 3.23.2 /mulai senada — LIVE (run #193, commit bb2db55, Release v3.23.2;
  ikut 3.22.1 & 3.23.0). Tanpa SQL.** Rantai branch: mulai-lanjut → daftar-baru → teduh-langit → `claude/mulai-baru-20261109`
  (paling ujung, berisi semuanya).
  - Teduh `LangitHero` (ui.tsx): warna langit diinterpolasi dari tabel `LANGIT` (jam → 3 warna), matahari terbit 5.85 /
    terbenam 17.95 di busur kanan, tenggelam di balik 3 lapis bukit SVG, bulan sabit SVG (mask), bintang & bintang jatuh
    sesuai `gelap`, update tiap menit. `faseLangit` dihapus. Sapaan `sapaWaktu()` dipakai TeduhApp & AlkitabHome
    (sore sampai 18.15, lalu malam). Dites jam 05:30–21:00 dengan clock Playwright (Islam; Kristen tidak dites karena
    Alkitab butuh API).
  - /mulai: aside = gradien navy + `Aurora` (diekspor dari AuthLayout), sticky di laptop; frame HP bercahaya emas;
    logo tile putih + wordmark Leo/siqra; progress bar sampai emas. Dites web 1440 & HP 390, 0 error JS.

- **2026-11-09 — 3.23.0 Halaman daftar & masuk baru — LIVE (run #193). Tanpa SQL.**
  Branch `claude/daftar-baru-20261109` (di atas `claude/mulai-lanjut-20261109`).
  - Hanya tampilan `components/auth/AuthLayout.tsx` (dipakai /auth/register & /auth/login): laptop = 2 kolom, panel
    brand navy-emas sticky (aurora `.auth-aurora` di globals.css, 3 PERKS, TxChip/VoiceChip/BudgetChip) + form kanan;
    HP = pita gelap atas + kartu form `-mt-[120px]`. Props AuthLayout tidak berubah; logika form tidak diubah.
  - Klaim di panel dijaga faktual (Gratis 14 hari tanpa kartu kredit, verifikasi 2 langkah tersedia). Desain sendiri,
    bukan tiruan Oyenza.
  - Dites Playwright: register 1440 & Pixel-ish 390, login 1440 & 390, submit daftar (mock) → body benar + "Akunmu
    siap", 0 error JS.

- **2026-11-09 — 3.22.1 /mulai: isian tamu lama tidak lagi melompat ke langkah terakhir — LIVE (run #193).
  Tanpa SQL.** Branch `claude/mulai-lanjut-20261109`.
  - Laporan Bos: klik Daftar → langsung "Hari pertama, beres." Penyebab: `leosiqra-guest-onboarding.done` di
    localStorage → `setStep(LAST)` saat halaman dibuka. Sekarang `resumable` → kartu "Lanjutkan daftar / Mulai dari
    awal" di layar sambutan; "Ulangi dari awal" di langkah terakhir (`clearGuest`).
  - Dites Playwright (build lokal): kartu muncul, Lanjutkan → langkah terakhir, Ulangi/Mulai dari awal → Langkah 1
    + localStorage terhapus, reload tanpa kartu, 0 error JS. Sidebar.tsx ikut dirapikan Prettier (tanpa ubah perilaku).

- **2026-11-09 — 3.22.0 Menu samping baru — LIVE (run #192, commit f004177, Release v3.22.0). Tanpa SQL.**
  - `Sidebar.tsx` hanya tampilan: ubin ikon berwarna (fitur pakai `tint` features.ts, 4 halaman inti `KEUANGAN_TINT`),
    item aktif = kartu putih + garis aksen (layoutId `sidebar-active`), `GroupLabel`, kartu profil (pil Gratis/PRO).
    Logika menu/PRO/tamu/shortcut N tidak diubah.
  - Tombol "Cari fitur… Ctrl K" → `OPEN_PALETTE_EVENT` (`leosiqra:open-palette`) di CommandPalette; Tanya Leo jadi
    tombol ikon gradien di sebelahnya.
  - Bug lama diperbaiki: di `.web-dark` tombol Catat transaksi (bg-slate-950) berubah putih tanpa teks → `web-keep`.
  - Dites Playwright (build lokal, API mock): web 1440 terang/gelap, tablet 1000 (rel ikon), HP 390 (laci), tombol Cari
    membuka palet & fokus ke input, 0 error JS. Belum dicek: akun PRO (pil PRO + sisa hari), akun tamu.

- **2026-11-09 — 3.21.1 Stikerku: foto kamera/galeri bisa disimpan lagi — LIVE (run #191, commit 4bb871e,
  Release v3.21.1). Tanpa SQL.** Workflow dijalankan Bos (dispatch dari session cloud ditolak auto mode).
  - Penyebab: html-to-image `cacheBust` menambah `?waktu` ke URL gambar; `blob:` URL ber-query gagal di-fetch →
    "Gagal membuat gambar" setiap latar foto. Perbaikan: foto dikonversi ke data URL JPEG (sisi terpanjang 2160 px)
    saat dipilih (`photoToDataUrl` di `StikerApp.tsx`). Jangan kembalikan ke `URL.createObjectURL` untuk gambar yang diekspor.
  - Dites Playwright (build lokal, API mock): kode lama tidak ada unduhan; kode baru Galeri/Kamera → PNG 1080×1920
    berisi foto, 0 error JS. Belum dites: Bagikan (share sheet) di HP asli, foto HEIC.
  - Video "Perjalanan v1→v3.21" (1080×1920, 82 dtk) dibuat di session ini; skripnya tidak di-commit.

- **2026-11-09 — 3.21.0 Teduh baru (+3.20.1 pelafalan Alkitab) — LIVE (run #190, Release v3.21.0 09:37 UTC). Tanpa SQL.**
  - Teduh layar penuh (`/membership/teduh` masuk FULLSCREEN_PATHS) + dock; bahan UI bersama di
    `components/teduh/ui.tsx` (TeduhShell, LangitHero langit per waktu, AngkaNaik, CincinProgres, JedaSejenak,
    LembarTab, NomorAyat, CatatanPribadi). Animasi framer-motion, hormati `useReducedMotion`. JANGAN pasang
    `filter`/`transform` yang menetap di pembungkus konten — elemen `fixed` (lembar Pelajari) jadi terkurung.
  - Renungan harian: `lib/teduh/renungan.ts` (bahan renungan & langkah per tema = tulisan tim, bukan tafsir;
    catatan pribadi localStorage `leosiqra-teduh-catatan`).
  - Pelajari Al-Qur'an: tafsir Al-Mukhtasar QuranEnc (`scripts/teduh/build-tafsir.mjs` → `public/teduh/tafsir/t*.json`,
    tanpa diubah, tanpa nomor versi → dicatat tanggal salinan) + kata per kata langsung dari api.quran.com (publik,
    CORS *, arti per kata Inggris) + catatan. Pelajari Alkitab: rujukan silang OpenBible.info CC BY 4.0
    (`scripts/teduh/build-silang.mjs` → `public/teduh/silang/b*.json`, 6 teratas per ayat) + konteks perikop + catatan.
  - **Audio murattal**: `audioService` kini jatuh ke CDN publik `verses.quran.com/<qari>/mp3/SSSAAA.mp3` (9 qari,
    dicek 206) bila Worker 503 (kunci QF belum ada). Kalau kunci QF dipasang, otomatis pakai API QF.
  - Dites Playwright web 1440 + Pixel 7 (siang & malam): renungan, audio diputar, tafsir, kata per kata, catatan,
    jeda, pembaca surah + Pelajari, Alkitab renungan/ayat terkait/konteks (Alkitab pakai respons tiruan).

- **2026-11-09 — 3.20.0 API Indonesia + Alkitab TB — LIVE (run #189, commit 9b764fe; termasuk 3.18.0 & 3.19.0). Tanpa SQL.**
  - Bos sudah memasang secret `APIINDONESIA_KEY`. Respons API asli belum dicek dari sisi kita (butuh login akun
    produksi) — menunggu konfirmasi/screenshot Bos.
  - Keputusan Bos (eksplisit): pakai API Indonesia (apiindonesia.id), termasuk **Alkitab TB** selagi menunggu izin
    LAI (surat sudah disiapkan untuk Bos kirim ke info@alkitab.or.id; surat AYT ke ylsa@sabda.org). Bila ada
    keberatan → **takedown: tambah `ALKITAB_TB_OFF` = `1` bertipe SECRET** di dashboard Cloudflare (tanpa deploy; tipe Text akan terhapus saat deploy karena wrangler.toml punya [vars] tanpa keep_vars) → 451 + layar
    "Alkitab sedang disiapkan".
  - Worker `handleApiIndonesia`: `/api/member/libur`, `/api/member/teduh/sholat/kota`, `/api/member/teduh/sholat`,
    `/api/member/teduh/alkitab/kitab|pasal`. Header `x-api-key` dari **secret `APIINDONESIA_KEY`** (belum ada →
    503 unconfigured, klien pakai cadangan). Cache bersama caches.default (libur 7 hari, sholat 30 hari, Alkitab 7
    hari); limiter `apiid:user:` hanya saat cache kosong. Bentuk respons dari OpenAPI apiindonesia.id/openapi.json.
  - Klien: `lib/hariLiburApi.ts` (API menimpa data bawaan per tahun; `pakaiDataApi`, `liburStore`), JadwalSholat
    (cari 514 kab/kota → jadwal bulanan disimpan per bulan di localStorage; GPS → hitung lokal), `lib/teduh/alkitab.ts`
    + `components/teduh/AlkitabHome.tsx` (Kristen & Katolik `siap: true`; teks tidak disimpan permanen; progres
    pasal/tanda di localStorage `leosiqra-teduh-alkitab`; TTS Web Speech id-ID).
  - **Belum dites dengan API asli** (dites dengan respons tiruan + Worker tanpa kunci/kunci palsu/saklar takedown).
    Saat kunci terpasang: cek format `abbr` kitab (Worker menolak abbr di luar `^[1-3]?[A-Za-z]{1,12}$`), isi ayat
    tema (rujukan per nomor kitab kanon 1–66), dan field `ashr`/`ashar`.

- **2026-11-09 — 3.19.0 Tanggal merah + jadwal sholat — LIVE (run #189). Tanpa SQL.**
  - `src/lib/hariLibur.ts`: daftar SKB 3 Menteri 2026 (Setneg) & 2027 (Kemenag), dicek jumlah (17+8, 18+8) & nama
    hari. **Tambah tahun berikutnya saat SKB terbit (±September)**; tanggal Hijriah bisa digeser KMA → perbarui.
    Helper: isHariKerja, hariKerjaSebelum, rentangLibur (libur panjang), liburBerikutnya.
  - `components/libur/LiburCard.tsx` (Ringkasan web setelah HealthScoreCard, Beranda /app setelah WeeklyInsights;
    dihitung di browser via useSyncExternalStore — build statis tak tahu "hari ini") + modal kalender;
    `LiburHint` di /membership/recurring & /app/recurring.
  - Jadwal sholat: `src/lib/teduh/sholat.ts` (adhan 4.4.3 MIT; Subuh 20°, Isya 18°, Syafi'i, ihtiyat
    Subuh/Ashar/Isya +2, Dzuhur/Maghrib +3, pembulatan ke atas — dikalibrasi ke Bimas Islam Kemenag Jakarta Nov 2026,
    selisih ≤1 menit), lokasi localStorage `leosiqra-teduh-lokasi` (dibulatkan 2 desimal), `JadwalSholat.tsx`.
  - API Indonesia TIDAK dipakai (perantara berbayar per request); data diambil dari sumber aslinya.
  - Dites Playwright web + Pixel 7: kartu Natal 45 hari lagi / 4 hari, kalender 2027, hint rutin 25 Des → Rab 23
    Des, jadwal sholat GPS Bogor, 0 error JS.

- **2026-11-09 — 3.18.0 Teduh (Rilis 1: Al-Qur'an) — LIVE (run #189). Tanpa SQL.**
  - Data statis: `scripts/teduh/build-quran.mjs` dari `data/teduh/quran/` (Tanzil Uthmani 1.1 **XML** — basmalah di
    atribut `bismillah`, bukan bagian ayat 1; metadata Tanzil; QuranEnc `indonesian_affairs` v1.0.1-csv.1) →
    `public/teduh/quran/surah.json` + `s1..s114.json` (di-commit). Lisensi: Tanzil CC BY 3.0 verbatim + catatan hak
    cipta ikut di tiap file; QuranEnc: tanpa diubah, cantumkan versi, perbarui bila ada versi baru, tanpa iklan
    tak pantas. Kredit tampil di bawah halaman.
  - Pilihan agama & progres/tanda ayat **hanya localStorage** (`leosiqra-teduh-agama`, `leosiqra-teduh-quran`) —
    agama = data pribadi spesifik (UU PDP). Sinkron ke akun belum ada (butuh persetujuan eksplisit kalau dibuat).
  - Audio: Worker `GET /api/member/teduh/reciters|audio?surah=&reciter=` → Quran Foundation Content API (OAuth client
    credentials, cache 1 hari). **Butuh secret `QF_CLIENT_ID` + `QF_CLIENT_SECRET`** (opsional `QF_ENV=prelive`);
    tanpa itu 503 "Audio murattal sedang disiapkan." **Belum dites dengan API asli** (dites dengan audio tiruan:
    sorot, lanjut otomatis, ulangi, qari). URL relatif di-resolve ke `https://verses.quran.foundation/` — cek saat
    kunci ada.
  - UI: `components/teduh/{TeduhApp,QuranReader}.tsx`, `lib/teduh/{agama,quran}.ts`, rute `/membership/teduh`,
    `/app/teduh`, fitur id `teduh` (features + PREF_FEATURES + fiturCatalog + /app/more). Font Amiri Quran (OFL).
  - Agama lain: belum ada teks — Kristen/Katolik (LAI, TB berhak cipta; TL 1954 perlu cek), Hindu, Buddha, Konghucu
    menunggu sumber berizin. Jangan pakai teks/terjemahan tanpa izin; jangan buat isi kitab dengan AI.

- **2026-11-09 — 3.17.0 Ukuran teks LIVE (run #188, commit e390955). Tanpa SQL. Diff besar (±257 file) tapi mekanis.**
  - Codemod: SEMUA `text-[Npx]` (4.244×) → `fs-N` (N<20) / `fsh-N` (N≥20). Utility di globals.css:
    `fs-*` = N px × `--fs` (min 9px), `fsh-*` = N px × `--fs-h`. `--text-xs…9xl`, `text-label/caption` juga ×skala.
    **Mulai sekarang tulis `fs-13` / `fsh-24`, bukan `text-[13px]`** (yang lama tidak ikut setelan).
  - Skala: sedang (bawaan, baru) --fs .95 / --fs-h .88; kecil .9/.82; besar 1.06/1. `:root[data-teks=…]`.
  - `src/lib/textSizeBoot.ts` (skrip <head> di root layout, tanpa React) + `src/lib/textSize.ts` (`useTextSize`,
    useSyncExternalStore). UI: AppearanceView (judul baris Pengaturan → "Tampilan"), /app/profile Preferensi.
  - tailwind-merge: classGroups font-size + `fs`/`fsh` (utils.ts) → `cn('fs-13','text-sm')` menyisakan terakhir.
  - Dites Playwright: h1 Ringkasan 31,7px (sedang) / 29,5 (kecil) / 36 (besar), klik Kecil di Pengaturan & Besar di
    Profil HP tersimpan, 0 error JS. Belum dicek halaman satu per satu (mungkin ada teks yang sekarang terlalu kecil).

- **2026-11-09 — 3.16.1 LIVE (run #187, commit 2b04b06). Tanpa SQL.** `components/peta/MapControls.tsx`: tumpukan tombol (3D global
  semua tab + pitch, lapisan kepadatan `tempat-heat` (heatmap), Lokasiku (GPS sekali, marker `.peta-me`, tidak
  disimpan), kompas saat miring), `usePlaceLayers` (tiang `tempat-3d` per tempat, memudar zoom 13→14,5 karena
  `building-3d` gaya liberty muncul zoom ≥14). PlaceMap: `attributionControl:false` + kredit kecil sendiri
  (OpenFreeMap © OpenMapTiles © OpenStreetMap — WAJIB tetap ada, lisensi), prop `controls` (+/− hanya di picker).
  ThreeDToggle Rekap dihapus (pakai MapControls). Dites Playwright 1440 + Pixel 7, 0 error JS.

- **2026-11-09 — 3.16.0 Peta Belanja Rilis 3 (Rekap + 3D) LIVE (run #186, commit 2ca4aed; termasuk 3.15.1). Tanpa SQL.**
  - Worker: `POST /api/member/places/areas {points}` → `{areas, pending}`; reverse Nominatim zoom 14, kunci koordinat
    3 desimal, `caches.default` 90 hari (null 7 hari), maks 4 titik baru/panggilan berjeda 1,1 s, limiter
    `geo-area:user:` hanya saat ada titik baru. `parsePlaceArea`: Jakarta suburb=kec; Bandung district=kec &
    suburb=kel; Surabaya municipality=kec; kec kosong → dikelompokkan per kelurahan (label "Kel.").
  - Klien: `areaCache` (localStorage `leosiqra-peta-wilayah`, maks 600), `groupAreas` (pembanding periode
    sebelumnya, radius 80%), `components/peta/RekapView.tsx` (`useAreas` bertahap, `useAreaLayer`: circle 2D +
    fill-extrusion heksagon 3D, pitch 58°), tab Rekap di PetaApp.
  - Dites lokal Playwright 1440 + Pixel 7: 9 wilayah, Kec. Cilandak 46%, 3D + pilih wilayah, kembali ke Peta pitch 0,
    0 error JS; endpoint 401 tanpa login, cache kedua 0,36 s. Belum dites: beban Nominatim saat banyak user baru.
  - Berikutnya: belum ada rencana Peta lanjutan; tunggu masukan Bos.

- **2026-11-09 — 3.15.1 — LIVE bersama 3.16.0 (run #186). Tanpa SQL.** TransactionReviewForm (AI Scan/Voice app): kirim `date` dari
  saran AI (kolom Tanggal + "Hari ini", max hari ini) dan pakai `account_id` saran AI kalau milik user. Dites
  Playwright (respons AI dicegat): tersimpan 2026-11-05 di GoPay, lokasi struk tersimpan (source struk).

- **2026-11-09 — 3.15.0 Peta Belanja Rilis 2 (Jejak + lokasi otomatis) LIVE (run #185, commit 10273a0). Tanpa SQL.**
  - Worker: GET /api/member/places ikut `t.created_at` (jam di Jejak); `DELETE /api/member/places` = hapus semua lokasi
    user (transaksi utuh); `aiExtractTransaction` (foto saja) mengembalikan `suggestion.place {name,address}` dari struk.
  - `src/lib/places.ts`: `placePrefs` (localStorage `leosiqra-peta-zona`, `leosiqra-peta-otomatis` — TIDAK ke server),
    `zoneAt`, `nearestKnown` (±60 m), `MAX_AUTO_ACCURACY` 100 m, `dayTrips` (rute hanya dari perhentian berjam; yang
    dicatat di hari lain masuk `extra`).
  - `components/peta/PlaceDraft.tsx` (`usePlaceDraft` → chip + `commit(txId)`), dipasang di AddTransactionModal (web),
    AddTransactionSheet (app), input-cepat, TransactionReviewForm (AI Scan/Voice). Struk: alamat dicari via
    /places/search kalau GPS tidak dipakai.
  - `JejakView.tsx` (`useReplay`: rAF di luar React, layer `jejak`/`jejak-trail`, HUD), `LocationSettings.tsx`
    (otomatis, zona + radius, hapus lokasi lama di zona, hapus semua).
  - **Bug 3.14.0 diperbaiki**: `.peta-pin{position:relative}` menimpa `position:absolute` marker MapLibre → pin
    bertumpuk dan tergeser ke bawah (makin banyak pin makin jauh). Sekarang `absolute`.
  - Dites lokal (Playwright 1440 + Pixel 7, TZ Jakarta): Jejak 7 Nov, putar ulang sampai Selesai, setelan otomatis,
    zona Rumah → chip "Di zona Rumah", di luar zona → "Uniqlo Senayan City · ±18 m", hapus semua (26→0, transaksi
    45 tetap), 401 tanpa login, 0 error JS. Belum dites: baca alamat struk (butuh OpenRouter), GPS HP asli.
  - Berikutnya: Rilis 3 (rekap per kecamatan + 3D).

- **2026-11-09 — 3.14.0 Peta Belanja (Rilis 1 dari 3) LIVE (run #184, commit 5e4ed17).**
  - SQL 0042 (`tx_places`) dijalankan Bos di D1 Console sebelum deploy (belum diverifikasi lewat query).
  - Keputusan peta: coba MapLibre + OpenFreeMap + Nominatim dulu; kalau pencarian jelek → ganti pencarian saja
    (HERE/Foursquare/Photon), Google paling akhir (billing + ToS: data Places wajib di peta Google, tak boleh disimpan).
  - Rilis 2 yang disepakati arahnya: auto-lokasi saat catat (opt-in, hanya transaksi hari ini, akurasi ≤100 m),
    Zona Rumah/Kantor + radius (disimpan di perangkat, tidak dikirim ke server), tab Jejak + putar ulang,
    alamat dari struk, tombol Hapus semua lokasiku. Pin otomatis 'diam 20–30 menit' TIDAK (butuh lokasi latar
    belakang: web tak bisa, Play Store ketat).
  - Worker: `handleMemberPlaces` — `GET /api/member/places?days=`, `PUT|DELETE /api/member/places/:txId` (cek pemilik
    transaksi), `GET /api/member/places/search?q=` (proxy Nominatim, countrycodes=id, cache 30 hari di caches.default,
    rate limit `AI_PARSE_RATE_LIMITER` key `geo:user:`). Hapus transaksi → `deletePlacesForTransactions`.
  - Frontend: `src/lib/places.ts` (groupPlaces: nama sama ≤150 m / tanpa nama ≤40 m, lewati investasi),
    `src/components/peta/{PlaceMap,LocationPicker,PetaApp}.tsx`, rute `/membership/peta` + `/app/peta`, tombol
    "📍 Tandai lokasi di sini" di AddTransactionModal (pengeluaran). Fitur id `peta` (features + fiturCatalog + /app/more).
  - MapLibre GL 6.15.0 + gaya OpenFreeMap (gratis, atribusi OSM). Worker MapLibre disalin ke
    `public/maplibre-gl-worker.mjs` oleh `predev`/`prebuild` (`scripts/salin-maplibre-worker.mjs`, file di-gitignore +
    eslint ignore) dan dipakai via `setWorkerUrl`. Kotak peta harus `h-full w-full` (CSS maplibre memaksa
    `position:relative`, jadi `absolute inset-0` membuat tinggi peta salah).
  - Dites lokal (wrangler dev --local + Playwright 1440 & Pixel 7): peta & pin tampil, pilih pin, Tandai → GPS →
    Simpan (pin 5→6), API 401/400/404 benar, 0 error JS. Belum dites: GPS di HP asli, Nominatim dari Worker produksi.
  - Berikutnya: Rilis 2 (struk baca alamat + tab Jejak/replay), Rilis 3 (rekap per kecamatan + 3D).

- **2026-11-09 — 3.13.0 LIVE (run #183, commit 1b7b25b). Tanpa SQL.** Rapor Keuangan
  (rute tetap `/membership/cek-keuangan`, fitur id `cek`): `src/lib/rapor.ts` (7 indikator, bobot WEIGHTS, nilai
  A–E, mode penuh/perkiraan/kosong, prevScore, `simulate`) + `CekKeuanganApp.tsx` ditulis ulang. Batas = pedoman umum
  (bukan kutipan buku OJK). Dites Playwright 1440/1000/Pixel 7, 0 error JS. Akun tes lokal diubah GUEST→ACTIVE (lokal).

- **2026-11-08 — 3.12.3 LIVE (run #182, commit dab329b). Tanpa SQL.** `SIDEBAR_LIMIT = 6` + `sidebarFeatures()` di
  features.ts; sidebar "Fitur lainnya +N"; halaman /membership/fitur menyembunyikan fitur yang sudah di sidebar (+ menu
  Keuangan & Catat), kolom diseimbangkan otomatis. Label PRO (akun Gratis, `usePlan` / profile di Sidebar) dari
  `Fitur.pro` di fiturCatalog — hanya fitur yang jatahnya memang lebih besar di Worker (AI_LIMITS, STORY_AI, SW_LIMITS,
  STAFF_LIMIT); tidak ada fitur yang terkunci. Belum dites dengan akun PRO (label harus hilang).

- **2026-11-08 — 3.12.2 LIVE (run #181, commit 9913184). Tanpa SQL.** Sidebar: maks 5 fitur (+ fitur yang sedang
  dibuka) lalu "Semua fitur +N" (`/membership/fitur`). Halaman Semua fitur = hanya tombol, kolom tetap (LAYOUT3/LAYOUT2),
  tanpa sakelar/animasi/kartu saran; atur fitur menu tetap via Pengaturan → Fitur. /app/more (HP) masih versi 3.12.0
  (strip saran + cari) — belum disamakan.

- **2026-11-08 — 3.12.1 LIVE (run #180, commit 737911c). Tanpa SQL.** "Atur fitur" di sidebar → `/membership/fitur?atur=1`
  (mode Atur langsung; kartu "Fitur kamu" disembunyikan saat Atur). Pop-up Pengaturan → Fitur diberi tombol ke tampilan
  baru. Belum dites klik sidebar dengan akun aktif (akun tes = tamu, menu fitur tersembunyi).

- **2026-11-08 — 3.12.0 LIVE (run #179, commit 8baa83e; termasuk 3.11.1). Tanpa SQL.**
  - Semua Fitur baru: `src/lib/fiturCatalog.ts` (katalog per tujuan, `since` untuk lencana Baru, riwayat buka di
    localStorage `leosiqra-fitur-dibuka`), `src/components/fitur/{FiturHub,useFiturStatus,CommandPalette,AppSaranStrip}`.
    Ctrl/⌘+K global di layout membership (di /membership/fitur memfokuskan kolom cari). App: /app/more ditambah
    strip saran, cari, status & lencana. Halaman Fitur/Kanvas/Cek belum masuk WEB_DARK_READY (isi tetap terang).
  - Dites Playwright 1440/1000/Pixel 7: status terisi, saran, Atur (sakelar), cari, palet → Pajak Center, 0 error JS.
- **3.11.1 (ikut rilis 3.12.0):**
  - FlowBoard kosong di 3.11.0 (wadah `flex-1` tanpa tinggi) → `absolute inset-0`. Tab Kanvas h-9, tidak terpotong.
  - Mode fokus web ≥768px: event `leosiqra:focus-mode` {on}; layout menggeser `main` (md:ml-[400px]) dan Sidebar
    `focusHidden`; panel jawaban fixed kiri 400px meluncur masuk (delay 150ms), Esc/✕ menutup. HP tetap sheet bawah.
  - `chapterProgress.done` kini juga untuk bab tanpa kartu yang dihitung (bab hitungan saja).
  - Dites Playwright 1440, 1000×668, Pixel 7: sidebar −288/−84 saat panel buka, kembali 0 saat tutup, 0 error JS.

- **2026-11-08 — 3.11.0 LIVE (run #178, commit f8551dd): Kanvas v2 + Cek Keuangan. Tanpa SQL baru (pakai 0041).**
  - Kanvas web tidak lagi layar penuh (dihapus dari FULLSCREEN_PATHS); app tetap layar penuh. Tab + picker template,
    `?id=` / `?baru=<template>` (dipakai saran kartu akhir).
  - Template v2 (`src/lib/kanvas/templates.ts`): kartu data/tanya/cek/tugas/angka/hitung/info; selesai = dijawab,
    dilewati (`done['skip.<id>']`), atau angka otomatis tersedia. Persiapan Nikah 7 bab (id `nk*`) — jawaban 3.10.0
    tidak terbawa (id lama). Acuan rasio ditulis sebagai pedoman umum; kutipan buku OJK dari Oyenza TIDAK disalin.
  - Komponen: Board (focus/onReady), cards (bab berwarna, Leo di Mulai, kartu akhir gelap), Panel, FlowBoard,
    useFinance, CekKeuanganApp. Fitur id baru `cek` (features.ts + PREF_FEATURES Worker).
  - Dites lokal Playwright web 1440 & Pixel 7: alur Bab 1–3 dengan auto-lanjut, Bab 4 terlewati otomatis (angka
    terisi), navigasi bab, kartu akhir + saran, reload tersimpan, 0 error JS. Belum dites: dark mode v2, perangkat asli.

- **2026-11-08 — 3.10.0 LIVE (run #177, commit 22bddf6). PERLU SQL 0041 (Bos konfirmasi dengan "gas").**
  - Cek live: `/api/member/canvas` tanpa sesi 401, bundle /membership/kanvas berisi "Arus Uangku".
  - **MIGRASI 0041 (`cloudflare/migrations/0041_canvases.sql`)**: tabel `canvases` (id, user_id, template, title,
    state_json, rev, created_at, updated_at). Tanpa 0041: GET daftar `{ready:false}` → klien menyimpan kanvas di
    localStorage (`leosiqra-kanvas-v1`) dengan banner "disimpan di perangkat ini" (dites).
  - Worker `handleMemberCanvas` (/api/member/canvas[/:id]): requireSession, semua query `AND user_id = ?`, maks 30
    kanvas (dicek di dalam INSERT…SELECT, uji 31 paralel → 29 masuk), id UUID klien (ulang = 200), PUT dengan `rev`
    (basi = 409, klien memuat versi server), state disaring `sanitizeCanvasState` (kunci regex, ≤1000 char jawaban,
    angka finite, koordinat ±20000, ≤40 catatan, warna whitelist), maks 48 KB (413). `kanvas` masuk PREF_FEATURES.
  - Frontend: `src/lib/kanvas/{data,templates,service}.ts`, `src/components/kanvas/{Board,cards,KanvasApp}.tsx`,
    halaman `/membership/kanvas` (FULLSCREEN_PATHS) & `/app/kanvas`, fitur id `kanvas` (default menyala; user yang
    sudah menyimpan pilihan fitur perlu menyalakannya). Rute di dalam halaman via `?id=` / `?arus=1`.
  - Template: id kartu = kunci jawaban tersimpan, JANGAN diganti. Fakta regulasi yang dipakai: Kontak OJK 157 /
    WA 081-157-157-157, LPS Rp2 M, PNBP nikah di luar KUA Rp600rb, PP 55/2022 omzet ≤ Rp500 jt bebas PPh final.
  - Dites lokal (D1 0041 & tanpa 0041; Playwright web 1440, Pixel 7, dark mode): API (401 anon, dobel, 409, 413,
    sanitasi), buat/isi/centang/catatan/seret/reload tersimpan, Rapikan, Arus Uangku 3 periode (HP: tata letak
    atas-bawah), hitung KPR dicek manual. 0 error JS (selain kurs eksternal yang memang diblokir di tes).
    Belum dites: dua perangkat sungguhan bersamaan, gestur cubit di HP sungguhan.

- **2026-11-08 — 3.9.0 LIVE (run #176, commit b7a84c5). PERLU SQL 0040 (Bos konfirmasi dengan "gas").**
  - Cek live: beranda 200, `/api/member/health/checks` tanpa sesi 401, string 3.9.0 & kartu "Kesehatan & Asuransi" ada di bundle.
  - **MIGRASI 0040 (`cloudflare/migrations/0040_health_followup_results.sql`)** — jalankan di D1 Console SETELAH 0038
    & 0039: `health_claims.followup_at`, `health_checks.results_json`. Tanpa 0040 kode tetap jalan (fallback
    `isMissingColumn`): angka hasil tidak tersimpan (respons `results_saved:false`, toast memberi tahu), pengingat
    klaim dilewati diam-diam.
  - Pajak Center: `src/components/pajak/PajakKesehatan.tsx` (data `healthService.summary(year)`).
  - Cron harian `sendClaimFollowups`: klaim `diajukan` ≥14 hari, 1 UPDATE…RETURNING, maks CRON_HEALTH_USERS user,
    ikut toggle notify.bills, diulang tiap 14 hari selama masih diajukan. Badge di AsuransiView.
  - Angka hasil cek: `CHECK_RESULT_FIELDS` (Worker) = `RESULT_FIELDS` (healthChecks.ts), angka di luar batas dibuang
    server-side, field asing diabaikan. Grafik tren + IMT (Kemenkes) di CheckSheet. Tanpa label diagnosis tensi/gula.
  - Stikerku "Bln lalu" (`computeStoryStats(…, past)`, `?periode=bulan-lalu`). TIDAK ada push baru: push rekap
    tanggal 1 yang sudah ada (`sendInsightPushes`) diarahkan ke stiker kalau fitur stiker menyala (tetap 1 push/bulan).
  - Dites lokal (wrangler + D1 lokal 0040 & tanpa 0040, Playwright Pixel 7 & web 1366): sanitasi angka, fallback,
    cron klaim (lama ditandai, baru tidak, tidak dobel), SQL flag stiker (array/tanpa/rusak), UI 0 error JS.
    Belum dites: cabang tanggal 1 sendInsightPushes end-to-end (butuh tanggal 1); push di HP sungguhan.
  - Berikutnya: **Kanvas (3.10.0)** — diagram arus uang "Dari catatanmu" + papan rencana bertemplate (Persiapan Nikah
    dst.), pan/zoom, jawaban tersimpan di akun. Desain sendiri, referensi Oyenza hanya konsep.

- **2026-11-08 — 3.8.0 LIVE (run #175, commit e4b191a, Release v3.8.0): Stikerku fitur sendiri. Tanpa SQL.**
  - Stikerku jadi fitur terpisah: `/membership/stiker` (FULLSCREEN_PATHS) & `/app/stiker`, fitur id `stiker`
    (features.ts + PREF_FEATURES Worker + grid Lainnya HP). Komponen pindah ke `src/components/stiker/` (StikerApp,
    stickers). Tab Stiker dicabut dari CeritaApp (kembali ke versi 86262b1) + ikon pintasan di dock Cerita.
    User yang sudah menyimpan pilihan fitur perlu menyalakan Stikerku di panel Fitur (sama seperti fitur baru lain).
  - Satu layar: root `fixed inset-0`, kanvas diskalakan ke sisa ruang (ResizeObserver, min lebar/tinggi), hanya
    `[data-scroll]` daftar stiker yang menggulir (HP: horizontal 1 baris; lebar ≥1024 atau ≥768 mendatar: grid
    vertikal di panel kanan). Layar ≤640px tinggi: subjudul & baris info disembunyikan.
  - Stiker baru `struk` (28 total). Dites Playwright web 1366, tablet 1000×668, iPhone 13, iPhone SE: halaman tidak
    menggulir, daftar stiker menggulir, tombol terlihat, ekspor 1080×1920, 0 error JS; Cerita 3 tab + pintasan OK.

- **2026-11-08 — 3.7.0 LIVE (run #174, commit aacc78d, Release v3.7.0): Stiker cerita. Tanpa SQL.**
  - Tab baru Stiker di Cerita (`src/components/cerita/StikerView.tsx`, `stiker/stickers.tsx` 27 stiker,
    `src/lib/storyStats.ts`). Data dari `transactionService.getUserTransactions` (sama dengan Ringkasan: isSpend =
    pengeluaran non-investasi). Ekspor PNG di perangkat dengan `html-to-image@1.11.13` (dependency baru, lock hanya +1
    entri): kanvas logis 360×640/450, diskalakan ke layar, ekspor pixelRatio 3 → 1080×1920 / 1080×1350.
  - Desain sendiri (Leo, Leosiqra), bukan tiruan Oyenza (referensi Bos hanya untuk konsep).
  - Dites lokal (Playwright web 1366 & iPhone 13): hari ini 3 pengeluaran (beli saham 2 jt TIDAK dihitung), tambah/
    geser/putar stiker, ekspor Story 1080×1920 & Post 1080×1350 + sembunyikan nominal, 27 stiker diekspor per
    kelompok & dicek visual; 0 error JS, tanpa scroll samping. Belum dites: tombol Bagikan (navigator.share dengan file)
    di HP sungguhan — headless tidak punya share sheet; fallback = simpan file.

- **2026-11-08 — 3.6.6 LIVE (run #173, commit ef397f5, Release v3.6.6): perbaikan Sehatku. Tanpa SQL.**
  - Review Sehatku (backend + uji API/UI lokal). Diperbaiki: cron pengingat Cek & premi klaim dalam 1 UPDATE…RETURNING,
    maks 25 user/putaran, push digabung per user, cek pakai jendela susulan 7 hari (29 Feb ikut); guard bayar premi
    paralel (next_due harus sama); klaim cair Rp0 ditolak. Dites: 32 user/60 catatan penyerang → 25 lalu 6, notif mati
    tidak pernah; 24 cek API (saldo, dobel, IDOR) lolos; UI web/tablet/HP 0 error JS.
  - **MIGRASI 0039 (health_checks) belum dikonfirmasi dijalankan** — kalau belum, tab Cek tidak bisa menyimpan catatan.
  - Catatan ⚪ belum dikerjakan: `item_key` cek bebas (tidak di-whitelist), JSON rusak → 500 generik, foto meal yatim di R2
    kalau batch gagal, Asuransi menerima kartu kredit sedangkan Makanku tidak, hapus catatan makan/cek tidak menghapus
    transaksinya (disengaja, respons `tx_kept`).

- **2026-11-08 — 3.6.5 LIVE (run #172, commit 927faab, Release v3.6.5 otomatis). Tanpa SQL.**
  - Hasil jual tidak tercatat 2× (Barangku jual menutup iklan Ladangku; Laku menolak barang terjual, guard atomik).
    Dites lokal main vs rilis: main 1 jt → 2,6 jt (2 pemasukan), rilis 1 jt → 1,8 jt; urutan terbalik & iklan tanpa
    barang juga benar.
  - Kebocoran biaya AI ditutup (422 setelah model dipanggil = jatah terpakai; Cerita PRO cek expired_at; Makanku).
    Diverifikasi routine dengan mock OpenRouter, tidak diulang. Efek ke user: foto bukan struk/makanan memakan jatah.
  - Cek live: beranda 200, endpoint tanpa sesi 401, string "3.6.5" ada di bundle dashboard, tag v3.6.5 ada.
  - Data lama (tercatat 2× sebelum 3.6.5): SQL koreksi di `cloudflare/maintenance/2026-11-08-koreksi-jual-dobel/`
    (1-cek.sql baca saja; 2-koreksi.sql balikkan saldo rekening + total member lalu hapus transaksi dobel dari "Laku").
    Diuji di D1 lokal (2,6 jt → 1,8 jt, data kontrol tidak berubah, aman diulang). Dijalankan Bos di D1 Console.

- **2026-11-08 — Bersih-bersih branch (akun ini).**
  - 3 draf artikel (`claude/artikel-cara-mengatur-gaji-5-juta`, `-catatan-tabungan`, `-laporan-keuangan-pribadi`)
    dicek ulang terhadap main 3.6.4: merge bersih, lolos aturan workflow Terbitkan artikel, tsc + build gabungan OK.
    Artikel gaji 5 juta: perubahan `src/app/panduan/cara-mengatur-gaji/page.tsx` (tautan internal) DIKELUARKAN —
    file itu di luar daftar izin workflow sehingga terbit selalu gagal. Tambahkan tautannya terpisah setelah terbit.
  - 13 branch lama yang sudah setara main SUDAH DIHAPUS (2026-11-08, Bos lewat Termux; dicek ulang dari session).
  - Bersih-bersih lanjutan (Termux): ~87 branch `claude/` yang sudah ter-merge / setara main dihapus.
    `claude/halaman-transaksi` diarsipkan sebagai tag **`arsip/halaman-transaksi`** (5a95b7e) lalu branch-nya dihapus.
    Sisa branch `claude/` (dicek 2026-11-08, semua merge bersih ke main kecuali yang ditandai):
    - draf artikel (tunggu ✅ Bos): artikel-cara-mengatur-gaji-5-juta, artikel-catatan-tabungan, artikel-laporan-keuangan-pribadi
    - patch menunggu Bos: fix-kesalahan-hashtag-typo-aturuang (promo/cek-kata ejaan hashtag)
    - fix-jual-dobel-listing-20261105, fix-biaya-ai-20261107, fix-biaya-makanku-20261108: SUDAH LIVE di 3.6.5
      (boleh dihapus)
    - usulan aturan tim: belajar-20261025, belajar-20261101 (promo/TEAMS.md)
    - fix-merge-queue-shallow-20261028: isinya sudah 100% di main (konflik cuma karena urutan) → boleh dihapus
    Session cloud tidak bisa hapus branch/push tag (proxy 403) — pakai Termux `gh api` (lihat riwayat chat 2026-11-08).
    Kalau branch kerja yang sudah di-merge ikut terhapus (mis. form-transaksi-20261108, wordmark-anim-20261108) dan
    masih dipakai di sesi lain, push saja lagi — isinya sudah ada di main.
  - Deploy run #171 (dipicu akun ini 08:30 UTC) = main d4ae39a, kode sama dengan 3.6.4 yang sudah live di #170.

- **2026-11-08 — RILIS 3.6.4: LIVE (run 42403091544, commit 36d6649). Tanpa SQL. Belum dicek: logo bank di prod.**
  - `src/components/AccountSelect.tsx` (baru, web): dropdown inline logo (logoUrl → matchIndonesianInstitutionLogo) +
    saldo / sisa limit kartu kredit (computeCreditUsage). "Tanpa rekening" dihapus; rekening pertama non-kartu-kredit
    terpilih otomatis; submit tanpa rekening ditolak ("Pilih rekening dulu"); 0 rekening → link ke /membership/rekening.
  - `CategorySelect` size="sm": daftar inline dengan emoji categoryVisual, sub kategori dipilih di daftar (input sub
    kategori terpisah dihapus dari form). BUG lama diperbaiki: efek baca auth.currentUser sekali saat mount →
    kosong kalau /api/auth/me belum selesai; sekarang menunggu onAuthStateChanged (berlaku untuk semua pemakai).
  - Dicek lokal: simpan pengeluaran 45rb ke BCA → saldo 4.250.000 → 4.205.000, kategori+sub tersimpan. Logo bank
    tidak bisa dicek lokal (public/logos diunduh saat deploy).

- **2026-11-08 — RILIS 3.6.3: LIVE (run 42400196318, commit e8f4c7f). Tanpa SQL.** Form transaksi
  diringkas (Bos: "kebesaran"): modal 440px putih, nominal 26px di kartu tipis, chip kecil, tombol h-11.
  `CategorySelect` dapat prop `size="sm"` (default tetap 'md', 11 pemakai lain tidak berubah); badge INCOME dimatikan di form ini.

- **2026-11-08 — RILIS 3.6.2: LIVE (run 42399274527, commit da97d03): tombol & form catat transaksi baru. Tanpa SQL.**
  - `Sidebar.tsx`: tombol "Catat transaksi" (slate-950 + tile oranye, Plus berputar saat hover, kbd N, fullOnly).
  - `AddTransactionModal.tsx`: hanya JSX diganti (header gradien per tipe, nominal besar, chip tanggal & rekening,
    "Tanpa rekening" = '' → 'General', cicilan di <details>, footer sticky "Simpan Rp…"). handleSubmit/logika kurs TIDAK diubah.
  - Dicek: tsc, eslint, build, screenshot lokal web 1366 + iPhone 13. Belum: simpan transaksi nyata di prod.

- **2026-11-08 — RILIS 3.6.1: LIVE (run 42397920483, commit ace0f1e, Release v3.6.1): wordmark Leosiqra beranimasi. Tanpa SQL.**
  - `src/components/brand/Wordmark.tsx` + CSS `.wm-*` di globals.css (rise per huruf, sheen mask berkala, wave saat
    hover, logo `.wm-logo` miring); prefers-reduced-motion mematikan. Dipakai di Sidebar web.

- **2026-11-07 — RILIS 3.6.0: LIVE (run 42396910024, commit 923789c, Release v3.6.0): Sehatku › Cek. MIGRASI 0039 menunggu Bos.**
  - **MIGRASI di D1 Console** (0039_health_checks.sql): tabel `health_checks` + 2 index. Tanpa tabel: info CKG tampil,
    pencatatan → ready:false / 503.
  - Worker (di handleMemberHealth): PUT /health/profile ($.healthProfile {birthYear, sex, catin}), GET/POST/DELETE
    /health/checks (id = request_id, biaya opsional → pengeluaran Kesehatan › Lab/Dokter, related_type health_check,
    satu batch + guard). `sendCheckReminders` di cron harian: catatan terbaru per jenis (bukan vaksin) yang genap 1
    tahun dalam 7 hari → 1 push per user, `reminded=1`.
  - Isi `src/lib/healthChecks.ts` dari **Kepmenkes HK.01.07/MENKES/84/2026** (Juknis CKG, 9 Feb 2026, bab II.D/B &
    persiapan; dibaca 7 Nov 2026 dari kesprimkom.kemkes.go.id — host Kemenkes ditambah ke environment leosiqra).
    CKG setahun sekali; syarat usia/jenis kelamin persis juknis. Vaksin dewasa TIDAK diatur juknis → hanya catat dosis.
  - Dites lokal: profil + validasi, cek gratis, cek berbayar 75rb + dobel (saldo 200rb→125rb, masuk biaya Lab),
    tanggal masa depan/key aneh 400, vaksin dosis, cron H-7 menandai, hapus (tx tetap). UI web 1366 + iPhone 13.

- **2026-11-07 — RILIS 3.5.1: LIVE (run 42369534906, commit 0f40bd9, Release v3.5.1): Leo beda per tab Sehatku. Tanpa SQL.**
  - leoGuides: topik `asuransi` = Leo si Pelindung (aksesori `shield`, biru), topik baru `kesehatan` = Leo si Dokter
    (aksesori `doctor`: cermin dahi + stetoskop, teal) untuk tab Cek; `makan` tetap Leo si Koki. Aksesori `nurse`
    dihapus (mirip topi koki). AI_CHAT_PAGES Worker + `kesehatan`. SehatApp: LeoGuide `key={tab}` → obrolan per tab.

- **2026-11-07 — RILIS 3.5.0: LIVE (run 42369027648, commit 5a5afd4, Release v3.5.0): Sehatku › Asuransi. MIGRASI 0038 SUDAH dijalankan Bos (2026-11-07).**
  - **MIGRASI di D1 Console** (0038_health.sql, boleh sebelum/sesudah deploy): tabel `health_policies` + `health_claims`
    (+ 3 index). Tanpa tabel: biaya kesehatan & direktori tetap jalan, Polisku/Klaim → ready:false / 503.
  - Worker `handleMemberHealth` (/api/member/health/*): summary (biaya per bulan & sub dari kategori Kesehatan, polis,
    klaim, rekening IDR), POST costs (pengeluaran Kesehatan, idem related_id=request_id), policies CRUD (maks 30),
    POST policies/:id/pay (pengeluaran Kesehatan › Asuransi + next_due maju per periode, anchor due_day; idem
    payload.premiumPayId), claims CRUD (maks 300) + PATCH status cair+account → pemasukan "Klaim Asuransi" sekali
    (tx_id IS NULL). `sendPremiumReminders` di cron harian (H-3/H-1, reminded_for "tgl|tahap", toggle notify.bills).
  - Direktori `src/lib/insurers.ts`: dibaca 7 Nov 2026 dari situs resmi (environment baru **leosiqra** dengan 20 host
    asuransi + OJK — sesi lain tetap di Default). Terverifikasi: Allianz, Astra Life, Avrist, AXA Mandiri, Equity, FWD,
    Generali, Manulife, Prudential (+BPJS dari Perpres 64/2020). Belum (situs 403/JS/redirect): AIA (aia.co.id belum
    di-allow), BNI Life, BRI Life, Chubb, Great Eastern ID, Inhealth, MSIG, Panin, Sequis, Sinar Mas, Sun Life, Tokio
    Marine, Zurich → hanya nama + situs.
  - Logo: ikon resmi (favicon/apple-touch-icon) diunduh dari situs perusahaan → `public/insurers/*.png|svg` (12: bpjs,
    allianz, astralife, avrist, axamandiri, equity, generali, greateastern, manulife, prudential, sinarmas, zurich);
    sisanya tile inisial. Catatan "Logo milik masing-masing perusahaan" di bawah grid. Tampilan sengaja beda dari
    Oyenza: kartu polis gaya kartu fisik (carousel), panel ringkasan 4 angka, grid logo, header popup berwarna.
    Carousel baru dirender setelah data ada (kalau tidak, snap menahan kartu "Tambah" → scrollLeft ke ujung).
  - AI chat page 'asuransi' (Leo si Perawat, aksesori topi perawat).
  - Dites lokal: biaya 50rb + dobel; polis + validasi; bayar premi + dobel; jatuh tempo 31 Jan→28 Feb→31 Mar; klaim
    disetujui 1,5jt → cair → pemasukan, cair lagi tidak dobel; saldo 1jt→1,55jt sesuai; cron H-3 menandai polis;
    hapus polis melepas klaim. UI web 1366 + iPhone 13, 0 error JS.

- **2026-11-07 — RILIS 3.4.0: LIVE (run 42366120539, commit b02d143, Release v3.4.0): analisis makanan dari ketikan + bayar koin. Tanpa SQL baru.**
  - `/api/member/meals/analyze` terima `text` (≥3, ≤300 karakter) tanpa foto. PATCH meals kini juga items/score/tip/ai.
  - Biaya (keputusan Bos): AI_LIMITS.meal FREE 1 / PRO 10 per hari gratis, lalu MEAL_AI_PRICE = 200 koin.
    `withMealCharge` (menggantikan withAiQuota utk meal): ambil jatah → kalau habis debit koin atomik bersyarat saldo
    (kind `meal_ai`) → gagal/!ok → release jatah / refund `meal_ai_refund` (idem `refund:<kunci>`). Tak cukup → 402
    code no_coins. Respons sukses + `charged` ('free'|'coin') & `price`. Grup admin: pakai.
  - UI: tombol "Hitung pakai Leo / Hitung ulang" di samping kolom Makan apa?, chip "−200 koin"/"jatah gratis", info
    jatah + saldo koin di bawah tombol Foto.
  - Dites lokal: tanpa input 400; jatah gratis + AI gagal → jatah 0 lagi; jatah habis & koin 0 → 402; koin 500 →
    −200 lalu +200 refund (saldo 500, 2 baris ledger); GET ai {used, limit, price, coins}. **Belum: AI asli.**

- **2026-11-07 — RILIS 3.3.1: LIVE (run 42365175967, commit 271a2ea, Release v3.3.1): Makanku → Sehatku (layar penuh). Tanpa SQL baru (0037 tetap perlu).**
  - `src/components/sehat/SehatApp.tsx`: bar atas + dock (tab hash #makan/#asuransi/#cek; Asuransi & Cek = "segera").
    Web `/membership/sehat` (masuk FULLSCREEN_PATHS), app `/app/sehat` (di luar grup tab). MakanApp `embedded`.
  - `/membership/makan` & `/app/makan` = redirect ke `/sehat#makan`. Fitur id 'sehat' (label Sehatku, ikon HeartPulse);
    'makan' lama dipetakan ke 'sehat' di normalizeFeatures dan tetap sah di PREF_FEATURES Worker.
  - Berikutnya (rencana): tab Asuransi = kartu biaya kesehatan tahun ini + Polisku (premi & pengingat); Cek menyusul.
  - Dicek: tsc, eslint, build; screenshot web 1366 (tanpa sidebar), iPhone 13 terang/gelap, tab segera, redirect, 0 error JS.

- **2026-11-07 — RILIS 3.3.0: LIVE (run 42364373366, commit 37f2743, Release v3.3.0): Makanku + popup Leo per fitur. MIGRASI 0037 SUDAH dijalankan Bos (2026-11-07).**
  - **MIGRASI di D1 Console** (0037_meals.sql, boleh sebelum/sesudah deploy): tabel `meals` + index. Tanpa tabel:
    GET → ready:false (banner "sedang disiapkan"), simpan → 503.
  - Worker: `/api/member/meals` GET (hari + minggu Sen–Min + streak + target + belanja Makanan & Minuman minggu ini +
    rekening IDR non-kartu + kuota), POST (id = request_id, INSERT OR IGNORE; pengeluaran opsional kategori Makanan &
    Minuman, sub Makan/Jajan & Kopi, related_type 'meal', saldo via quickTxBalanceStatements dalam SATU batch, hanya
    kalau baris meal baru dengan tx_id itu ada), PATCH, DELETE (transaksi SENGAJA tetap), GET :id/photo (R2 meals/…),
    PUT target (800–6000, metadata $.mealTarget). `/api/member/meals/analyze` lewat withAiQuota kind **meal**
    (FREE 3 / PRO 30) — OpenRouter PARSE_TRANSACTION_MODELS, JSON gizi + price_idr + score + tip.
  - AI chat: `page` opsional (AI_CHAT_PAGES: makan/cerita/fokus/ladang/investasi) → konteks `halamanAktif`
    (+ data makan 7 hari untuk makan). Riwayat chat tidak berubah formatnya.
  - Frontend: `src/components/makan/*`, `src/components/ai/LeoGuide.tsx` (aksesori Leo per halaman + popup chat),
    `src/lib/leoGuides.ts`, halaman `/membership/makan` & `/app/makan`, fitur 'makan' (FEATURES/DEFAULT/PREF_FEATURES).
    AiOrb-link di Cerita/Fokus/Ladangku/Investasiku diganti LeoGuide (Fokus: hanya di tab non-Fokus, seperti dulu).
  - Dites lokal (wrangler): simpan+pengeluaran 25rb → saldo 100rb→75rb, 1 tx; request sama → duplicate tanpa tx kedua;
    rekening asing 400; nama kosong 400; PATCH; target 1800 ok / 99 → 400; analyze tanpa AI → 503 & kuota kembali 0;
    DELETE → tx tetap; tanpa login 401; GET hari/minggu/belanja benar. UI web 1366 + iPhone 13 terang/gelap, popup
    Leo + chat, sheet tambah/edit, 0 page error. **Belum dites: AI asli** (analisis foto & jawaban popup — OpenRouter
    tidak terjangkau dari sandbox; D1 lokal drift membuat /ai/chat 500 di lokal, bukan di produksi).

- **2026-11-07 — RILIS 3.2.0: LIVE (run 42361611192, commit 2924e0c, Release v3.2.0). Tanpa SQL.**
  - Sinkron Release SUDAH dijalankan (run 42361808455): Release v1.0.0–v3.1.0 dibuat, judul/catatan v3.0.2–v3.2.0
    diperbarui, Latest = v3.2.0, APK di v3.0.2 tetap. Jalankan lagi kalau catatan CHANGELOG versi lama diubah.
  - Halaman Riwayat versi: `/membership/versi` (link: Pengaturan › Riwayat versi + chip versi) dan `/app/versi`
    (ketuk versi di Profil app HP). Timeline per generasi, filter era, buka/tutup, badge "Versi kamu". Data dari
    CHANGELOG.md saat build (`src/lib/changelog.ts`) — format `## X.Y.Z — YYYY-MM-DD — Judul` WAJIB dijaga.
  - CHANGELOG dirapikan (semua entri berjudul, bahasa user, peta versi lengkap). `npm run versi` kini menambah
    baris peta versi otomatis (penanda `<!-- peta-baru -->`).
  - GitHub Releases versi lama: session Claude TIDAK boleh membuat Release (403). Dibuat lewat workflow baru
    **Sinkron Release** (`sync-releases.yml`, manual, contents: write): bikin v1.0.0–v3.1.0 di commit
    `.github/release-targets.txt` (bukan Latest) + perbarui judul/catatan Release yang sudah ada. Jalankan SETELAH
    3.2.0 masuk main (sudah). Deploy main kini memberi judul "Leosiqra X — Judul".
  - Dicek: tsc, eslint, prettier, build; screenshot web 1366 + iPhone 13 terang/gelap, 0 error JS.

- **2026-11-07 — RILIS 3.1.3: LIVE (run 42360670539, commit e3b1651, Release v3.1.3). MIGRASI 0036 SUDAH dijalankan Bos (2026-11-07).**
  - **MIGRASI di D1 Console** (0036_stock_staff_id.sql, boleh sebelum/sesudah deploy):
    `ALTER TABLE shop_stock_moves ADD COLUMN by_staff_id TEXT;` Tanpa kolom: Worker tidak menulisnya (perilaku = 3.1.2).
    Cek kolom di-cache per isolate (ada → permanen, belum ada → dicek ulang tiap 60 dtk).
  - Catatan stok manual oleh akun tim (awal/masuk/pakai/opname) kini menyimpan by_staff_id. Batalkan oleh tim: kalau
    by_staff_id terisi → harus sama dengan id tim; kalau kosong (catatan lama) → tetap dicocokkan by_name + hari ini.
  - Dites lokal (wrangler dev): sebelum migrasi tim batalkan miliknya 200; setelah migrasi catatan A punya by_staff_id,
    A dihapus → tim B bernama sama batalkan catatan A 403, miliknya sendiri 200, pemilik batalkan catatan A 200. tsc Worker 0.

- **2026-11-07 — RILIS 3.1.2: LIVE (run 42359676148, commit 36b4557, Release v3.1.2). Tanpa SQL.**
  - POST /api/member/transactions tanpa `account_id` (atau null) → 400 "Rekening wajib dipilih." (dulu 500). Dicek di D1 produksi:
    transactions.account_id NOT NULL = 1. "", "General", "Wallet" tetap diterima seperti sebelumnya.
  - Dites lokal (wrangler dev): tanpa/null 400; "" & General 201; rekening orang lain 400 "Rekening tidak ditemukan.". tsc Worker 0.
    Catatan: D1 lokal account_id masih nullable (drift), jadi di lokal kode lama malah 201 — di produksi pasti 500.

- **2026-11-07 — RILIS 3.1.1: LIVE (run 42358417617, commit 1e0b916, Release v3.1.1). Berisi rapih-frontend Tahap 1–3 + alur-versi + fix-validasi-kategori. Tanpa SQL.**
  - Push ke main dilakukan akun LGblack (kredit habis sebelum dispatch); deploy + sinkron artikel diselesaikan akun lain.
  - 3 draf artikel SUDAH disinkronkan dengan main (merge main, bukan force-push; konflik panduan/page.tsx diselesaikan, prettier,
    tsc 0): gaji-5-juta ff7346f, catatan-tabungan dcf10eb, laporan-keuangan-pribadi 7baca83. Siap dipublish lewat ✅ Telegram.
  - 13 branch basi di bawah BELUM dihapus (izin hapus branch ditolak di session). Sudah dicek: semua isinya ada di main
    (pengingat-pintar & skor-kesehatan = commit d95c777 di main, beda format saja). Hapus manual di GitHub kalau mau.
  - Belum dicek langsung: leosiqra.com setelah deploy (sandbox tidak bisa akses domain produksi).
  - (Catatan lama di bawah dibiarkan untuk riwayat.)
  - Cukup merge branch ini (alur-versi & fix-validasi ikut). Setelah live, Deploy main membuat Release v3.1.1.
  - **WAJIB tepat setelah merge:** 3 draf artikel (`claude/artikel-cara-mengatur-gaji-5-juta`, `-catatan-tabungan`,
    `-laporan-keuangan-pribadi`, status `draf_menunggu_bos`) konflik 1 baris di `src/app/panduan/page.tsx` dengan main
    yang sudah diformat → publish-article (merge otomatis saat Bos ✅) akan GAGAL. Perbaiki dengan merge main baru ke
    tiap branch artikel (tanpa force-push), selesaikan konflik, `npx prettier --write` file artikelnya, push. Jangan
    lakukan sebelum rapih masuk main (diff jadi 440 file → workflow menolak).
  - Branch lama yang sudah setara dengan main (aman diabaikan/dihapus kalau Bos setuju): app-tag-lengkap,
    fitur-fix-input-suara-20261012, friendly-galileo-7cxowa, friendly-galileo-7yleap, pengingat-pintar, push-fcm,
    push-foreground, seo-meta-uang-kas-spt, seo-og-twitter-meta, sesi-app-native, skor-kesehatan, web-dark-bertahap,
    web-dark-sisa.
  - `claude/halaman-transaksi` (56 commit, 12–23 Okt, redesign "pola Oyenza": Peta 3D, Ingatan Leo, Pasar & belajar,
    dll.) TIDAK pernah masuk main & bentrok 49 file + nomor migrasi 0010–0016 bentrok. Dianggap ditinggalkan; kalau
    ada fitur yang mau diambil, port ulang sebagai pekerjaan baru di atas main.

- **2026-11-07 (branch claude/alur-versi-20261107) — Alur versi + rilis 3.1.0, BELUM merge. Tanpa SQL.**
  - Satu versi di package.json → tampil "v3.1.0 · build N"; `npm run versi -- patch|minor|major`; CHANGELOG.md berisi
    aturan X.Y.Z + peta versi 1.0→3.1.0 (disusun ulang dari git). Deploy main membuat tag/Release vX.Y.Z setelah live
    (permissions contents: write) & Telegram menyebut versi + build. APK ikut versi package.json, ditempel ke Release.
  - Urutan merge disarankan: branch ini dulu (3.1.0), lalu rapih-frontend + fix-validasi-kategori sebagai 3.1.1
    (naikkan versi di branch rapih setelah ini masuk main; konflik kecil di SettingsPanel/profile/version.ts).
- **2026-11-06 (branch claude/rapih-frontend-20261106) — Rapikan komentar frontend (Tahap 1), BELUM merge. Tanpa SQL, tanpa perubahan perilaku.**
  - 159 file di `src/`: ~780 baris komentar "keterangan" dihapus (label seksi JSX, komentar yang mengulang kode,
    pembatas, catatan riwayat). Komentar KENAPA (keamanan, uang, drift D1, workaround native) + eslint-disable tetap.
  - Bukti tidak ada kode berubah: pengecek token TypeScript vs origin/main → 0 beda di 159 file; tsc 0, build lolos,
    ESLint sama dengan main. Merge sesudah branch claude/usahaku-web (Akun B) supaya konflik minimal.
  - **Tahap 2 (2026-11-07, branch yang sama): Prettier** — `prettier@3.6.2` + `.prettierrc.json` (120 kolom, kutip
    tunggal), `npm run format` / `format:check`, cakupan `src/` saja. 441 file diformat. Chunk JS build dibandingkan
    sebelum/sesudah: identik setelah normalisasi (spasi JSX, nama variabel minifier, hash styled-jsx). 15
    eslint-disable dipindah ke baris yang benar; ESLint = main. **Setelah merge, branch lain yang menyentuh `src/`
    jalankan `npm run format` sebelum merge** supaya konflik formatnya hilang.
  - **Tahap 3 (2026-11-07): komentar Worker** — 1.374 blok ditinjau: 52 dihapus, 55 diringkas, sisanya (alasan
    keamanan/uang/D1/cron/API luar) tetap. Token kode index.ts identik, tsc Worker 0, bundle dry-run identik.
  - **Uji runtime (wrangler dev lokal, main vs branch berdampingan, D1 lokal sama):** 28 endpoint GET identik (beda
    hanya kode referral acak); alur Input Cepat via UI → saldo BCA 5.000.000→4.962.500 di keduanya, 0 error JS; jalur
    AI chat identik (OpenRouter dummy → pesan ramah sama); 112 halaman × web/HP difoto: 0 beda di luar derau render
    (main vs main sendiri pun ±0,2%), error JS sama persis (kurs diblokir tes, #418 hanya efek jam palsu).
  - Temuan lama (ada di main juga) → branch terpisah `claude/fix-validasi-kategori-20261107`: POST transaksi tanpa
    `category` sekarang 400, bukan 500. `account_id` kosong masih 500 — cek dulu NOT NULL di D1 produksi sebelum
    divalidasi (mungkin ada alur sah tanpa rekening).

- **2026-11-07 — Halaman pembayaran rapi + Admin › Koin lengkap: LIVE (run 42303011955, commit d5eae38). Tanpa SQL.**
  - /membership/contact ditulis ulang jadi "Upgrade & Top up": tab PRO / Top up koin, kartu paket, kartu checkout (total + salin,
    transfer/QRIS, unggah bukti, ref, catatan), riwayat pembayaranku. Baru di Worker: GET /api/member/payments (20 terakhir milik user).
  - Admin › Koin (src/app/admin/koin): tab Ringkasan (beredar, bulan ini, asal koin, per jenis, antrean top up), Pengguna
    (cari, saldo, riwayat, tambah/kurangi), Riwayat (filter grup), Aturan (read-only), Tarik tunai lama (hanya muncul kalau ada data).
    Worker handleAdminCoins: GET /api/admin/coins/{summary,users,ledger}, POST /api/admin/coins/adjust (kind admin_adjust,
    idem admin_adjust:<request_id>, tolak kalau saldo jadi minus → 409, |jumlah| ≤ 10 jt, alasan wajib, log COIN_ADJUST).
    story_ai_refund dihitung di grup "pakai" (bersih dengan story_ai), bukan hadiah.
  - Admin › Pembayaran: kartu per tiket, badge KOIN/PRO, filter jenis, konfirmasi spesifik ("Tambahkan N koin?"), toast (bukan alert),
    catatan member + link WhatsApp, pendapatan PRO vs koin dipisah.
  - Dites lokal: adjust +2500 → 201; request_id sama → 409; −999999 → 409 saldo kurang; alasan pendek/desimal → 400; tanpa login → 401.
    Screenshot HP + web tanpa page error. Belum dites: data produksi asli (banyak user/tiket), QRIS/rekening asli (lokal kosong).

- **2026-11-07 — Sistem koin baru + kuota AI FREE vs PRO: LIVE (run 42300089133, commit 73296e1). Tanpa SQL.**
  - Keputusan Bos: satu jenis koin, 1 koin = Rp1, bisa dibeli; hadiah TIDAK lagi bisa dicairkan.
    COIN_RULES: proMonthCost 2.000 → **15.000** (= harga PRO, beli koin tidak bisa jadi PRO lebih murah), refActiveReferrer
    300→500, refActiveReferee 100→200, refPro 1.000→1.500 (tidak cashable), streak 50→100. POST /coins/withdraw → 410;
    endpoint admin penarikan tetap ada untuk pengajuan lama.
  - Top up koin: COIN_PACKAGES koin-10/25/50/100 (Rp10–100 rb, 1:1, TANPA bonus) lewat jalur pembayaran manual yang sama
    (payment-info menambah paket koin ke pro_packages; package_json kind "coin"). Admin setuju → grantCoins topup:<id>.
  - Bug lama diperbaiki: persetujuan pembayaran tidak idempoten (klik dobel = PRO dobel) → UPDATE bersyarat status.
  - Kuota AI harian (withAiQuota di router; metadata $.aiq_<jenis>; gagal apa pun → jatah kembali):
    chat FREE 5 / PRO 50, scan struk (parse dengan gambar) FREE 3 / PRO 30, suara FREE 5 / PRO 40; teks biasa tidak
    dihitung. GET /api/member/ai/quota. Chat Leo menampilkan "Sisa x/y chat hari ini · PRO 50×/hari".
  - Ilustrasi Cerita: PRO 10 gratis/BULAN (dulu 1/hari ≈ Rp19.500 biaya/bulan/user), FREE 0; selebihnya 1.000 koin.
  - UI Koin: kartu "Bisa ditarik" → "Tukar PRO 15.000/bln", formulir tarik tunai diganti "Top up koin" (→ /membership/contact?package=koin-N).
  - Dites lokal: FREE chat 6 → 429 pesan jelas; gagal → kuota kembali (0/5); teks tidak dihitung; top up koin-10 → +10.000,
    setuju ganda → already; durationMonths palsu diabaikan; tukar PRO 10.600 koin → ditolak (butuh 15.000); tarik → 410.
  - Catatan: pengguna lama yang punya koin kehilangan hak tarik & nilai tukar PRO naik — sudah disetujui Bos ("belum banyak yang pakai").

- **2026-11-07 — Cerita: AI dari foto (anime/kartun) + Kalender bulan berfoto: LIVE (run 42296259066, commit 1c5582a). Tanpa SQL.**
  - Laporan Bos: AI tidak bisa dipakai → penyebab: tombol AI mati kalau tulisan < 8 huruf (Bos punya foto tanpa tulisan).
    Kini ada foto → foto DIUBAH jadi ilustrasi (image-to-image: foto dikirim sebagai image_url ke model gambar);
    tanpa foto → dari tulisan. Gaya: Anime / Kartun 3D / Chibi / Cat air (generik, tanpa nama studio). Model cadangan
    `google/gemini-2.5-flash-image-preview`; parsing gambar lebih longgar (images[]/content[], image_url/imageUrl);
    pesan galat jelas (402 saldo OpenRouter admin habis, 429 ramai, filter keamanan). Ada foto + ilustrasi → toggle Ilustrasi/Asli.
  - Bug: tab Setahun memakai scrollIntoView → ikut menggulir halaman yang dikunci → judul atas terpotong di semua tab.
    Kini gulir kotak `[data-scroll]` saja + window.scrollTo(0,0) saat ganti tab.
  - Tab "Kalender" (ganti "Setahun"): tampilan Bulan = tiap tanggal kartu berisi foto/ilustrasi hari itu, kalau tidak ada
    = wajah Leo sesuai mood (`LeoFace`, SVG statis ringan), nomor tanggal + emoji cuaca, ringkasan bulan (jumlah hari,
    sebaran mood, pengeluaran). Tampilan Tahun = 12 bulan mini (mood/uang), ketuk → buka bulan.
  - Dites lokal: AI dari foto tanpa tulisan diterima (gagal hanya karena tanpa key), tanpa foto & tulisan 400; UI HP/tablet/web
    0 error JS, scrollY halaman 0. **Ilustrasi asli belum dicoba** (tanpa API key di lokal).

- **2026-11-07 — Fitur baru "Cerita Hari Ini" (jurnal harian): LIVE (run 42272516574, commit fae04cb). Migrasi 0035 SUDAH dijalankan Bos (2026-11-07).**
  - **MIGRASI di D1 Console**: 0035_stories.sql (tabel `stories`, PK user_id+date). Tanpa tabel: GET → ready:false, simpan 503.
  - Halaman layar penuh: `/membership/cerita` (FULLSCREEN_PATHS, fitur id `cerita`) & `/app/cerita` (grid Lainnya). Menu:
    Tulis · Setahun · Kumpulan. Mood bertema cuaca (Badai/Mendung/Berawan/Cerah/Pelangi) + stiker Leo per mood (gratis),
    foto (R2, ≤2 MB, JPG/PNG/WebP), ilustrasi AI (OpenRouter `google/gemini-2.5-flash-image`, bisa ditimpa var
    OPENROUTER_IMAGE_MODEL; modalities image+text). Jatah: PRO 1 gratis/hari, FREE 0; selebihnya 1.000 koin
    (STORY_AI_PRICE). Koin dipotong dulu (bersyarat saldo), gagal → dikembalikan (story_ai_refund); jatah gratis via
    users.metadata_json $.storyAi {day,n}, dikembalikan saat gagal.
  - Ringkasan hari otomatis: keluar/masuk/jumlah transaksi + menit fokus. Setahun = 12 kalender bulan, warna mood atau
    intensitas pengeluaran (kuartil). Kumpulan: hari beruntun, total halaman, cari, daftar per bulan.
  - `useFitHeight` dipindah ke src/lib (dipakai Fokus & Cerita).
  - LeoMascot: animasi rx/ry/r (framer) memunculkan error konsol "Expected length, undefined" (termasuk yang lama: menguap,
    bayangan bola, gelembung tidur, mengunyah) → semua diganti scale.
  - Dites lokal: API (sebelum migrasi 503/ready:false, simpan & simpan mood saja, ringkasan Rp160.000/2 tx/fokus 50 mnt,
    tanggal masa depan/ngawur 400, mood ngawur 400, foto 200 + GET image/png, foto palsu 400, AI tanpa key → jatah PRO
    kembali & koin FREE −1000/+1000, koin kurang 402); UI HP/tablet/web 0 error JS, halaman terkunci. **Ilustrasi AI asli
    belum dicoba** (tidak ada API key di lokal) — cek di produksi setelah deploy.

- **2026-11-07 — Fokus bareng Leo: layar penuh ala Ladangku + tampilan baru "Bukit Fokus": LIVE (run 42272516574). Tanpa SQL.**
  - Web `/membership/fokus` masuk FULLSCREEN_PATHS (tanpa sidebar/tab bawah); app pindah ke `/app/fokus` (di luar grup tab,
    tanpa tab bawah & tombol +). Bar atas: tombol kembali (pil gelap) · judul per tab · ⚙️ (Fokus) / Leo AI; menu melayang
    di bawah `[data-focus-dock]` (Fokus · Tenang · Rekap). Tinggi diukur sampai atas menu; diukur ulang setelah animasi masuk
    halaman (transform induk sempat menggeser menu → ukuran pertama salah 468 vs 680 px). MIN_FIT 340 (iPhone SE muat).
  - Tampilan baru (beda dari Oyenza — tanpa kamar/meja/lampu/jendela): `FocusScene` = Leo di puncak bukit, langit ikut jam,
    matahari/bulan berjalan di lengkung langit sesuai progres sesi, timer besar di tengah lengkung (ukuran cqh), kunang-kunang
    (malam) / kupu-kupu (siang), barang per jenis di rumput. Bukit viewBox -800…1200 → skala menurut tinggi (tidak naik di
    layar lebar); Leo ukuran 0.4cqh. Musik & semua pengaturan di lembar ⚙️ / chip musik di langit.
  - Tenang: bidang malam dengan bola cahaya + cincin bernapas, kontrol kaca di bawah.
  - Dites lokal: iPhone 13 (/app & /membership), iPhone SE, tablet 1000×668, web 1366×860 — tidak bisa digulir, tombol
    terbawah di atas menu, Leo tidak tidur 30 dtk, 0 error JS.
  - Berikutnya (permintaan Bos): fitur jurnal harian ala Oyenza (nama & tampilan beda) — belum dimulai, perlu keputusan.

- **2026-11-07 — Fokus bareng Leo: satu layar penuh + Leo bernapas: LIVE (run 42263962169, commit 5e1a06b). Tanpa SQL.**
  - Satu layar (HP/tablet/web): `useFitHeight` di FocusApp mengukur ruang (top elemen → atas tab bawah `[data-bottom-bar]`
    + 34px tombol +), mengunci gulir html/body; < 420px (HP landscape) tidak dikunci. Strip "Hari ini belum ada sesi" dihapus.
    Pengaturan sesi + volume pindah ke tombol ⚙️ (lembar bawah HP / modal web). HP: musik jadi baris chip ringkas.
    App HP: header = tombol kembali + tab + ⚙️ satu baris. Adegan `FocusScene fill` (container query, 16:10 tidak gepeng).
    Tenang: lingkaran mengisi ruang; di HP pilihan disembunyikan selama latihan. Rekap gulir di dalam kartunya.
  - Bug: Leo tertidur saat Tenang (timer kantuk 15/22 dtk tanpa sentuhan) → prop `stayAwake` (Fokus & Tenang).
  - LeoMascot prop `breathing` + `breathAmt`: dada & surai mengembang ikut napas, mata terpejam, pipi menggembung saat
    tahan, mulut "o" + embusan saat hembus.
  - Catatan: offsetParent selalu null untuk position:fixed → deteksi tab bawah pakai ukuran + display.
  - Dites lokal Playwright: iPhone 13 (/app & /membership), iPhone SE, tablet 1000×668, web 1366×860 — tidak bisa digulir,
    tombol terbawah di atas tombol + (app 534 < 586), Leo tidak tidur setelah 30 dtk, 0 error JS.

- **2026-11-07 — Fitur baru "Fokus bareng Leo": LIVE (run 42260880305, commit e28af25). Migrasi 0034 menunggu Bos.**
  - **MIGRASI 0034 SUDAH dijalankan Bos (2026-11-07).** (0034_focus_sessions.sql; boleh sebelum/sesudah deploy — tanpa tabel, fitur tetap jalan,
    rekap disimpan di perangkat lalu otomatis terkirim setelah tabel ada).
  - Halaman: `/membership/fokus` (web, menu "Fokus bareng Leo", id fitur `fokus` — masuk DEFAULT_FEATURES; user yang sudah
    pernah mengatur menu perlu nyalakan di Atur fitur) & `/app/fokus` (grid Lainnya).
  - Tab Fokus: pomodoro 15/25/50/90/atur (5–180), jenis Belajar/Kerja/Baca/Usaha/Lainnya + catatan, istirahat pendek/panjang
    tiap N sesi, auto istirahat/lanjut, jeda/+5/lewati/berhenti (≥1 mnt tetap tercatat), judul tab = sisa waktu, Wake Lock,
    notifikasi + getar saat selesai, lonceng dijadwalkan di AudioContext (tepat walau tab di belakang). Timer dari endsAt
    (localStorage `leosiqra:focus:run`, tahan refresh & sinkron antar tab).
  - Musik: `src/lib/focus/audio.ts` — DISINTESIS Web Audio (lo-fi akor jazz + beat + vinyl, hujan, ombak, brown noise),
    tanpa file lagu → bebas royalti. Otomatis menyala saat fokus mulai (dari klik). Setelah refresh perlu ketuk "Putar musik".
  - Tab Tenang: napas lega / kotak 4×4 / 4-7-8, 1/3/5 mnt, lingkaran + Leo bernapas, getar per langkah, suara ombak opsional
    (hanya mematikan suara miliknya sendiri). Tab Rekap: hari ini / 7 hari / beruntun (≥10 mnt/hari), grafik 7 hari, per jenis, riwayat + hapus.
  - API `/api/member/focus` GET (90 hari) / POST (id UUID klien, ulang = 200 duplicate) / DELETE; validasi waktu, jam HP
    kecepatan ≤2 hari digeser ke jam server; reset data & hapus user ikut menghapus focus_sessions.
  - LeoMascot: prop `headphones` + `music` (not melayang). Adegan kamar SVG orisinal (`FocusScene`): langit jendela & lampu ikut jam,
    jam dinding sungguhan, barang meja per jenis.
  - Dites lokal: API (503 sebelum migrasi, 201/200 dobel, 400 data aneh, 401, delete 200/404); Playwright web 1366 + tablet 1000×668
    + iPhone 13 (jam dipercepat): mulai → judul "24:56 · Fokus", musik jalan, jeda 1 mnt tidak mengurangi, selesai → "Mantap!"
    → istirahat otomatis → selesai, sesi tersimpan 1500 dtk; Tenang selesai; Rekap tampil; 0 error JS. Suara asli belum didengar
    di perangkat sungguhan (headless tanpa speaker).

- **2026-11-06 — Kartu sapaan Ringkasan lebih ringkas + animasi Leo dirapikan: LIVE (run 42254697995, commit 4d769bb). Tanpa SQL.**
  - Hero: padding/huruf lebih kecil (tablet 321→274px, HP 447→389px), kolom Tanya Leo lebih ramping.
  - Gelembung LeoBuddy: maks 290px, teks 13–14px, kata ber-tanda-hubung ("rata-rata") tidak dipotong.
  - LeoBuddy dulu dirender DUA kali (HP & desktop, timer/listener dobel) → satu instans, ukuran lewat mascotClassName.
  - LeoMascot: prop `ledge` (ambang kaca, kaki tidak mengambang); bola memantul di atas kepala (irama 1,1 dtk, gepeng
    saat kena, kepala mengangguk, bayangan) — dulu melayang jauh & kaki naik ke muka; koin dilempar di samping wajah,
    tumpukan di ambang; timer boop dibersihkan saat unmount.
  - Dites lokal: rekaman frame 21:30 & 23:30, tablet 1000×668 + iPhone 13, tap Leo, 0 error JS
    (sisa peringatan recharts "width(-1)" sudah ada sebelumnya).

- **2026-11-06 — Ringkasan/Beranda bersih: kartu "N usulan transaksi menunggu" dihapus: LIVE (run 42252405367, commit f83ebd5). Tanpa SQL.**
  - InboxBanner dihapus (web Ringkasan & app Beranda). Penanda tinggal badge di ikon Kotak Masuk: web sudah ada di header;
    app HP kini punya `InboxButton variant="app"` di samping lonceng (→ /app/inbox).
  - Bug lama InboxButton: badge sering kosong di pemuatan pertama (effect jalan ulang → hasil fetch dibuang, fetch kedua
    dilewati jeda 60 dtk). Kini angka disebar ke semua tombol yang tampil (listeners). Dites lokal: web & app "3 usulan", 0 error JS.

- **2026-11-06 — Popup tidak mengganggu + grid HP + notif login tidak spam: LIVE (run 42250941798, commit fdc7de3). Tanpa SQL.**
  - InstallBanner: hanya di beranda (/, /membership, /membership/dashboard, /app) + artikel publik, maksimal SEKALI per
    sesi tab (sessionStorage `leosiqra:install-ad-shown`; useRef supaya yang sedang tampil tidak ikut hilang), ikon tidak
    bergoyang terus, tablet: "Pasang Leosiqra di perangkat ini".
  - DevNoticeBanner: satu baris tipis tanpa animasi ping, tutup = 14 hari (dulu 3), versi app HP hanya di Beranda /app.
  - 46 grid responsif tanpa kolom dasar → `grid-cols-1` (minmax(0,1fr)). Bug nyata: Ringkasan HP kartu
    "Catatan terbaru"/"Segera" 473px di layar 390px → nominal terpotong. Kini 358px.
  - Transaksi HP: ringkasan "Rp 7,5 jt" (spasi sama dengan "Rp 819.000").
  - Dites lokal Playwright: 34 halaman /membership × HP/tablet/web + 23 /app HP, 0 error JS, 0 scroll samping.
  - Notif "Login Baru Terdeteksi": login ulang dari perangkat yang SAMA tidak dikirim lagi. Penanda = cookie
    `<SESSION_COOKIE_NAME>_dev` (1 tahun, HttpOnly, id acak + HMAC SESSION_SECRET terikat user; tidak dihapus saat
    logout). Browser/perangkat lain & cookie palsu tetap dikabari. Hanya login sandi (Google login memang tidak kirim notif).
    Dites lokal: A pertama +1, A logout→login 0, B baru +1, B cookie palsu +1.

- **2026-11-06 — Bersihkan data tim/stok + rapikan angka kasir: LIVE (run 42243711843, commit 198e387). Tanpa SQL.**
  - Bug: Hapus semua data / admin hapus user TIDAK menghapus shop_staff, staff_sessions, shop_materials,
    shop_stock_moves, shop_recipes (tanpa FK) → akun tim pemilik yang sudah reset MASIH BISA LOGIN.
    Kini `deleteShopExtrasForUser` (best effort per tabel). Hapus satu usaha → `deleteShopExtras`: stok & resep usaha
    itu dihapus + id usaha dicabut dari shop_staff.shop_ids (json_each). Transaksi lama tetap. Hapus akun tim: tidak berubah
    (sesi dicabut + baris dihapus; transaksi & riwayat stok "oleh <nama>" tetap).
  - `parseQty`: "1.500" dulu terbaca 1,5 → kini 1500 (titik + kelompok 3 angka = ribuan; "2.5"/"0.250" tetap desimal).
  - `short` (UsahaView) menangani minus: "−Rp125 rb" (dulu formatIDR penuh → terpotong "−Rp 125…"). Kartu Biaya di
    kasir/Usahaku/tim pakai short(-x). Kartu statistik: <380px jadi 2 kolom (yang ke-3 lebar penuh), font sedikit kecil.
    "mulai Rp5 rb" tidak patah baris.
  - Dites lokal (wrangler dev, D1 lokal): hapus Toko A → bahan/riwayat A 0, tim tinggal akses Toko B; reset data →
    staff/sesi/bahan/riwayat/resep 0, login tim ditolak; UI iPhone SE/13 + web 0 error JS.
  - Catatan (DIRAPIKAN di 3.1.3, lihat atas): batalkan catatan stok oleh tim mencocokkan by_name, bukan id akun — tim baru bernama sama
    di hari yang sama bisa membatalkan catatan tim lama. Perlu kolom staff id (migrasi) kalau mau dirapikan.
  - Catatan: cloudflare/schema-production.sql (dump Juli) sudah usang (accounts/categories kurang sort_order,
    transaction_type) — untuk tes lokal tambah kolom manual.

- **2026-11-06 — Koreksi stok salah input: live #146.**
  - Stok › Ubah: nama, satuan, batas minimum **+ stok sekarang** (perubahan stok = move opname "Diubah manual", selisih tercatat).
  - Riwayat › **Batalkan** satu catatan manual (awal/masuk/pakai/opname): `POST …/stock/moves/:id/revert` (pemilik
    `/api/member/shops/:id/stock/…`, tim `/api/staff/shops/:id/stock/…`). Stok −qty, reverted_at diisi, atomik & anti dobel.
    Ditolak: catatan dari transaksi (hapus transaksinya), sudah ada opname sesudahnya (pakai Ubah), tim selain miliknya hari ini.
    GET stok kini kirim `linked` (0/1) per move.
  - Dites lokal: salah pakai 100 → batalkan → kembali; ulang 409; linked 400; sebelum opname 409; opname terakhir bisa;
    tim batalkan miliknya 200, punya pemilik 403; UI HP Ubah 93→90 lalu batalkan → 93, 0 error JS.
- **2026-11-06 — Stok oleh tim + mode tim dirapikan: live #145.**
  - Worker: `/api/staff/shops/:id/stock[/materials|/moves]` → handleShopStock(..., { name }) — tim boleh lihat, tambah bahan,
    pakai/masuk/hitung fisik (by_name = nama tim, tanggal dipaksa hari ini); ubah/arsip bahan & aturan per produk → 403;
    respons tim tanpa cost/avg_cost & tanpa bahan arsip. Usaha tak diberikan → 403.
  - StockView: context { api, staff, onBuy } (pemilik pakai stockService, tim staffStockService). Tombol **Beli <bahan>** di
    tiap bahan → Catat pengeluaran dengan bahan terpilih (uang keluar + stok masuk sekaligus) — pemilik & tim.
  - /tim ditulis ulang: header sapaan, menu bawah Ringkas / Kasir / Stok (badge hampir habis), pilihan usaha berupa chip,
    kasir dengan Catat biaya & Stok + statistik (omzet, oleh kamu, biaya), Ringkas dengan kartu per usaha & peringatan stok.
  - Dites lokal: API tim (pakai/opname/tambah 201 "Rina", ubah/arsip/aturan 403, usaha lain 403, cost disembunyikan);
    Playwright HP+web: Beli Botol 50 pcs Rp125.000 → stok 198→248, biaya dari rekening kunci "oleh Rina"; 0 error JS, tanpa loop muat.
- **2026-11-06 — live #144:** MCP stok (get_shop_stock / set_shop_stock /
  set_shop_recipes — lihat entri Stok di bawah) + **kasir umum, bukan khusus top up**: "Cari produk…", contoh teks/prompt
  netral, dan **kolom pembeli tidak lagi wajib otomatis untuk toko berkategori** — kini gaya kasir `buyer: opsional|wajib`
  (Tampilan › Data pembeli; bawaan opsional; MCP set_kasir_style ikut). CXA Store perlu disetel "Wajib" oleh Bos.
  Dites lokal: Toko Kue (berkategori) bayar tanpa pembeli OK + stok resep berkurang.
- **2026-11-06 — Usahaku › Stok bahan + Resep produk: live #143** (run pertama gagal: Cloudflare API 503 "no healthy upstream", re-run sukses). Migrasi 0033 sudah dijalankan Bos.
  - Tabel: `shop_materials` (stok sekarang), `shop_stock_moves` (buku stok: awal/beli/masuk/pakai/jual/opname,
    qty bertanda, ref_tx_id, ref_key unik = anti dobel, reverted_at), `shop_recipes` (bahan per 1 produk, key "kategori|nama").
  - Kasir tombol **Stok** (badge hampir habis): tab Bahan (tambah, pakai/masuk/hitung fisik, ubah, arsip), Resep
    (bahan per produk + modal & untung per produk dari harga beli rata-rata), Riwayat. Kartu Usahaku: "N bahan hampir habis".
  - Biaya bisa "Masuk ke stok" (kind beli, cost = nominal → harga rata-rata). Penjualan kasir (pemilik & tim) mengurangi
    stok sesuai resep dalam batch yang sama dengan transaksi (dobel request_id → stok tidak terpotong lagi).
    Webhook website BELUM mengurangi stok (tidak ada kunci produk).
  - Umum untuk semua jenis usaha (bukan parfum saja): istilah "bahan / barang", tab Daftar / Per produk / Riwayat,
    satuan bebas, tombol **"Jadikan stok 1:1"** (toko barang jadi: tiap produk = 1 barang stok, batch dari klien,
    maks 100 bahan/usaha). Pilihan cepat Biaya: bahan/barang toko itu dulu, lalu umum (bahan baku, kemasan, ongkir, sewa, gaji…).
  - Hapus transaksi (kedua jalur DELETE) → stok dikembalikan, KECUALI bahan yang sudah di-hitung fisik (opname) sesudahnya.
  - Tim: `/api/staff/me` kirim `materials` (baca saja), Catat biaya + masuk stok boleh; ubah bahan/resep/opname hanya pemilik.
  - Tanpa tabel 0033: semua alur lama jalan (stok dilewati), endpoint stok 503.
  - MCP (gratis FREE, tulis butuh scope write): `get_shop_stock`, `set_shop_stock` (isi dari Excel/sheet: buat baru /
    setel stok sisa sebagai opname, bawaan PRATINJAU, apply: true; idempotency_key), `set_shop_recipes` (bahan per produk
    by i / name+group, bahan by nama). Dites lokal lewat /mcp: pratinjau tidak menulis, apply buat 2 + setel 1, tidak valid
    dilaporkan, produk/bahan tak ketemu dilaporkan.
  - Dites lokal: tambah bahan (dup 409, negatif 400), resep abaikan bahan asing, jual 2 → −2 botol −60,5 ml, dobel 409 stok
    tetap, jual tim −1/−30,25 "oleh Rina", beli via biaya +100 (avg Rp2.500/pcs), bahan asing 400, opname delta & dobel 409,
    hapus jual/biaya mengembalikan (yang ter-opname tidak), arsip → tidak dipotong, cookie tim → stok pemilik 401. UI HP+web 0 error JS.
- **2026-11-06 — Pengeluaran usaha + rapikan HP: live #142.**
  - Kasir (pemilik & tim) tombol **Biaya** → catat beli botol/dus/bahan: transaksi `pengeluaran` kategori
    **"Biaya Usaha"** (sub: Bahan & Stok / Kemasan / Operasional / Lainnya), related_type 'shop', request_id
    anti dobel (payload_json.expenseId), saldo rekening berkurang dalam satu batch. Tim: rekening kunci + hari ini.
  - Endpoint: `POST /api/member/shops/:id/expense`, `POST /api/staff/shops/:id/expense`; `/api/staff/me` kini kirim `type`.
  - Semua hitungan omzet kini HANYA pemasukan (sebelumnya semua tx related_type 'shop'); Usahaku menampilkan
    Biaya & Bersih (omzet − biaya), kasir: Omzet hari ini / Biaya hari ini / Bersih bulan ini; daftar "Hari ini" campur (biaya merah).
  - HP: tombol hero tidak terpotong, label tahap tidak numpuk, aksi kasir di baris sendiri, bar struk tidak menutupi daftar.
  - Catatan: "Biaya Usaha" belum ada di daftar kategori bawaan (tidak diubah supaya user lama aman) — tampil sebagai
    teks kategori di Transaksi/Rekap. Dites lokal: pemilik a2 −45.000, dobel 409, tim a3 −12.000 "· oleh Rina", usaha lain 403,
    cookie silang 401; UI HP 0 error JS.
- **2026-11-06 (branch claude/usahaku-web) — Usahaku › Tim (akun kasir) Tahap 1, **live #140/#141**. Migrasi 0032 sudah (Bos sempat buat & coba login akun tim). #141: "@" di depan username dibuang otomatis (login/buat), tampilan tanpa @.**
  - Pemilik: tombol **Tim** di hero Usahaku → buat anggota (nama, username `toko-nama` — tanda hubung = penanda akun tim,
    sandi awal, usaha yang boleh dibuka, rekening Rupiah non-kartu-kredit yang DIKUNCI). Batas FREE 1 / PRO 5.
    Atur: ganti usaha/rekening, reset sandi, nonaktifkan, hapus (semua mencabut sesi).
  - Anggota login di `/tim` (atau login biasa — username ber-tanda-hubung dialihkan ke `/tim`). Sesi terpisah
    (cookie `<SESSION_COOKIE_NAME>_tim`, tabel staff_sessions) — tidak pernah lolos requireSession → /api/member/* 401.
    Hanya Ringkas (omzet hari ini) + kasir usaha yang diberikan. Penjualan: rekening & tanggal dipaksa server
    (rekening kunci, hari ini WIB), catatan "· oleh <nama>", request_id idempoten.
  - Endpoint: `/api/staff/{login,logout,me,password,shops/:id/sale}`, `/api/member/staff[/:id]`.
  - Dites lokal (wrangler dev): validasi (username/sandi/usaha asing/kartu kredit ditolak), limit FREE 409, dup 409,
    cookie staff → member 401, cookie pemilik → /api/staff/me 401, /me tanpa link_url/hook/kontak, jual masuk Tunai +15.000,
    ulang 409, usaha tak diberikan 403, reset sandi & nonaktifkan mencabut sesi, login nonaktif 403, logout. UI web + HP 0 error JS.
  - Belum: Tahap 2 (peran Pengelola). Belum dicoba di HP asli / app Capacitor.
- **2026-11-06 (branch claude/usahaku-web) — "Baca ulang website": cek katalog (tambah & hapus) via AI-mu, **live #139**. Tanpa SQL.**
  - MCP baru `sync_shop_catalog` (tulis, gratis FREE): kirim SELURUH produk dari website → produk baru ditambah
    (disisipkan setelah produk terakhir di kategori yang sama), yang tidak ada lagi DIHAPUS, harga diperbarui.
    Bawaan `apply: false` = PRATINJAU (tambah/hapus/harga_berubah, total sebelum/sesudah), simpan dengan `apply: true`.
    Penghapusan besar (>5 & >30% katalog) ditolak kecuali `allow_large_removal: true`. Penjualan lama tidak terpengaruh.
  - Layar 💲 Harga: tab "Baca ulang website" dengan 2 pilihan — **Cek katalog** (sync_shop_catalog, pratinjau dulu) dan
    **Cek harga** (update_shop_prices). Kelola › Website: kalau katalog sudah terisi, perintah AI memakai sync_shop_catalog
    (pratinjau) — bukan set_shop_products replace.
  - Dites lokal: pratinjau tidak mengubah DB; apply: +344 Diamond (di grup ML), −86 Diamond FF, 1 harga berubah; hapus 8/10
    → pratinjau memperingatkan, apply tanpa izin ditolak, dengan izin tersimpan; UI HP 0 error JS.
- **2026-11-05 (branch claude/usahaku-web) — Update harga "hanya yang sudah ada" lewat AI-mu, **live #138**. Tanpa SQL.**
  - MCP baru `update_shop_prices` (tulis, gratis FREE): HANYA mengubah harga produk yang sudah ada, tidak pernah
    menambah/menghapus. Cocok lewat `i` (get_shop kini mengirim `i` + `website`; kalau `name` ikut dikirim & tidak
    cocok dengan i → tidak diubah) atau name+group persis; nama sama di beberapa kategori tanpa group → `ambiguous`
    (tidak diubah). Laporan updated/unchanged/not_found/invalid_price/ambiguous; mengisi catalog_synced_at.
  - Webhook `/products` mode baru `"prices"` (logika sama, `applyPriceUpdates`).
  - Layar 💲 Harga: tab "Ubah manual" / "Dari website (AI-mu)" — kartu AiMcpCard dengan perintah langkah demi
    langkah (get_shop → baca website → cocokkan yang ada → update_shop_prices → laporan). Catatan: Leosiqra tidak bisa
    menjalankan AI pengguna terjadwal; sarankan fitur tugas terjadwal di aplikasi AI-nya atau webhook.
  - Dites lokal: i, i+nama salah (tidak diubah), ambigu, dengan group, tidak ketemu, harga 0; webhook prices: 2 diubah,
    1 not_found, jumlah produk tetap 5; UI HP 0 error JS.
- **2026-11-05 (branch claude/usahaku-web) — Update harga manual & otomatis, **live #137**; migrasi 0031 SUDAH dijalankan Bos (jalan kedua kali → "duplicate column" = wajar, kolom sudah ada).**
  - **MIGRASI di D1 Console** (0031_shop_catalog_sync.sql; boleh sebelum/sesudah deploy — tanpa kolom, sinkron tetap
    jalan, cuma waktu "terakhir diperbarui" tidak tercatat): `ALTER TABLE shops ADD COLUMN catalog_synced_at TEXT;`
  - Otomatis: `POST /api/hooks/shop/<id>/products` (kunci webhook yang sama, `authShopHook` dipakai bersama dengan
    webhook penjualan) body `{ mode: "update"|"replace", products: [{ name, price, group?, unit? }] }` — update =
    group+nama sama ikut harga, baru ditambah, lainnya tetap; balasan updated/added/unchanged; maks 120; harga 0 dibuang.
  - Manual: tombol "Harga" di header kasir → `PriceEditor.tsx` (cari, naik/turun X% untuk hasil cari/semua, bulatkan
    Rp100, edit per produk, selisih tampil, simpan sekali). HookSection: bagian "Perbarui harga otomatis" + contoh kode;
    perintah AI ikut mencakup sinkron harga. Banner "Harga diperbarui otomatis dari website: …" di editor harga.
  - Dites lokal: sebelum migrasi update jalan & GET tetap; setelah migrasi waktu tercatat; kunci salah 401, kosong/121
    produk/harga 0 → 400, replace; editor web+HP: +5% bulat Rp100 hanya hasil cari "Diamond" + 60 UC manual → tersimpan.
- **2026-11-05 (branch claude/usahaku-web) — Status "AI tersambung" di Ladangku & Pengaturan, **live #137**. Tanpa SQL.**
  - `src/lib/mcpStatus.ts` (`useMcpStatus`, cache 30 dtk, muat ulang saat tab aktif, `refreshMcpStatus` dipanggil
    McpConnectCard setelah load) dari `/api/member/mcp/tokens`: none / read / write + nama AI.
  - `AiMcpCard` langkah 1: write → "✓ AI tersambung: Claude · izin mengubah aktif" + Atur; read → peringatan
    "izin baca saja — sambungkan ulang & centang izin mengubah" + Atur; none → Hubungkan (seperti dulu).
  - Pengaturan › Aplikasi terhubung: kartu Claude & ChatGPT badge "Terhubung" + "Tersambung: <nama> — Atur untuk
    menambah AI lain", tombol Atur TETAP. McpConnectCard: baris status "N AI tersambung …" + cara menambah AI lain.
  - Dites lokal (Playwright): tiga keadaan write/read/none di kasir › Tampilan, kartu Pengaturan & kartu MCP, 0 error JS.
- **2026-11-05 (branch claude/usahaku-web) — Gambar katalog: skema MCP lengkap + ikon data:image, **live #137**.**
  - Laporan Bos (balasan Claude-nya): `set_kasir_style` belum mencantumkan `logoUrl`/`categoryImages`, `list_shops`
    belum memuat semua pilihan. Kini skema set_kasir_style punya logoUrl, categoryImages (DIGABUNG, "" = hapus),
    browse, mode; `kasir_style_options` memuat semua pilihan + aturan gambar.
  - Gambar boleh `data:image/(png|jpeg|webp|gif|svg+xml)` ≤8.000 karakter (ikon SVG orisinal buatan AI pengguna),
    total ≤150.000; `data:text/html` dll ditolak. set_catalog_images melaporkan `rejected_invalid` + `dropped_total_limit`.
  - Klien MCP (Claude/ChatGPT) memuat daftar alat saat chat dimulai → setelah deploy pengguna perlu chat BARU
    (atau sambung ulang konektor) supaya skema baru terbaca.
  - Dites lokal: skema 19 field, ikon SVG ML/PUBG + logo terpasang & Free Fire lama tetap, data:text/html dibuang,
    data 9.000 karakter ditolak & dilaporkan, kasir web+HP menampilkan ikon, 0 error JS.
- **2026-11-05 (branch claude/usahaku-web) — Logo toko & gambar per kategori, **live #136**. Tanpa SQL.**
  - `style_json.logoUrl` + `categoryImages {group: url}` (maks 60). `safeImageUrl` = https saja (bukan http/data:/
    javascript:, tanpa IP/localhost/.internal, ≤500 karakter). Tampil lewat `CatalogImage` (`<img>` lazy,
    referrer dimatikan, gagal muat → inisial/emoji). Dipakai di header kasir, kotak katalog, chip, judul kategori, kartu
    toko di Usahaku; juga dikirim ke desain bebas (`shop.logoUrl`, `shop.categoryImages`).
  - MCP baru `set_catalog_images` (tulis, gratis FREE): merge per kategori, image_url kosong = hapus, melaporkan
    `rejected_not_https` & `warning_unknown_categories`. Editor Tampilan: bagian "Logo & gambar kategori" (tautan
    manual + kartu "Minta AI-mu memasang gambar"). Editor hanya mengirim field yang DIUBAH dan Worker
    MENGGABUNGKAN dengan style tersimpan (PUT shops/:id style = merge) — perubahan AI via MCP saat editor terbuka
    tidak tertimpa (dites: AI pasang logo+gambar, editor ganti tema → ketiganya tersimpan).
  - **Akun Bos SENGAJA belum diisi gambar** (Bos mau tes sendiri lewat MCP).
  - Dites lokal (gambar disimulasikan): MCP pasang logo + 2 kategori, http/data:/IP ditolak, kategori tak dikenal
    diperingatkan, hapus per kategori; PUT javascript: dibuang; web+HP: 3 gambar tampil, gambar 404 & tanpa gambar →
    inisial berwarna; 0 error JS.
- **2026-11-05 (branch claude/usahaku-web) — Kasir "Katalog kategori", **live #135**. Tanpa SQL.**
  - `style_json.browse` = 'katalog' (DEFAULT baru) | 'gulir'. Katalog: grid kotak per kategori/game (ikon inisial, jumlah
    pilihan, "mulai Rp…", badge ×n kalau ada di struk) → ketuk = halaman daftar harga kategori itu + tombol "Kembali ke
    katalog" (gulir ke atas). Chip geser disembunyikan; pencarian tetap lintas kategori. 'gulir' = tampilan lama (chip +
    semua produk). Pilihan "Cara jelajah" di editor & `browse` di MCP set_kasir_style.
  - Dites lokal web+HP: 4 kotak, buka Free Fire → 3 produk saja, tambah → Kembali → badge ×1, cari "uc" → 2 produk,
    0 error JS.
- **2026-11-05 (branch claude/usahaku-web) — Kasir mode BEBAS (desain HTML/CSS/JS sendiri), **live #135**. Tanpa SQL.**
  - `style_json.mode` = 'bawaan' | 'bebas' + `customHtml` (maks 60 rb karakter). Desain TIDAK pernah dijalankan di
    halaman Leosiqra: `CustomKasirFrame.tsx` → `<iframe sandbox="allow-scripts">` tanpa allow-same-origin (origin
    kosong: tanpa cookie/localStorage/API sesi/halaman induk; tanpa forms/popup/top-navigation) + CSP di awal dokumen
    (default-src 'none', tanpa koneksi; img https:/data:; Google Fonts). Jembatan `window.Leosiqra`: onData (katalog +
    isi struk), add(i)/remove(i), checkout(), rupiah(n). Pesan dari iframe divalidasi (sumber, jenis, indeks) dan dibatasi
    15/detik. Struk, ID pembeli & pencatatan uang tetap komponen Leosiqra.
  - Editor Tampilan: "Gaya kasir: Bawaan / Bebas" — textarea kode, "Pakai contoh" (`KASIR_SAMPLE_HTML`), pratinjau
    interaktif, kartu "Minta AI-mu mendesain". MCP baru `set_kasir_template` (tulis, gratis FREE) + `mode` di
    set_kasir_style; list_shops tidak mengirim HTML (has_custom_html), get_shop mengirim.
  - Dites lokal: desain contoh → klik produk masuk struk Leosiqra (70 Diamond ×2 + 86 Diamond = Rp40.000), Bayar di
    desain membuka struk (web: panel samping, HP: sheet); desain JAHAT (cookie, localStorage, parent.document, fetch &
    XHR ke /api/member/accounts, top.location, window.open) → semua diblokir, halaman induk tetap; set_kasir_template
    via MCP akun FREE → tampil di HP. 0 error JS.
  - Catatan risiko yang diterima: desain bisa menampilkan gambar https (bisa dipakai mengirim data yang DIKETIK DI
    DALAM desain ke luar). Data yang diterima desain hanya katalog publik; teks peringatan "jangan ketik PIN/password
    di dalam desain" tampil di kasir.
- **2026-11-05 (branch claude/usahaku-web) — Sambungkan website (webhook) + rombak tampilan kasir, **live #134**; migrasi 0030 SUDAH dijalankan Bos.**
  - **MIGRASI WAJIB di D1 Console** (file 0030_shop_hook.sql, boleh sebelum/sesudah deploy — Worker tahan kolom belum
    ada: kasir jalan, "Sambungkan website" & webhook membalas 503):
    `ALTER TABLE shops ADD COLUMN hook_hash TEXT;` / `ALTER TABLE shops ADD COLUMN hook_account_id TEXT;` /
    `ALTER TABLE shops ADD COLUMN hook_last_at TEXT;`
  - Webhook publik `POST /api/hooks/shop/<shopId>` (`handleShopHook`), header `Authorization: Bearer lsq_shk_…`. Kunci =
    `mcpRandomSecret`, disimpan SHA-256 (`hook_hash`) — tidak pernah dikirim ke klien (GET hanya `hook_on`). Body:
    `order_id` (wajib, unik → `payload_json.saleId = "web:<order_id>"`), `amount` (wajib, Rupiah), opsional product,
    buyer (PIN/OTP ditolak), qty, date. Rekening tujuan = `hook_account_id` (dipilih user, IDR). Rate limit
    MCP_RATE_LIMITER per usaha. Preflight browser tidak mengizinkan header authorization → hanya server-ke-server.
    Catatan transaksi berakhiran " · via website" + `payload.source = 'website'` (badge 🌐 di kasir).
  - Pencatatan kasir & webhook kini satu fungsi `recordShopSale` (batch atomik yang sama, saleKey anti dobel).
  - Member: `POST /api/member/shops/:id/hook {account_id}` → kunci (SEKALI) + url; ganti = kunci lama mati;
    `DELETE` = putus. UI `HookSection.tsx` di Kelola: status (Tersambung → rekening · terakhir masuk), contoh kode
    Node/PHP/cURL, kartu AI-mu (perintah TANPA kunci).
  - Tampilan kasir tambahan (style_json, tanpa migrasi baru): header besar/ringkas, posisi struk kiri/kanan, ukuran
    tombol normal/besar, tampilkan omzet/cari/penjualan hari ini. Juga di MCP set_kasir_style.
  - Dites lokal: sebelum migrasi (GET jalan, 503), tanpa/salah kunci 401, order_id/amount/PIN 400, sah 201 saldo +19.500,
    kirim ulang = duplicate, 3× paralel → 1 tercatat (saldo +29.500 total), ganti kunci → lama 401, kunci toko lain 401,
    putus → 401, tanpa sesi tidak bisa buat kunci; Playwright web+HP 0 error JS.
- **2026-11-05 (branch claude/usahaku-web) — MCP Usahaku GRATIS untuk FREE, **live #134**. Tanpa SQL.**
  - Keputusan Bos: tool tulis Usahaku (`create_shop`, `update_shop`, `set_shop_products`, `set_kasir_style`) boleh untuk
    member FREE. Izin tulis (scope `write`) kini bisa dibuat semua member (token manual & OAuth); tool uang
    `add_transaction` & `set_budget` ditandai `pro: true` dan tetap khusus PRO (`mcpCanUse` di tools/list + cek per
    panggilan). Token baca-saja tetap tidak bisa menulis apa pun. Respons token/izin: `canWrite: true` +
    `canWriteMoney` (= PRO). Teks layar izin (McpConnectCard, /izinkan-ai), tabel paket, dan /panduan/mcp diperbarui.
  - Member FREE yang SUDAH terhubung dengan token/izin baca perlu menghubungkan ulang & mencentang izin mengubah.
  - Dites lokal: FREE+tulis → tool Usahaku ada & set_kasir_style jalan, add_transaction ditolak (0 transaksi);
    FREE+baca → tool tulis tidak ditawarkan, panggilan ditolak; PRO → semua tool.
- **2026-11-05 (branch claude/usahaku-web) — Usahaku TANPA AI Leosiqra (keputusan Bos: semua lewat AI/MCP milik
  pengguna), **live #133**. Tanpa SQL.**
  - DIHAPUS dari Worker: `handleShopIdeas` (ide usaha), `handleShopImportPrices` + `handleShopImportPages` + semua
    pengambil halaman (fetchDirectHtml/reader r.jina.ai/pickShopPages), kuota `shopIdeaAi`/`shopImportAi`, env
    `SHOP_IMPORT_READER`. Rute lama (`/shops/ideas`, `/:id/import-prices`, `/:id/import-pages`) membalas **410**
    `code: use_mcp` + pesan. Riwayat kode ada di git (commit sebelum ini) kalau perlu dikembalikan.
  - MCP baru: `create_shop` (simpan ide usaha pilihan pengguna, + products & plan, maks 5 usaha) dan `update_shop`
    (nama/tagline/deskripsi/emoji/WA/cara bayar/area/website/rencana) — pakai `sanitizeShopFields` yang sama dengan
    aplikasi (PIN/OTP & tautan editor ditolak, WA → 62…). Instruksi server MCP: ambil harga website dengan alat web
    milik AI-nya lalu `set_shop_products`.
  - UI: komponen bersama `AiMcpCard` (1 Hubungkan · 2 Salin perintah · 3 Muat ulang + Buka Claude/ChatGPT) dipakai di
    Usaha baru (ide), Kelola › Website (ambil harga), Tampilan kasir. Usahaku & Kasir memuat ulang otomatis saat tab
    kembali aktif (`visibilitychange`). `shopService.ideas/importPrices/importPages` dihapus.
  - **Akibat yang perlu Bos tahu**: menyimpan lewat AI = tool tulis MCP = **khusus PRO**. Member FREE masih bisa
    daftar usaha & isi katalog manual, dan AI-nya bisa membaca, tapi tidak bisa menyimpan lewat AI.
  - Dites lokal: 410 untuk 3 rute lama; create_shop/update_shop + validasi; Playwright web+HP 0 error JS.
    **Belum**: dipanggil dari Claude/ChatGPT asli (termasuk apakah AI-nya mampu membuka semua halaman cxastore.id).
- **2026-11-05 (branch claude/usahaku-web) — perbaikan kecil, **live #132**. Tanpa SQL.**
  - Bug "Hubungkan AI macet" di Tampilan kasir (web): panel Pengaturan (z-80) terbuka DI BELAKANG Modal (z-88). Sekarang
    popup ditutup dulu lalu `openSettings('app-mcp')` (langsung kartu Claude & ChatGPT). HP: tautan /app/profile + tutup.
  - Nama kategori dari penemu halaman: teks link gabungan ("MOBILE LEGENDS Moonton MOBILE LEGENDS") → potongan yang
    cocok dengan nama dari URL ("MOBILE LEGENDS"). Berlaku untuk impor BARU — kategori lama di katalog Bos tetap sampai
    diambil ulang (Ganti semua).
  - Placeholder Daftarkan usaha: "mis. Toko Kue Leosiqra" / "mis. Kue kering & bolu rumahan".
- **2026-11-05 (branch claude/usahaku-web) — Ladangku layar penuh + tampilan kasir (manual & AI pengguna via MCP), **live #131** (migrasi 0029 SUDAH dijalankan Bos).**
  - **MIGRASI WAJIB di D1 Console** (boleh sebelum/sesudah deploy — Worker tahan kolom belum ada: baca tanpa kolom,
    simpan tampilan → 503 "belum aktif"): `ALTER TABLE shops ADD COLUMN style_json TEXT;` (file 0029_shop_style.sql).
  - Web `/membership/ladang` (+ `/ladang/kasir`) masuk `FULLSCREEN_PATHS`: tanpa sidebar, header (Ringkasan · judul tab
    · orb AI) + dock melayang seperti Investasiku. HP tetap tab pil.
  - Halaman Usaha dirapikan: hero omzet bulan ini / hari ini / transaksi / jumlah usaha; kartu toko berwarna tema
    kasirnya + Hari ini / Bulan ini / Produk; baris "langkah berikut" hanya kalau belum tahap Jualan.
  - **Tampilan kasir** (`KasirStyleEditor.tsx`, tema di `kasirTheme.ts`): tema 8 warna, tata letak Kartu/Daftar/Ringkas,
    kolom 2/3/4, gaya kartu, satuan, teks sambutan, penutup struk, urutan kategori. Worker `sanitizeKasirStyle` =
    whitelist (tema/tata letak tak dikenal → nilai lama, teks tanpa `<>`, field lain dibuang). BUKAN HTML/CSS bebas.
  - **MCP** (AI milik pengguna, tidak memakai kuota AI Leosiqra): `list_shops`, `get_shop` (baca), `set_kasir_style`,
    `set_shop_products` (tulis — PRO + token izin tulis, sama dengan tool tulis lain; mode append cocok per group+nama,
    harga 0 dibuang, maks 120). Instruksi server MCP ditambah. Editor punya "Salin perintah" + "Hubungkan AI".
  - `Modal` & `BottomSheet` kini `role="dialog"` + `aria-label`.
  - Dites lokal: tanpa kolom (GET jalan, simpan 503), sanitasi style nakal, MCP tools/list (FREE: tool tulis hilang,
    panggil → ditolak), set_kasir_style/append/usaha orang lain → ditolak; Playwright web+HP 0 error JS.
    **Belum**: dipanggil dari Claude/ChatGPT asli.
- **2026-11-05 (branch claude/usahaku-web) — Halaman KASIR per usaha, **live #130**. Tanpa SQL.**
  - Route baru `/membership/ladang/kasir?id=<usaha>` & `/app/ladang/kasir?id=` (`KasirView.tsx`). Klik usaha di Usahaku →
    kasir (bukan popup lagi). Header: omzet hari ini / jumlah transaksi / bulan ini + "Kelola" (= `ShopDetail` lama:
    kontak, produk, katalog, website — tanpa ringkasan jualan). Katalog: cari + chip kategori + kartu produk (ketuk = +1,
    badge ×n). Struk (web ≥lg panel kanan; HP & web sempit bar bawah → sheet): item ±, "Item di luar katalog", Nama/ID
    pembeli (wajib kalau produk berkategori), rekening (diingat per usaha di localStorage), tanggal, Total diterima bisa
    diubah (potongan ditampilkan) → `POST /shops/:id/sale` (satu transaksi, request_id) → layar selesai + "Salin struk"
    (teks WA) + "Transaksi baru". Daftar "Penjualan hari ini".
  - Worker: sale menerima `items` (≤30, hanya catatan di `payload_json.items`; nominal tetap `amount`). `SaleForm` lama
    di UsahaView dihapus. DevNoticeBanner disembunyikan di `/app/ladang/kasir` (menimpa bar struk). `BottomSheet` kini
    `role="dialog"` + `aria-label` judul. Tombol Kelola di HP punya aria-label.
  - Diuji lokal web + HP: 4 item (70rb) dipotong jadi 60rb, tanpa ID ditolak, catatan "[CXA Store] 70 Diamond ×2,
    140 Diamond, 86 Diamond · 112233 (2001) · Rudi", items tersimpan, saldo +60rb per transaksi, struk tersalin, 0 error JS.
- **2026-11-05 (branch claude/usahaku-web) — Baca SEMUA halaman game dari website toko, **live #130**. Tanpa SQL.**
  - Permintaan Bos: toko top up (mis. https://cxastore.id/) punya halaman per game (`/id/mobile-legends`) — AI harus
    membuka semuanya. **cxastore.id TIDAK bisa dibuka dari sandbox** — strukturnya asumsi, perlu dicek di produksi.
  - Worker baru `POST /api/member/shops/:id/import-pages {url}` (tanpa AI, tanpa kuota, rate-limit biasa): ambil
    beranda (`fetchDirectHtml`, pengaman SSRF sama) → link `<a href>` (+ alt gambar) → kalau < 3, pembaca r.jina.ai
    dengan `x-with-links-summary` (markdown, termasuk link bergambar) → `pickShopPages`: domain sama saja, maks 60,
    buang beranda/`/id`, login/cek transaksi/blog/kebijakan/akun/aset, query & hash dibuang; judul = teks link
    (kata generik "Beli/Top up/Lagi" → dari URL).
  - `import-prices` menerima `group` (nama halaman → kategori produk), teks per halaman ≤20 rb karakter, kuota baru
    terpisah `$.shopImportAi` **60 halaman/hari** (dulu ikut kuota ide 5/hari). `shopQuota()` generik.
  - UI Website: Ambil daftar harga → daftar halaman (centang, Pilih semua/Kosongkan) → baca satu per satu dengan
    progres + "Berhenti & pakai hasil" (rate-limit ditunggu 12 dtk, ulang ≤3×; kuota habis = berhenti) → "N produk
    dari M halaman" + daftar halaman tanpa harga → Ganti semua/Tambahkan. Tanpa sub-halaman → baca halaman itu saja.
    Selama proses, kotak brief & kolom link disembunyikan (cuma baris alamat).
  - Dites lokal (mock): 4 halaman ketemu dari beranda berisi login/cek-transaksi/blog/IG/logo/`/id`; halaman tanpa harga
    → kuota dikembalikan (3 terpakai); situs JS → via pembaca, link bergambar ketemu; web + HP → kasir 3 kategori.
- **2026-11-05 (branch claude/usahaku-web) — **live #129**. Tanpa SQL.**
  - **Tagih › Nyicil**: tombol Nyicil per piutang → nominal (+ chip 25%/50%) → `debtService.pay` (endpoint lama,
    atomik, server memotong kelebihan jadi pelunasan). Progres "Sudah kembali X dari Y". Diuji: 25rb + 30rb + Sudah
    bayar 45rb = 100rb, status lunas, saldo +100rb persis.
  - **Bug Kekayaan (laporan Bos)**: filter "Lunas" hanya menampilkan catatan yang DIBUAT di bulan terpilih → piutang
    Oktober yang dilunasi November tidak muncul di mana pun. Sekarang ikut tampil kalau ada pembayaran di bulan itu
    (`paidMonthsByDebtId`, HutangPanel). Diuji: sebelum fix hanya 1 dari 2, sesudah 2 dari 2.
  - **Usahaku — AI ide ngaco** (Bos: "CXA Store, top up games" → keluar jastip makanan): prompt ide sekarang WAJIB di
    bidang yang disebut user, usaha yang sudah ada = ide pertama pakai nama aslinya, top up/voucher game dinyatakan legal;
    temperature 0.8 → 0.5. **Belum dites dengan AI asli.** + jalur **"Sudah punya usaha? Daftarkan langsung"**
    (`DirectShopForm`: nama, ikon, jualan apa — tanpa AI, tanpa kuota) → detail usaha (isi WA, tempel website).
- **2026-11-05 (branch claude/usahaku-web) — Usahaku › Website + kasir top up, **live #128**. Tanpa SQL baru.**
  - Bagian "Website" di ShopDetail (`WebsiteSection`, `UsahaView.tsx`): belum ada link → kotak "Belum punya website?"
    (Salin brief markdown `websiteBrief()` di `shopService.ts` + Buka Pabrik.AI `https://app.vantis.sh` + Lihat isi brief),
    kolom tautan (DIPINDAH dari ContactForm), "Ambil daftar harga dari website" → pratinjau → Tambahkan (nama sama =
    harga ikut website, sisanya ditambah, maks 20) / Ganti semua / batal. Tahap "Promosi" → "Online" (`promotedAt` ATAU
    `linkUrl`).
  - Worker `POST /api/member/shops/:id/import-prices` (lihat kode: `fetchPublicPage`, `pageHtmlToText`, cadangan
    r.jina.ai, env `SHOP_IMPORT_READER=false` mematikan). Tambahan sesi ini: usaha bukan milik user → 404 sebelum fetch;
    `shopMoney` membuang sen ",00"/".00" dulu ("Rp1.500.000,00" → 1.500.000, dulu jadi 150 juta).
  - Dites lokal (wrangler + mock halaman/jina/AI): ditolak → http, localhost, 127.0.0.1, [::1], 2130706433,
    leosiqra.com, *.internal, redirect ke 127.0.0.1, `/studio?sessionId=`, 403, bukan HTML — kuota TIDAK terpotong;
    redirect ke halaman toko OK; halaman JS → `via: pembaca`; "Rp22.000" → 22000, harga 0 dibuang, `<script>` dinetralkan;
    tanpa sesi 401; kuota 5/hari menolak ke-6. UI Playwright web + HP (`/membership/ladang#usaha`, `/app/ladang#usaha`):
    salin brief, tautan editor ditolak, Tambahkan & Ganti semua tersimpan, tahap jadi Online, 0 error JS.
  - **Belum diverifikasi di produksi**: AI & situs ASLI (r.jina.ai dan Pabrik.AI tidak bisa dijangkau dari sandbox). Rate-limit AI (12/menit)
    ikut terpakai oleh permintaan yang ditolak validasi — sengaja dibiarkan (murah, mencegah spam).
  - **+ Kasir & katalog berkategori (permintaan Bos: katalog top up FF/MLBB/PUBG).** Produk punya `group` opsional
    (kategori, ≤40 karakter, di `products_json` — tanpa migrasi). `SHOP_PRODUCTS_MAX` 20 → **120** (frontend
    `PRODUCTS_MAX` sama). AI import mengisi `group`, teks halaman ≤30 rb karakter, `max_tokens` 9000. "Catat penjualan"
    jadi **"Buka kasir"** kalau ada kategori: pilih kategori (kotak + cari) → pilih nominal → **Nama / ID pembeli WAJIB**
    → jumlah/total/rekening → simpan. Sale menerima `buyer` (≤60, PIN/OTP ditolak) → catatan transaksi
    "[Usaha] Free Fire · 140 Diamond ×2 · 5550001 (2101) · Sari" + `payload_json.buyer`. Tambahkan saat import
    mencocokkan kategori+nama. Katalog WA & brief dikelompokkan per kategori. Dites lokal (mock): import 8 produk
    3 kategori, kasir web+HP, total 2×19.500 = 39.000, tanpa ID ditolak, saldo +10.000 sekali (kirim ulang 409),
    0 error JS. Gambar katalog PNG tetap 7 produk pertama.
- **2026-11-04 (branch claude/usahaku) — Usahaku + tab Ringkas + Jual pakai foto & Sedang dijual, live #127.**
  - Tabel `shops` & `listings` dibuat Bos di D1 Console pakai versi PENDEK (CREATE minimal + ALTER ADD COLUMN, tanpa
    FK/DEFAULT — baris panjang & tanda kutip rusak saat ditempel). Isinya setara file 0027/0028; hapus user/reset tetap
    menghapus manual. Kalau perlu cek: `PRAGMA table_info(shops)` / `(listings)`.
  - **Migrasi `cloudflare/migrations/0027_shops.sql` WAJIB dijalankan Bos di D1 Console sebelum deploy** (tabel `shops`).
  - **+ Migrasi `cloudflare/migrations/0028_listings.sql` (tabel `listings`, "Sedang dijual") juga WAJIB sebelum deploy.**
  - **Jual pakai foto**: `SellFlow` punya Foto/Galeri → `itemService.scan` mengisi nama/varian, foto ikut ke
    `POST /items/appraise` (`image_base64`, ≤2 MB, magic bytes) → AI menilai kondisi (`appraisal.seen`). Setiap taksir
    sukses OTOMATIS membuat/memperbarui baris `listings` (per `listing_id`, atau iklan aktif untuk `item_id` yang sama;
    maks 50 aktif) + foto ke R2 `listings/<user>/…`. Ubah harga/judul/deskripsi → `PUT /api/member/listings/:id` (jeda
    800 ms). `POST /listings/:id/sold` = satu batch: pemasukan (Pemasukan › Jual Barang, related_type 'item') opsional +
    barang Barangku terjual + iklan terjual, bersyarat `status='dijual'` (diuji 3× paralel → 1×201 + 2×409). Tab Jual:
    "Sedang dijual" + badge di daftar Barangku; "Sudah terjual" gabungan iklan & barang (tanpa dobel).
  - Ladangku jadi 4 tab: `#ringkas` (default) / `#usaha` / `#jual` / `#tagih`.
  - **Ringkas** (`RingkasView.tsx`): "Cuan bulan ini" HANYA dari hasil Ladangku — pemasukan `related_type` 'shop' / 'item'
    atau sub 'Jual Barang' (gaji tidak ikut — alasan tab Target lama dihapus). Target opsional `prefs.cuanTarget`.
    Kartu ke Usahaku / Jual / Tagih + "Uang masuk bulan ini".
  - **Usahaku** (`UsahaView.tsx`, `shopService.ts`): `POST /api/member/shops/ideas` (AI, 3 rencana Rupiah, kuota 5/hari
    `$.shopIdeaAi`, dikembalikan kalau gagal, tanpa web search), CRUD `/api/member/shops` (maks 5/user), `POST /:id/sale`
    (pemasukan Usaha & Freelance › Penjualan + saldo, `request_id` → `payload_json.saleId` anti dobel). Tahap: Rencana →
    Katalog (WA + produk) → Promosi (`promoted_at`, saat salin/bagikan katalog) → Jualan (≥1 penjualan).
  - Katalog: teks WA, gambar PNG 1080×1350 (canvas di klien), tautan `wa.me/<62…>?text=`. TIDAK ada halaman publik.
    Tautan toko online opsional: https saja, tautan editor (`/studio`, `sessionId=` dll) ditolak. Catatan bayar yang
    memuat PIN/password/OTP/CVV ditolak. Nomor WA dinormalisasi ke 62….
  - Diuji lokal (D1 + mock AI): ide (sanitasi `<script>`, rentang dibalik → diurutkan, ide kosong dibuang), validasi tautan
    & PIN, penjualan 3× paralel → 1×201 + 2×409, saldo +44rb sekali, user lain → 404. **Belum**: respons AI asli.
- **2026-11-04 (branch claude/ladangku-3) — tab Target Ladangku DIHAPUS (permintaan Bos: ikut menghitung gaji yang
  kategorinya bukan "Gaji"), live #126.** `TargetView.tsx` dihapus; `#target` jatuh ke tab Jual. `prefs.cuanTarget`
  di Worker dibiarkan (tidak dipakai UI, tidak berbahaya).
- **2026-11-04 (branch claude/ladangku-2) — Ladangku tab Tagih & Target, live #125. Tanpa migrasi.**
  - Ladangku jadi 3 tab (hash `#jual` / `#tagih` / `#target`) di `src/components/ladang/LadangView.tsx`.
  - **Tagih** (`TagihView.tsx`): piutang belum lunas (`paidByDebt`/`debtRemaining`, hanya IDR), "Ingatkan" = `wa.me/?text=`
    (3 nada, kontak dipilih user — tanpa API WA), "Sudah bayar" = `debtService.pay` lunas penuh.
  - **Patungan** `POST /api/member/debts/split` (`handleSplitDebt`): bagi rata rupiah bulat (sisa ke orang pertama, jumlah =
    total persis), maks 20 nama (dobel beda huruf besar dibuang), rekening IDR WAJIB (kolom account_id NOT NULL + FK —
    'General' gagal FK). `apply_balance` (default true): saldo −(total−bagianku) untuk piutang (`balanceApplied`) +
    pengeluaran bagianku (kategori pilihan) lewat `quickTxBalanceStatements`. Anti dobel: `request_id` UUID klien →
    `payload_json.splitId`; baris berikutnya bersyarat EXISTS baris pertama. Diuji: 3× paralel → 1×201 + 2×409, saldo −350rb
    sekali; 100rb/3 = 33.334+33.333+33.333; tanpa potong saldo → saldo tetap.
  - **Target** (`TargetView.tsx`): cuan = pemasukan bulan ini selain Gaji/Hasil Investasi/kategori investasi, tanpa
    related_type debt/transfer/investasi. Target per bulan di `prefs.cuanTarget` (PUT /api/member/preferences, 0–1e11).
  - Buka toko (website publik) sengaja TIDAK dibuat (risiko hosting konten user/penipuan) — tunggu keputusan Bos.
- **2026-11-04 (branch claude/ladangku) — Ladangku (jual barang nganggur), live #124. Tanpa migrasi.**
  - Halaman `/membership/ladang` + `/app/ladang` (`src/components/ladang/*`), fitur `ladang` (menu Fitur, default nyala untuk
    user tanpa preferensi; `PREF_FEATURES` Worker ikut). Tombol "Jual di Ladangku" di editor Barangku (`?item=<id>`).
  - `POST /api/member/items/appraise`: AI (gemini-2.5-flash, fallback lite) + **plugin web OpenRouter (BERBAYAR per request,
    disetujui Bos)** → harga bawah/wajar/atas/cepat laku + judul & deskripsi iklan. Kuota **5×/user/hari** (`metadata_json
    $.appraiseAi`, atomik, dikembalikan kalau AI gagal) + `AI_PARSE_RATE_LIMITER`. Tautan iklan HANYA dari `annotations`
    url_citation (tautan karangan model dibuang — diuji). Kill switch: var `OPENROUTER_APPRAISE_WEB=false`.
  - `POST /api/member/items/:id/sell {price, account_id|null, date}`: satu batch — INSERT pemasukan (Pemasukan › Jual Barang,
    related_type 'item') bersyarat `status='aktif'` + saldo/total via `quickTxBalanceStatements` + item `terjual`
    (manual_value = harga laku). Diuji 3× paralel → 1×201 + 2×409, saldo naik sekali. Rekening wajib IDR.
  - Barang di luar Barangku: "Sudah laku" = `addTransaction` pemasukan biasa (applyBalance).
  - **Belum terverifikasi**: respons asli OpenRouter + plugin web (format `annotations`, kualitas harga) — lokal pakai mock.
    Cek setelah deploy dengan 1–2 taksiran sungguhan.
- **2026-11-04 (branch claude/koleksiku-2) — Koleksiku tahap 2, live #123:**
  - **Migrasi `cloudflare/migrations/0026_collectible_alerts.sql` (ALTER TABLE collectibles ADD COLUMN alert_price REAL)
    dijalankan Bos di D1 Console.** Tanpa kolom ini cron :45 diam (return), PUT cetakan tetap jalan (`.catch`).
  - **Steam (CS2)**: `POST /api/member/collectibles/steam/import {profile?}` (URL /id/, /profiles/, steamID64; kosong = profil
    tersimpan `users.metadata_json $.steam {id,syncedAt}`), jeda 2 menit/user. Inventaris publik
    `steamcommunity.com/inventory/<id64>/730/2` (maks 2 halaman × 2000), hanya `marketable = 1`, dikelompokkan per
    `market_hash_name` (= `ref_id`, kind `steam`). Sinkron ulang: jumlah diperbarui, yang hilang DIHAPUS (hanya kalau
    inventaris lengkap & tidak terpotong batas 2000). `DELETE /steam` = putuskan + hapus semua item Steam.
  - Harga Steam: Skinport `sales/history` (median 7 hari, 50 nama/panggilan). **Dari wrangler dev lokal Skinport selalu 406**
    (header `Accept-Encoding: br` jadi `identity` di proxy sandbox — terlihat di httpbin) → cadangan **Steam Market
    priceoverview** (USD, maks 15 nama/panggilan; harga Steam lebih tinggi dari Skinport). Di produksi BELUM terverifikasi
    apakah Skinport lolos (flag `brotli_content_encoding` aktif via compat date) — cek log setelah deploy.
  - **Progres set**: `GET /pokemon/sets` → kartu unik per set (`ref_id` sampai '-' terakhir) vs `cardCount.official` TCGdex
    (`/v2/en/sets/:id`, cache 24 jam), maks 20 set.
  - **Cron** (trigger tiap menit): menit :25 `refreshStaleCollectiblePrices` (8 kartu + 50 nama Steam paling basi lintas
    user), menit :45 `sendCollectiblePriceAlerts` (selisih ≥20% DAN ≥Rp50.000 × jumlah vs `alert_price` → 1 push/user,
    maks 12 user/jalan, klaim bersyarat `alert_price = old`; NULL = isi diam-diam). Toggle notifikasi `collectibles`.
  - Diuji lokal (D1 lokal + mock inventaris): import, privat → pesan jelas, sinkron ulang (hapus 4 tambah 1), POST
    kind steam ditolak, PUT nama/manual_value item steam diabaikan, sets, cron :25 update harga, cron :45 baseline lalu
    1 push (gabung nama sama), jalan ulang tidak dobel, +5% tidak dikirim. **Belum**: inventaris CS2 publik asli (yang
    dicoba semua privat/kosong), Skinport dari Cloudflare produksi.
- **2026-11-04 (branch claude/koleksiku) — Koleksiku tahap 1, live #122:**
  - **Migrasi `cloudflare/migrations/0025_collectibles.sql` WAJIB dijalankan Bos di D1 Console sebelum deploy** (2 tabel:
    `collectibles`, `collectible_value_history`).
  - Tab Kekayaan `#koleksi` + `/app/koleksi` (`src/components/koleksi/*`). Jenis: `pokemon` (data & harga dari **TCGdex**
    api.tcgdex.net — publik, tanpa kunci; pokemontcg.io ditolak karena 5/8 percobaan 500/502) dan `lainnya` (nilai manual).
    Steam = tahap 2 (Skinport API butuh header `Accept-Encoding: br`; inventaris Steam publik bisa dibaca).
  - API `/api/member/collectibles` (+ `/pokemon/search`, `/pokemon/card/:id`, `/refresh`, `/:id`, `/:id/photo`), maks 2000/user.
    Harga diperbarui saat Koleksiku dibuka (`POST /refresh`, kartu > 20 jam, cache 12 jam) — BUKAN cron (cron gratis 50
    subrequest/jalan). Tiap refresh/perubahan → titik `collectible_value_history` hari itu (grafik).
  - Nilai IDR: `src/lib/collectibles.ts unitValueIdr` (cek kurs ada — `convert()` mengembalikan angka mentah kalau kurs
    kosong) = `snapshotCollectibleValue` Worker. Masuk Kekayaan bersih (`computeNetWorth.collectiblesValueIdr`).
- **2026-11-04 (branch claude/langgananku) — Langgananku + Radar, live #120:**
  - **Migrasi `cloudflare/migrations/0024_subscriptions.sql` WAJIB dijalankan Bos di D1 Console sebelum deploy.**
  - Memantau langganan (BUKAN Transaksi Rutin; tidak mencatat transaksi). API `/api/member/subscriptions` (GET/POST,
    `/:id` PUT/DELETE), maks 200/user. Jadwal = `anchor_date` + kelipatan siklus (mingguan/bulanan/3bulan/tahunan,
    tgl 31 → hari terakhir bulan) — `src/lib/subscriptions.ts nextCharge` = SQL cron (diuji 0 beda).
  - Cron harian `sendSubscriptionReminders`: H-1 sebelum ditagih (aktif), H-2 sebelum masa coba habis (coba), maks 30/user,
    toggle notifikasi `subscriptions`. Push → `/membership/langganan` (app: `/app/langganan`).
  - Katalog 47 layanan `src/lib/subscriptionCatalog.ts` (harga = PERKIRAAN). Logo (live #121): ikon HD diunduh SAAT DEPLOY
    oleh `scripts/fetch-logos.mjs` ke `/logos/<domain>.png` (cek nama aplikasi `app:`), `SubLogo` tidak memakai /api/logo
    (Worker gagal ke API Apple → favicon pecah & lambat); tanpa file → huruf warna merek. Radar: `radarScan` lokal (tanpa AI) atas pengeluaran **30 hari** (keputusan Bos):
    cocok katalog = "pasti", nama sama ≥2× nominal ±15% jarak teratur = "mungkin". Animasi `RadarScan.tsx`.
  - Juga di branch ini: Kotak Masuk + lonceng hanya di halaman Keuangan (`Header.tsx`, prefix dari `keuanganNav`);
    Kekayaan dirapikan (judul+Tambah satu baris, tab baris sendiri & label pendek di HP, grup kosong → baris
    "Belum dicatat", urutan Kas→Tabungan→Investasi→Barangku→Piutang→Kewajiban, komposisi "<1%", grafik HP 110px).
  - Menu: fitur `langganan` (features.ts + PREF_FEATURES Worker, bawaan ON untuk user baru), navGroups Transaksi,
    app Lainnya → Langgananku. Tahap 2 (belum): deteksi harga naik, cek dobel, status sudah dibayar.
- **2026-11-04 security check (branch claude/security-cron-flood):** 🟠 cron pengingat bisa dibanjiri satu akun
  (LIMIT global) → diperbaiki dengan batas per user `ROW_NUMBER() OVER (PARTITION BY user_id)` di 4 cron + hutang
  disaring H-3/H-1 di SQL; foto barang ≤2 MB + 12/menit; tanggal 2026-02-31 ditolak. Rincian & bukti:
  `.claude/skills/security-check/references/triaged.md`.
- **2026-11-04 (branch claude/fitur-barang) — Barangku, live #117 (migrasi 0023 dijalankan Bos? cek "Fitur Barangku belum aktif"):**
  - **Migrasi `cloudflare/migrations/0023_items.sql` WAJIB dijalankan Bos di D1 Console sebelum deploy**
    (tanpa tabel: API balas 503 "belum aktif", Ringkasan Kekayaan tetap jalan, cron garansi dilewati).
  - API `/api/member/items` (GET/POST), `/:id` (PUT/DELETE), `/:id/photo` (GET/PUT/DELETE, R2 `items/<user>/<id>-<acak>`,
    JPG/PNG/WebP ≤5 MB, hanya pemilik). Maks 500 barang/user. Reset data & hapus user (admin) ikut hapus foto.
  - Cron harian `sendWarrantyReminders`: H-30 & H-7 sebelum `warranty_until`, klaim `warranty_reminded_for`, toggle `warranty`.
  - UI: tab Kekayaan `#barangku` + `/app/barangku` (komponen sama `src/components/barangku/*`), nilai sekarang
    `src/lib/itemValue.ts` (susut per kategori, mode auto/tetap/manual), masuk Kekayaan bersih (`computeNetWorth.itemsValueIdr`).
  - Teruji: wrangler dev lokal (CRUD, validasi, akses user lain 404, foto, cron 2× tanpa dobel, reset hapus foto) + Playwright mock.
  - Tahap 2 live #118: `POST /api/member/items/scan` (AI OpenRouter baca foto barang/struk → saran,
    tidak menyimpan; rate limit AI parse; harga/tanggal/garansi hanya kalau tercetak). Form: pilih foto barang baru → AI
    otomatis, isi kolom kosong saja, foto struk tidak dipakai sebagai foto barang. "Jadikan barang": daftar transaksi web
    (ikon 📦 saat hover / tombol di HP web) & detail transaksi app → `?dari=<id>` → form terisi nama, harga IDR, tanggal.
    Fitur Koleksi terpisah (nanti).
- **2026-11-04 (branch claude/app-skor-sisa):**
  - Live #115: Skor Kesehatan di Beranda app HP (`AppHealthScore`), "Masa aktif sisa N hari" di /app/profile.
  - Live #116: **jatuh tempo hutang/piutang** di `payload_json.due` (`{date}` sekali / `{day}` tiap bulan,
    tanpa migrasi). POST/PUT `/api/member/transactions` terima `due` (hanya type debt; PUT `due:null` = hapus,
    ganti due menghapus `dueRemindedFor`). `sendDebtDueReminders` (cron harian): H-3 & H-1, sisa = pokok − bayaran
    tertaut, klaim `payload_json.dueRemindedFor`, ikut toggle `bills`. UI: DebtModal & HutangPanel web
    (`DueDateInput`), AddDebtSheet/DebtDetailSheet/daftar app (`DueDateField`), helper `src/lib/debtDue.ts`.
    appUrl: `/membership/kekayaan#hutang` → `/app/debts`, `?pengaturan=paket` → `/app/profile`.
    Teruji: wrangler dev lokal (cron 2× tanpa dobel, validasi API) + Playwright mock. Belum: push sungguhan.
- **2026-11-03 malam, deploy #114 (3 ide Tower di-ACC Bos):**
  - Mode gelap web sisa: Investasiku, Kekayaan/Tabungan, Kotak Masuk (`.web-keep` di kartu yang selalu gelap).
  - `sendPlanExpiryReminders` (cron harian): push H-3 & H-1 sebelum `expired_at` (trial/PRO), klaim
    `$.prefs.planRemind`. Belum: email & "sisa N hari" di /app/profile.
  - `sendBudgetAlerts` (cron menit, tiap jam menit ke-5): anggaran kategori 80% lalu 100%, state
    `$.prefs.budgetAlert`, CAS. `sendBillReminders` (harian): transaksi rutin Pengeluaran/Tabungan H-3,
    klaim `payload_json.remindedFor`. NOTIFY_KEYS + `budget`, `bills` (toggle di Pengaturan → Notifikasi).
    Hutang/cicilan H-3 tidak bisa: tabel hutang tak punya tanggal jatuh tempo.
  - Skor Kesehatan Finansial (`src/lib/healthScore.ts`, `HealthScoreCard`) di dashboard web saja, dihitung
    di browser. Belum: versi HP, kartu bagikan.
  - Belum terverifikasi di produksi: ketiga push baru (butuh kondisi data nyata).
- **2026-11-03 malam (live setelah deploy ini):**
  - Sesi app native permanen seperti PWA: /masuk & /auth/login kirim `isPwa: true` juga untuk Capacitor
    (`isNativeApp`). Dulu 30 hari & dihitung sesi web (bisa ditendang MAX_CONCURRENT_WEB_SESSIONS).
  - Tag HP lengkap: `src/components/app/AppTagChips.tsx` (pilih + "Tag baru" → prefs.tags), dipakai form & detail
    transaksi (detail: tiap ketuk PUT {tags}, juga untuk transfer/tertaut).
  - Mode gelap web +6 halaman (lihat komentar `src/lib/webTheme.ts`); kelas `.web-keep` untuk kartu yang selalu
    gelap. Belum: Investasiku (pakai .web-keep di kartu nilai + tombol kembali + bar bawah), Kekayaan, Kotak Masuk.
  - Tower: ide Import mutasi → diterapkan; ide Pengingat pintar diberi `catatanDev` (yang sudah/belum ada).
    (Ketiga ide itu sudah dikerjakan — lihat entri deploy #114 di atas.)
- **Cron pengingat per menit** (c15533c, live deploy #111): akun Cloudflare = **Workers Free, maks 5 cron per AKUN**
  (deploy 273a32e gagal saat menambah trigger ke-4 di worker ini). Trigger `*/10` diganti `* * * * *`: tiap menit
  `sendDueReminders`; menit kelipatan 10 (`event.scheduledTime`) tugas lama 10 menit (promo, pengingat harian, Gmail,
  Slack). JANGAN menambah trigger baru — gabungkan ke cabang yang ada. Belum dipantau di produksi (cek pengingat ±1
  menit & video promo/Gmail tetap jalan).
- **Angka app HP = web** (6a54e55): beli/jual investasi netral (`txKind`), Beranda Pemasukan tanpa transfer masuk,
  Statistik tanpa investasi, ringkasan /app/transactions via txKind.
- **Tag di app HP** (`claude/app-tag`, 2026-11-03): sheet Tambah Transaksi menampilkan chip tag (prefs.tags, hanya
  kalau Tag nyala & ada daftar; bukan transfer), maks 5; quickTxService kirim tag lewat PUT /transactions/:id setelah
  quick-transaction (tanpa ubah Worker; gagal tag ≠ gagal transaksi). /app/transactions: chip tag per baris, filter
  per tag, pencarian ikut nama tag. Belum: membuat tag baru dari HP (tetap lewat Pengaturan web), ubah tag transaksi
  lama di HP.
- **App HP Tabungan** (`claude/app-target-tabungan`, 2026-11-03): kartu target di `/app/savings` kini ikon + warna
  (`targetIcon`/`targetColor` dari lib/targets, sama dengan web), nama target, progres berwarna, "🎉 Tercapai",
  "N bln lagi · Rp X/bln" (`neededPerMonth`). Target tanpa setoran tetap tampil; target di depan. Daftar
  "Setoran otomatis" hanya target dengan nominal > 0 (dulu "Rp 0 tiap bulan").
- **Rilis APK ke GitHub Releases** (c10aa1e, 2026-11-03): workflow manual `release-android.yml` (isi versi 1.2.3 →
  APK bertanda tangan kunci tetap → Release `v<versi>` + `leosiqra-<versi>.apk`). versionCode = 100 + nomor run.
  BELUM bisa jalan sampai Bos mengisi secret `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`,
  `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD` (keystore dibuat Bos di Termux — bukan kunci Play Store). Pertama kali
  pasang rilis: hapus APK debug dulu (beda kunci). Deploy #106 (tablet, /masuk, notifikasi) live; APK debug dengan
  presentationOptions = run Build APK Android #3.
- **App native: tablet, login app, notifikasi saat app dibuka** (`claude/app-tablet-login`, 2026-11-03):
  - Tablet (Capacitor, sisi layar terpendek ≥ 600dp, `src/lib/device.ts` `isNativeTablet`) → AppShell mengalihkan ke
    `/membership/dashboard` (tampilan web). Layout /membership di native: initNativePush + tombol back Android
    (Ringkasan → minimize), belum login → `/masuk`. HP tetap /app.
  - Halaman masuk app `/masuk` (email, sandi, Lupa sandi, "Belum punya akun? Daftar" → /auth/register): dipakai saat
    belum login di native (AppShell, logout Profil /app, /membership). Web tetap /auth/login & /mulai. Tanpa Google
    (OAuth Google diblokir di WebView).
  - Push saat app di depan: Android tidak menampilkan notifikasi FCM; `capacitor.config.ts`
    `PushNotifications.presentationOptions` ["badge","sound","alert"] → plugin menampilkan notifikasi sistem
    (BUTUH APK BARU). Event `leosiqra:push` memuat ulang lonceng. Belum diuji di HP.
- **Input suara app Android** (ea3f686, live 2026-11-03): perekam WebView selalu "Izin mikrofon ditolak" karena
  manifest tidak punya `MODIFY_AUDIO_SETTINGS` (BridgeWebChromeClient Capacitor meminta itu + RECORD_AUDIO).
  Sementara: di native, NotAllowedError → pengenal suara bawaan HP (plugin speech-recognition). Permanen: izin
  sudah ditambah di manifest → perlu build APK baru (`build-android.yml`) & pasang ulang. Belum dicoba Bos di HP.
- **Push native Android (FCM) AKTIF** (2026-11-03): migrasi 0022 dijalankan via API D1 (sesi Termux, atas
  perintah Bos), secret `FCM_SERVICE_ACCOUNT` terpasang, APK debug (`leosiqra-debug-1`) dipasang di HP Bos →
  token terdaftar → pengingat tes MUNCUL sebagai notifikasi HP. Sisa: rilis Play Store (keystore lama belum
  ketemu, `versionCode` masih 1), iOS belum (perlu Firebase Messaging di app iOS).
  Live juga (d28645a): di app HP, ketuk pengingat bernominal (push native & daftar Notifikasi /app) membuka
  sheet **Tambah Transaksi** terisi nominal+catatan, kategori dikosongkan (wajib pilih) — `src/lib/txPrefill.ts`
  (`openAppNotificationUrl`, antrean `pending` sampai layout tab terpasang). Web tetap ke Input Cepat. Belum dicoba
  Bos di HP setelah deploy.
- Live (2026-11-03 sore, `claude/input-hp-v2`): **form Tambah Transaksi app HP v2** (permintaan Bos, contoh disetujui):
  panel warna atas (merah Keluar / hijau Masuk / ungu Transfer) berisi kapsul jenis, tombol kalkulator & ✨, nominal
  besar, pil kategori + pil "rekening · tanggal"; kategori satu baris ikon bulat (`CategoryGrid layout="row"`,
  "Lainnya" = semua petak); pil kedua membuka Detail (rekening/Dari-Ke, tanggal, catatan; keypad disembunyikan);
  transfer = kotak Dari ⇄ Ke; keypad datar `AmountKeypad variant="flat"` (000 untuk IDR/KHR, "." untuk USD dll.,
  kalkulator lewat tombol panel); satu tombol Simpan bergradasi. `BottomSheet bare`. Logika simpan TIDAK berubah
  (diuji Playwright + API tiruan: payload quick-transaction benar, Batalkan muncul). Sheet lain yang memakai
  AmountKeypad/BottomSheet tidak berubah (prop baru opsional).
  v3 (masukan Bos dari HP): "Lainnya"/pil kategori membuka semua kategori TANPA keypad (keypad kembali setelah
  kategori dipilih atau nominal diketuk — "Ketuk nominal untuk mengetik"); baris ringkas otomatis bergeser ke
  kategori terpilih; pilihan rekening = kartu 2 kolom dengan logo (logoUrl → matchIndonesianInstitutionLogo →
  emoji jenis) + saldo (ikut sembunyikan-saldo `useBalanceVisibility`; tanpa sen untuk IDR/KHR).
  v4: lembar Detail + tombol Selesai DIHAPUS — semua satu halaman. Panel atas: pil kategori, pil rekening (logo
  kecil), pil tanggal. Rekening & tanggal = pop-up di dalam sheet (`picker` "acc"/"to"/"date"), satu ketukan
  memilih & menutup. Catatan = kolom tipis di bawah kategori. Transfer: Dari/Ke dengan logo, masing-masing pop-up.
  v5: tombol ✨ = mode AI — keypad, kategori & catatan disembunyikan, tampil 3 tombol besar Suara / Foto struk / Ketik
  (`SmartBar layout="tiles"`; layout bawaan "bar" di /input-cepat tidak berubah). Setelah AI mengisi, mode AI
  tertutup otomatis → form biasa + catatan "Terisi dari …". Suara & foto memakai AI sungguhan (belum dicoba di HP
  setelah perubahan ini; di headless hanya jalur Ketik yang diuji).
- Live (0b277e8, 2026-11-03): **form Tambah Transaksi app HP satu layar** (pilihan Bos) — `AddTransactionSheet` +
  `src/components/app/CategoryGrid.tsx` (petak ikon, urut paling sering dipakai, "Lainnya", pil sub-kategori),
  rekening jadi pil (`AccountPills`), tanggal+Catatan satu baris, SmartBar dilipat ke tombol ✨, keypad tombol `000`
  (AmountKeypad dipakai sheet lain juga). Diuji Playwright + API tiruan (tanpa font emoji); simpan sungguhan & data
  asli belum dicoba Bos. Usulan terbuka: tampilan nominal "IDR 25,000" → "Rp 25.000".
- Token D1 lokal (cek/migrasi dari HP) hanya ada di HP Termux: `/data/data/com.termux/files/home/.config/leosiqra/cloudflare.env`.

## Status produksi

- **Live (main = produksi)**: Koin & Referral (Kawananmu), lampiran struk (R2),
  Aplikasi terhubung `/membership/aplikasi` (tidak di menu) via Composio:
  Google Calendar, Gmail → Kotak Masuk, Google Sheets, Notion, Slack → Kotak
  Masuk; Claude & ChatGPT (MCP). Kotak Masuk web `/membership/kotak-masuk` dan
  HP `/app/inbox`. Aktivasi aplikasi pakai koin (`APP_ACTIVATION` di Worker:
  Calendar/Sheets/Notion/Slack 200, Gmail 500 koin per 30 hari; PRO gratis).
- Perbaikan security check 2026-10-27 juga sudah live: Kotak Masuk tidak
  menandai "bukan transaksi" saat AI gangguan (`ai_unavailable`), streak koin
  per user, cek NONAKTIF atomik di tukar PRO. Hasil audit:
  `.claude/skills/security-check/references/triaged.md`.
- Halaman **Impor** `/membership/impor` juga sudah live (2026-10-28): CSV/XLSX di
  browser, PDF BCA, PDF lain & tangkapan layar via AI (kuota 40/hari), tinjau per
  baris, cek dobel, riwayat + Batalkan, ekspor CSV; hapus transaksi impor tidak
  lagi membalik saldo/total. Pembacaan AI sungguhan belum diuji di produksi.
- Menu Profil baru + versi **v3.0.1** juga sudah live (2026-10-28). Versi ada di
  `src/lib/version.ts` & `package.json`; versi Android/iOS native belum diubah.
- Koin baru `LeoCoin` (warna Leosiqra + cetakan singa maskot) & avatar Profil
  simetris juga sudah live (2026-10-28).
- Pop-up **Fitur** di Pengaturan sudah live (2026-10-28): × matikan / + aktifkan
  fitur menu samping, disimpan di `$.prefs.features` (validasi `PREF_FEATURES` =
  `FeatureId` di `src/lib/features.ts`; null = 5 bawaan). Hanya visibilitas menu;
  belum berlaku di menu aplikasi HP (`/app/*`).
- **Template kategori v1** sudah live (2026-10-28): 15 grup (`CATEGORY_TEMPLATE` di
  `src/lib/defaultCategories.ts` = Worker), jenis kategori di `$.prefs.categoryKinds`,
  sinkron user lama lewat POST `/api/member/categories/template` (sekali per user,
  flag `$.prefs.categoryTemplate`, hanya menambah). Tampilan Kategori & Anggaran
  baru (kartu ringkasan, cincin %). Grup yang dihapus user tidak muncul lagi.
- View **Target** di Pengaturan → Uang sudah live (2026-10-28): target = recurring
  tipe Tabungan + targetAmount, memakai RecurringModal yang sama.
- Perbaikan **"pindah halaman lemot"** sudah live (2026-10-28, run #39): `cloudflareApi` kini
  menggabung GET yang sama & menyimpannya 20 detik (`clearApiCache` dibuang pada
  setiap request non-GET, `notifyCollectionChanged`/BroadcastChannel, dan saat
  tab aktif lagi); animasi `.page-enter` 0.2s tanpa blur, stagger dipersingkat.
  Lokal: muat awal 18→11 API, pindah halaman 0–1 API (dulu transaksi 2.000 baris
  + auth/me tiap klik). Kalau ada data terasa basi, curigai cache ini dulu.
- Panel Pengaturan selalu mulai dari atas saat dibuka/pindah tampilan (`scrollRef` di `SettingsPanel.tsx`) sudah live (run #40).
- Sudah live (run #41): form **Target baru** (`TargetFormModal`: ikon+warna, nama, nominal,
  tanggal tercapai, setoran otomatis opsional, dana awal dari rekening) dipakai halaman
  Tabungan & Pengaturan → Target; halaman **Tabungan** ditata ulang (kartu target + Setor
  langsung, pos lain, riwayat per tanggal). Worker: payload_json recurring kini juga
  `icon`/`color`/`targetDate` (digabung, bukan ditimpa); Tabungan boleh `amount = 0`
  (target tanpa setoran otomatis) — cron & kalender melewati `amount > 0`; nama target
  dobel ditolak 409. Kategori target = nama awal (ganti nama tidak memutus progres).
  Belum: kartu target di aplikasi HP (`/app/savings`) belum menampilkan ikon/warna.
- Sudah live (run #42): **Transaksi rutin** di Pengaturan (view `rutin`: ringkasan masuk/keluar
  per bulan, daftar, jeda/hapus) + form baru `RecurringFormModal` (uang keluar/masuk, nominal
  besar, chip kategori, rekening, 7 pilihan selang, pratinjau 3 tanggal). Worker: interval baru
  `Dua Mingguan`/`Dua Bulanan`/`Tiga Bulanan` (advanceNextDate, RRULE `INTERVAL=n` di .ics &
  Google Calendar). Diuji lokal: cron mencatat sekali walau dipicu 2×, next_date +2 bulan.
  Halaman lama `/membership/recurring` tetap ada (tautan notifikasi push).
- Sudah live (run #43): halaman `/membership/recurring` ditata ulang (ringkasan masuk/keluar/
  tabungan/sisa per bulan, "7 hari ke depan", filter, kartu jadwal, preset saat kosong) memakai
  `RecurringFormModal`; data lewat `recurringService.listMine()` (API langsung, tanpa filter uid).
- Sudah live (run #44): **Awal periode anggaran** (Pengaturan → Pengaturan, view `periode`: grid tgl
  1–28 + pratinjau periode berjalan). Pref `$.prefs.budgetStartDay` (1–28, default 1, validasi Worker).
  Dipakai: Kategori & Anggaran (web), `/app/budget`, konteks asisten AI (`budgetUsage`), MCP
  `get_budgets` (`budgetPeriodBounds`). TIDAK dipakai (tetap bulan kalender): laporan bulanan,
  insight proyeksi budget, dashboard "Ke mana uangmu" (pakai pemilih bulan).
- Sudah live (run #45): **Tag** transaksi. Pref `$.prefs.tags` = { enabled, list: [{name, color}] }
  (maks 40, warna = CATEGORY_COLORS). Tag per transaksi di `transactions.payload_json.tags` (maks 5;
  POST `tags`, PUT `tags` lewat json_set — key lain di payload_json tetap). Pengaturan → Pengaturan →
  Tag (`TagsView`), pemilih di `AddTransactionModal`, chip + filter `?tag=` + ubah tag per baris +
  kolom Tag di CSV di Riwayat (`/membership/transactions/daily`). Belum: aplikasi HP (`/app`),
  Tambah Cepat/AI/impor belum bisa memberi tag.
- Sudah live (run #46): tampilan HP (<768px) disederhanakan. Ringkasan: tanpa kartu "Hari ini",
  lencana/streak, Insight Mingguan, chip "biasanya jam segini"; Ke mana uangmu maks 4, Terbaru maks 5,
  "Fitur kamu" → "Saldo" (2 kartu). Riwayat: Ekspor/Tambah disembunyikan (ada FAB), periode & filter
  dilipat di tombol "Filter", aksi Tag/Hapus muncul saat baris diketuk. Tablet/desktop tidak berubah.
- Sudah live (run #47): Pengaturan → **Cara catat utama** (pref `inputMode` lama: ketik/suara/foto, kini
  dipakai: tombol + HP, tombol Tambah di menu samping & Riwayat → form / `/input-cepat?mulai=suara|foto`;
  pintasan N tetap form) dan **Keyboard nominal** (pref baru `amountKeypad` standar/kalkulator →
  tombol kalkulator mini `AmountCalculator` di AddTransactionModal & Input Cepat; parser sendiri,
  tanpa eval). User yang dulu memilih suara/foto di onboarding kini tombol + membuka cara itu.
- Sudah live (run #48): Pengaturan → **Shortcut iPhone** (`ShortcutsView`, view `shortcut`): 3 resep Pintasan
  tanpa token — suara (`/input-cepat?mulai=suara`), tangkapan layar (`?mulai=tempel` → tombol baca
  gambar dari clipboard), SMS bank (`?teks=<isi pesan>` → dibaca AI/parser lokal). Semua hanya mengisi
  form; user tetap menyimpan. Belum diuji di iPhone asli (Pintasan, clipboard Safari).
- Sudah live (run #49): Pengaturan → **Pembaca Notifikasi** (`NotificationReaderView`, view `notif-reader`,
  juga `?pengaturan=notif-reader`). Browser tidak bisa membaca notifikasi aplikasi lain, jadi isinya jalur nyata:
  SMS bank (→ Shortcut iPhone), email bank (→ Gmail/Kotak Masuk), dan "Tempel teks notifikasi" →
  `/input-cepat?teks=`. Tanpa perubahan Worker/D1. Notifikasi otomatis Android = butuh plugin native
  (NotificationListenerService) — belum dibuat.
- Sudah live (run #50): resep **Notifikasi aplikasi bank** — Bos
  konfirmasi iPhone-nya punya Pintasan › Automasi › Aplikasi › "Saat saya menerima notifikasi". Resep baru
  `notif` di `ShortcutsView` (Enkode URL → Buka URL `/input-cepat?teks=`), kartu pertama di Pembaca Notifikasi
  membuka Shortcut iPhone dengan resep itu terbuka (`initialOpen`). Nama tindakan "Enkode URL" & variabel
  "Input Pintasan" belum dicocokkan dengan iPhone asli.
  Juga live (run #50): **Impor mutasi jadi pop-up** di Pengaturan (view `impor`, `?pengaturan=impor`; grup
  baru "Impor & ekspor" + Ekspor CSV). Logika halaman Impor dipindah ke `src/components/impor/ImportMutasi.tsx`
  (`inPanel`), `/membership/impor` tetap ada. **PDF berkata sandi** (pdf.js di browser, sandi tidak dikirim).
  **Bug produksi diperbaiki**: semua impor PDF gagal di browser ('No "GlobalWorkerOptions.workerSrc"') sejak
  Impor live — `pdfText.ts` kini memuat `pdf.worker.mjs` ke `globalThis.pdfjsWorker`. Dibuktikan dengan build
  lama vs baru (static export lokal).
  Juga live di web (run #50): **Kartu e-money (NFC)** — bagian native BELUM dirilis (perlu build app) — Pengaturan view `emoney` + `/app/emoney` (menu Lainnya HP),
  komponen `src/components/emoney/EmoneyScanner.tsx`, jembatan `src/lib/emoney.ts`. Plugin native LOKAL
  "Emoney": iOS `ios/App/App/EmoneyPlugin.swift` (didaftarkan di `AppViewController`, dipakai SceneDelegate;
  entitlement NFC TAG + daftar AID di Info.plist), Android `EmoneyPlugin.java` (didaftarkan di MainActivity,
  izin NFC, reader mode). Baca saja: Mandiri e-money (AID A000000018300001 / 0000000000000001; 00B2010400
  BE @12..15, cadangan 00B500000A LE) & BNI TapCash (AID A000424E49100001 / A000424E49999999 / 112233445566;
  9032030000 → 3 byte BE @2..4). APDU dari repo open-source muhakmal/osp-kue-reader & agusibrahim/
  prepaidcard_reader — **belum diuji dengan kartu asli**. Simpan = PUT saldo absolut (idempoten), bukan
  transaksi. Swift belum pernah dikompilasi (tidak ada Xcode di container); Java dicek javac + stub & uji
  parsing. Butuh: kapabilitas "NFC Tag Reading" di App ID Apple, build & rilis ulang aplikasi iOS/Android.
  Aplikasi lama tanpa plugin → layar "Perbarui aplikasi".
  Juga live (run #50): **Impor / ekspor CSV** (Pengaturan view `csv`, `CsvView.tsx`): ekspor per rentang tanggal —
  **Worker berubah**: `export.csv?from=&to=` (YYYY-MM-DD, inklusif, `substr(date,1,10)`, divalidasi; tanpa
  parameter = perilaku lama). Impor CSV kini mengenali kolom **Jenis/Type** (`kind` di ColumnMapping): sebelumnya
  CSV ekspor Leosiqra yang diimpor balik membuat semua pengeluaran jadi pemasukan; baris transfer/hutang dilewati.
  BELUM: pindahan multi-dompet dari app lain (Money Manager, Money Lover, …) — tunggu keputusan Bos.
- Sudah live (run #51): **Pengingat & Notifikasi**.
  - Pengaturan → Pengingat (view `pengingat`, `RemindersView.tsx`, `reminderService.ts`): nama, waktu, nominal
    opsional, ulang sekali/mingguan/bulanan. **Butuh migrasi `0020_reminders.sql`** (tabel `reminders`) — tanpa
    itu API membalas 503 "belum aktif" & cron diam. Worker: `/api/member/reminders` (GET/POST/PUT/DELETE, maks 50),
    cron 10 menit `sendDueReminders` (klaim bersyarat `due_at` → tidak dobel; bulanan pakai `anchor_day` WIB,
    31 → 30/28 tanpa bergeser; tertinggal → lompat ke jadwal berikutnya, 1 notifikasi). Notifikasi dengan nominal
    membuka `/input-cepat?teks=`.
  - Notifikasi: pref baru `$.prefs.notify` {reminders, summary, weekly, monthly} (default true). Ringkasan harian
    00:01 kini bisa dimatikan. BARU: push wawasan mingguan (Senin 10:00 WIB, `computeWeeklyInsights`) & bulanan
    (tgl 1, `buildMonthlyReport`), penanda `$.prefs.weeklySent/monthlySent`. Diuji lokal dengan wrangler dev + D1
    lokal (API, cron dobel, bulanan tgl 31, query kandidat) dan UI lewat Playwright → Worker lokal.
  - (2026-11-03, AKTIF & teruji di HP Bos — migrasi 0022 + secret sudah) **Push native Android via FCM**: plugin
    `@capacitor/push-notifications` (src/lib/nativePush.ts, dipanggil AppShell setelah login: izin → token →
    POST /api/member/native-push-token). Worker `sendNativePushToUser` dipanggil dari `sendWebPushToUser` (semua
    notifikasi lonceng ikut ke HP); OAuth service account RS256 via WebCrypto (diuji dengan kunci RSA nyata).
    Token diikat ke SESI (JOIN sessions saat kirim; logout = berhenti; cron harian hapus token tanpa sesi).
    Butuh: migrasi 0022, secret Worker `FCM_SERVICE_ACCOUNT` (JSON service account), `android/app/google-services.json`,
    build ulang APK. iOS BELUM: APNs wajib HTTP/2, subrequest Worker HTTP/1.1 → perlu Firebase Messaging di app iOS.
    Android: izin POST_NOTIFICATIONS, ikon status `ic_stat_leosiqra` (vector), warna `notification_accent`.
    Status 2026-11-03 sore: `android/app/google-services.json` SUDAH di branch (248b402, project
    `leosiqra-a02fe`). Review keamanan (sesi cloud): 🟠 token per user tidak dibatasi + token palsu (FCM 400
    INVALID_ARGUMENT) tidak pernah dihapus → satu user bisa daftar ribuan token, tiap notifikasinya ribuan fetch →
    cron pengingat/ringkasan habis jatah subrequest untuk user lain. **Wajib tambal sebelum deploy**: maks 5 token
    per user (hapus tertua setelah INSERT) + hapus token saat FCM 400 INVALID_ARGUMENT. 🟡: flag `started` di
    nativePush.ts → login akun lain tanpa tutup app tidak daftar ulang token; URL notif `/membership/*` membuka
    UI web di app. Belum ada workflow build APK (Bos hanya punya Termux, tanpa PC) → usul `build-android.yml`
    (assembleDebug, APK diunduh dari Actions); rilis Play Store butuh keystore lama (lokasi belum diketahui) +
    naikkan `versionCode` (masih 1). Masih menunggu Bos: secret `FCM_SERVICE_ACCOUNT`, migrasi 0022, "gas".
    **Ditambal (2026-11-03 malam, Termux)**: 🟠 maks 5 token/user (`NATIVE_PUSH_MAX_TOKENS`, batch upsert+prune;
    kirim juga LIMIT 5) + hapus token saat FCM 400 soal "registration token" (400 lain, mis. payload salah, TIDAK
    menghapus) — diuji SQLite (1000 token palsu → 5) & klasifikasi error. 🟡 `initNativePush(userId, openUrl, force)`
    daftar ulang saat user berganti / AppShell dipasang ulang (logout→login sesi baru); `toAppUrl`
    (src/lib/appUrl.ts) memetakan URL /membership/* ke /app/* untuk ketuk push & daftar lonceng app.
    Workflow **`build-android.yml`**: APK debug (Actions → Artifacts), manual atau otomatis saat push branch
    `claude/**` yang mengubah android/, package*.json, capacitor.config.ts. Keystore upload Play Store TIDAK ada
    di HP Termux (cek ~/.config/leosiqra-android) — APK debug harus menggantikan versi Play Store (hapus dulu).
  - Live (2026-11-03, deploy eb9effde) Aplikasi HP: `/app/notifikasi` (tab Notifikasi + Pengingat, `?tab=pengingat`),
    lonceng + angka belum dibaca di Beranda `/app`, menu "Pengingat" di Lainnya. Daftar notifikasi dipakai bersama
    (`src/components/notifications/NotificationList.tsx`) oleh lonceng web & HP. `RemindersView` punya varian dark:
    (hanya aktif di /app). Native Capacitor TIDAK punya web push → banner "muncul di tab Notifikasi"; push native
    (FCM/APNs, @capacitor/push-notifications) belum dibuat. Push sungguhan belum dicoba Bos.
- Sudah live (run #52): **Tampilan**.
  - **Mode gelap web BERTAHAP** (keputusan Bos): Pengaturan → Mode gelap (`AppearanceView`, ThemeContext yang sama
    dengan /app, localStorage `leosiqra-theme`). Cara kerja: scope `.web-dark` di globals.css memetakan ulang
    variabel warna Tailwind v4 (slate dibalik, pastel → tint gelap, teks -700+ → terang; `--color-white` TIDAK
    diubah, bg-white dkk dioverride di `@layer utilities`). Kerangka (sidebar, header, tab bar, panel Pengaturan)
    selalu ikut tema; isi halaman hanya rute di `WEB_DARK_READY` (`src/lib/webTheme.ts`, sekarang hanya
    Ringkasan). Halaman berikutnya: cek tampilannya gelap → tambahkan prefix-nya. JANGAN pasang kelas `.dark` di
    scope web (varian dark: milik /app akan terbalik). Banner "Pasang Leosiqra" (root layout) belum ikut gelap.
  - **Tampilkan Leo** & **Tema musiman**: pref `$.prefs.showMascot` / `$.prefs.seasonal` (default true, Worker
    divalidasi). `useLeoPrefs`, `lib/season.ts` (Ramadan–Lebaran perkiraan 2027–2029, Agustus, Oktober,
    Desember) → aksesoris di `LeoMascot` (`season` prop) + hiasan emoji di kartu Ringkasan.
  - Bahasa English: DILEWATI (keputusan Bos) — belum ada sistem terjemahan.
- Sudah live (run #53): **Privasi & keamanan + Perangkat lain**.
  - Privasi: **Izin** (`PermissionsView`: status kamera/mikrofon/notifikasi via Permissions API, tombol Izinkan),
    **Ingatan asisten** (`AssistantMemoryView`, pref `$.prefs.aiMemory` {style, learned, about} maks 600 karakter,
    divalidasi Worker; disisipkan ke prompt Tanya Leo lewat `aiMemoryBlock` — dilabeli catatan user, bukan aturan
    sistem), **Statistik pemakaian** (localStorage `leosiqra:analytics-off`; `WebAnalytics` tidak memuat beacon
    Cloudflare kalau dimatikan). Keamanan akun & Atur ulang data tetap di bawahnya.
  - Pengaturan → Perangkat lain → Pasang di ponsel (`/install`).
- Sudah live (run #54): **Panel Pengaturan ramping** — kelas `.settings-compact` di dialog SettingsPanel
  (globals.css): `--spacing` 0.22rem (semua jarak Tailwind ±12% lebih rapat) + ukuran `text-[Npx]` turun satu
  tingkat; dialog `sm:max-w-lg`. **Posisi gulir per tampilan** (`scrollPos` di SettingsPanel): sub-menu mulai dari
  atas, Kembali memulihkan posisi menu sebelumnya.
- Sudah live (run #55): lapisan panel Pengaturan tanpa `backdrop-blur`. Bos melaporkan "kedipan hitam" saat buka
  panel di tablet (Chrome Android); dari video: 1 frame bagian atas panel tidak tergambar (latar buram gelap
  terlihat) — glitch compositing GPU dengan backdrop-filter. Video diambil sebelum run #55; BELUM dikonfirmasi
  hilang. Kalau masih: coba hapus animasi spring `y` dialog / tambah `transform-gpu`.
- **Live (run #56)** (akun B): **Lonceng notifikasi** di header (`NotificationBell`, portal ke body karena header
  memakai backdrop-filter). Tab Notifikasi (riwayat, tandai dibaca/semua) + tab Pengingat (`RemindersView`).
  Worker: tabel `notifications` (**migrasi 0021**), `recordNotification` dipanggil di `sendWebPushToUser` → semua
  push server tercatat (juga untuk user tanpa langganan push); `/api/member/notifications` (GET, POST read-all,
  POST :id/read); dibersihkan di cron harian (>60 hari, >100/user). Tanpa migrasi: lonceng kosong, bukan error.
- **Live (run #56)** (akun B): dropdown **Tambah Cepat** di header dihapus (permintaan Bos) — header kini hanya
  menu, judul, lonceng. Langkah tur + bagian Panduan soal Tambah Cepat ikut dihapus. Menu Input Cepat di Pengaturan tetap.
- **Live (run #56)** (akun B): kedipan hitam saat buka Pengaturan dari Ringkasan (masih ada setelah run #55) —
  semua blur di bawah overlay dibuang: blob `blur-2xl` + tombol `backdrop-blur` di kartu sapaan dashboard (blob jadi
  radial-gradient), `backdrop-blur` header (bg jadi /95) & tab bar HP. Belum dicek di HP asli — tunggu konfirmasi Bos.
- **Live (run #57)** (akun B): **Ringkasan v2** (dashboard web) — kartu sapaan dengan langit ikut jam + **Leo Buddy**
  (`src/components/dashboard/LeoBuddy.tsx`): Leo ngomong pakai data asli (lewat anggaran, pengingat ≤7 hari, jatah
  harian, ritme vs bulan lalu, kebiasaan jam segini, kategori teratas), ekspresi ikut isi pesan, ketuk Leo → kaget-ketawa
  + pesan berikutnya. Jatah harian = (total anggaran bulanan − belanja kategori beranggaran sebelum hari ini) / sisa
  hari. Baris saldo/keluar/masuk, grafik **Ritme pengeluaran** (`SpendPaceChart`, kumulatif vs bulan lalu + garis
  anggaran), **Catatan terbaru** per hari, **Segera** (pengingat aktif ≤30 hari + tagihan kartu). Tanpa migrasi baru.
  Diuji lokal (wrangler dev + data 2 bulan, HP/desktop, terang/gelap, anggaran sisa/habis).
  + **Pemandangan langit** (`SkyScene.tsx`, animasi `.sky-*` di globals.css): langit ikut jam (pagi/siang/sore/
  malam), matahari melintas busur (05–19), bulan + bintang berkelip + bintang jatuh (malam), awan & burung, siluet
  kota (jendela menyala malam) + hutan. Tanpa blur. Di HP matahari/bulan di pojok kanan atas; dekor musiman cuma desktop.
- **Live (run #58)** (akun B): **judul kecil di header dihapus** (semua halaman member). `Header.tsx` tidak lagi
  fixed/berjudul; lonceng (+ tombol menu ≡ di HP) dipindah lewat portal ke `<HeaderSlot />` di baris judul halaman
  (Ringkasan, Transaksi, Laporan, Rekening, Semua fitur, Kotak Masuk, Tabungan, Transaksi berulang; dua slot
  `sm:hidden`/`hidden sm:flex` → yang terlihat dipakai). Halaman tanpa slot: baris tipis lonceng (+ ≡). `main`
  tidak lagi `pt-16`. Tambah slot ke halaman lain kalau mau sebaris.
- **Live (run #59)** (akun B): dashboard web tidak lagi menghitung **beli/jual investasi** sebagai
  pengeluaran/pemasukan — `isInvestmentFlow` di `src/lib/utils.ts` (cermin `isInvestmentPurchaseRow` Worker,
  index.ts:940: relatedType "investasi" atau pengeluaran berkategori Investasi/Saham/Deposito). Berlaku ke
  Keluar/Masuk, hari ini, Ke mana uangmu, Ritme, jatah harian, kata-kata Leo; barisnya tampil netral di Catatan
  terbaru. Halaman lain (Laporan, Transaksi) belum dicek memakai aturan yang sama.
- **Live (run #60)** (akun B): **Kartu Saya dihapus, dilebur ke Rekening** + rapikan Transaksi/Laporan/Rekening.
  Rekening: ketuk rekening/kartu → `AccountDetail` (saldo atau limit/terpakai/sisa, siklus tagihan kartu, masuk/keluar
  bulan ini, 8 transaksi terakhir, Ubah/Hapus); "Atur urutan" ↑↓ (reorderAccounts, dicek tersimpan setelah reload).
  `/membership/cards` kini cuma redirect ke Rekening (notifikasi lama). Dihapus dari menu, Fitur (id 'kartu' tetap sah
  tapi disaring `isShownFeature`), DEFAULT_FEATURES, Panduan; push tagihan kartu Worker → `/membership/rekening`
  (perlu deploy Worker — ikut workflow). Transaksi: kartu Keluar/Masuk/Selisih, beli/jual investasi = pindah dana
  (`isInvestmentFlow`), PAGE 60. Laporan: 3 kartu ringkasan, kontrol satu baris, donat + daftar berdampingan,
  investasi dikecualikan. `Modal` bersama: tanpa backdrop-blur & tanpa `mt-16` sisa header lama.
- **Live (run #61)** (akun B): **Transaksi dipadatkan** — judul & nominal lebih kecil, Keluar/Masuk/Selisih jadi satu
  kartu tipis 3 kolom, Periode jadi dropdown, Jenis jadi segmented kecil sebaris dengan pencarian, chip filter
  ringkas (13px) + tombol Reset, baris transaksi lebih rapat (ikon 36px, teks 14px).
- **Live (run #62)** (akun B): **mode Pilih di Transaksi** (`components/transactions/BulkBar.tsx`). Tombol Pilih →
  ikon baris jadi centang, pilih sehari lewat lingkaran di judul tanggal, bar aksi melayang (z-60, di atas ajakan
  pasang PWA): Semua, Kategori, Hapus. Pindah kategori hanya kalau semua pengeluaran atau semua pemasukan (bukan
  transfer/investasi), kategori investasi disembunyikan; update kategori saja (saldo tak berubah). Hapus = loop
  `deleteTransaction` (endpoint biasa, saldo dibalik server), id pasangan transfer yang sudah ikut terhapus dilewati;
  berhenti & lapor kalau gagal di tengah. Pilihan disaring ke yang terlihat di filter. Diuji lokal: kategori di server
  berubah, saldo BCA/Tunai kembali persis sebesar 3 transaksi yang dihapus.
- **Live (run #63)** (akun B): **Laporan bulanan** (`components/laporan/ReportExtras.tsx`): mode Bulanan pakai
  **kalender gelembung** (ukuran ∝ √belanja, merah > 1,5× rata-rata, centang hijau = hari hemat, hari ini bingkai +
  titik berdenyut; ketuk hari → rincian + link `Transaksi?tanggal=YYYY-MM-DD`), menggantikan batang harian (batang
  tetap di Tahunan). **Pola mingguan** (rata-rata per hari Sen–Min) dan **Pengeluaran terbesar** (podium 🥇🥈🥉 + 3
  berikutnya) di kedua mode. Transaksi menerima `?tanggal=`.
- **Live (run #63)** (akun B): **Cek hari** (`components/laporan/DayReview.tsx`) — ketuk hari di kalender Laporan →
  modal semua transaksi hari itu: cincin progres + Leo, centang per transaksi (letup + riak hijau, baris pindah ke
  "Sudah dicek"), "Semua sudah benar" → konfeti + Leo senang + "Hari berikutnya", ketuk baris → ganti kategori
  (pengeluaran/pemasukan saja, kategori investasi disembunyikan; ganti = otomatis dicek), panah ←/→ hari. Kalender
  memberi lencana ✓ untuk hari yang semua pengeluarannya sudah dicek. Worker: PUT transaksi menerima
  `reviewed: boolean` → `payload_json.reviewed` (tanpa migrasi; bukan data uang). Perlu deploy Worker.
- **Live (run #64)** (akun B): **Laporan tahunan** — batang bertumpuk diganti **"Bulan demi bulan"** (`YearMonths` di
  ReportExtras): kartu per bulan mulai bulan pertama yang ada catatan, berisi keluar, batang vs rata-rata, cincin
  % ditabung ((masuk−keluar)/masuk), 👑 terhemat / 🔥 terboros, ketuk → Bulanan bulan itu; strip rekor (rata-rata,
  % ditabung, terhemat, terboros, kategori paling naik). "Kategori dari waktu ke waktu" jadi matriks gelembung
  berwarna kategori.
- **Live (run #65)** (akun B): **Laporan dirampingkan** (bulanan & tahunan): judul 30px + label periode, kontrol
  kecil, ringkasan jadi satu kartu tipis 3 kolom (HP format "jt", desktop lengkap — dicek tidak ada teks terpotong
  dengan angka ratusan juta), heading 17px, grafik/donat/podium/pola lebih kecil, gelembung kalender dibatasi px &
  % sel, 👑/🔥 kartu bulan pindah ke sebelah nama bulan, Anggaran ikon saja di HP.
- **Live (run #66)** (akun B): **halaman Anggaran** `/membership/budget` (dulu redirect ke Pengaturan; tidak di menu
  samping — dibuka dari tombol Anggaran di Laporan/Ringkasan & kata Leo). Kartu sisa/lewat + bar dengan penanda hari
  periode + status (Aman/Hampir habis/Terlalu cepat/Lewat) + perkiraan akhir periode; per kategori (bar + penanda,
  sisa/lewat, "terlalu cepat"); "Belum ada anggaran"; **mode Ubah** = semua nominal bulanan diedit di tempat, simpan
  sekaligus (kosong = hapus). Periode ikut budgetStartDay. Pengaturan → Kategori & Anggaran: catatan periode kini
  ikut awal periode (bukan selalu "bulan kalender"), tautan ke halaman Anggaran, tombol tanpa backdrop-blur.
- **Live (run #67)** (akun B): **ganti nama kategori** — Pengaturan → Kategori → detail, ketuk
  nama (ikon pensil). Endpoint baru `POST /api/member/categories/rename {from,to}`: satu `DB.batch` (atomik) mengganti
  `category` di transactions, categories, budgets, recurring + pindah kunci prefs categoryStyles/categoryKinds. Hanya
  baris user dari sesi. 409 kalau nama dipakai kategori lain (gabung kategori belum didukung), 400 untuk kategori
  sistem (hutang/piutang/transfer/top up/tabungan/investasi/saham/deposito) & nama baru berisi "investasi". Diuji
  lokal (wrangler): 29 transaksi + anggaran + ikon/jenis pindah, prefs lain utuh, 409/400/404 benar. Tanpa migrasi.
- **Live (run #68)** (akun B): **ganti nama dari halaman Anggaran** — mode "Ubah" kini juga
  mengedit nama kategori (kolom nama), disimpan bersama nominal (nominal dulu, lalu rename via endpoint yang sama).
  Nama ganda antar isian ditolak di klien; sisanya divalidasi server. Tombol Ubah dapat aria-label (di HP cuma ikon).
- **Live (run #69)** (akun B): **Rekening dirampingkan** — header ramping (h1 26/30 + jumlah rekening),
  kartu saldo gelap dengan bar komposisi kas (warna per rekening + legenda %, ketuk → detail) & chip tagihan kartu
  terdekat, banner keamanan satu baris, baris rekening ringkas (titik warna + % kas), kartu kredit jadi kartu mini
  (h-136, grid 2–3 kolom di desktop) dengan total tagihan di judul, Target pakai cincin progres 2 kolom.
- **Live (run #70)** (akun B): **pusat Kartu kredit** di Rekening
  (`CreditCardHub`, dibuka dari "Kelola"/kartu mini/chip tagihan): carousel kartu (•••• 4 digit + logo jaringan),
  tiket tagihan tercetak + jatuh tempo + min. bayar, "Sudah bayar", "Ubah kartu", belum ditagih/terpakai/sisa limit,
  belanja siklus ini, kartu paling longgar dipakai hari ini, timeline 30 hari (cetak/jatuh tempo).
  Worker: `POST /api/member/accounts/:id/pay {from_account_id, amount, date, ref}` = dua baris transfer
  (Keluar/Masuk, format sama dgn Transfer & Top Up, Masuk ikut punya target_account_id) + kedua saldo dalam satu
  batch; `ref` (payRef di payload_json) bikin kirim ulang/paralel no-op. Akun kartu: `card_last4` (tepat 4 angka)
  & `card_network` (visa/mastercard/jcb/amex/gpn) di payload_json, input salah → 400. AccountModal: field 4 digit &
  jaringan. Diuji lokal: bayar 3,322 jt (saldo BCA & kartu pas), ref sama → duplicate, 3 paralel → 1 masuk, hapus
  sisi Masuk/Keluar (reverse=1) → pasangan ikut terhapus & saldo pulih, validasi 400/404/401. Belum: pindai kartu (AI).
- **Live (run #71)** (akun B): **form kartu kredit khusus** (`CreditCardForm`)
  menggantikan form rekening umum utk kartu (pusat kartu Tambah/Ubah, detail rekening, AccountModal pilih "Credit Card"
  → pindah, modal global 'kartu'; `CardModal.tsx` lama yang tak terpakai dihapus). Pratinjau kartu live (`CardFace`,
  dipakai juga carousel), pilih bank (logo otomatis), nama, 4 digit, tanggal cetak/jatuh tempo via grid 1–28, tagihan,
  limit, minimum bayar, pengingat Mati/H-1/H-3/H-5/H-7, jaringan, warna, hapus kartu.
  Worker: `reminder_days` (0/1/3/5/7) di payload_json, cron pengingat kartu pakai `cardReminderDays` (bawaan tetap
  H-3/H-1/hari H). `POST /api/member/cards/scan {imageBase64}` → {bank, network, last4} via OpenRouter (model
  PARSE_TRANSACTION_MODELS), kuota 20/hari/user (dikembalikan kalau AI gagal), foto tidak disimpan, server hanya
  kembalikan 4 digit terakhir, respons AI tidak di-log. **Belum teruji dgn AI sungguhan** (lokal tanpa API key; UI diuji
  dgn respons tiruan) — cek pindai di production.
- **Live (run #72)** (akun B): **pusat Kartu kredit dirombak** — tampilan utama = tumpukan kartu
  (kartu belakang menyembul 58px, margin negatif berbasis `100cqw / 1.586`) + tips Leo + daftar tagihan 30 hari ke depan
  (tanggal, nominal, warna kartu). Ketuk kartu/tagihan → detail kartu itu: kartu terbang ke atas (framer `layoutId`),
  kartu lain mengintip di belakang, tiket tagihan + Sudah bayar/Ubah, belum ditagih/terpakai/limit, belanja siklus ini
  (animasi berurutan); "Semua kartu" kembali ke tumpukan. Logika angka tidak berubah.
- **Live (run #72)** (akun B): **Rekening & form kartu dirampingkan** — bagian Kartu kredit di
  Rekening jadi daftar ringkas (thumbnail kartu + 4 digit, status jatuh tempo, tagihan/terpakai, bar limit; ketuk →
  detail di pusat kartu), banner keamanan jadi catatan kecil di bawah halaman. CreditCardForm: pratinjau lebih kecil
  dengan tombol "Pindai" menempel, bagian digabung (kartu · tanggal+pengingat · tagihan · tampilan), input lebih padat.
- **Live (run #73)** (akun B): **form kartu: pilih bank** — kolom Bank membuka panel grid logo + cari
  (25 penerbit + "Bank lain"); nama kartu terisi otomatis "Kartu Kredit {bank}" dan tetap bisa diubah (nama yang
  diketik user tidak ditimpa saat ganti bank). Hasil pindai "PT Bank Negara Indonesia" dll. dicocokkan ke daftar.
  indonesianBanks: tambah BSI, Krom, blu.
- **Live (run #74)** (akun B): **logo bank tanpa globe** — build tidak punya NEXT_PUBLIC_LOGO_DEV_TOKEN,
  jadi logo pakai favicon Google (s2) yang mengirim ikon globe kalau situs bank tak punya favicon. LogoImage kini
  menulis ulang URL s2 (termasuk logo_url lama di DB) ke `t3.gstatic.com/faviconV2` TANPA fallback_opts (harusnya error
  kalau ikon tak ada → fallback tampil) + ikon ≤16px dianggap gagal. Picker bank: fallback monogram warna merek per bank.
  OCBC domain → ocbc.id. **Belum terverifikasi** (gstatic diblok di sandbox): cek di production apakah logo yang tadinya
  tampil tetap tampil & yang globe jadi monogram. Logo asli lebih lengkap kalau Bos isi token logo.dev ke build env.
- **Live (run #75)** (akun B): **Leo beraktivitas di Ringkasan** — LeoMascot dapat prop `activity`
  (eat: pegang paha ayam + mengunyah + remah; play: bola memantul, mata ikut, kaki menepuk; coins: lempar koin berputar +
  tumpukan koin; sleep: zzz + gelembung napas). LeoBuddy memilih aktivitas tiap 12 dtk ikut jam perangkat (22–05 tidur,
  11–14 & 18–20 makan, selain itu main bola/koin/makan/santai) + keterangan "Leo lagi …"; diketuk → berhenti 6,5 dtk untuk
  ngomong (mood pesan) lalu lanjut. prefers-reduced-motion: tanpa aktivitas.
- **Live (run #75)** (akun B): **tema musiman = hari raya/tanggal merah Indonesia** (`lib/season.ts`):
  Tahun Baru, Isra Mikraj/Tahun Baru Islam/Maulid (islami), Imlek, Nyepi, Ramadan & Idul Fitri, Jumat Agung & Paskah,
  Hari Buruh, Kenaikan, Waisak, Pancasila, Idul Adha, HUT RI (Agustus), Natal. Halloween dihapus. Aksesoris Leo per hari
  raya (LeoMascot SeasonAccessory) + hiasan kartu + ucapan Leo di hari H. Prioritas: hari H > hari raya terdekat dalam
  rentang > musim panjang (Ramadan, Agustus). Tanggal tetap & Paskah (rumus) pasti; **tabel LUNAR 2027–2029 perkiraan —
  perbarui dari SKB 3 Menteri tiap tahun.**
- **Live (run #76)** (akun B): **AI Leosiqra → "AI Leo"** — orb diganti wajah Leo (SVG ringan di AiOrb,
  dipakai web & /app/assistant/chat; saat mikir mata melirik + cincin berputar), layar sambutan pakai LeoMascot penuh +
  chip saran ringkas, judul halaman ramping (h1 26/30 + HeaderSlot), chat di kartu putih, panel kanan desktop: 2 fitur +
  daftar insight ringkas. AiChat dapat prop `layout` opsional; tidak lagi auto-scroll saat layar sambutan.
- **Live (run #77)** (akun B): **panel Fitur sinkron** — Bos lihat sidebar "12 aktif" tapi panel "5 aktif"
  (fitur aktif tetap di "Fitur lainnya"). Tidak bisa direproduksi lokal; dugaan data basi (useFeatures dulu ambil prefs
  SEKALI per sesi). Kini `refresh()` saat panel Fitur dibuka & saat tab aktif lagi (dilewati saat ada simpan berjalan);
  tile terbang naik/turun antar "Fitur kamu" ⇄ "Fitur lainnya" (framer layoutId). Cek di production.
- **Live (run #78)** (akun B): **Investasiku** = Investasi + Data Pasar jadi satu (`/membership/investment`):
  kartu nilai investasi + alokasi Saham/Deposito/Lainnya, simulasi "Mau taruh berapa?" (preset = deposito aktif user + contoh
  Deposito 4,5%/20%, SBN 6,5%/10%, RDPU 4,5%/0% — PERKIRAAN, bunga bisa diubah, bunga sederhana), daftar portofolio (tab +
  tombol tambah buka modal saham/deposito/investasi_lain, baris → halaman /membership/investasi/*), kolom kanan harga pasar
  (emas/gram, USD/IDR, kripto watchlist, kurs) via hook baru `useMarketData` (logika dari halaman Data Pasar lama).
  `/membership/market-data` → redirect `/membership/investment#pasar`; fitur 'pasar' disembunyikan (id tetap sah);
  menu & label "Investasiku". Rumus total sama dengan versi lama (non-Planned, IDR).
- **Live (run #79)** (akun B): **urutan menu fitur** — `featuresFromIds` kini mengurutkan sesuai FEATURES
  (bukan urutan saat dinyalakan); Investasiku nomor 2 di bawah AI Leo; label menu "AI Leosiqra" → "AI Leo".
- **Live (run #80)** (akun B, tanpa migrasi): **Investasiku layar penuh** — `/membership/investment`
  tanpa sidebar (`FULLSCREEN_PATHS` di `membership/layout.tsx`), tombol kembali ke Ringkasan, dock melayang gelap
  (`InvestShell`, tab di hash URL `#kabar/#sbn/#belajar`): Investasiku (`TabInvestasiku`, isi halaman lama + kartu Kabar),
  Kabar "Radar Leo" (`TabKabar`, saring topik), SBN (`TabSbn`: tangga bunga LPS/BI/SBN, "sebulan dapat berapa", daftar seri),
  Belajar (`TabBelajar`). Worker baru `GET /api/member/kabar`: RSS CNBC Indonesia (market/news/investment), skor relevansi
  ke dompet (kata kunci berbobot), buang video/hiburan/promosi, gabung judul mirip, maks 6 per topik, urut skor × kesegaran,
  cache edge 30 mnt (`kabar/v2`). **Belum terverifikasi**: fetch RSS CNBC sungguhan (sandbox diblok) — kalau kosong di prod,
  cek log `Kabar: gagal ambil`. Angka BI-Rate/LPS/SBN = **data manual** `src/lib/sbnData.ts` per 2026-10-29, WAJIB
  diperbarui saat berubah (halaman memperingatkan setelah 45 hari). Peta yield curve pasar belum dibuat (tak ada sumber data).
- **Live (run #81)** (akun B, frontend saja): **menu Transfer & Top Up dihapus** — fitur 'transfer'
  keluar dari FEATURES (id tetap sah di tipe & Worker) dan dari navGroups/halaman Fitur. `/membership/transactions/topup`
  → redirect `/membership/transactions/daily?jenis=transfer` (Riwayat dengan filter Transfer aktif). Datanya tidak
  berubah (memang baris transaksi type transfer/topup); mencatat tetap lewat Catat Transaksi → Transfer & Top Up.
- **Live (run #82)** (akun B, frontend saja): **halaman Kekayaan** `/membership/kekayaan` —
  Tabungan + Hutang & Piutang + ringkasan kekayaan bersih jadi satu, tab di hash (`#tabungan`, `#hutang`). Halaman lama
  dipindah utuh jadi `components/kekayaan/TabunganPanel.tsx` & `HutangPanel.tsx` (logika uang tidak berubah);
  `/membership/tabungan` & `/membership/transactions/debt` → redirect. Rumus di `lib/netWorth.ts`: kas (rekening
  non-kartu, kurs) + tabungan (setor − tarik) + investasi (non-Planned, nilai kini) + piutang sisa − kartu kredit terpakai
  − hutang sisa (hutang "Kartu Kredit" yg menempel ke rekening kartu tidak dobel). Grafik jejak = mundur dari angka hari ini
  pakai pemasukan/pengeluaran (tanpa investasi/transfer/cicilan hutang) — PERKIRAAN, tertulis di halaman. Fitur menu:
  id 'tabungan' = "Kekayaan"; 'hutang' dinormalisasi ke 'tabungan' (`normalizeFeatures`), Worker tidak diubah.
- **Live (run #83)** (akun B, frontend saja): **rapikan menu** — Laporan Tahunan DIHAPUS (`/membership/annual` →
  redirect `/membership/laporan`, dobel dengan mode Tahunan). Cetak/PDF pindah ke Laporan: tombol "Cetak / PDF"
  (window.print) + kop khusus cetak + CSS @media print di halaman itu (bulanan & tahunan). Dompet Bersama, Impor &
  Kotak Masuk keluar dari menu Fitur (halaman tetap; Dompet Bersama & Impor ada di Pengaturan / Catat Transaksi).
  Kotak Masuk jadi ikon `InboxButton` di samping lonceng (Header), dengan angka usulan menunggu.
- **Live (run #84)** (akun B, frontend saja): **tampilan Hutang & Piutang** (`HutangPanel`) — tabel 15 kolom diganti
  kartu per catatan (sisa, progres pelunasan, sejak/rekening/cicilan/bunga), neraca hutang vs piutang + selisih, saring
  Semua/Hutang/Piutang, modal cicilan dengan tombol 25%/50%/semua sisa + pratinjau sisa. Fungsi uang (cicilan, lunas,
  hapus) TIDAK diubah — catatan: masih multi-request dari klien (bukan batch atomik), sama seperti sebelumnya.
- **Live (run #85)** (akun B, frontend saja): **form Tambah/Ubah Rekening** (`AccountModal`) — pratinjau kartu langsung,
  jenis jadi tombol ikon (tanpa "Investasi" — rekening lama berjenis itu tetap bisa diedit), pilihan cepat bank/e-wallet
  berlogo, input saldo besar + mata uang ringkas. Logika simpan sama.
  `CurrencySelect` dapat prop `compact` & selalu memuat IDR + nilai terpilih (dulu daftar kosong → "-- Pilih --" walau IDR).
  Rencana: form lain menyusul bertahap (Bos minta "semua form").
- **Live (run #86)** (akun B, frontend saja): **Kekayaan → tombol Tambah** (tahap 1). Menu "Tambah ke kekayaan":
  Akun, Kartu kredit, Investasi, Target tabungan, Piutang/utang, Transfer (pakai modal yang sudah ada); Properti/kendaraan
  & Barang/koleksi bertanda "Segera" (butuh tempat simpan baru = migrasi). "Akun" → `AddAccountPicker` (cari + saring,
  26 bank + 9 e-wallet/pembayaran berlogo, Tunai, Kartu kredit, Isi manual) → `AccountModal` dengan prop `preset`
  (nama/jenis/logo terisi; dikirim lewat modalData 'rekening'). Investasi/kripto sengaja tidak jadi rekening.
  `indonesianBanks.ts`: + PayPal, Wise, Revolut.
- **Live (run #87)** (akun B, Worker ikut, tanpa migrasi): **Kekayaan → Tambah → Investasi**
  (`AddInvestmentModal`). Jenis: Saham Indonesia, Kripto, Saham AS & ETF (Harga otomatis: cari ticker →
  `/api/member/stock-search` / CoinGecko search, harga dari `/api/member/stock-price` / CoinGecko simple/price IDR),
  Emas, Reksa dana, Obligasi/SBN, Lainnya (manual), Deposito → modal deposito lama. Saham IDX bisa input lot/lembar.
  Sumber dana WAJIB (keputusan Bos) — simpan lewat `investmentService.entry` (batch atomik, saldo terpotong, transaksi
  tertaut). Worker: pencarian saham kini ikut ETF (quoteType ETF), cache `stock-search-v3`.
  **Bug lama (belum diperbaiki)**: Worker tidak mengonversi mata uang posisi ↔ rekening — posisi USD dari rekening
  IDR memotong angka USD mentah. Form baru MENCEGAH (saham USD wajib rekening USD); form saham/investasi lama masih
  bisa memicunya.
- **Live (run #88)** (akun B, Worker ikut, tanpa migrasi): **Jejak Uang** `/membership/jejak-uang`
  (`components/jejak/JejakUang.tsx`) — versi kita dari "Ikuti uangmu" Oyenza: diagram aliran (Sankey SVG buatan sendiri)
  sumber pemasukan → total → kategori (top 6 + Lainnya) → tempat (judul transaksi, top 3 + "N tempat lain"); di HP 3 kolom
  + rincian tempat saat kategori diketuk. Bulanan/Tahunan. Data = pemasukan/pengeluaran tanpa isInvestmentFlow (sama
  Laporan). Pengeluaran > pemasukan → node "Dari simpanan" (penyeimbang, bukan data). Animasi: pita terbuka kiri→kanan
  (clipPath), partikel mengalir (stroke-dash), node tumbuh; reduced-motion dihormati. Node punya tinggi minimum (MINH)
  → pita beda tebal di kedua ujung. Fitur baru id `jejak` (FEATURES, DEFAULT_FEATURES, navGroups, Worker PREF_FEATURES)
  — user yang sudah punya preferensi Fitur harus menyalakannya sendiri di Atur fitur.
- **Live (run #89)** (akun B, Worker ikut, tanpa migrasi): **logo bank resolusi tinggi + tautkan akun**.
  Bug: logo bank kosong (huruf) di pemilih akun — favicon Google cuma 16px untuk banyak situs bank & LogoImage
  menganggap ≤16px gagal. Kini Worker `GET /api/logo?d=<domain>` (sesi wajib, whitelist LOGO_DOMAINS = daftar di
  `src/lib/indonesianBanks.ts`, SVG ditolak, cache edge 7 hari / 404 1 hari): coba apple-touch-icon → `<link rel=icon>`
  terbesar di beranda → faviconV2. `LogoImage` mengarahkan URL favicon Google untuk domain itu ke /api/logo (berlaku
  juga ke logo lama di DB). **Belum terverifikasi di prod** (sandbox tanpa internet) — kalau masih huruf, cek
  `curl https://www.leosiqra.com/api/logo?d=bca.co.id` dengan cookie sesi.
  Tautkan: rekening punya `purpose` 'belanja'|'nabung' di payload_json (Worker validasi). Pemilih akun menandai bank
  yang sudah dimiliki ("✓ Sudah ada") → layar "Tautkan <bank>": atur belanja/nabung per rekening (+ pasang logo kalau
  belum ada) atau "Tambah rekening <bank> lain". AccountModal punya pilihan "Dipakai untuk". Kekayaan menampilkan label.
  Catatan: purpose saat ini HANYA label/pengelompokan — tidak mengubah cara saldo dihitung.
- **Live (run #90)** (akun B, frontend saja): Tambah investasi → Deposito kini membuka form deposito DI ATAS popup
  (popup Tambah investasi tidak ditutup).
- **Live (run #91)** (akun B, Worker ikut, tanpa migrasi): **logo bank HD dari ikon aplikasi App Store**.
  Bos lapor logo masih ada yang kosong & tidak HD setelah run #89. `/api/logo` kini PERTAMA mengambil ikon aplikasi
  resmi 512px lewat API iTunes (`APP_ICONS` di Worker: App Store ID terverifikasi untuk Livin'/BRImo/wondr/BSI/OCTO/bale,
  sisanya cari nama aplikasi + cocokkan nama penerbit), baru apple-touch-icon / favicon. Cache dinaikkan ke `logo/v2`.
  Belum terverifikasi di prod (sandbox tidak bisa akses Apple/Play Store). Kalau masih ada yang kosong: perbaiki
  `term`/`seller` atau isi `id` (App Store ID) untuk domain itu di APP_ICONS.
- **Live (run #91)** — **Banner "Leosiqra sedang dalam pengembangan"** (akun B, 2026-10-30, permintaan Bos sebelum jeda limit mingguan):
  `src/components/DevNoticeBanner.tsx` — web (di bawah Header membership) & app HP (pil di atas tab bar `/app`), link ke
  Saran. Bisa ditutup; muncul lagi setelah 3 hari. **Matikan** dengan `ENABLED = false` di file itu setelah fase
  pengembangan selesai.
- **Live (run #92)** (akun B, frontend + workflow): **logo bank HD diunduh saat deploy** — log: 36/37 OK (BCA mobile, Livin', OCTO, BRImo, wondr, dll via App Store; blu & Jago via Play). UOB gagal, Citibank salah ambil ikon "Citilink" (seller regex /citi/ terlalu longgar). Run #91 terbukti: ikon App
  Store dari Worker TIDAK muncul (BCA/Mandiri/CIMB masih favicon pecah, BRI dll huruf) — panggilan API Apple dari
  Worker gagal. Kini `scripts/fetch-logos.mjs` dijalankan GitHub Actions (step "Logo bank (HD)", continue-on-error)
  sebelum build: App Store (iTunes lookup/search) → cadangan Google Play og:image, cek nama penerbit, simpan
  `public/logos/<domain>.png` (256px, di-.gitignore). LogoImage: `/logos/<domain>.png` → kalau 404 `/api/logo` → huruf.
  **Cek laporan "Logo bank: N/37 berhasil" di log job deploy**; domain GAGAL → perbaiki term/id/play/seller di skrip.

## Migrasi D1

Dijalankan manual oleh Bos lewat Console D1 (token GitHub belum punya izin D1).
Cek/eksekusi dari HP (akun ini): token D1 lokal di `/data/data/com.termux/files/home/.config/leosiqra/cloudflare.env`
(chmod 600, di luar repo, jangan dicetak). Pakai: `set -a; . <file>; set +a; cd cloudflare; npx wrangler d1 execute
membersite_leosiqra_db --remote --command "..."`. SELECT boleh langsung; tulis/ubah skema → tanya Bos dulu.
- `0017_coins.sql` — sudah (dikonfirmasi Bos).
- `0018_transaction_attachments.sql` — sudah (dicek langsung ke D1 2026-11-03).
- `0019_inbox.sql` — sudah (Kotak Masuk Gmail jalan di produksi).
- `0020_reminders.sql` — sudah (Bos, 2026-10-28; Console D1 butuh SQL tanpa komentar `--` kalau ditempel satu baris).
- `0021_notifications.sql` — sudah (dicek langsung ke D1 2026-11-03).
- `0033_shop_stock.sql` — sudah (dikonfirmasi Bos 2026-11-06, 3 tabel ada).
- `0032_shop_staff.sql` — sudah (Bos membuat akun tim di produksi 2026-11-06).
- `0043_tax_settings.sql` — sudah (dikonfirmasi Bos 2026-11-09).
- `0022_native_push_tokens.sql` — **BELUM** (token push Android/FCM; tanpa tabel: endpoint 503, kirim dilewati — aman).

## Belum terverifikasi di produksi

- Slack: daftar channel & baca pesan (format balikan Composio tidak terdokumentasi rinci).
- Notion: tulis laporan bulanan.
- Gmail: teks "Terhubung sebagai email@…" di cek koneksi.
- Kotak Masuk di HP & panel per sumber (Gmail/Slack) — belum dicoba Bos.
- Shortcut iPhone (Pintasan, Automasi SMS, tempel clipboard Safari) & mode "Ucapkan" (mic otomatis).
- Asisten AI & MCP dengan awal periode anggaran ≠ 1.
- (sesi akun B 2026-10-28) Impor PDF asli (BCA & PDF bersandi) setelah perbaikan pdf.js worker; impor balik CSV ekspor.
- Pengingat: push sungguhan & ketuk → Input Cepat terisi.
- Wawasan mingguan: Senin 2 Nov jalan tapi 0 terkirim (2 pelanggan push tanpa transaksi; Bos tak punya langganan
  push). Live 2026-11-03 (deploy 8996fe8c): kandidat = semua user aktif yg punya transaksi (8 hari / sejak awal
  bulan), selalu masuk lonceng, push hanya pelanggan. **Cek lonceng Senin 9 Nov 10:00 WIB** (3 user: 7b434d,
  dd335d, 0e02e0) & rekap November 1 Des. Catatan: penanda dipasang sebelum hitung → kalau hitung error, user
  itu terlewat minggu itu (console.error saja).
- User dd335d = akun demo `leowendry+demo@gmail.com` (routine Tim Konten): login harian 08.46 WIB (curl,
  promo/demo-seed.mjs) & ±14.45 WIB (Chrome Linux, promo/record.mjs) itu NORMAL, bukan penyusup.
- Resep Shortcut "Notifikasi aplikasi bank" (nama tindakan "Enkode URL"/variabel "Input Pintasan" di iPhone asli).
- Kartu e-money NFC: perlu kapabilitas "NFC Tag Reading" di App ID Apple, build & rilis ulang iOS/Android, tes kartu
  asli (Swift belum pernah dikompilasi).
- Tanya Leo dengan Ingatan asisten terisi (butuh OpenRouter produksi).
- Uji UI di HP Termux ini: `workerd` (wrangler dev lokal) TIDAK bisa jalan (tcmalloc 48-bit VA). Pola yang jalan:
  `npm run build` → `npx serve out -l 4173` → Playwright dengan API di-mock (`page.route`). Chromium dipasang manual
  (unzip chromium-linux-arm64 build 1194 ke ~/.cache/ms-playwright/chromium-1194, executablePath eksplisit; lib via apt).
- Mode gelap: halaman selain Ringkasan belum dicek → tambahkan ke WEB_DARK_READY satu per satu.

## Catatan Impor
- Impor = riwayat: TIDAK mengubah saldo rekening (keputusan Bos 2026-10-28).
  Baris impor: `related_type='import'`, `related_id` = id batch, nama file di
  `payload_json.importName`. Impor lama (sebelum 2026-10-28) tidak punya batch
  → tidak muncul di Riwayat.
- Sebelum perbaikan, menghapus satu transaksi impor dari halaman Transaksi web
  ikut membalik saldo & total → saldo rekening user yang pernah melakukannya
  mungkin sudah bergeser (tidak bisa dideteksi otomatis).
  Dicek ke D1 2026-11-03: 0 baris impor, 0 user pernah pakai kuota AI impor, 0 payload importName
  → tidak ada bukti user terdampak (23 user). Rekonsiliasi saldo: 26/33 rekening cocok
  (initial_balance + transaksi = balance); 7 selisih bukan dari impor. Ditelusuri: BCA Platinum user 7b434d
  = pengeluaran "Investasi" 280 jt bertanggal mundur (tak menggerakkan saldo) − piutang 5 jt; sisa ~14,8 jt
  tak terlacak (dugaan: hapus transfer/piutang sebelum 27 Sep tidak membalik saldo). User 7b434d = akun Bos
  (leo.wendry@gmail.com); Bos konfirmasi 2026-11-03 saldo BCA Platinum = saldo bank asli → tidak perlu tindakan. Cash KHR = baris Transfer Masuk lama tersimpan 32,50 USD
  (tak dikonversi) + Top Up tanpa baris Masuk; saldo kemungkinan benar. Data TIDAK diubah.
- Live (2026-11-03, deploy 353a2725): streak bulan surplus & konteks kategori AI kini juga mengecualikan
  catatan investasi lama tanpa tautan (kategori Investasi/Saham/Deposito, sama dengan isInvestmentPurchaseRow).
- Impor belum ada di aplikasi HP (`/app/*`) — baru versi web.

## Langkah berikutnya / ide

- ~~Pajak Center baru~~ → dikerjakan di 3.25.0 (lihat Menunggu). Catatan lama: PPh final UMKM 0,5% dari omzet Usahaku
  (batas Rp500 jt/tahun tidak kena, setor tgl 15), asisten SPT tahunan (karyawan/usaha/campuran, biaya jabatan 5% maks
  Rp6 jt, zakat pengurang), kalender & pengingat pajak, setelan pajak disimpan di akun (butuh migrasi D1 baru), ekspor
  .xlsx (exceljs sudah ada), desain & animasi baru. Pajak Center sekarang: `src/app/membership/pajak-center/page.tsx`
  (1197 baris, setelan PTKP/PPh21 hanya localStorage, ekspor .xls HTML + window.print).

Pola kerja dengan Bos (lanjutkan sama): Bos kirim screenshot Oyenza per menu Pengaturan →
bikin versi Leosiqra yang **fiturnya nyata tapi desainnya beda** (jangan sama) → uji lokal
(Playwright, ponsel/tablet/desktop) → commit+push branch → lapor ringkas → deploy hanya setelah
Bos bilang **"gas"**. Menu Pengaturan yang sudah dibuat: Fitur, Target, Transaksi rutin, Awal
periode anggaran, Tag, Cara catat utama, Keyboard nominal, Shortcut iPhone, Kategori & Anggaran, Pembaca Notifikasi, Impor mutasi (pop-up), Kartu e-money, Impor/ekspor CSV, Pengingat, Notifikasi.
Semua menu Pengaturan dari screenshot Oyenza sudah dibuat (2026-10-28). Sisa: pindahan multi-dompet dari app
lain (Money Manager dll — tunggu keputusan Bos soal saldo & pembuatan rekening), Bahasa English (dilewati),
mode gelap halaman lain (bertahap), push native di aplikasi HP (FCM/APNs).
Mode HP: Bos minta tampilan HP **simpel** — jangan menambah kepadatan di <768px.

- Tunggu hasil tes Bos untuk poin di atas, perbaiki parser kalau perlu.
- Aplikasi terhubung versi HP (`/app/*`) belum ada — tombol Hubungkan membuka versi web.

## Cara deploy (ringkas)

Hanya setelah Bos bilang **"gas"**: `git push origin HEAD:main` (fast-forward
saja), lalu jalankan workflow `deploy-main.yml` dengan input `konfirmasi: gas`.
Workflow menjalankan tsc + build lalu deploy, dan memberi kabar ke Telegram.

## Routine / tugas terjadwal

Pasang di **satu akun saja**. Akun cadangan menyimpan salinan dalam keadaan
nonaktif dan hanya dinyalakan saat akun utama kena limit (lalu dimatikan lagi)
— kalau aktif di dua akun, notifikasi & aksi terjadi dua kali.
- (2026-11-03) Perbaikan UOB/Citibank di `fetch-logos.mjs` sudah ter-deploy 30 Okt. Tapi workflow `publish-article.yml`
  (deploy artikel 31 Okt) build TANPA `fetch-logos.mjs` → `public/logos` kosong di produksi (logo HD 404, jatuh ke
  /api/logo/huruf). Diperbaiki: step "Logo bank (HD)" ditambahkan ke `publish-article.yml`, lalu deploy-main ulang.
  Setiap workflow yang deploy WAJIB menjalankan `fetch-logos.mjs` sebelum build.
