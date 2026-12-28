import type { Dokumen } from './tipe';

export const COOKIE: Dokumen = {
  path: '/cookies',
  judul: { id: 'Kebijakan Cookie', en: 'Cookie Policy' },
  intro: {
    id: 'Leosiqra hanya memakai cookie yang diperlukan untuk login, keamanan, dan pilihan bahasa. Tidak ada cookie iklan atau pelacak lintas situs.',
    en: 'Leosiqra only uses cookies needed for signing in, security, and your language choice. There are no advertising or cross-site tracking cookies.',
  },
  isi: {
    id: `
## daftar | Cookie yang dipakai
| Nama | Fungsi | Masa berlaku |
| leosiqra_session | Menjaga Anda tetap masuk | 30 hari di website; lebih lama di aplikasi terpasang, sampai Anda keluar |
| leosiqra_session_role | Mengarahkan ke tampilan yang sesuai dengan jenis akun | Sama dengan sesi login |
| Cookie pengenal perangkat | Mengenali perangkat yang pernah dipakai masuk supaya login baru bisa diperiksa | 365 hari |
| leosiqra_kode | Menyimpan tahap login saat menunggu kode email | Beberapa menit |
| oauth_state, oauth_next, oauth_src | Mengamankan login Google dan mengembalikan Anda ke halaman asal | 10 menit |
| Cookie verifikasi Google | Menunggu kode 2 langkah atau konfirmasi ulang identitas | 5 menit |
| Cookie sesi tim | Login anggota tim di Usahaku | Sampai keluar atau habis masa berlakunya |
| leosiqra_bahasa | Mengingat bahasa pilihan | 1 tahun |

Cookie login dan keamanan bersifat HttpOnly, jadi tidak bisa dibaca skrip di halaman.

## penyimpanan | Penyimpanan di perangkat
Aplikasi juga menyimpan sebagian data di browser atau HP Anda: tema, susunan menu, catatan yang menunggu dikirim saat offline, salinan data untuk membuka aplikasi lebih cepat, dan pengaturan kunci aplikasi. Data ini hilang kalau Anda menghapus data situs atau aplikasi. Kirim dulu catatan offline sebelum menghapusnya.

## statistik | Statistik kunjungan
Cloudflare Web Analytics menghitung kunjungan halaman secara gabungan tanpa cookie dan tanpa mengenali Anda di situs lain. Catatan keuangan Anda tidak dikirim ke sana.

## kontrol | Mengatur pilihan Anda
- **Statistik:** matikan di Pengaturan, Privasi & keamanan, lalu Statistik pemakaian. Pengaturannya berlaku per perangkat.
- **Cookie:** hapus atau blokir lewat pengaturan browser. Tanpa cookie login, Anda tidak bisa masuk.
- **Keluar:** tombol Keluar menghapus cookie sesi di perangkat itu.

Karena cookie yang dipakai hanya yang diperlukan, kami tidak menampilkan banner persetujuan cookie. Kalau suatu saat kami menambah cookie yang tidak wajib, kami akan meminta persetujuan Anda dulu dan menyediakan tempat untuk menariknya.

## pihak-ketiga | Halaman pihak ketiga
Saat Anda masuk dengan Google atau membuka tautan ke situs lain, situs tersebut memakai cookie sesuai kebijakannya sendiri.
`,
    en: `
## daftar | Cookies we use
| Name | Purpose | Duration |
| leosiqra_session | Keeps you signed in | 30 days on the website; longer in the installed app, until you sign out |
| leosiqra_session_role | Sends you to the right view for your account type | Same as the login session |
| Device recognition cookie | Recognises devices you have signed in with, so new logins can be checked | 365 days |
| leosiqra_kode | Holds the login step while waiting for an email code | A few minutes |
| oauth_state, oauth_next, oauth_src | Secure Google sign-in and return you to the page you came from | 10 minutes |
| Google verification cookies | Wait for a two-step code or identity re-confirmation | 5 minutes |
| Team session cookie | Signs in business team members | Until sign-out or expiry |
| leosiqra_bahasa | Remembers your language | 1 year |

Login and security cookies are HttpOnly, so scripts on the page cannot read them.

## penyimpanan | Storage on your device
The app also stores some data in your browser or phone: theme, menu layout, entries waiting to be sent while offline, copies of data to open the app faster, and app lock settings. This data is lost if you clear site or app data. Let offline entries sync before clearing it.

## statistik | Visit statistics
Cloudflare Web Analytics counts page visits in aggregate, without cookies and without recognising you on other sites. Your financial records are not sent to it.

## kontrol | Managing your choices
- **Statistics:** turn them off in Settings, Privacy & security, Usage statistics. The setting applies per device.
- **Cookies:** delete or block them in your browser settings. Without login cookies you cannot sign in.
- **Signing out:** the Sign out button removes the session cookie on that device.

Because we only use necessary cookies, we do not show a cookie consent banner. If we ever add non-essential cookies, we will ask for your consent first and give you a place to withdraw it.

## pihak-ketiga | Third-party pages
When you sign in with Google or open links to other sites, those sites use cookies under their own policies.
`,
  },
};
