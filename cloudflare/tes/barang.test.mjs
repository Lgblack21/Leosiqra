import { beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import { Response } from "miniflare";
import { FOTO, hariIni, siapkanServer } from "./alat.mjs";

const s = siapkanServer({ OPENROUTER_API_KEY: "kunci-ai-palsu" });
const CHAT = "https://openrouter.ai/api/v1/chat/completions";
const BARANG = "/api/member/items";
const IKLAN = "/api/member/listings";
let kiriman = [];
const jawab = (isi, { status = 200, kutipan = [] } = {}) => {
  s.palsu[CHAT] = (teks) => {
    kiriman.push(JSON.parse(teks));
    if (status !== 200) return new Response("rusak", { status });
    const annotations = kutipan.map((url) => ({ type: "url_citation", url_citation: { url, title: "Iklan" } }));
    return Response.json({ choices: [{ message: { content: typeof isi === "string" ? isi : JSON.stringify(isi), annotations } }] });
  };
};
const TAKSIRAN = { price_low: "4.500.000", price_fair: 5_000_000, price_high: "Rp6.000.000,00", quick_sale: 4_300_000, title: "Kamera mulus", description: "Bagus <b>", basis: "5 iklan", comparables: [] };
beforeEach(() => {
  kiriman = [];
  jawab(TAKSIRAN);
});
const member = async () => {
  const orang = await s.member();
  assert.equal((await orang.post("/api/member/izin", { jenis: "ai", setuju: true })).status, 200);
  return orang;
};
const status = async (daftar) => (await Promise.all(daftar)).map((j) => j.status);
const tambah = async (orang, isi = {}) => {
  const jawaban = await orang.post(BARANG, { name: "Kamera", brand: "Tes", purchase_price: 7_000_000, ...isi });
  assert.equal(jawaban.status, 201, jawaban.teks);
  return jawaban.data.id;
};
const taksir = (orang, isi = {}) => orang.post(`${BARANG}/appraise`, { name: "Kamera", ...isi });
const jualan = async (orang) => (await orang.get(IKLAN)).data.items;
const pemasukan = (orang) => s.baris("SELECT amount, category, sub_category, date FROM transactions WHERE user_id = ? AND type = 'pemasukan'", orang.id);

describe("Barangku", () => {
  test("isian divalidasi dan hanya pemilik yang bisa membuka", async () => {
    const [orang, asing] = await Promise.all([member(), member()]);
    const id = await tambah(orang, { note: "<i>Baru</i>" });
    const salah = [{ name: " " }, { category: "Karangan" }, { purchase_price: -1 }, { currency: "rupiah" }, { warranty_until: "2026-02-31" }, { value_mode: "x" }, { status: "x" }];
    assert.deepEqual(await status(salah.map((isi) => orang.put(`${BARANG}/${id}`, isi))), Array(salah.length).fill(400));
    assert.equal((await orang.put(`${BARANG}/${id}`, { variant: "Kit", value_mode: "manual", manual_value: 5_000_000 })).status, 200);
    const [barang] = (await orang.get(BARANG)).data.items;
    assert.deepEqual([barang.name, barang.category, barang.note, barang.variant, barang.manual_value, barang.status], ["Kamera", "Lainnya", "i Baru /i", "Kit", 5_000_000, "aktif"]);
    assert.deepEqual(
      await status([asing.put(`${BARANG}/${id}`, { name: "X" }), asing.hapus(`${BARANG}/${id}`), asing.post(`${BARANG}/${id}/sell`, { price: 1 }), asing.get(`${BARANG}/${id}/photo`), s.pengunjung().get(BARANG)]),
      [404, 404, 404, 404, 401],
    );
    assert.deepEqual((await asing.get(BARANG)).data.items, []);
  });

  test("foto harus gambar dan hilang bersama barangnya", async () => {
    const orang = await member();
    const id = await tambah(orang);
    const jalur = `${BARANG}/${id}/photo`;
    assert.equal((await orang.put(jalur, { imageBase64: Buffer.from("<svg onload=1>").toString("base64") })).status, 400);
    assert.equal((await orang.put(jalur, { imageBase64: FOTO })).status, 200);
    const foto = await orang.get(jalur);
    assert.deepEqual([foto.status, foto.header.get("content-type"), foto.header.get("cache-control")], [200, "image/png", "private, max-age=86400"]);
    assert.equal((await orang.put(jalur, { imageBase64: FOTO })).status, 200);
    assert.equal((await s.daftarBerkas(`items/${orang.id}/`)).length, 1);
    assert.equal((await orang.hapus(`${BARANG}/${id}`)).status, 200);
    assert.deepEqual(await s.daftarBerkas(`items/${orang.id}/`), []);
  });

  test("barang laku menambah saldo sekali dan menutup iklannya", async () => {
    const [orang, asing] = await Promise.all([member(), member()]);
    const [rekening, dolar, punyaAsing] = await Promise.all([s.rekening(orang, 0), s.rekening(orang, 0, "USD"), s.rekening(asing)]);
    const id = await tambah(orang);
    await taksir(orang, { item_id: id });
    const laku = (account_id) => orang.post(`${BARANG}/${id}/sell`, { price: 5_000_000, account_id });
    assert.deepEqual(await status([laku(punyaAsing), laku(dolar), orang.post(`${BARANG}/${id}/sell`, { price: 0 })]), [404, 400, 400]);
    assert.deepEqual((await status([laku(rekening), laku(rekening)])).sort(), [201, 409]);
    assert.equal(await s.saldo(rekening), 5_000_000);
    assert.deepEqual(await pemasukan(orang), [{ amount: 5_000_000, category: "Pemasukan", sub_category: "Jual Barang", date: hariIni() }]);
    const [iklan] = await jualan(orang);
    assert.deepEqual([iklan.status, iklan.sold_price, iklan.item_status], ["terjual", 5_000_000, "terjual"]);
    assert.equal((await orang.post(`${IKLAN}/${iklan.id}/sold`, { price: 5_000_000, account_id: rekening })).status, 409);
    assert.equal(await s.saldo(rekening), 5_000_000);
  });

  test("scan hanya memberi saran yang masuk akal dan tidak menyimpan apa pun", async () => {
    const orang = await member();
    const scan = () => orang.post(`${BARANG}/scan`, { imageBase64: FOTO });
    jawab({ photo_kind: "struk", name: "HP <b>", brand: "Tes", category: "Karangan", price: 1_500_000, purchase_date: hariIni(3), warranty_months: 999, confidence: "yakin" });
    assert.deepEqual((await scan()).data.suggestion, {
      photo_kind: "struk", name: "HP b", brand: "Tes", variant: null, category: "Lainnya", price: 1_500_000, purchase_date: null, warranty_months: null, confidence: "low",
    });
    jawab({ name: null });
    assert.equal((await scan()).status, 422);
    jawab("", { status: 500 });
    const rusak = await scan();
    assert.equal(rusak.status, 502);
    assert.ok(!/OpenRouter|rusak/.test(rusak.teks));
    assert.deepEqual((await orang.get(BARANG)).data.items, []);
  });
});

describe("taksir harga dan iklan", () => {
  test("tautan pembanding hanya dari hasil pencarian, dan iklannya diperbarui", async () => {
    const orang = await member();
    const item_id = await tambah(orang);
    const asli = "https://contoh.id/iklan/1";
    jawab({ ...TAKSIRAN, comparables: [{ title: "Asli", price: 5_000_000, url: `${asli}?a=1` }, { title: "Karangan", price: 1, url: "https://contoh.id/karangan" }] }, { kutipan: [asli, "https://contoh.id/lain", "http://tidak-aman.id"] });
    const { data } = await taksir(orang, { item_id });
    const { price_low, price_fair, price_high, comparables, remaining, description } = data.appraisal;
    assert.deepEqual([price_low, price_fair, price_high, remaining, description], [4_500_000, 5_000_000, 6_000_000, 4, "Bagus b"]);
    assert.deepEqual(comparables.map((c) => c.url), [asli, "https://contoh.id/lain"]);
    assert.ok(kiriman[0].messages[1].content.includes("Dibeli IDR 7000000"));
    jawab({ ...TAKSIRAN, price_fair: 5_500_000 });
    assert.equal((await taksir(orang, { item_id })).data.listingId, data.listingId);
    assert.deepEqual((await jualan(orang)).map((i) => [i.id, i.price]), [[data.listingId, 5_500_000]]);
  });

  test("5 kali sehari, dan jatah kembali kalau AI gagal", async () => {
    const orang = await member();
    jawab("", { status: 500 });
    assert.equal((await taksir(orang)).status, 502);
    jawab("bukan json");
    assert.equal((await taksir(orang)).status, 422);
    jawab(TAKSIRAN);
    const jawaban = await status(Array.from({ length: 7 }, () => taksir(orang)));
    assert.deepEqual(jawaban.sort(), [200, 200, 200, 200, 200, 429, 429]);
    assert.equal(kiriman.length, 7);
  });

  test("iklan laku menambah saldo sekali, barangnya ikut terjual", async () => {
    const [orang, asing] = await Promise.all([member(), member()]);
    const rekening = await s.rekening(orang, 0);
    const item_id = await tambah(orang);
    const { listingId } = (await taksir(orang, { item_id })).data;
    const jalur = `${IKLAN}/${listingId}`;
    assert.deepEqual(await status([asing.put(jalur, { price: 1 }), asing.post(`${jalur}/sold`, { price: 1 }), asing.hapus(jalur)]), [404, 404, 404]);
    assert.deepEqual(await status([orang.put(jalur, { price: 0 }), orang.put(jalur, { status: "terjual" }), orang.put(jalur, {})]), [400, 400, 400]);
    const laku = () => orang.post(`${jalur}/sold`, { price: 4_800_000, account_id: rekening });
    assert.deepEqual((await status([laku(), laku()])).sort(), [201, 409]);
    assert.equal(await s.saldo(rekening), 4_800_000);
    assert.equal((await pemasukan(orang)).length, 1);
    const [barang] = (await orang.get(BARANG)).data.items;
    assert.deepEqual([barang.status, barang.manual_value], ["terjual", 4_800_000]);
    assert.equal((await orang.put(jalur, { status: "dijual" })).status, 409);
    assert.equal((await orang.post(`${BARANG}/${item_id}/sell`, { price: 1, account_id: rekening })).status, 409);
  });
});

test("iklan tanpa barang Barangku juga hanya laku sekali", async () => {
  const orang = await member();
  const rekening = await s.rekening(orang, 0);
  const { listingId } = (await taksir(orang)).data;
  const laku = () => orang.post(`${IKLAN}/${listingId}/sold`, { price: 1_000_000, account_id: rekening });
  assert.deepEqual((await status([laku(), laku()])).sort(), [201, 409]);
  assert.equal(await s.saldo(rekening), 1_000_000);
});

describe("Koleksiku", () => {
  const KOLEKSI = "/api/member/collectibles";
  const TCG = "https://api.tcgdex.net/v2/en";
  const STEAM = "76561190000000001";
  const kartu = (id, harga) => {
    s.palsu[`${TCG}/cards/${id}`] = {
      id, name: "Pikachu", localId: "58", rarity: "Common", image: "https://assets.tcgdex.net/a", set: { name: "Base" },
      pricing: { tcgplayer: { unit: "USD", normal: { marketPrice: harga }, holofoil: { marketPrice: harga * 2 } } },
    };
  };
  const koleksi = async (orang) => (await orang.get(KOLEKSI)).data;

  test("harga kartu diambil server, nilai total ikut kurs", async () => {
    const [orang, asing] = await Promise.all([member(), member()]);
    kartu("base1-58", 10);
    const { id } = (await orang.post(KOLEKSI, { kind: "pokemon", ref_id: "base1-58", variant: "normal", quantity: 2, purchase_price: 100_000, name: "Palsu", manual_value: 9e9 })).data;
    await orang.post(KOLEKSI, { kind: "lainnya", name: "Prangko", manual_value: 50_000 });
    const awal = await koleksi(orang);
    const pikachu = awal.items.find((i) => i.id === id);
    assert.deepEqual([pikachu.name, pikachu.market_price, pikachu.market_currency, pikachu.manual_value], ["Pikachu", 10, "USD", null]);
    assert.deepEqual(awal.history, [{ day: hariIni(), value_idr: 370_000, cost_idr: 200_000 }]);
    assert.equal((await orang.put(`${KOLEKSI}/${id}`, { variant: "holofoil", name: "X" })).status, 200);
    assert.equal((await koleksi(orang)).history[0].value_idr, 690_000);
    assert.deepEqual(
      await status([
        orang.put(`${KOLEKSI}/${id}`, { variant: "karangan" }), orang.put(`${KOLEKSI}/${id}`, { quantity: 0 }), orang.post(KOLEKSI, { kind: "steam" }),
        orang.post(KOLEKSI, { kind: "pokemon", ref_id: "../x" }), orang.post(KOLEKSI, { kind: "lainnya" }), orang.put(`${KOLEKSI}/${id}/photo`, { imageBase64: FOTO }),
      ]),
      Array(6).fill(400),
    );
    assert.deepEqual(await status([asing.put(`${KOLEKSI}/${id}`, { quantity: 1 }), asing.hapus(`${KOLEKSI}/${id}`)]), [404, 404]);
  });

  test("impor Steam menambah, memperbarui, dan membuang yang sudah tidak ada", async () => {
    const orang = await member();
    const isi = (daftar) => {
      s.palsu[`https://steamcommunity.com/inventory/${STEAM}`] = {
        assets: daftar.map(([nama]) => ({ classid: nama, instanceid: "0", amount: "1" })),
        descriptions: [...new Map(daftar).entries()].map(([nama, marketable]) => ({ classid: nama, instanceid: "0", market_hash_name: nama, marketable })),
      };
    };
    s.palsu["https://api.skinport.com/v1/sales/history"] = [{ market_hash_name: "AK Tes", last_7_days: { median: 5 } }];
    isi([["AK Tes", 1], ["AK Tes", 1], ["Stiker", 1], ["Medali", 0]]);
    const impor = () => orang.post(`${KOLEKSI}/steam/import`, { profile: `https://steamcommunity.com/profiles/${STEAM}/` });
    const { data } = await impor();
    assert.deepEqual([data.added, data.updated, data.removed, data.priced], [2, 0, 0, 1]);
    assert.deepEqual((await koleksi(orang)).items.map((i) => [i.name, i.quantity, i.market_price]).sort(), [["AK Tes", 2, 5], ["Stiker", 1, null]]);
    assert.equal((await impor()).status, 429);
    await s.ubah("UPDATE users SET metadata_json = json_set(metadata_json, '$.steam.syncedAt', '2026-01-01T00:00:00.000Z') WHERE id = ?", orang.id);
    isi([["AK Tes", 1]]);
    const lagi = (await impor()).data;
    assert.deepEqual([lagi.added, lagi.updated, lagi.removed], [0, 1, 1]);
    await orang.hapus(`${KOLEKSI}/steam`);
    const akhir = await koleksi(orang);
    assert.deepEqual([akhir.items, akhir.steam], [[], null]);
    assert.equal((await orang.post(`${KOLEKSI}/steam/import`, { profile: "https://jahat.id/id/x y" })).status, 400);
  });

  test("cron memperbarui harga basi dan mengabari lonjakan sekali", async () => {
    s.palsu["https://open.er-api.com/v6/latest/EUR"] = { rates: { IDR: 18_000 } };
    const [orang, senyap] = await Promise.all([member(), member()]);
    kartu("base2-1", 100);
    for (const siapa of [orang, senyap]) await siapa.post(KOLEKSI, { kind: "pokemon", ref_id: "base2-1", variant: "normal" });
    await s.ubah("UPDATE users SET metadata_json = json_set(metadata_json, '$.prefs', json('{\"notify\":{\"collectibles\":false}}')) WHERE id = ?", senyap.id);
    await s.ubah("UPDATE collectibles SET market_price = 50, alert_price = 50, market_updated_at = '2026-01-01T00:00:00.000Z' WHERE ref_id = 'base2-1'");
    await s.cron("* * * * *", new Date("2026-12-28T05:25:00.000Z"));
    assert.equal((await koleksi(orang)).items[0].market_price, 100);
    const menit45 = new Date("2026-12-28T05:45:00.000Z");
    await Promise.all([s.cron("* * * * *", menit45), s.cron("* * * * *", menit45)]);
    await s.cron("* * * * *", menit45);
    const kabar = (siapa) => s.baris("SELECT title, body FROM notifications WHERE user_id = ? AND url = '/kekayaan#koleksi'", siapa.id);
    assert.deepEqual(await kabar(orang), [{ title: "📈 Harga koleksimu melonjak", body: "Pikachu +100% (+Rp800.000)." }]);
    assert.deepEqual(await kabar(senyap), []);
  });
});

test("garansi diingatkan 30 dan 7 hari sebelumnya, sekali saja", async () => {
  const orang = await member();
  const garansi = (name, hari, isi = {}) => tambah(orang, { name, brand: null, warranty_until: hariIni(hari), ...isi });
  await garansi("Kulkas", 30);
  await garansi("Setrika", 7);
  await garansi("Kipas", 8);
  const hilang = await garansi("Jam", 7);
  await orang.put(`${BARANG}/${hilang}`, { status: "hilang" });
  await Promise.all([s.cron("0 3 * * *"), s.cron("0 3 * * *")]);
  await s.cron("0 3 * * *");
  const judul = (await s.baris("SELECT title FROM notifications WHERE user_id = ? AND url = '/kekayaan#barangku'", orang.id)).map((n) => n.title).sort();
  assert.deepEqual(judul, ["🛡️ Garansi Kulkas habis 30 hari lagi", "🛡️ Garansi Setrika habis 7 hari lagi"]);
});
