import { beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { SANDI, siapkanServer } from "./alat.mjs";

const TOKEN_CF = "t".repeat(40);
const s = siapkanServer({ DISCORD_BOT_TOKEN: "bot-dc", DISCORD_CHANNELS: JSON.stringify({ laporan: "10001", peringatan: "10002" }) });
let aktivitas = [];
let riwayat = [];
let cloudflareMenolak = false;
let masaToken = {};
let cekMasa = 0;

const jeda = (ms) => new Promise((lanjut) => setTimeout(lanjut, ms));
const pesan = () => s.keluar.filter((k) => k.url === "https://discord.com/api/v10/channels/10002/messages").map((k) => JSON.parse(k.isi));
const tunggu = async (n) => {
  for (let i = 0; i < 60 && pesan().length < n; i++) await jeda(50);
  await jeda(150);
  assert.equal(pesan().length, n, JSON.stringify(pesan()));
  return pesan().at(-1);
};
const sambungan = async (admin) => (await admin.post("/api/admin/alarm", { aksi: "buka", password: SANDI })).data;
const masukAdmin = () => s.admin();
const kejadian = (id, description, actor, resource = {}, result = "success") => ({
  id,
  action: { description, result, time: new Date().toISOString(), type: "update" },
  actor: { type: "user", email: "rahasia@tes.id", ip_address: "203.0.113.9", ...actor },
  resource,
});
const cekCloudflare = () => s.cron("* * * * *", new Date("2026-12-28T05:13:00.000Z"));

beforeEach(() => {
  s.keluar.length = 0;
  aktivitas = [];
  riwayat = [];
  cloudflareMenolak = false;
  masaToken = {};
  cekMasa = 0;
  s.palsu = {
    "https://discord.com/": { id: "1" },
    "https://api.cloudflare.com/client/v4/": (_, { url, headers }) => {
      if (cloudflareMenolak || headers.get("authorization") !== `Bearer ${TOKEN_CF}`) return Response.json({ success: false }, { status: 403 });
      if (url.endsWith("/user/tokens/verify")) return Response.json({ success: false }, { status: 401 });
      if (url.endsWith("/accounts/akun1/tokens/verify")) {
        cekMasa++;
        return Response.json({ result: { id: "tk", status: "active", ...masaToken } });
      }
      if (url.includes("/logs/audit")) return Response.json({ result: aktivitas, result_info: { cursor: "" } });
      if (url.includes("/alerting/")) return Response.json({ result: riwayat });
      return Response.json({ result: [{ id: "akun1" }] });
    },
  };
});

describe("percobaan masuk", () => {
  test("sandi admin salah 3 kali dikabarkan sekali dengan panggilan, tanpa email atau alamat IP", async () => {
    const admin = await s.buatAkun({ role: "admin" });
    for (let i = 0; i < 5; i++) assert.equal((await s.pengunjung({}, "198.51.100.7").post("/api/auth/login", { email: admin.email, password: "salah" })).status, 401);
    const { content, allowed_mentions } = await tunggu(1);
    assert.match(content, /^@here 🚨 \*\*Ada yang mencoba masuk ke akun admin/);
    assert.deepEqual(allowed_mentions, { parse: ["everyone"] });
    assert.ok(!content.includes(admin.email) && !content.includes("198.51.100.7"));
  });

  test("admin masuk dikabarkan saat menunggu kode dan saat berhasil, member biasa tidak", async () => {
    const [admin, member] = [await s.buatAkun({ role: "admin" }), await s.buatAkun()];
    for (const [orang, sebelum, sesudah] of [[member, 0, 0], [admin, 1, 2]]) {
      const tamu = s.pengunjung();
      assert.equal((await tamu.post("/api/auth/login", { email: orang.email, password: SANDI })).status, 202);
      await tunggu(sebelum);
      assert.equal((await tamu.post("/api/auth/kode", { code: s.kodeDariEmail(orang.email) })).status, 200);
      await tunggu(sesudah);
    }
    assert.match(pesan()[0].content, /menunggu kode/);
    assert.match(pesan()[1].content, /Akun admin Leosiqra baru saja masuk/);
  });

  test("menebak satu akun member dikabarkan pada percobaan ke-8, termasuk yang ditolak pembatas", async () => {
    const { email } = await s.buatAkun();
    for (let i = 0; i < 7; i++) await s.pengunjung().post("/api/auth/login", { email, password: "salah" });
    await tunggu(0);
    for (let i = 0; i < 2; i++) await s.pengunjung().post("/api/auth/login", { email, password: "salah" });
    const { content, allowed_mentions } = await tunggu(1);
    assert.match(content, /^⚠️ \*\*Ada yang menebak sandi satu akun/);
    assert.match(content, /Sedikitnya 8 kali/);
    assert.deepEqual(allowed_mentions, { parse: [] });
    assert.ok(!content.includes(email));
  });

  test("akun biasa yang mencoba pintu admin dikabarkan", async () => {
    const orang = await s.member();
    for (let i = 0; i < 3; i++) assert.equal((await orang.get("/api/admin/users")).status, 403);
    assert.match((await tunggu(1)).content, /Akun biasa mencoba membuka halaman admin/);
  });
});

describe("halaman admin alarm", () => {
  test("hanya admin, dan kunci hanya keluar dengan sandi", async () => {
    const orang = await s.member();
    assert.equal((await orang.get("/api/admin/alarm")).status, 403);
    assert.equal((await orang.post("/api/admin/alarm", { aksi: "buka", password: SANDI })).status, 403);
    const admin = await masukAdmin();
    assert.equal((await admin.post("/api/admin/alarm", { aksi: "buka" })).status, 400);
    assert.equal((await admin.post("/api/admin/alarm", { aksi: "buka", password: "salah" })).status, 400);
    const buka = await sambungan(admin);
    assert.match(buka.kunciGithub, /^[0-9a-f]{64}$/);
    assert.match(buka.alamatEmail, /^alarm-[0-9a-f]{20}@leosiqra\.com$/);
    const status = await admin.get("/api/admin/alarm");
    assert.equal(status.data.discord, true);
    assert.ok(!status.teks.includes(buka.kunciGithub) && !status.teks.includes(buka.alamatEmail));
  });

  test("tes kirim jujur kalau Discord menolak", async () => {
    const admin = await masukAdmin();
    assert.equal((await admin.post("/api/admin/alarm", { aksi: "tes" })).status, 200);
    s.palsu["https://discord.com/"] = () => Response.json({}, { status: 403 });
    assert.equal((await admin.post("/api/admin/alarm", { aksi: "tes" })).status, 502);
  });
});

describe("GitHub", () => {
  const kirim = async (kunci, jenis, isi) => {
    const teks = JSON.stringify(isi);
    const tanda = `sha256=${createHmac("sha256", kunci).update(teks).digest("hex")}`;
    return s.pengunjung().post("/api/keamanan/github", new TextEncoder().encode(teks), { "content-type": "application/json", "x-github-event": jenis, "x-hub-signature-256": tanda });
  };
  const repo = { default_branch: "main", owner: { login: "Bos" } };

  test("tanda tangan salah ditolak, kejadian rutin diam, kejadian bahaya dikabarkan", async () => {
    const { kunciGithub } = await sambungan(await masukAdmin());
    assert.equal((await kirim("kunci-lain", "member", { action: "added" })).status, 401);
    assert.equal((await s.pengunjung().post("/api/keamanan/github", { action: "added" })).status, 401);
    assert.equal((await kirim(kunciGithub, "ping", {})).status, 200);
    assert.equal((await kirim(kunciGithub, "push", { ref: "refs/heads/main", repository: repo, sender: { login: "Bos" } })).status, 200);
    assert.equal((await kirim(kunciGithub, "push", { ref: "refs/heads/lain", forced: true, repository: repo, sender: { login: "Maling" } })).status, 200);
    await tunggu(0);
    await kirim(kunciGithub, "member", { action: "added", member: { login: "maling" }, sender: { login: "[klik](https://jahat.tes) @everyone" }, repository: repo });
    const { content } = await tunggu(1);
    assert.match(content, /Kolaborator repo berubah/);
    assert.ok(!content.includes("https://") && !content.includes("@everyone") && !content.includes("]("));
    await kirim(kunciGithub, "push", { ref: "refs/heads/main", repository: repo, sender: { login: "Maling" } });
    assert.match((await tunggu(2)).content, /Orang lain mengubah branch utama/);
  });
});

describe("email keamanan", () => {
  const surat = (dari, judul, isi = "Kode 123456") => `From: ${dari}\r\nSubject: ${judul}\r\nMessage-ID: <a@b>\r\nContent-Type: text/plain\r\n\r\n${isi}`;

  test("email penting dikabarkan tanpa isi atau kodenya, yang rutin dan pengirim lain diam", async () => {
    const { alamatEmail } = await sambungan(await masukAdmin());
    const kirim = (dari, judul, isi) => s.kirimEmail("bos@gmail.com", alamatEmail, surat(dari, judul, isi));
    assert.equal((await kirim("GitHub <noreply@github.com>", "[GitHub] Your personal access token is about to expire")).ditolak, null);
    await kirim("Orang <orang@jahat.tes>", "[GitHub] Your password was reset");
    await kirim("Cloudflare <noreply@notify.cloudflare.com>", "[Action required] Verify your Email Routing address");
    await tunggu(0);
    await kirim("GitHub <noreply@github.com>", "[GitHub] Please verify your device");
    assert.match((await tunggu(1)).content, /GitHub mengirim email keamanan[\s\S]*Please verify your device/);
    await kirim("Cloudflare <noreply@notify.cloudflare.com>", "Your login code 664461");
    const { content } = await tunggu(2);
    assert.match(content, /Your login code/);
    assert.ok(!content.includes("664461") && !content.includes("123456"));
  });

  test("alamat salah tetap ditolak, konfirmasi Gmail diteruskan ke Discord", async () => {
    assert.equal((await s.kirimEmail("a@b.id", "alarm-00000000000000000000@leosiqra.com", surat("noreply@github.com", "x"))).ditolak, "Alamat tidak dikenal");
    const { alamatEmail } = await sambungan(await masukAdmin());
    await s.kirimEmail("a@google.com", alamatEmail, surat("forwarding-noreply@google.com", "(#987654321) Gmail Forwarding Confirmation - Receive Mail from bos@gmail.com", "https://mail.google.com/mail/vf-abc"));
    assert.match((await tunggu(1)).content, /Kode: 987654321\n.*<https:\/\/mail\.google\.com\/mail\/vf-abc>/);
  });
});

describe("Cloudflare", () => {
  test("token dites dulu, tersimpan terenkripsi, dan hanya kejadian yang tidak rutin dikabarkan sekali", async () => {
    const admin = await masukAdmin();
    assert.equal((await admin.post("/api/admin/alarm", { aksi: "sambung-cloudflare", token: "x".repeat(40), password: SANDI })).status, 400);
    assert.equal((await s.satu("SELECT COUNT(*) AS n FROM app_secrets")).n, 0);
    aktivitas = [kejadian("lama", "SSO_LOGIN", { context: "api" })];
    assert.equal((await admin.post("/api/admin/alarm", { aksi: "sambung-cloudflare", token: TOKEN_CF, password: SANDI })).status, 200);
    assert.ok(!(await s.satu("SELECT value_enc FROM app_secrets")).value_enc.includes(TOKEN_CF));
    const status = await admin.get("/api/admin/alarm");
    assert.equal(status.data.cloudflareTersambung, true);
    assert.ok(status.data.status.cloudflare.diterima && !status.teks.includes(TOKEN_CF));

    aktivitas = [
      kejadian("1", "Create Worker Deployment", { context: "api_token" }, { product: "workers" }),
      kejadian("2", "Raw D1 Database query", { context: "dash" }, { product: "d1" }),
      kejadian("3", undefined, { type: "system" }, { product: "dns" }),
    ];
    await cekCloudflare();
    await tunggu(0);

    aktivitas.push(kejadian("4", "SSO_LOGIN", { context: "api" }), kejadian("5", "Create Token", { context: "dash" }, { type: "tokens" }));
    riwayat = [{ id: "d1", alert_type: "dos_attack_l7" }];
    await cekCloudflare();
    await tunggu(2);
    await cekCloudflare();
    await tunggu(2);
    const [masuk, serangan] = pesan();
    assert.match(masuk.content, /Ada yang masuk ke Cloudflare[\s\S]*Masuk ke akun, lewat dashboard, IP 203\.0\.113\.9[\s\S]*Create Token/);
    assert.ok(!masuk.content.includes("rahasia"));
    assert.match(serangan.content, /DDoS/);
  });

  test("token yang dicabut dikabarkan sekali setelah 3 kali gagal", async () => {
    cloudflareMenolak = true;
    for (let i = 0; i < 2; i++) await cekCloudflare();
    await tunggu(0);
    for (let i = 0; i < 3; i++) await cekCloudflare();
    assert.match((await tunggu(1)).content, /Pemantauan Cloudflare putus/);
    const admin = await masukAdmin();
    assert.match((await admin.get("/api/admin/alarm")).data.status.cloudflare.galat, /Token Cloudflare ditolak/);
    assert.equal((await admin.post("/api/admin/alarm", { aksi: "putus-cloudflare", password: SANDI })).status, 200);
    assert.equal((await admin.get("/api/admin/alarm")).data.cloudflareTersambung, false);
  });

  test("masa berlaku token tampil, diingatkan sebelum habis, dan dikabarkan sekali sesudahnya", async () => {
    const admin = await masukAdmin();
    const sambung = async (sisaMs) => {
      masaToken = sisaMs === null ? {} : { expires_on: new Date(Date.now() + sisaMs).toISOString() };
      assert.equal((await admin.post("/api/admin/alarm", { aksi: "sambung-cloudflare", token: TOKEN_CF, password: SANDI })).status, 200);
      return (await admin.get("/api/admin/alarm")).data.status;
    };
    const HARI = 86_400_000;
    assert.equal((await sambung(null)).habisCloudflare, null);
    assert.equal((await sambung(365 * HARI)).habisCloudflare, Date.parse(masaToken.expires_on));
    const cekSebelum = cekMasa;
    await cekCloudflare();
    await tunggu(0);
    assert.equal(cekMasa, cekSebelum);

    await sambung(5 * HARI);
    await cekCloudflare();
    const ingat = await tunggu(1);
    assert.match(ingat.content, /^⚠️ \*\*Token Cloudflare habis dalam 5 hari/);
    assert.deepEqual(ingat.allowed_mentions, { parse: [] });

    await sambung(1500);
    assert.match((await tunggu(2)).content, /kurang dari 1 hari/);
    await jeda(1600);
    aktivitas = [kejadian("jeda", "Create Token", { context: "dash" }, { type: "tokens" })];
    for (let i = 0; i < 4; i++) await cekCloudflare();
    assert.match((await tunggu(3)).content, /^@here 🚨 \*\*Token Cloudflare sudah kedaluwarsa/);
    assert.match((await admin.get("/api/admin/alarm")).data.status.cloudflare.galat, /kedaluwarsa/);

    assert.equal((await sambung(365 * HARI)).cloudflare.galat, null);
    assert.match((await tunggu(4)).content, /Create Token/);
  });

  test("peringatan masa berlaku dicoba lagi kalau Discord sedang gagal", async () => {
    const admin = await masukAdmin();
    masaToken = { expires_on: new Date(Date.now() + 3 * 86_400_000).toISOString() };
    s.palsu["https://discord.com/"] = () => Response.json({}, { status: 500 });
    assert.equal((await admin.post("/api/admin/alarm", { aksi: "sambung-cloudflare", token: TOKEN_CF, password: SANDI })).status, 200);
    s.palsu["https://discord.com/"] = { id: "1" };
    s.keluar.length = 0;
    await cekCloudflare();
    assert.match((await tunggu(1)).content, /habis dalam 3 hari/);
    await cekCloudflare();
    await tunggu(1);
  });
});
