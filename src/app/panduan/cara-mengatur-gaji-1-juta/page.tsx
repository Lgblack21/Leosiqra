import type { Metadata } from 'next';
import Link from 'next/link';
import { GuideLayout, type GuideFaq } from '@/components/guide/GuideLayout';

export const metadata: Metadata = {
  title: 'Cara Mengatur Gaji 1 Juta per Bulan + Contoh | Leosiqra',
  description:
    'Cara mengatur gaji 1 juta per bulan: contoh pembagian, jatah makan per hari, berapa yang ditabung, dan contoh gaji 1,5 juta untuk anak kos.',
  keywords: [
    'cara mengatur gaji 1 juta per bulan',
    'cara mengatur keuangan gaji 1 juta',
    'gaji 1 juta sebulan sehari berapa',
    'gaji 1 juta nabung berapa',
    'cara mengatur gaji 1,5 juta per bulan',
  ],
  alternates: { canonical: '/panduan/cara-mengatur-gaji-1-juta' },
  openGraph: {
    title: 'Cara Mengatur Gaji 1 Juta per Bulan (Contoh Rinci)',
    description: 'Contoh pembagian gaji 1 juta, jatah harian, porsi tabungan, dan contoh gaji 1,5 juta untuk anak kos.',
    url: 'https://www.leosiqra.com/panduan/cara-mengatur-gaji-1-juta',
    type: 'article',
    locale: 'id_ID',
    images: ['/images/Logo-new.png'],
  },
  twitter: {
    card: 'summary',
    title: 'Cara Mengatur Gaji 1 Juta per Bulan (Contoh Rinci)',
    description: 'Contoh pembagian gaji 1 juta, jatah harian, porsi tabungan, dan contoh gaji 1,5 juta untuk anak kos.',
    images: ['/images/Logo-new.png'],
  },
};

const faq: GuideFaq[] = [
  {
    q: 'Gaji 1 juta sebulan, sehari berapa?',
    a: 'Rp1.000.000 dibagi 30 hari sekitar Rp33.000 per hari — tapi angka itu untuk semua kebutuhan, bukan hanya makan. Pada contoh di panduan ini, jatah makan siang dan jajan kerja Rp300.000 per bulan, atau sekitar Rp13.600 per hari kerja kalau dihitung 22 hari kerja.',
  },
  {
    q: 'Gaji 1 juta sebaiknya menabung berapa?',
    a: 'Tidak ada angka wajib. Kalau masih tinggal bersama orang tua, 10–15% (Rp100.000–Rp150.000) biasanya masih bisa dicapai; pada contoh di panduan ini Rp150.000. Kalau itu terasa berat, mulai dari Rp50.000 yang disisihkan di hari gajian, lalu naikkan pelan-pelan.',
  },
  {
    q: 'Gaji 1 juta kasih orang tua berapa?',
    a: 'Tidak ada aturan bakunya; ini kesepakatan keluarga. Contoh di panduan ini memakai Rp200.000 (20%) sebagai ilustrasi. Yang penting angkanya dibicarakan terbuka dan dimasukkan ke pos kebutuhan pokok di awal bulan, bukan diambil dari sisa.',
  },
  {
    q: 'Apakah gaji 1 juta cukup untuk ngekos?',
    a: 'Sering kali sangat berat, karena biaya kos saja bisa memakan separuh gaji atau lebih. Contoh anak kos di panduan ini memakai gaji 1,5 juta: kebutuhan pokok sudah sekitar 88% dan tabungan hanya Rp100.000. Kalau gaji Anda 1 juta dan harus ngekos, prioritasnya kebutuhan pokok dan tidak menambah utang.',
  },
];

export default function CaraMengaturGaji1JutaPage() {
  return (
    <GuideLayout
      eyebrow="Panduan"
      title="Cara Mengatur Gaji 1 Juta per Bulan"
      lead="Dengan gaji 1 juta, ruang geraknya sempit, jadi setiap rupiah perlu punya tujuan sejak hari gajian. Panduan ini memberi contoh pembagian gaji 1 juta, cara menghitung jatah harian, berapa yang realistis ditabung, dan contoh gaji 1,5 juta untuk yang ngekos."
      updated="10 November 2026"
      faq={faq}
      related={{ href: '/panduan/cara-mengatur-gaji-2-juta', label: 'Cara mengatur gaji 2 juta per bulan' }}
    >
      <h2>1. Rumus 50/30/20 jarang pas untuk gaji 1 juta</h2>
      <p>
        Rumus 50/30/20 (50% kebutuhan, 30% keinginan, 20% tabungan) berarti hanya Rp500.000 untuk semua kebutuhan pokok.
        Untuk kebanyakan orang, makan dan transportasi saja sudah lebih dari itu. Jadi urutannya dibalik: hitung dulu
        kebutuhan pokok yang benar-benar wajib, sisihkan tabungan sekecil apa pun, lalu sisanya untuk keinginan.
        Penjelasan berbagai metode ada di panduan <Link href="/panduan/cara-mengatur-gaji">cara mengatur gaji</Link>.
      </p>
      <p>
        Semua tabel di bawah adalah <em>ilustrasi</em> — ganti angkanya dengan pengeluaran Anda yang sebenarnya.
      </p>

      <h2>2. Contoh pembagian gaji 1 juta (tinggal dengan orang tua)</h2>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Pos</th>
              <th className="num">Jumlah (Rp)</th>
              <th className="num">Porsi</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Kontribusi untuk rumah / orang tua</td>
              <td className="num">200.000</td>
              <td className="num">20%</td>
            </tr>
            <tr>
              <td>Makan siang &amp; jajan kerja</td>
              <td className="num">300.000</td>
              <td className="num">30%</td>
            </tr>
            <tr>
              <td>Transportasi</td>
              <td className="num">200.000</td>
              <td className="num">20%</td>
            </tr>
            <tr>
              <td>Pulsa &amp; internet</td>
              <td className="num">50.000</td>
              <td className="num">5%</td>
            </tr>
            <tr>
              <td>
                <strong>Subtotal kebutuhan pokok</strong>
              </td>
              <td className="num">
                <strong>750.000</strong>
              </td>
              <td className="num">
                <strong>75%</strong>
              </td>
            </tr>
            <tr>
              <td>Tabungan &amp; dana darurat</td>
              <td className="num">150.000</td>
              <td className="num">15%</td>
            </tr>
            <tr>
              <td>Keinginan (hiburan, nongkrong)</td>
              <td className="num">50.000</td>
              <td className="num">5%</td>
            </tr>
            <tr>
              <td>Cadangan tak terduga</td>
              <td className="num">50.000</td>
              <td className="num">5%</td>
            </tr>
            <tr>
              <td>
                <strong>Total</strong>
              </td>
              <td className="num">
                <strong>1.000.000</strong>
              </td>
              <td className="num">
                <strong>100%</strong>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>
        Pos keinginan sengaja kecil. Bukan berarti tidak boleh bersenang-senang, tapi batasnya jelas sehingga tidak
        memakan jatah makan atau tabungan. Berapa yang diberikan untuk rumah atau orang tua tidak punya aturan baku —
        sepakati angkanya dan masukkan ke kebutuhan pokok sejak awal bulan.
      </p>

      <h2>3. Gaji 1 juta sehari berapa?</h2>
      <p>
        Rp1.000.000 dibagi 30 hari sekitar <strong>Rp33.000 per hari</strong>, tapi angka itu untuk semua kebutuhan.
        Yang lebih berguna adalah memecah pos yang dipakai setiap hari. Pada contoh di atas, jatah makan siang dan jajan
        kerja Rp300.000 dibagi 22 hari kerja sekitar <strong>Rp13.600 per hari kerja</strong>.
      </p>
      <p>
        Angka harian seperti ini membuat batasnya terasa: kalau hari ini lebih hemat, sisanya bisa menutup hari lain
        yang lebih mahal. Kalau gaji Anda dibayar per minggu, caranya ada di panduan{' '}
        <Link href="/panduan/mengatur-gaji-mingguan">mengatur gaji mingguan</Link>.
      </p>

      <h2>4. Urutan saat gajian</h2>
      <ol>
        <li>
          <strong>Bayar yang wajib dulu</strong> — kontribusi rumah, cicilan (kalau ada), tagihan.
        </li>
        <li>
          <strong>Sisihkan tabungan di hari yang sama</strong> — pindahkan ke rekening atau kantong terpisah sebelum
          terpakai, walau hanya Rp50.000.
        </li>
        <li>
          <strong>Tentukan jatah variabel</strong> — makan, transportasi, dan jajan diberi batas untuk sebulan.
        </li>
        <li>
          <strong>Baru sisanya</strong> untuk keinginan.
        </li>
      </ol>
      <p>
        Menabung dari sisa akhir bulan hampir selalu gagal, apalagi dengan gaji kecil; alasannya dibahas di{' '}
        <Link href="/panduan/cara-menabung-yang-benar">cara menabung yang benar</Link>.
      </p>

      <h2>5. Kalau gajinya 1,5 juta dan harus ngekos</h2>
      <p>
        Dengan gaji 1 juta, membayar kos sendiri sering kali sangat berat. Sebagai <em>ilustrasi</em>, berikut contoh
        gaji 1,5 juta untuk anak kos:
      </p>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Pos</th>
              <th className="num">Jumlah (Rp)</th>
              <th className="num">Porsi</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Kos / tempat tinggal</td>
              <td className="num">500.000</td>
              <td className="num">33,3%</td>
            </tr>
            <tr>
              <td>Makan &amp; belanja dapur</td>
              <td className="num">600.000</td>
              <td className="num">40%</td>
            </tr>
            <tr>
              <td>Transportasi</td>
              <td className="num">150.000</td>
              <td className="num">10%</td>
            </tr>
            <tr>
              <td>Pulsa, internet, listrik</td>
              <td className="num">75.000</td>
              <td className="num">5%</td>
            </tr>
            <tr>
              <td>
                <strong>Subtotal kebutuhan pokok</strong>
              </td>
              <td className="num">
                <strong>1.325.000</strong>
              </td>
              <td className="num">
                <strong>88,3%</strong>
              </td>
            </tr>
            <tr>
              <td>Tabungan &amp; dana darurat</td>
              <td className="num">100.000</td>
              <td className="num">6,7%</td>
            </tr>
            <tr>
              <td>Keinginan</td>
              <td className="num">50.000</td>
              <td className="num">3,3%</td>
            </tr>
            <tr>
              <td>Cadangan tak terduga</td>
              <td className="num">25.000</td>
              <td className="num">1,7%</td>
            </tr>
            <tr>
              <td>
                <strong>Total</strong>
              </td>
              <td className="num">
                <strong>1.500.000</strong>
              </td>
              <td className="num">
                <strong>100%</strong>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>
        Kebutuhan pokok di sini hampir 90%, jadi jatah makan Rp600.000 berarti sekitar{' '}
        <strong>Rp20.000 per hari</strong>. Ruang untuk cicilan praktis tidak ada: kalau ada cicilan, ia akan langsung
        memakan tabungan. Dalam kondisi seperti ini, hindari mengambil pinjaman baru; langkah menyusun pelunasan ada di
        panduan <Link href="/panduan/cara-melunasi-utang">cara melunasi utang</Link>.
      </p>

      <h2>6. Dana darurat dari gaji 1 juta</h2>
      <p>
        Targetkan dulu satu kali pengeluaran pokok sebulan. Sebagai <em>ilustrasi</em> dari kedua contoh di atas:
      </p>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Kondisi</th>
              <th className="num">1× pengeluaran pokok (Rp)</th>
              <th className="num">Setoran/bulan (Rp)</th>
              <th className="num">Waktu</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Gaji 1 juta, tinggal dengan orang tua</td>
              <td className="num">750.000</td>
              <td className="num">150.000</td>
              <td className="num">±5 bulan</td>
            </tr>
            <tr>
              <td>Gaji 1,5 juta, anak kos</td>
              <td className="num">1.325.000</td>
              <td className="num">100.000</td>
              <td className="num">±14 bulan</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>
        Lama memang, tapi setoran kecil yang rutin tetap lebih baik daripada tidak sama sekali. Kenapa dana darurat
        didahulukan dibahas di <Link href="/panduan/dana-darurat">panduan dana darurat</Link>. Kalau gaji naik, lihat
        contoh pembagian <Link href="/panduan/cara-mengatur-gaji-2-juta">gaji 2 juta</Link> dan{' '}
        <Link href="/panduan/cara-mengatur-gaji-3-juta">gaji 3 juta</Link>.
      </p>

      <h2>7. Catat dua minggu, lalu sesuaikan</h2>
      <p>
        Pembagian di atas hanya titik awal. Catat semua pengeluaran selama dua minggu, lalu bandingkan dengan jatahnya.
        Pos yang selalu lewat batas perlu dinaikkan dengan mengurangi pos lain, bukan dibiarkan. Cara menyusun batas per
        kategori dijelaskan di <Link href="/panduan/cara-membuat-anggaran-bulanan">cara membuat anggaran bulanan</Link>,
        dan kalau ingin mencatat langsung dari ponsel, lihat{' '}
        <Link href="/panduan/cara-mencatat-keuangan-di-hp">cara mencatat keuangan di HP</Link>.
      </p>

      <h2>Mengatur gaji 1 juta dengan Leosiqra</h2>
      <p>
        Di <strong>Leosiqra</strong>, pengeluaran harian dicatat lewat Input Cepat — ketik singkat, ucapkan, atau foto
        struk — sehingga Anda tahu kapan jatah makan atau jajan mulai menipis. Tabungan bisa dibuat sebagai goal dengan
        nominal target dan progres dalam persen. Semua fitur bisa dicoba gratis selama 14 hari tanpa kartu kredit.
      </p>
      <p>
        <em>
          Angka di panduan ini adalah ilustrasi. Panduan ini bersifat edukasi umum, bukan nasihat keuangan. Sesuaikan
          dengan kondisi dan tujuan Anda.
        </em>
      </p>
    </GuideLayout>
  );
}
