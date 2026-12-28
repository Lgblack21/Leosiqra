import { acak } from './acak';
import { L } from './bahasa';
import type { Alat } from './inti';
import { geserHari, jamWIB, saatWIB, tanggalWIB } from './jam';

// Transaksi contoh yang tumbuh sendiri: tiap tanggal punya 1–2 catatan, selalu sama untuk tanggal yang sama.
export const HARI_RIWAYAT = 185;

export type KunciRekening = 'bank' | 'gopay' | 'tunai' | 'kartu';
type Tempat = { lat: number; lng: number; nama: string; alamat: string };
type Catatan = {
  jenis: 'keluar' | 'masuk' | 'pindah';
  jam: number; // menit sejak 00.00 WIB
  nominal: number;
  dari: KunciRekening;
  ke?: KunciRekening;
  kategori?: string;
  sub?: string;
  catatan: string;
  tempat?: Tempat;
};
type R = ReturnType<typeof acak>;

const TEMPAT = {
  cipete: { lat: -6.2743, lng: 106.8021, nama: 'Warung Bu Tini', alamat: 'Cipete, Jakarta Selatan' },
  blokm: { lat: -6.2443, lng: 106.7986, nama: 'Kedai Kopi Blok M', alamat: 'Blok M, Jakarta Selatan' },
  tebet: { lat: -6.2262, lng: 106.8532, nama: 'Soto Tebet', alamat: 'Tebet, Jakarta Selatan' },
  sudirman: { lat: -6.2088, lng: 106.8228, nama: 'Kantin Kantor', alamat: 'Sudirman, Jakarta Pusat' },
  kemang: { lat: -6.2608, lng: 106.8146, nama: 'Pasar Swalayan Kemang', alamat: 'Kemang, Jakarta Selatan' },
  bandung: { lat: -6.9034, lng: 107.6181, nama: 'Batagor Riau', alamat: 'Jl. Riau, Bandung' },
} satisfies Record<string, Tempat>;

const MAKAN = 'Makanan & Minuman';
const jam = (j: number, m = 0) => j * 60 + m;

const bulanan = (tgl: string, r: R): Catatan | null => {
  const hari = Number(tgl.slice(8));
  const bulan = Number(tgl.slice(5, 7));
  switch (hari) {
    case 3:
      return { jenis: 'keluar', jam: jam(8, 10), nominal: 2_200_000, dari: 'bank', kategori: 'Tempat Tinggal', sub: 'Sewa & Kos', catatan: L('Bayar kos', 'Room rent', '房租') };
    case 2:
      return { jenis: 'pindah', jam: jam(7, 45), nominal: 400_000, dari: 'bank', ke: 'gopay', catatan: L('Isi GoPay', 'GoPay top-up', 'GoPay 充值') };
    case 4:
      return { jenis: 'masuk', jam: jam(16, 20), nominal: r.antara(180_000, 420_000, 10_000), dari: 'bank', kategori: 'Usaha & Freelance', sub: 'Jual Barang', catatan: L('Jual barang bekas', 'Sold used items', '出售二手物品') };
    case 5:
      return { jenis: 'keluar', jam: jam(9, 5), nominal: r.antara(240_000, 330_000, 1000), dari: 'bank', kategori: 'Tagihan & Utilitas', sub: 'Listrik', catatan: L('Token listrik', 'Electricity', '电费') };
    case 7:
      return { jenis: 'keluar', jam: jam(10, 20), nominal: 350_000, dari: 'bank', kategori: 'Tagihan & Utilitas', sub: 'Internet & Pulsa', catatan: L('Internet rumah', 'Home internet', '家庭宽带') };
    case 10:
      return { jenis: 'keluar', jam: jam(8, 30), nominal: 1_000_000, dari: 'bank', kategori: 'Keluarga & Sosial', sub: 'Kirim ke Keluarga', catatan: L('Kirim ke Ibu', 'Money for Mum', '给妈妈转账') };
    case 12:
      return { jenis: 'pindah', jam: jam(12, 5), nominal: 500_000, dari: 'bank', ke: 'tunai', catatan: L('Tarik tunai', 'Cash withdrawal', '取现') };
    case 15:
      return { jenis: 'keluar', jam: jam(6, 30), nominal: 120_000, dari: 'kartu', kategori: 'Hiburan', sub: 'Langganan', catatan: L('Langganan film & musik', 'Film & music plans', '影音会员') };
    case 18:
      return { jenis: 'pindah', jam: jam(7, 50), nominal: 300_000, dari: 'bank', ke: 'gopay', catatan: L('Isi GoPay', 'GoPay top-up', 'GoPay 充值') };
    case 20:
      return bulan % 2
        ? { jenis: 'masuk', jam: jam(15, 40), nominal: r.antara(1_500_000, 2_800_000, 50_000), dari: 'bank', kategori: 'Usaha & Freelance', sub: 'Proyek', catatan: L('Proyek desain logo', 'Logo design project', '标志设计项目') }
        : { jenis: 'masuk', jam: jam(9, 0), nominal: r.antara(45_000, 90_000, 500), dari: 'bank', kategori: 'Hasil Investasi', sub: 'Dividen', catatan: L('Dividen saham', 'Stock dividend', '股票分红') };
    case 22:
      // Nominalnya sebagian besar tagihan saat itu, dihitung ketika dicatat.
      return { jenis: 'pindah', jam: jam(19, 30), nominal: 0, dari: 'bank', ke: 'kartu', catatan: L('Bayar kartu kredit', 'Credit card payment', '还信用卡') };
    case 1:
      return { jenis: 'masuk', jam: jam(6, 15), nominal: 12_500_000, dari: 'bank', kategori: 'Gaji', sub: 'Gaji Bulanan', catatan: L('Gaji bulanan', 'Monthly salary', '月薪') };
    case 28:
      return { jenis: 'keluar', jam: jam(10, 0), nominal: r.antara(100_000, 300_000, 50_000), dari: 'tunai', kategori: 'Keluarga & Sosial', sub: 'Kondangan & Hadiah', catatan: L('Kondangan teman', "Friend's wedding gift", '朋友婚礼礼金') };
    default:
      return null;
  }
};

type Pilihan = { jam: [number, number]; rp: [number, number, number]; dari: KunciRekening[]; k: string; s: string; c: () => string; t?: Tempat; akhirPekan?: boolean };
const BIASA: Pilihan[] = [
  { jam: [7, 9], rp: [12_000, 25_000, 1000], dari: ['tunai', 'gopay'], k: MAKAN, s: 'Makan', c: () => L('Sarapan bubur ayam', 'Chicken porridge breakfast', '早餐鸡肉粥'), t: TEMPAT.cipete },
  { jam: [12, 13], rp: [25_000, 48_000, 1000], dari: ['gopay', 'tunai', 'bank'], k: MAKAN, s: 'Makan', c: () => L('Makan siang kantor', 'Office lunch', '公司午餐'), t: TEMPAT.sudirman },
  { jam: [12, 14], rp: [28_000, 55_000, 1000], dari: ['gopay'], k: MAKAN, s: 'Makan', c: () => L('Soto dan es teh', 'Soto and iced tea', '印尼汤和冰茶'), t: TEMPAT.tebet },
  { jam: [15, 16], rp: [22_000, 45_000, 1000], dari: ['gopay', 'kartu'], k: MAKAN, s: 'Jajan & Kopi', c: () => L('Kopi susu sore', 'Afternoon coffee', '下午咖啡'), t: TEMPAT.blokm },
  { jam: [8, 9], rp: [14_000, 32_000, 500], dari: ['gopay'], k: 'Transportasi', s: 'Transportasi Online', c: () => L('Ojol ke kantor', 'Ride to the office', '打车上班') },
  { jam: [17, 18], rp: [30_000, 60_000, 5000], dari: ['tunai', 'bank'], k: 'Transportasi', s: 'Bensin', c: () => L('Isi bensin', 'Petrol', '加油') },
  { jam: [18, 19], rp: [6_000, 15_000, 1000], dari: ['tunai'], k: 'Transportasi', s: 'Parkir & Tol', c: () => L('Parkir', 'Parking', '停车费') },
  { jam: [19, 20], rp: [40_000, 95_000, 1000], dari: ['kartu', 'bank'], k: MAKAN, s: 'Makan', c: () => L('Makan malam', 'Dinner', '晚餐') },
  { jam: [18, 20], rp: [18_000, 45_000, 500], dari: ['bank', 'tunai'], k: 'Kesehatan', s: 'Obat', c: () => L('Vitamin dan obat', 'Vitamins and medicine', '维生素和药品') },
  { jam: [20, 21], rp: [50_000, 140_000, 1000], dari: ['bank'], k: 'Belanja', s: 'Rumah Tangga', c: () => L('Sabun dan tisu', 'Soap and tissues', '肥皂和纸巾') },
  { jam: [9, 11], rp: [140_000, 320_000, 1000], dari: ['bank', 'kartu'], k: MAKAN, s: 'Belanja Dapur', c: () => L('Belanja mingguan', 'Weekly groceries', '每周买菜'), t: TEMPAT.kemang, akhirPekan: true },
  { jam: [14, 16], rp: [50_000, 130_000, 5000], dari: ['kartu', 'gopay'], k: 'Hiburan', s: 'Nonton & Musik', c: () => L('Nonton bioskop', 'Cinema', '看电影'), akhirPekan: true },
  { jam: [10, 12], rp: [45_000, 70_000, 5000], dari: ['tunai'], k: 'Perawatan Diri', s: 'Salon & Cukur', c: () => L('Potong rambut', 'Haircut', '理发'), akhirPekan: true },
  { jam: [13, 17], rp: [150_000, 390_000, 1000], dari: ['kartu'], k: 'Belanja', s: 'Pakaian', c: () => L('Kemeja kerja', 'Work shirt', '衬衫'), akhirPekan: true },
  { jam: [11, 14], rp: [55_000, 120_000, 1000], dari: ['gopay'], k: 'Hiburan', s: 'Jalan-jalan', c: () => L('Jajan di Bandung', 'Snacks in Bandung', '万隆小吃'), t: TEMPAT.bandung, akhirPekan: true },
];

export const catatanTanggal = (tgl: string): Catatan[] => {
  const r = acak(`leosiqra-demo-${tgl}`);
  const hari = new Date(`${tgl}T00:00:00Z`).getUTCDay();
  const libur = hari === 0 || hari === 6;
  const tetap = bulanan(tgl, r);
  const jumlah = r.angka() < 0.55 ? 2 : 1;
  const hasil: Catatan[] = tetap ? [tetap] : [];
  const kolam = BIASA.filter((p) => (libur ? p.akhirPekan || p.s === 'Makan' || p.s === 'Jajan & Kopi' : !p.akhirPekan));
  while (hasil.length < jumlah) {
    const p = kolam.splice(Math.floor(r.angka() * kolam.length), 1)[0];
    hasil.push({
      jenis: 'keluar',
      jam: jam(r.antara(p.jam[0], p.jam[1]), r.antara(0, 59)),
      nominal: r.antara(...p.rp),
      dari: r.pilih(p.dari),
      kategori: p.k,
      sub: p.s,
      catatan: p.c(),
      tempat: p.t,
    });
  }
  return hasil.sort((a, b) => a.jam - b.jam);
};

/** Isi semua tanggal yang belum tercatat sampai hari ini. Yang sudah dihapus pengunjung tidak dimunculkan lagi. */
export async function lengkapiHarian({ kirim, sql, baca, pada }: Alat) {
  sql('CREATE TABLE IF NOT EXISTS demo_harian (tgl TEXT, ke INTEGER, PRIMARY KEY (tgl, ke))');
  const today = tanggalWIB();
  const kini = jamWIB();
  const sudah = new Set(baca('SELECT tgl, ke FROM demo_harian').map(([t, ke]) => `${t}/${ke}`));
  const rekening = Object.fromEntries(baca('SELECT kunci, id FROM demo_rekening').map(([k, id]) => [k, id])) as Record<KunciRekening, string>;
  const awal = String(baca("SELECT COALESCE(MAX(tgl), '') FROM demo_harian")[0]?.[0] || geserHari(today, -HARI_RIWAYAT));
  let baru = 0;

  for (let tgl = awal; tgl <= today; tgl = geserHari(tgl, 1)) {
    for (const [ke, c] of catatanTanggal(tgl).entries()) {
      if (sudah.has(`${tgl}/${ke}`)) continue;
      let menit = c.jam;
      if (tgl === today && menit > kini) {
        // Hari ini minimal satu catatan sudah ada; yang kedua muncul saat jamnya tiba.
        if (ke > 0) continue;
        menit = kini;
      }
      sql('INSERT INTO demo_harian (tgl, ke) VALUES (?, ?)', [tgl, ke]);
      pada(saatWIB(tgl, menit));
      try {
        await catat(tgl, c);
        baru++;
      } catch (e) {
        // Rekeningnya bisa saja sudah dihapus pengunjung: hari itu dilewati.
        console.warn('demo harian', tgl, e);
      }
    }
  }
  pada(null);
  return baru;

  async function catat(tgl: string, c: Catatan) {
    if (c.jenis === 'pindah') {
      const tagihan = c.ke === 'kartu' ? -Number(baca('SELECT balance FROM accounts WHERE id = ?', [rekening.kartu])[0]?.[0] ?? 0) : 0;
      if (c.ke === 'kartu' && tagihan <= 0) return;
      await kirim('POST', '/api/member/transfer', { from_account_id: rekening[c.dari], to_account_id: rekening[c.ke!], amount: c.nominal || Math.ceil((tagihan * 0.7) / 1000) * 1000, note: c.catatan, date: tgl });
      return;
    }
    const { id } = await kirim<{ id: string }>('POST', '/api/member/quick-transaction', {
      type: c.jenis === 'masuk' ? 'pemasukan' : 'pengeluaran',
      amount: c.nominal,
      category: c.kategori,
      sub_category: c.sub,
      account_id: rekening[c.dari],
      note: c.catatan,
      date: tgl,
    });
    if (c.tempat) {
      const { lat, lng, nama, alamat } = c.tempat;
      await kirim('PUT', `/api/member/places/${id}`, { lat, lng, name: nama, address: alamat, source: 'cari' });
    }
  }
}
