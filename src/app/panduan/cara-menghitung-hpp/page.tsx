import type { Metadata } from 'next';
import Link from 'next/link';
import { GuideLayout, type GuideFaq } from '@/components/guide/GuideLayout';

export const metadata: Metadata = {
  title: 'Cara Menghitung HPP Usaha Kecil + Contoh | Leosiqra',
  description:
    'Cara menghitung HPP untuk usaha kecil: rumus HPP dagang, HPP per porsi atau per cup minuman, contoh angka, dan cara menentukan harga jual dari HPP.',
  keywords: [
    'cara menghitung hpp',
    'rumus hpp',
    'cara menghitung hpp makanan',
    'hpp minuman per cup',
    'contoh perhitungan hpp',
    'harga pokok penjualan usaha kecil',
  ],
  alternates: { canonical: '/panduan/cara-menghitung-hpp' },
  openGraph: {
    title: 'Cara Menghitung HPP untuk Usaha Kecil (Rumus + Contoh)',
    description:
      'Rumus HPP dagang, HPP per porsi atau per cup, contoh angka, dan cara menentukan harga jual tanpa menebak.',
    url: 'https://www.leosiqra.com/panduan/cara-menghitung-hpp',
    type: 'article',
    locale: 'id_ID',
    images: ['/images/Logo-new.png'],
  },
  twitter: {
    card: 'summary',
    title: 'Cara Menghitung HPP untuk Usaha Kecil (Rumus + Contoh)',
    description:
      'Rumus HPP dagang, HPP per porsi atau per cup, contoh angka, dan cara menentukan harga jual tanpa menebak.',
    images: ['/images/Logo-new.png'],
  },
};

const faq: GuideFaq[] = [
  {
    q: 'Apa bedanya HPP dengan biaya operasional?',
    a: 'HPP adalah biaya barang atau bahan yang ikut terjual: bahan baku, barang dagangan, dan kemasan yang dibawa pembeli. Biaya operasional adalah biaya menjalankan usaha yang tidak menempel ke satu produk, seperti sewa, listrik, gaji karyawan, dan iklan.',
  },
  {
    q: 'Apakah semua belanja bahan bulan ini adalah HPP?',
    a: 'Belum tentu. Yang masuk HPP hanya bahan atau barang yang benar-benar terjual. Belanja yang masih tersisa di rak atau kulkas adalah persediaan. Karena itu rumus HPP dagang memakai persediaan awal dan persediaan akhir, bukan total belanja saja.',
  },
  {
    q: 'Seberapa sering HPP per produk perlu dihitung ulang?',
    a: 'Setiap kali harga beli bahan utama berubah, atau minimal sebulan sekali. HPP yang tidak diperbarui saat harga bahan naik adalah penyebab umum usaha terlihat laku tapi untungnya menipis.',
  },
  {
    q: 'Markup 100% artinya untung 100%?',
    a: 'Tidak. Markup dihitung dari HPP, sedangkan margin dihitung dari harga jual. HPP Rp10.000 dengan markup 100% berarti harga jual Rp20.000, dan margin kotornya 50% dari harga jual. Itu pun belum dikurangi biaya operasional.',
  },
];

export default function CaraMenghitungHppPage() {
  return (
    <GuideLayout
      eyebrow="Panduan"
      title="Cara Menghitung HPP untuk Usaha Kecil (Rumus + Contoh)"
      lead="Banyak penjual menentukan harga dengan melihat harga tetangga, lalu bingung kenapa ramai pembeli tapi uangnya tidak bertambah. Biasanya jawabannya ada di HPP, yaitu berapa sebenarnya modal barang untuk setiap yang terjual. Berikut cara menghitungnya, untuk toko barang jadi maupun usaha makanan dan minuman."
      updated="19 November 2026"
      faq={faq}
      related={{ href: '/panduan/catat-keuangan-usaha-kecil', label: 'Cara mencatat keuangan jualan (UMKM)' }}
    >
      <h2>1. Apa itu HPP</h2>
      <p>
        <strong>HPP (harga pokok penjualan)</strong> adalah biaya barang atau bahan yang ikut terjual. Untuk toko
        sembako, HPP adalah harga beli barang yang laku. Untuk warung makan atau kedai minuman, HPP adalah biaya bahan
        dan kemasan untuk setiap porsi atau cup yang terjual.
      </p>
      <p>Yang biasanya masuk HPP:</p>
      <ul>
        <li>harga beli barang dagangan atau bahan baku,</li>
        <li>ongkos kirim saat membeli barang atau bahan tersebut,</li>
        <li>kemasan yang dibawa pembeli (cup, tutup, sedotan, plastik, box).</li>
      </ul>
      <p>
        Yang <strong>tidak</strong> masuk HPP: sewa tempat, listrik, gaji karyawan, iklan, dan pengambilan uang untuk
        keperluan pribadi. Semuanya tetap dicatat, tapi sebagai biaya operasional atau prive. Penjelasan lengkap soal
        pemisahan ini ada di panduan{' '}
        <Link href="/panduan/catat-keuangan-usaha-kecil">cara mencatat keuangan jualan</Link>.
      </p>

      <h2>2. Rumus HPP untuk toko barang jadi</h2>
      <p>Untuk usaha dagang (beli barang lalu dijual lagi), rumus yang umum dipakai:</p>
      <p>
        <strong>HPP = persediaan awal + pembelian − persediaan akhir</strong>
      </p>
      <p>
        Persediaan awal adalah nilai barang di toko pada awal periode, pembelian adalah semua belanja barang dagangan
        selama periode itu, dan persediaan akhir adalah nilai barang yang masih tersisa saat dihitung di akhir periode.
        Contoh satu bulan di warung sembako (angka ilustrasi):
      </p>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Komponen</th>
              <th className="num">Rp</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Persediaan awal (1 November)</td>
              <td className="num">4.000.000</td>
            </tr>
            <tr>
              <td>Pembelian barang selama sebulan</td>
              <td className="num">10.000.000</td>
            </tr>
            <tr>
              <td>Persediaan akhir (30 November)</td>
              <td className="num">−3.500.000</td>
            </tr>
            <tr>
              <td>
                <strong>HPP bulan ini</strong>
              </td>
              <td className="num">
                <strong>10.500.000</strong>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>
        Perhatikan: belanja bulan ini Rp10.000.000, tapi HPP-nya Rp10.500.000 karena sebagian barang yang laku berasal
        dari stok bulan lalu. Kalau total belanja langsung dianggap HPP, untungnya akan salah hitung, bisa terlalu besar
        atau terlalu kecil tergantung stok naik atau turun.
      </p>

      <h2>3. HPP per porsi atau per cup (makanan dan minuman)</h2>
      <p>
        Usaha makanan dan minuman lebih cocok menghitung HPP per produk. Caranya: untuk setiap bahan, hitung{' '}
        <strong>harga beli ÷ isi kemasan × takaran per porsi</strong>, lalu jumlahkan. Contoh es kopi susu satu cup
        (angka ilustrasi, harga bahan di tempat Anda pasti berbeda):
      </p>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Bahan</th>
              <th>Perhitungan</th>
              <th className="num">Rp per cup</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Kopi bubuk 18 g</td>
              <td>200.000 per 1 kg ÷ 1.000 × 18</td>
              <td className="num">3.600</td>
            </tr>
            <tr>
              <td>Susu 150 ml</td>
              <td>20.000 per 1 liter ÷ 1.000 × 150</td>
              <td className="num">3.000</td>
            </tr>
            <tr>
              <td>Gula aren cair 20 ml</td>
              <td>40.000 per 1 liter ÷ 1.000 × 20</td>
              <td className="num">800</td>
            </tr>
            <tr>
              <td>Es batu</td>
              <td>perkiraan per cup</td>
              <td className="num">500</td>
            </tr>
            <tr>
              <td>Cup, tutup, sedotan</td>
              <td>harga per set</td>
              <td className="num">1.500</td>
            </tr>
            <tr>
              <td>
                <strong>HPP per cup</strong>
              </td>
              <td></td>
              <td className="num">
                <strong>9.400</strong>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>
        Cara yang sama berlaku untuk nasi goreng, kue, atau keripik: tulis resep untuk satu porsi, lalu hitung biaya
        setiap bahannya. Kalau ada bahan yang sering terbuang (misalnya sayur layu atau tumpahan), tambahkan sedikit
        cadangan di takarannya supaya HPP tidak terlalu optimis.
      </p>

      <h2>4. Dari HPP ke harga jual: markup vs margin</h2>
      <p>Dua istilah ini sering tertukar, padahal hasilnya beda:</p>
      <ul>
        <li>
          <strong>Markup</strong> dihitung dari HPP. HPP Rp9.400 dengan markup 100% → harga jual Rp18.800.
        </li>
        <li>
          <strong>Margin</strong> dihitung dari harga jual. Kalau ingin margin kotor 60%, rumusnya{' '}
          <strong>harga jual = HPP ÷ (1 − 60%)</strong> = 9.400 ÷ 0,4 = Rp23.500.
        </li>
      </ul>
      <p>
        Pada contoh pertama, markup 100% hanya menghasilkan margin 50%. Ingat juga bahwa margin kotor belum dikurangi
        sewa, listrik, gaji, dan potongan aplikasi atau marketplace kalau Anda berjualan lewat sana. Cek berapa potongan
        yang benar-benar Anda bayar, lalu pastikan harga jual masih menyisakan untung setelah semua itu.
      </p>

      <h2>5. Menghitung laba dengan HPP</h2>
      <p>Lanjutan contoh warung sembako di atas (angka ilustrasi):</p>
      <div className="table-wrap">
        <table>
          <tbody>
            <tr>
              <td>Omzet penjualan sebulan</td>
              <td className="num">13.000.000</td>
            </tr>
            <tr>
              <td>HPP</td>
              <td className="num">−10.500.000</td>
            </tr>
            <tr>
              <td>
                <strong>Laba kotor</strong> (sekitar 19% dari omzet)
              </td>
              <td className="num">
                <strong>2.500.000</strong>
              </td>
            </tr>
            <tr>
              <td>Biaya operasional (listrik, sewa, dll.)</td>
              <td className="num">−900.000</td>
            </tr>
            <tr>
              <td>
                <strong>Laba bersih</strong>
              </td>
              <td className="num">
                <strong>1.600.000</strong>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>
        Tanpa HPP, pemilik warung ini hanya melihat uang masuk Rp13 juta dan bisa mengira untungnya besar. Dengan HPP,
        terlihat bahwa yang benar-benar bisa dipakai atau ditabung sekitar Rp1,6 juta.
      </p>

      <h2>6. Kesalahan yang sering terjadi</h2>
      <ul>
        <li>
          <strong>Menganggap semua belanja sebagai HPP</strong>, padahal sebagian masih jadi stok.
        </li>
        <li>
          <strong>Lupa menghitung kemasan</strong>. Untuk minuman, cup dan tutup bisa jadi porsi yang besar dari HPP.
        </li>
        <li>
          <strong>Tidak memperbarui HPP saat harga bahan naik</strong>. Harga jual tetap, untung diam-diam turun.
        </li>
        <li>
          <strong>Mencampur biaya operasional ke HPP</strong>, sehingga HPP per produk terlihat lebih mahal dan sulit
          dibandingkan dari bulan ke bulan.
        </li>
        <li>
          <strong>Tidak pernah menghitung stok fisik</strong>. Tanpa persediaan akhir, rumus HPP dagang tidak bisa
          dipakai. Kalau masih mencatat manual, lihat perbandingan{' '}
          <Link href="/panduan/catat-pengeluaran-di-excel">catat di Excel vs aplikasi</Link>.
        </li>
      </ul>

      <h2>Menghitung HPP dengan Leosiqra</h2>
      <p>
        Leosiqra punya bagian{' '}
        <Link href="/layanan/usahaku">
          <strong>Usahaku</strong>
        </Link>{' '}
        untuk usaha kecil, terpisah dari catatan keuangan pribadi. Anda
        bisa mengisi harga modal tiap produk di Pengaturan › Produk, atau mengisi resep dan harga beli bahan di menu
        Stok. Setelah itu, setiap penjualan dari kasir tercatat beserta modalnya, dan Laporan Usaha menampilkan laba
        kotor, laba bersih, serta laba per produk. Laporan laba dengan modal barang ini termasuk fitur{' '}
        <strong>PRO</strong>. Untuk mencatat uang kas harian usaha, lihat juga panduan{' '}
        <Link href="/panduan/cara-mencatat-uang-kas">cara mencatat uang kas</Link>.
      </p>
      <p>
        <em>
          Panduan ini bersifat edukasi umum, bukan nasihat keuangan, akuntansi, atau pajak. Semua angka di atas adalah
          ilustrasi; hitung dengan harga bahan dan kondisi usaha Anda sendiri.
        </em>
      </p>
    </GuideLayout>
  );
}
