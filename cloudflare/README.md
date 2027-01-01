# Server Leosiqra

Satu Cloudflare Worker dengan D1 (SQLite), R2, dan Durable Object untuk realtime.

| Lokasi | Isi |
|---|---|
| `src/index.ts` | Pintu masuk server: permintaan, email masuk, dan jadwal cron |
| `src/cadangan.ts` | Cadangan database harian ke bucket R2 terpisah |
| `src/rute.ts` | Daftar alamat API dan fungsi yang menjawabnya |
| `src/dasar/` | Alat umum: jawaban HTTP, header keamanan, tanggal, kripto, batas percobaan, paket, bahasa, realtime |
| `src/akun/` | Login, sesi, Google, 2FA, sandi, perangkat, kunci aplikasi, preferensi, profil, setup awal, privasi, reset dan hapus akun |
| `src/uang/` | Transaksi, transfer, hutang, impor/ekspor, rekening, kartu, budget, kurs, kategori, mata uang, logo bank, tautan Sheets dan Calendar |
| `src/langganan/` | Harga paket, pembayaran member, koin LSQ, kode teman, Langgananku |
| `src/admin/` | Persetujuan pembayaran, pengguna, koin, pengaturan, log admin |
| `src/ai/` | Chat Leo, baca struk dan teks, suara, pindai kartu, jatah harian, kunci OpenRouter |
| `src/makan/` | Makanku: catatan makan, analisis foto dan ketikan, target kalori |
| `src/olahraga/` | Olahragaku: profil, program 4 minggu, coach, kebiasaan, pengingat jendela makan |
| `src/kesehatan/` | Sehatku: biaya, cek kesehatan, polis, klaim, dan pengingatnya |
| `src/cerita/` | Cerita Hari Ini: tulisan, foto, ilustrasi AI |
| `src/fokus/` | Sesi fokus |
| `src/kanvas/` | Kanvas rencana keuangan |
| `src/pajak/` | Setelan pajak per tahun |
| `src/peta/` | Peta Belanja: lokasi transaksi, pencarian tempat, wilayah |
| `src/barang/` | Barangku: barang, foto, scan, taksir harga, iklan jual, pengingat garansi |
| `src/koleksi/` | Koleksiku: kartu Pokémon, inventaris Steam, nilai harian, kabar harga |
| `src/teduh/` | Teduh: murattal, jadwal sholat, Alkitab dan suaranya, hari libur |
| `src/notifikasi/` | Notifikasi push, riwayat lonceng, saran dan kritik, Telegram, Discord |
| `src/investasi/` | Saham, deposito, emas, dan investasi lain: catat, jual, cairkan, nilai pasar, kabar ekonomi |
| `src/tabungan/` | Setoran, penarikan, dan target tabungan |
| `src/promo/` | Promosi: naskah, antrean video, posting ke Instagram, Facebook, YouTube, Threads, tombol Discord dan Telegram, gambar, artikel, angka promosi |
| `src/usaha/` | Usahaku: katalog, kas, penjualan, stok, pelanggan, akun tim, webhook, dan `pinjaman*.ts` |
| `src/dompet-bersama/` | Dompet Bersama: dompet, catatan, budget, undangan, anggota |
| `src/mcp/` | Sambungan ke AI luar (MCP): token, OAuth, alat uang dan Usahaku |
| `src/laporan/` | Laporan bulanan lewat email, kirim data ke email, wawasan bulanan dan mingguan, tantangan |
| `src/keamanan/` | Alarm keamanan ke Discord #peringatan: percobaan masuk, akun Cloudflare, repo GitHub, email keamanan |
| `src/kotak-masuk/` | Kotak Masuk: usulan dari notifikasi HP dan email bank |
| `src/pengingat/` | Pengingat buatan sendiri, tutup hari, tagihan, hutang, langganan, kartu, anggaran, masa aktif, SPT |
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

## Cadangan database

Tiap hari jam 02.22 WIB seluruh database disalin ke bucket R2 privat `leosiqra-cadangan-db` sebagai `<tanggal>.sql`. Semua tabel dibaca dalam satu `batch`, jadi saldo dan transaksinya cocok. Kalau gagal, dicoba lagi 02.32, dan kalau tetap tidak ada, kabarnya masuk ke Discord admin jam 02.42. Berkas dihapus aturan bucket setelah 28 hari.

Isi sesi, kode masuk, reset sandi, token MCP, dan kunci AI admin tidak ikut disalin, hanya bentuk tabelnya. Foto di R2 dan Cloudinary juga tidak ikut.

Mengembalikan data, selalu ke database baru, jangan menimpa yang lama:

```bash
npx wrangler r2 object get leosiqra-cadangan-db/2026-12-29.sql --remote --file /tmp/cadangan.sql
npm run cek:cadangan -- /tmp/cadangan.sql
npx wrangler d1 create leosiqra-pulih
npx wrangler d1 execute leosiqra-pulih --remote --file /tmp/cadangan.sql
```

Setelah isinya dicek, ganti `database_name` dan `database_id` di `wrangler.toml`, lalu deploy. Semua orang harus masuk lagi dan menyambungkan ulang AI luar. Akun yang dihapus sesudah tanggal cadangan harus dihapus lagi (lihat `DELETE_USER` dan `DELETE_OWN_ACCOUNT` di `admin_logs` database lama). Hapus berkas dari komputer setelah selesai, karena isinya data asli user.

Untuk salah ubah yang baru terjadi, D1 Time Travel bisa mundur sampai 7 hari, tapi itu menimpa database yang sedang dipakai.

## Menambah kode

Kode baru masuk ke folder bagiannya, lalu alamatnya didaftarkan di `rute.ts` dan jadwalnya di `index.ts`. Berkas lain tidak boleh mengimpor `index.ts` atau `rute.ts`, dan antarberkas tidak boleh saling impor melingkar.

## Yang wajib dijaga

- Alarm keamanan memakai Durable Object `AlarmKeamanan`, bukan D1, supaya banjir percobaan masuk tidak menghabiskan jatah tulis D1. Pencatatannya selalu lewat `bolehCatat` dan `waitUntil`, jadi login tidak menunggu alarm dan lamanya jawaban tidak membocorkan email mana yang terdaftar.
- Alarm tidak memuat email utuh, alamat IP pengunjung, isi email, atau kode. Teks dari luar (GitHub, judul email, nama perangkat) selalu lewat `polos`.
- Kunci webhook GitHub dan alamat `alarm-…@leosiqra.com` diturunkan dari `SESSION_SECRET` (`keamanan/kunci.ts`). Kunci GitHub yang diganti disimpan terenkripsi di `app_secrets`. Keduanya hanya tampil di `/admin/alarm` dengan PIN, satu bagian sekali buka.
- PIN admin (`keamanan/pin.ts`): PIN pertama dibuat di web dengan kode email. Menggantinya hanya dari Discord oleh pemilik server, tetap dengan kode email (`keamanan/pin-discord.ts`), jadi jangan tambah jalan ganti PIN di web. Salah 5 kali mengunci 1 jam, hitungannya di Durable Object. PIN dan kode tidak pernah ditulis di pesan channel atau catatan server.
- Halaman admin Pengaturan, AI & Saldo, dan Alarm Keamanan dikunci PIN yang sama (`keamanan/pintu-pin.ts`), dan API di baliknya ikut menolak tanpa tiket PIN. Tiketnya berlaku 30 menit, terikat ke sesi dan PIN, dan hanya disimpan di memori halaman supaya PIN diminta setiap kali masuk. API baru untuk halaman itu wajib masuk `butuhPin`.
- Token Cloudflare hanya butuh Account Settings Read dan sebaiknya punya tanggal habis. Tanggalnya dicek sekali sehari di Durable Object, diingatkan 7 hari dan 1 hari sebelumnya. Token yang habis tidak dipakai memantau, dan token pengganti melanjutkan dari posisi terakhir (paling jauh 7 hari).
- `PASSWORD_PEPPER` dan `SESSION_SECRET` jangan diganti atau dihapus. Tanpa nilai yang sama, sandi dan 2FA user tidak bisa diperiksa lagi.
- PBKDF2 di Workers maksimal 100.000 putaran.
- Email yang sudah terdaftar, termasuk akun Google, selalu ditolak saat daftar. Kalau bisa didaftar ulang, akunnya bisa diambil orang.
- Login dengan email tidak dikenal tetap menghitung hash tiruan, dan lupa sandi selalu menjawab sama, supaya orang tidak bisa menebak email yang terdaftar.
- Di produksi, pembatas percobaan yang hilang berarti permintaan ditolak.
- Rute baru untuk Input Cepat harus ditambah di `INPUT_SCOPE_ROUTES` (`akun/akses.ts`). Yang tidak terdaftar ditolak.
- Mutasi saldo dan barisnya di `transactions` selalu satu `batch`. Baris yang menerima kiriman ulang dijaga `id`/`request_id` di SQL, bukan hanya dicek sebelumnya.
- Transaksi dan rekening dari kiriman harus dicek milik user yang login (`assertOwnAccounts`).
- Mata uang impor ikut rekening, bukan dari kiriman. Impor tidak mengubah saldo.
- Harga, paket, durasi, dan identitas pembayaran diambil dari server, bukan dari kiriman member.
- Koin LSQ hanya berubah lewat `langganan/koin.ts`, `langganan/belanja-koin.ts`, `langganan/referral.ts`, `admin/koin.ts`, dan `akun/tutup-composio.ts`, jangan `INSERT` ke `coin_ledger` langsung. LSQ tidak bisa dicairkan atau dikirim ke user lain.
- Langganan yang dibayar pakai LSQ tidak dapat bonus LSQ.
- Transaksi setor/ambil Usahaku hanya diubah dari Usahaku › Kas supaya saldo usaha ikut menyesuaikan.
- D1 membatasi 100 parameter per query.
- Domain Langgananku di `src/lib/subscriptionCatalog.ts` harus terdaftar juga di `dasar/logo.ts`.
- Uang Usahaku hanya bergerak lewat `bookInsert` dan `kasDelta` dalam satu `batch`. Syarat seperti sisa dan saldo cukup dicek di SQL di dalam `batch` itu. Kas tunai tidak boleh minus.
- Sisa pinjaman hanya dihitung dari catatan `angsuran`. Bunga, denda, admin, dan simpanan tidak mengurangi sisa. Hitungan pinjaman yang sudah ada tidak boleh berubah.
- Simpanan anggota adalah titipan, bukan pendapatan.
- Poin anggota tidak disimpan, tetapi dihitung di perangkat dari jadwal dan pembayaran (`poinAnggota` di `src/lib/usaha/pinjaman.ts`). Setiap angsuran telat hanya dipotong sekali, baik sudah maupun belum dibayar.
- Beli hadiah dicatat sebagai biaya `Beli hadiah`. Saat barangnya dibagikan, catatannya bernilai 0 supaya kas tidak berkurang dua kali.
- Akun tim memakai cookie dan tabel sesi sendiri, hanya boleh membuka `/api/staff/*`, dan izinnya disaring di `staffLoanAllowed`. Modal barang, tautan website, dan kunci sambungan tidak dikirim ke akun tim.
- Kunci file R2 dan `hook_hash` tidak pernah dikirim ke perangkat.
- HTML kasir buatan pengguna hanya dirender di `<iframe sandbox="allow-scripts">`, tidak pernah langsung di halaman Leosiqra.
- Efek uang investasi hanya lewat `investmentEffectStatements` (`investasi/buku-besar.ts`), dipakai sama saat dibuat, dihapus, dan diedit, supaya buat lalu hapus selalu kembali ke nol. Harga pasar hanya mengubah `current_value`.
- Hapus tabungan, transaksi, atau investasi membalik saldo hanya kalau ada `?reverse=1`. Aplikasi lama membalik saldonya sendiri, jadi jangan dijadikan bawaan.
- Jadwal rutin memajukan `next_date` dan mencatat uang dalam satu `batch`. Yang telat lebih dari 3 hari dilompati, bukan dicatat mundur.
- Logo saham harus memakai simbol lengkap Yahoo (`BBCA.JK`), karena kode tanpa akhiran bisa milik saham lain.
- Rute AI butuh izin Pemrosesan AI (`izinUntukRute` di `src/lib/persetujuan`) dan jatah harian diambil di SQL sebelum AI dipanggil. Jatah kembali kalau AI gagal, tapi tetap terpakai kalau fotonya ternyata bukan struk.
- Pindai kartu hanya mengembalikan 4 digit terakhir. Foto dan jawaban AI-nya tidak disimpan dan tidak masuk log.
- Kategori, rekening, dan tanggal dari AI hanya dipakai kalau cocok dengan data milik user.
- LSQ dipotong sebelum AI dipanggil dan kembali kalau AI gagal. Untuk masukan bebas (foto, ketikan, pertanyaan) yang sudah dijawab AI tapi hasilnya tidak terpakai, LSQ dan jatah tidak kembali, supaya AI tidak bisa dipanggil gratis berulang kali.
- Percobaan coach yang sudah dikembalikan LSQ-nya memakai nomor potongan baru (`fitCharge` di `olahraga/ai.ts`). Pakai nomor yang dikembalikan fungsi itu saat mengembalikan LSQ.
- Kecocokan metode diet dan gerakan yang aman dihitung server (`statusMetode`, `gerakanAman`). Angka kalori dan protein tidak pernah diambil dari AI.
- Menghapus catatan makan, cek, atau klaim tidak menghapus transaksinya, karena uangnya memang sudah bergerak.
- Pengingat kesehatan mengklaim barisnya dalam satu `UPDATE … RETURNING` dan paling banyak 25 user sehari, karena Workers Free membatasi 50 query sekali jalan.
- Kanvas disimpan dengan nomor `rev`. Kiriman dari versi lama dijawab 409, supaya dua perangkat tidak saling menimpa.
- Nominatim (peta) membatasi 1 permintaan per detik: maksimal 4 titik baru sekali jalan dengan jeda 1,1 detik, dan hasilnya disimpan bersama.
- Suara Alkitab tidak boleh menghasilkan tagihan. Jatah karakter per bulan dicatat di R2 sebelum Google dipanggil, dan batasnya tidak pernah lebih dari 1 juta. Bulan dihitung dengan waktu Pasifik.
- Teks Alkitab TB milik LAI. `ALKITAB_TB_OFF="1"` mematikan teks dan suaranya seketika.
- Audio murattal dari Quran Foundation disimpan sementara paling lama 1 hari (batas dari mereka 1 minggu).
- Barang yang laku lewat Barangku menutup iklannya, dan iklan yang laku menandai barangnya terjual. Syaratnya dicek di SQL dalam satu `batch` dengan pemasukannya, supaya hasil jual tidak tercatat dua kali.
- Tautan pembanding di taksir harga hanya yang ada di kutipan hasil pencarian. Tautan lain dari AI dibuang.
- Data dan harga kartu Pokémon selalu diambil server dari TCGdex, bukan dari kiriman.
- Item Steam yang hilang dari inventaris hanya dihapus kalau inventarisnya terbaca lengkap dan tidak terpotong batas.
- Skinport membatasi sekitar 8 permintaan per 5 menit dan wajib `accept-encoding: br`. Maksimal 50 nama sekali panggil, dan nama berkoma dilewati.
- Harga koleksi diperbarui cron menit ke-25 dan dikabarkan menit ke-45. Keduanya sengaja dipisah karena batas Workers Free.
- Semua akses Dompet Bersama lewat `requireWalletRole`, dan orang luar dijawab 404. Saldonya dihitung dari catatan, tidak disimpan. Email anggota tidak pernah dikirim ke anggota lain.
- Dompet Bersama adalah buku kas terpisah (tabel `sw_*`) dan tidak menyentuh rekening pribadi.
- Token undangan, token MCP, kode OAuth, dan refresh token hanya dikirim sekali. Yang disimpan hash-nya.
- Token MCP hanya berlaku di `/mcp`, dan cookie login tidak berlaku di sana. ID user diambil dari token, bukan dari isian alat.
- Alat MCP yang mengubah uang butuh izin tulis dan akun PRO. `add_transaction` memakai `idempotency_key` supaya panggilan ulang tidak dobel.
- Kode OAuth atau refresh token yang dipakai dua kali memutus sambungannya. `redirect_uri` harus sama persis dengan yang didaftarkan, dan kalau tidak cocok jangan dialihkan ke sana.
- Nama aplikasi AI bisa diisi siapa saja, jadi tanda resmi dilihat dari domain `redirect_uri`.
- Paket, status, dan masa aktif tidak bisa diubah lewat profil. Hanya lewat persetujuan pembayaran atau admin.
- Tabel atau folder R2 baru yang menyimpan data user wajib ditambah di `hapus-akun.ts`.
- Tabel baru otomatis ikut dicadangkan. Kalau isinya sesi, kode, atau token, tambahkan ke `TANPA_ISI` di `cadangan.ts`.
- Bucket `leosiqra-cadangan-db` tidak boleh punya alamat publik dan tidak boleh dibaca rute mana pun. Umur berkasnya paling lama 28 hari, karena Kebijakan Privasi menjanjikan 30 hari.
- Batas dan hak paket selalu dihitung dengan `tierOf`, jangan dari `users.plan`, karena `plan` tetap `PRO` setelah masa aktif habis.
- Menonaktifkan dan mengaktifkan lagi akun sama-sama mencabut sesi, token AI, dan tautan feed, dalam satu `batch` dengan perubahan statusnya.
- Data verifikasi untuk admin tidak memuat sandi, PIN, kode, saldo, atau nominal transaksi.
- Hadiah koin dicairkan saat halaman koin dibuka dan aman diulang karena `idem_key`. Hadiah kode teman hanya satu tingkat.
- Profil developer dan identitas pengelola hanya bisa diubah superadmin.
- Ganti nama kategori mengubah transaksi, budget, dan jadwal rutin dalam satu `batch`. Nama sistem (hutang, transfer, tabungan, investasi) tidak boleh dipakai.
- `CATEGORY_TEMPLATE` di `uang/template-kategori.ts` harus sama dengan `src/lib/defaultCategories.ts`, dan hanya menambah, tidak pernah mengubah kategori yang sudah ada.
- Usulan di Kotak Masuk tidak pernah langsung jadi transaksi. User yang menyimpan atau mengabaikannya, supaya tidak dobel dengan catatan manual.
- Usulan notifikasi dan email digabung jadi satu kartu hanya kalau pasti sama: bank, jenis, dan nominal sama, jarak maksimal 15 menit, nama tidak bertentangan, dan pasangannya cuma satu. Selain itu tetap dipisah dan diberi peringatan. Usulan yang datang setelah pasangannya disimpan ikut ke transaksi itu, tapi hanya kalau transaksinya masih ada (`kotak-masuk/kembar.ts`).
- SMS tidak pernah dibaca (janji ke user, 29 Des 2026). Jangan menambah pembaca SMS atau membuka blokir aplikasi SMS, chat, email, dan pembuat kode di `AplikasiTerlarang.java`. Saringan `ongoing|conversations` di `AndroidManifest.xml` juga jangan dibuka: itu yang membuat centang Real-time dan Percakapan mati otomatis di Android 12 ke atas (diminta Bos).
- Teks notifikasi HP dan isi email tidak disimpan. Email berisi kode rahasia dibuang sebelum disimpan atau dikirim ke AI, dan tanpa izin AI usulannya kosong.
- Kata sandi salah saat membuka alamat email dijawab 400, bukan 401, karena 401 membuat aplikasi mengira sesinya habis.
- Tautan Sheets dan Calendar bisa dibaca siapa pun yang memegangnya. Jawaban untuk tautan salah, putus, dan akun nonaktif harus sama persis, dan keberlakuannya dicek lagi tepat sebelum data dikirim.
- Laporan bulanan mati secara bawaan. Tautan berhenti dengan GET hanya menampilkan tombol, karena pemindai email ikut membuka tautan. Yang mematikan POST.
- Kirim data ke email selalu ke email akun, 2 kali sehari per orang dan 25 sehari untuk semua, karena kuota Resend dipakai bersama kode masuk dan reset sandi. Jatahnya dicatat di `monthly_report_log` dengan `period` berawalan `data/`.
- Kalimat pembuka email laporan tidak memuat angka, karena tampil di notifikasi HP.
- Beli dan jual investasi tidak dihitung sebagai pemasukan atau pengeluaran di laporan, wawasan, dan tantangan.
- Pengingat mengklaim barisnya dengan `UPDATE` bersyarat sebelum mengirim, supaya jadwal yang jalan dua kali tidak mengirim dobel. Ringkasan kemarin mengklaim semua penerimanya dalam satu `UPDATE … RETURNING`, dan pengingat SPT memakai penanda di R2 (`pengingat/spt-<tanggal>`).
- `due_at` pengingat dibandingkan sebagai teks, jadi tahunnya dibatasi 2000 sampai 2100.
- Lama simpan data teknis di `dasar/bersih-harian.ts` harus sama dengan Kebijakan Privasi.
- Isi laporan AI dari user tidak dikirim ke Telegram, cukup dibaca di panel admin. Email pengirim disamarkan.
- Logo hanya diambil untuk domain di `dasar/logo.ts`. Kabar ekonomi ditampilkan apa adanya dari sumbernya, tidak ditulis ulang AI.
- `BANK_LOGO_ENTRIES` di `uang/logo-bank.ts` salinan dari `src/lib/indonesianBanks.ts`.
- Daftar tema di `akun/preferensi.ts` harus sama dengan `src/lib/temaBoot.ts`, dan daftar fitur sama dengan `src/lib/features.ts`.
- Rute promosi butuh `PROMO_SECRET`. Model dan batas token naskah dikunci di server, supaya tidak jadi jalan AI gratis.
- `/api/promo/stats` hanya berisi jumlah. Tidak ada id, email, nama, atau data keuangan, dan admin serta akun demo tidak ikut dihitung.
- Tombol Discord harus lolos tanda tangan Ed25519, server yang terdaftar, dan admin atau pemilik. Tombol Telegram hanya untuk chat pemilik.
- Platform yang sudah punya `id` di antrean promosi tidak pernah diposting lagi. Yang gagal dicoba maksimal 3 kali, dan `promo/queue.lock` menjaga hanya satu pemroses yang jalan.
- Tautan media promosi bertanda tangan, berlaku 2 hari, dan memakai alamat workers.dev karena proteksi bot di www menolak server Meta.
- Gambar dari Discord yang bermasalah ditahan sampai pemilik memilih. Klaim di caption hanya dari `promo/content.mjs`.
- `promoHookToken` harus sama dengan hitungan di `promo/setup-webhook.mjs`.
- Workers Free membatasi 5 cron per akun, jadi satu cron tiap menit membagi tugas menurut menitnya. Cabang itu harus berhenti dengan `return` sebelum tugas harian.
- API, OAuth, dan MCP dijawab `no-store` kecuali rutenya mengatur sendiri, supaya data keuangan tidak tersimpan di perangkat bersama.
- Kiriman realtime tidak boleh ditunggu (`await`), karena perangkat yang diam bisa menahan penyimpanan transaksi.
- Notifikasi permintaan masuk memakai saluran Android `masuk` (dibuat di `src/lib/nativePush.ts`) supaya muncul di atas layar. HP lama dikabari lewat token sesinya sendiri, karena sesinya sudah dihapus saat pindah HP.
- `RealtimeRoom` harus tetap diekspor dari `index.ts`, karena `wrangler.toml` mencarinya di sana.
- Email masuk dari bank maksimal 200 KB yang dibaca, karena Workers Free hanya memberi 10 ms CPU per email. Kalau judul dan isinya bertentangan (uang masuk atau keluar), jangan ditebak.
- Dari email konfirmasi Gmail hanya tautan persetujuan yang ditampilkan, tidak pernah tautan pembatalan.
- Bukti bayar lama dipindah dengan urutan: salin ke R2, pastikan utuh, hapus aslinya, lalu ubah barisnya. Berkas berawalan `lama-` jangan dihapus oleh pembersih.
- Fungsi pembaca bukti bayar tidak mengecek admin sendiri. Pemanggilnya yang wajib mengecek.
- Token Threads 60 hari hasil penukaran disimpan dulu, baru dikabarkan tersambung.
