import type { Dokumen } from './tipe';

export const HAPUS_AKUN: Dokumen = {
  path: '/delete-account',
  judul: { id: 'Hapus Akun Leosiqra', en: 'Delete Your Leosiqra Account' },
  intro: {
    id: 'Anda bisa menghapus akun Leosiqra dan datanya sendiri, dari website maupun aplikasi. Penghapusan langsung berlaku dan tidak bisa dibatalkan.',
    en: 'You can delete your Leosiqra account and its data yourself, from the website or the app. Deletion takes effect immediately and cannot be undone.',
  },
  isi: {
    id: `
## langkah | Langkah menghapus akun
1. Masuk ke akun Anda.
2. **Website:** buka Pengaturan, Privasi & keamanan, lalu Hapus akun. **Aplikasi:** buka Profil, Pusat Privasi, lalu Hapus akun.
3. Buktikan bahwa akun itu milik Anda dengan kata sandi. Akun Google memakai sesi login yang masih aktif.
4. Ketik HAPUS AKUN, lalu konfirmasi.
5. Simpan nomor acuan yang muncul. Konfirmasinya juga dikirim ke email Anda.

Perlu salinannya? Pakai Ekspor data sebelum menghapus. Kalau hanya ingin mengosongkan catatan tanpa menghapus akun, pakai Atur ulang data.

## tidak-bisa-masuk | Kalau tidak bisa masuk
Coba [reset kata sandi](/auth/forgot-password) dulu. Kalau tetap tidak bisa, kirim email ke support@leosiqra.com dari alamat email akun dengan subjek “Hapus akun”. Kami memastikan kepemilikannya lewat email itu, lalu mengirim nomor acuan sesudah selesai. Kami tidak meminta kata sandi, OTP, atau foto KTP.

Permintaan yang lengkap kami tangani paling lambat 3 x 24 jam. Untuk menanyakan statusnya, balas email yang sama.

## dihapus | Yang dihapus
- Profil, email, kata sandi, sesi login, dan perangkat yang dikenali.
- Semua catatan keuangan, pajak, kesehatan, cerita, kanvas, dan data Usahaku.
- Foto, lampiran, dan bukti pembayaran yang tersimpan di folder akun Anda, termasuk di penyedia penyimpanan gambar.
- Riwayat chat AI, ingatan asisten, serta usulan dari notifikasi dan email.
- Alamat khusus penerima email bank dan hubungan ke aplikasi lain.
- Sisa langganan dan LSQ. Selesaikan [refund](/refund-policy) lebih dulu kalau ada.

## disimpan | Yang tetap disimpan
| Data | Alasan | Masa simpan |
| Nominal, paket, dan tanggal pembayaran yang disetujui, tanpa nama dan email | Pembukuan | Sampai 10 tahun |
| Nomor acuan dan waktu penghapusan, tanpa nama dan email | Bukti bahwa permintaan sudah dijalankan | Selama diperlukan sebagai bukti |
| Salinan pemulihan database | Pemulihan kalau server rusak | Terhapus otomatis paling lama 30 hari |

Gambar lama yang diunggah sebelum foto disimpan per akun mungkin perlu dihapus manual. Kalau Anda pernah mengunggah foto dan ingin memastikannya, sebutkan nomor acuan Anda lewat email.

## pihak-lain | Data di layanan lain
Menghapus akun tidak menghapus data yang sudah Anda ekspor, email yang sudah terkirim ke kotak masuk Anda, aturan penerusan di Gmail, atau riwayat di Claude dan ChatGPT kalau pernah Anda hubungkan. Hapus dari layanan tersebut. Untuk fitur AI, penyedia model dapat menyimpan data sementara sesuai kebijakannya.
`,
    en: `
## langkah | Steps to delete your account
1. Sign in to your account.
2. **Website:** open Settings, Privacy & security, then Delete account. **App:** open Profile, Privacy Center, then Delete account.
3. Confirm the account is yours with your password. Google accounts use the active login session.
4. Type HAPUS AKUN (“delete account”), then confirm.
5. Keep the reference number shown. We also email you a confirmation.

Need a copy? Export your data before deleting. If you only want to clear your records without deleting the account, use Reset data.

## tidak-bisa-masuk | If you cannot sign in
Try to [reset your password](/auth/forgot-password) first. If that does not work, email support@leosiqra.com from your account email address with the subject “Delete account”. We confirm ownership through that email and send a reference number when it is done. We do not ask for your password, an OTP, or an ID card photo.

We handle complete requests within 3 x 24 hours. To ask about the status, reply to the same email.

## dihapus | What is deleted
- Profile, email, password, login sessions, and recognised devices.
- All financial, tax, health, story, canvas, and business records.
- Photos, attachments, and payment proofs stored in your account folder, including at the image storage provider.
- AI chat history, assistant memory, and suggestions from notifications and email.
- Your dedicated bank email address and links to other apps.
- Any remaining subscription and LSQ. Settle [refunds](/refund-policy) first if needed.

## disimpan | What is kept
| Data | Reason | Retention |
| Amount, plan, and dates of approved payments, without name or email | Bookkeeping | Up to 10 years |
| Reference number and time of deletion, without name or email | Proof that the request was carried out | As long as needed as proof |
| Database recovery copies | Recovery if a server fails | Deleted automatically within 30 days |

Old images uploaded before photos were stored per account may need to be deleted manually. If you uploaded photos and want to be sure, email us your reference number.

## pihak-lain | Data in other services
Deleting your account does not delete data you exported, emails already in your mailbox, forwarding rules in Gmail, or history in Claude and ChatGPT if you connected them. Delete it in those services. For AI features, the model provider may keep data temporarily under its own policy.
`,
  },
};

export const KONTAK: Dokumen = {
  path: '/contact',
  judul: { id: 'Kontak & Pengaduan', en: 'Contact & Complaints' },
  intro: {
    id: 'Cara menghubungi pengelola Leosiqra, mengajukan keluhan, dan meminta akses atau penghapusan data.',
    en: 'How to reach the operator of Leosiqra, make a complaint, and request access to or deletion of your data.',
  },
  isi: {
    id: `
## alamat | Alamat email
| Keperluan | Email |
| Bantuan pemakaian dan akun | support@leosiqra.com |
| Pembayaran, langganan, refund, LSQ | billing@leosiqra.com |
| Privasi dan data pribadi | {emailPrivasi} |
| Pertanyaan umum | info@leosiqra.com |

Mau lewat WhatsApp atau mencari jawaban cepat? Buka [Hubungi Kami](/hubungi-kami).

## pengaduan | Cara mengajukan keluhan
1. Kirim email ke alamat yang sesuai, sebaiknya dari email akun Anda.
2. Jelaskan masalahnya, kapan terjadi, dan penyelesaian yang Anda harapkan. Lampirkan tangkapan layar atau bukti kalau ada.
3. Kami mengonfirmasi penerimaannya paling lambat 2 hari kerja.
4. Kami memberi hasil atau perkembangan paling lambat 7 hari kerja sesudah data lengkap.

Jangan mengirim kata sandi, PIN, atau OTP. Tutupi nomor rekening dan data orang lain yang tidak perlu.

## data | Meminta akses atau perbaikan data
Sebagian besar data bisa Anda lihat, ubah, dan ekspor sendiri dari Pengaturan. Untuk yang lain, kirim email ke {emailPrivasi} dari alamat email akun dengan subjek “Permintaan data pribadi”, lalu sebutkan apakah Anda ingin mengakses, memperbaiki, membatasi, atau menarik persetujuan. Kami menanganinya paling lambat 3 x 24 jam sejak permintaan lengkap diterima.

## hapus | Meminta penghapusan
Cara tercepat adalah menghapus sendiri lewat langkah di [Hapus akun](/delete-account). Kalau tidak bisa masuk, langkah penggantinya juga ada di halaman itu.

## keamanan | Melaporkan masalah keamanan
Kirim penjelasan ke support@leosiqra.com dengan subjek “Keamanan”. Jangan membuka data orang lain atau menyebarkan celahnya sebelum diperbaiki.

## instansi | Kalau belum selesai
Anda bisa mengadu ke Direktorat Jenderal Perlindungan Konsumen dan Tertib Niaga, Kementerian Perdagangan:
- WhatsApp 0853-1111-1010
- Email pengaduan.konsumen@kemendag.go.id
- Telepon (021) 3441839
- [simpktn.kemendag.go.id](https://simpktn.kemendag.go.id/)

Anda juga bisa menempuh BPSK atau pengadilan yang berwenang.
`,
    en: `
## alamat | Email addresses
| For | Email |
| Help with the app and your account | support@leosiqra.com |
| Payments, subscriptions, refunds, LSQ | billing@leosiqra.com |
| Privacy and personal data | {emailPrivasi} |
| General questions | info@leosiqra.com |

Prefer WhatsApp or a quick answer? Open [Contact us](/hubungi-kami).

## pengaduan | How to make a complaint
1. Email the matching address, preferably from your account email.
2. Explain the problem, when it happened, and the outcome you want. Attach screenshots or proof if you have them.
3. We confirm receipt within 2 working days.
4. We give a result or an update within 7 working days after the information is complete.

Do not send passwords, PINs, or OTPs. Cover account numbers and other people's data that we do not need.

## data | Requesting access or correction
You can view, change, and export most data yourself in Settings. For anything else, email {emailPrivasi} from your account email address with the subject “Personal data request” and say whether you want to access, correct, restrict, or withdraw consent. We handle it within 3 x 24 hours of receiving a complete request.

## hapus | Requesting deletion
The fastest way is to delete it yourself with the steps in [Delete account](/delete-account). If you cannot sign in, that page also has the alternative steps.

## keamanan | Reporting a security problem
Send a description to support@leosiqra.com with the subject “Security”. Please do not open other people's data or share the issue before it is fixed.

## instansi | If it is not resolved
You can complain to the Directorate General of Consumer Protection and Trade Compliance, Ministry of Trade of Indonesia:
- WhatsApp 0853-1111-1010
- Email pengaduan.konsumen@kemendag.go.id
- Phone (021) 3441839
- [simpktn.kemendag.go.id](https://simpktn.kemendag.go.id/)

You can also go to the Consumer Dispute Settlement Agency (BPSK) or a competent court.
`,
  },
};
