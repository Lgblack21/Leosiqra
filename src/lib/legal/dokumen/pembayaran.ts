import type { Dokumen } from './tipe';

export const PEMBAYARAN: Dokumen = {
  path: '/payment-policy',
  judul: { id: 'Kebijakan Pembayaran', en: 'Payment Policy' },
  intro: {
    id: 'Cara membayar paket langganan dan LSQ di leosiqra.com, bagaimana pembayaran diperiksa, dan apa yang dilakukan kalau ada masalah.',
    en: 'How to pay for plans and LSQ on leosiqra.com, how payments are checked, and what to do when something goes wrong.',
  },
  isi: {
    id: `
## cara | Metode pembayaran
Pembayaran dilakukan di website dengan transfer bank atau QRIS ke rekening yang tampil di halaman pembayaran. Pastikan nama penerima sama dengan yang tertulis di halaman itu. Kami tidak meminta pembayaran lewat pesan pribadi, dan tidak pernah meminta PIN, OTP, atau nomor kartu.

## harga | Harga
- Harga dalam rupiah ditampilkan sebelum Anda membayar, termasuk masa aktif dan bonus LSQ kalau ada.
- Bank atau e-wallet Anda bisa mengenakan biaya transfer sendiri.
- Langganan dibayar di muka untuk masa yang dipilih dan tidak diperpanjang otomatis.
- Perubahan harga tidak mengubah paket yang sudah Anda bayar.

## lsq | Pembelian LSQ
LSQ dibeli dengan harga tetap 1 LSQ = Rp1 lewat paket isi saldo yang tampil di halaman pembayaran. Saldo bertambah sesudah pembayarannya disetujui. Aturan pemakaiannya ada di [Kebijakan LSQ](/lsq-policy).

## konfirmasi | Pemeriksaan pembayaran
1. Pilih paket, lalu bayar sesuai nominal yang tampil.
2. Unggah bukti pembayaran di halaman yang sama.
3. Admin mencocokkan bukti dengan uang yang masuk, paling lambat 1 x 24 jam.
4. Kalau cocok, paket atau LSQ aktif. Harga dan isi paket dihitung di server, bukan dari layar Anda.

Status **menunggu**, **disetujui**, atau **ditolak** bisa dilihat di halaman pembayaran.

## bukti | Bukti transaksi
Simpan bukti dari bank atau e-wallet Anda sampai paket aktif. Kalau membutuhkan tanda terima, minta lewat billing@leosiqra.com dengan menyebut email akun, tanggal, dan nominal.

## masalah | Kalau ada masalah
- **Gagal:** kalau uang tidak terpotong, ulangi pembayarannya. Kalau uang terpotong tapi belum sampai, simpan buktinya dan hubungi kami.
- **Menunggu lebih dari 1 x 24 jam:** kirim email akun, waktu, nominal, dan bukti ke billing@leosiqra.com.
- **Dibayar dua kali atau nominal salah:** kelebihannya bisa dikembalikan atau, kalau Anda setuju, dijadikan masa aktif. Lihat [Kebijakan Refund](/refund-policy).
- **Pembayaran tanpa izin Anda:** hubungi bank atau e-wallet Anda secepatnya, lalu laporkan ke kami supaya paket atau LSQ terkait ditahan selama diperiksa.
- **Ditolak:** alasannya bisa ditanyakan. Bukti yang asli bisa dikirim ulang.

## aplikasi | Pembelian lewat aplikasi toko
Aplikasi yang dipasang dari Google Play atau App Store tidak menjual paket atau LSQ. Kalau kelak ada pembelian lewat toko aplikasi, prosesnya mengikuti sistem pembayaran toko itu dan ketentuannya ditambahkan di sini.

## keluhan | Keluhan pembayaran
Kirim keluhan ke billing@leosiqra.com atau lihat langkah lengkapnya di halaman [Kontak](/contact#pengaduan).
`,
    en: `
## cara | Payment methods
Payments are made on the website by bank transfer or QRIS to the account shown on the payment page. Check that the recipient name matches the one on that page. We do not request payment through private messages and never ask for a PIN, OTP, or card number.

## harga | Prices
- Prices in rupiah are shown before you pay, including the duration and any LSQ bonus.
- Your bank or e-wallet may charge its own transfer fee.
- Subscriptions are paid in advance for the period you choose and do not renew automatically.
- Price changes do not affect a plan you have already paid for.

## lsq | Buying LSQ
LSQ is sold at a fixed price of 1 LSQ = Rp1 in the top-up packages shown on the payment page. Your balance increases once the payment is approved. The rules for using it are in the [LSQ Policy](/lsq-policy).

## konfirmasi | How payments are checked
1. Choose a package and pay the amount shown.
2. Upload your payment proof on the same page.
3. An admin matches the proof with the money received, within 24 hours.
4. If it matches, the plan or LSQ is activated. Prices and plan contents are calculated on the server, not taken from your screen.

The status **waiting**, **approved**, or **rejected** is shown on the payment page.

## bukti | Proof of transaction
Keep the proof from your bank or e-wallet until your plan is active. If you need a receipt, ask billing@leosiqra.com and include your account email, date, and amount.

## masalah | If something goes wrong
- **Failed:** if no money was taken, try again. If money was taken but has not arrived, keep the proof and contact us.
- **Waiting more than 24 hours:** send your account email, time, amount, and proof to billing@leosiqra.com.
- **Paid twice or wrong amount:** the excess can be returned or, if you agree, turned into extra time. See the [Refund Policy](/refund-policy).
- **Payment you did not authorise:** contact your bank or e-wallet right away, then tell us so the related plan or LSQ can be held while we check.
- **Rejected:** you can ask for the reason and send genuine proof again.

## aplikasi | Purchases in store apps
Apps installed from Google Play or the App Store do not sell plans or LSQ. If store purchases are added later, they will follow that store's payment system and the terms will be added here.

## keluhan | Payment complaints
Send complaints to billing@leosiqra.com or see the full steps on the [Contact](/contact#pengaduan) page.
`,
  },
};

export const REFUND: Dokumen = {
  path: '/refund-policy',
  judul: { id: 'Kebijakan Refund', en: 'Refund Policy' },
  intro: {
    id: 'Kapan uang Anda bisa kembali, cara memintanya, dan berapa lama prosesnya. Kebijakan ini tidak mengurangi hak Anda menurut hukum perlindungan konsumen Indonesia.',
    en: 'When you can get your money back, how to ask, and how long it takes. This policy does not reduce your rights under Indonesian consumer protection law.',
  },
  isi: {
    id: `
## bisa | Keadaan yang bisa direfund
| Keadaan | Penyelesaian |
| Dibayar dua kali | Pembayaran kedua dikembalikan penuh |
| Nominal lebih dari harga | Selisihnya dikembalikan |
| Dibatalkan sebelum disetujui admin | Dikembalikan penuh |
| Sudah dibayar tapi paket atau LSQ tidak aktif | Diaktifkan, atau dikembalikan penuh kalau Anda memilih itu |
| Fitur berbayar tidak sesuai penjelasan atau tidak bisa dipakai karena kesalahan kami | Diperbaiki, masa aktif ditambah, atau dikembalikan sebanding dengan masa yang tidak terpakai |
| Layanan terganggu lama karena kesalahan kami | Masa aktif ditambah atau dikembalikan sebanding dengan lamanya gangguan |
| Pembayaran tanpa izin pemilik rekening | Diperiksa bersama bukti dari bank, lalu dikembalikan kalau terbukti |
| Fitur berbayar kami hentikan | Pengganti yang setara atau refund sisa masa aktif |

## berubah | Berubah pikiran
Kalau paket sudah aktif dan Anda berubah pikiran, permintaan tetap kami baca. Kami mempertimbangkan berapa lama sejak aktif dan seberapa banyak fitur berbayar sudah dipakai. Alasan keputusannya kami jelaskan. Tidak memperpanjang paket selalu bisa dan tidak dikenai biaya.

## lsq | Masalah LSQ
- LSQ terpotong tapi fiturnya gagal: LSQ dikembalikan ke saldo.
- LSQ dibeli dua kali, nominal keliru, atau tidak masuk: ditangani seperti tabel di atas.
- LSQ yang dibeli dan belum dipakai: pembatalan pembeliannya bisa diajukan dan diperiksa satu per satu. Yang dikembalikan adalah pembayaran aslinya. Ini bukan penukaran LSQ menjadi uang.
- LSQ dari hadiah atau bonus tidak punya nilai pembelian, jadi tidak bisa direfund.

## cara | Cara mengajukan
1. Kirim email ke billing@leosiqra.com dari alamat email akun Anda.
2. Sebutkan tanggal, nominal, paket, masalahnya, dan lampirkan bukti pembayaran.
3. Sebutkan rekening atau e-wallet tujuan atas nama pembayar.

Jangan pernah mengirim PIN, OTP, atau kata sandi.

## waktu | Lama proses
| Tahap | Paling lambat |
| Konfirmasi permintaan diterima | 2 hari kerja |
| Hasil pemeriksaan | 7 hari kerja sejak data lengkap |
| Uang dikirim kalau disetujui | 7 hari kerja sesudah keputusan |

Waktu sampainya uang juga bergantung pada bank atau e-wallet Anda. Kalau butuh waktu lebih lama, kami memberi tahu alasannya sebelum batas itu lewat.

## akibat | Sesudah refund
Paket atau LSQ yang direfund dicabut sesuai jumlah yang dikembalikan, termasuk bonusnya. Catatan keuangan Anda tidak dihapus.

## hapus-akun | Refund dan hapus akun
Selesaikan permintaan refund sebelum menghapus akun, karena data untuk memeriksanya ikut terhapus. Kalau telanjur, kirim bukti pembayaran Anda dan kami tetap akan memeriksanya.

## toko | Pembelian lewat toko aplikasi
Saat ini tidak ada penjualan lewat Google Play atau App Store. Kalau kelak ada, refund-nya mengikuti proses toko tersebut.

## keberatan | Kalau tidak setuju dengan hasilnya
Balas email keputusan untuk meminta pemeriksaan ulang. Anda juga bebas mengadu ke instansi yang tercantum di halaman [Kontak](/contact#instansi) atau menempuh jalur hukum lain.
`,
    en: `
## bisa | When a refund applies
| Situation | Resolution |
| Paid twice | The second payment is refunded in full |
| Paid more than the price | The difference is refunded |
| Cancelled before admin approval | Refunded in full |
| Paid, but the plan or LSQ was not activated | Activated, or refunded in full if you prefer |
| A paid feature does not match its description or cannot be used because of our fault | Fixed, extra time added, or refunded in proportion to the unused period |
| Long outage caused by us | Extra time added or refunded in proportion to the outage |
| Payment not authorised by the account holder | Checked together with proof from the bank, then refunded if confirmed |
| We discontinue a paid feature | An equivalent replacement or a refund for the remaining period |

## berubah | Changing your mind
If your plan is already active and you change your mind, we still review your request. We consider how long it has been active and how much of the paid features you have used, and we explain our decision. You can always choose not to renew, at no cost.

## lsq | LSQ problems
- LSQ was charged but the feature failed: the LSQ is returned to your balance.
- LSQ bought twice, wrong amount, or not credited: handled as in the table above.
- LSQ you bought and have not used: you can ask to cancel the purchase, reviewed case by case. What is returned is the original payment. This is not an exchange of LSQ for money.
- LSQ from rewards or bonuses has no purchase value and cannot be refunded.

## cara | How to request
1. Email billing@leosiqra.com from your account email address.
2. State the date, amount, plan, and problem, and attach your payment proof.
3. State the destination bank account or e-wallet in the payer's name.

Never send a PIN, OTP, or password.

## waktu | How long it takes
| Step | At the latest |
| Confirmation that we received your request | 2 working days |
| Result of the review | 7 working days after the data is complete |
| Money sent if approved | 7 working days after the decision |

When the money arrives also depends on your bank or e-wallet. If we need longer, we tell you why before the deadline passes.

## akibat | After a refund
The refunded plan or LSQ is removed according to the amount returned, including its bonus. Your financial records are not deleted.

## hapus-akun | Refunds and account deletion
Finish your refund request before deleting your account, because the data needed to check it is deleted too. If you have already deleted it, send us your payment proof and we will still look into it.

## toko | Store purchases
There are currently no sales through Google Play or the App Store. If that changes, refunds will follow that store's process.

## keberatan | If you disagree with the result
Reply to the decision email to ask for another review. You are also free to complain to the agency listed on the [Contact](/contact#instansi) page or use other legal routes.
`,
  },
};

export const LSQ_POLICY: Dokumen = {
  path: '/lsq-policy',
  judul: { id: 'Kebijakan LSQ', en: 'LSQ Policy' },
  intro: {
    id: 'Leosiqra Coin (LSQ) adalah saldo digital tertutup untuk membuka fitur di dalam Leosiqra. Halaman ini menjelaskan cara mendapat, memakai, dan melaporkan masalahnya.',
    en: 'Leosiqra Coin (LSQ) is a closed digital balance used to unlock features inside Leosiqra. This page explains how to get it, use it, and report problems.',
  },
  isi: {
    id: `
## bukan | Apa itu LSQ
LSQ adalah hak memakai fitur digital Leosiqra. LSQ **bukan** mata uang, uang elektronik, aset kripto, saham, atau investasi, dan tidak menjanjikan keuntungan. Nilainya tetap dan tidak diperdagangkan.
- Tidak bisa dicairkan menjadi uang.
- Tidak bisa dikirim ke pengguna lain.
- Tidak bisa dipakai di luar Leosiqra.

## dapat | Cara mendapat
- **Membeli** di website lewat paket isi saldo, dengan harga tetap 1 LSQ = Rp1.
- **Bonus langganan** yang jumlahnya tampil sebelum Anda membayar.
- **Hadiah** seperti bonus pendaftaran, referral, dan catatan rutin. Syarat dan jumlah terbarunya tampil di halaman Leosiqra Coin.

## pakai | Cara memakai
LSQ bisa ditukar dengan masa langganan dan dipakai untuk fitur tertentu, misalnya ilustrasi AI atau analisis tambahan. Harganya selalu tampil sebelum LSQ dipotong. Pemotongan yang sudah berhasil tidak dibatalkan kecuali fiturnya gagal.

## saldo | Saldo dan riwayat
Setiap penambahan dan pemakaian dicatat di server dengan jenis, jumlah, dan waktunya. Saldo adalah jumlah dari catatan itu, dan setiap transaksi diberi penanda unik supaya tidak dihitung dua kali. Riwayat terbaru bisa dilihat di Pengaturan, Leosiqra Coin.

## berlaku | Masa berlaku
LSQ tidak kedaluwarsa selama akun Anda ada. Kalau aturan ini berubah, kami memberi tahu paling lambat 30 hari sebelumnya dan perubahannya tidak berlaku mundur.

## salah | Salah potong atau salah tambah
Laporkan ke billing@leosiqra.com dengan waktu dan jumlahnya. Kalau LSQ terpotong karena gangguan, jumlahnya dikembalikan. Kalau LSQ masuk karena kesalahan sistem, kami mengoreksinya dengan catatan yang terlihat di riwayat.

## refund | Refund
Pembelian LSQ yang bermasalah ditangani sesuai [Kebijakan Refund](/refund-policy#lsq). Refund mengembalikan pembayaran asli, bukan menukar LSQ menjadi uang.

## tutup | Kalau akun ditutup
Sisa LSQ hilang saat akun dihapus. Pakai dulu saldonya, atau ajukan pembatalan pembelian yang belum terpakai sebelum menghapus akun. Kalau kami yang menutup layanan, pembelian LSQ yang belum terpakai akan diselesaikan sesuai hukum yang berlaku.

## curang | Penyalahgunaan
LSQ yang didapat dari akun ganda, bukti palsu, atau celah sistem bisa dibatalkan. Kami memberi tahu alasannya dan Anda bisa mengajukan keberatan lewat halaman [Kontak](/contact).
`,
    en: `
## bukan | What LSQ is
LSQ is a right to use digital features of Leosiqra. It is **not** a currency, electronic money, crypto asset, share, or investment, and it promises no profit. Its value is fixed and it is not traded.
- It cannot be cashed out.
- It cannot be sent to other users.
- It cannot be used outside Leosiqra.

## dapat | How to get it
- **Buy it** on the website in top-up packages at a fixed price of 1 LSQ = Rp1.
- **Subscription bonus**, with the amount shown before you pay.
- **Rewards** such as sign-up, referral, and regular logging bonuses. The current conditions and amounts are shown on the Leosiqra Coin page.

## pakai | How to use it
LSQ can be exchanged for subscription time and used for certain features, such as AI illustrations or extra analyses. The price is always shown before LSQ is charged. A completed charge is not reversed unless the feature failed.

## saldo | Balance and history
Every credit and charge is recorded on the server with its type, amount, and time. Your balance is the sum of those records, and each transaction has a unique marker so it is never counted twice. Recent history is in Settings, Leosiqra Coin.

## berlaku | Expiry
LSQ does not expire while your account exists. If this rule changes, we give at least 30 days' notice and the change does not apply retroactively.

## salah | Wrong charges or credits
Report them to billing@leosiqra.com with the time and amount. If LSQ was charged because of a fault, it is returned. If LSQ was credited by a system error, we correct it with an entry you can see in your history.

## refund | Refunds
Problems with LSQ purchases are handled under the [Refund Policy](/refund-policy#lsq). A refund returns the original payment. It does not exchange LSQ for money.

## tutup | If your account is closed
Any remaining LSQ is lost when the account is deleted. Use your balance first, or ask to cancel an unused purchase before deleting your account. If we close the service, unused LSQ purchases will be settled under applicable law.

## curang | Abuse
LSQ obtained through duplicate accounts, fake proof, or system loopholes may be cancelled. We tell you why, and you can object through the [Contact](/contact) page.
`,
  },
};
