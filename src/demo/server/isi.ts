import { STANDARD_PRICING, buildStandardPackages } from '../../lib/paket';
import { CATEGORY_TEMPLATE } from '../../lib/defaultCategories';
import { acak } from './acak';
import { L } from './bahasa';
import { HARI_RIWAYAT, lengkapiHarian, type KunciRekening } from './harian';
import type { Alat } from './inti';
import { isiGayaHidup } from './isiGayaHidup';
import { isiUsaha } from './isiUsaha';
import { geserHari, saatWIB, tanggalWIB } from './jam';

export { lengkapiHarian };

export type Bekal = Alat & {
  uid: string;
  today: string;
  rek: Record<KunciRekening | 'tabungan' | 'saham', string>;
  /** Tanggal n hari dari hari ini (negatif = lalu). */
  h: (n: number) => string;
  /** Jalankan dengan jam digeser ke `n` hari dari hari ini. */
  saat: <T>(n: number, jam: number, kerja: () => Promise<T>) => Promise<T>;
  uuid: () => string;
  r: ReturnType<typeof acak>;
};

// Satu fitur gagal diisi tidak boleh merusak demo: dicatat, lalu lanjut ke fitur berikutnya.
export const gagalIsi: string[] = [];
export const coba = async (nama: string, kerja: () => Promise<unknown>) => {
  try {
    await kerja();
  } catch (e) {
    gagalIsi.push(`${nama}: ${e instanceof Error ? e.message : e}`);
    console.error('Isi demo gagal:', nama, e);
  }
};

const NAMA = 'Dimas Pratama';

export async function isiAwal(alat: Alat, uid: string, sesi: string) {
  gagalIsi.length = 0;
  const { kirim, sql, baca, pada } = alat;
  const today = tanggalWIB();
  const h = (n: number) => geserHari(today, n);
  const awal = h(-HARI_RIWAYAT);
  const lahir = new Date(saatWIB(awal, 7 * 60)).toISOString();
  const kiniIso = new Date().toISOString();
  const nanti = new Date(saatWIB(h(365), 0)).toISOString();

  sql(
    `INSERT INTO users (id, email, password_hash, name, username, role, plan, status, expired_at, currency_initialized, metadata_json, created_at, updated_at)
     VALUES (?, 'dimas@example.com', '-', ?, 'dimas', 'user', 'PRO', 'AKTIF', ?, 1, ?, ?, ?)`,
    [uid, NAMA, nanti, JSON.stringify({ paket: 'MAX', onboarded: true }), lahir, lahir],
  );
  sql('INSERT INTO sessions (id, user_id, role, expires_at, created_at, last_seen_at) VALUES (?, ?, ?, ?, ?, ?)', [
    sesi,
    uid,
    'user',
    nanti,
    kiniIso,
    kiniIso,
  ]);

  sql(
    `INSERT INTO admin_settings (settings_key, id, value_json, updated_at, bank_name, bank_account_name, bank_number) VALUES ('global', 'global', ?, ?, 'BCA', ?, '0000000000')`,
    [
      JSON.stringify({ proPackages: buildStandardPackages(STANDARD_PRICING) }),
      kiniIso,
      L('Contoh, jangan transfer', 'Sample, do not transfer', '示例，请勿转账'),
    ],
  );

  // Rekening, kategori, dan mata uang dibuat pada hari pertama riwayat.
  pada(saatWIB(awal, 7 * 60));
  await kirim('POST', '/api/member/onboarding', {
    name: NAMA,
    whatsapp: '',
    currency: { code: 'IDR', name: 'Rupiah Indonesia', symbol: 'Rp' },
    categories: CATEGORY_TEMPLATE.flatMap((k) => k.subs.map((s) => ({ category: k.category, subCategory: s }))),
    account: null,
  });
  const rek = {} as Bekal['rek'];
  sql('CREATE TABLE demo_rekening (kunci TEXT PRIMARY KEY, id TEXT)');
  const buka = async (kunci: keyof Bekal['rek'], isi: Record<string, unknown>) => {
    rek[kunci] = (
      await kirim<{ id: string }>('POST', '/api/member/accounts', {
        currency: 'IDR',
        initial_balance: isi.balance,
        ...isi,
      })
    ).id;
    sql('INSERT INTO demo_rekening (kunci, id) VALUES (?, ?)', [kunci, rek[kunci]]);
  };
  await buka('bank', { name: 'BCA', type: 'Bank Account', balance: 18_400_000, logo_label: 'BCA' });
  await buka('tabungan', { name: 'Bank Jago', type: 'Bank Account', balance: 6_500_000, logo_label: 'Bank Jago' });
  await buka('gopay', { name: 'GoPay', type: 'E-Wallet', balance: 640_000, logo_label: 'GoPay' });
  await buka('tunai', { name: L('Dompet tunai', 'Cash', '现金'), type: 'Cash', balance: 850_000 });
  await buka('kartu', {
    name: 'Kartu Kredit BCA',
    type: 'Credit Card',
    balance: -420_000,
    credit_limit: 15_000_000,
    card_color: 'indigo',
    card_last4: '4821',
    card_network: 'visa',
    statement_day: 17,
    due_day: 3,
  });
  await buka('saham', { name: 'RDN Sekuritas', type: 'Investment Account', balance: 1_250_000 });

  const bekal: Bekal = {
    ...alat,
    uid,
    today,
    rek,
    h,
    r: acak(`leosiqra-demo-isi-${today}`),
    uuid: () => crypto.randomUUID(),
    async saat(n, jam, kerja) {
      pada(saatWIB(h(n), jam * 60));
      try {
        return await kerja();
      } finally {
        pada(null);
      }
    },
  };

  await lengkapiHarian(alat);
  await coba('uang', () => isiUang(bekal));
  await isiGayaHidup(bekal);
  await isiUsaha(bekal);

  // Lonceng & kotak masuk dirapikan terakhir supaya isinya tidak tertimbun notifikasi dari pengisian di atas.
  sql('DELETE FROM notifications WHERE user_id = ?', [uid]);
  const lonceng: Array<[number, string, string, string]> = [
    [
      0,
      L('Budget makan hampir habis', 'Food budget almost used up', '餐饮预算快用完了'),
      L(
        'Sisa budget Makanan & Minuman bulan ini tinggal sedikit.',
        'Not much left in Food & Drinks this month.',
        '本月餐饮预算所剩不多。',
      ),
      '/budget',
    ],
    [
      -1,
      L('Tagihan 3 hari lagi', 'Bill due in 3 days', '账单 3 天后到期'),
      L('Internet rumah Rp350.000.', 'Home internet Rp350,000.', '家庭宽带 Rp350.000。'),
      '/rutin',
    ],
    [
      -3,
      L('Rekap minggu kemarin siap', 'Your weekly recap is ready', '上周总结已生成'),
      L('Lihat ke mana uangmu pergi minggu lalu.', 'See where your money went last week.', '看看上周的钱花在了哪里。'),
      '/dashboard',
    ],
  ];
  for (const [n, judul, isi, url] of lonceng) {
    sql('INSERT INTO notifications (id, user_id, title, body, url, read_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)', [
      crypto.randomUUID(),
      uid,
      judul,
      isi,
      url,
      n < -1 ? kiniIso : null,
      new Date(saatWIB(h(n), n ? 540 : 5)).toISOString(),
    ]);
  }
  const saran = (type: string, amount: number, category: string, sub: string, note: string) =>
    JSON.stringify({
      type,
      amount,
      category,
      sub_category: sub,
      note,
      confidence: 'high',
      account: null,
      date: h(-1),
      place_name: null,
      place_address: null,
    });
  for (const [i, [judul, pengirim, isi]] of (
    [
      [
        L('Pembayaran berhasil Rp54.000', 'Payment successful Rp54,000', '付款成功 Rp54.000'),
        'BCA',
        saran(
          'pengeluaran',
          54_000,
          'Makanan & Minuman',
          'Makan',
          L('Pesan antar makan malam', 'Dinner delivery', '晚餐外卖'),
        ),
      ],
      [
        L('Transfer masuk Rp250.000', 'Incoming transfer Rp250,000', '转入 Rp250.000'),
        'Mandiri',
        saran(
          'pemasukan',
          250_000,
          'Hadiah & Cashback',
          'Hadiah',
          L('Patungan kado balik', 'Gift money returned', '礼物分摊退款'),
        ),
      ],
    ] as const
  ).entries()) {
    sql(
      `INSERT INTO inbox_items (id, user_id, source, source_ref, status, title, sender, suggestion_json, received_at, created_at) VALUES (?, ?, 'email', ?, 'BARU', ?, ?, ?, ?, ?)`,
      [
        crypto.randomUUID(),
        uid,
        `demo-${i}`,
        judul,
        pengirim,
        isi,
        new Date(saatWIB(h(-1), 1100 + i)).toISOString(),
        kiniIso,
      ],
    );
  }
  const [[n]] = baca('SELECT COUNT(*) FROM transactions');
  if (!n) throw new Error('Riwayat transaksi demo kosong');
}

async function isiUang({ kirim, sql, rek, h, saat, uid, uuid }: Bekal) {
  const M = 'Makanan & Minuman';
  for (const [category, amount] of [
    [M, 1_800_000],
    ['Transportasi', 600_000],
    ['Hiburan', 400_000],
    ['Belanja', 700_000],
    ['Tagihan & Utilitas', 750_000],
  ] as const) {
    await coba(`budget ${category}`, () =>
      kirim('POST', '/api/member/budgets', { type: 'pengeluaran', category, amount, period: 'monthly' }),
    );
  }

  // Target tabungan + setoran tiap bulan.
  const target = [
    { nama: L('Dana darurat', 'Emergency fund', '应急基金'), setor: 750_000, target: 25_000_000 },
    { nama: L('Liburan ke Jepang', 'Trip to Japan', '日本旅行'), setor: 500_000, target: 18_000_000 },
    { nama: L('DP motor', 'Motorbike down payment', '摩托车首付'), setor: 300_000, target: 6_000_000 },
  ];
  for (const t of target) {
    await coba(`target ${t.nama}`, async () => {
      await kirim('POST', '/api/member/recurring', {
        name: t.nama,
        type: 'Tabungan',
        category: t.nama,
        account_id: rek.tabungan,
        amount: t.setor,
        interval: 'Bulanan',
        next_date: `${h(12)}T00:00:00.000Z`,
        targetAmount: t.target,
      });
      for (let b = 5; b >= 0; b--) {
        await saat(-b * 30 - 4, 9, () =>
          kirim('POST', '/api/member/savings', {
            description: `${L('Setoran', 'Deposit', '存入')} ${t.nama}`,
            amount: t.setor * (b % 3 ? 1 : 2),
            category: t.nama,
            from_account: rek.tabungan,
            to_goal: t.nama,
            transaction_type: 'Setoran',
            date: h(-b * 30 - 4),
            apply_balance: b < 3,
          }),
        );
      }
    });
  }
  // Pemindahan ke rekening tabungan & RDN supaya saldonya masuk akal.
  await coba('pindah tabungan', () =>
    saat(-96, 10, () =>
      kirim('POST', '/api/member/transfer', {
        from_account_id: rek.bank,
        to_account_id: rek.tabungan,
        amount: 6_000_000,
        note: L('Pindah ke tabungan', 'Move to savings', '转入储蓄'),
        date: h(-96),
      }),
    ),
  );
  await coba('isi rdn', () =>
    saat(-150, 10, () =>
      kirim('POST', '/api/member/transfer', {
        from_account_id: rek.bank,
        to_account_id: rek.saham,
        amount: 7_500_000,
        note: L('Isi RDN', 'Fund brokerage account', '证券账户入金'),
        date: h(-150),
      }),
    ),
  );

  const investasi: Array<[number, Record<string, unknown>]> = [
    [
      -148,
      {
        type: 'Saham',
        transaction_type: 'Beli',
        stock_code: 'BBCA',
        name: 'BBCA',
        exchange_code: 'IDX',
        shares_count: 300,
        price_per_share: 8_650,
        current_value: 2_850_000,
        platform: 'Ajaib',
        account_id: rek.saham,
      },
    ],
    [
      -120,
      {
        type: 'Saham',
        transaction_type: 'Beli',
        stock_code: 'TLKM',
        name: 'TLKM',
        exchange_code: 'IDX',
        shares_count: 500,
        price_per_share: 2_780,
        current_value: 1_520_000,
        platform: 'Ajaib',
        account_id: rek.saham,
      },
    ],
    [
      -75,
      {
        type: 'Lainnya',
        transaction_type: 'Pembelian',
        name: 'Emas Antam',
        category: 'Emas',
        platform: 'Pegadaian',
        quantity: 2,
        unit: 'Gram',
        price_per_unit: 1_420_000,
        current_value: 3_060_000,
        account_id: rek.bank,
      },
    ],
    [
      -60,
      {
        type: 'Lainnya',
        transaction_type: 'Pembelian',
        name: 'Bitcoin',
        category: 'Kripto',
        platform: 'Pintu',
        quantity: 0.0009,
        unit: 'BTC',
        price_per_unit: 1_600_000_000,
        current_value: 1_530_000,
        account_id: rek.saham,
      },
    ],
    [
      -90,
      {
        type: 'Lainnya',
        transaction_type: 'Pembelian',
        name: 'ST014-T2',
        category: 'SBN',
        platform: 'Bank',
        quantity: 2_000_000,
        unit: 'IDR',
        price_per_unit: 1,
        exchange_code: 'SBN',
        stock_code: 'ST014-T2',
        sbn: { kupon: 0.065, jatuh_tempo: h(640), mengambang: true },
        account_id: rek.bank,
      },
    ],
    [
      -40,
      {
        type: 'Deposito',
        transaction_type: 'Penempatan',
        name: L('Deposito 3 bulan', '3-month deposit', '3 个月定期'),
        platform: 'Bank Jago',
        amount_invested: 5_000_000,
        return_percentage: 5,
        tax_percentage: 20,
        target_date: h(50),
        maturity_action: 'aro_bunga',
        account_id: rek.bank,
      },
    ],
  ];
  for (const [n, isi] of investasi) {
    await coba(`investasi ${isi.name}`, () =>
      saat(n, 10, () =>
        kirim('POST', '/api/member/investments/entry', { id: uuid(), currency: 'IDR', date_invested: h(n), ...isi }),
      ),
    );
  }

  const utang: Array<[number, Record<string, unknown>]> = [
    [
      -70,
      {
        category: 'Hutang',
        sub_category: 'Bank / KTA',
        amount: 1_150_000,
        lender_name: L('Cicilan laptop', 'Laptop instalment', '笔记本分期'),
        total_debt: 6_900_000,
        installment_tenor: 6,
        due: { day: 27 },
        note: L('Cicilan laptop kerja', 'Work laptop instalment', '工作笔记本分期'),
      },
    ],
    [
      -24,
      {
        category: 'Piutang',
        sub_category: 'Perorangan',
        amount: 600_000,
        lender_name: 'Bima',
        total_debt: 600_000,
        installment_tenor: 1,
        due: { date: h(9) },
        note: L('Bima pinjam buat servis motor', 'Lent Bima for a bike repair', '借给 Bima 修摩托'),
      },
    ],
    [
      -15,
      {
        category: 'Hutang',
        sub_category: 'Perorangan',
        amount: 250_000,
        lender_name: 'Rani',
        total_debt: 250_000,
        installment_tenor: 1,
        due: { date: h(4) },
        note: L('Talangan tiket konser', 'Concert ticket cover', '代付演唱会门票'),
      },
    ],
  ];
  for (const [n, isi] of utang) {
    await coba(`utang ${isi.lender_name}`, () =>
      saat(n, 20, () =>
        kirim('POST', '/api/member/transactions', {
          type: 'debt',
          currency: 'IDR',
          account_id: rek.bank,
          payment_status: 'belum',
          status: 'VERIFIED',
          date: h(n),
          display_date: h(n),
          ...isi,
        }),
      ),
    );
  }

  const berikut = (tanggal: number) => {
    for (let n = 1; n < 40; n++) if (Number(h(n).slice(8)) === tanggal) return `${h(n)}T00:00:00.000Z`;
    return `${h(30)}T00:00:00.000Z`;
  };
  for (const [name, type, category, amount, tgl] of [
    [L('Gaji', 'Salary', '工资'), 'Pemasukan', 'Gaji', 12_500_000, 1],
    [L('Kos', 'Room rent', '房租'), 'Pengeluaran', 'Tempat Tinggal', 2_200_000, 3],
    [L('Internet rumah', 'Home internet', '家庭宽带'), 'Pengeluaran', 'Tagihan & Utilitas', 350_000, 7],
    [L('Kirim ke Ibu', 'Money for Mum', '给妈妈转账'), 'Pengeluaran', 'Keluarga & Sosial', 1_000_000, 10],
  ] as const) {
    await coba(`rutin ${name}`, () =>
      kirim('POST', '/api/member/recurring', {
        name,
        type,
        category,
        account_id: rek.bank,
        amount,
        interval: 'Bulanan',
        next_date: berikut(tgl),
      }),
    );
  }

  const langganan: Array<Record<string, unknown>> = [
    {
      name: 'Netflix',
      service_key: 'netflix',
      domain: 'netflix.com',
      category: 'Streaming',
      amount: 65_000,
      cycle: 'bulanan',
      anchor_date: h(-160),
      status: 'aktif',
    },
    {
      name: 'Spotify',
      service_key: 'spotify',
      domain: 'spotify.com',
      category: 'Musik',
      amount: 54_990,
      cycle: 'bulanan',
      anchor_date: h(-155),
      status: 'aktif',
    },
    {
      name: 'Google One',
      service_key: 'google-one',
      domain: 'one.google.com',
      category: 'Cloud',
      amount: 269_000,
      cycle: 'tahunan',
      anchor_date: h(-340),
      status: 'aktif',
    },
    {
      name: 'Canva Pro',
      service_key: 'canva',
      domain: 'canva.com',
      category: 'Produktivitas',
      amount: 95_000,
      cycle: 'bulanan',
      anchor_date: h(-6),
      status: 'coba',
      trial_end: h(8),
    },
  ];
  for (const isi of langganan)
    await coba(`langganan ${isi.name}`, () =>
      kirim('POST', '/api/member/subscriptions', { currency: 'IDR', account_id: rek.kartu, ...isi }),
    );

  for (const [title, amount, n, repeat] of [
    [L('Bayar iuran RT', 'Neighbourhood dues', '缴纳社区费'), 50_000, 3, 'monthly'],
    [L('Servis motor', 'Motorbike service', '摩托车保养'), 180_000, 11, 'none'],
  ] as const) {
    await coba(`pengingat ${title}`, () =>
      kirim('POST', '/api/member/reminders', {
        title,
        amount,
        dueAt: new Date(saatWIB(h(n), 540)).toISOString(),
        repeat,
      }),
    );
  }

  // Dompet bersama dengan dua anggota lain (pasangan & adik, dua-duanya karangan).
  await coba('dompet bersama', async () => {
    const lalu = new Date(saatWIB(h(-80), 600)).toISOString();
    const { id } = await saat(-80, 10, () =>
      kirim<{ id: string }>('POST', '/api/member/shared-wallets', { name: L('Rumah tangga', 'Household', '家庭开支') }),
    );
    for (const [aid, nama, role] of [
      ['demo-sari', 'Sari', 'editor'],
      ['demo-adit', 'Adit', 'viewer'],
    ]) {
      sql(`INSERT INTO users (id, email, password_hash, name, created_at, updated_at) VALUES (?, ?, '-', ?, ?, ?)`, [
        aid,
        `${aid}@example.com`,
        nama,
        lalu,
        lalu,
      ]);
      sql('INSERT INTO sw_members (wallet_id, user_id, role, display_name, joined_at) VALUES (?, ?, ?, ?, ?)', [
        id,
        aid,
        role,
        nama,
        lalu,
      ]);
    }
    const isi: Array<[number, string, number, string, string, string]> = [
      [-32, 'pemasukan', 3_000_000, 'Lainnya', L('Setoran bulan lalu', 'Last month’s contribution', '上月存入'), uid],
      [-28, 'pengeluaran', 420_000, M, L('Belanja bulanan', 'Monthly groceries', '每月采购'), 'demo-sari'],
      [-20, 'pengeluaran', 310_000, 'Tagihan & Utilitas', L('Listrik rumah', 'House electricity', '家里电费'), uid],
      [-3, 'pemasukan', 3_000_000, 'Lainnya', L('Setoran bulan ini', 'This month’s contribution', '本月存入'), uid],
      [-2, 'pengeluaran', 185_000, M, L('Sayur dan ayam', 'Vegetables and chicken', '蔬菜和鸡肉'), 'demo-sari'],
      [-1, 'pengeluaran', 96_000, 'Belanja', L('Sabun cuci', 'Detergent', '洗衣液'), 'demo-sari'],
    ];
    for (const [n, type, amount, category, note, oleh] of isi) {
      const t = await saat(n, 11, () =>
        kirim<{ id?: string; transaction?: { id: string } }>('POST', `/api/member/shared-wallets/${id}/transactions`, {
          type,
          amount,
          category,
          note,
          date: h(n),
          clientRequestId: uuid(),
        }),
      );
      sql('UPDATE sw_transactions SET created_by = ?, paid_by = ? WHERE id = ?', [
        oleh,
        oleh,
        t.id ?? t.transaction?.id ?? '',
      ]);
    }
    await kirim('PUT', `/api/member/shared-wallets/${id}/budgets`, { category: M, amount: 1_500_000 });
  });

  await coba('koin', async () => {
    for (const [n, amount, kind, note] of [
      [-60, 15_000, 'bonus', L('Bonus paket MAX', 'MAX plan bonus', 'MAX 套餐奖励')],
      [-30, 12_000, 'bonus', L('Bonus paket MAX', 'MAX plan bonus', 'MAX 套餐奖励')],
      [-9, 5_000, 'bonus', L('Hadiah tantangan', 'Challenge reward', '挑战奖励')],
    ] as const) {
      sql(
        'INSERT INTO coin_ledger (id, user_id, amount, kind, cashable, idem_key, note, created_at) VALUES (?, ?, ?, ?, 0, ?, ?, ?)',
        [uuid(), uid, amount, kind, `demo-koin-${n}`, note, new Date(saatWIB(h(n), 600)).toISOString()],
      );
    }
  });

  await coba('obrolan', async () => {
    await saat(-1, 20, () =>
      kirim('POST', '/api/member/ai/chat', {
        prompt: L(
          'Bulan ini uangku paling banyak ke mana?',
          'Where did most of my money go this month?',
          '这个月我的钱主要花在哪里？',
        ),
        history: [],
      }),
    );
  });
}
