import type { Metadata } from 'next';
import Link from 'next/link';
import { GuideLayout, type GuideFaq } from '@/components/guide/GuideLayout';

export const metadata: Metadata = {
  title: 'Buku Kas Warung: Contoh & Cara Membuatnya | Leosiqra',
  description:
    'Cara membuat buku kas harian warung: kolom yang perlu ada, contoh isian warung sembako, cara mencatat bon pelanggan, dan cara cek uang laci tiap malam.',
  keywords: [
    'buku kas warung',
    'contoh buku kas warung sembako',
    'buku kas harian warung',
    'cara membuat buku kas warung',
    'buku kas warung makan',
    'catatan bon warung',
  ],
  alternates: { canonical: '/panduan/buku-kas-warung' },
  openGraph: {
    title: 'Buku Kas Warung: Contoh & Cara Membuatnya',
    description:
      'Kolom buku kas harian, contoh isian warung sembako, cara mencatat bon pelanggan, dan cara mencocokkan uang laci tiap malam.',
    url: 'https://www.leosiqra.com/panduan/buku-kas-warung',
    type: 'article',
    locale: 'id_ID',
    images: ['/images/Logo-new.png'],
  },
  twitter: {
    card: 'summary',
    title: 'Buku Kas Warung: Contoh & Cara Membuatnya',
    description:
      'Kolom buku kas harian, contoh isian warung sembako, cara mencatat bon pelanggan, dan cara mencocokkan uang laci tiap malam.',
    images: ['/images/Logo-new.png'],
  },
};

const faq: GuideFaq[] = [
  {
    q: 'Apa bedanya buku kas dengan catatan penjualan?',
    a: 'Catatan penjualan hanya mencatat barang yang laku. Buku kas mencatat semua uang yang benar-benar masuk dan keluar dari laci atau rekening warung, termasuk belanja ke grosir, bayar listrik, dan uang yang diambil pemilik. Saldo akhirnya harus sama dengan uang yang ada.',
  },
  {
    q: 'Penjualan yang dibon masuk buku kas atau tidak?',
    a: 'Tidak masuk kolom kas masuk hari itu, karena uangnya belum diterima. Catat di buku bon terpisah (nama, tanggal, barang, jumlah). Saat pelanggan membayar, barulah dicatat sebagai kas masuk, dan bon dicoret atau dikurangi sisanya kalau dicicil.',
  },
  {
    q: 'Uang laci kurang dari saldo di buku, harus bagaimana?',
    a: 'Jangan langsung ditutup dengan uang pribadi. Cek dulu tiga hal yang paling sering terlewat: uang kembalian yang salah, belanja kecil yang lupa dicatat, dan uang yang diambil untuk keperluan rumah. Kalau tetap selisih, catat sebagai selisih kas dengan jumlahnya supaya polanya kelihatan dari minggu ke minggu.',
  },
  {
    q: 'Perlu buku kas terpisah untuk warung dan rumah?',
    a: 'Perlu. Kalau uang belanja dapur diambil dari laci tanpa dicatat, buku kas warung tidak akan pernah cocok dan Anda tidak tahu apakah warung sebenarnya untung. Catat setiap pengambilan untuk rumah sebagai "ambil pribadi".',
  },
];

export default function BukuKasWarungPage() {
  return (
    <GuideLayout
      eyebrow="Panduan"
      title="Buku Kas Warung: Contoh & Cara Membuatnya"
      lead="Warung ramai dari pagi sampai malam, tapi pas mau kulakan lagi uangnya kok tipis. Biasanya bukan karena rugi, melainkan karena uang laci, uang dapur, dan bon tetangga bercampur jadi satu. Buku kas yang sederhana membereskan itu, asal diisi tiap hari dan dicocokkan dengan uang yang ada."
      updated="30 Desember 2026"
      faq={faq}
      related={{ href: '/panduan/catat-keuangan-usaha-kecil', label: 'Catatan keuangan jualan (UMKM)' }}
    >
      <h2>1. Buku kas itu catatan uang, bukan catatan barang</h2>
      <p>
        Banyak pemilik warung sudah punya buku, tapi isinya daftar barang laku. Itu berguna untuk stok, tapi tidak
        menjawab pertanyaan paling penting: <strong>uangnya ke mana?</strong> Buku kas hanya peduli pada uang yang
        benar-benar masuk dan keluar dari laci (atau rekening dan e-wallet warung). Setiap malam, saldo di buku harus
        sama dengan uang yang Anda hitung.
      </p>
      <p>
        Kalau Anda jualan online juga, dasar-dasar memisahkan omzet, HPP, dan biaya ada di panduan{' '}
        <Link href="/panduan/catat-keuangan-usaha-kecil">catatan keuangan jualan</Link>. Halaman ini fokus ke warung
        dengan laci uang tunai.
      </p>

      <h2>2. Kolom yang perlu ada</h2>
      <p>Tidak perlu format akuntansi. Lima kolom ini sudah cukup untuk warung sembako atau warung makan:</p>
      <ul>
        <li>
          <strong>Tanggal</strong>
        </li>
        <li>
          <strong>Keterangan</strong> — singkat saja: &quot;penjualan pagi&quot;, &quot;kulakan beras 2 karung&quot;,
          &quot;bayar token listrik&quot;.
        </li>
        <li>
          <strong>Masuk</strong> — uang yang diterima.
        </li>
        <li>
          <strong>Keluar</strong> — uang yang dibayarkan.
        </li>
        <li>
          <strong>Saldo</strong> — saldo sebelumnya + masuk − keluar.
        </li>
      </ul>
      <p>
        Untuk penjualan eceran, tidak usah mencatat tiap bungkus kopi. Cukup rekap per sesi (pagi, siang, malam) dari
        hitungan laci, lalu catat belanja dan pengeluaran satu per satu karena di situlah uang paling sering
        &quot;hilang&quot;.
      </p>

      <h2>3. Contoh buku kas harian warung sembako</h2>
      <p>Contoh satu hari, saldo awal laci Rp500.000 (semua angka ilustrasi):</p>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Keterangan</th>
              <th className="num">Masuk</th>
              <th className="num">Keluar</th>
              <th className="num">Saldo</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Saldo awal laci</td>
              <td className="num"></td>
              <td className="num"></td>
              <td className="num">500.000</td>
            </tr>
            <tr>
              <td>Penjualan pagi</td>
              <td className="num">850.000</td>
              <td className="num"></td>
              <td className="num">1.350.000</td>
            </tr>
            <tr>
              <td>Kulakan minyak goreng &amp; gula</td>
              <td className="num"></td>
              <td className="num">600.000</td>
              <td className="num">750.000</td>
            </tr>
            <tr>
              <td>Penjualan siang</td>
              <td className="num">650.000</td>
              <td className="num"></td>
              <td className="num">1.400.000</td>
            </tr>
            <tr>
              <td>Bu Rina bayar bon minggu lalu</td>
              <td className="num">75.000</td>
              <td className="num"></td>
              <td className="num">1.475.000</td>
            </tr>
            <tr>
              <td>Token listrik</td>
              <td className="num"></td>
              <td className="num">100.000</td>
              <td className="num">1.375.000</td>
            </tr>
            <tr>
              <td>Penjualan malam</td>
              <td className="num">400.000</td>
              <td className="num"></td>
              <td className="num">1.775.000</td>
            </tr>
            <tr>
              <td>Ambil pribadi (belanja dapur)</td>
              <td className="num"></td>
              <td className="num">150.000</td>
              <td className="num">1.625.000</td>
            </tr>
            <tr>
              <td>
                <strong>Saldo akhir</strong>
              </td>
              <td className="num">
                <strong>1.975.000</strong>
              </td>
              <td className="num">
                <strong>850.000</strong>
              </td>
              <td className="num">
                <strong>1.625.000</strong>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>
        Cek hitungannya: 500.000 + 1.975.000 − 850.000 = 1.625.000. Malam itu uang di laci harus Rp1.625.000. Perhatikan
        baris &quot;ambil pribadi&quot;: bukan biaya warung, tapi tetap dicatat. Tanpa baris itu, laci akan kurang
        Rp150.000 dan Anda menyangka ada yang salah hitung.
      </p>

      <h2>4. Bon pelanggan dicatat terpisah</h2>
      <p>
        Bon itu bagian dari hidup warung, dan justru karena itu gampang lupa. Aturannya: barang keluar hari ini, tapi uang
        belum masuk, jadi <strong>bon tidak masuk kolom Masuk</strong>. Tulis di halaman bon tersendiri:
      </p>
      <ul>
        <li>Nama pelanggan dan tanggal</li>
        <li>Barang dan jumlah uangnya</li>
        <li>Kolom bayar (bisa dicicil) dan sisa</li>
      </ul>
      <p>
        Waktu pelanggan membayar, baru catat di buku kas sebagai uang masuk, seperti baris Bu Rina di contoh atas. Total
        sisa bon layak dilihat seminggu sekali. Kalau angkanya terus naik, itu modal kulakan yang sedang tertahan di
        rumah tetangga. Cara mencatat utang-piutang yang lebih umum ada di panduan{' '}
        <Link href="/panduan/catatan-hutang-piutang">catatan hutang piutang</Link>.
      </p>

      <h2>5. Tutup buku tiap malam: hitung laci, cocokkan</h2>
      <ol>
        <li>Hitung uang tunai di laci (pisahkan uang modal kembalian kalau Anda menyimpannya terpisah).</li>
        <li>Bandingkan dengan saldo akhir di buku.</li>
        <li>
          Kalau selisih, cari di tiga tempat: kembalian yang salah, belanja kecil yang lupa dicatat, dan uang yang diambil
          untuk rumah.
        </li>
        <li>Masih selisih? Catat sebagai &quot;selisih kas&quot; dengan jumlahnya. Jangan ditutup diam-diam.</li>
      </ol>
      <p>
        Selisih Rp5.000 sesekali itu wajar. Selisih yang muncul hampir tiap hari dengan arah yang sama (selalu kurang)
        biasanya punya satu penyebab yang sama, dan baru kelihatan kalau dicatat.
      </p>

      <h2>6. Pakai buku tulis, Excel, atau aplikasi?</h2>
      <p>
        Buku tulis paling cepat dimulai dan tidak butuh baterai. Kelemahannya, rekap mingguan harus dijumlah manual dan
        bon lama gampang terselip di halaman belakang. Excel enak untuk rekap tapi jarang dibuka di depan laci. Kalau
        Anda memegang HP sepanjang hari, mencatat di HP saat transaksi terjadi biasanya lebih konsisten. Perbandingan
        lengkapnya ada di{' '}
        <Link href="/panduan/catat-pengeluaran-di-excel">catat pengeluaran di Excel vs aplikasi</Link>. Untuk kas yang
        dipegang bersama (misalnya arisan atau kas RT), lihat{' '}
        <Link href="/panduan/cara-mencatat-uang-kas">cara mencatat uang kas</Link>.
      </p>

      <h2>Buku kas warung di Leosiqra</h2>
      <p>
        Leosiqra punya bagian <Link href="/layanan/usahaku">Usahaku</Link> untuk usaha kecil, terpisah dari catatan keuangan pribadi. Di
        berandanya ada omzet, laba, total kas usaha, dan bon pelanggan yang belum dibayar, plus tombol{' '}
        <strong>Catat biaya</strong>, <strong>Setor modal</strong>, <strong>Ambil uang</strong>, dan{' '}
        <strong>Pindah kas</strong>. Penjualan dicatat lewat kasir; pilih cara bayar <strong>Bon · bayar nanti</strong>{' '}
        dan penjualan masuk omzet hari itu, sedangkan kas baru bertambah saat pelanggan membayar (bisa dicicil). Jadi
        aturan di bagian 4 sudah berjalan sendiri. Bisa dicoba gratis 14 hari lewat{' '}
        <Link href="/auth/register">daftar akun</Link>.
      </p>
      <p>
        <em>
          Panduan ini bersifat edukasi umum, bukan nasihat keuangan, akuntansi, atau pajak. Sesuaikan dengan kondisi
          warung Anda.
        </em>
      </p>
    </GuideLayout>
  );
}
