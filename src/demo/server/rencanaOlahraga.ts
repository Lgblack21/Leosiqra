import { L } from './bahasa';

/** Rencana 4 minggu contoh, bentuknya sama dengan jawaban AI (tetap disaring sanitizePlan di Worker). */
export const rencanaContoh = () => {
  const latihan = (ke: number) => [
    { hari: 1, judul: L('Kaki & jalan cepat', 'Legs & brisk walk', '腿部与快走'), gerakan: [{ key: 'jalan-cepat', set: 1, jumlah: 15 + ke * 2 }, { key: 'squat-kursi', set: 3, jumlah: 8 + ke }, { key: 'glute-bridge', set: 3, jumlah: 10 + ke }, { key: 'peregangan-betis', set: 2, jumlah: 20 }] },
    { hari: 3, judul: L('Badan atas', 'Upper body', '上半身'), gerakan: [{ key: 'jalan-di-tempat', set: 1, jumlah: 8 }, { key: 'push-up-dinding', set: 3, jumlah: 8 + ke }, { key: 'bird-dog', set: 3, jumlah: 8 + ke }, { key: 'peregangan-dada', set: 2, jumlah: 20 }] },
    { hari: 5, judul: L('Perut & keseimbangan', 'Core & balance', '核心与平衡'), gerakan: [{ key: 'jalan-cepat', set: 1, jumlah: 15 }, { key: 'plank-lutut', set: 3, jumlah: 15 + ke * 5 }, { key: 'dead-bug', set: 3, jumlah: 8 + ke }, { key: 'child-pose', set: 2, jumlah: 30 }] },
    { hari: 6, judul: L('Jalan santai', 'Easy walk', '轻松散步'), gerakan: [{ key: 'jalan-kaki', set: 1, jumlah: 30 }] },
  ];
  const menu = [
    { nama: 'Menu A', makan: [{ jam: '07.00', isi: 'Oat, pisang, telur rebus' }, { jam: '12.30', isi: 'Nasi merah, ayam panggang, tumis buncis' }, { jam: '16.00', isi: 'Pepaya potong' }, { jam: '19.00', isi: 'Sup ikan, tahu kukus' }] },
    { nama: 'Menu B', makan: [{ jam: '07.00', isi: 'Roti gandum, telur dadar sayur' }, { jam: '12.30', isi: 'Gado-gado, lontong setengah porsi' }, { jam: '16.00', isi: 'Kacang rebus segenggam' }, { jam: '19.00', isi: 'Pepes tahu, sayur bening, nasi setengah porsi' }] },
  ];
  const fokus = [
    L('Bangun kebiasaan dulu', 'Build the habit first', '先养成习惯'),
    L('Tambah langkah pelan-pelan', 'Add steps gradually', '逐步增加步数'),
    L('Rapikan porsi makan malam', 'Tidy up dinner portions', '调整晚餐分量'),
    L('Jaga ritme, jangan ngebut', 'Keep the rhythm, no rushing', '保持节奏，不急进'),
  ];
  return {
    ringkasan: L(
      'Program contoh: tiga kali latihan ringan dan satu jalan santai per minggu, makan tetap menu rumahan.',
      'Sample program: three light workouts and one easy walk a week, with everyday home cooking.',
      '示例计划：每周三次轻量训练加一次散步，饮食以家常菜为主。',
    ),
    aturanMakan: [
      L('Setengah piring diisi sayur', 'Fill half the plate with vegetables', '半盘是蔬菜'),
      L('Minuman manis maksimal dua kali seminggu', 'Sweet drinks at most twice a week', '甜饮每周最多两次'),
      L('Makan malam sebelum jam 8', 'Dinner before 8 pm', '晚上八点前吃晚餐'),
    ],
    minggu: [1, 2, 3, 4].map((ke) => ({
      ke,
      fokus: fokus[ke - 1],
      tips: [L('Tidur cukup, minimal 7 jam', 'Sleep at least 7 hours', '保证至少 7 小时睡眠'), L('Minum 8 gelas sehari', 'Drink 8 glasses of water a day', '每天喝 8 杯水')],
      menu,
      latihan: latihan(ke),
    })),
  };
};
