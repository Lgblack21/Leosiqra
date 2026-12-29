import type { Bahasa } from '@/lib/bahasaDepan';

export type KunciLayanan = 'olahragaku' | 'usahaku' | 'input-cepat';
type Pasangan = { judul: string; isi: string };
export type IsiLayanan = {
  slogan: string;
  pembuka: string;
  buat: string[];
  fitur: Pasangan[];
  cara?: Pasangan[];
  catatanPasang: string;
  tanya: Pasangan[];
};

export const LAYANAN: Record<
  KunciLayanan,
  { nama: string; ikon: string; alamat: string; pasang: 'olahragaku' | 'tim' | 'input-cepat'; gambar: string[]; judulSeo: string; ringkasSeo: string }
> = {
  olahragaku: {
    nama: 'Olahragaku',
    ikon: '/images/ikon/olahragaku-192.png',
    alamat: '/olahragaku',
    pasang: 'olahragaku',
    gambar: ['/images/situs/layanan/olahragaku-1.webp', '/images/situs/layanan/olahragaku-2.webp'],
    judulSeo: 'Olahragaku: Apa Itu, Isinya, dan Cara Pasang | Leosiqra',
    ringkasSeo: 'Olahragaku dari Leosiqra: jadwal latihan, kebiasaan harian, catatan makan, dan timbangan. Versi PWA, dipasang dari Chrome atau Safari.',
  },
  usahaku: {
    nama: 'Usahaku',
    ikon: '/images/ikon/tim-192.png',
    alamat: '/tim',
    pasang: 'tim',
    gambar: ['/images/situs/layanan/usahaku-1.webp', '/images/situs/layanan/usahaku-2.webp'],
    judulSeo: 'Usahaku: Kasir dan Pembukuan Usaha, Cara Pasang | Leosiqra',
    ringkasSeo: 'Usahaku dari Leosiqra: kasir, stok, kas, dan laporan usaha kecil, plus aplikasi Tim untuk karyawan. Versi PWA, dipasang dari Chrome atau Safari.',
  },
  'input-cepat': {
    nama: 'Input Cepat',
    ikon: '/images/ikon/input-cepat-192.png',
    alamat: '/input-cepat',
    pasang: 'input-cepat',
    gambar: ['/images/situs/layanan/input-cepat-1.webp'],
    judulSeo: 'Input Cepat: Catat Transaksi dari Layar Utama HP | Leosiqra',
    ringkasSeo: 'Input Cepat dari Leosiqra: catat pemasukan dan pengeluaran lewat ketik, suara, atau foto struk. Versi PWA, dipasang dari Chrome atau Safari.',
  },
};
export const URUTAN_LAYANAN: KunciLayanan[] = ['olahragaku', 'usahaku', 'input-cepat'];

export const TEKS_LAYANAN = {
  id: {
    versi: 'Versi PWA',
    pasang: 'Pasang {a}',
    lihatCara: 'Lihat cara pasangnya',
    pwaJudul: 'Ini versi PWA, bukan aplikasi dari Play Store atau App Store',
    pwaIsi:
      'PWA itu halaman web yang bisa dipasang ke layar utama HP dan dibuka layar penuh seperti aplikasi. Kalau kamu cari {a} di Play Store atau App Store, belum ada. Memasangnya dari Chrome di Android, atau Safari di iPhone.',
    pwaPoin: [
      'Alamat resminya hanya di leosiqra.com.',
      'Tidak perlu unduh file APK.',
      'Isinya diperbarui sendiri, jadi tidak ada tombol update.',
      'Menghapusnya sama seperti aplikasi biasa: tahan ikonnya, lalu hapus.',
    ],
    buatApa: 'Buat apa?',
    isinya: 'Isinya apa saja',
    caraPakai: 'Siapa pakai yang mana',
    caraPasang: 'Cara memasang',
    caraSub: 'Ikuti gerakannya, atau ketuk salah satu langkah untuk melihatnya lagi.',
    dariApp: 'Memasangnya harus dari browser HP. Salin alamat ini, lalu tempel di Chrome (Android) atau Safari (iPhone):',
    dalamLain: 'Halaman ini terbuka di dalam aplikasi lain, jadi belum bisa memasang. Salin alamat ini, lalu buka di {b}:',
    komputer: 'Kamu sedang di komputer. Arahkan kamera HP ke QR ini, lalu ikuti langkahnya di HP.',
    salin: 'Salin alamat',
    tersalin: 'Tersalin',
    gagalSalin: 'Belum tersalin. Tahan alamatnya untuk menyalin.',
    tanya: 'Yang sering ditanyakan',
    lain: 'Aplikasi Leosiqra lainnya',
    contoh: 'Gambar layar memakai data contoh.',
    altGambar: 'Tampilan {a} di HP (data contoh)',
    altQr: 'QR ke {a}',
  },
  en: {
    versi: 'PWA version',
    pasang: 'Install {a}',
    lihatCara: 'See how to install it',
    pwaJudul: 'This is a PWA, not an app from the Play Store or App Store',
    pwaIsi:
      'A PWA is a web page you can add to your home screen and open full screen like an app. You won’t find {a} in the Play Store or App Store yet. Install it from Chrome on Android, or Safari on iPhone.',
    pwaPoin: [
      'The only official address is leosiqra.com.',
      'There is no APK file to download.',
      'It updates itself, so there is no update button.',
      'Remove it like any other app: hold the icon, then delete it.',
    ],
    buatApa: 'What is it for?',
    isinya: 'What’s inside',
    caraPakai: 'Who uses which one',
    caraPasang: 'How to install',
    caraSub: 'Follow the animation, or tap a step to see it again.',
    dariApp: 'You need your phone’s browser to install it. Copy this address and paste it in Chrome (Android) or Safari (iPhone):',
    dalamLain: 'This page is open inside another app, so it can’t install anything. Copy this address and open it in {b}:',
    komputer: 'You’re on a computer. Point your phone camera at this QR code, then follow the steps on your phone.',
    salin: 'Copy address',
    tersalin: 'Copied',
    gagalSalin: 'Not copied yet. Hold the address to copy it.',
    tanya: 'Common questions',
    lain: 'Other Leosiqra apps',
    contoh: 'Screens show sample data.',
    altGambar: '{a} on a phone (sample data)',
    altQr: 'QR code to {a}',
  },
  zh: {
    versi: 'PWA 版本',
    pasang: '安装 {a}',
    lihatCara: '查看安装方法',
    pwaJudul: '这是 PWA 版本，不是 Play Store 或 App Store 里的应用',
    pwaIsi:
      'PWA 是可以添加到手机主屏幕、像应用一样全屏打开的网页。目前在 Play Store 和 App Store 里找不到 {a}。安卓请用 Chrome 安装，iPhone 请用 Safari。',
    pwaPoin: ['官方地址只有 leosiqra.com。', '不需要下载 APK 文件。', '内容会自动更新，没有更新按钮。', '删除方法和普通应用一样：长按图标，然后删除。'],
    buatApa: '有什么用？',
    isinya: '包含哪些功能',
    caraPakai: '谁用哪一个',
    caraPasang: '安装方法',
    caraSub: '跟着动画操作，或点击某一步重新查看。',
    dariApp: '需要用手机浏览器安装。复制这个地址，粘贴到 Chrome（安卓）或 Safari（iPhone）：',
    dalamLain: '此页面在其他应用内打开，无法安装。请复制地址，在 {b} 中打开：',
    komputer: '你正在使用电脑。用手机相机扫描这个二维码，然后在手机上按步骤操作。',
    salin: '复制地址',
    tersalin: '已复制',
    gagalSalin: '尚未复制。请长按地址进行复制。',
    tanya: '常见问题',
    lain: 'Leosiqra 的其他应用',
    contoh: '截图使用示例数据。',
    altGambar: '{a} 手机界面（示例数据）',
    altQr: '{a} 的二维码',
  },
} satisfies Record<Bahasa, Record<string, string | string[]>>;

export const ISI_LAYANAN: Record<KunciLayanan, Record<Bahasa, IsiLayanan>> = {
  olahragaku: {
    id: {
      slogan: 'Olahraga, makan, dan timbangan di satu tempat',
      pembuka:
        'Niat olahraga biasanya ada. Yang bikin berhenti itu bingung: hari ini gerakan apa, makannya bagaimana, sudah sampai mana. Olahragaku menjawab tiga hal itu tiap kali dibuka, tanpa tercampur dengan catatan keuanganmu.',
      buat: [
        'Kamu yang mau mulai olahraga di rumah tapi tidak tahu mulai dari mana.',
        'Kamu yang kerjanya shift. Jadwal latihan dan makannya ikut jam kerjamu.',
        'Kamu yang sedang menjaga berat badan dan mau melihat perjalanannya, bukan cuma angka hari ini.',
      ],
      fitur: [
        { judul: 'Program', isi: 'Isi tinggi, berat, dan targetmu. Kebutuhan kalori dan proteinnya dihitung dari situ.' },
        { judul: 'Jadwal', isi: 'Urutan hari dari bangun sampai tidur: kapan makan, kapan gerak, dan contoh menunya.' },
        { judul: 'Kebiasaan', isi: 'Target kecil seperti minum 8 gelas atau jalan 6.000 langkah, dicentang tiap hari.' },
        { judul: 'Makan', isi: 'Foto piringmu, lalu Leo memperkirakan kalori dan gizinya.' },
        { judul: 'Latihan', isi: 'Latihan hari ini dan kumpulan gerakan yang disaring sesuai kondisi tubuhmu.' },
        { judul: 'Metode dan progres', isi: 'Baca 20 metode diet sebelum memilih, lalu pantau berat badan dari waktu ke waktu.' },
      ],
      catatanPasang: 'Setelah terpasang, masuk dengan akun Leosiqra kamu. Belum punya? Daftarnya di leosiqra.com.',
      tanya: [
        { judul: 'Apakah catatan keuanganku kelihatan di sini?', isi: 'Tidak. Olahragaku hanya membuka olahraga, makan, dan timbangan. Akunnya sama, isinya dipisah.' },
        { judul: 'Langkah kaki terbaca otomatis dari jam tangan?', isi: 'Belum. Untuk sekarang langkahnya diisi sendiri, misalnya disalin dari Google Fit atau Samsung Health.' },
        { judul: 'Ini pengganti dokter?', isi: 'Bukan. Hitungannya perkiraan umum. Kalau kamu punya penyakit, sedang hamil, atau minum obat rutin, tanyakan dulu ke dokter.' },
      ],
    },
    en: {
      slogan: 'Workouts, meals and weight in one place',
      pembuka:
        'Wanting to exercise is rarely the problem. People stop because they don’t know what to do today, what to eat, or how far they’ve come. Olahragaku answers those three every time you open it, kept apart from your money records.',
      buat: [
        'You want to start exercising at home but don’t know where to begin.',
        'You work shifts. The workout and meal schedule follows your working hours.',
        'You’re watching your weight and want to see the whole journey, not just today’s number.',
      ],
      fitur: [
        { judul: 'Program', isi: 'Enter your height, weight and goal. Your calorie and protein needs are worked out from there.' },
        { judul: 'Schedule', isi: 'Your day from waking up to bedtime: when to eat, when to move, and sample meals.' },
        { judul: 'Habits', isi: 'Small goals like 8 glasses of water or 6,000 steps, ticked off every day.' },
        { judul: 'Meals', isi: 'Snap your plate and Leo estimates the calories and nutrition.' },
        { judul: 'Workouts', isi: 'Today’s workout and a library of moves filtered to suit your body.' },
        { judul: 'Methods and progress', isi: 'Read about 20 diet methods before choosing, then follow your weight over time.' },
      ],
      catatanPasang: 'Once installed, log in with your Leosiqra account. Don’t have one? Sign up at leosiqra.com.',
      tanya: [
        { judul: 'Can people see my money records here?', isi: 'No. Olahragaku only opens workouts, meals and weight. The account is shared, the contents are separate.' },
        { judul: 'Does it read steps from my smartwatch?', isi: 'Not yet. For now you enter steps yourself, for example copied from Google Fit or Samsung Health.' },
        { judul: 'Does it replace a doctor?', isi: 'No. The numbers are general estimates. If you have a condition, are pregnant or take regular medication, ask your doctor first.' },
      ],
    },
    zh: {
      slogan: '运动、饮食和体重，都在一个地方',
      pembuka: '想运动的人很多，坚持不下来往往是因为不知道今天练什么、吃什么、进展到哪里。每次打开 Olahragaku 都能看到这三个答案，而且不会和你的账目混在一起。',
      buat: ['想在家开始运动，却不知道从哪里入手的人。', '上轮班的人。训练和用餐时间会配合你的工作时间。', '正在控制体重，想看到完整变化而不只是今天数字的人。'],
      fitur: [
        { judul: '计划', isi: '填写身高、体重和目标，系统据此计算你需要的热量和蛋白质。' },
        { judul: '日程', isi: '从起床到睡觉的安排：什么时候吃、什么时候动，还有菜单示例。' },
        { judul: '习惯', isi: '喝 8 杯水、走 6,000 步这样的小目标，每天打勾。' },
        { judul: '饮食', isi: '拍下餐盘，Leo 会估算热量和营养。' },
        { judul: '训练', isi: '今天的训练，以及按你的身体状况筛选的动作库。' },
        { judul: '方法与进度', isi: '先了解 20 种饮食方法再选择，然后长期跟踪体重。' },
      ],
      catatanPasang: '安装后用你的 Leosiqra 账户登录。还没有账户？请到 leosiqra.com 注册。',
      tanya: [
        { judul: '这里会显示我的财务记录吗？', isi: '不会。Olahragaku 只有运动、饮食和体重。账户相同，内容分开。' },
        { judul: '能自动读取智能手表的步数吗？', isi: '暂时不能。目前需要自己填写，例如从 Google Fit 或 Samsung Health 抄过来。' },
        { judul: '它能代替医生吗？', isi: '不能。这些数字只是一般估算。如果你有疾病、怀孕或长期服药，请先咨询医生。' },
      ],
    },
  },
  usahaku: {
    id: {
      slogan: 'Kasir dan pembukuan usaha, terpisah dari uang pribadi',
      pembuka:
        'Warung ramai tapi uangnya tidak kelihatan? Sering kali karena uang toko dan uang dapur ada di dompet yang sama. Usahaku memisahkan keduanya, lalu menghitung omzet, biaya, dan sisa kasnya.',
      buat: [
        'Pemilik warung, kafe, online shop, jasa, sampai kue rumahan yang mencatat sendiri.',
        'Pemilik yang punya karyawan dan mau penjualannya tercatat tanpa memberi akses ke akun pribadi.',
        'Karyawan yang butuh kasir di HP-nya sendiri.',
      ],
      fitur: [
        { judul: 'Kasir', isi: 'Ketuk produk, terima pembayaran, struknya langsung jadi.' },
        { judul: 'Stok dan resep', isi: 'Bahan berkurang sendiri saat produk terjual, dan yang menipis diberi tanda.' },
        { judul: 'Pesanan dan bon', isi: 'Siapa yang belum bayar, dan uang marketplace mana yang belum cair.' },
        { judul: 'Kas dan biaya', isi: 'Setor modal, ambil uang, bayar supplier. Semuanya di buku usaha, bukan di rekening pribadi.' },
        { judul: 'Tutup kasir', isi: 'Hitung uang di laci, langsung ketahuan pas atau selisih.' },
        { judul: 'Laporan', isi: 'Omzet dan produk terlaris per periode, bisa diunduh ke Excel.' },
      ],
      cara: [
        { judul: 'Pemilik: lewat Leosiqra', isi: 'Buka Leosiqra, pilih Usahaku, lalu buat tokomu. Tidak ada aplikasi tambahan yang perlu dipasang.' },
        { judul: 'Karyawan: lewat aplikasi Tim', isi: 'Pemilik membuat akun karyawan di Usahaku, bagian Tim. Karyawan memasang Tim di HP-nya, lalu masuk dengan username dan sandi itu.' },
      ],
      catatanPasang: 'Yang dipasang di sini adalah aplikasi Tim untuk karyawan, dan namanya di layar utama juga “Tim”. Kalau kamu pemiliknya, cukup buka Usahaku dari Leosiqra.',
      tanya: [
        { judul: 'Karyawan bisa melihat uang pribadiku?', isi: 'Tidak. Akun Tim hanya membuka usaha yang kamu pilihkan, sesuai jabatannya.' },
        { judul: 'Bisa punya lebih dari satu usaha?', isi: 'Bisa. Tiap usaha punya produk, stok, dan kas sendiri.' },
        { judul: 'Karyawan lupa sandi, bagaimana?', isi: 'Pemilik yang mengaturnya ulang dari Usahaku, bagian Tim.' },
      ],
    },
    en: {
      slogan: 'Checkout and bookkeeping, apart from your personal money',
      pembuka:
        'Busy shop, but the money never seems to be there? Often the shop’s cash and the household’s cash sit in the same wallet. Usahaku separates them, then works out sales, costs and what is left.',
      buat: [
        'Owners of food stalls, cafes, online shops, services or home bakeries who keep their own books.',
        'Owners with staff who want sales recorded without handing over their personal account.',
        'Staff who need a checkout on their own phone.',
      ],
      fitur: [
        { judul: 'Checkout', isi: 'Tap the products, take payment, and the receipt is ready.' },
        { judul: 'Stock and recipes', isi: 'Ingredients go down as products sell, and low items are flagged.' },
        { judul: 'Orders and tabs', isi: 'Who hasn’t paid, and which marketplace money hasn’t arrived.' },
        { judul: 'Cash and costs', isi: 'Add capital, take money out, pay suppliers. All in the business book, not your personal account.' },
        { judul: 'Closing the till', isi: 'Count the cash in the drawer and see at once whether it matches.' },
        { judul: 'Reports', isi: 'Sales and best sellers for any period, downloadable to Excel.' },
      ],
      cara: [
        { judul: 'Owners: inside Leosiqra', isi: 'Open Leosiqra, choose Usahaku, then create your shop. There is nothing extra to install.' },
        { judul: 'Staff: the Tim app', isi: 'The owner creates a staff account in Usahaku, under Team. Staff install Tim on their phone and log in with that username and password.' },
      ],
      catatanPasang: 'What you install here is the Tim app for staff, and it is called “Tim” on the home screen. If you own the business, just open Usahaku from Leosiqra.',
      tanya: [
        { judul: 'Can staff see my personal money?', isi: 'No. A staff account only opens the shops you choose for it, according to its role.' },
        { judul: 'Can I have more than one business?', isi: 'Yes. Each one has its own products, stock and cash.' },
        { judul: 'What if staff forget the password?', isi: 'The owner resets it in Usahaku, under Team.' },
      ],
    },
    zh: {
      slogan: '收银和记账，与个人的钱分开',
      pembuka: '店里很忙，却看不到钱？常见原因是店里的钱和家里的钱放在同一个钱包。Usahaku 把两者分开，再算出营业额、成本和剩余现金。',
      buat: ['自己记账的小吃店、咖啡馆、网店、服务业或家庭烘焙店主。', '有员工，希望记录销售又不想交出个人账户的店主。', '需要在自己手机上收银的员工。'],
      fitur: [
        { judul: '收银', isi: '点选商品、收款，小票马上生成。' },
        { judul: '库存与配方', isi: '商品售出时原料自动减少，快用完的会有提示。' },
        { judul: '订单与赊账', isi: '谁还没付款，哪些电商平台的钱还没到账。' },
        { judul: '现金与费用', isi: '投入资金、取钱、付供应商，都记在生意账本里，不进个人账户。' },
        { judul: '关账', isi: '清点抽屉里的现金，马上知道是否相符。' },
        { judul: '报表', isi: '按时间段查看营业额和畅销商品，可下载为 Excel。' },
      ],
      cara: [
        { judul: '店主：在 Leosiqra 里使用', isi: '打开 Leosiqra，选择 Usahaku，然后创建店铺。不需要另外安装应用。' },
        { judul: '员工：使用 Tim 应用', isi: '店主在 Usahaku 的“团队”中创建员工账户。员工在自己手机上安装 Tim，用该用户名和密码登录。' },
      ],
      catatanPasang: '这里安装的是给员工用的 Tim 应用，主屏幕上的名称也是“Tim”。如果你是店主，直接从 Leosiqra 打开 Usahaku 即可。',
      tanya: [
        { judul: '员工能看到我的个人财务吗？', isi: '不能。员工账户只能按职位打开你指定的店铺。' },
        { judul: '可以有多个生意吗？', isi: '可以。每个生意都有自己的商品、库存和现金。' },
        { judul: '员工忘记密码怎么办？', isi: '由店主在 Usahaku 的“团队”中重设。' },
      ],
    },
  },
  'input-cepat': {
    id: {
      slogan: 'Buka, tulis satu kalimat, selesai',
      pembuka:
        'Catatan keuangan paling sering bolong karena mau mencatat saja harus buka menu ini dan itu. Input Cepat cuma punya satu tugas: begitu dibuka, form catatnya langsung ada.',
      buat: [
        'Kamu yang sering lupa mencatat jajan, parkir, dan ongkir.',
        'Kamu yang mau mencatat di kasir, sebelum HP masuk saku lagi.',
        'Kamu yang sudah pakai Leosiqra dan mau jalan pintasnya di layar utama.',
      ],
      fitur: [
        { judul: 'Ketik', isi: 'Tulis “25rb kopi bca”. Nominal, kategori, dan rekeningnya terisi, kamu tinggal memeriksa.' },
        { judul: 'Suara', isi: 'Ketuk mikrofon, sebutkan belanjaannya.' },
        { judul: 'Foto struk', isi: 'Total dan nama tokonya dibaca dari foto.' },
        { judul: 'Tanpa sinyal', isi: 'Catatan disimpan di HP, lalu dikirim sendiri begitu online.' },
        { judul: 'Total hari ini', isi: 'Uang masuk dan keluar hari ini selalu kelihatan di atas.' },
        { judul: 'Satu data', isi: 'Yang dicatat di sini langsung muncul di Leosiqra, saldonya ikut berubah.' },
      ],
      catatanPasang: 'Setelah terpasang, masuk sekali dengan akun Leosiqra kamu. Ikonnya beda dari Leosiqra, jadi keduanya boleh dipasang bersamaan.',
      tanya: [
        { judul: 'Bedanya dengan Leosiqra apa?', isi: 'Input Cepat hanya untuk mencatat. Laporan, budget, tabungan, dan pengaturan tetap di Leosiqra.' },
        { judul: 'Suara dan foto struk bisa dipakai tanpa internet?', isi: 'Tidak, keduanya butuh internet dan memakai jatah AI harianmu. Tanpa sinyal, isi formnya dengan tangan.' },
        { judul: 'Salah catat, bagaimana?', isi: 'Buka Leosiqra, lalu ubah atau hapus transaksinya. Saldonya ikut dibetulkan.' },
      ],
    },
    en: {
      slogan: 'Open it, write one sentence, done',
      pembuka:
        'Money records get gaps because writing one thing down takes too many menus. Input Cepat has a single job: open it and the form is already there.',
      buat: [
        'You keep forgetting snacks, parking and delivery fees.',
        'You want to record at the counter, before your phone goes back in your pocket.',
        'You already use Leosiqra and want a shortcut on your home screen.',
      ],
      fitur: [
        { judul: 'Type', isi: 'Write “25rb kopi bca”. Amount, category and account are filled in, you only check them.' },
        { judul: 'Voice', isi: 'Tap the microphone and say what you bought.' },
        { judul: 'Receipt photo', isi: 'The total and shop name are read from the photo.' },
        { judul: 'No signal', isi: 'Entries are kept on your phone and sent once you are online.' },
        { judul: 'Today’s total', isi: 'Money in and out today is always shown at the top.' },
        { judul: 'Same data', isi: 'What you record here shows up in Leosiqra right away, balances included.' },
      ],
      catatanPasang: 'Once installed, log in once with your Leosiqra account. Its icon differs from Leosiqra’s, so you can keep both.',
      tanya: [
        { judul: 'How is it different from Leosiqra?', isi: 'Input Cepat is only for recording. Reports, budgets, savings and settings stay in Leosiqra.' },
        { judul: 'Do voice and receipt photos work offline?', isi: 'No, both need the internet and use your daily AI allowance. Without signal, fill in the form by hand.' },
        { judul: 'What if I record something wrong?', isi: 'Open Leosiqra, then edit or delete the transaction. The balance is corrected too.' },
      ],
    },
    zh: {
      slogan: '打开，写一句话，完成',
      pembuka: '记账常常中断，是因为记一笔要点好几层菜单。Input Cepat 只做一件事：一打开就是记账表单。',
      buat: ['常常忘记记零食、停车费和运费的人。', '想在收银台前、手机放回口袋之前就记好的人。', '已经在用 Leosiqra，想在主屏幕放一个快捷入口的人。'],
      fitur: [
        { judul: '打字', isi: '输入“25rb kopi bca”，金额、分类和账户会自动填好，你只需核对。' },
        { judul: '语音', isi: '点麦克风，说出你买了什么。' },
        { judul: '拍小票', isi: '从照片中读取总额和店名。' },
        { judul: '没有信号', isi: '记录先存在手机里，联网后自动发送。' },
        { judul: '今日合计', isi: '今天的收入和支出始终显示在顶部。' },
        { judul: '同一份数据', isi: '在这里记的内容会马上出现在 Leosiqra，余额同步更新。' },
      ],
      catatanPasang: '安装后用 Leosiqra 账户登录一次。它的图标与 Leosiqra 不同，两个可以同时安装。',
      tanya: [
        { judul: '和 Leosiqra 有什么区别？', isi: 'Input Cepat 只用来记账。报表、预算、储蓄和设置仍在 Leosiqra。' },
        { judul: '没有网络能用语音和拍小票吗？', isi: '不能，两者都需要联网，并使用你每天的 AI 额度。没有信号时，请手动填写表单。' },
        { judul: '记错了怎么办？', isi: '打开 Leosiqra，修改或删除那笔交易，余额也会一起更正。' },
      ],
    },
  },
};
