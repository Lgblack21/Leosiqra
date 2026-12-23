import { METODE_BY_KEY } from '../../lib/olahraga/metode';
import { L } from './bahasa';
import { coba, type Bekal } from './isi';
import { saatWIB } from './jam';

/** Barang, koleksi, makan, olahraga, sehat, fokus, cerita, kanvas, pajak. */
export async function isiGayaHidup(b: Bekal) {
  const { kirim, sql, rek, h, saat, uuid, r, uid, today } = b;
  const iso = (n: number, jam: number) => new Date(saatWIB(h(n), jam * 60)).toISOString();

  const barang: Array<Record<string, unknown>> = [
    { name: 'iPhone 14', brand: 'Apple', variant: '128 GB', category: 'Elektronik', purchase_price: 11_999_000, purchase_date: h(-420), warranty_until: h(-55), value_mode: 'auto' },
    { name: 'MacBook Air M2', brand: 'Apple', variant: '256 GB', category: 'Elektronik', purchase_price: 15_499_000, purchase_date: h(-300), warranty_until: h(65), value_mode: 'auto' },
    { name: 'Honda Beat', brand: 'Honda', variant: '2022', category: 'Kendaraan', purchase_price: 17_800_000, purchase_date: h(-900), value_mode: 'manual', manual_value: 13_200_000 },
    { name: L('Meja kerja', 'Work desk', '书桌'), brand: 'IKEA', category: 'Perabot', purchase_price: 1_899_000, purchase_date: h(-250), value_mode: 'auto' },
    { name: L('Jam tangan', 'Watch', '手表'), brand: 'Seiko', variant: '5 Sports', category: 'Jam & perhiasan', purchase_price: 3_650_000, purchase_date: h(-500), value_mode: 'tetap' },
  ];
  for (const isi of barang) await coba(`barang ${isi.name}`, () => kirim('POST', '/api/member/items', isi));

  await coba('jualan barang', async () => {
    const taksir = { price_low: 1_900_000, price_fair: 2_200_000, price_high: 2_500_000, quick_sale: 1_800_000, basis: L('Angka contoh di demo.', 'Sample figures in the demo.', '演示中的示例数字。'), seen: null, comparables: [], tips: null, web: false };
    sql(
      `INSERT INTO listings (id, user_id, name, variant, condition, completeness, area, appraisal_json, price, title, description, status, created_at, updated_at)
       VALUES (?, ?, 'Kamera Fujifilm X-A3', 'Kit 16-50', 'Bagus', 'Dus, charger, strap', 'Jakarta Selatan', ?, 2200000, 'Fujifilm X-A3 kit, jarang dipakai', ?, 'dijual', ?, ?)`,
      [uuid(), uid, JSON.stringify(taksir), 'Kamera jarang dipakai, semua fungsi normal.\nAda lecet halus di sisi kanan.\nCOD Jakarta Selatan.', iso(-6, 19), iso(-6, 19)],
    );
  });

  await coba('koleksi', async () => {
    const isi: Array<[string, string, number, number, string, number]> = [
      ['Hot Wheels Skyline R34', '2021', 1, 85_000, 'Mint', 160_000],
      ['One Piece Vol. 1', 'Cetakan lama', 1, 45_000, 'Bekas', 120_000],
      ['Gunpla RX-78-2 MG', 'Master Grade', 1, 620_000, 'Segel', 700_000],
      ['Piringan hitam Chrisye', 'Badai Pasti Berlalu', 1, 900_000, 'Bagus', 1_350_000],
    ];
    for (const [name, note, quantity, purchase_price, condition, manual_value] of isi) {
      await coba(`koleksi ${name}`, () => kirim('POST', '/api/member/collectibles', { kind: 'lainnya', name, note, quantity, purchase_price, manual_value, condition, acquired_date: h(-200) }));
    }
    for (let n = 90; n >= 0; n -= 3) {
      sql('INSERT OR REPLACE INTO collectible_value_history (user_id, day, value_idr, cost_idr) VALUES (?, ?, ?, 1650000)', [uid, h(-n), Math.round(2_330_000 - n * 5_200 + r.antara(-40_000, 40_000))]);
    }
  });

  // Makan: seminggu terakhir, hari ini cukup sarapan.
  const menu: Array<[string, string, string, number, number, number, number, number, number]> = [
    ['Bubur ayam', '07:20', 'sarapan', 370, 16, 52, 10, 15_000, 3],
    ['Nasi merah ayam panggang', '12:25', 'siang', 540, 34, 62, 15, 32_000, 4],
    ['Gado-gado', '12:40', 'siang', 480, 19, 48, 23, 25_000, 4],
    ['Soto ayam', '19:05', 'malam', 430, 26, 40, 17, 28_000, 4],
    ['Oat pisang', '07:05', 'sarapan', 320, 11, 55, 7, 12_000, 5],
    ['Pisang goreng', '16:10', 'camilan', 260, 3, 38, 11, 10_000, 2],
  ];
  for (let n = 7; n >= 0; n--) {
    const dipilih = n === 0 ? [menu[4]] : [menu[n % 2 ? 0 : 4], menu[1 + (n % 2)], menu[3], ...(n % 3 ? [] : [menu[5]])];
    for (const [name, time, slot, kcal, protein, carbs, fat, price, score] of dipilih) {
      await coba(`makan ${name}`, () =>
        saat(n === 0 ? -1 : -n, 21, () => kirim('POST', '/api/member/meals', { request_id: uuid(), name, date: h(n === 0 ? -1 : -n), time, slot, items: [{ name, portion: '1 porsi', kcal, protein, carbs, fat }], kcal, protein, carbs, fat, price, score, tip: null, record_expense: false })),
      );
    }
  }

  await coba('profil sehat', () => kirim('PUT', '/api/member/health/profile', { birth_year: Number(today.slice(0, 4)) - 28, sex: 'l', catin: false }));
  for (const [n, item_key, label, place, results] of [
    [-150, 'tekanan-darah', 'Tekanan darah', 'Puskesmas Cilandak', { sis: 124, dia: 82 }],
    [-20, 'tekanan-darah', 'Tekanan darah', 'Klinik kantor', { sis: 118, dia: 78 }],
    [-20, 'gula-darah', 'Gula darah', 'Klinik kantor', { gd: 96 }],
    [-12, 'status-gizi', 'Status gizi', 'Klinik kantor', { bb: 74.2, tb: 171, lp: 86 }],
  ] as const) {
    await coba(`cek ${item_key}`, () => saat(n, 10, () => kirim('POST', '/api/member/health/checks', { request_id: uuid(), item_key, date: h(n), place, free: true, label, results })));
  }
  for (const [n, amount, sub, note] of [
    [-44, 185_000, 'Dokter', L('Periksa flu', 'Flu check-up', '看感冒')],
    [-13, 74_000, 'Obat', L('Obat maag', 'Stomach medicine', '胃药')],
  ] as const) {
    await coba(`biaya sehat ${sub}`, () => saat(n, 17, () => kirim('POST', '/api/member/health/costs', { request_id: uuid(), amount, sub, date: h(n), account_id: rek.bank, note })));
  }
  await coba('asuransi', async () => {
    const { id, policy } = await kirim<{ id?: string; policy?: { id: string } }>('POST', '/api/member/health/policies', { insurer_name: 'Asuransi Contoh', kind: 'kesehatan', period: 'bulanan', premium: 320_000, coverage: 150_000_000, next_due: h(14), account_id: rek.bank, product: 'Rawat inap', policy_no: 'DEMO-0001' });
    await kirim('POST', '/api/member/health/policies', { insurer_name: 'BPJS Kesehatan', kind: 'kantor', period: 'bulanan', premium: 0 });
    for (const [n, title, amount, disetujui, status] of [
      [-44, L('Periksa flu', 'Flu check-up', '看感冒'), 185_000, 160_000, 'cair'],
      [-9, L('Cek darah', 'Blood test', '验血'), 340_000, null, 'diajukan'],
    ] as const) {
      sql(
        `INSERT INTO health_claims (id, user_id, policy_id, title, amount, approved_amount, status, submitted_at, paid_at, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [uuid(), uid, id ?? policy?.id ?? null, title, amount, disetujui, status, h(n), disetujui ? h(n + 12) : null, iso(n, 10), iso(n, 10)],
      );
    }
  });

  // Olahraga: profil, timbangan, program 4 minggu yang sedang jalan, latihan, kebiasaan.
  await coba('profil olahraga', () =>
    saat(-56, 8, () => kirim('PUT', '/api/member/fit/profile', { profile: { sex: 'l', birthYear: Number(today.slice(0, 4)) - 28, heightCm: 171, weightKg: 77.4, waistCm: 90, activity: 'duduk', goalKg: 70, conditions: [], equipment: 'tanpa', experience: 'pernah' } })),
  );
  for (let m = 7; m >= 0; m--) {
    const kg = Math.round((73.8 + m * 0.45 + r.antara(-2, 2) / 10) * 10) / 10;
    await coba('timbangan', () => saat(-m * 7, 7, () => kirim('POST', '/api/member/fit/weights', { date: h(-m * 7), kg, waist_cm: 85 + m * 0.6 })));
  }
  let program: string | undefined;
  await coba('program', async () => {
    const jawaban = jawabanKuis();
    const res = await saat(-11, 8, () => kirim<{ program?: { id: string } }>('POST', '/api/member/fit/programs', { request_id: uuid(), diet_key: 'defisit-seimbang', jawaban }));
    program = res.program?.id;
  });
  for (const n of [-24, -21, -17, -11, -9, -6, -4, -2]) {
    await coba('latihan', () =>
      saat(n, 18, () =>
        kirim('POST', '/api/member/fit/workouts', {
          id: uuid(),
          date: h(n),
          items: [{ key: 'jalan-cepat', set: 1, jumlah: r.antara(15, 25) }, { key: 'squat-kursi', set: 3, jumlah: 10 }, { key: n % 2 ? 'plank-lutut' : 'push-up-dinding', set: 3, jumlah: n % 2 ? 25 : 10 }],
          ...(n >= -11 && program ? { program_id: program } : {}),
        }),
      ),
    );
  }
  for (const [name, emoji, kind, target, unit, peluang] of [
    [L('Minum 8 gelas', 'Drink 8 glasses', '喝八杯水'), '💧', 'angka', 8, L('gelas', 'glasses', '杯'), 0.9],
    [L('Jalan 6.000 langkah', 'Walk 6,000 steps', '走 6000 步'), '🚶', 'cek', null, null, 0.75],
    [L('Tidur sebelum jam 11', 'In bed before 11', '十一点前睡觉'), '🌙', 'cek', null, null, 0.6],
  ] as const) {
    await coba(`kebiasaan ${name}`, async () => {
      const id = uuid();
      await saat(-34, 7, () => kirim('POST', '/api/member/fit/habits', { id, name, emoji, kind, ...(target ? { target, unit } : {}), goalDays: 21 }));
      for (let n = -33; n < 0; n++) {
        if (r.angka() > peluang) continue;
        await saat(n, 22, () => kirim('PUT', `/api/member/fit/habits/${id}/log`, { date: h(n), value: target ? r.antara(6, 9) : 1 }));
      }
    });
  }

  const fokus = [
    ['kerja', L('Laporan bulanan', 'Monthly report', '月度报告')],
    ['belajar', L('Belajar bahasa Jepang', 'Japanese lessons', '学日语')],
    ['baca', L('Baca buku keuangan', 'Reading on money', '读理财书')],
    ['usaha', L('Rapikan stok kafe', 'Sort café stock', '整理咖啡馆库存')],
  ] as const;
  for (let n = -27; n < 0; n++) {
    for (let i = 0; i < (n % 4 === 0 ? 0 : 1 + (r.angka() > 0.6 ? 1 : 0)); i++) {
      const [kind, label] = r.pilih(fokus);
      const lama = r.pilih([25, 25, 45, 50]);
      const mulai = saatWIB(h(n), r.antara(9, 20) * 60);
      await coba('fokus', () => saat(n, 23, () => kirim('POST', '/api/member/focus', { id: uuid(), kind, label, planned_min: lama, focus_sec: lama * 60, completed: true, started_at: new Date(mulai).toISOString(), ended_at: new Date(mulai + lama * 60_000).toISOString() })));
    }
  }

  const cerita: Array<[number, number, string]> = [
    [-13, 4, L('Gajian. Langsung pisahin tabungan sebelum kepikiran belanja.', 'Payday. Moved the savings out before I could think about shopping.', '发工资了，先把储蓄转走，免得乱花。')],
    [-9, 3, L('Rapat panjang, untung sempat kopi sore sama Bima.', 'Long meetings, but got an afternoon coffee with Bima.', '会议很长，还好下午和 Bima 喝了咖啡。')],
    [-6, 5, L('Kafe ramai dari pagi. Kopi susu gula aren habis duluan.', 'The café was busy all morning. Palm sugar latte sold out first.', '咖啡馆一早就很忙，椰糖拿铁最先卖完。')],
    [-4, 2, L('Kurang tidur. Besok harus tidur lebih cepat.', 'Slept badly. Early night tomorrow.', '没睡好，明天要早点睡。')],
    [-2, 4, L('Jalan pagi 40 menit, badan enteng.', '40-minute morning walk, felt light.', '早晨散步四十分钟，很轻松。')],
    [-1, 4, L('Masak sendiri, hemat dan enak.', 'Cooked at home, cheap and good.', '自己做饭，省钱又好吃。')],
  ];
  for (const [n, mood, text] of cerita) await coba('cerita', () => saat(n, 21, () => kirim('PUT', `/api/member/stories/${h(n)}`, { mood, text })));

  await coba('kanvas', async () => {
    const id = uuid();
    const { rev, canvas } = await kirim<{ rev?: number; canvas?: { rev?: number } }>('POST', '/api/member/canvas', { id, template: 'darurat', title: L('Dana darurat 6 bulan', '6-month emergency fund', '六个月应急基金') });
    await kirim('PUT', `/api/member/canvas/${id}`, { rev: rev ?? canvas?.rev ?? 0, state: { answers: {}, done: {}, nums: {}, pos: {}, notes: [] } });
    await kirim('POST', '/api/member/canvas', { id: uuid(), template: 'nikah', title: L('Rencana nikah', 'Wedding plan', '婚礼计划') });
  });

  const tahun = today.slice(0, 4);
  await coba('pajak', () =>
    kirim('PUT', `/api/member/tax/settings?year=${tahun}`, {
      settings: { status: 'TK', tanggungan: 0, karyawan: true, gajiBruto: null, iuranPensiun: 1_500_000, pph21Dipotong: 4_800_000, usahaMode: 'final', umkmMulai: Number(tahun), omzetManual: {}, umkmSetor: {}, zakat: null, penghasilanLain: 0, sptLapor: false, sptTanggal: null, dokumen: { bupot: true } },
    }),
  );
}

// Jawaban "cocok" untuk semua pertanyaan metode diet yang dipakai program contoh.
const jawabanKuis = () =>
  Object.fromEntries(METODE_BY_KEY['defisit-seimbang'].pertanyaan.map((q) => [q.id, q.jenis === 'sanggup' ? 'ya' : q.benar]));
