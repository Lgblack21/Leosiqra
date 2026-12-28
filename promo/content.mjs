// Bank konten video promo. Semua klaim tentang Leosiqra di sini harus SESUAI
// fitur yang benar-benar ada di aplikasi — AI cuma boleh memakai daftar ini.

export const HANDLES = { instagram: "@leosiqra_official", youtube: "Leosiqra", site: "leosiqra.com" };

export const OFFER = "Coba gratis 14 hari, tanpa kartu kredit. Setelah itu langganan mulai Rp15.000/bulan, lebih hemat kalau ambil setahun. Ada di Android, iPhone, dan web.";

export const FEATURES = [
  { id: "quick", name: "Input Cepat", fact: "Catat pengeluaran dalam hitungan detik, cukup ketik misalnya 'kopi 25rb'. Bisa dipasang di layar utama HP.", shots: ["quick"], kunci: ["catat", "ketik"], masalah: "Mau nyatet jajan, tapi aplikasinya kebanyakan langkah.", bisa: "mencatat jajan cukup dengan mengetik satu kalimat pendek" },
  { id: "scan", name: "Scan Struk", fact: "Foto struk belanja, AI membaca total, kategori, dan tanggalnya otomatis.", shots: ["scan"], kunci: ["struk"], masalah: "Struk belanja numpuk dan malas disalin satu-satu.", bisa: "mencatat belanja dengan memfoto struknya" },
  { id: "voice", name: "Catat Pakai Suara", fact: "Ngomong saja, misalnya 'kemarin beli bensin 50 ribu pakai cash', langsung jadi transaksi.", shots: [], kunci: ["suara", "ngomong"], masalah: "Lagi repot, tidak sempat mengetik pengeluaran.", bisa: "mencatat pengeluaran sambil ngomong" },
  { id: "ai", name: "AI Leosiqra", fact: "Asisten AI yang paham data keuanganmu: tanya saldo, di mana paling boros, atau minta tips hemat.", shots: ["ai"], kunci: ["tanya", "leo", "ai"], masalah: "Tahu uangnya habis, tapi tidak tahu habisnya di mana.", bisa: "bertanya soal uangmu dan dijawab dari catatanmu sendiri" },
  { id: "savings", name: "Tabungan & Target", fact: "Bikin target tabungan (misal dana darurat atau liburan) dan pantau progresnya.", shots: ["savings"], kunci: ["tabung", "nabung", "target"], masalah: "Nabung jalan, tapi tidak tahu kurang berapa lagi.", bisa: "melihat progres tiap target tabungan" },
  { id: "budget", name: "Budget per Kategori", fact: "Atur batas belanja per kategori, lihat sisa budget bulan ini.", shots: ["budget", "kategori"], kunci: ["budget", "batas"], masalah: "Baru sadar kebablasan belanja setelah uangnya habis.", bisa: "melihat sisa jatah belanja tiap kategori" },
  { id: "debt", name: "Hutang & Piutang", fact: "Catat hutang, piutang, dan cicilan supaya tidak ada yang lupa.", shots: ["hutang"], kunci: ["hutang", "utang", "piutang", "pinjam"], masalah: "Teman pinjam uang, sama-sama lupa berapa dan kapan.", bisa: "mencatat siapa berutang berapa dan kapan jatuh temponya" },
  { id: "level", name: "Level & Challenge", fact: "Naik Level 1 sampai 10 dengan menyelesaikan challenge, misalnya streak catat 7 hari, setoran tabungan pertama, pasang budget pertama, atau bebas utang.", shots: [], kunci: ["level", "challenge"], masalah: "Semangat nyatet cuma bertahan tiga hari.", bisa: "menjaga kebiasaan mencatat lewat tantangan kecil" },
  { id: "stats", name: "Statistik & Rekap", fact: "Grafik pemasukan dan pengeluaran per kategori, plus rekap tahunan.", shots: ["stats"], kunci: ["statistik", "grafik", "rekap"], masalah: "Catatan banyak, tapi tidak kelihatan polanya.", bisa: "melihat pemasukan dan pengeluaran per kategori dalam grafik" },
  { id: "market", name: "Investasi & Data Pasar", fact: "Pantau saham, deposito, kripto, dan emas dengan harga live.", shots: ["investasi"], kunci: ["investasi", "saham", "emas"], masalah: "Investasi tersebar, totalnya tidak pernah kelihatan.", bisa: "melihat semua investasi dalam satu layar" },
  { id: "recurring", name: "Transaksi Berulang", fact: "Tagihan atau gaji bulanan tercatat otomatis sesuai jadwal.", shots: ["recurring"], kunci: ["rutin", "otomatis", "tagihan"], masalah: "Tiap bulan mencatat tagihan yang sama berulang kali.", bisa: "mencatat gaji dan tagihan bulanan cukup sekali atur" },
  { id: "tax", name: "Pajak Center", fact: "Bantu menyiapkan data SPT tahunan dari catatan keuanganmu.", shots: [], kunci: ["pajak", "spt"], masalah: "Musim lapor pajak, datanya berceceran.", bisa: "menyiapkan data SPT dari catatan yang sudah ada" },
  { id: "langganan", name: "Langgananku", fact: "Kumpulkan semua langganan bulanan di satu layar: total per bulan, total setahun, dan mana yang ditagih berikutnya.", shots: ["langganan"], kunci: ["langganan"], masalah: "Langganan jalan terus, lupa apa saja dan totalnya berapa.", bisa: "melihat semua langganan, totalnya, dan tanggal tagihannya" },
  { id: "usahaku", name: "Usahaku", fact: "Kasir dan pembukuan usaha kecil: omzet, laba, produk terlaris, dan stok, terpisah dari uang pribadi.", shots: ["usahaku"], kunci: ["usaha", "jualan", "toko", "warung"], masalah: "Uang usaha dan uang pribadi campur, untungnya tidak jelas.", bisa: "melihat omzet, laba, dan produk terlaris usahamu" },
  { id: "rapor", name: "Rapor Keuangan", fact: "Keuanganmu dinilai A sampai E dari tujuh indikator, dihitung dari catatanmu sendiri.", shots: ["rapor"], kunci: ["rapor", "nilai"], masalah: "Tidak tahu keuangan sendiri sehat atau tidak.", bisa: "melihat nilai keuanganmu dan bagian yang perlu dibenahi" },
  { id: "olahraga", name: "Olahragaku", fact: "Program latihan, target berat badan, kebiasaan harian, dan contoh menu dalam satu tempat.", shots: ["olahraga"], kunci: ["olahraga", "latihan", "gerak"], masalah: "Niat olahraga ada, tapi bingung mulai dari mana.", bisa: "mengikuti program latihan dan memantau berat badan" },
  { id: "bersama", name: "Dompet Bersama", fact: "Catat uang keluarga, pasangan, atau patungan di satu dompet yang bisa diisi beberapa orang.", shots: ["bersama"], kunci: ["bersama", "berdua", "pasangan", "keluarga"], masalah: "Uang rumah tangga dipakai berdua, catatannya cuma di satu orang.", bisa: "mencatat uang rumah tangga berdua di dompet yang sama" },
  { id: "inbox", name: "Kotak Masuk", fact: "Usulan transaksi dari email atau notifikasi bank (notifikasi khusus Android). Kamu periksa dulu, baru disimpan.", shots: ["inbox"], kunci: ["email", "notifikasi", "kotak masuk"], masalah: "Notifikasi bank masuk terus, tapi tidak pernah dicatat.", bisa: "mengubah pemberitahuan bank jadi catatan setelah kamu periksa" },
  { id: "peta", name: "Peta Belanja", fact: "Lihat di peta tempat-tempat kamu belanja dan berapa totalnya.", shots: ["peta"], kunci: ["peta", "tempat"], masalah: "Lupa sering belanja di mana.", bisa: "melihat di peta tempat uangmu paling sering keluar" },
  { id: "fokus", name: "Fokus bareng Leo", fact: "Timer fokus 15, 25, 50, atau 90 menit ditemani Leo dan musik latar.", shots: ["fokus"], kunci: ["fokus", "timer"], masalah: "Mau kerja, tangan malah buka HP terus.", bisa: "kerja atau belajar dengan timer yang menemani" },
  { id: "kanvas", name: "Kanvas", fact: "Lihat alur uangmu dalam bentuk diagram, dan susun rencana seperti nikah atau dana darurat bab demi bab.", shots: ["kanvas"], kunci: ["rencana", "alur"], masalah: "Rencana besar cuma ada di kepala.", bisa: "menyusun rencana besar jadi langkah-langkah kecil" },
  { id: "stiker", name: "Stikerku", fact: "Ubah angka keuanganmu jadi stiker siap dibagikan ke story.", shots: ["stiker"], kunci: ["stiker"], masalah: "Rekap keuangan bentuknya tabel melulu.", bisa: "mengubah catatan keuangan jadi gambar yang enak dibagikan" },
  { id: "barang", name: "Barangku", fact: "Catat barang yang kamu punya, nilainya sekarang, dan garansinya.", shots: ["barang"], kunci: ["barang", "garansi"], masalah: "Barang banyak, nilainya sekarang berapa tidak tahu.", bisa: "melihat total nilai barang yang kamu punya" },
  { id: "cerita", name: "Cerita Hari Ini", fact: "Jurnal harian satu halaman: suasana hati, foto, dan cerita singkat.", shots: ["cerita"], kunci: ["cerita", "jurnal"], masalah: "Hari-hari lewat begitu saja tanpa sempat ditulis.", bisa: "menulis satu halaman pendek tiap hari" },
  { id: "ladang", name: "Ladangku", fact: "Catat jualan barang bekas, patungan, dan tagihan ke teman, lengkap dengan pesan pengingat.", shots: ["ladang"], kunci: ["tagih", "patungan"], masalah: "Sungkan menagih uang patungan ke teman.", bisa: "menagih patungan dengan pesan yang sudah disiapkan" },
  { id: "sehat", name: "Sehatku", fact: "Catat biaya kesehatan, polis asuransi, klaim, dan jadwal premi.", shots: ["sehat"], kunci: ["kesehatan", "asuransi", "premi"], masalah: "Polis asuransi ada, tapi lupa kapan bayar dan apa isinya.", bisa: "melihat biaya kesehatan, polis, dan jadwal premi" },
  { id: "kartu", name: "Kartu Kredit", fact: "Lihat pemakaian kartu, sisa limit, dan tanggal jatuh tempo.", shots: ["kartu"], kunci: ["kartu"], masalah: "Kartu tinggal gesek, tagihannya baru ketahuan belakangan.", bisa: "melihat pemakaian kartu, sisa limit, dan jatuh temponya" },
  { id: "transactions", name: "Riwayat Transaksi", fact: "Semua uang masuk, keluar, dan transfer dalam satu daftar yang bisa disaring dan dicari.", shots: ["transactions"], kunci: ["transaksi", "riwayat"], masalah: "Lupa kemarin uangnya dipakai buat apa.", bisa: "mencari lagi pengeluaran hari apa saja" },
  { id: "makan", name: "Makan", fact: "Catat makanan, lalu lihat kalori, protein, dan biaya makannya.", shots: ["makan"], kunci: ["makan", "kalori"], masalah: "Tidak tahu seharian makan apa dan habis berapa.", bisa: "memantau kalori sekaligus biaya makan" },
  { id: "wallet", name: "Rekening", fact: "Saldo semua rekening, dompet tunai, dan e-wallet dalam satu layar.", shots: ["wallet", "home"], kunci: ["rekening", "saldo"], masalah: "Uang tersebar di banyak rekening, totalnya cuma dikira-kira.", bisa: "melihat total saldo semua rekening sekaligus" },
  { id: "offline", name: "Catat Tanpa Internet", fact: "Transaksi tetap bisa dicatat saat tidak ada sinyal, lalu tersinkron sendiri begitu online.", shots: ["quick"], kunci: ["sinyal", "internet", "offline"], masalah: "Mau nyatet, sinyalnya hilang.", bisa: "tetap mencatat walau tidak ada sinyal" },
];

// Format video — diputar bergiliran supaya tiap hari beda rasa.
// Prinsip konten (sejak 2026-10-23): NILAI DULU. Video harus berguna
// walaupun nama Leosiqra tidak disebut — penonton dapat angka, cara, atau
// pemahaman baru yang bisa langsung dipakai. Promosi produk hanya di video
// "promo" (±1 dari 3, diatur plan.mjs), dan itu pun cukup 1 scene.
export const FORMATS = {
  hitung: {
    label: "Hitung-hitungan bikin kaget",
    guide: "Satu kebiasaan spesifik + angka nyata (sebut asumsinya), hitung per bulan & per tahun dengan BENAR, lalu kasih 1 alternatif konkret yang menghemat dan berapa hasilnya. Penonton harus bisa mengulang hitungannya sendiri.",
    topics: [
      "ongkir belanja online 4x seminggu", "langganan streaming yang tumpang tindih", "rokok sebungkus sehari dibanding investasi reksa dana", "biaya admin & transfer antar bank setahun",
      "top up game Rp50 ribu tiap minggu", "parkir dan tol harian pekerja Jabodetabek", "beli air galon vs botolan", "paylater 3x cicilan dengan biaya layanan",
      "bunga kartu kredit kalau cuma bayar minimum", "biaya isi bensin naik turun motor vs transportasi umum", "nikahan: biaya rata-rata vs nabung dari sekarang", "nyicil HP 12 bulan vs nabung dulu",
    ],
  },
  studikasus: {
    label: "Studi kasus gaji",
    guide: "Bedah keuangan satu orang fiktif yang realistis (gaji, kota, tanggungan disebut jelas). Tunjukkan alokasi per pos dalam rupiah, di mana bocornya, dan versi yang lebih sehat. Angka harus jumlahnya pas.",
    topics: [
      "gaji UMR Jakarta Rp5,4 juta, belum menikah, ngekos", "gaji Rp3,5 juta di kota kecil, tinggal sama ortu", "pasangan baru menikah, gaji gabungan Rp12 juta", "freelancer penghasilan Rp4–9 juta tidak tetap",
      "fresh graduate gaji pertama Rp6 juta", "ojol penghasilan harian", "guru honorer Rp2,5 juta + les privat", "karyawan Rp8 juta dengan cicilan motor & KPR",
    ],
  },
  tips: {
    label: "Cara praktis",
    guide: "Satu masalah spesifik, 3 langkah yang bisa dikerjakan HARI INI (angka, contoh nyata, bukan nasihat umum seperti 'hemat' atau 'buat anggaran'). Penonton harus bisa menyimpan video ini sebagai panduan.",
    topics: [
      "dana darurat dari nol dengan gaji pas-pasan", "menghadapi tanggal tua 10 hari terakhir", "berhenti checkout impulsif saat flash sale", "melunasi beberapa hutang: metode snowball vs avalanche",
      "mengelola THR biar tidak habis seminggu", "anak kos biar uang bulanan cukup", "negosiasi kenaikan gaji pertama", "persiapan keuangan sebelum resign",
      "cara cek pinjol & investasi legal di OJK", "atur keuangan kalau gaji telat",
    ],
  },
  mitos: {
    label: "Mitos vs Fakta",
    guide: "Satu mitos keuangan populer, dipatahkan dengan fakta yang akurat + 1 contoh angka. Jangan menghakimi penonton.",
    topics: [
      "gaji kecil tidak bisa menabung", "investasi harus modal besar", "kartu kredit selalu buruk", "cicilan 0% pasti untung",
      "emas pasti naik terus", "deposito lebih aman dari SBN", "asuransi itu buang uang", "nabung cukup dari sisa gaji",
    ],
  },
  kuis: {
    label: "Kuis cepat",
    guide: "Satu pertanyaan pilihan ganda yang jawabannya mengejutkan tapi benar, lalu penjelasan singkat dengan angka. Ajak penonton jawab di komentar sebelum jawaban muncul.",
    topics: [
      "berapa idealnya dana darurat", "bunga majemuk 10 tahun", "pajak bunga deposito vs kupon SBN", "berapa persen gaji maksimal untuk cicilan",
      "biaya sebenarnya cicilan 0% dengan biaya admin", "berapa lama uang Rp10 juta habis kalau jajan Rp50 ribu sehari",
    ],
  },
  salahkaprah: {
    label: "Salah kaprah yang sering terjadi",
    guide: "Satu kesalahan keuangan yang umum dan relatable ('gue dulu juga gini'), kenapa merugikan (angka), dan cara yang benar. Nada santai, bukan menggurui.",
    topics: [
      "ambil KTA buat liburan", "beli barang karena diskon, bukan butuh", "tidak bedakan rekening tabungan dan rekening harian", "bayar kartu kredit cuma minimum",
      "investasi ikut-ikutan teman", "tidak punya catatan pengeluaran tapi merasa boros", "pakai paylater untuk kebutuhan harian", "nabung di celengan tanpa target",
    ],
  },
  pov: {
    label: "POV / relatable",
    guide: "Situasi relatable ('POV: ...') yang bikin penonton merasa 'ini gue banget', lalu 1–2 cara konkret keluar dari situasi itu.",
    topics: [
      "gajian tapi tanggal 20 sudah menipis", "lupa uang habis ke mana", "ditanya pasangan uangnya ke mana", "baru sadar langganan dobel",
      "tagihan kartu kredit bikin kaget", "diajak nongkrong pas lagi bokek", "teman pinjam uang tidak balik",
    ],
  },
  fitur: {
    label: "Pamer fitur",
    guide: "Satu masalah nyata → satu fitur Leosiqra menyelesaikannya di layar HP. Video PROMO — boleh menyebut penawaran.",
    topics: FEATURES.map((f) => `fitur ${f.name}`),
  },
};

// Video PROMO hanya format "fitur" + video yang diberi slot promo (lihat plan.mjs).
export const FORMAT_ORDER = ["hitung", "studikasus", "fitur", "tips", "salahkaprah", "kuis", "mitos", "pov"];

// Naskah cadangan kalau AI tidak tersedia (saldo habis/gangguan). Visual tetap
// diacak, jadi video tetap terasa beda walaupun naskahnya dari sini.
export const FALLBACK_SCRIPTS = [
  {
    format: "hitung", topic: "jajan kopi kekinian tiap hari",
    scenes: [
      { type: "hook", text: "Kopi 25 ribu, tiap hari kerja", emoji: "☕", say: "Kopi dua puluh lima ribu, tiap hari kerja. Ayo kita hitung beneran." },
      { type: "number", label: "Setahun (22 hari kerja/bulan)", prefix: "Rp", to: 6600000, suffix: "", say: "Dua puluh dua hari kerja sebulan, setahun jadi enam koma enam juta." },
      { type: "list", title: "Nggak harus berhenti", items: ["Seduh sendiri 3 hari", "Beli 2 hari aja", "Hemat ±Rp3,9 jt/tahun"], say: "Nggak usah berhenti. Seduh sendiri tiga hari, beli dua hari. Hematnya hampir empat juta setahun." },
      { type: "cta", text: "Kebiasaanmu yang mana?", button: "Simpan video ini", say: "Komen kebiasaan kecilmu, nanti aku hitungin. Simpan video ini ya!" },
    ],
    caption: "Kopi Rp25rb × 22 hari kerja × 12 bulan = Rp6,6 juta ☕ Nggak perlu berhenti total — beli 2x seminggu aja udah hemat ±Rp3,9 juta/tahun. Komen kebiasaanmu, aku hitungin!",
    hashtags: ["#keuangan", "#tipshemat", "#literasikeuangan", "#financialtips", "#hitunghitungan"],
  },
  {
    format: "tips", topic: "dana darurat dari nol dengan gaji pas-pasan",
    scenes: [
      { type: "hook", text: "Dana darurat dari Rp0", emoji: "🚨", say: "Gaji pas-pasan, dana darurat masih nol. Mulai dari sini." },
      { type: "list", title: "Mulai minggu ini", items: ["Target awal: 1x pengeluaran", "Auto-transfer 10% saat gajian", "Rekening terpisah, tanpa kartu"], say: "Target awal cukup satu kali pengeluaran. Sisihkan sepuluh persen pas gajian, taruh di rekening terpisah tanpa kartu." },
      { type: "number", label: "Gaji Rp4 jt × 10% × 12 bln", prefix: "Rp", to: 4800000, suffix: "", say: "Gaji empat juta, sepuluh persen, setahun sudah empat koma delapan juta." },
      { type: "cta", text: "Mulai gajian nanti", button: "Simpan video ini", say: "Simpan video ini, biar gajian nanti langsung jalan." },
    ],
    caption: "Dana darurat nggak harus langsung 6x gaji 🚨 Mulai target 1x pengeluaran dulu, sisihkan 10% di awal gajian, pisahkan rekeningnya. Simpan buat gajian nanti!",
    hashtags: ["#danadarurat", "#tipskeuangan", "#nabung", "#gajiumr", "#literasikeuangan"],
  },
  {
    format: "mitos", topic: "cicilan 0% pasti untung",
    scenes: [
      { type: "hook", text: "Cicilan 0% = gratis?", emoji: "🤔", say: "Cicilan nol persen itu pasti untung? Belum tentu." },
      { type: "mythfact", myth: "0% berarti tanpa biaya", fact: "Cek biaya admin & harga barang", say: "Sering ada biaya admin, dan harga barangnya kadang lebih mahal dari bayar tunai." },
      { type: "number", label: "Admin 2,5% dari HP Rp4 jt", prefix: "Rp", to: 100000, suffix: "", say: "Biaya admin dua koma lima persen dari empat juta, itu seratus ribu." },
      { type: "cta", text: "Bandingkan dulu", button: "Kirim ke temanmu", say: "Kirim ke teman yang lagi mau nyicil HP!" },
    ],
    caption: "Cicilan 0% belum tentu gratis 🤔 Cek biaya admin, biaya layanan, dan bandingkan dengan harga tunai sebelum checkout.",
    hashtags: ["#mitosfakta", "#cicilan", "#paylater", "#literasikeuangan", "#tipskeuangan"],
  },
  {
    format: "kuis", topic: "berapa idealnya dana darurat",
    scenes: [
      { type: "hook", text: "Kuis cepat!", emoji: "🧠", say: "Kuis cepat! Jawab di kolom komentar sebelum jawabannya muncul." },
      { type: "quiz", question: "Idealnya dana darurat lajang berapa?", options: ["1x pengeluaran", "3–6x pengeluaran", "Setahun gaji"], answer: 1, say: "Idealnya dana darurat untuk yang masih lajang berapa? Jawabannya, tiga sampai enam kali pengeluaran bulanan." },
      { type: "list", title: "Kalau sudah menikah", items: ["Tanpa anak: 6x", "Punya anak: 9–12x", "Freelancer: 12x"], say: "Menikah enam kali, punya anak sembilan sampai dua belas kali, freelancer dua belas kali." },
      { type: "cta", text: "Benar gak jawabanmu?", button: "Follow buat kuis besok", say: "Benar nggak jawabanmu? Follow buat kuis besok!" },
    ],
    caption: "Kamu jawab apa? 🧠 Dana darurat ideal: lajang 3–6x pengeluaran, menikah 6x, punya anak 9–12x, freelancer 12x.",
    hashtags: ["#kuiskeuangan", "#danadarurat", "#literasikeuangan", "#tipskeuangan", "#financialplanning"],
  },
  {
    format: "pov", topic: "gajian tapi tanggal 20 sudah menipis",
    scenes: [
      { type: "hook", text: "POV: baru tanggal 20…", emoji: "🫠", say: "P O V, baru tanggal dua puluh, saldo udah tipis." },
      { type: "list", title: "Pas gajian berikutnya", items: ["Bayar tagihan & tabung dulu", "Sisa dibagi 4 minggu", "Jatah mingguan di e-money terpisah"], say: "Gajian berikutnya, bayar tagihan dan tabung dulu. Sisanya bagi empat minggu, taruh jatah mingguan di dompet terpisah." },
      { type: "number", label: "Contoh: sisa Rp2 jt / 4 minggu", prefix: "Rp", to: 500000, suffix: "/minggu", say: "Sisa dua juta, berarti lima ratus ribu per minggu. Habis, ya berhenti." },
      { type: "cta", text: "Tag teman yang relate", button: "Simpan video ini", say: "Tag temen yang tanggal dua puluh udah begini!" },
    ],
    caption: "Tanggal tua datang lebih cepat? 🫠 Coba sistem jatah mingguan: tagihan & tabungan dulu, sisanya dibagi 4. Tag temen yang relate!",
    hashtags: ["#tanggaltua", "#relatable", "#keuangan", "#budgeting", "#tipshemat"],
  },
  {
    format: "fitur", topic: "fitur Level & Challenge",
    scenes: [
      { type: "hook", text: "Nyatet uang tapi berasa main game?", emoji: "🎮", say: "Nyatet keuangan tapi berasa main game?" },
      { type: "phone", screen: "level", text: "Naik level!", say: "Selesaikan challenge, kumpulkan XP, dan naik sampai level sepuluh." },
      { type: "list", title: "Challenge-nya", items: ["Streak catat 7 hari", "Setoran tabungan pertama", "Pasang budget pertama"], say: "Mulai dari catat tujuh hari berturut-turut, setoran tabungan pertama, sampai pasang budget." },
      { type: "cta", text: "Level berapa kamu?", button: "Coba gratis 14 hari", say: "Coba gratis, dan follow untuk update fitur!" },
    ],
    caption: "Siapa bilang ngatur uang ngebosenin? 🎮 Naik level sambil rapiin keuangan!",
    hashtags: ["#gamification", "#aplikasikeuangan", "#catatankeuangan", "#produktif", "#leosiqra"],
  },
];

export const FALLBACK_CAPTION_TAIL =
  "\n\n📲 Coba gratis 14 hari di leosiqra.com — tanpa kartu kredit.\nIG: @leosiqra_official · YouTube: Leosiqra";

// Video NILAI tidak beriklan di caption — cukup identitas akun.
export const VALUE_CAPTION_TAIL = "\n\nFollow @leosiqra_official buat hitung-hitungan uang tiap hari 💸";
