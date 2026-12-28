import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { FOTO, SANDI, siapkanServer } from "./alat.mjs";

const s = siapkanServer();
const PROFIL = "/api/member/profile";
const status = async (daftar) => (await Promise.all(daftar)).map((j) => j.status);
const dua = () => Promise.all([s.member(), s.member()]);
const jumlah = async (tabel, orang) => (await s.satu(`SELECT COUNT(*) AS n FROM ${tabel} WHERE user_id = ?`, orang.id)).n;

describe("profil", () => {
  test("paket, status, dan peran tidak bisa diubah sendiri", async () => {
    const orang = await s.member();
    assert.equal((await orang.patch(PROFIL, { plan: "PRO", status: "AKTIF", role: "admin", expired_at: "2099-01-01", id: "x" })).status, 400);
    assert.equal((await orang.patch(PROFIL, { name: "Nama Baru", plan: "PRO", role: "admin", total_income: { __op: "increment", value: 5 } })).status, 200);
    const { item } = (await orang.get(PROFIL)).data;
    assert.deepEqual([item.name, item.plan, item.role, item.total_income], ["Nama Baru", "FREE", "user", 5]);
    assert.ok(!Object.keys(item).some((k) => /password|secret/.test(k)));
  });

  test("username unik tanpa beda huruf besar", async () => {
    const [a, b] = await dua();
    const nama = `u${randomUUID().slice(0, 8)}`;
    assert.equal((await a.patch(PROFIL, { username: nama.toUpperCase() })).status, 200);
    assert.equal((await a.get(PROFIL)).data.item.username, nama);
    assert.deepEqual(await status([b.patch(PROFIL, { username: nama }), b.patch(PROFIL, { username: "a b" }), a.patch(PROFIL, { username: nama })]), [409, 400, 200]);
  });

  test("ganti sandi butuh sandi lama dan mengeluarkan perangkat lain", async () => {
    const orang = await s.member();
    const lain = await s.sesi(orang);
    const ganti = (currentPassword, newPassword = "SandiBaru#1") => orang.patch("/api/member/password", { currentPassword, newPassword });
    assert.deepEqual([(await ganti("salah")).status, (await ganti(undefined)).status, (await ganti(SANDI, "pendek")).status], [401, 400, 400]);
    assert.equal((await lain.get(PROFIL)).status, 200);
    assert.equal((await ganti(SANDI)).data.loggedOutOthers, 1);
    assert.deepEqual(await status([lain.get(PROFIL), orang.get(PROFIL)]), [401, 200]);
    assert.deepEqual([(await ganti(SANDI)).status, (await ganti("SandiBaru#1")).status], [401, 200]);
  });

  test("minta akses hanya dari status GUEST", async () => {
    const [tamu, aktif] = await Promise.all([s.member({ status: "GUEST" }), s.member()]);
    const minta = (orang) => orang.post("/api/member/request-access");
    assert.deepEqual([(await minta(tamu)).status, (await minta(tamu)).status, (await minta(aktif)).status], [200, 409, 409]);
    assert.equal((await s.satu("SELECT status FROM users WHERE id = ?", tamu.id)).status, "PENDING");
  });
});

describe("hapus data", () => {
  const isiData = async (orang) => {
    const rekening = await s.rekening(orang);
    await orang.post("/api/member/categories", { category: "Hobi", subCategories: ["Buku"] });
    await orang.post("/api/member/quick-transaction", { type: "pengeluaran", amount: 1000, category: "Hobi", account_id: rekening });
    const barang = (await orang.post("/api/member/items", { name: "Kamera" })).data.id;
    assert.equal((await orang.put(`/api/member/items/${barang}/photo`, { imageBase64: FOTO })).status, 200);
    return rekening;
  };

  test("reset mengosongkan catatan sendiri, akun dan LSQ tetap", async () => {
    const [orang, asing] = await dua();
    await Promise.all([isiData(orang), isiData(asing)]);
    await orang.get("/api/member/coins");
    const reset = (currentPassword) => orang.post("/api/member/reset-data", { currentPassword });
    assert.deepEqual([(await reset(undefined)).status, (await reset("salah")).status], [400, 401]);
    assert.equal(await jumlah("transactions", orang), 1);
    assert.equal((await reset(SANDI)).status, 200);
    for (const tabel of ["transactions", "accounts", "categories", "items"]) {
      assert.deepEqual([await jumlah(tabel, orang), await jumlah(tabel, asing)], [0, 1], tabel);
    }
    assert.deepEqual([(await s.daftarBerkas(`items/${orang.id}/`)).length, (await s.daftarBerkas(`items/${asing.id}/`)).length], [0, 1]);
    assert.equal((await orang.get("/api/member/coins")).data.balance, 100);
  });

  test("hapus akun butuh frasa dan sandi, lalu tidak menyisakan apa pun", async () => {
    const [orang, asing] = await dua();
    await Promise.all([isiData(orang), isiData(asing)]);
    const dompet = (await orang.post("/api/member/shared-wallets", { name: "Rumah" })).data.id;
    const hapus = (isi) => orang.post("/api/member/account/delete", { confirm: "HAPUS AKUN", currentPassword: SANDI, ...isi });
    assert.deepEqual([(await hapus({ confirm: "hapus" })).status, (await hapus({ currentPassword: "salah" })).status, (await hapus()).status], [400, 401, 409]);
    await orang.hapus(`/api/member/shared-wallets/${dompet}`);
    const selesai = await hapus();
    assert.deepEqual([selesai.status, selesai.data.emailTerkirim], [200, true]);
    assert.ok(s.emailUntuk(orang.email).isi.includes(selesai.data.acuan));
    assert.equal(await s.satu("SELECT id FROM users WHERE id = ?", orang.id), null);
    for (const tabel of ["transactions", "accounts", "categories", "items", "sessions"]) assert.equal(await jumlah(tabel, orang), 0, tabel);
    assert.deepEqual(await s.daftarBerkas(`items/${orang.id}/`), []);
    assert.deepEqual(await s.baris("SELECT id FROM admin_logs WHERE instr(target || note, ?) > 0", orang.email), []);
    assert.equal(await jumlah("transactions", asing), 1);
    const admin = await s.admin();
    assert.equal((await admin.post("/api/member/account/delete", { confirm: "HAPUS AKUN", currentPassword: SANDI })).status, 403);
  });

  test("mencabut izin kesehatan menghapus datanya, riwayat AI bisa dihapus", async () => {
    const orang = await s.member();
    const izin = (jenis, setuju) => orang.post("/api/member/izin", { jenis, setuju });
    assert.equal((await izin("karangan", true)).status, 400);
    await izin("kesehatan", true);
    assert.equal((await orang.get("/api/member/izin")).status, 200);
    await s.ubah("INSERT INTO ai_chats (user_id, messages_json, updated_at) VALUES (?, '[1,2]', '2026-01-01')", orang.id);
    assert.equal((await orang.get("/api/member/privasi/riwayat")).data.ai, 2);
    assert.equal((await orang.hapus("/api/member/privasi/riwayat?jenis=asal")).status, 400);
    assert.equal((await orang.hapus("/api/member/privasi/riwayat?jenis=ai")).data.dihapus, 1);
    assert.equal((await izin("kesehatan", false)).status, 200);
    assert.equal((await orang.get("/api/member/privasi/riwayat")).data.ai, 0);
  });
});

describe("setup awal dan kategori", () => {
  test("setup awal aman diulang", async () => {
    const orang = await s.member();
    const isi = {
      name: "Budi", currency: { code: "usd", name: "Dolar", symbol: "$" },
      categories: [{ category: "Makan", subCategory: "Jajan" }, { category: "Makan", subCategory: "Jajan" }],
      account: { name: "Dompet", type: "Cash", balance: 10.005 },
    };
    const kirim = (beda) => orang.post("/api/member/onboarding", { ...isi, ...beda });
    assert.deepEqual(await status([kirim({ currency: { code: "RUPIAH" } }), kirim({ name: "" }), kirim({ account: { name: "A", type: "Asal" } })]), [400, 400, 400]);
    assert.deepEqual(await status([kirim(), kirim()]), [200, 200]);
    const mata = (await orang.get("/api/member/currencies")).data.items;
    assert.deepEqual(mata.map((m) => [m.code, m.is_default]).sort(), [["IDR", 0], ["USD", 1]]);
    assert.deepEqual([await jumlah("categories", orang), await jumlah("accounts", orang)], [1, 1]);
  });

  test("template kategori ditambahkan sekali walau dari dua perangkat", async () => {
    const orang = await s.member();
    const sinkron = () => orang.post("/api/member/categories/template");
    const hasil = await Promise.all([sinkron(), sinkron()]);
    assert.deepEqual(hasil.map((h) => h.data.applied).sort(), [false, true]);
    const { items } = (await orang.get("/api/member/categories")).data;
    const nama = items.map((k) => `${k.category}|${k.sub_category}`);
    assert.equal(new Set(nama).size, nama.length);
    assert.ok(nama.includes("Gaji|Gaji Bulanan"));
  });

  test("ganti nama kategori ikut ke transaksi dan budget, hanya milik sendiri", async () => {
    const [orang, asing] = await dua();
    for (const siapa of [orang, asing]) {
      const accountId = await s.rekening(siapa);
      await siapa.post("/api/member/categories", { category: "Kopi", subCategories: ["Warung", "Mall"] });
      await siapa.post("/api/member/quick-transaction", { type: "pengeluaran", amount: 1000, category: "Kopi", account_id: accountId });
    }
    await orang.post("/api/member/categories", { category: "Buku" });
    const ganti = (from, to) => orang.post("/api/member/categories/rename", { from, to });
    assert.deepEqual(await status([ganti("Kopi", "buku"), ganti("Kopi", "Transfer"), ganti("Kopi", "Investasi Kopi"), ganti("Tidak ada", "X"), ganti("Kopi", "")]), [409, 400, 400, 404, 400]);
    assert.equal((await ganti("Kopi", "Ngopi")).data.transactions, 1);
    const kategori = async (siapa) => (await s.satu("SELECT category FROM transactions WHERE user_id = ?", siapa.id)).category;
    assert.deepEqual([await kategori(orang), await kategori(asing)], ["Ngopi", "Kopi"]);
    const milikku = (await orang.get("/api/member/categories")).data.items.filter((k) => k.category === "Ngopi");
    assert.equal(milikku.length, 2);
    await orang.put("/api/member/categories/reorder", { ids: milikku.map((k) => k.id).reverse() });
    assert.deepEqual((await orang.get("/api/member/categories")).data.items.filter((k) => k.category === "Ngopi").map((k) => k.id), milikku.map((k) => k.id).reverse());
    const jalur = `/api/member/categories/${milikku[0].id}`;
    assert.deepEqual(await status([asing.patch(jalur, { status: "X" }), asing.hapus(jalur)]), [404, 404]);
    assert.equal((await orang.hapus(jalur)).status, 200);
  });
});
