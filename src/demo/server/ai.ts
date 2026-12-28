import { parseQuickText } from '../../lib/quick/parse';
import { L, bahasaDemo } from './bahasa';
import { rencanaContoh } from './rencanaOlahraga';

// Pengganti AI di demo: tidak ada yang dikirim ke luar. Chat dijawab dari angka contoh di layar,
// sisanya hasil contoh. Selalu disebut apa adanya sebagai jawaban demo.
type Isi = string | Array<{ type: string; text?: string }>;
type Permintaan = { messages?: Array<{ role: string; content: Isi }>; modalities?: string[] };

const teksDari = (isi: Isi | undefined) =>
  typeof isi === 'string' ? isi : (isi ?? []).map((b) => b.text ?? '').join('\n');
const adaFoto = (isi: Isi | undefined) => Array.isArray(isi) && isi.some((b) => b.type === 'image_url');

export function jawabAI({ messages = [] }: Permintaan) {
  const sistem = teksDari(messages.find((m) => m.role === 'system')?.content);
  const user = messages.filter((m) => m.role === 'user').at(-1)?.content;
  const isi = pilih(sistem, teksDari(user), adaFoto(user));
  return { choices: [{ message: { role: 'assistant', content: typeof isi === 'string' ? isi : JSON.stringify(isi) } }] };
}

function pilih(sistem: string, tanya: string, foto: boolean): unknown {
  if (sistem.includes('## Data keuangan user (JSON)')) return obrolan(sistem, tanya);
  if (sistem.includes('mengekstrak detail transaksi')) return transaksi(sistem, foto ? '' : tanya);
  if (sistem.includes('membaca mutasi rekening')) return mutasi(sistem);
  if (sistem.includes('BAGIAN DEPAN kartu')) return { is_card: true, bank: 'BCA', network: 'visa', last4: '4821' };
  if (sistem.includes('mencatat BARANG milik')) {
    return {
      photo_kind: 'barang',
      name: L('Kamera contoh', 'Sample camera', '示例相机'),
      brand: 'Sony',
      variant: 'A6400',
      category: 'Elektronik',
      price: null,
      purchase_date: null,
      warranty_months: null,
      confidence: 'medium',
    };
  }
  if (sistem.includes('penaksir harga barang BEKAS')) return taksiran(tanya);
  if (sistem.includes('ahli gizi yang menaksir')) return makanan(tanya, foto);
  if (tanya.includes('Susun program 4 minggu')) return rencanaContoh();
  if (tanya.includes('ARAHAN MAKAN HARI INI')) return menuHarian();
  if (tanya.includes('Evaluasi minggu ini')) return evaluasi();
  if (tanya.includes('"jawaban"')) {
    return {
      jawaban: L(
        'Ini jawaban contoh di demo. Mulai dari porsi: setengah piring sayur, seperempat nasi, seperempat lauk. Kalau lapar malam, telur rebus atau buah lebih aman daripada gorengan.',
        'This is a sample answer in the demo. Start with portions: half a plate of vegetables, a quarter rice, a quarter protein. Hungry at night? A boiled egg or fruit beats fried snacks.',
        '这是演示中的示例回答。先从分量开始：半盘蔬菜、四分之一米饭、四分之一蛋白质。晚上饿了，水煮蛋或水果比油炸小吃更合适。',
      ),
    };
  }
  return L('Fitur AI ini belum ada contohnya di demo.', 'There is no sample for this AI feature in the demo.', '演示中暂无此 AI 功能的示例。');
}

type Konteks = {
  totalBalanceIdr?: number;
  accounts?: Array<{ name: string; balance?: number; type?: string }>;
  analisis?: {
    bulanIni?: Record<string, string | number>;
    pengeluaranPerKategori?: Array<{ kategori: string; bulanIni: string; bulanLalu: string }>;
    budgetBulanIni?: Array<{ kategori: string; batasBulanan: string; terpakai: string; sisa: string; terpakaiPersen: number }>;
    jadwalRutin14HariKeDepan?: Array<{ nama: string; nominal: string; tanggal: string }>;
  };
};
const rp = (n: number) => `Rp${Math.round(n).toLocaleString('id-ID')}`;

function obrolan(sistem: string, tanya: string) {
  let k: Konteks = {};
  try {
    k = JSON.parse(sistem.slice(sistem.indexOf('{', sistem.indexOf('## Data keuangan user (JSON)'))));
  } catch {
    /* konteks tidak terbaca: jawaban umum di bawah */
  }
  const a = k.analisis ?? {};
  const bulan = a.bulanIni ?? {};
  const cocok = (r: RegExp) => r.test(tanya);
  const daftar = (baris: string[]) => baris.map((b) => `- ${b}`).join('\n');
  let isi: string;

  if (cocok(/budget|anggaran|batas|limit|预算/i) && a.budgetBulanIni?.length) {
    const urut = [...a.budgetBulanIni].sort((x, y) => y.terpakaiPersen - x.terpakaiPersen);
    isi = `${L('Ini posisi budget kamu bulan ini:', 'Here is where your budgets stand this month:', '这是你本月的预算情况：')}\n\n${daftar(
      urut.map((b) => `**${b.kategori}**: ${b.terpakai} / ${b.batasBulanan} (${b.terpakaiPersen}%)`),
    )}\n\n${L(
      `Yang paling perlu dijaga: **${urut[0].kategori}**, sisanya ${urut[0].sisa}.`,
      `The one to watch is **${urut[0].kategori}**, with ${urut[0].sisa} left.`,
      `最需要留意的是 **${urut[0].kategori}**，还剩 ${urut[0].sisa}。`,
    )}`;
  } else if (cocok(/saldo|rekening|uang(ku)? (ada|berapa)|balance|account|余额|账户/i)) {
    isi = `${L('Total saldo kamu', 'Your total balance is', '你的总余额为')} **${rp(k.totalBalanceIdr ?? 0)}**.\n\n${daftar(
      (k.accounts ?? []).slice(0, 8).map((x) => `${x.name}: ${rp(Number(x.balance) || 0)}`),
    )}`;
  } else if (cocok(/tagihan|rutin|jatuh tempo|bill|due|账单|到期/i) && a.jadwalRutin14HariKeDepan?.length) {
    isi = `${L('Yang jatuh dalam 14 hari ke depan:', 'Coming up in the next 14 days:', '未来 14 天内的安排：')}\n\n${daftar(
      a.jadwalRutin14HariKeDepan.map((j) => `${j.tanggal} · **${j.nama}** ${j.nominal}`),
    )}`;
  } else {
    const kat = (a.pengeluaranPerKategori ?? []).slice(0, 4);
    isi = `${L(
      `Bulan ini uang keluar **${bulan.pengeluaran ?? '-'}**, uang masuk **${bulan.pemasukan ?? '-'}**. Rata-rata harian ${bulan.rataRataPengeluaranPerHari ?? '-'}.`,
      `This month you spent **${bulan.pengeluaran ?? '-'}** and received **${bulan.pemasukan ?? '-'}**. That is ${bulan.rataRataPengeluaranPerHari ?? '-'} a day on average.`,
      `本月支出 **${bulan.pengeluaran ?? '-'}**，收入 **${bulan.pemasukan ?? '-'}**，日均支出 ${bulan.rataRataPengeluaranPerHari ?? '-'}。`,
    )}`;
    if (kat.length) {
      isi += `\n\n${L('Pengeluaran terbesar:', 'Biggest categories:', '最大的支出类别：')}\n\n${daftar(
        kat.map((c) => `**${c.kategori}**: ${c.bulanIni} (${L('bulan lalu', 'last month', '上月')} ${c.bulanLalu})`),
      )}`;
    }
  }
  return `${isi}\n\n${L(
    'Jawaban contoh di demo. Di akunmu sendiri, Leo bisa ditanya bebas soal datamu.',
    'Sample answer in the demo. In your own account you can ask Leo anything about your data.',
    '这是演示中的示例回答。在你自己的账户里，可以随意向 Leo 提问。',
  )}`;
}

function transaksi(sistem: string, ucapan: string) {
  const ambil = <T,>(judul: string, cadangan: T): T => {
    const awal = sistem.indexOf('\n', sistem.indexOf(judul)) + 1;
    try {
      return JSON.parse(sistem.slice(awal, sistem.indexOf('\n', awal) + 1 || undefined)) as T;
    } catch {
      return cadangan;
    }
  };
  const today = /Hari ini \(WIB\): (\d{4}-\d{2}-\d{2})/.exec(sistem)?.[1] ?? new Date().toISOString().slice(0, 10);
  if (!ucapan) {
    return {
      type: 'pengeluaran',
      amount: 87500,
      category: 'Makanan & Minuman',
      sub_category: 'Belanja Dapur',
      note: L('Belanja minimarket (struk contoh)', 'Minimarket run (sample receipt)', '便利店购物（示例小票）'),
      confidence: 'high',
      account: null,
      date: today,
      place_name: 'Minimarket Contoh',
      place_address: 'Jl. Cipete Raya, Jakarta Selatan',
    };
  }
  const kategori = ambil<Array<{ category: string; sub_category: string }>>('Daftar kategori pengguna', []);
  const rekening = ambil<Array<{ name: string }>>('Daftar rekening pengguna', []);
  const d = parseQuickText(
    ucapan,
    {
      accounts: rekening.map((r) => ({ id: r.name, name: r.name })),
      categories: kategori.map((c) => ({ category: c.category, subCategory: c.sub_category })),
      history: [],
      today,
    },
    bahasaDemo(),
  );
  return {
    type: d.type ?? 'pengeluaran',
    amount: d.amount ?? null,
    category: d.category ?? null,
    sub_category: d.subCategory ?? null,
    note: d.note ?? null,
    confidence: d.amount ? 'high' : 'low',
    account: d.accountId ?? null,
    date: d.date ?? null,
    place_name: null,
    place_address: null,
  };
}

function mutasi(sistem: string) {
  const today = /hari ini \((\d{4}-\d{2}-\d{2})\)/.exec(sistem)?.[1] ?? new Date().toISOString().slice(0, 10);
  const lalu = (n: number) => new Date(Date.parse(`${today}T00:00:00Z`) - n * 86400_000).toISOString().slice(0, 10);
  return {
    transactions: [
      { date: lalu(3), note: 'QRIS WARUNG BU TINI', amount: 23000, type: 'pengeluaran' },
      { date: lalu(2), note: 'TRSF DARI RANI', amount: 150000, type: 'pemasukan' },
      { date: lalu(1), note: 'DEBIT MINIMARKET CONTOH', amount: 64500, type: 'pengeluaran' },
    ],
  };
}

function taksiran(tanya: string) {
  const nama = /Barang: (.+)/.exec(tanya)?.[1] ?? 'Barang';
  const beli = Number(/Rp\s?([\d.]+)/.exec(tanya)?.[1]?.replace(/\./g, '')) || 2_000_000;
  const wajar = Math.round((beli * 0.6) / 50_000) * 50_000 || 50_000;
  return {
    seen: null,
    price_low: Math.round(wajar * 0.88),
    price_fair: wajar,
    price_high: Math.round(wajar * 1.12),
    quick_sale: Math.round(wajar * 0.84),
    basis: L(
      'Angka contoh di demo, bukan harga pasar. Di akun asli AI mencari iklan serupa dulu.',
      'Sample figures in the demo, not market prices. In a real account the AI looks up similar listings first.',
      '演示中的示例数字，并非市场价。在真实账户中，AI 会先查找同类商品。',
    ),
    comparables: [],
    title: `${nama} - siap pakai`,
    description: `Dijual ${nama}.\nKondisi terawat, fungsi normal.\nKelengkapan sesuai foto.\nBisa cek barang dulu sebelum bayar.`,
    tips: L('Foto di tempat terang dan tulis minusnya dari awal.', 'Take photos in good light and state any flaws up front.', '在明亮处拍照，并提前说明瑕疵。'),
  };
}

function makanan(tanya: string, foto: boolean) {
  const ketik = /"""([\s\S]+)"""/.exec(tanya)?.[1]?.trim();
  const nama = (foto ? '' : ketik) || 'Nasi ayam sayur';
  return {
    is_food: true,
    name: nama.slice(0, 50),
    emoji: '🍛',
    items: [
      { name: 'Nasi putih', portion: '1 piring', kcal: 260, protein: 5, carbs: 57, fat: 1 },
      { name: foto || !ketik ? 'Ayam panggang' : ketik.slice(0, 40), portion: '1 porsi', kcal: 230, protein: 26, carbs: 4, fat: 12 },
      { name: 'Tumis sayur', portion: '1 mangkuk', kcal: 80, protein: 3, carbs: 9, fat: 4 },
    ],
    price_idr: 28000,
    score: 4,
    tip: L('Taksiran contoh di demo. Tambah sayur, kurangi minuman manis.', 'Sample estimate in the demo. More veg, fewer sweet drinks.', '演示中的示例估算。多吃蔬菜，少喝甜饮。'),
  };
}

const menuHarian = () => ({
  pesan: L('Hari ini cukup jaga porsi nasi dan jangan lupa sayur ya.', 'Today just keep the rice portion in check and do not skip the veg.', '今天控制好米饭分量，别忘了吃蔬菜。'),
  makan: [
    { jam: '07.30', isi: 'Oat pisang + 1 telur rebus', kkal: 330, protein: 15 },
    { jam: '12.30', isi: 'Nasi merah, pepes ikan, sayur asem', kkal: 520, protein: 32 },
    { jam: '18.30', isi: 'Tahu tempe bacem, capcay, nasi setengah porsi', kkal: 460, protein: 24 },
  ],
  tips: [L('Minum air dulu sebelum makan.', 'Drink water before you eat.', '饭前先喝水。')],
});

const evaluasi = () => ({
  skor: 7,
  bagus: [
    L('Latihan sudah jalan tiga kali minggu ini.', 'You got three workouts in this week.', '本周完成了三次训练。'),
    L('Protein rata-rata mendekati target.', 'Your average protein is close to the target.', '平均蛋白质摄入接近目标。'),
  ],
  perbaiki: [L('Camilan sore masih sering manis.', 'Afternoon snacks are still often sweet.', '下午的零食仍常是甜的。')],
  mingguDepan: L('Ganti dua camilan manis dengan buah. (Evaluasi contoh di demo.)', 'Swap two sweet snacks for fruit. (Sample review in the demo.)', '把两次甜食换成水果。（演示中的示例评估）'),
});
