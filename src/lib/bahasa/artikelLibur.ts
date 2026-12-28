import type { HolidayKey } from '@/lib/season';
import type { Bahasa } from '@/lib/bahasaDepan';

export type Artikel = { judul: string; isi: string[]; fakta: string; dompet: string };
export type KunciArtikel = Exclude<HolidayKey, 'ramadan'>;

export const ARTIKEL_LIBUR: Record<KunciArtikel, Record<Bahasa, Artikel>> = {
  tahunbaru: {
    id: {
      judul: 'Kenapa tahun baru jatuh di 1 Januari?',
      isi: [
        'Orang Romawi kuno dulu memulai tahun di bulan Maret, bareng datangnya musim semi. Baru pada 153 SM para konsul, pejabat tertinggi Romawi, mulai bertugas tiap 1 Januari.',
        'Kebiasaan itu dipertahankan Julius Caesar waktu ia merombak kalender. Januari sendiri diambil dari Janus, dewa berwajah dua yang satu menoleh ke belakang dan satu lagi ke depan. Pas buat hari yang isinya mengenang sekaligus berencana.',
      ],
      fakta:
        'September sampai Desember berasal dari kata Latin untuk tujuh, delapan, sembilan, dan sepuluh. Angkanya meleset dua karena dulu hitungannya mulai dari Maret.',
      dompet:
        'Sebelum bikin resolusi baru, lihat dulu pengeluaran terbesarmu tahun ini. Biasanya targetnya ketemu sendiri di situ.',
    },
    en: {
      judul: 'Why does the year start on 1 January?',
      isi: [
        'The ancient Romans once began their year in March, along with spring. Only in 153 BC did the consuls, Rome’s highest officials, start taking office on 1 January.',
        'Julius Caesar kept that date when he reformed the calendar. January is named after Janus, the god with two faces, one looking back and one looking ahead. Fitting for a day of remembering and planning.',
      ],
      fakta:
        'September to December come from the Latin words for seven, eight, nine and ten. They are off by two because the count used to start in March.',
      dompet:
        'Before making new resolutions, look at your biggest expenses this year. The right goal is often hiding there.',
    },
    zh: {
      judul: '新年为什么从 1 月 1 日开始？',
      isi: [
        '古罗马人最初以三月为一年之始，与春天同步。直到公元前 153 年，罗马最高官员执政官才开始在 1 月 1 日就职。',
        '凯撒改革历法时保留了这个日期。一月（January）得名于双面神雅努斯，一张脸回望过去，一张脸看向未来，正适合这个既回顾又计划的日子。',
      ],
      fakta: '英文的九月到十二月，词源是拉丁语的七、八、九、十。数字差了二，是因为当年从三月开始数。',
      dompet: '定新目标之前，先看看今年最大的几笔支出，答案往往就在里面。',
    },
  },
  isra: {
    id: {
      judul: 'Satu malam yang melahirkan salat lima waktu',
      isi: [
        'Isra adalah perjalanan malam Nabi Muhammad SAW dari Masjidil Haram di Makkah ke Masjidil Aqsa di Yerusalem. Mikraj adalah kelanjutannya, naik ke langit sampai Sidratulmuntaha.',
        'Dari peristiwa inilah umat Islam menerima perintah salat lima waktu. Di Indonesia, malamnya sering diisi pengajian di masjid dan musala.',
      ],
      fakta:
        'Tahun 2027 punya dua Isra Mikraj, 5 Januari dan 26 Desember. Tahun Hijriah sekitar 11 hari lebih pendek dari tahun Masehi, jadi tanggalnya terus maju.',
      dompet:
        'Salat punya jadwal tetap, catatan uang juga enak kalau begitu. Pilih satu jam yang sama tiap hari, dua menit cukup.',
    },
    en: {
      judul: 'The night that brought the five daily prayers',
      isi: [
        'Isra is the Prophet Muhammad’s night journey from the Sacred Mosque in Mecca to Al-Aqsa in Jerusalem. Mi’raj is what followed, the ascent through the heavens to Sidrat al-Muntaha.',
        'It is from this event that Muslims received the command to pray five times a day. In Indonesia the evening is often spent at gatherings in mosques.',
      ],
      fakta:
        'The year 2027 has two Isra Mi’raj holidays, on 5 January and 26 December. The Islamic year is about 11 days shorter, so the date keeps moving earlier.',
      dompet:
        'Prayer has fixed times, and money notes work well that way too. Pick the same time each day. Two minutes is enough.',
    },
    zh: {
      judul: '每日五次礼拜，源自这一夜',
      isi: [
        '“伊斯拉”指先知穆罕默德夜间从麦加禁寺前往耶路撒冷阿克萨清真寺的旅程，“米拉吉”则是随后登上诸天，直至极境的酸枣树。',
        '穆斯林每日五次礼拜的诫命就来自这次经历。在印尼，人们常在当晚到清真寺听讲经。',
      ],
      fakta: '2027 年有两个登霄节：1 月 5 日和 12 月 26 日。伊斯兰历一年大约短 11 天，所以日期会不断提前。',
      dompet: '礼拜有固定时间，记账也可以。每天选同一个时刻，两分钟就够。',
    },
  },
  imlek: {
    id: {
      judul: 'Dari perayaan tertutup jadi tanggal merah',
      isi: [
        'Selama puluhan tahun, Imlek di Indonesia hanya boleh dirayakan di dalam rumah. Larangan itu dicabut Presiden Abdurrahman Wahid, Gus Dur, pada tahun 2000.',
        'Dua tahun kemudian Presiden Megawati menetapkannya sebagai hari libur nasional, berlaku mulai 2003. Sekarang barongsai di mal terasa biasa, padahal belum lama ini tidak begitu.',
      ],
      fakta:
        'Shio berganti di hari Imlek, bukan 1 Januari. Jadi yang lahir di Januari atau awal Februari bisa jadi selama ini salah menyebut shionya.',
      dompet:
        'Angpao paling aman kalau jumlah amplop dan isinya ditentukan dari awal. Pisahkan uangnya sebelum mulai berkunjung.',
    },
    en: {
      judul: 'From a private celebration to a public holiday',
      isi: [
        'For decades, Chinese New Year in Indonesia could only be celebrated behind closed doors. President Abdurrahman Wahid, known as Gus Dur, lifted the ban in 2000.',
        'Two years later President Megawati made it a national holiday, starting in 2003. A lion dance at the mall feels ordinary today, but not so long ago it wasn’t.',
      ],
      fakta:
        'The zodiac animal changes on Chinese New Year, not on 1 January. If you were born in January or early February, you may have been naming the wrong one.',
      dompet:
        'Red envelopes are easiest when you decide the number and the amount first. Set the money aside before the visits begin.',
    },
    zh: {
      judul: '从关起门过年，到全国放假',
      isi: [
        '在印尼，春节曾有几十年只能在家中低调庆祝。2000 年，瓦希德总统（昵称 Gus Dur）废除了这项禁令。',
        '两年后，梅加瓦蒂总统将春节定为全国假日，从 2003 年起实施。如今商场里的舞狮已很平常，但这并不是很久以前的事。',
      ],
      fakta: '生肖在春节当天更换，而不是 1 月 1 日。一月或二月初出生的人，可能一直说错了自己的生肖。',
      dompet: '红包先定好个数和金额最省心。拜年前就把这笔钱单独留出来。',
    },
  },
  nyepi: {
    id: {
      judul: 'Sehari penuh Bali memilih diam',
      isi: [
        'Nyepi menandai pergantian tahun Saka. Umat Hindu menjalani Catur Brata Penyepian: tidak menyalakan api, tidak bekerja, tidak bepergian, dan tidak mencari hiburan.',
        'Malam sebelumnya justru ramai. Ogoh-ogoh, patung raksasa lambang sifat buruk, diarak keliling desa dan biasanya dibakar. Besok paginya, jalanan kosong.',
      ],
      fakta:
        'Bandara I Gusti Ngurah Rai di Bali ikut berhenti 24 jam penuh saat Nyepi. Jarang ada bandara internasional yang tutup karena hari hening.',
      dompet: 'Coba ikut hening sehari buat dompet: tanpa belanja, tanpa buka aplikasi toko.',
    },
    en: {
      judul: 'The day all of Bali goes quiet',
      isi: [
        'Nyepi marks the new year of the Saka calendar. Hindus observe four abstentions: no fire or light, no work, no travel and no entertainment.',
        'The night before is the opposite. Ogoh-ogoh, giant figures that stand for bad traits, are paraded through the villages and usually burned. By morning the streets are empty.',
      ],
      fakta:
        'Bali’s I Gusti Ngurah Rai airport also stops for a full 24 hours on Nyepi. Few international airports close for a day of silence.',
      dompet: 'Give your wallet a quiet day too: no shopping and no store apps.',
    },
    zh: {
      judul: '整个巴厘岛安静的一天',
      isi: [
        '静居日是萨卡历的新年。印度教徒在这天遵守四项戒律：不点火、不工作、不出行、不娱乐。',
        '前一晚却十分热闹。象征恶习的巨型人偶 ogoh-ogoh 被抬着绕村游行，之后通常会烧掉。第二天早上，街道空无一人。',
      ],
      fakta: '巴厘岛伍拉·赖国际机场在静居日也会停运整整 24 小时。因静默而关闭的国际机场并不多见。',
      dompet: '也让钱包安静一天：不购物，不打开购物应用。',
    },
  },
  idulfitri: {
    id: {
      judul: 'Pulang, maaf, dan ketupat',
      isi: [
        'Idulfitri jatuh pada 1 Syawal, setelah sebulan puasa Ramadan selesai. Paginya salat Id, lalu keliling saling memaafkan, dari orang tua sampai tetangga.',
        'Yang khas Indonesia adalah mudiknya. Jutaan orang bergerak hampir bersamaan demi duduk di meja makan yang sama, dan di meja itu hampir selalu ada ketupat.',
      ],
      fakta: 'Halal bihalal memakai kata-kata Arab, tapi tradisi kumpul dan saling memaafkannya khas Indonesia.',
      dompet:
        'THR wajib dibayar paling lambat 7 hari sebelum hari raya. Begitu masuk, bagi dulu: zakat, ongkos mudik, uang saku keponakan, dan sisanya untuk sesudah Lebaran.',
    },
    en: {
      judul: 'Going home, forgiveness and ketupat',
      isi: [
        'Eid al-Fitr falls on 1 Shawwal, after a month of Ramadan fasting. The morning starts with the Eid prayer, then visits to ask each other’s forgiveness, from parents to neighbours.',
        'The very Indonesian part is mudik, the trip home. Millions travel at nearly the same time to sit at the same table, and there is almost always ketupat, rice cooked in woven palm leaves.',
      ],
      fakta:
        'Halal bihalal is made of Arabic words, but the tradition of gathering to forgive one another is Indonesian.',
      dompet:
        'Employers must pay the holiday bonus (THR) no later than 7 days before the holiday. Split it as soon as it arrives: zakat, travel, gifts for the kids, and the rest for after Eid.',
    },
    zh: {
      judul: '返乡、宽恕与粽子般的 ketupat',
      isi: [
        '开斋节在伊斯兰历十月初一，即斋月结束之后。早晨先做节日礼拜，再走访父母、邻里，互相请求原谅。',
        '最有印尼特色的是返乡潮 mudik。数百万人几乎同时启程，只为坐回同一张饭桌，而桌上几乎总有用棕榈叶编包的米糕 ketupat。',
      ],
      fakta: '“Halal bihalal”用的是阿拉伯语词汇，但这种相聚互谅的传统是印尼特有的。',
      dompet: '节日津贴（THR）最迟须在节前 7 天发放。到账后先分好：天课、返乡路费、孩子们的红包，剩下的留到节后。',
    },
  },
  wafat: {
    id: {
      judul: 'Jumat yang dijalani dengan hening',
      isi: [
        'Umat Kristiani mengenang wafatnya Yesus Kristus di kayu salib pada hari ini, yang juga disebut Jumat Agung. Ibadahnya cenderung khidmat dan tenang.',
        'Hari ini bagian dari rangkaian yang utuh: Kamis Putih, Jumat Agung, lalu Paskah pada hari Minggu.',
      ],
      fakta:
        'Di Larantuka, Flores Timur, prosesi Semana Santa sudah berlangsung ratusan tahun, peninggalan masa Portugis. Peziarah datang dari berbagai daerah.',
      dompet:
        'Libur ini sering menyambung ke akhir pekan. Kalau mau pulang atau berziarah, siapkan ongkosnya dari minggu sebelumnya.',
    },
    en: {
      judul: 'A Friday kept in silence',
      isi: [
        'Christians remember the death of Jesus Christ on the cross today, also known as Good Friday. Services tend to be solemn and quiet.',
        'It is part of one story told over several days: Maundy Thursday, Good Friday, then Easter on Sunday.',
      ],
      fakta:
        'In Larantuka, East Flores, the Semana Santa procession has been held for centuries, a legacy of the Portuguese era. Pilgrims come from many regions.',
      dompet: 'This holiday often runs into the weekend. If you plan to travel, set the money aside the week before.',
    },
    zh: {
      judul: '在静默中度过的星期五',
      isi: [
        '基督徒在这一天纪念耶稣基督被钉十字架而死，也称“圣周五”。礼拜通常庄严而安静。',
        '它是一个完整故事的一部分：先是濯足节星期四，再是受难日，然后是星期日的复活节。',
      ],
      fakta: '在东弗洛勒斯的拉兰图卡，Semana Santa 圣周游行已延续数百年，是葡萄牙时期留下的传统，朝圣者来自各地。',
      dompet: '这个假期常与周末相连。打算出行的话，提前一周留好费用。',
    },
  },
  paskah: {
    id: {
      judul: 'Kenapa tanggal Paskah selalu pindah?',
      isi: [
        'Paskah merayakan kebangkitan Yesus Kristus, tiga hari setelah Jumat Agung menurut hitungan tradisi. Bagi umat Kristiani, ini puncak dari seluruh tahun gereja.',
        'Tanggalnya mengikuti bulan. Aturannya: hari Minggu pertama setelah bulan purnama pertama yang jatuh pada atau sesudah 21 Maret. Karena itu Paskah bisa datang paling cepat 22 Maret dan paling lambat 25 April.',
      ],
      fakta: 'Telur jadi lambang Paskah karena menggambarkan kehidupan baru yang keluar dari sesuatu yang tampak diam.',
      dompet:
        'Mau bikin acara cari telur buat anak? Telur rebus dan cat makanan jauh lebih murah dari paket jadi, dan lebih seru.',
    },
    en: {
      judul: 'Why does Easter keep moving?',
      isi: [
        'Easter celebrates the resurrection of Jesus Christ, on the third day after Good Friday by traditional counting. For Christians it is the high point of the church year.',
        'The date follows the moon: the first Sunday after the first full moon on or after 21 March. So Easter can come as early as 22 March and as late as 25 April.',
      ],
      fakta: 'Eggs became an Easter symbol because they show new life coming out of something that looks still.',
      dompet:
        'Planning an egg hunt for the kids? Boiled eggs and food colouring cost far less than a ready-made kit, and it’s more fun.',
    },
    zh: {
      judul: '复活节的日期为什么总在变？',
      isi: [
        '复活节庆祝耶稣基督复活，按传统算法是受难日后的第三天。对基督徒来说，这是整个教会年的高峰。',
        '日期跟着月亮走：3 月 21 日当天或之后的第一个满月过后的第一个星期日。所以最早是 3 月 22 日，最晚是 4 月 25 日。',
      ],
      fakta: '鸡蛋成为复活节的象征，是因为它代表新生命从看似静止的东西中诞生。',
      dompet: '想给孩子办寻蛋活动？水煮蛋加食用色素比现成套装便宜得多，也更好玩。',
    },
  },
  buruh: {
    id: {
      judul: 'Delapan jam kerja itu hasil perjuangan',
      isi: [
        'Pada 1 Mei 1886, ratusan ribu pekerja di Amerika Serikat mogok menuntut satu hal: kerja cukup delapan jam sehari. Di Chicago aksinya berujung rusuh dan memakan korban jiwa.',
        'Tanggal itu lalu diperingati pekerja di banyak negara. Di Indonesia, 1 Mei jadi hari libur nasional sejak 2014.',
      ],
      fakta: 'Amerika Serikat, tempat asal ceritanya, justru merayakan Labor Day pada Senin pertama bulan September.',
      dompet:
        'Ambil slip gajimu, cek potongan dan uang lemburnya. Banyak yang tidak pernah melihatnya lagi sejak bulan pertama kerja.',
    },
    en: {
      judul: 'The eight-hour day was fought for',
      isi: [
        'On 1 May 1886, hundreds of thousands of workers in the United States went on strike for one thing: an eight-hour working day. In Chicago the protests turned violent and people died.',
        'Workers in many countries went on to mark the date. In Indonesia, 1 May has been a national holiday since 2014.',
      ],
      fakta: 'The United States, where the story began, celebrates Labor Day on the first Monday of September instead.',
      dompet:
        'Take out your payslip and check the deductions and overtime. Many people never look again after their first month.',
    },
    zh: {
      judul: '八小时工作制是争取来的',
      isi: [
        '1886 年 5 月 1 日，美国数十万工人罢工，只为一个诉求：每天工作八小时。芝加哥的抗议演变成冲突，有人因此丧生。',
        '此后，许多国家的劳动者都纪念这一天。在印尼，5 月 1 日从 2014 年起成为全国假日。',
      ],
      fakta: '故事的发源地美国，却把劳动节定在九月的第一个星期一。',
      dompet: '拿出工资单，核对扣款和加班费。很多人入职第一个月之后就再也没看过。',
    },
  },
  kenaikan: {
    id: {
      judul: 'Selalu hari Kamis, dan ini alasannya',
      isi: [
        'Hari ini umat Kristiani memperingati naiknya Yesus Kristus ke surga, 40 hari setelah kebangkitan-Nya.',
        'Hitungannya dimulai dari hari Minggu Paskah sebagai hari pertama. Hari ke-40 selalu jatuh di hari Kamis, tahun berapa pun itu.',
      ],
      fakta:
        'Sepuluh hari kemudian ada Pentakosta, hari turunnya Roh Kudus. Namanya dari bahasa Yunani yang berarti kelima puluh.',
      dompet:
        'Libur Kamis menggoda buat ambil cuti Jumat. Kalau jadi pergi, tentukan batas belanjanya sebelum pesan tiket.',
    },
    en: {
      judul: 'Always a Thursday, and here’s why',
      isi: [
        'Today Christians mark the ascension of Jesus Christ into heaven, 40 days after His resurrection.',
        'The count starts with Easter Sunday as day one. Day 40 always lands on a Thursday, whatever the year.',
      ],
      fakta: 'Ten days later comes Pentecost, the coming of the Holy Spirit. The name is Greek for fiftieth.',
      dompet: 'A Thursday off makes Friday leave tempting. If you do go away, set a spending limit before booking.',
    },
    zh: {
      judul: '为什么总在星期四？',
      isi: [
        '这一天，基督徒纪念耶稣基督在复活 40 天后升天。',
        '从复活节星期日算作第一天，第 40 天无论哪一年都落在星期四。',
      ],
      fakta: '再过十天就是五旬节，纪念圣灵降临。这个名字源自希腊语，意思是“第五十”。',
      dompet: '周四放假，很容易想把周五也请掉。真要出门，先定预算再订票。',
    },
  },
  iduladha: {
    id: {
      judul: 'Cerita ketaatan yang berakhir dengan berbagi',
      isi: [
        'Iduladha mengenang Nabi Ibrahim AS yang diuji untuk mengorbankan putranya, lalu Allah menggantinya dengan seekor sembelihan. Dari situ ibadah kurban berasal.',
        'Harinya jatuh pada 10 Zulhijah, sehari setelah jemaah haji wukuf di Arafah. Di kampung-kampung, daging dibagi rata, dan sorenya bau sate ada di mana-mana.',
      ],
      fakta: 'Seekor kambing untuk kurban satu orang, sedangkan sapi bisa ditanggung bersama sampai tujuh orang.',
      dompet:
        'Mau kurban tahun depan? Bagi harga kambing dengan 11 bulan dan jadikan target tabungan. Jauh lebih ringan daripada mencari sekaligus.',
    },
    en: {
      judul: 'A story of obedience that ends in sharing',
      isi: [
        'Eid al-Adha remembers the Prophet Ibrahim, who was tested to sacrifice his son before God replaced him with an animal. That is where the qurban sacrifice comes from.',
        'It falls on 10 Dhu al-Hijjah, the day after pilgrims stand at Arafah during the hajj. In neighbourhoods across Indonesia the meat is shared out, and by evening the smell of satay is everywhere.',
      ],
      fakta: 'A goat counts as one person’s sacrifice, while a cow can be shared by up to seven people.',
      dompet:
        'Planning a sacrifice next year? Divide the price of a goat by 11 months and make it a savings goal. Much lighter than finding it all at once.',
    },
    zh: {
      judul: '从顺服开始，以分享结束的故事',
      isi: [
        '宰牲节纪念先知易卜拉欣。他受到考验，要献出自己的儿子，真主随后以一头牲畜代替。宰牲的仪式由此而来。',
        '节日在伊斯兰历十二月初十，即朝觐者驻留阿拉法特的次日。印尼各地的社区会把肉平均分给大家，傍晚到处飘着沙爹的香味。',
      ],
      fakta: '一只羊算一个人的宰牲，一头牛则最多可由七人合宰。',
      dompet: '明年想宰牲？把一只羊的价格除以 11 个月，设成储蓄目标，比一次拿出来轻松得多。',
    },
  },
  waisak: {
    id: {
      judul: 'Tiga peristiwa di satu purnama',
      isi: [
        'Waisak memperingati tiga peristiwa sekaligus: lahirnya Siddhartha Gautama, saat ia mencapai penerangan sempurna, dan wafatnya Sang Buddha. Karena itu disebut Trisuci Waisak.',
        'Di Indonesia, perayaan terbesarnya di Candi Borobudur. Umat berjalan kaki dari Candi Mendut, dan malamnya lampion dilepas ke langit.',
      ],
      fakta:
        'Puncak Waisak dihitung sampai ke detiknya, saat bulan benar-benar purnama. Kadang jatuhnya tengah malam atau dini hari.',
      dompet:
        'Penginapan di sekitar Borobudur cepat penuh saat Waisak. Kalau mau ke sana, pesan dari jauh hari dan catat sebagai pos liburan.',
    },
    en: {
      judul: 'Three events under one full moon',
      isi: [
        'Vesak marks three events at once: the birth of Siddhartha Gautama, his enlightenment, and the passing of the Buddha. That is why it is called the threefold holy day.',
        'Indonesia’s largest celebration is at Borobudur temple. People walk there from Mendut temple, and at night lanterns are released into the sky.',
      ],
      fakta:
        'The peak of Vesak is worked out to the second, when the moon is exactly full. Sometimes that is midnight or before dawn.',
      dompet:
        'Places to stay near Borobudur fill up fast at Vesak. If you want to go, book early and budget it as a holiday.',
    },
    zh: {
      judul: '同一轮满月下的三件大事',
      isi: [
        '卫塞节同时纪念三件事：悉达多·乔达摩诞生、成道，以及佛陀涅槃，因此也称“三重圣日”。',
        '印尼最盛大的庆典在婆罗浮屠。信众从曼杜陀寺步行前往，夜里向天空放飞灯笼。',
      ],
      fakta: '卫塞节的高潮时刻精确到秒，也就是月亮正圆的那一刻，有时在半夜或凌晨。',
      dompet: '卫塞节期间婆罗浮屠附近的住宿很快订满。想去就早点订，并列入度假预算。',
    },
  },
  pancasila: {
    id: {
      judul: 'Pidato yang memberi nama dasar negara',
      isi: [
        'Pada 1 Juni 1945, Soekarno berpidato di sidang BPUPK, badan yang menyiapkan kemerdekaan. Ia mengusulkan lima dasar untuk negara yang waktu itu bahkan belum ada.',
        'Di pidato itulah nama Pancasila pertama kali diperkenalkan. Rumusannya masih dibahas dan berubah sampai disahkan pada 18 Agustus 1945. Tanggal 1 Juni jadi hari libur nasional sejak 2017.',
      ],
      fakta:
        'Soekarno bilang nama Pancasila ia dapat atas petunjuk seorang teman ahli bahasa. Panca berarti lima, sila berarti asas atau dasar.',
      dompet:
        'Bikin lima aturan uangmu sendiri. Contoh: catat tiap hari, sisihkan dulu, belanja pakai daftar, hindari utang konsumtif, cek saldo tiap Minggu.',
    },
    en: {
      judul: 'The speech that named a nation’s foundation',
      isi: [
        'On 1 June 1945, Soekarno spoke before BPUPK, the body preparing for independence. He proposed five principles for a country that did not even exist yet.',
        'That speech introduced the name Pancasila. The wording was still debated and changed until it was adopted on 18 August 1945. The date has been a national holiday since 2017.',
      ],
      fakta:
        'Soekarno said the name came at the suggestion of a friend who was a linguist. Panca means five, sila means principle.',
      dompet:
        'Write five money rules of your own. For example: record daily, save first, shop with a list, avoid consumer debt, check balances every Sunday.',
    },
    zh: {
      judul: '为建国基础命名的那场演讲',
      isi: [
        '1945 年 6 月 1 日，苏加诺在独立筹备机构 BPUPK 的会议上演讲，为一个当时还不存在的国家提出五项原则。',
        '“潘查希拉”这个名字首次在演讲中亮相。具体表述几经讨论修改，直到 1945 年 8 月 18 日才通过。这一天从 2017 年起成为全国假日。',
      ],
      fakta: '苏加诺说，这个名字是一位语言学家朋友建议的。Panca 意为“五”，sila 意为“原则”。',
      dompet: '给自己定五条理财原则，例如：每天记账、先存后花、按清单购物、避免消费债、每周日查余额。',
    },
  },
  hijri: {
    id: {
      judul: 'Tahun yang dihitung dari sebuah perjalanan',
      isi: [
        'Kalender Hijriah tidak dimulai dari kelahiran Nabi Muhammad SAW, melainkan dari hijrahnya dari Makkah ke Madinah pada 622 M. Penanggalan ini ditetapkan di masa Khalifah Umar bin Khattab.',
        '1 Muharam jadi hari pertamanya. Di banyak daerah, malamnya diisi doa bersama dan pawai obor.',
      ],
      fakta:
        'Di Jawa, malam ini dikenal sebagai malam 1 Suro. Sultan Agung menyatukan penanggalan Jawa dengan bulan-bulan Hijriah pada 1633.',
      dompet:
        'Hijrah berarti pindah ke yang lebih baik. Pilih satu kebiasaan belanja yang mau kamu tinggalkan, satu saja dulu.',
    },
    en: {
      judul: 'A calendar that starts with a journey',
      isi: [
        'The Islamic calendar does not begin with the Prophet Muhammad’s birth, but with his migration from Mecca to Medina in 622 CE. It was set up under Caliph Umar ibn al-Khattab.',
        '1 Muharram is its first day. In many parts of Indonesia the evening is marked with prayers and torch parades.',
      ],
      fakta:
        'In Java this is known as the night of 1 Suro. Sultan Agung merged the Javanese calendar with the Islamic months in 1633.',
      dompet: 'Hijrah means moving toward something better. Pick one spending habit to leave behind, just one for now.',
    },
    zh: {
      judul: '从一段旅程开始计算的历法',
      isi: [
        '伊斯兰历并非从先知穆罕默德诞生算起，而是始于公元 622 年他从麦加迁往麦地那。这套纪年在哈里发欧麦尔时期确立。',
        '穆哈兰姆月初一是新年第一天。印尼许多地方会在当晚集体祈祷，并举行火把游行。',
      ],
      fakta: '在爪哇，这一晚称为“苏罗月初一之夜”。1633 年，苏丹阿贡将爪哇历与伊斯兰历的月份合并。',
      dompet: '“希吉拉”意味着走向更好。选一个想告别的消费习惯，先从一个开始。',
    },
  },
  merdeka: {
    id: {
      judul: 'Pagi di Pegangsaan Timur 56',
      isi: [
        'Jumat, 17 Agustus 1945, sekitar pukul sepuluh pagi. Soekarno membacakan teks proklamasi di halaman rumahnya di Jalan Pegangsaan Timur 56, Jakarta, didampingi Mohammad Hatta.',
        'Naskahnya baru dirumuskan dini hari itu juga dan diketik oleh Sayuti Melik. Upacaranya sederhana. Bendera yang dikibarkan dijahit oleh Fatmawati.',
      ],
      fakta: 'Proklamasi dibacakan di bulan Ramadan, jadi banyak yang hadir pagi itu sedang berpuasa.',
      dompet: 'Iuran 17-an, seragam, hadiah lomba. Kecil-kecil tapi numpuk di bulan Agustus, jadi kasih pos sendiri.',
    },
    en: {
      judul: 'The morning at Pegangsaan Timur 56',
      isi: [
        'Friday, 17 August 1945, around ten in the morning. Soekarno read the proclamation in the yard of his home at Jalan Pegangsaan Timur 56, Jakarta, with Mohammad Hatta beside him.',
        'The text had been drafted before dawn that same day and typed by Sayuti Melik. The ceremony was simple. The flag they raised was sewn by Fatmawati.',
      ],
      fakta: 'The proclamation was read during Ramadan, so many of those present were fasting that morning.',
      dompet:
        'Neighbourhood dues, outfits, game prizes. Each is small, but they pile up in August, so give them their own budget.',
    },
    zh: {
      judul: '东彼岗萨安街 56 号的早晨',
      isi: [
        '1945 年 8 月 17 日，星期五，上午十点左右。苏加诺在雅加达东彼岗萨安街 56 号自家院子里宣读独立宣言，哈达站在他身旁。',
        '宣言在当天凌晨才拟定，由萨尤蒂·梅利克打字。仪式很简单，升起的国旗由法特玛瓦蒂缝制。',
      ],
      fakta: '宣读独立宣言时正值斋月，所以当天早晨在场的许多人都在守斋。',
      dompet: '社区活动费、服装、比赛奖品，每笔都不大，但八月里会越积越多，单独列一项预算吧。',
    },
  },
  maulid: {
    id: {
      judul: 'Gamelan, gunungan, dan hari lahir Nabi',
      isi: [
        'Maulid memperingati kelahiran Nabi Muhammad SAW, yang di Indonesia dirayakan pada 12 Rabiulawal. Biasanya diisi pembacaan selawat, riwayat hidup Nabi, dan makan bersama.',
        'Tiap daerah punya caranya sendiri. Di Yogyakarta dan Solo ada Sekaten, saat gamelan pusaka keraton ditabuh di halaman masjid, lalu ditutup Grebeg dengan gunungan hasil bumi.',
      ],
      fakta:
        'Nama Sekaten sering dikaitkan dengan syahadatain, dua kalimat syahadat. Gamelan dulu dipakai untuk menarik orang datang ke masjid.',
      dompet:
        'Kalau ikut patungan kenduri atau pengajian, catat di kategori Donasi. Di akhir tahun kamu bisa lihat totalnya.',
    },
    en: {
      judul: 'Gamelan, harvest mounds and the Prophet’s birth',
      isi: [
        'Maulid marks the birth of the Prophet Muhammad, observed in Indonesia on 12 Rabi al-Awwal. People recite blessings, retell his life and share a meal.',
        'Every region has its own way. Yogyakarta and Solo hold Sekaten, when the palace’s heirloom gamelan is played in the mosque yard, closing with Grebeg and its mounds of produce.',
      ],
      fakta:
        'The name Sekaten is often linked to shahadatayn, the two declarations of faith. Gamelan was once used to draw people to the mosque.',
      dompet:
        'If you chip in for a communal meal, record it under Donations. At the end of the year you can see the total.',
    },
    zh: {
      judul: '甘美兰、丰收山与先知诞辰',
      isi: [
        '圣纪节纪念先知穆罕默德诞生，印尼在伊斯兰历三月十二日庆祝。人们诵念赞词、讲述先知生平，并一起用餐。',
        '各地有各自的方式。日惹和梭罗举行 Sekaten，在清真寺院中奏响王宫传世的甘美兰，最后以抬着农产品“小山”的 Grebeg 游行收尾。',
      ],
      fakta: 'Sekaten 之名常被认为源自“两句清真言”（syahadatain）。从前人们用甘美兰吸引民众来到清真寺。',
      dompet: '参与集体聚餐的分摊费用，可以记在“捐赠”类别，年底就能看到总数。',
    },
  },
  natal: {
    id: {
      judul: 'Tanggal 25 yang tidak tertulis di Alkitab',
      isi: [
        'Natal merayakan kelahiran Yesus Kristus. Menariknya, Alkitab tidak pernah menyebut tanggalnya. Catatan tertua yang jelas soal perayaan 25 Desember berasal dari Roma di abad ke-4.',
        'Di Indonesia, tiap daerah memberi warnanya sendiri. Di Toraja, Natal diramaikan Lovely December. Di Kampung Tugu, Jakarta, ada tradisi rabo-rabo, berkeliling bermusik dari rumah ke rumah.',
      ],
      fakta:
        'Lagu Malam Kudus pertama kali dinyanyikan pada Malam Natal 1818 di Oberndorf, Austria, hanya diiringi gitar.',
      dompet:
        'Tukar kado paling enak kalau batas harganya disepakati dulu. Tidak ada yang merasa kurang, tidak ada yang kebablasan.',
    },
    en: {
      judul: 'The 25th isn’t written in the Bible',
      isi: [
        'Christmas celebrates the birth of Jesus Christ. Interestingly, the Bible never gives the date. The oldest clear record of a celebration on 25 December comes from 4th-century Rome.',
        'Each part of Indonesia adds its own colour. Toraja has its Lovely December festival. In Kampung Tugu, Jakarta, people keep rabo-rabo, making music from house to house.',
      ],
      fakta: 'Silent Night was first sung on Christmas Eve 1818 in Oberndorf, Austria, with only a guitar.',
      dompet: 'Gift exchanges work best with an agreed price limit. Nobody feels short-changed and nobody overspends.',
    },
    zh: {
      judul: '圣经里没有写的 25 日',
      isi: [
        '圣诞节庆祝耶稣基督诞生。有趣的是，圣经从未提到具体日期。关于 12 月 25 日庆祝活动最早的明确记录，来自公元四世纪的罗马。',
        '印尼各地有各自的特色。托拉查举办“Lovely December”庆典；雅加达的图古村保留 rabo-rabo 传统，挨家挨户奏乐拜访。',
      ],
      fakta: '《平安夜》首次演唱于 1818 年平安夜，地点是奥地利的奥伯恩多夫，只有吉他伴奏。',
      dompet: '交换礼物前先约定价格上限，谁都不会觉得吃亏，也不会超支。',
    },
  },
};
