import type { Dokumen } from './tipe';

export const PRIVASI: Dokumen = {
  path: '/privacy',
  judul: { id: 'Kebijakan Privasi', en: 'Privacy Policy' },
  intro: {
    id: 'Dokumen ini menjelaskan data apa yang diproses Leosiqra, untuk apa, dasar hukumnya, siapa yang ikut memprosesnya, berapa lama disimpan, dan cara Anda mengendalikannya. Berlaku untuk leosiqra.com dan aplikasi Leosiqra di Android dan iOS.',
    en: 'This document explains what data Leosiqra processes, why, on what legal basis, who else processes it, how long it is kept, and how you control it. It covers leosiqra.com and the Leosiqra apps for Android and iOS.',
  },
  isi: {
    id: `
## ringkasan | Ringkasan
- Kami **tidak menjual** data Anda dan tidak memasang iklan pihak ketiga.
- Pembaca notifikasi, pembaca email, fitur AI, dan data kesehatan semuanya **opsional**. Masing-masing punya izin sendiri dan bisa dimatikan sendiri.
- Teks asli notifikasi Android dan isi email yang Anda teruskan **tidak kami simpan**.
- Anda bisa mengekspor data, menghapus riwayat, dan menghapus akun sendiri dari Pengaturan.

## data | Data yang kami proses
- **Akun:** nama, email, foto profil, username, dan nomor WhatsApp atau alamat kalau Anda mengisinya. Kata sandi disimpan sebagai hash, bukan teks asli. Kalau masuk dengan Google, kami menerima nama, email, dan foto profil dari Google.
- **Autentikasi dan keamanan:** sesi login, perangkat yang dikenali, kode masuk sekali pakai, dan pengaturan verifikasi 2 langkah.
- **Keuangan:** rekening dan saldo, transaksi, kartu kredit, anggaran, transaksi rutin, tabungan, investasi, hutang dan piutang, serta barang berharga yang Anda catat. Kami tidak terhubung ke rekening bank Anda dan tidak meminta PIN atau kata sandi bank.
- **Pajak:** penghasilan, bukti potong, dan pengaturan yang Anda isi di Pajak Center untuk menghitung perkiraan.
- **Foto dan dokumen:** struk, lampiran transaksi, foto barang, dan bukti pembayaran yang Anda unggah.
- **Lokasi:** hanya kalau Anda memakai Peta Belanja dan mengizinkannya, untuk mencatat tempat transaksi.
- **Kesehatan dan tubuh:** hanya kalau Anda memakai Sehatku, Makan, atau Olahragaku. Lihat [Data yang bersifat spesifik](#data-spesifik).
- **Catatan pribadi:** cerita harian, fokus, kanvas, dan catatan lain yang Anda tulis.
- **Usahaku:** data usaha, produk, pelanggan, pesanan, dan anggota tim yang Anda masukkan.
- **Pembayaran ke Leosiqra:** paket, nominal, bukti transfer, dan status pemeriksaannya. Kami tidak menerima nomor kartu Anda.
- **Aktivitas dan perangkat:** jenis perangkat atau browser, waktu login, langganan notifikasi, catatan galat, dan sumber kunjungan pertama (misalnya nama kampanye). Alamat IP diproses oleh server untuk mencegah penyalahgunaan.

Kalau Anda memasukkan data orang lain, misalnya pelanggan atau teman, pastikan Anda berhak memakainya.

## data-spesifik | Data yang bersifat spesifik
Data keuangan pribadi dan data kesehatan termasuk data spesifik menurut Pasal 4 UU 27/2022, jadi kami memperlakukannya lebih ketat.
- **Data kesehatan** (berat, tinggi, lingkar perut, kondisi yang Anda pilih, hasil cek, polis, makanan, olahraga) baru disimpan sesudah Anda menyetujui izin khusus. Kalau izinnya dicabut, data kesehatan yang tersimpan ikut dihapus.
- Angka dan saran kesehatan di Leosiqra bukan diagnosis dan bukan pengganti tenaga medis.
- Data kesehatan tidak dipakai untuk iklan atau penilaian kelayakan apa pun.

## pembaca-notifikasi | Pembaca notifikasi (khusus Android)
Fitur ini mati sampai Anda menyalakannya. Sebelum layar izin Android terbuka, aplikasi menjelaskan data yang dibaca dan Anda bisa memilih “Tidak Sekarang”.
- **Yang dibaca:** notifikasi dari aplikasi yang Anda pilih sendiri, misalnya bank dan e-wallet. Pembacaan juga berjalan saat Leosiqra ditutup.
- **Di mana diproses:** di HP Anda. Teks asli notifikasi tidak dikirim ke server.
- **Yang dilewati:** aplikasi yang tidak Anda pilih, serta notifikasi yang dikenali berisi OTP, PIN, atau kode verifikasi. Notifikasi itu diperiksa di HP lalu dibuang, tidak disimpan dan tidak dikirim.
- **Yang diblokir:** aplikasi SMS, telepon, chat, email, dan pembuat kode tidak bisa dipilih, jadi isinya tidak dibaca.
- **Yang masuk ke akun:** jenis, nominal, nama toko atau pihak terkait, nama aplikasi, dan waktu. Hasilnya berupa usulan di Kotak Masuk yang Anda simpan atau tolak.
- **Daftar aplikasi terpasang** hanya ditampilkan di HP supaya Anda bisa memilih, tidak dikirim.
- **Berhenti:** matikan dari Pengaturan Leosiqra atau cabut akses notifikasi di pengaturan Android. Riwayat deteksinya bisa dihapus dari Pusat Privasi.

## pembaca-email | Pembaca email
Fitur ini opsional. Leosiqra **tidak masuk ke kotak masuk Anda** dan tidak meminta akses akun Gmail. Anda membuat alamat khusus, lalu mengatur sendiri email mana yang diteruskan ke sana.
- **Yang disimpan:** judul, nama pengirim, waktu, dan hasil bacanya (jenis, nominal, pihak terkait).
- **Yang tidak disimpan:** isi email. Email yang dikenali berisi OTP, PIN, atau kode dibuang di server sebelum disimpan atau dibaca AI.
- **AI:** kalau formatnya belum dikenal dan izin Pemrosesan AI menyala, teksnya dibaca model AI dengan nomor rekening dan kartu disamarkan. Tanpa izin itu, usulan datang kosong untuk Anda isi.
- **Berhenti:** hapus alamat khusus di Pengaturan, lalu hapus aturan penerusan di Gmail.

## ai | Fitur AI
Asisten chat, catat dengan suara, baca struk, analisis makanan, ilustrasi cerita, dan evaluasi olahraga memakai model AI pihak ketiga lewat OpenRouter. Data **baru dikirim sesudah Anda menyetujui izin Pemrosesan AI**, dan izinnya bisa dicabut kapan saja.
- **Yang dikirim:** pertanyaan, foto, atau suara Anda, ditambah ringkasan data yang relevan (misalnya saldo, transaksi terbaru, kategori, atau data tubuh saat memakai fitur kesehatan).
- **Yang disimpan Leosiqra:** paling banyak 200 pesan chat terakhir dan ingatan asisten yang bisa Anda hapus. Rekaman suara tidak kami simpan.
- **Di sisi penyedia AI:** data dapat disimpan sementara sesuai kebijakan mereka, misalnya untuk keamanan. Kami tidak bisa menjamin praktik internal mereka, jadi jangan mengirim PIN, kata sandi, atau OTP.
- Jawaban AI bisa salah. AI tidak membuat keputusan yang berakibat hukum bagi Anda, dan usulan transaksi tetap menunggu persetujuan Anda.
- Kalau Anda menghubungkan Leosiqra ke Claude, ChatGPT, atau aplikasi AI lain, data yang dibacanya tunduk pada kebijakan aplikasi itu. Hubungannya bisa Anda putus kapan saja.

## dasar | Tujuan dan dasar pemrosesan
| Data | Tujuan | Dasar pemrosesan |
| Akun dan autentikasi | Membuat akun, login, melindungi akun | Pelaksanaan perjanjian; kepentingan sah untuk keamanan |
| Keuangan, pajak, foto, catatan, Usahaku | Menjalankan pencatatan yang Anda minta | Pelaksanaan perjanjian |
| Kesehatan dan tubuh | Menghitung angka dan menyusun saran | Persetujuan khusus |
| Notifikasi Android dan email yang diteruskan | Menyiapkan usulan transaksi | Persetujuan |
| Isi yang dikirim ke AI | Menjawab, membaca struk, menyalin suara | Persetujuan |
| Lokasi dan notifikasi push | Mencatat tempat, mengirim pengingat | Persetujuan lewat izin perangkat |
| Pembayaran | Memeriksa pembayaran, mengaktifkan paket atau LSQ, pembukuan | Pelaksanaan perjanjian; kewajiban hukum |
| Log dan pencegahan penyalahgunaan | Menjaga layanan tetap aman dan memperbaiki galat | Kepentingan sah |
| Statistik kunjungan tanpa cookie | Memperbaiki halaman | Kepentingan sah; bisa dimatikan |

Dasar pemrosesan merujuk pada Pasal 20 UU 27/2022. Persetujuan untuk satu hal tidak berlaku untuk hal lain, dan menolak izin opsional tidak menutup fitur utama.

## pihak-ketiga | Pihak yang ikut memproses data
| Pihak | Untuk apa | Data yang diterima |
| Cloudflare | Server, database, penyimpanan foto, penerimaan email yang diteruskan, statistik tanpa cookie | Data layanan yang disimpan atau melewati server, termasuk bukti pembayaran |
| OpenRouter dan penyedia modelnya, misalnya Google | Fitur AI | Isi yang Anda kirim ke fitur AI dan ringkasan yang relevan |
| Cloudinary | Penyimpanan gambar | Foto profil dan logo |
| Resend | Pengiriman email | Alamat email dan isi email dari kami |
| Google | Login Google, notifikasi push Android | Identitas dasar akun; token perangkat dan isi notifikasi |
| Layanan push browser (Google, Apple, Mozilla, Microsoft) | Notifikasi di browser | Alamat langganan dan isi notifikasi terenkripsi |
| Pengenalan suara bawaan browser atau perangkat | Cadangan saat mencatat dengan suara | Suara Anda, diproses pembuat browser atau perangkat |
| OpenStreetMap | Mencari nama tempat di Peta Belanja | Koordinat atau kata pencarian, tanpa identitas akun |
| Discord dan Telegram | Pemberitahuan internal ke admin | Nama, email yang disamarkan, paket, dan nominal saat Anda mengirim pembayaran; isi masukan yang Anda kirim |

Harga saham, kurs, dan aset kripto diambil dari penyedia data pasar tanpa mengirim identitas Anda. Kami juga dapat menyerahkan data kalau diwajibkan oleh hukum atau perintah instansi yang berwenang, sebatas yang diminta.

## luar-negeri | Pemrosesan di luar Indonesia
Sebagian penyedia di atas memproses data di server di luar Indonesia. Kami membatasi data yang dikirim sesuai fungsinya dan mengenkripsi pengirimannya. Aturan pelaksana UU 27/2022 soal pengiriman data ke luar negeri terus berkembang, dan kami akan menyesuaikan dokumen ini mengikutinya.

## retensi | Berapa lama data disimpan
| Data | Masa simpan |
| Akun dan semua catatan Anda | Selama akun aktif, sampai Anda menghapusnya |
| Chat AI | 200 pesan terakhir, atau sampai Anda menghapusnya |
| Usulan Kotak Masuk yang sudah diputuskan | 90 hari |
| Sesi login | Sampai keluar atau habis masa berlakunya, dibersihkan 7 hari sesudahnya |
| Kode masuk dan tautan reset sandi | 30 hari sesudah kedaluwarsa |
| Data kesehatan | Sampai Anda menghapusnya, mencabut izin, atau menghapus akun |
| Catatan pembayaran yang disetujui | Sampai 10 tahun untuk pembukuan. Sesudah akun dihapus, hanya nominal, paket, dan tanggal tanpa nama dan email |
| Salinan pemulihan database | Terhapus otomatis paling lama 30 hari |

## keamanan | Keamanan
- Koneksi dienkripsi dengan HTTPS dan penyimpanan dienkripsi oleh penyedia server.
- Kata sandi di-hash, sesi memakai cookie yang tidak bisa dibaca skrip, dan verifikasi 2 langkah tersedia.
- Setiap permintaan data diperiksa di server dan hanya membuka data milik akun yang sedang masuk.
- Aplikasi HP bisa dikunci dengan PIN atau biometrik. Data biometrik tetap di perangkat Anda dan tidak kami terima.

Tidak ada sistem yang bebas risiko. Pakai kata sandi yang berbeda dari layanan lain, dan laporkan aktivitas mencurigakan lewat halaman [Kontak](/contact).

## hak | Hak Anda
Menurut UU 27/2022, Anda berhak mendapat informasi, mengakses dan mendapat salinan data, memperbaikinya, menghapusnya, menarik persetujuan, menunda atau membatasi pemrosesan, keberatan atas keputusan otomatis, memindahkan data, serta menggugat dan menerima ganti rugi atas pelanggaran.
- **Lakukan sendiri:** Pengaturan, lalu Privasi & keamanan. Di sana ada sakelar izin, ekspor data, hapus riwayat, dan hapus akun.
- **Minta ke kami:** lewat halaman [Kontak](/contact). Permintaan akses, perbaikan, penarikan persetujuan, dan pembatasan kami tangani paling lambat 3 x 24 jam sejak permintaan lengkap diterima.

Kami perlu memastikan pemohon adalah pemilik akun. Kami tidak akan meminta kata sandi atau OTP.

## hapus-akun | Menghapus akun dan data
- **Web:** Pengaturan, Privasi & keamanan, lalu Hapus akun.
- **Aplikasi:** Profil, Pusat Privasi, lalu Hapus akun.
- **Tidak bisa masuk:** ikuti langkah di halaman [Hapus akun](/delete-account).

Penghapusan berlaku langsung dan tidak bisa dibatalkan. Rincian yang dihapus dan yang tetap disimpan ada di halaman tersebut.

## anak | Anak di bawah 18 tahun
Leosiqra ditujukan untuk orang berusia 18 tahun ke atas. Yang berusia di bawah 18 tahun hanya boleh memakainya dengan izin dan pendampingan orang tua atau wali. Kalau Anda orang tua atau wali dan mengetahui anak Anda membuat akun tanpa izin, hubungi kami supaya akunnya dihapus.

## kebocoran | Kalau terjadi kebocoran data
Kalau pelindungan data gagal, kami memberi tahu Anda dan lembaga yang berwenang secara tertulis paling lambat 3 x 24 jam, sesuai Pasal 46 UU 27/2022. Pemberitahuannya memuat data yang terungkap, kapan dan bagaimana terjadinya, serta upaya penanganannya.

## cookie | Cookie dan statistik
Kami hanya memakai cookie yang diperlukan untuk login, keamanan, dan pilihan bahasa. Statistik kunjungan memakai Cloudflare Web Analytics tanpa cookie. Rinciannya ada di [Kebijakan Cookie](/cookies).

## perubahan | Perubahan kebijakan
Perubahan penting diberitahukan di aplikasi atau lewat email sebelum berlaku. Kalau kami ingin memakai data untuk tujuan baru yang membutuhkan persetujuan, kami akan memintanya lagi.

## hukum | Hukum yang berlaku
Kebijakan ini mengikuti hukum Republik Indonesia, terutama UU 27/2022 tentang Pelindungan Data Pribadi dan PP 71/2019 tentang Penyelenggaraan Sistem dan Transaksi Elektronik.
`,
    en: `
## ringkasan | At a glance
- We **do not sell** your data and show no third-party ads.
- The notification reader, email reader, AI features, and health data are all **optional**. Each has its own permission and its own switch.
- We **do not store** the original text of Android notifications or the body of emails you forward.
- You can export your data, delete history, and delete your account yourself in Settings.

## data | Data we process
- **Account:** name, email, profile photo, username, and a WhatsApp number or address if you enter one. Passwords are stored as a hash, never as plain text. If you sign in with Google, we receive your name, email, and profile photo from Google.
- **Authentication and security:** login sessions, recognised devices, one-time codes, and two-step verification settings.
- **Financial:** accounts and balances, transactions, credit cards, budgets, recurring entries, savings, investments, debts, and valuables you record. We are not connected to your bank account and never ask for a bank PIN or password.
- **Tax:** income, withholding slips, and settings you enter in the Tax Center to calculate estimates.
- **Photos and documents:** receipts, transaction attachments, item photos, and payment proofs you upload.
- **Location:** only if you use the Spending Map and allow it, to record where a transaction happened.
- **Health and body:** only if you use the health, meals, or workout features. See [Specific personal data](#data-spesifik).
- **Personal notes:** daily stories, focus sessions, canvases, and other notes you write.
- **Business:** business details, products, customers, orders, and team members you enter.
- **Payments to Leosiqra:** plan, amount, transfer proof, and review status. We never receive your card number.
- **Activity and device:** device or browser type, login time, notification subscriptions, error records, and first visit source (such as a campaign name). IP addresses are processed by the server to prevent abuse.

If you enter data about other people, such as customers or friends, make sure you are allowed to use it.

## data-spesifik | Specific personal data
Personal financial data and health data are specific personal data under Article 4 of Law 27/2022, so we handle them more strictly.
- **Health data** (weight, height, waist, conditions you select, check results, policies, meals, workouts) is stored only after you give a separate permission. If you withdraw it, the stored health data is deleted.
- Health figures and suggestions in Leosiqra are not a diagnosis and do not replace medical professionals.
- Health data is not used for advertising or for any eligibility assessment.

## pembaca-notifikasi | Notification reader (Android only)
This feature is off until you turn it on. Before the Android permission screen opens, the app explains what is read, and you can choose “Not Now”.
- **What is read:** notifications from the apps you choose, such as banks and e-wallets. Reading also runs while Leosiqra is closed.
- **Where it is processed:** on your phone. The original text is never sent to our server.
- **What is skipped:** apps you did not choose, and notifications recognised as containing an OTP, PIN, or verification code. Those are checked on your phone and discarded, never stored or sent.
- **What is blocked:** SMS, phone, chat, email, and code generator apps cannot be chosen, so their content is not read.
- **What reaches your account:** type, amount, shop or counterparty name, app name, and time. The result is a suggestion in your Inbox that you save or reject.
- **The list of installed apps** is shown on your phone so you can choose, and is never sent.
- **Stopping:** turn it off in Leosiqra Settings or remove notification access in Android settings. Detection history can be deleted from the Privacy Center.

## pembaca-email | Email reader
This feature is optional. Leosiqra **does not sign in to your mailbox** and does not ask for Gmail account access. You create a dedicated address, then decide yourself which emails are forwarded to it.
- **What is stored:** subject, sender name, time, and the result (type, amount, counterparty).
- **What is not stored:** the email body. Emails recognised as containing an OTP, PIN, or code are discarded on our server before anything is stored or read by AI.
- **AI:** if the format is not recognised and AI processing is allowed, an AI model reads the text with account and card numbers masked. Without that permission, the suggestion arrives blank for you to fill in.
- **Stopping:** delete the dedicated address in Settings, then remove the forwarding rule in Gmail.

## ai | AI features
Chat, voice entry, receipt scanning, meal analysis, story illustrations, and workout reviews use third-party AI models through OpenRouter. Data is sent **only after you allow AI processing**, and you can withdraw that at any time.
- **What is sent:** your question, photo, or voice, plus a relevant summary of your data (such as balances, recent transactions, categories, or body data when you use a health feature).
- **What Leosiqra stores:** at most your last 200 chat messages and an assistant memory you can delete. We do not store voice recordings.
- **At the AI provider:** data may be kept temporarily under their policies, for example for safety. We cannot guarantee their internal practices, so never send a PIN, password, or OTP.
- AI answers can be wrong. AI does not make decisions with legal effect on you, and transaction suggestions always wait for your approval.
- If you connect Leosiqra to Claude, ChatGPT, or another AI app, the data it reads is subject to that app's policy. You can disconnect it at any time.

## dasar | Purposes and legal bases
| Data | Purpose | Legal basis |
| Account and authentication | Creating accounts, signing in, protecting accounts | Performance of the agreement; legitimate interest in security |
| Financial, tax, photos, notes, business | Running the record keeping you ask for | Performance of the agreement |
| Health and body | Calculating figures and preparing suggestions | Separate consent |
| Android notifications and forwarded email | Preparing transaction suggestions | Consent |
| Content sent to AI | Answering, reading receipts, transcribing voice | Consent |
| Location and push notifications | Recording places, sending reminders | Consent through device permission |
| Payments | Checking payments, activating plans or LSQ, bookkeeping | Performance of the agreement; legal obligation |
| Logs and abuse prevention | Keeping the service secure and fixing errors | Legitimate interest |
| Cookieless visit statistics | Improving pages | Legitimate interest; can be turned off |

These bases refer to Article 20 of Law 27/2022. Consent for one purpose never covers another, and refusing an optional permission does not close the main features.

## pihak-ketiga | Who else processes data
| Party | For | Data received |
| Cloudflare | Servers, database, photo storage, receiving forwarded email, cookieless statistics | Service data stored on or passing through the server, including payment proofs |
| OpenRouter and its model providers, such as Google | AI features | What you send to AI features and the relevant summary |
| Cloudinary | Image storage | Profile photos and logos |
| Resend | Sending email | Your email address and the content of our emails |
| Google | Google sign-in, Android push | Basic account identity; device token and notification content |
| Browser push services (Google, Apple, Mozilla, Microsoft) | Browser notifications | Subscription address and encrypted notification content |
| Speech recognition built into your browser or device | Fallback for voice entry | Your voice, processed by the browser or device maker |
| OpenStreetMap | Finding place names in the Spending Map | Coordinates or search words, without account identity |
| Discord and Telegram | Internal alerts to our admin | Name, masked email, plan, and amount when you submit a payment; the content of feedback you send |

Stock prices, exchange rates, and crypto prices come from market data providers without sending your identity. We may also disclose data when required by law or by an order from a competent authority, limited to what is requested.

## luar-negeri | Processing outside Indonesia
Some of the providers above process data on servers outside Indonesia. We limit what is sent to what each function needs and encrypt it in transit. The implementing rules of Law 27/2022 on cross-border transfers are still developing, and we will adjust this document accordingly.

## retensi | How long data is kept
| Data | Retention |
| Your account and all records | While the account is active, until you delete them |
| AI chat | Last 200 messages, or until you delete them |
| Inbox suggestions already decided | 90 days |
| Login sessions | Until you sign out or they expire, cleaned up 7 days later |
| Login codes and password reset links | 30 days after they expire |
| Health data | Until you delete it, withdraw permission, or delete your account |
| Approved payment records | Up to 10 years for bookkeeping. After account deletion, only the amount, plan, and dates, without name or email |
| Database recovery copies | Deleted automatically within 30 days |

## keamanan | Security
- Connections are encrypted with HTTPS and storage is encrypted by the server provider.
- Passwords are hashed, sessions use cookies that scripts cannot read, and two-step verification is available.
- Every data request is checked on the server and only opens data that belongs to the signed-in account.
- The mobile app can be locked with a PIN or biometrics. Biometric data stays on your device and never reaches us.

No system is free of risk. Use a password you do not use elsewhere, and report suspicious activity through the [Contact](/contact) page.

## hak | Your rights
Under Law 27/2022 you have the right to be informed, to access and obtain a copy of your data, to correct it, to delete it, to withdraw consent, to suspend or restrict processing, to object to automated decisions, to move your data, and to sue and receive compensation for violations.
- **Do it yourself:** Settings, then Privacy & security. You will find permission switches, data export, history deletion, and account deletion there.
- **Ask us:** through the [Contact](/contact) page. We handle requests for access, correction, withdrawal of consent, and restriction within 3 x 24 hours of receiving a complete request.

We need to confirm that the requester owns the account. We will never ask for your password or an OTP.

## hapus-akun | Deleting your account and data
- **Web:** Settings, Privacy & security, then Delete account.
- **App:** Profile, Privacy Center, then Delete account.
- **Cannot sign in:** follow the steps on the [Delete account](/delete-account) page.

Deletion takes effect immediately and cannot be undone. That page lists what is deleted and what is kept.

## anak | Children under 18
Leosiqra is intended for people aged 18 and over. Anyone under 18 may use it only with the permission and supervision of a parent or guardian. If you are a parent or guardian and learn that your child created an account without permission, contact us so we can delete it.

## kebocoran | If a data breach happens
If data protection fails, we notify you and the competent authority in writing within 3 x 24 hours, as required by Article 46 of Law 27/2022. The notice covers the data exposed, when and how it happened, and how it is being handled.

## cookie | Cookies and statistics
We only use cookies needed for signing in, security, and your language choice. Visit statistics use Cloudflare Web Analytics without cookies. Details are in the [Cookie Policy](/cookies).

## perubahan | Changes to this policy
We announce important changes in the app or by email before they take effect. If we want to use data for a new purpose that needs consent, we will ask again.

## hukum | Governing law
This policy follows the law of the Republic of Indonesia, mainly Law 27/2022 on Personal Data Protection and Government Regulation 71/2019 on Electronic Systems and Transactions. If the two language versions differ, the Indonesian version prevails.
`,
  },
};
