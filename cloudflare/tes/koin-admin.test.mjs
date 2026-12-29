import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { PAKET, siapkanServer } from "./alat.mjs";

const s = siapkanServer();
const KOIN = "/api/member/coins";
const status = async (daftar) => (await Promise.all(daftar)).map((j) => j.status);
const koin = async (orang) => (await orang.get(KOIN)).data;
const baru = async () => {
  const orang = await s.member();
  await s.ubah("UPDATE users SET created_at = ? WHERE id = ?", new Date().toISOString(), orang.id);
  return orang;
};
const catatan = async (orang, hari, perHari = 2) => {
  const akun = await s.rekening(orang);
  for (let h = 0; h < hari; h++) {
    const waktu = new Date(Date.now() + h * 86_400_000).toISOString();
    for (let i = 0; i < perHari; i++) {
      await s.ubah(
        `INSERT INTO transactions (id, user_id, type, amount, category, account_id, date, status, created_at, updated_at)
         VALUES (?, ?, 'pengeluaran', 1000, 'Makan', ?, ?, 'VERIFIED', ?, ?)`,
        randomUUID(), orang.id, akun, waktu.slice(0, 10), waktu, waktu,
      );
    }
  }
};

describe("koin dan kode teman", () => {
  test("hadiah masuk hanya sekali walau dibuka bersamaan", async () => {
    const orang = await s.member();
    await Promise.all([koin(orang), koin(orang), koin(orang)]);
    const isi = await koin(orang);
    assert.deepEqual([isi.balance, isi.cashable, isi.history.length], [100, 0, 1]);
    assert.match(isi.code, /^[A-Z2-9]{6}$/);
    assert.equal((await orang.post(`${KOIN}/withdraw`, { coins: 100 })).status, 410);
  });

  test("kode teman hanya untuk akun baru, sekali, dan bukan kode sendiri", async () => {
    const [pengajak, teman, lama] = await Promise.all([baru(), baru(), s.member()]);
    const [{ code }, punyaTeman] = await Promise.all([koin(pengajak), koin(teman)]);
    const pakai = (orang, kode) => orang.post(`${KOIN}/apply-code`, { code: kode });
    assert.deepEqual(await status([pakai(teman, "xx"), pakai(teman, "AAAAA1"), pakai(teman, punyaTeman.code), pakai(lama, code)]), [400, 404, 400, 409]);
    assert.equal((await pakai(teman, code.toLowerCase())).status, 200);
    assert.deepEqual(await status([pakai(teman, code), pakai(pengajak, punyaTeman.code)]), [409, 400]);
    const tim = await pengajak.get(`${KOIN}/team`);
    assert.deepEqual(tim.data.friends.map((f) => [f.name, f.status]), [["Orang", "menunggu"]]);
    assert.ok(!tim.teks.includes(teman.email));
  });

  test("hadiah teman aktif butuh 10 catatan di 7 hari dan cair sekali", async () => {
    const [pengajak, teman] = await Promise.all([baru(), baru()]);
    const { code } = await koin(pengajak);
    await teman.post(`${KOIN}/apply-code`, { code });
    await catatan(teman, 6);
    assert.equal((await koin(pengajak)).balance, 100);
    await catatan(teman, 7, 1);
    await Promise.all([koin(pengajak), koin(teman), koin(pengajak)]);
    assert.deepEqual([(await koin(pengajak)).balance, (await koin(teman)).balance], [600, 300]);
    assert.equal((await pengajak.get(`${KOIN}/team`)).data.friends[0].status, "aktif");
  });
});

describe("admin", () => {
  const PENGGUNA = "/api/admin/users";

  test("member tidak bisa membuka atau mengubah apa pun", async () => {
    const orang = await s.member();
    assert.deepEqual(
      await status([
        orang.get(PENGGUNA), orang.get(`${PENGGUNA}/${orang.id}`), orang.patch(`${PENGGUNA}/${orang.id}`, { plan: "PRO" }), orang.hapus(`${PENGGUNA}/${orang.id}`),
        orang.put("/api/admin/settings", { pro_price: 1 }), orang.get("/api/admin/logs"), orang.get("/api/admin/coins/summary"),
        orang.post("/api/admin/coins/adjust", { user_id: orang.id, amount: 1000, note: "gratis", request_id: randomUUID() }), orang.get("/api/admin/coin-withdrawals"),
      ]),
      Array(9).fill(403),
    );
  });

  test("koreksi LSQ tercatat sekali dan tidak bisa membuat saldo minus", async () => {
    const [admin, orang] = await Promise.all([s.admin(), s.member()]);
    const ubah = (amount, isi = {}) => admin.post("/api/admin/coins/adjust", { user_id: orang.id, amount, note: "Kompensasi", request_id: randomUUID(), ...isi });
    const request_id = randomUUID();
    assert.deepEqual((await status([ubah(500, { request_id }), ubah(500, { request_id })])).sort(), [201, 409]);
    assert.deepEqual((await status([ubah(-400), ubah(-400)])).sort(), [201, 409]);
    await s.ubah("DROP TRIGGER coin_ledger_no_overdraft");
    assert.equal((await ubah(-101)).status, 409);
    assert.deepEqual(await status([ubah(0), ubah(1.5), ubah(5, { note: "" }), ubah(5, { user_id: randomUUID() })]), [400, 400, 400, 404]);
    const buku = (await admin.get(`/api/admin/coins/ledger?user=${orang.id}`)).data.items;
    assert.deepEqual(buku.map((b) => b.amount).sort(), [-400, 500]);
    assert.equal((await admin.get(`/api/admin/coins/users?q=${orang.email}`)).data.items[0].balance, 100);
    const { data } = await admin.get("/api/admin/coins/summary");
    assert.equal(data.circulating, data.bought + data.rewards - data.spent + data.adjusted);
  });

  test("tarik tunai lama yang ditolak mengembalikan koin sekali", async () => {
    const [admin, orang] = await Promise.all([s.admin(), s.member()]);
    const id = randomUUID();
    await s.ubah("INSERT INTO coin_withdrawals (id, user_id, coins, amount_idr, method, account_name, account_number, status, created_at) VALUES (?, ?, 700, 700, 'BCA', 'Tes', '1', 'MENUNGGU', '2026-01-01')", id, orang.id);
    const tolak = () => admin.patch(`/api/admin/coin-withdrawals/${id}`, { status: "DITOLAK" });
    assert.deepEqual((await status([tolak(), tolak()])).sort(), [200, 409]);
    assert.equal((await admin.patch(`/api/admin/coin-withdrawals/${id}`, { status: "DIBAYAR" })).status, 409);
    assert.equal((await koin(orang)).balance, 800);
  });

  test("mengubah paket mengganti sisa paket lama dan tercatat", async () => {
    const [admin, orang] = await Promise.all([s.admin(), s.member({ paket: "BASIC", habis: "2099-01-01T00:00:00.000Z" })]);
    const jalur = `${PENGGUNA}/${orang.id}`;
    assert.deepEqual(await status([admin.patch(jalur, { tier: "EMAS" }), admin.patch(jalur, { status: "ASAL" }), admin.patch(jalur, { expiredAt: "kapan" }), admin.patch(jalur, {}), admin.patch(`${PENGGUNA}/${randomUUID()}`, { plan: "PRO" })]), [400, 400, 400, 400, 404]);
    assert.equal((await admin.patch(jalur, { tier: "MAX" })).status, 200);
    assert.equal((await orang.get("/api/member/profile")).data.item.tier, "MAX");
    await admin.patch(jalur, { tier: "FREE" });
    assert.equal((await orang.get("/api/member/profile")).data.item.tier, "FREE");
    const { items } = (await admin.get("/api/admin/logs?limit=5")).data;
    assert.ok(items.some((l) => l.action === "UPDATE_USER" && l.target === orang.email));
  });

  test("menonaktifkan mematikan semua jalan masuk, mengaktifkan lagi tidak menghidupkannya", async () => {
    const [admin, orang] = await Promise.all([s.admin(), s.member()]);
    const { token } = (await orang.post("/api/member/mcp/tokens", { name: "Tes", expiresDays: 30 }, { origin: "https://www.leosiqra.com" })).data;
    const mcp = () => s.pengunjung().post("/mcp", { jsonrpc: "2.0", id: 1, method: "ping" }, { authorization: `Bearer ${token}` });
    assert.equal((await mcp()).status, 200);
    const jalur = `${PENGGUNA}/${orang.id}`;
    await admin.patch(jalur, { status: "NONAKTIF" });
    await admin.patch(jalur, { status: "AKTIF" });
    assert.deepEqual(await status([orang.get("/api/member/profile"), mcp()]), [401, 401]);
    assert.deepEqual(await status([admin.patch(`${PENGGUNA}/${admin.id}`, { status: "NONAKTIF" }), admin.hapus(`${PENGGUNA}/${admin.id}`), admin.patch(`${PENGGUNA}/${admin.id}`, { resetTwoFactor: true })]), [400, 400, 400]);
  });

  test("reset 2FA mengeluarkan orangnya, data verifikasi tanpa saldo", async () => {
    const [admin, orang] = await Promise.all([s.admin(), s.member({ rahasia2fa: "JBSWY3DPEHPK3PXP" })]);
    await s.rekening(orang, 987_654);
    const jalur = `${PENGGUNA}/${orang.id}`;
    const isi = await admin.get(jalur);
    assert.deepEqual([isi.data.item.has_2fa, isi.data.verifikasi.metodeMasuk, isi.data.verifikasi.rekening.length], [1, "sandi", 1]);
    assert.ok(!/987654|JBSWY3DP|pbkdf2/.test(isi.teks));
    assert.equal((await admin.patch(jalur, { resetTwoFactor: true })).status, 200);
    assert.equal((await orang.get("/api/member/profile")).status, 401);
    assert.equal((await admin.get(jalur)).data.item.has_2fa, 0);
    assert.equal((await admin.hapus(jalur)).status, 200);
    assert.equal((await admin.get(jalur)).status, 404);
  });

  test("pengaturan: harga paket tetap utuh, isian superadmin dan kode berbahaya ditahan", async () => {
    const admin = await s.adminPin();
    const SETELAN = "/api/admin/settings";
    assert.deepEqual(await status([admin.put(SETELAN, { developer_name: "X" }), admin.put(SETELAN, { pengelola: { nama: "X" } }), admin.put(SETELAN, {}), admin.put(SETELAN, { asal: 1 })]), [403, 403, 400, 400]);
    const maintenance_code = `<p onclick="x()">Halo</p><script>jahat()</script><img src=x onerror=jahat()><a href="javascript:jahat()">a</a>`;
    assert.equal((await admin.put(SETELAN, { maintenance_code, whatsapp: "0812" })).status, 200);
    const { item } = (await admin.get(SETELAN)).data;
    assert.ok(item.maintenance_code.includes("Halo"));
    assert.ok(!/jahat|onclick/.test(item.maintenance_code), item.maintenance_code);
    assert.deepEqual([item.pro_packages.length, item.is_superadmin], [PAKET.length, false]);
    await s.ubah("UPDATE admin_settings SET value_json = json_set(value_json, '$.pengelola', json('{\"nama\":\"Nama Pengelola Tes\"}')) WHERE id = 'global'");
    const diskon = PAKET.map((p) => ({ ...p, price: p.price + 1 }));
    await admin.put(SETELAN, { pro_packages: diskon });
    assert.deepEqual((await admin.get(SETELAN)).data.item.pro_packages, diskon);
    const publik = await s.pengunjung().get("/api/public/pengelola");
    assert.ok(publik.teks.includes("Nama Pengelola Tes"));
    assert.deepEqual([publik.status, "bank_number" in publik.data.item], [200, false]);
  });
});
