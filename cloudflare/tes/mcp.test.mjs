import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { hariIni, siapkanServer } from "./alat.mjs";

const s = siapkanServer();
const ASAL = "https://www.leosiqra.com";
const SITUS = { origin: ASAL };
const TOKEN = "/api/member/mcp/tokens";
const IZIN = "/api/member/mcp/authorize";
const PRO = { plan: "PRO", habis: "2099-01-01T00:00:00.000Z" };
const status = async (daftar) => (await Promise.all(daftar)).map((j) => j.status);
const buatToken = async (orang, write = true) => {
  const jawaban = await orang.post(TOKEN, { name: "Tes", expiresDays: 30, write }, SITUS);
  assert.equal(jawaban.status, 201, jawaban.teks);
  return jawaban.data;
};
const rpc = (token, method, params, id = 1) => s.pengunjung().post("/mcp", { jsonrpc: "2.0", id, method, params }, { authorization: `Bearer ${token}` });
const alat = async (token, name, args = {}) => {
  const jawaban = await rpc(token, "tools/call", { name, arguments: args });
  assert.equal(jawaban.status, 200, jawaban.teks);
  const { isError, structuredContent, content } = jawaban.data.result;
  return isError ? { gagal: content[0].text } : structuredContent;
};

describe("token MCP", () => {
  test("hanya dibuat dari situs sendiri, tampil sekali, dan mati saat dicabut", async () => {
    const [orang, asing] = await Promise.all([s.member(), s.member()]);
    const isi = { name: "Tes", expiresDays: 30 };
    assert.deepEqual(
      await status([orang.post(TOKEN, isi), orang.post(TOKEN, isi, { origin: "https://jahat.id" }), s.pengunjung().post(TOKEN, isi, SITUS), orang.post(TOKEN, { ...isi, expiresDays: 9999 }, SITUS)]),
      [403, 403, 401, 400],
    );
    const { id, token } = await buatToken(orang);
    const daftar = await orang.get(TOKEN);
    assert.equal(daftar.data.items.length, 1);
    assert.ok(!daftar.teks.includes(token));
    assert.equal(await s.satu("SELECT 1 FROM mcp_tokens WHERE token_hash = ?", token), null);
    assert.equal((await rpc(token, "ping")).status, 200);
    assert.equal((await asing.hapus(`${TOKEN}/${id}`, SITUS)).status, 404);
    assert.equal((await orang.hapus(`${TOKEN}/${id}`, SITUS)).status, 200);
    const ditolak = await rpc(token, "ping");
    assert.equal(ditolak.status, 401);
    assert.ok(ditolak.header.get("www-authenticate").includes("/.well-known/oauth-protected-resource"));
  });

  test("token kedaluwarsa, akun nonaktif, dan cookie biasa ditolak", async () => {
    const [a, b] = await Promise.all([s.member(), s.member()]);
    const [basi, nonaktif] = await Promise.all([buatToken(a), buatToken(b)]);
    await s.ubah("UPDATE mcp_tokens SET expires_at = '2026-01-01T00:00:00.000Z' WHERE id = ?", basi.id);
    await s.ubah("UPDATE users SET status = 'NONAKTIF' WHERE id = ?", b.id);
    assert.deepEqual(await status([rpc(basi.token, "ping"), rpc(nonaktif.token, "ping"), a.post("/mcp", { jsonrpc: "2.0", id: 1, method: "ping" })]), [401, 401, 401]);
    const { token } = await buatToken(a);
    assert.equal((await s.pengunjung().get("/api/member/accounts", { authorization: `Bearer ${token}` })).status, 401);
  });

  test("izin baca tidak bisa menulis, alat uang hanya untuk PRO", async () => {
    const [gratis, pro] = await Promise.all([s.member(), s.member(PRO)]);
    const [baca, tulis, uang] = await Promise.all([buatToken(gratis, false), buatToken(gratis), buatToken(pro)]);
    const nama = async (token) => (await rpc(token, "tools/list")).data.result.tools.map((t) => t.name);
    const [alatBaca, alatTulis, alatUang] = await Promise.all([nama(baca.token), nama(tulis.token), nama(uang.token)]);
    assert.deepEqual([alatBaca.includes("create_shop"), alatTulis.includes("create_shop"), alatTulis.includes("add_transaction"), alatUang.includes("add_transaction")], [false, true, false, true]);
    assert.ok((await alat(baca.token, "create_shop", { name: "Toko" })).gagal.includes("izin baca"));
    assert.ok((await alat(tulis.token, "set_budget", { category: "Makan", amount: 1 })).gagal.includes("PRO"));
    assert.deepEqual(await s.baris("SELECT id FROM shops WHERE user_id = ?", gratis.id), []);
  });

  test("PRO yang sudah habis tidak bisa mencatat uang lewat AI, membaca tetap bisa", async () => {
    const orang = await s.member(PRO);
    const { token } = await buatToken(orang);
    assert.equal((await orang.get(TOKEN)).data.canWriteMoney, true);
    await s.ubah("UPDATE users SET expired_at = '2026-01-01T00:00:00.000Z' WHERE id = ?", orang.id);
    assert.equal((await orang.get(TOKEN)).data.canWriteMoney, false);
    assert.ok((await alat(token, "set_budget", { category: "Makan", amount: 1 })).gagal.includes("PRO"));
    const nama = (await rpc(token, "tools/list")).data.result.tools.map((t) => t.name);
    assert.deepEqual([nama.includes("add_transaction"), nama.includes("list_wallets")], [false, true]);
    assert.ok(!(await alat(token, "list_wallets")).gagal);
  });

  test("protokol: salam, notifikasi, dan permintaan rusak", async () => {
    const { token } = await buatToken(await s.member());
    const salam = (await rpc(token, "initialize", { protocolVersion: "2025-03-26" })).data.result;
    assert.deepEqual([salam.protocolVersion, salam.serverInfo.name], ["2025-03-26", "leosiqra"]);
    assert.equal((await rpc(token, "initialize", { protocolVersion: "1999" })).data.result.protocolVersion, "2025-06-18");
    assert.equal((await rpc(token, "asal")).data.error.code, -32601);
    assert.equal((await rpc(token, "tools/call", { name: "hapus_semua" })).data.error.code, -32602);
    const otorisasi = { authorization: `Bearer ${token}` };
    assert.equal((await s.pengunjung().post("/mcp", { jsonrpc: "2.0", method: "notifications/initialized" }, otorisasi)).status, 202);
    assert.equal((await s.pengunjung().post("/mcp", [], otorisasi)).status, 400);
    const [klien, peramban] = await Promise.all([s.pengunjung().get("/mcp"), s.pengunjung().get("/mcp", { accept: "text/html" })]);
    assert.deepEqual([klien.status, peramban.status, peramban.header.get("location")], [405, 301, `${ASAL}/panduan/mcp`]);
  });
});

describe("alat uang", () => {
  test("transaksi dengan kunci sama hanya tercatat sekali dan terlihat di laporan", async () => {
    const [orang, asing] = await Promise.all([s.member(PRO), s.member()]);
    const [account_id, punyaAsing] = await Promise.all([s.rekening(orang, 100_000), s.rekening(asing)]);
    const { token } = await buatToken(orang);
    const isi = { type: "pengeluaran", amount: 25_000, category: "Makanan", account_id, idempotency_key: randomUUID() };
    const dua = await Promise.all([alat(token, "add_transaction", isi), alat(token, "add_transaction", isi)]);
    assert.equal(dua.filter((h) => h.duplicate).length, 1);
    assert.equal(dua[0].id, dua[1].id);
    assert.equal(await s.saldo(account_id), 75_000);
    const salah = [{ account_id: punyaAsing }, { amount: -1 }, { amount: "25.000" }, { date: hariIni(2) }, { idempotency_key: "x" }];
    for (const beda of salah) assert.ok((await alat(token, "add_transaction", { ...isi, idempotency_key: randomUUID(), ...beda })).gagal, JSON.stringify(beda));
    assert.equal(await s.saldo(account_id), 75_000);
    await alat(token, "set_budget", { category: "makanan", amount: 100_000 });
    await alat(token, "set_budget", { category: "Makanan", amount: 50_000 });
    const [{ budgets }, laporan, { transactions }, { wallets }] = await Promise.all(["get_budgets", "get_report", "list_transactions", "list_wallets"].map((n) => alat(token, n)));
    assert.deepEqual(budgets.map((b) => [b.amount, b.spent, b.percent]), [[50_000, 25_000, 50]]);
    assert.deepEqual([laporan.expense, laporan.net, laporan.transaction_count], [25_000, -25_000, 1]);
    assert.deepEqual([transactions.length, transactions[0].account_name === wallets[0].name, wallets[0].balance], [1, true, 75_000]);
    const { items } = (await orang.get("/api/member/mcp/activity")).data;
    assert.equal(items.filter((i) => i.tool === "add_transaction").length, 7);
    assert.equal(items.filter((i) => !i.ok).length, 5);
  });
});

describe("alat Usahaku", () => {
  test("sinkron katalog hanya pratinjau sampai disetujui, hapus banyak ditahan", async () => {
    const [orang, asing] = await Promise.all([s.member(), s.member()]);
    const [{ token }, lain] = await Promise.all([buatToken(orang), buatToken(asing)]);
    const products = Array.from({ length: 10 }, (_, i) => ({ name: `Barang ${i}`, price: 1000 + i, group: "A" }));
    const { shop_id } = await alat(token, "create_shop", { name: "Toko", products });
    assert.ok((await alat(lain.token, "get_shop", { shop_id })).gagal.includes("tidak ditemukan"));
    assert.ok((await alat(lain.token, "update_shop", { shop_id, name: "Diambil" })).gagal);
    const katalog = async () => (await alat(token, "get_shop", { shop_id })).products;
    const sebagian = [{ ...products[0], price: 9000 }, { name: "Baru", price: 500, group: "A" }];
    const pratinjau = await alat(token, "sync_shop_catalog", { shop_id, products: sebagian });
    assert.deepEqual([pratinjau.applied, pratinjau.tambah.length, pratinjau.hapus.length], [false, 1, 9]);
    assert.ok((await alat(token, "sync_shop_catalog", { shop_id, products: sebagian, apply: true })).gagal.includes("Ditahan"));
    assert.equal((await katalog()).length, 10);
    await alat(token, "sync_shop_catalog", { shop_id, products: sebagian, apply: true, allow_large_removal: true });
    assert.deepEqual((await katalog()).map((p) => [p.name, p.price]), [["Barang 0", 9000], ["Baru", 500]]);
    const harga = await alat(token, "update_shop_prices", { shop_id, prices: [{ i: 1, price: 700 }, { name: "Tidak ada", price: 1 }] });
    assert.deepEqual([harga.updated, harga.not_found.length, (await katalog()).length], [1, 1, 2]);
  });

  test("stok dan resep disimpan setelah disetujui", async () => {
    const orang = await s.member();
    const { token } = await buatToken(orang);
    const { shop_id } = await alat(token, "create_shop", { name: "Kopi", products: [{ name: "Es kopi", price: 15_000 }] });
    const items = [{ name: "Kopi", unit: "gram", stock: 500, min_stock: 100 }, { name: "Gula", stock: -1 }];
    assert.deepEqual((await alat(token, "set_shop_stock", { shop_id, items })).tidak_valid, ["Gula"]);
    const stok = async () => alat(token, "get_shop_stock", { shop_id });
    assert.deepEqual((await stok()).materials, []);
    await alat(token, "set_shop_stock", { shop_id, items, apply: true });
    await alat(token, "set_shop_stock", { shop_id, items: [{ name: "kopi", stock: 80 }], apply: true });
    const resep = await alat(token, "set_shop_recipes", { shop_id, recipes: [{ i: 0, uses: [{ material: "Kopi", qty: 18 }, { material: "Susu", qty: 1 }] }] });
    assert.deepEqual([resep.saved, resep.material_not_found], [1, ["Susu"]]);
    const { materials, products } = await stok();
    assert.deepEqual(materials, [{ name: "Kopi", unit: "gram", stock: 80, min_stock: 100, low: true }]);
    assert.deepEqual(products[0].uses, [{ material: "Kopi", qty: 18, unit: "gram" }]);
  });

  test("tampilan kasir hanya menerima pilihan dan gambar yang aman", async () => {
    const { token } = await buatToken(await s.member());
    const { shop_id } = await alat(token, "create_shop", { name: "Toko", products: [{ name: "A", price: 1, group: "Game" }] });
    const awal = (await alat(token, "get_shop", { shop_id })).kasir_style;
    const gaya = (await alat(token, "set_kasir_style", { shop_id, theme: "url(jahat)", columns: 4 })).kasir_style;
    assert.deepEqual([gaya.theme, gaya.columns], [awal.theme, 4]);
    const gambar = await alat(token, "set_catalog_images", { shop_id, logo_url: "javascript:alert(1)", categories: [{ group: "Game", image_url: "https://contoh.id/a.png" }] });
    assert.deepEqual([gambar.logo_url, gambar.rejected_invalid, gambar.category_images], [null, ["logo"], { Game: "https://contoh.id/a.png" }]);
    assert.ok((await alat(token, "set_kasir_template", { shop_id, html: "x".repeat(200_000) })).gagal);
    assert.equal((await alat(token, "set_kasir_template", { shop_id, html: "<p>Kasir</p>" })).mode, "bebas");
  });
});

describe("OAuth untuk aplikasi AI", () => {
  const KEMBALI = "https://claude.ai/api/mcp/auth_callback";
  const daftarKlien = (isi = {}) => s.pengunjung().post("/oauth/register", { client_name: "Claude", redirect_uris: [KEMBALI], token_endpoint_auth_method: "none", ...isi });
  const siapkan = async (beda = {}) => {
    const { client_id } = (await daftarKlien()).data;
    const verifier = randomBytes(32).toString("base64url");
    const query = new URLSearchParams({
      client_id, redirect_uri: KEMBALI, response_type: "code", state: "s1", code_challenge: createHash("sha256").update(verifier).digest("base64url"), code_challenge_method: "S256", ...beda,
    }).toString();
    return { client_id, verifier, query };
  };
  const tukar = (isi) => s.pengunjung().post("/oauth/token", { redirect_uri: KEMBALI, ...isi });
  const setujui = async (orang, query, write = true) => {
    const { data } = await orang.post(IZIN, { query, allow: true, write }, SITUS);
    const url = new URL(data.redirectTo);
    assert.deepEqual([url.origin + url.pathname, url.searchParams.get("state"), url.searchParams.get("iss")], [KEMBALI, "s1", ASAL]);
    return url.searchParams.get("code");
  };

  test("alamat kembali harus aman dan sama persis", async () => {
    const jahat = ["javascript:alert(1)", "http://jahat.id/cb", "https://a:b@claude.ai/cb", "https://claude.ai/cb#x"];
    assert.deepEqual(await status(jahat.map((uri) => daftarKlien({ redirect_uris: [uri] }))), Array(jahat.length).fill(400));
    const { query } = await siapkan();
    const buka = async (q) => new URL((await s.pengunjung().get(`/oauth/authorize?${q}`)).header.get("location"));
    assert.equal((await buka(query)).pathname, "/izinkan-ai");
    const lain = await buka(query.replace("auth_callback", "auth_callback2"));
    assert.deepEqual([lain.origin, lain.pathname, lain.searchParams.has("error")], [ASAL, "/izinkan-ai", true]);
    const tanpaPkce = await buka(query.replace("S256", "plain"));
    assert.deepEqual([tanpaPkce.host, tanpaPkce.searchParams.get("error")], ["claude.ai", "invalid_request"]);
  });

  test("sekali izin, kode sekali pakai, dan refresh token berputar", async () => {
    const orang = await s.member(PRO);
    const { client_id, verifier, query } = await siapkan();
    const info = (await orang.get(`${IZIN}?${query}`)).data;
    assert.deepEqual([info.clientName, info.redirectHost, info.verified], ["Claude", "claude.ai", true]);
    assert.equal((await orang.post(IZIN, { query, allow: true })).status, 403);
    const tolak = (await orang.post(IZIN, { query, allow: false }, SITUS)).data.redirectTo;
    assert.equal(new URL(tolak).searchParams.get("error"), "access_denied");
    const code = await setujui(orang, query);
    const isi = { grant_type: "authorization_code", client_id, code, code_verifier: verifier };
    const pertama = (await tukar(isi)).data;
    assert.deepEqual([pertama.scope, pertama.expires_in], ["read write", 3600]);
    assert.equal((await rpc(pertama.access_token, "ping")).status, 200);
    const putar = (refresh_token) => tukar({ grant_type: "refresh_token", client_id, refresh_token });
    const kedua = (await putar(pertama.refresh_token)).data;
    assert.deepEqual(await status([rpc(pertama.access_token, "ping"), rpc(kedua.access_token, "ping")]), [401, 200]);
    assert.equal((await putar(pertama.refresh_token)).status, 400);
    assert.deepEqual(await status([rpc(kedua.access_token, "ping"), putar(kedua.refresh_token)]), [401, 400]);
    assert.deepEqual((await orang.get(TOKEN)).data.items, []);
  });

  test("kode yang dipakai dua kali mematikan sambungannya", async () => {
    const orang = await s.member();
    const { client_id, verifier, query } = await siapkan();
    const code = await setujui(orang, query, false);
    const isi = { grant_type: "authorization_code", client_id, code, code_verifier: verifier };
    const { access_token, scope } = (await tukar(isi)).data;
    assert.equal(scope, "read");
    assert.equal((await tukar(isi)).status, 400);
    assert.equal((await rpc(access_token, "ping")).status, 401);
  });

  test("kode ditolak kalau verifier, klien, atau rahasianya salah", async () => {
    const orang = await s.member();
    const awal = await siapkan();
    const isi = (code, beda = {}) => ({ grant_type: "authorization_code", client_id: awal.client_id, code, code_verifier: awal.verifier, ...beda });
    assert.equal((await tukar(isi(await setujui(orang, awal.query), { code_verifier: "a".repeat(43) }))).status, 400);
    const lain = (await daftarKlien()).data.client_id;
    assert.equal((await tukar(isi(await setujui(orang, awal.query), { client_id: lain }))).status, 400);
    const rahasia = (await daftarKlien({ token_endpoint_auth_method: "client_secret_post" })).data;
    assert.ok(rahasia.client_secret);
    assert.equal((await tukar({ grant_type: "refresh_token", client_id: rahasia.client_id, client_secret: "salah" })).status, 401);
    assert.deepEqual(await s.baris("SELECT id FROM mcp_tokens WHERE user_id = ?", orang.id), []);
  });
});
