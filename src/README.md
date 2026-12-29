# Aplikasi web dan HP

| Lokasi | Isi |
|---|---|
| `app/(member)/` | Halaman web setelah login |
| `app/app/` | Tampilan khusus aplikasi HP (PWA, Android, iOS) |
| `app/masuk/`, `app/auth/` | Layar masuk aplikasi dan website |
| `components/` | Komponen per fitur |
| `lib/` | Hitungan, layanan API, bahasa, tema, mode offline |
| `demo/` | Mode contoh yang jalan sepenuhnya di browser |

## Harus sama dengan server

| Berkas web | Berkas server |
|---|---|
| `lib/defaultCategories.ts` | `CATEGORY_TEMPLATE` di `uang/template-kategori.ts` |
| `lib/features.ts` | `PREF_FEATURES` di `akun/preferensi.ts` |
| `lib/kodeRahasia.ts` (aplikasi terlarang, pola kode) | `AplikasiTerlarang.java` dan `PembacaTransaksi.java` di `android/` |
| `lib/temaBoot.ts` | daftar tema di `akun/preferensi.ts` |
| `lib/indonesianBanks.ts`, `lib/subscriptionCatalog.ts` | domain logo di `dasar/logo.ts` dan `uang/logo-bank.ts` |
| `lib/recurringIntervals.ts` | `RECURRING_INTERVALS` |
| `lib/usaha/jenis.ts` | `SHOP_KINDS` |
| `lib/leoGuides.ts` (`page`) | `AI_CHAT_PAGES` |
| `lib/subscriptions.ts` (tanggal tagihan) | `sendSubscriptionReminders` di `pengingat/langganan.ts` |
| `lib/budget.ts` (awal periode) | `budgetPeriodBounds` |

## Uang

- Kalau kurs belum ada, jangan kirim nominal mentah sebagai `amountIDR` dan jangan anggap sebagai Rupiah. Biarkan server menghitung.
- Saldo rekening tersimpan dalam mata uangnya sendiri. Kiriman ke rekening lain harus dikonversi ke mata uang rekening tujuan.
- Saldo selalu diubah server dalam satu `batch`. Aplikasi tidak menghitung saldo sendiri.
- Hapus transaksi wajib memakai `?reverse=1`. Tanpa itu server memakai perilaku lama dan saldo tidak dikembalikan.
- Pemakaian budget hanya menghitung transaksi yang jenis dan kategorinya sama. Refund tidak menambah pemakaian.
- Sisa limit kartu kredit hanya dihitung di `lib/creditCard.ts`.
- Transfer antar rekening sendiri, hutang/piutang, dan beli/jual investasi tidak dihitung sebagai pemasukan atau pengeluaran.
- Nama kategori lama jangan diganti, karena transaksi menyimpan nama kategori sebagai teks.

## Mode offline (`lib/offline/`)

- Hanya untuk data keuangan pribadi. Usahaku dan pinjaman tidak pernah dicatat offline.
- Antrean tidak dihapus saat keluar akun. Sebelum mengirim, pastikan akun yang login memang pemilik catatannya.
- Catatan yang ditolak server tidak dikirim ulang otomatis. User yang memutuskan.

## Kunci aplikasi (`lib/kunciAplikasi.ts`)

- Tanpa PIN atau pola. Dibuka dengan biometrik atau kata sandi akun, dan kata sandi selalu dicek server.
- Biometrik gagal 3 kali berarti wajib kata sandi, juga setelah aplikasi ditutup.
- Halaman yang dimuat ulang bukan aplikasi yang dibuka ulang, jadi kuncinya tidak muncul lagi.
- `KunciAplikasi` hidup di layout paling luar dan tidak dimuat ulang saat pindah halaman. Setiap alur masuk baru wajib memanggil `kabarkanMasuk()` sebelum pindah halaman, kalau tidak permintaan masuk dan kunci aplikasi baru aktif setelah aplikasi ditutup.
- Setelah dibuka kuncinya, user kembali ke halaman terakhir. Aplikasi yang sudah ditutup selalu mulai dari `/app`.

## Aplikasi dari toko

- Di Play Store dan App Store jangan tampilkan harga, pembelian, top up LSQ, unduhan APK, atau halaman pemasaran (`lib/storeBuild.ts`, `lib/useDiToko.ts`).
- Di iOS jangan tawarkan daftar pakai Google, karena Apple mewajibkan Sign in with Apple.
- Hapus akun harus tetap ada di dalam aplikasi.
- Splash native ditutup oleh `AppShell`, bukan otomatis.
- Aplikasi memuat `https://www.leosiqra.com/app` langsung. Folder `aplikasi-native/` hanya berisi halaman saat internet mati (`galat.html`), dan halaman itu tidak boleh memakai berkas dari internet.
- `capacitor.config.ts` sengaja tanpa `allowNavigation`, jadi situs lain dibuka di browser HP. Khusus iPhone, seluruh `www.leosiqra.com` diizinkan di `AppViewController.swift`. Tanpa itu halaman di luar `/app` terbuka di Safari.
- Batas bawah aplikasi mengikuti hasil build Next.js dan Tailwind: Chrome/WebView 111 (`minWebViewVersion` dan `galat.html`) dan iOS 16.4. Kalau salah satu naik, ubah semuanya bersama.
- `LeosiqraApp/…` di user agent dibaca Worker (1 HP per akun), dan `LeosiqraStore/…` dibaca `lib/storeBuild.ts`. Jangan diubah.
- Unduhan, cetak, dan bagikan di aplikasi ditangani `lib/berkas.ts` lewat plugin `Berkas`. Untuk mencetak HTML pakai `cetakHtml`, jangan `window.open`.

## Halaman `/app`

- Halaman anak memakai `AppJudul`. Kalau ada tampilan di dalam halaman, isi `kembali` supaya tombol kembali Android ikut mundur satu langkah.
- Lembar atau jendela baru memakai `BottomSheet`/`Modal`, atau panggil `useTombolKembali` sendiri.
- Komponen web yang dipakai di `/app` dibungkus `WebViewFrame` atau `GelapWeb` supaya mode gelapnya benar.

## Bahasa

- Teks di kiri `lib/bahasa/kamus.ts` harus sama persis dengan teks di komponen, dan `{x}` harus ada di ketiga bahasa.
- `kamusKanvas.ts` dan `kamusOlahraga.ts` jangan diimpor langsung. Muat lewat hook di `teks.ts`.
- Artikel tanggal merah ada di `lib/bahasa/artikelLibur.ts`, dimuat lewat `muatArtikel()`. Jangan diimpor langsung selain tipenya. Fakta baru wajib dicek dulu ke sumbernya, dan ketiga bahasa diisi bersama.
- Bacaan banner halaman depan ada di `lib/bahasa/artikelDepan.ts`, dimuat belakangan karena `BerandaDepan` ikut di layout paling luar. Gambarnya di `public/images/ikon/depan/` (`-hp` dan `-tablet`), harus di bawah `images/ikon/` supaya tersimpan untuk mode offline.
- Halaman kenalan Olahragaku, Usahaku, dan Input Cepat (`/layanan/…` dan pop-up di halaman depan) mengambil isi dari `lib/bahasa/layanan.ts`. Ketiganya PWA: kalau nanti masuk toko, ubah teks PWA di berkas itu. Yang dipasang di halaman Usahaku adalah aplikasi Tim (`/tim`). Di aplikasi dari toko, bagian pasang dan teks PWA tidak tampil.
- `polaInti.ts` dipakai server juga, jadi tidak boleh mengimpor React atau nilai lewat `@/`.
- Kalau isi persetujuan di `lib/legal/teksPrivasi.ts` berubah arti, naikkan `VERSI_IZIN` di `lib/persetujuan.ts`.

## Lainnya

- ID kartu di `lib/kanvas/templates.ts` adalah kunci jawaban tersimpan. Jangan diganti.
- ID di halaman panduan fitur harus sama dengan `lib/navigation.ts`, karena tur menyorot `data-tour` di menu.
- Halaman baru di `app/(member)/` harus masuk `lib/memberRoutes.ts`.
- Aturan metode diet di `lib/olahraga/rules.ts` dipakai server. Angka kalori dan protein selalu dari `hitung.ts`, tidak pernah dari AI.
- Alamat email baru di `lib/kontak.ts` harus diatur dulu di Cloudflare Email Routing.
- NIB dan alamat lengkap pengelola tidak boleh ditulis di repo ini.
- Mode contoh tidak boleh mengirim data keluar atau menyentuh penyimpanan akun asli.
- Data member di panel admin tidak memuat sandi, PIN, kode OTP, saldo, atau nominal.
- `components/usahaku/` foto diri dan KTP disimpan privat di R2, tidak pernah di Cloudinary.
- Ukuran teks memakai `fs-*` dan `fsh-*` di `globals.css`, supaya ikut setelan Ukuran teks. Token baru didaftarkan juga di `lib/utils.ts`.
- `.web-keep` untuk kartu yang selalu gelap, supaya mode gelap web tidak membalik warnanya.
