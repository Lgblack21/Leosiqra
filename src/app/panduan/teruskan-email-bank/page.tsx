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
    a: 'Tidak. Leosiqra tidak masuk ke Gmail Anda dan hanya menerima email yang Anda teruskan. Karena itu langkah 4 (mematikan penerusan semua email) dan filter di langkah 6 penting.',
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
    a: 'Kalau pesannya dilanjutkan "Anda telah memiliki semua email masuk yang ditujukan ke alamat ini" dan alamat catat-… sudah tertulis di setelan itu, alamatnya sudah tersimpan. Tekan Oke, muat ulang halamannya, lalu lanjut ke langkah 4. Kalau alamatnya belum tertulis, salin ulang dari Leosiqra dan coba lagi.',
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
          <Link href="/dashboard?pengaturan=notif-reader">Pengaturan → Pembaca Notifikasi</Link>, di aplikasi buka Kotak
          Masuk → Atur sumber. Pilih <strong>Teruskan email bank</strong>, lalu <strong>Buat alamat email saya</strong>.
          Jangan bagikan alamat ini.
        </li>
      </ul>

      <h2>1. Buka setelan penerusan Gmail</h2>
      <p>
        Klik ikon gerigi, <strong>Lihat semua setelan</strong>, lalu tab <strong>Penerusan dan POP/IMAP</strong>. Kalau
        Anda punya beberapa akun Google, lihat foto profil di kanan atas untuk memastikan akunnya benar.
      </p>
      <Gambar>
        <GambarGmail jenis="setelan" />
      </Gambar>

      <h2>2. Masukkan alamat khusus Anda</h2>
      <p>
        Kalau ada tombol <strong>Tambahkan alamat penerusan</strong>, klik tombolnya, tempel alamat dari Leosiqra, lalu
        klik Berikutnya, Lanjutkan, dan OK.
      </p>
      <Gambar>
        <GambarGmail jenis="tombol" />
      </Gambar>
      <p>
        Kalau yang ada kotak kosong, pilih <strong>Teruskan salinan email yang masuk ke</strong>, tempel alamatnya, lalu
        klik <strong>Simpan Perubahan</strong>.
      </p>
      <Gambar>
        <GambarGmail jenis="kotak" />
      </Gambar>

      <h2>3. Setujui konfirmasi dari Gmail</h2>
      <p>
        Kembali ke Leosiqra dan tunggu beberapa menit. Kotak kuning <strong>Gmail minta konfirmasi</strong> akan muncul.
        Buka halaman konfirmasinya, setujui, lalu ketuk Sudah dikonfirmasi.
      </p>
      <p>
        Kalau di Gmail sudah tertulis <strong>Anda meneruskan email Anda ke</strong> alamat catat-…, konfirmasinya bisa
        tidak muncul. Langsung lanjut ke langkah 4.
      </p>

      <h2>4. Matikan penerusan semua email</h2>
      <p>
        Muat ulang setelan Gmail tadi, pilih <strong>Nonaktifkan</strong>, lalu Simpan Perubahan. Jangan dilewat: kalau
        dibiarkan menyala, semua email masuk ikut diteruskan, bukan hanya dari bank.
      </p>
      <Gambar>
        <GambarGmail jenis="nonaktif" />
      </Gambar>

      <h2>5. Pilih bank di Leosiqra</h2>
      <p>
        Di Leosiqra, ketuk bank dan e-wallet yang Anda pakai. Leosiqra menuliskan alamat pengirimnya, misalnya{' '}
        <strong>bca.co.id OR klikbca.com</strong> untuk BCA. Ketuk <strong>Salin</strong>.
      </p>

      <h2>6. Tempel di pencarian Gmail</h2>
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

      <h2>7. Teruskan ke Leosiqra</h2>
      <p>
        Centang <strong>Teruskan ke</strong>, pilih alamat khusus Anda, lalu klik <strong>Buat filter</strong>.
      </p>
      <Gambar>
        <GambarGmail jenis="filter" />
      </Gambar>

      <p>
        Filter hanya berlaku untuk email baru. Begitu ada email transaksi, usulannya muncul di Kotak Masuk Leosiqra.
        Tidak ada yang tercatat sebelum Anda menekan Simpan.
      </p>
      <p>
        Langkah di Gmail mengikuti{' '}
        <a href="https://support.google.com/mail/answer/10957?hl=id" target="_blank" rel="noopener noreferrer">
          bantuan resmi Google
        </a>
        .
      </p>
    </GuideLayout>
  );
}
