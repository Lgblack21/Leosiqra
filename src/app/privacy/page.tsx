import { metaSitus } from '@/lib/metaSitus';
import Link from 'next/link';
import { LegalLayout, type LegalSection } from '@/components/legal/LegalLayout';

export const metadata = metaSitus({
  title: 'Kebijakan Privasi | Leosiqra',
  description:
    'Kebijakan privasi Leosiqra — data apa saja yang kami kumpulkan, bagaimana digunakan, dan hak Anda atas data tersebut.',
  path: '/privacy',
});

const sections: LegalSection[] = [
  {
    id: 'data',
    title: 'Data yang kami kumpulkan',
    content: (
      <ul>
        <li>
          <strong>Data akun:</strong> nama, alamat email, nomor WhatsApp, dan foto profil — yang Anda isi sendiri atau
          yang diberikan Google saat Anda masuk dengan Google.
        </li>
        <li>
          <strong>Data keuangan yang Anda catat:</strong> transaksi, saldo rekening, kartu kredit, investasi, tabungan,
          hutang/piutang, budget, transaksi rutin, kategori, dan catatan lain yang Anda masukkan.
        </li>
        <li>
          <strong>Data kesehatan & tubuh (opsional):</strong> hanya kalau Anda memakai Sehatku atau Olahragaku — mis.
          berat, tinggi, lingkar perut, tahun lahir, jenis kelamin, kondisi kesehatan yang Anda centang, hasil cek, dan
          catatan makan. Dipakai hanya untuk menghitung angka & menyaring saran untuk Anda sendiri, tidak dibagikan ke
          pihak lain kecuali ke penyedia AI saat Anda sendiri memakai fitur AI (mis. analisis foto makanan), dan data
          Olahragaku bisa dihapus kapan saja dari halamannya.
        </li>
        <li>
          <strong>Bukti pembayaran:</strong> gambar bukti transfer saat Anda mengonfirmasi pembayaran paket Pro.
        </li>
        <li>
          <strong>Riwayat percakapan AI:</strong> kalau Anda memakai asisten AI, riwayat chat disimpan (hingga 200 pesan
          terakhir) supaya percakapan bisa dilanjutkan.
        </li>
        <li>
          <strong>Notifikasi bank & e-wallet (opsional, khusus aplikasi Android yang mendukung):</strong> hanya kalau
          Anda memberi izin Akses notifikasi dan memilih aplikasinya. Isi notifikasi dibaca di perangkat Anda dan tidak
          dikirim atau disimpan di server. Yang masuk ke akun Anda hanya jenis dan nominal transaksi, nama toko atau
          pihak terkait, nama aplikasi, dan waktunya, untuk menyiapkan catatan transaksi yang Anda simpan atau tolak
          sendiri. Pembacaan ini juga berjalan saat aplikasi ditutup. Daftar aplikasi terpasang hanya ditampilkan di
          perangkat supaya Anda bisa memilih, tidak dikirim. Notifikasi berisi OTP atau kode dilewati. Izinnya bisa
          dicabut kapan saja di pengaturan Android.
        </li>
        <li>
          <strong>Email bank yang Anda teruskan (opsional):</strong> hanya kalau Anda membuat alamat khusus dan mengatur
          penerusannya sendiri di Gmail. Kami tidak mendapat akses ke kotak masuk Anda. Isi email tidak disimpan. Yang
          disimpan hanya judul, nama pengirim, waktu, dan hasil bacanya (jenis, nominal, nama toko atau pihak terkait),
          untuk menyiapkan catatan transaksi yang Anda simpan atau tolak sendiri. Email yang formatnya belum dikenal
          dibaca model AI melalui OpenRouter dengan nomor rekening dan kartu disamarkan. Email berisi OTP atau kode
          dibuang. Alamatnya bisa diganti atau dihapus kapan saja.
        </li>
        <li>
          <strong>Data teknis dasar:</strong> log login, perangkat/browser yang dipakai, dan langganan notifikasi untuk
          keamanan akun dan pengiriman pengingat.
        </li>
      </ul>
    ),
  },
  {
    id: 'penggunaan',
    title: 'Bagaimana data digunakan',
    content: (
      <>
        <p>Data di atas kami gunakan semata-mata untuk:</p>
        <ul>
          <li>
            Menjalankan fitur aplikasi — pencatatan, rekap, pengingat tagihan, kalkulasi pajak (PPh/SPT), dan portofolio
            investasi Anda.
          </li>
          <li>Memverifikasi pembayaran dan mengaktifkan langganan Pro.</li>
          <li>Menjawab pertanyaan atau kendala yang Anda sampaikan kepada kami.</li>
          <li>Menjaga keamanan akun dan mencegah penyalahgunaan.</li>
        </ul>
        <p>
          Kami <strong>tidak menjual</strong> data pribadi maupun data keuangan Anda kepada pihak mana pun.
        </p>
      </>
    ),
  },
  {
    id: 'pihak-ketiga',
    title: 'Pihak ketiga yang terlibat',
    content: (
      <>
        <p>
          Untuk menjalankan layanan, kami memakai beberapa penyedia berikut. Masing-masing hanya menerima data sejauh
          diperlukan untuk fungsinya:
        </p>
        <ul>
          <li>
            <strong>Cloudflare</strong> — hosting aplikasi, database, dan server.
          </li>
          <li>
            <strong>Google</strong> — login dengan Google (hanya nama, email, dan foto profil dasar).
          </li>
          <li>
            <strong>Penyedia model AI melalui OpenRouter</strong> — saat Anda memakai asisten AI, ketik pintar dengan
            suara, atau foto struk, isi pertanyaan/foto Anda beserta ringkasan data keuangan yang relevan (mis. saldo,
            transaksi terbaru, kategori) dikirim untuk menghasilkan jawaban. Tanpa memakai fitur AI, tidak ada data yang
            dikirim ke sana.
          </li>
          <li>
            <strong>Pengenalan suara</strong> — saat Anda memakai input suara, rekaman singkat ucapan Anda dikirim ke
            model AI (melalui OpenRouter) hanya untuk diubah menjadi teks; rekaman tidak disimpan oleh Leosiqra. Pada
            perangkat yang tidak mendukung, layanan pengenalan suara bawaan perangkat (mis. Google atau Apple) dipakai
            sebagai cadangan.
          </li>
          <li>
            <strong>AI agent pilihan Anda (Leosiqra MCP)</strong> — hanya kalau Anda sendiri menghubungkan akun ke
            Claude, ChatGPT, atau klien MCP lain lewat Profil → Hubungkan ke AI. Data yang dibaca AI tersebut (saldo,
            transaksi, kategori, budget) dikirim ke penyedia AI itu dan tunduk pada kebijakan privasinya. Akses bisa
            diputus kapan saja dari Profil.
          </li>
          <li>
            <strong>Cloudinary</strong> — penyimpanan gambar yang Anda unggah (bukti pembayaran, foto profil, logo).
          </li>
          <li>
            <strong>Resend</strong> — pengiriman email, mis. link reset password, laporan bulanan, dan data transaksi
            yang Anda minta dikirim ke email Anda.
          </li>
          <li>
            <strong>Telegram</strong> — notifikasi internal ke admin saat ada konfirmasi pembayaran (nama, email, paket,
            dan nominal).
          </li>
          <li>
            <strong>Layanan notifikasi browser</strong> — pengiriman notifikasi push ke perangkat yang Anda izinkan.
          </li>
        </ul>
        <p>Masing-masing penyedia terikat kebijakan privasinya sendiri.</p>
      </>
    ),
  },
  {
    id: 'analitik',
    title: 'Statistik kunjungan',
    content: (
      <p>
        Kami memakai Cloudflare Web Analytics untuk menghitung jumlah kunjungan, halaman yang dibuka, dan asal
        pengunjung secara agregat. Layanan ini tidak memakai cookie dan tidak melacak Anda lintas situs. Data keuangan
        yang Anda catat tidak ikut terkirim ke layanan ini. Saat mendaftar, kami juga mencatat dari mana Anda pertama
        kali datang (misalnya tautan video, artikel, atau mesin pencari) supaya tahu promosi mana yang membantu. Yang
        disimpan hanya nama sumber dan halaman pertama, bukan alamat IP.
      </p>
    ),
  },
  {
    id: 'keamanan',
    title: 'Keamanan data',
    content: (
      <p>
        Data disimpan di infrastruktur Cloudflare yang terenkripsi saat disimpan, dan seluruh komunikasi antara
        perangkat Anda dan server kami dienkripsi lewat HTTPS. Password disimpan dalam bentuk hash, sesi login memakai
        cookie aman, dan Anda dapat mengaktifkan verifikasi 2 langkah (Authenticator) — termasuk saat masuk dengan
        Google. Setiap data terikat ke akun Anda dan hanya bisa dibuka lewat sesi login Anda; akses database dibatasi
        untuk administrator yang berwenang.
      </p>
    ),
  },
  {
    id: 'hak',
    title: 'Hak Anda',
    content: (
      <p>
        Anda berhak mengakses, memperbaiki, atau meminta penghapusan data pribadi Anda kapan saja. Seluruh data keuangan
        dapat Anda hapus sendiri lewat <strong>Pengaturan → Privasi &amp; keamanan → Atur ulang data</strong>, dan akun
        bisa Anda hapus sendiri (lihat <a href="#hapus-akun">Hapus akun</a>). Untuk permintaan lain, hubungi kami lewat
        halaman <Link href="/hubungi-kami">Hubungi Kami</Link>.
      </p>
    ),
  },
  {
    id: 'hapus-akun',
    title: 'Hapus akun',
    content: (
      <>
        <p>Anda bisa menghapus akun Leosiqra kapan saja, dari web maupun aplikasi Android/iOS:</p>
        <ul>
          <li>
            <strong>Web:</strong> masuk → <strong>Pengaturan → Privasi &amp; keamanan → Hapus akun</strong>.
          </li>
          <li>
            <strong>Aplikasi:</strong> masuk → tab <strong>Profil</strong> → <strong>Hapus akun</strong> (paling bawah).
          </li>
          <li>
            Ketik kata sandi saat ini (akun Google cukup sesi yang aktif) dan frasa <strong>HAPUS AKUN</strong>.
          </li>
        </ul>
        <p>
          Yang dihapus: akun login, profil, semua data keuangan dan catatan, lampiran & foto, saldo Leosiqra Coin (LSQ),
          dan masa PRO. Penghapusan langsung berlaku dan tidak bisa dibatalkan. Yang tetap disimpan: catatan bahwa
          alamat email Anda menghapus akun pada tanggal tertentu (log keamanan), serta salinan cadangan sistem yang
          terhapus otomatis paling lambat 30 hari. Tidak bisa masuk lagi? Minta penghapusan lewat{' '}
          <Link href="/hubungi-kami">Hubungi Kami</Link> dari alamat email akun Anda.
        </p>
      </>
    ),
  },
  {
    id: 'anak',
    title: 'Anak di bawah umur',
    content: (
      <p>
        Layanan ini tidak ditujukan untuk anak di bawah 17 tahun. Kami tidak dengan sengaja mengumpulkan data dari anak
        di bawah umur.
      </p>
    ),
  },
  {
    id: 'perubahan',
    title: 'Perubahan kebijakan',
    content: (
      <p>
        Kami dapat memperbarui kebijakan ini dari waktu ke waktu. Perubahan penting akan tercermin lewat tanggal
        &quot;Terakhir diperbarui&quot; di atas.
      </p>
    ),
  },
  {
    id: 'hukum',
    title: 'Hukum yang berlaku',
    content: (
      <p>
        Kebijakan ini tunduk pada hukum Republik Indonesia, termasuk Undang-Undang Pelindungan Data Pribadi (UU PDP No.
        27 Tahun 2022).
      </p>
    ),
  },
];

export default function PrivacyPolicyPage() {
  return (
    <LegalLayout
      eyebrow="Privasi"
      title="Kebijakan Privasi"
      updated="19 Desember 2026"
      intro={
        <p>
          Leosiqra (&quot;kami&quot;) menghargai privasi Anda. Halaman ini menjelaskan data apa yang kami kumpulkan saat
          Anda memakai Leosiqra di leosiqra.com dan aplikasinya, bagaimana data itu digunakan, siapa saja yang terlibat,
          dan hak Anda atasnya.
        </p>
      }
      sections={sections}
      footnote="Dokumen ini adalah kebijakan privasi umum untuk layanan Leosiqra dan bukan pengganti konsultasi hukum profesional untuk kebutuhan kepatuhan spesifik."
    />
  );
}
