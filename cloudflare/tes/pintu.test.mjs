import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { siapkanServer } from "./alat.mjs";

const s = siapkanServer({ COINGECKO_API_KEY: "kunci-koin" });
const status = async (daftar) => (await Promise.all(daftar)).map((j) => j.status);

describe("pintu masuk server", () => {
  test("alamat lama dialihkan ke alamat resminya", async () => {
    const tamu = s.pengunjung();
    const arah = async (jalur) => {
      const { status: kode, header } = await tamu.get(jalur);
      return [kode, header.get("location")?.replace("https://www.leosiqra.com", "")];
    };
    assert.deepEqual(await arah("/login"), [308, "/auth/login"]);
    assert.deepEqual(await arah("/register"), [308, "/auth/register"]);
    assert.deepEqual(await arah("/harga/?a=1"), [308, "/harga?a=1"]);
    assert.deepEqual(await arah("/harga.html"), [308, "/harga"]);
    assert.deepEqual(await arah("/index.html"), [308, "/"]);
  });

  test("header keamanan di API, aset tidak dilarang disimpan", async () => {
    s.aset["/harga"] = "halaman harga";
    const [api, aset] = await Promise.all([s.pengunjung().get("/api/member/profile"), s.pengunjung().get("/harga")]);
    const nama = ["cache-control", "x-frame-options", "x-content-type-options", "referrer-policy"];
    assert.deepEqual(nama.map((n) => api.header.get(n)), ["no-store", "DENY", "nosniff", "strict-origin-when-cross-origin"]);
    assert.deepEqual([aset.teks, ...nama.map((n) => aset.header.get(n))], ["halaman harga", null, null, "nosniff", "strict-origin-when-cross-origin"]);
  });

  test("berkas pindah halaman ditemukan walau namanya diratakan", async () => {
    s.aset["/admin/users/__next.admin/users/__PAGE__.txt"] = "halaman pengguna";
    s.aset["/auth/login/__next.auth/login/__PAGE__.txt"] = "halaman masuk";
    const tamu = s.pengunjung();
    assert.equal((await tamu.get("/admin/users/__next.admin.users.__PAGE__.txt")).teks, "halaman pengguna");
    assert.equal((await tamu.get("/auth/login/__next.auth.login.__PAGE__.txt")).teks, "halaman masuk");
    assert.equal((await tamu.get("/tidak-ada")).status, 404);
  });

  test("alamat yang tidak dikenal dan galat dalam tidak membocorkan isi", async () => {
    const orang = await s.member();
    assert.equal((await orang.post("/api/tidak-ada")).status, 404);
    await s.ubah("ALTER TABLE categories RENAME TO categories_disembunyikan");
    const galat = await orang.get("/api/member/categories");
    await s.ubah("ALTER TABLE categories_disembunyikan RENAME TO categories");
    assert.deepEqual([galat.status, galat.data], [500, { error: "Terjadi kesalahan pada server." }]);
  });

  test("rute sensitif butuh izin AI sebelum jalan", async () => {
    const orang = await s.member();
    assert.equal((await orang.post("/api/member/ai/chat", { message: "halo" })).status, 403);
    assert.equal((await s.pengunjung().post("/api/member/ai/chat", { message: "halo" })).status, 401);
  });
});

describe("alat admin", () => {
  test("hanya admin yang bisa menjalankan", async () => {
    const [orang, admin] = [await s.member(), await s.adminPin()];
    const ALAT = ["run-notifications?job=daily", "broadcast-notification", "enforce-username-unique"].map((a) => `/api/admin/debug/${a}`);
    assert.deepEqual(await status(ALAT.map((a) => orang.post(a, { title: "a", body: "b" }))), [403, 403, 403]);
    assert.deepEqual(await status(ALAT.map((a) => s.pengunjung().post(a))), [401, 401, 401]);
    assert.deepEqual(await status([admin.post(ALAT[0]), admin.post("/api/admin/debug/run-notifications?job=lain"), admin.post(ALAT[1], { title: "a" }), admin.post(ALAT[1], { title: "a", body: "b" }), admin.post(ALAT[2])]), [200, 400, 400, 200, 200]);
  });
});

describe("harga kripto", () => {
  test("hanya jalur dan parameter yang dipakai aplikasi yang diteruskan", async () => {
    const orang = await s.member();
    const JALUR = "/api/market/coingecko";
    s.palsu["https://api.coingecko.com/"] = { bitcoin: { idr: 1 } };
    assert.deepEqual(await status([s.pengunjung().get(`${JALUR}/simple/price?ids=bitcoin`), orang.get(`${JALUR}/coins/list`), orang.get(`${JALUR}/simple/price?ids=${"x".repeat(601)}`)]), [401, 404, 400]);
    s.keluar.length = 0;
    for (let i = 0; i < 2; i++) assert.deepEqual((await orang.get(`${JALUR}/simple/price?ids=bitcoin&vs_currencies=idr&x_cg_api_key=curi`)).data, { bitcoin: { idr: 1 } });
    assert.deepEqual(s.keluar.map((k) => k.url), ["https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=idr"]);
    s.palsu["https://api.coingecko.com/"] = () => new Response("kunci-koin salah", { status: 429 });
    const gagal = await orang.get(`${JALUR}/search?query=eth`);
    assert.deepEqual([gagal.status, gagal.teks.includes("kunci-koin")], [502, false]);
  });
});

describe("kabar langsung antarperangkat", () => {
  test("butuh login", async () => {
    assert.equal((await s.pengunjung().get("/api/realtime")).status, 401);
  });

  test("hanya sampai ke perangkat pemiliknya, dan pendengar yang diam tidak menahan transaksi", { timeout: 20_000 }, async () => {
    const [orang, lain] = await Promise.all([s.member(), s.member()]);
    const [milik, milikLain, diam] = await Promise.all([s.dengar(orang), s.dengar(lain), s.dengar(orang)]);
    assert.match(await milik.baca(), /event: ready/);
    assert.match(await milikLain.baca(), /event: ready/);
    const catat = async (siapa) =>
      siapa.post("/api/member/quick-transaction", { type: "pengeluaran", amount: 1_000, category: "Makan", account_id: await s.rekening(siapa) });
    assert.deepEqual([(await catat(orang)).status, (await catat(orang)).status], [201, 201]);
    assert.ok((await milik.baca()).includes(orang.id));
    assert.equal((await catat(lain)).status, 201);
    const kabar = await milikLain.baca();
    assert.ok(kabar.includes(lain.id) && !kabar.includes(orang.id));
    await Promise.all([milik.tutup(), milikLain.tutup(), diam.tutup()]);
  });
});
