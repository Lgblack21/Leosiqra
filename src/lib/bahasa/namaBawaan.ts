import type { Bahasa } from '@/lib/bahasaDepan';

// Nama yang dibuat Leosiqra sendiri: kategori template (lib/defaultCategories.ts), kategori otomatis
// dari fitur, dan nama tanggal merah. Dipakai HANYA untuk tampilan. Transaksi menyimpan nama kategori
// sebagai teks, jadi nilai yang disimpan, dicocokkan, dan dikirim ke server harus tetap nama aslinya.
const KATEGORI: Record<string, readonly [en: string, zh: string]> = {
  'Makanan & Minuman': ['Food & Drinks', '餐饮'],
  Makan: ['Meals', '正餐'],
  'Jajan & Kopi': ['Snacks & Coffee', '零食咖啡'],
  'Belanja Dapur': ['Groceries', '买菜'],
  Transportasi: ['Transport', '交通'],
  Bensin: ['Fuel', '加油'],
  'Parkir & Tol': ['Parking & Tolls', '停车过路费'],
  'Transportasi Online': ['Ride-hailing', '网约车'],
  'Tagihan & Utilitas': ['Bills & Utilities', '账单水电'],
  Listrik: ['Electricity', '电费'],
  Air: ['Water', '水费'],
  'Internet & Pulsa': ['Internet & Phone', '网络话费'],
  Belanja: ['Shopping', '购物'],
  Pakaian: ['Clothing', '服装'],
  Elektronik: ['Electronics', '电子产品'],
  'Rumah Tangga': ['Household', '家居用品'],
  Hiburan: ['Entertainment', '娱乐'],
  Langganan: ['Subscriptions', '订阅'],
  'Nonton & Musik': ['Movies & Music', '影音'],
  'Jalan-jalan': ['Outings & Travel', '出游'],
  Kesehatan: ['Health', '健康'],
  Obat: ['Medicine', '药品'],
  Dokter: ['Doctor', '看病'],
  Olahraga: ['Sports', '运动'],
  'Tempat Tinggal': ['Housing', '住房'],
  'Sewa & Kos': ['Rent', '房租'],
  'Cicilan Rumah': ['Mortgage', '房贷'],
  'Perawatan Rumah': ['Home Maintenance', '房屋维护'],
  Pendidikan: ['Education', '教育'],
  'Sekolah & Kuliah': ['School & College', '学费'],
  Kursus: ['Courses', '培训课程'],
  Buku: ['Books', '书籍'],
  'Keluarga & Sosial': ['Family & Social', '家庭社交'],
  'Kirim ke Keluarga': ['Family Support', '给家人'],
  'Kondangan & Hadiah': ['Weddings & Gifts', '红包礼物'],
  Donasi: ['Donations', '捐赠'],
  'Perawatan Diri': ['Personal Care', '个人护理'],
  'Salon & Cukur': ['Salon & Barber', '美发'],
  Skincare: ['Skincare', '护肤'],
  Gaji: ['Salary', '工资'],
  'Gaji Bulanan': ['Monthly Salary', '月薪'],
  'Bonus & THR': ['Bonus & Holiday Pay', '奖金'],
  'Usaha & Freelance': ['Business & Freelance', '生意与自由职业'],
  Proyek: ['Projects', '项目'],
  Penjualan: ['Sales', '销售'],
  'Hasil Investasi': ['Investment Returns', '投资收益'],
  Dividen: ['Dividends', '股息'],
  Bunga: ['Interest', '利息'],
  'Hadiah & Cashback': ['Gifts & Cashback', '礼物返现'],
  Hadiah: ['Gifts', '礼物'],
  Cashback: ['Cashback', '返现'],
  Pemasukan: ['Income', '收入'],
  'Pendapatan Lain': ['Other Income', '其他收入'],
  // Dibuat otomatis oleh fitur lain
  Umum: ['General', '一般'],
  Lainnya: ['Other', '其他'],
  Transfer: ['Transfer', '转账'],
  'Top Up': ['Top Up', '充值'],
  Tabungan: ['Savings', '储蓄'],
  Investasi: ['Investments', '投资'],
  Hutang: ['Debt', '借入'],
  Piutang: ['Money Lent', '借出'],
  'Penyesuaian Saldo': ['Balance Adjustment', '余额调整'],
  'Penyesuaian saldo': ['Balance adjustment', '余额调整'],
  Saham: ['Stocks', '股票'],
  Deposito: ['Time Deposit', '定期存款'],
  Emas: ['Gold', '黄金'],
  Tagihan: ['Bills', '账单'],
  'Dana Darurat': ['Emergency Fund', '应急金'],
  Liburan: ['Vacation', '度假'],
  Properti: ['Property', '房产'],
  Kendaraan: ['Vehicle', '车辆'],
  Bisnis: ['Business', '生意'],
};

export const namaKategori = (nama: string, b: Bahasa) =>
  b === 'id' || !Object.hasOwn(KATEGORI, nama) ? nama : KATEGORI[nama][b === 'en' ? 0 : 1];

// Urutan penting: "Tahun Baru" muncul di beberapa nama, yang khusus dicek lebih dulu.
// Nama dari API bisa sedikit berbeda dari data bawaan, jadi dicocokkan lewat kata kunci.
const LIBUR: [RegExp, en: string, zh: string][] = [
  [/imlek/i, 'Chinese New Year', '春节'],
  [/nyepi/i, 'Nyepi (Day of Silence)', '静居日'],
  [/muhar+am|tahun baru islam/i, 'Islamic New Year', '伊斯兰教新年'],
  [/isra/i, "Isra Mi'raj", '登霄节'],
  [/idul ?fitri/i, 'Eid al-Fitr', '开斋节'],
  [/idul ?adha/i, 'Eid al-Adha', '宰牲节'],
  [/maulid/i, "Prophet Muhammad's Birthday", '圣纪节'],
  [/wafat/i, 'Good Friday', '耶稣受难日'],
  [/paskah|kebangkitan/i, 'Easter Sunday', '复活节'],
  [/kenaikan/i, 'Ascension Day', '耶稣升天节'],
  [/natal|kelahiran yesus/i, 'Christmas', '圣诞节'],
  [/waisak/i, 'Vesak Day', '卫塞节'],
  [/buruh/i, 'Labour Day', '劳动节'],
  [/pancasila/i, 'Pancasila Day', '潘查希拉日'],
  [/kemerdekaan/i, 'Independence Day', '印尼独立日'],
  [/tahun baru/i, "New Year's Day", '元旦'],
];

export const namaLibur = (nama: string, b: Bahasa) => {
  const hit = b === 'id' ? undefined : LIBUR.find(([re]) => re.test(nama));
  return hit ? hit[b === 'en' ? 1 : 2] : nama;
};
