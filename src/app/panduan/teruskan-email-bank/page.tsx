import type { Metadata } from 'next';
import Link from 'next/link';
import { OG_GAMBAR } from '@/lib/metaSitus';
import { GuideLayout, type GuideFaq } from '@/components/guide/GuideLayout';
import { GambarGmail } from '@/components/settings/GambarGmail';

const judul = 'Cara Meneruskan Email Bank dari Gmail ke Leosiqra';
const deskripsi =
  'Tutorial bergambar: atur Gmail sekali supaya email transaksi bank dan e-wallet otomatis jadi usulan catatan di Leosiqra, tanpa memberi akses ke Gmail.';

export const metadata: Metadata = {
  title: `${judul} | Leosiqra`,
  description: deskripsi,
  alternates: { canonical: '/panduan/teruskan-email-bank' },
  openGraph: {
    title: judul,
    description: deskripsi,
    url: 'https://www.leosiqra.com/panduan/teruskan-email-bank',
    type: 'article',
    locale: 'id_ID',
    images: [OG_GAMBAR],
  },
  twitter: { card: 'summary_large_image', title: judul, description: deskripsi, images: [OG_GAMBAR] },
};

const faq: GuideFaq[] = [
  {
    q: 'Apakah Leosiqra bisa membaca semua email saya?',
    a: 'Tidak. Leosiqra tidak masuk ke Gmail Anda dan hanya menerima email yang Anda teruskan. Filter di langkah 2 membuat hanya email dari bank yang diteruskan.',
  },
  {
    q: 'Apakah isi emailnya disimpan?',
    a: 'Tidak. Yang disimpan hanya judul, pengirim, dan hasil bacanya. Email berisi OTP atau kode dibuang. Kalau formatnya belum dikenal, isinya dibaca AI dengan nomor rekening disamarkan.',
  },
  {
    q: 'Bisa diatur dari HP?',
    a: 'Aplikasi Gmail tidak punya setelan penerusan. Pakai komputer, atau Chrome di tablet/HP dengan mode Situs desktop. Setelah selesai, usulannya muncul di Leosiqra di semua perangkat.',
  },
  {
    q: 'Gmail menulis "Alamat penerusan tidak valid", apa yang salah?',
    a: 'Itu bisa muncul kalau alamatnya diketik di kotak Teruskan salinan email yang masuk ke di Setelan. Tambahkan alamatnya lewat layar filter (langkah 3), lalu setujui konfirmasinya.',
  },
  {
    q: 'Bagaimana dengan Yahoo Mail?',
    a: 'Yahoo Mail gratis tidak bisa meneruskan email otomatis, harus Yahoo Mail Plus.',
  },
  {
    q: 'Sudah diatur, tapi usulannya belum muncul?',
    a: 'Filter hanya berlaku untuk email baru, jadi tunggu transaksi berikutnya. Kalau tetap tidak muncul, cocokkan alamat pengirim di email bank Anda dengan isi kolom Dari di filter.',
  },
];

const Gambar = ({ children }: { children: React.ReactNode }) => (
  <div className="my-5 max-w-md rounded-3xl bg-slate-50 p-3 ring-1 ring-slate-100">{children}</div>
);

export default function TeruskanEmailBankPage() {
  return (
    <GuideLayout
      eyebrow="Panduan"
      title={judul}
      lead="Atur Gmail sekali, lalu setiap email transaksi dari bank atau e-wallet jadi usulan catatan di Kotak Masuk Leosiqra. Anda tinggal menyimpan atau menolak. Gratis, dan Leosiqra tidak perlu akses ke Gmail Anda."
      updated="27 Desember 2026"
      faq={faq}
      related={{ href: '/panduan/cara-mencatat-keuangan-di-hp', label: 'Cara mencatat keuangan di HP' }}
    >
      <h2>Sebelum mulai</h2>
      <ul>
        <li>Akun Gmail yang terdaftar di bank atau e-wallet Anda.</li>
        <li>Komputer, atau Chrome di tablet/HP dengan mode Situs desktop.</li>
        <li>
          Alamat khusus Anda dari Leosiqra. Di website buka{' '}
          <Link href="/dashboard?pengaturan=notif-reader">Pengaturan → Notifikasi &amp; email bank</Link>, di aplikasi
          buka Profil → Notifikasi &amp; email bank. Pilih <strong>Teruskan email bank</strong>, lalu{' '}
          <strong>Buat alamat email saya</strong>. Jangan bagikan alamat ini.
        </li>
      </ul>

      <h2>1. Pilih bank di Leosiqra</h2>
      <p>
        Di Leosiqra, ketuk bank dan e-wallet yang Anda pakai. Leosiqra menuliskan alamat pengirimnya, misalnya{' '}
        <strong>bca.co.id OR klikbca.com</strong> untuk BCA. Ketuk <strong>Salin</strong>.
      </p>

      <h2>2. Tempel di pencarian Gmail</h2>
      <p>
        Buka Gmail. Kalau Anda punya beberapa akun Google, lihat foto profil di kanan atas untuk memastikan akunnya
        benar.
      </p>
      <ol>
        <li>Klik ikon opsi di ujung kanan kotak pencarian Gmail.</li>
        <li>
          Tempel teks tadi ke kolom <strong>Dari</strong>. Isinya alamat bank, bukan email Anda. Kolom lain biarkan
          kosong.
        </li>
        <li>
          Klik <strong>Buat filter</strong>.
        </li>
      </ol>
      <Gambar>
        <GambarGmail jenis="cari" />
      </Gambar>

      <h2>3. Tambahkan alamat khusus Anda</h2>
      <p>
        Di daftar yang muncul, klik <strong>Tambahkan alamat penerusan</strong> di sebelah Teruskan. Tempel alamat dari
        Leosiqra, lalu klik Berikutnya, Lanjutkan, dan Oke.
      </p>
      <Gambar>
        <GambarGmail jenis="tambah" />
      </Gambar>

      <h2>4. Setujui konfirmasi dari Gmail</h2>
      <p>
        Kembali ke Leosiqra dan tunggu beberapa menit. Kotak kuning <strong>Gmail minta konfirmasi</strong> akan muncul.
        Buka halaman konfirmasinya, setujui, lalu ketuk Sudah dikonfirmasi.
      </p>

      <h2>5. Nyalakan filternya</h2>
      <p>
        Muat ulang Gmail dan ulangi langkah 2 sampai Buat filter. Centang <strong>Teruskan</strong>, pilih alamat khusus
        Anda, lalu klik <strong>Buat filter</strong>.
      </p>
      <Gambar>
        <GambarGmail jenis="filter" />
      </Gambar>
      <p>
        Di Setelan Gmail, biarkan penerusan tetap <strong>Nonaktifkan</strong>. Kalau dinyalakan, semua email masuk ikut
        diteruskan, bukan hanya dari bank.
      </p>
      <p>
        Filter hanya berlaku untuk email baru. Begitu ada email transaksi, usulannya muncul di Kotak Masuk Leosiqra.
        Tidak ada yang tercatat sebelum Anda menekan Simpan.
      </p>
      <p>
        Baca juga{' '}
        <a href="https://support.google.com/mail/answer/10957?hl=id" target="_blank" rel="noopener noreferrer">
          bantuan resmi Google tentang penerusan email
        </a>
        .
      </p>
    </GuideLayout>
  );
}
