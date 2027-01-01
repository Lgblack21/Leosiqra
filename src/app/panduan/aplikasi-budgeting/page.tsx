import type { Metadata } from 'next';
import { OG_GAMBAR } from '@/lib/metaSitus';
import Link from 'next/link';
import { GuideLayout, type GuideFaq } from '@/components/guide/GuideLayout';

export const metadata: Metadata = {
  title: 'Aplikasi Budgeting: Contoh & Cara Memilih | Leosiqra',
  description:
    'Apa yang dikerjakan aplikasi budgeting, contoh budget bulanan yang dicek di tengah bulan, dan 6 hal yang perlu dicek sebelum memilih aplikasinya.',
  keywords: [
    'aplikasi budgeting',
    'contoh aplikasi budgeting',
    'aplikasi budgeting gratis',
    'aplikasi budgeting android',
    'aplikasi budgeting keuangan',
    'aplikasi budgeting bulanan',
  ],
  alternates: { canonical: '/panduan/aplikasi-budgeting' },
  openGraph: {
    title: 'Aplikasi Budgeting: Contoh Pemakaian dan Cara Memilih',
    description:
      'Budget yang baik terasa di tanggal 15, bukan di tanggal 30. Contoh budget bulanan dan checklist memilih aplikasinya.',
    url: 'https://www.leosiqra.com/panduan/aplikasi-budgeting',
    type: 'article',
    locale: 'id_ID',
    images: [OG_GAMBAR],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Aplikasi Budgeting: Contoh Pemakaian dan Cara Memilih',
    description:
      'Budget yang baik terasa di tanggal 15, bukan di tanggal 30. Contoh budget bulanan dan checklist memilih aplikasinya.',
    images: [OG_GAMBAR],
  },
};

const faq: GuideFaq[] = [
  {
    q: 'Apa bedanya aplikasi budgeting dengan aplikasi pencatat pengeluaran?',
    a: 'Pencatat pengeluaran memberi tahu ke mana uang sudah pergi. Aplikasi budgeting menambahkan batas di depan: berapa jatah tiap kategori bulan ini, berapa sisanya hari ini, dan kapan Anda mulai mendekati batas. Banyak aplikasi melakukan keduanya, karena budget tidak bisa dipantau tanpa catatan transaksi.',
  },
  {
    q: 'Berapa kategori budget yang ideal?',
    a: 'Untuk mulai, lima sampai delapan kategori pengeluaran sudah cukup. Terlalu banyak kategori membuat setiap batas kecil sekali dan cepat jebol, sehingga Anda berhenti memeriksanya. Pecah kategori hanya kalau satu pos ternyata terlalu besar dan campur aduk.',
  },
  {
    q: 'Bagaimana kalau budget bulan pertama langsung jebol?',
    a: 'Itu wajar dan justru berguna. Bulan pertama menunjukkan angka asli pengeluaran Anda. Naikkan batas yang jelas tidak realistis, turunkan pos yang ternyata longgar, lalu coba lagi bulan berikutnya. Budget yang disesuaikan dua atau tiga kali biasanya jauh lebih bisa dipakai daripada budget yang sempurna di atas kertas.',
  },
  {
    q: 'Apakah aplikasi budgeting perlu tersambung ke rekening bank?',
    a: 'Tidak harus. Transaksi bisa dicatat sendiri secara manual atau dengan bantuan input cepat. Kalau sebuah aplikasi menawarkan sambungan ke bank, baca dulu kebijakan privasinya. Aplikasi budgeting tidak perlu meminta PIN atau password mobile banking Anda.',
  },
];

export default function AplikasiBudgetingPage() {
  return (
    <GuideLayout
      eyebrow="Panduan"
      title="Aplikasi Budgeting: Contoh Pemakaian dan Cara Memilih"
      lead="Aplikasi pencatat memberi tahu ke mana uang sudah pergi. Aplikasi budgeting mencoba menjawab pertanyaan yang lebih berguna: masih boleh belanja berapa sampai gajian nanti? Bedanya terasa di tengah bulan, saat masih ada waktu untuk mengerem. Berikut cara kerjanya, contoh pemakaiannya, dan apa saja yang perlu dicek sebelum memilih aplikasinya."
      updated="1 Januari 2027"
      faq={faq}
      related={{ href: '/panduan/cara-membuat-anggaran-bulanan', label: 'Cara membuat anggaran bulanan' }}
    >
      <h2>Apa yang sebenarnya dikerjakan aplikasi budgeting</h2>
      <p>Tanpa istilah yang rumit, aplikasi budgeting mengerjakan tiga hal:</p>
      <ul>
        <li>
          <strong>Menyimpan batas per kategori.</strong> Misalnya makan Rp1.500.000, transport Rp500.000, jajan
          Rp400.000 untuk satu bulan.
        </li>
        <li>
          <strong>Menghitung sisa dari transaksi yang Anda catat.</strong> Setiap pengeluaran otomatis mengurangi jatah
          kategorinya, jadi Anda tidak perlu menghitung ulang di kepala.
        </li>
        <li>
          <strong>Memberi tanda sebelum batas habis.</strong> Bagian ini yang paling sering diremehkan. Tahu jatah jajan
          tinggal 20% di tanggal 15 jauh lebih berguna daripada tahu jatahnya habis di tanggal 28.
        </li>
      </ul>
      <p>
        Kalau sebuah aplikasi hanya melakukan poin kedua tanpa poin ketiga, Anda tetap harus rajin membukanya sendiri.
        Padahal justru di minggu-minggu sibuk pengeluaran paling mudah lepas kendali.
      </p>

      <h2>Contoh: budget bulanan dicek di tanggal 15</h2>
      <p>
        Angka di bawah ini <strong>ilustrasi</strong>, bukan data pengguna. Gaji Rp4.500.000. Sebesar Rp1.400.000
        sudah disisihkan di awal bulan untuk tabungan dan{' '}
        <Link href="/panduan/dana-darurat">dana darurat</Link>, sisanya Rp3.100.000 dibagi ke lima kategori.
      </p>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Kategori</th>
              <th className="num">Batas</th>
              <th className="num">Terpakai (tgl 15)</th>
              <th className="num">Sisa</th>
              <th className="num">%</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Makan &amp; dapur</td>
              <td className="num">1.500.000</td>
              <td className="num">820.000</td>
              <td className="num">680.000</td>
              <td className="num">55%</td>
            </tr>
            <tr>
              <td>Transport</td>
              <td className="num">500.000</td>
              <td className="num">310.000</td>
              <td className="num">190.000</td>
              <td className="num">62%</td>
            </tr>
            <tr>
              <td>Tagihan (listrik, pulsa, internet)</td>
              <td className="num">450.000</td>
              <td className="num">450.000</td>
              <td className="num">0</td>
              <td className="num">100%</td>
            </tr>
            <tr>
              <td>Jajan &amp; hiburan</td>
              <td className="num">400.000</td>
              <td className="num">350.000</td>
              <td className="num">50.000</td>
              <td className="num">88%</td>
            </tr>
            <tr>
              <td>Kebutuhan rumah</td>
              <td className="num">250.000</td>
              <td className="num">90.000</td>
              <td className="num">160.000</td>
              <td className="num">36%</td>
            </tr>
            <tr>
              <td>
                <strong>Total</strong>
              </td>
              <td className="num">
                <strong>3.100.000</strong>
              </td>
              <td className="num">
                <strong>2.020.000</strong>
              </td>
              <td className="num">
                <strong>1.080.000</strong>
              </td>
              <td className="num">
                <strong>65%</strong>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>
        Sekilas, tagihan yang 100% terlihat paling gawat. Sebenarnya tidak: tagihan memang dibayar sekali di awal
        bulan, jadi angka penuh di sana artinya sudah lunas. Yang perlu diperhatikan justru jajan. Baru separuh bulan
        berjalan, jatahnya sudah terpakai 88%, dan sisa Rp50.000 harus cukup untuk dua minggu.
      </p>
      <p>
        Di sinilah persentase saja bisa menyesatkan. Bandingkan dengan waktu yang sudah lewat: di tanggal 15, kategori
        yang dibelanjakan rutin (makan, transport, jajan) idealnya di sekitar separuh. Makan 55% masih wajar, transport
        62% sedikit cepat, jajan 88% jelas kebablasan. Pilihannya ada dua: rem jajan sampai gajian, atau pindahkan
        sebagian sisa kebutuhan rumah ke jajan dan terima bahwa batas awalnya terlalu kecil. Cara menghitung proyeksi
        akhir bulan dari laju ini ada di panduan{' '}
        <Link href="/panduan/cara-membuat-anggaran-bulanan">cara membuat anggaran bulanan</Link>.
      </p>

      <h2>Metode budget yang bisa dipakai di aplikasi</h2>
      <p>Hampir semua metode budgeting bisa dijalankan dengan batas per kategori:</p>
      <ul>
        <li>
          <strong>Batas per kategori (amplop digital).</strong> Versi digital dari membagi uang ke amplop. Paling mudah
          dipahami dan paling cocok untuk mulai.
        </li>
        <li>
          <strong>50/30/20.</strong> Kebutuhan 50%, keinginan 30%, tabungan 20%. Berguna sebagai titik awal, tapi untuk
          gaji kecil porsi kebutuhan sering lebih dari 50%. Contoh penyesuaiannya ada di panduan{' '}
          <Link href="/panduan/cara-mengatur-gaji">mengatur gaji bulanan</Link>.
        </li>
        <li>
          <strong>Zero-based.</strong> Setiap rupiah dari gaji diberi tugas sampai sisanya nol, termasuk tabungan dan
          cicilan. Lebih ketat, cocok kalau Anda sedang{' '}
          <Link href="/panduan/cara-melunasi-utang">melunasi utang</Link>.
        </li>
      </ul>
      <p>
        Metode mana pun yang dipilih, angka batasnya sebaiknya berasal dari catatan pengeluaran satu atau dua bulan
        terakhir, bukan dari angka ideal. Langkah menyusunnya dijelaskan di{' '}
        <Link href="/panduan/cara-membuat-anggaran-bulanan">cara membuat anggaran bulanan</Link>.
      </p>

      <h2>6 hal yang perlu dicek sebelum memilih aplikasi budgeting</h2>
      <h3>1. Periode budget bisa mengikuti tanggal gajian?</h3>
      <p>
        Kalau gajian tanggal 25, periode budget 1–30 membuat angka di akhir bulan kacau: gaji sudah masuk, tapi
        budgetnya masih menghitung bulan lama. Cek apakah tanggal mulai periode bisa diatur sendiri.
      </p>
      <h3>2. Ada peringatan sebelum batas habis?</h3>
      <p>
        Peringatan di 100% hanya memberi tahu bahwa sudah terlambat. Yang berguna adalah tanda lebih awal, misalnya saat
        sebuah kategori sudah terpakai 80%.
      </p>
      <h3>3. Transfer dan investasi tidak dihitung sebagai belanja?</h3>
      <p>
        Memindahkan uang ke e-wallet atau membeli reksa dana bukan pengeluaran konsumsi. Kalau aplikasi menghitungnya
        sebagai belanja, budget Anda terlihat jebol padahal uangnya masih ada.
      </p>
      <h3>4. Belanja di luar kategori ber-budget kelihatan?</h3>
      <p>
        Pengeluaran sering bocor lewat kategori yang lupa diberi batas, misalnya hadiah, servis motor, atau donasi.
        Aplikasi yang baik tetap menunjukkan berapa belanja yang belum dibatasi, supaya tidak ada yang tersembunyi.
      </p>
      <h3>5. Mencatat transaksinya cepat?</h3>
      <p>
        Budget hanya seakurat catatannya. Kalau mencatat satu jajan terasa merepotkan, transaksi kecil akan terlewat dan
        sisa budget terlihat lebih longgar dari kenyataan. Checklist lengkap soal ini ada di panduan{' '}
        <Link href="/panduan/aplikasi-pencatat-pengeluaran">memilih aplikasi pencatat pengeluaran</Link>.
      </p>
      <h3>6. Biaya dan perangkatnya jelas?</h3>
      <p>
        Cek apa yang gratis, sampai kapan, dan berapa harganya setelah itu. Cek juga apakah aplikasinya ada di HP yang
        Anda pakai, Android atau iPhone, dan apakah datanya sama kalau dibuka dari laptop.
      </p>

      <h2>Kesalahan yang membuat budget ditinggalkan</h2>
      <ul>
        <li>
          <strong>Batas diambil dari angka ideal.</strong> Jajan biasanya Rp600.000 lalu langsung dibatasi Rp200.000.
          Minggu pertama jebol, dan budgetnya tidak dibuka lagi.
        </li>
        <li>
          <strong>Tidak ada pos cadangan.</strong> Selalu ada pengeluaran tak terduga. Pos kecil untuk lain-lain membuat
          satu kejadian tidak merusak seluruh rencana.
        </li>
        <li>
          <strong>Hanya dilihat di akhir bulan.</strong> Budget yang dibuka setelah gajian hanya jadi laporan. Sempatkan
          melihatnya sekali seminggu, atau biarkan peringatan yang mengingatkan.
        </li>
        <li>
          <strong>Menganggap bulan jebol sebagai kegagalan.</strong> Bulan yang jebol memberi tahu batas mana yang tidak
          realistis. Sesuaikan, lalu jalan lagi.
        </li>
      </ul>

      <h2>Budgeting dengan Leosiqra</h2>
      <p>
        Di <strong>Leosiqra</strong>, budget dipasang per kategori pengeluaran dan sisanya dihitung dari transaksi yang
        Anda catat. Tanggal mulai periode bisa disesuaikan dengan tanggal gajian. Leosiqra mengirim notifikasi saat
        sebuah kategori terpakai 80% dan saat sudah habis. Pembelian investasi tidak dihitung sebagai belanja, dan
        kategori yang belum diberi batas tetap ditampilkan beserta jumlah belanjanya. Transaksi dicatat lewat Input
        Cepat: ketik singkat seperti &quot;kopi 25rb&quot;, ucapkan, atau foto struk.
      </p>
      <p>
        Leosiqra ada di Android, iPhone, dan web dengan data yang sama. Semua fitur bisa dicoba gratis 14 hari tanpa
        kartu kredit. Setelah itu langganan mulai Rp15.000 per bulan, jadi Anda bisa memutuskan sendiri setelah
        mencobanya satu periode gajian.
      </p>
      <p>
        <em>Panduan ini bersifat edukasi umum, bukan nasihat keuangan. Sesuaikan dengan kondisi dan tujuan Anda.</em>
      </p>
    </GuideLayout>
  );
}
