import type { Bahasa } from '@/lib/bahasaDepan';

export type KunciDepan = 'uang' | 'harian' | 'olahraga' | 'panduan';
export type ArtikelDepan = { pembuka: string; bagian: { judul: string; isi: string }[]; coba: string };

export const ARTIKEL_DEPAN: Record<KunciDepan, Record<Bahasa, ArtikelDepan>> = {
  uang: {
    id: {
      pembuka:
        'Rasanya nggak beli apa-apa, tapi saldo tinggal segitu. Biasanya bukan karena satu belanja besar. Yang besar justru gampang diingat. Yang hilang dari ingatan itu parkir, ongkir, kopi, sama top up kecil-kecil.',
      bagian: [
        {
          judul: 'Catat selagi struknya masih di tangan',
          isi: 'Ketik “kopi 25rb” dan kategorinya diisi otomatis. Lagi malas ngetik? Foto struknya, atau ngomong saja. Di tempat tanpa sinyal juga bisa dicatat, nanti terkirim sendiri begitu online.',
        },
        {
          judul: 'Lihat semua saldo di satu layar',
          isi: 'Uang di bank, e-wallet, dan dompet sering kelihatan sedikit karena terpisah-pisah. Kadang malah sebaliknya: kelihatan banyak, padahal sebagian sudah jatah tagihan. Kalau dikumpulkan, angkanya jujur.',
        },
        {
          judul: 'Lalu tanya ke Leo',
          isi: 'Leo itu asisten AI di Leosiqra. Tanya saja “bulan ini aku paling boros di mana?”, dan jawabannya diambil dari catatanmu sendiri.',
        },
      ],
      coba: 'Catat tujuh hari dulu, tanpa mengubah kebiasaan apa pun. Sesudah itu buka Statistik dan lihat kategori yang paling atas.',
    },
    en: {
      pembuka:
        'It feels like you bought nothing, yet the balance says otherwise. One big purchase is rarely the reason, because big ones are easy to remember. What slips away is parking, delivery fees, coffee and small top-ups.',
      bagian: [
        {
          judul: 'Record it while the receipt is still in your hand',
          isi: 'Type “coffee 25k” and the category is filled in for you. Don’t feel like typing? Snap the receipt or just say it. No signal is fine too: the entry is sent once you are back online.',
        },
        {
          judul: 'See every balance on one screen',
          isi: 'Money in banks, e-wallets and your pocket looks small when it is scattered. Sometimes it looks like plenty, although part of it is already meant for bills. Put together, the number is honest.',
        },
        {
          judul: 'Then ask Leo',
          isi: 'Leo is the AI assistant in Leosiqra. Ask “where did I spend the most this month?” and the answer comes from your own records.',
        },
      ],
      coba: 'Record for seven days without changing any habit. Then open Statistics and look at the category on top.',
    },
    zh: {
      pembuka: '感觉什么都没买，余额却只剩这么点。原因往往不是某一笔大开销，因为大钱容易记住。真正被忘掉的是停车费、运费、咖啡和零碎的充值。',
      bagian: [
        {
          judul: '小票还在手里就记下来',
          isi: '输入“咖啡 25rb”，分类会自动填好。不想打字？拍下小票，或者直接说出来。没有信号也能记，联网后会自动发送。',
        },
        {
          judul: '一个屏幕看清所有余额',
          isi: '钱分散在银行、电子钱包和口袋里，看起来就很少。有时又显得很多，其实一部分早该拿去付账单。放在一起看，数字才真实。',
        },
        {
          judul: '然后问问 Leo',
          isi: 'Leo 是 Leosiqra 的 AI 助手。问它“这个月我哪里花得最多？”，答案来自你自己的记录。',
        },
      ],
      coba: '先连续记七天，不用改变任何习惯。之后打开统计，看看排在最上面的是哪个分类。',
    },
  },
  harian: {
    id: {
      pembuka:
        'Kopi Rp25.000 kedengarannya biasa saja. Dikali 22 hari kerja jadi Rp550.000 sebulan, dan setahun Rp6,6 juta. Bukan berarti kopinya harus berhenti. Tapi enak kalau kamu tahu angkanya, lalu memutuskan sendiri.',
      bagian: [
        {
          judul: 'Jangan tunggu malam',
          isi: 'Niatnya dirapikan nanti malam. Begitu malam, yang ingat cuma makan siang. Lebih gampang catat saat itu juga, sebelum HP masuk saku lagi.',
        },
        {
          judul: 'Dekatkan tombolnya',
          isi: 'Pasang Input Cepat di layar utama HP. Buka, ketik satu kalimat pendek, selesai. Makin sedikit langkahnya, makin besar peluang kamu masih mencatat minggu depan.',
        },
        {
          judul: 'Bolong sehari? Lanjut saja',
          isi: 'Banyak yang berhenti mencatat bukan karena sibuk, tapi karena merasa sudah telanjur berantakan. Padahal lupa satu dua transaksi nggak merusak apa-apa. Cocokkan saldo seminggu sekali, selisihnya bakal ketahuan.',
        },
      ],
      coba: 'Pilih satu jenis jajan yang paling sering kamu beli. Hitung harganya × berapa kali sebulan × 12.',
    },
    en: {
      pembuka:
        'A Rp25,000 coffee sounds harmless. Over 22 working days it becomes Rp550,000 a month, and Rp6.6 million a year. That doesn’t mean you must quit coffee. It is just nicer to know the number and decide for yourself.',
      bagian: [
        {
          judul: 'Don’t wait until tonight',
          isi: 'You plan to sort it out later. By evening, all you remember is lunch. It is easier to record it on the spot, before the phone goes back in your pocket.',
        },
        {
          judul: 'Keep the button close',
          isi: 'Add Quick Input (Input Cepat) to your home screen. Open it, type one short sentence, done. The fewer the steps, the better the odds you are still recording next week.',
        },
        {
          judul: 'Missed a day? Carry on',
          isi: 'Many people stop because the log already feels messy, not because they are busy. Forgetting one or two entries ruins nothing. Check your balances once a week and any gap will show.',
        },
      ],
      coba: 'Pick the treat you buy most often. Multiply its price by how many times a month, then by 12.',
    },
    zh: {
      pembuka: '一杯 Rp25.000 的咖啡听起来没什么。乘以 22 个工作日，每月就是 Rp550.000，一年 Rp6.600.000。不是说非得戒掉咖啡，而是先知道这个数字，再由你自己决定。',
      bagian: [
        {
          judul: '别等到晚上',
          isi: '本来打算晚上再整理，到了晚上却只记得午饭。不如当场就记，趁手机还没放回口袋。',
        },
        {
          judul: '把按钮放近一点',
          isi: '把快速记账（Input Cepat）添加到主屏幕。打开，输入一句短话，就完成了。步骤越少，下周你还在记账的可能性就越大。',
        },
        {
          judul: '漏了一天？接着记',
          isi: '很多人停下来不是因为忙，而是觉得账已经乱了。其实漏掉一两笔没有关系。每周核对一次余额，差额自然会显现。',
        },
      ],
      coba: '选出你最常买的一样小东西，用价格 × 每月次数 × 12 算一算。',
    },
  },
  olahraga: {
    id: {
      pembuka:
        'Hari pertama semangat, hari keempat alasannya hujan. Wajar. Olahraga sering berhenti karena besoknya bingung mau ngapain. Olahragaku membantu di bagian itu: kamu buka, latihan hari ini sudah ada.',
      bagian: [
        {
          judul: 'Jadwal yang ngikutin jam kerjamu',
          isi: 'Kerja shift bikin saran “lari jam 6 pagi” jadi nggak masuk akal. Di Olahragaku, waktu latihan dan makan disusun mengikuti shiftmu.',
        },
        {
          judul: 'Centang yang kecil-kecil',
          isi: 'Ada kebiasaan harian yang bisa dicentang tiap hari. Deretan centang itu kelihatannya sepele, tapi lumayan bikin sayang kalau diputus.',
        },
        {
          judul: 'Timbangan bukan rapor harian',
          isi: 'Berat badan naik turun tiap hari, jadi satu angka pagi ini belum berarti apa-apa. Catat rutin di Progres dan lihat arahnya dalam beberapa minggu.',
        },
      ],
      coba: 'Sesudah masuk, buka Olahragaku dan isi profilmu. Mulai dari latihan yang sanggup kamu ulang besok. Kalau punya kondisi kesehatan tertentu, tanya dokter dulu.',
    },
    en: {
      pembuka:
        'Day one is full of energy; by day four the excuse is rain. That is normal. Workouts often stop because you don’t know what to do next. Olahragaku, the workout service in Leosiqra, helps with that part: open it and today’s workout is there.',
      bagian: [
        {
          judul: 'A schedule that follows your working hours',
          isi: 'If you work shifts, “run at 6 am” makes no sense. Olahragaku arranges training and meal times around your shift.',
        },
        {
          judul: 'Tick off the small things',
          isi: 'There are daily habits to tick every day. A row of ticks looks trivial, yet you will not want to break it.',
        },
        {
          judul: 'The scale is not a daily report card',
          isi: 'Body weight moves up and down every day, so this morning’s number means little by itself. Log it regularly in Progress and watch the direction over a few weeks.',
        },
      ],
      coba: 'After logging in, open Olahragaku and fill in your profile. Start with a workout you could repeat tomorrow. If you have a health condition, ask a doctor first.',
    },
    zh: {
      pembuka: '第一天干劲十足，第四天就说下雨了。很正常。运动常常中断，是因为不知道接下来练什么。Leosiqra 的运动服务 Olahragaku 正好帮你解决这一点：打开就能看到今天的训练。',
      bagian: [
        {
          judul: '跟着你的上班时间排',
          isi: '轮班的人很难做到“早上六点跑步”。Olahragaku 会按你的班次安排训练和用餐时间。',
        },
        {
          judul: '把小事打上勾',
          isi: '每天都有可以打勾的习惯。一排勾看着不起眼，却会让你舍不得中断。',
        },
        {
          judul: '体重秤不是每日成绩单',
          isi: '体重每天都会上下浮动，所以今早的数字单独看意义不大。定期记录在进度里，看几周的走向。',
        },
      ],
      coba: '登录后打开 Olahragaku，填写个人资料。从明天还能再做一遍的训练开始。如有健康问题，请先咨询医生。',
    },
  },
  panduan: {
    id: {
      pembuka:
        'Aplikasi pencatat uang itu banyak, dan hampir semuanya bagus di gambar. Bedanya baru terasa di minggu kedua, waktu kamu lagi capek dan harus mencatat parkir dua ribu. Sebelum memilih, termasuk memilih Leosiqra, cek lima hal ini.',
      bagian: [
        {
          judul: '1. Hitung langkahnya',
          isi: 'Coba catat satu transaksi dan hitung berapa ketukan. Kalau hari pertama saja sudah terasa panjang, dua minggu lagi kemungkinan besar ditinggal.',
        },
        {
          judul: '2. Perhatikan apa yang diminta',
          isi: 'Aplikasi pencatat nggak butuh PIN ATM, kode OTP, atau kata sandi m-banking kamu. Kalau ada yang minta, jangan lanjut.',
        },
        {
          judul: '3. Matikan internet, lalu coba lagi',
          isi: 'Basement mal dan kereta bawah tanah bukan alasan buat lupa mencatat. Di Leosiqra, catatanmu disimpan dulu di HP dan terkirim saat online.',
        },
        {
          judul: '4. Cari kunci aplikasinya',
          isi: 'HP sering dipinjam sebentar. Pastikan aplikasinya bisa dikunci dengan sidik jari, wajah, atau kata sandi.',
        },
        {
          judul: '5. Pastikan datanya bisa kamu bawa',
          isi: 'Catatan bertahun-tahun itu milikmu. Pilih yang bisa mengeluarkan data, supaya kamu bebas pindah kapan saja.',
        },
      ],
      coba: 'Mulai dengan kategori seperlunya, misalnya makan, transportasi, tagihan, dan lainnya. Tambah lagi kalau memang terasa kurang.',
    },
    en: {
      pembuka:
        'There are plenty of money apps, and nearly all look good in screenshots. You notice the difference in week two, when you are tired and still have to log a small parking fee. Before you pick one, Leosiqra included, check these five things.',
      bagian: [
        {
          judul: '1. Count the steps',
          isi: 'Record one transaction and count the taps. If it feels long on day one, you will probably drop it two weeks later.',
        },
        {
          judul: '2. Notice what it asks for',
          isi: 'A tracking app has no need for your ATM PIN, OTP codes or mobile banking password. If one asks, stop there.',
        },
        {
          judul: '3. Turn off the internet and try again',
          isi: 'A mall basement or a subway ride should not make you forget an entry. Leosiqra keeps it on your phone first and sends it once you are online.',
        },
        {
          judul: '4. Look for the app lock',
          isi: 'Phones get borrowed for a minute. Make sure the app can be locked with a fingerprint, face or password.',
        },
        {
          judul: '5. Make sure you can take your data with you',
          isi: 'Years of records belong to you. Choose an app that lets you export them, so you are free to move any time.',
        },
      ],
      coba: 'Begin with only the categories you need, such as food, transport, bills and other. Add more when something is really missing.',
    },
    zh: {
      pembuka: '记账应用很多，截图几乎都很漂亮。差别要到第二周才感觉得到：你已经很累了，还得记一笔小小的停车费。选择之前，包括选择 Leosiqra 之前，先检查这五点。',
      bagian: [
        {
          judul: '1. 数一数步骤',
          isi: '试着记一笔，数数要点几下。如果第一天就觉得麻烦，两周后多半就不用了。',
        },
        {
          judul: '2. 留意它向你要什么',
          isi: '记账应用不需要你的 ATM PIN、OTP 验证码或手机银行密码。如果有应用索要，就别继续了。',
        },
        {
          judul: '3. 关掉网络再试一次',
          isi: '商场地下层或地铁里也应该能记账。Leosiqra 会先把记录存在手机里，联网后再发送。',
        },
        {
          judul: '4. 找找应用锁',
          isi: '手机偶尔会借给别人。确认应用可以用指纹、面容或密码锁定。',
        },
        {
          judul: '5. 确认数据能带走',
          isi: '多年的记录属于你。选择可以导出数据的应用，随时都能自由更换。',
        },
      ],
      coba: '先只用必要的分类，比如餐饮、交通、账单和其他。真的不够用时再添加。',
    },
  },
};
