import { L } from './bahasa';
import { coba, type Bekal } from './isi';

const PRODUK = [
  { name: 'Kopi Susu Gula Aren', price: 22_000, group: 'Kopi', modal: 9_000, laku: 5 },
  { name: 'Americano', price: 18_000, group: 'Kopi', modal: 5_500, laku: 3 },
  { name: 'Cappuccino', price: 25_000, group: 'Kopi', modal: 10_500, laku: 2 },
  { name: 'Teh Tarik', price: 16_000, group: 'Non-kopi', modal: 5_000, laku: 2 },
  { name: 'Croissant', price: 24_000, group: 'Camilan', modal: 13_000, laku: 2 },
  { name: 'Pisang Goreng Keju', price: 20_000, group: 'Camilan', modal: 8_000, laku: 3 },
] as const;
const kunci = (p: { name: string; group: string }) => `${p.group}|${p.name}`.toLowerCase();

/** Kafe kecil contoh: penjualan 40 hari, kas, stok, resep, bon, pesanan, pelanggan, dan tim. */
export async function isiUsaha({ kirim, h, saat, uuid, r }: Bekal) {
  let shop = '';
  await coba('usaha', async () => {
    const res = await saat(-60, 9, () =>
      kirim<{ id: string }>('POST', '/api/member/shops', {
        name: 'Kopi Senja',
        tagline: L('Kopi dekat stasiun', 'Coffee by the station', '车站旁的咖啡'),
        description: L('Kedai kecil milik Dimas dan Sari.', 'A small café run by Dimas and Sari.', 'Dimas 和 Sari 开的小咖啡馆。'),
        emoji: '☕',
        products: PRODUK.map(({ name, price, group }) => ({ name, price, unit: group === 'Camilan' ? 'porsi' : 'gelas', group })),
        area: 'Cipete, Jakarta Selatan',
        payment_note: 'QRIS / tunai',
      }),
    );
    shop = res.id;
    await kirim('PUT', `/api/member/shops/${shop}`, { kind: 'kuliner' });
  });
  if (!shop) return;
  const api = `/api/member/shops/${shop}`;
  const kas: Record<'laci' | 'bank' | 'online', string> = { laci: '', bank: '', online: '' };
  for (const [k, name, kind, opening] of [
    ['laci', L('Laci kasir', 'Till', '收银抽屉'), 'kas', 500_000],
    ['bank', 'BCA Usaha', 'bank', 8_000_000],
    ['online', 'GoFood', 'marketplace', 0],
  ] as const) {
    await coba(`kas ${name}`, async () => {
      kas[k] = (await saat(-45, 8, () => kirim<{ id: string }>('POST', `${api}/accounts`, { name, kind, opening, request_id: uuid() }))).id;
    });
  }

  await coba('modal produk', () => kirim('PUT', `${api}/costs`, { costs: PRODUK.map((p) => ({ key: kunci(p), cost: p.modal })) }));

  const bahan: Record<string, string> = {};
  for (const [name, unit, stock, min] of [
    ['Biji kopi', 'gram', 14_000, 2_000],
    ['Susu segar', 'ml', 60_000, 6_000],
    ['Gula aren', 'ml', 9_000, 2_000],
    ['Croissant beku', 'pcs', 130, 20],
    ['Pisang', 'pcs', 190, 25],
  ] as const) {
    await coba(`bahan ${name}`, async () => {
      bahan[name] = (await saat(-44, 8, () => kirim<{ id: string }>('POST', `${api}/stock/materials`, { name, unit, stock, min }))).id;
    });
  }
  for (const [produk, isi] of [
    [PRODUK[0], [['Biji kopi', 18], ['Susu segar', 150], ['Gula aren', 25]]],
    [PRODUK[1], [['Biji kopi', 18]]],
    [PRODUK[2], [['Biji kopi', 18], ['Susu segar', 160]]],
    [PRODUK[4], [['Croissant beku', 1]]],
    [PRODUK[5], [['Pisang', 1]]],
  ] as const) {
    await coba(`resep ${produk.name}`, () => kirim('PUT', `${api}/stock/recipes`, { product_key: kunci(produk), items: isi.map(([n, qty]) => ({ material_id: bahan[n], qty })) }));
  }

  // Penjualan: akhir pekan lebih ramai. Tiap baris satu nota gabungan.
  const kolam = PRODUK.flatMap((p) => Array.from({ length: p.laku }, () => p));
  for (let n = -40; n <= 0; n++) {
    const hari = new Date(`${h(n)}T00:00:00Z`).getUTCDay();
    const nota = (hari === 0 || hari === 6 ? 5 : 3) + (r.angka() > 0.5 ? 1 : 0);
    for (let i = 0; i < nota; i++) {
      const items = [...new Set([r.pilih(kolam), r.pilih(kolam)])].map((p) => ({ name: p.name, price: p.price, qty: r.antara(1, 4), key: kunci(p) }));
      const amount = items.reduce((a, x) => a + x.price * x.qty, 0);
      const online = r.angka() < 0.2;
      const tunai = !online && r.angka() < 0.45;
      await coba('penjualan', () =>
        // Hari ini dicatat sebagai kemarin malam agar tidak ada penjualan "dari masa depan".
        saat(n === 0 ? -1 : n, 20, () =>
          kirim('POST', `${api}/sale`, {
            request_id: uuid(),
            amount,
            qty: items.reduce((a, x) => a + x.qty, 0),
            product: items.map((x) => x.name).join(', '),
            items,
            date: h(n === 0 ? -1 : n),
            channel: online ? 'GoFood' : L('Kedai', 'Café', '店内'),
            channel_type: online ? 'marketplace' : 'langsung',
            pay_method: online ? 'lainnya' : tunai ? 'tunai' : 'qris',
            ...(online ? { fees: [{ name: 'Komisi', amount: Math.round(amount * 0.2) }], settled: n < -3 } : {}),
            shop_account_id: online ? kas.online : tunai ? kas.laci : kas.bank,
          }),
        ),
      );
    }
  }

  for (const [n, amount, item, kind, akun] of [
    [-38, 1_850_000, L('Biji kopi 8 kg', 'Coffee beans 8 kg', '咖啡豆 8 公斤'), 'Bahan', 'bank'],
    [-30, 2_500_000, L('Sewa kios', 'Shop rent', '店铺租金'), 'Sewa', 'bank'],
    [-29, 1_600_000, L('Gaji Rani', 'Rani’s wages', 'Rani 的工资'), 'Gaji', 'bank'],
    [-22, 640_000, L('Susu dan gula aren', 'Milk and palm sugar', '牛奶和椰糖'), 'Bahan', 'laci'],
    [-12, 310_000, L('Listrik kios', 'Shop electricity', '店铺电费'), 'Listrik & air', 'bank'],
    [-5, 480_000, L('Gelas dan sedotan', 'Cups and straws', '杯子和吸管'), 'Bahan', 'laci'],
  ] as const) {
    await coba(`biaya ${item}`, () => saat(n, 11, () => kirim('POST', `${api}/expense`, { request_id: uuid(), amount, item, kind, shop_account_id: kas[akun], date: h(n) })));
  }
  await coba('utang supplier', () => saat(-6, 11, () => kirim('POST', `${api}/expense`, { request_id: uuid(), amount: 950_000, item: L('Biji kopi 4 kg', 'Coffee beans 4 kg', '咖啡豆 4 公斤'), kind: 'Bahan', date: h(-6), tempo: { party: 'Roastery Contoh', due: h(8) } })));

  for (const [name, wa, note] of [
    ['Bu Ratna', '081200000001', L('Langganan arisan', 'Regular for gatherings', '聚会常客')],
    ['Kantor Lantai 3', '081200000002', L('Pesan tiap Jumat', 'Orders every Friday', '每周五订购')],
    ['Mas Yoga', '081200000003', null],
  ] as const) {
    await coba(`pelanggan ${name}`, () => kirim('PUT', `${api}/pelanggan`, { name, wa, address: '', note }));
  }
  await coba('bon', async () => {
    const p = PRODUK[0];
    const { id } = await saat(-4, 15, () =>
      kirim<{ id: string }>('POST', `${api}/sale`, { request_id: uuid(), amount: p.price * 12, qty: 12, product: p.name, items: [{ name: p.name, price: p.price, qty: 12, key: kunci(p) }], date: h(-4), channel: L('Kedai', 'Café', '店内'), channel_type: 'langsung', bon: { party: 'Kantor Lantai 3', wa: '081200000002', due: h(3) } }),
    );
    await kirim('POST', `${api}/invoice/${id}`, { note: L('Mohon dibayar sebelum jatuh tempo. Terima kasih.', 'Please pay before the due date. Thank you.', '请在到期日前付款，谢谢。') });
  });
  for (const [party, n, isi, dp] of [
    ['Bu Ratna', 2, [[PRODUK[4], 20], [PRODUK[0], 20]], 300_000],
    ['Mas Yoga', 5, [[PRODUK[5], 15]], 0],
  ] as const) {
    await coba(`pesanan ${party}`, () => {
      const items = isi.map(([p, qty]) => ({ name: p.name, price: p.price, qty, key: kunci(p) }));
      return kirim('POST', `${api}/orders`, { request_id: uuid(), amount: items.reduce((a, x) => a + x.price * x.qty, 0), party, wa: '081200000001', pickup: h(n), items, ...(dp ? { dp, shop_account_id: kas.bank } : {}) });
    });
  }
  for (const [name, amount, kind, day] of [
    [L('Sewa kios', 'Shop rent', '店铺租金'), 2_500_000, 'Sewa', 5],
    [L('Internet kedai', 'Café internet', '店铺网络'), 280_000, 'Lainnya', 10],
  ] as const) {
    await coba(`rutin usaha ${name}`, () => kirim('POST', `${api}/rutin`, { request_id: uuid(), name, amount, kind, freq: 'bulanan', day, mode: 'ingatkan', shop_account_id: kas.bank }));
  }
  await coba('tutup kasir', () =>
    saat(-1, 21, async () => {
      const { kas: daftar } = await kirim<{ kas: Array<{ id: string; balance: number }> }>('GET', `${api}/tutup`);
      const laci = daftar.find((k) => k.id === kas.laci);
      if (!laci) throw new Error('kas laci tidak ada');
      await kirim('POST', `${api}/tutup`, { request_id: uuid(), shop_account_id: laci.id, counted: Math.max(0, laci.balance - 2_000), balance: laci.balance });
    }),
  );
  await coba('tim', () => kirim('POST', '/api/member/staff', { name: 'Rani', username: 'kopi-rani', password: `Demo-${uuid().slice(0, 8)}`, shop_ids: [shop], role: 'kasir', kas: [kas.laci], title: L('Barista', 'Barista', '咖啡师') }));
}
