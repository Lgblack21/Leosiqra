import { beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import { createHmac, generateKeyPairSync, sign } from "node:crypto";
import { SANDI, siapkanServer } from "./alat.mjs";

const TOKEN_CF = "t".repeat(40);
const { publicKey, privateKey } = generateKeyPairSync("ed25519");
const s = siapkanServer({ DISCORD_PUBLIC_KEY: Buffer.from(publicKey.export({ format: "jwk" }).x, "base64url").toString("hex"), DISCORD_GUILD_ID: "111111", DISCORD_OWNER_IDS: "333333", DISCORD_BOT_TOKEN: "bot-dc", DISCORD_CHANNELS: JSON.stringify({ laporan: "10001", peringatan: "10002" }) });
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
const PIN = "482915";
const alarm = (admin, aksi, lain = {}) => admin.post("/api/admin/alarm", { aksi, ...lain });
const pintu = (admin, aksi, lain = {}) => admin.post("/api/admin/pin", { aksi, ...lain });
const masukAdmin = async () => {
  await s.ubah("DELETE FROM app_secrets WHERE id = 'alarm_pin'");
  const admin = await s.adminPin();
  await jeda(100);
  s.keluar.length = 0;
  return admin;
};
const sambungan = async (admin) => ({
  ...(await alarm(admin, "buka", { bagian: "github", pin: PIN })).data,
  ...(await alarm(admin, "buka", { bagian: "email", pin: PIN })).data,
});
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
    "https://discord.com/": { id: "1", owner_id: "222222" },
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
  test("hanya admin, dan kunci hanya keluar dengan PIN, satu bagian sekali buka", async () => {
    const orang = await s.member();
    assert.equal((await orang.get("/api/admin/alarm")).status, 403);
    for (const aksi of ["buka", "tes", "ganti-kunci-github"]) assert.equal((await alarm(orang, aksi, { pin: PIN })).status, 403);
    const admin = await masukAdmin();
    const { kunciGithub, alamatEmail } = await sambungan(admin);
    assert.match(kunciGithub, /^[0-9a-f]{64}$/);
    assert.match(alamatEmail, /^alarm-[0-9a-f]{20}@leosiqra\.com$/);
    assert.equal((await alarm(admin, "buka", { bagian: "github", password: SANDI })).status, 400);
    assert.equal((await alarm(admin, "buka", { bagian: "email", pin: PIN })).data.kunciGithub, undefined);
    const status = await admin.get("/api/admin/alarm");
    assert.equal(status.data.discord, true);
    for (const rahasia of [kunciGithub, alamatEmail, PIN, admin.email]) assert.ok(!status.teks.includes(rahasia));
  });

  test("PIN dikunci setelah 5 kali salah", async () => {
    const admin = await masukAdmin();
    for (let i = 0; i < 4; i++) assert.equal((await alarm(admin, "putus-cloudflare", { pin: "111222" })).status, 400);
    assert.equal((await alarm(admin, "buka", { pin: PIN })).status, 200);
    for (let i = 0; i < 4; i++) assert.equal((await alarm(admin, "buka", { pin: "111222" })).status, 400);
    await tunggu(0);
    assert.equal((await alarm(admin, "buka", { pin: "111222" })).status, 429);
    const { content, components } = await tunggu(1);
    assert.match(content, /PIN admin salah 5 kali/);
    assert.equal(components[0].components[0].custom_id, "p:kode");
    assert.equal((await alarm(admin, "buka", { pin: PIN })).status, 429);
  });

  test("PIN pertama butuh kode email yang benar, lalu web tidak bisa menggantinya", async () => {
    await s.ubah("DELETE FROM app_secrets WHERE id = 'alarm_pin'");
    const orang = await s.member();
    for (const aksi of ["simpan", "masuk"]) assert.equal((await pintu(orang, aksi, { pin: PIN })).status, 403);
    const admin = await s.admin();
    const info = await admin.get("/api/admin/pin");
    assert.ok(info.data.ada === false && !info.teks.includes(admin.email));
    assert.equal((await pintu(admin, "masuk", { pin: PIN })).status, 400);
    assert.equal((await pintu(admin, "kode")).status, 200);
    assert.equal((await pintu(admin, "kode")).status, 429);
    const kode = s.kodeDariEmail(admin.email);
    const salah = kode === "000001" ? "000002" : "000001";
    assert.equal((await pintu(admin, "simpan", { kode, pin: "123456" })).status, 400);
    assert.equal((await pintu(admin, "simpan", { kode: salah, pin: "284617" })).status, 400);
    const simpan = await pintu(admin, "simpan", { kode, pin: "284617" });
    assert.ok(simpan.status === 200 && simpan.data.tiket);
    assert.match((await tunggu(1)).content, /PIN admin baru dipasang/);
    assert.equal((await pintu(admin, "masuk", { pin: "284617" })).status, 200);
    for (const aksi of ["kode", "simpan"]) assert.equal((await pintu(admin, aksi, { kode, pin: "395728" })).status, 409);
    assert.ok(!(await s.satu("SELECT value_enc FROM app_secrets WHERE id = 'alarm_pin'")).value_enc.includes("284617"));
  });

  test("Pengaturan, AI, dan Alarm tertutup di server tanpa PIN, dan tiketnya terikat ke sesi, waktu, dan PIN", async () => {
    const admin = await masukAdmin();
    const lain = await s.admin();
    const TERKUNCI = [["get", "alarm"], ["post", "alarm"], ["get", "ai-status"], ["put", "ai-key"], ["hapus", "ai-key"], ["get", "settings"], ["get", "settings?ringkas=0"], ["put", "settings"], ["post", "debug/broadcast-notification"], ["post", "debug/enforce-username-unique"]];
    const tolak = async (orang) => {
      for (const [metode, jalur] of TERKUNCI) {
        const jawaban = await orang[metode](`/api/admin/${jalur}`);
        assert.deepEqual([jawaban.status, jawaban.data.code], [403, "pin_admin"], jalur);
      }
    };
    await tolak(lain);
    for (const jalur of ["alarm", "ai-status", "settings"]) assert.equal((await admin.get(`/api/admin/${jalur}`)).status, 200);
    lain.kepala["x-leosiqra-pin"] = admin.kepala["x-leosiqra-pin"];
    await tolak(lain);
    const [sampai, tanda] = admin.kepala["x-leosiqra-pin"].split(".");
    for (const tiket of [`${Number(sampai) + 1}.${tanda}`, `${sampai}.`, "x"]) assert.equal((await admin.get("/api/admin/alarm", { "x-leosiqra-pin": tiket })).status, 403);
    assert.deepEqual(Object.keys((await lain.get("/api/admin/settings?ringkas=1")).data.item), ["free_plan_days"]);
    for (const jalur of ["users", "payments", "logs"]) assert.equal((await lain.get(`/api/admin/${jalur}`)).status, 200);

    await s.jam(new Date(Date.now() + 31 * 60_000).toISOString());
    assert.equal((await admin.get("/api/admin/alarm")).status, 403);
    await s.jam(null);
    assert.equal((await admin.get("/api/admin/alarm")).status, 200);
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

  test("kunci webhook yang diganti langsung mematikan kunci lama", async () => {
    const admin = await masukAdmin();
    const { kunciGithub: lama } = await sambungan(admin);
    assert.equal((await kirim(lama, "ping", {})).status, 200);
    assert.ok((await admin.get("/api/admin/alarm")).data.status.github.diterima);
    const { kunciGithub: baru } = (await alarm(admin, "ganti-kunci-github", { pin: PIN })).data;
    assert.match(baru, /^[0-9a-f]{64}$/);
    assert.notEqual(baru, lama);
    assert.equal((await admin.get("/api/admin/alarm")).data.status.github.diterima, null);
    assert.equal((await kirim(lama, "ping", {})).status, 401);
    assert.equal((await kirim(baru, "ping", {})).status, 200);
    assert.equal((await alarm(admin, "buka", { bagian: "github", pin: PIN })).data.kunciGithub, baru);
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
    assert.equal((await admin.post("/api/admin/alarm", { aksi: "sambung-cloudflare", token: "x".repeat(40), pin: PIN })).status, 400);
    assert.equal((await s.satu("SELECT COUNT(*) AS n FROM app_secrets WHERE id = 'alarm_cloudflare'")).n, 0);
    aktivitas = [kejadian("lama", "SSO_LOGIN", { context: "api" })];
    assert.equal((await admin.post("/api/admin/alarm", { aksi: "sambung-cloudflare", token: TOKEN_CF, pin: PIN })).status, 200);
    assert.ok(!(await s.satu("SELECT value_enc FROM app_secrets WHERE id = 'alarm_cloudflare'")).value_enc.includes(TOKEN_CF));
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
    assert.equal((await admin.post("/api/admin/alarm", { aksi: "putus-cloudflare", pin: PIN })).status, 200);
    assert.equal((await admin.get("/api/admin/alarm")).data.cloudflareTersambung, false);
  });

  test("masa berlaku token tampil, diingatkan sebelum habis, dan dikabarkan sekali sesudahnya", async () => {
    const admin = await masukAdmin();
    const sambung = async (sisaMs) => {
      masaToken = sisaMs === null ? {} : { expires_on: new Date(Date.now() + sisaMs).toISOString() };
      assert.equal((await admin.post("/api/admin/alarm", { aksi: "sambung-cloudflare", token: TOKEN_CF, pin: PIN })).status, 200);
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
    assert.equal((await admin.post("/api/admin/alarm", { aksi: "sambung-cloudflare", token: TOKEN_CF, pin: PIN })).status, 200);
    s.palsu["https://discord.com/"] = { id: "1", owner_id: "222222" };
    s.keluar.length = 0;
    await cekCloudflare();
    assert.match((await tunggu(1)).content, /habis dalam 3 hari/);
    await cekCloudflare();
    await tunggu(1);
  });
});

describe("ganti PIN dari Discord", () => {
  const tekan = async (type, custom_id, isian = {}, { uid = "222222", server = "111111" } = {}) => {
    const components = Object.entries(isian).map(([id, value]) => ({ type: 1, components: [{ type: 4, custom_id: id, value }] }));
    const badan = Buffer.from(JSON.stringify({ type, guild_id: server, channel_id: "10002", member: { permissions: "8", user: { id: uid } }, data: { custom_id, components } }));
    const jawaban = await s.pengunjung().post("/api/promo/discord-interactions", new Uint8Array(badan), {
      "content-type": "application/json",
      "x-signature-timestamp": "1700000000",
      "x-signature-ed25519": sign(null, Buffer.concat([Buffer.from("1700000000"), badan]), privateKey).toString("hex"),
    });
    return jawaban.data;
  };

  test("hanya pemilik server, dengan kode email, dan jawabannya tidak terlihat orang lain", async () => {
    const admin = await masukAdmin();
    for (const pilihan of [{ uid: "999999" }, { uid: "333333" }, { server: "555555" }]) {
      for (const [jenis, id] of [[3, "p:kode"], [3, "p:isi"], [5, "p:simpan"]]) assert.equal((await tekan(jenis, id, {}, pilihan)).type, 4);
    }
    assert.equal(s.emailUntuk(admin.email), undefined);

    const kirim = await tekan(3, "p:kode");
    assert.equal(kirim.data.flags, 64);
    assert.equal(kirim.data.components[0].components[0].custom_id, "p:isi");
    assert.ok(!kirim.data.content.includes(admin.email));
    const kode = s.kodeDariEmail(admin.email);
    assert.ok(!JSON.stringify(kirim).includes(kode));
    const jendela = await tekan(3, "p:isi");
    assert.equal(jendela.type, 9);
    assert.equal(jendela.data.components.length, 3);

    const baru = "739164";
    const salah = kode === "000001" ? "000002" : "000001";
    assert.match((await tekan(5, "p:simpan", { kode, pin: baru, ulang: "111222" })).data.content, /belum sama/);
    assert.match((await tekan(5, "p:simpan", { kode: salah, pin: baru, ulang: baru })).data.content, /Kode salah/);
    assert.equal((await alarm(admin, "buka", { pin: PIN })).status, 200);
    for (let i = 0; i < 5; i++) await alarm(admin, "buka", { pin: "111222" });
    const berhasil = await tekan(5, "p:simpan", { kode, pin: baru, ulang: baru });
    assert.match(berhasil.data.content, /PIN baru sudah dipakai/);
    assert.ok(berhasil.data.flags === 64 && !JSON.stringify(berhasil).includes(baru));
    assert.equal((await admin.get("/api/admin/alarm")).status, 403);
    assert.equal((await s.masukPin(admin)).status, 400);
    assert.equal((await s.masukPin(admin, baru)).status, 200);
    assert.equal((await alarm(admin, "buka", { pin: baru })).status, 200);
    assert.match((await tekan(5, "p:simpan", { kode, pin: PIN, ulang: PIN })).data.content, /Kode salah/);
    assert.ok(!JSON.stringify(pesan()).includes(baru) && !JSON.stringify(pesan()).includes(kode));
  });

  test("lima tebakan kode email menghanguskan kodenya", async () => {
    const admin = await masukAdmin();
    await tekan(3, "p:kode");
    const kode = s.kodeDariEmail(admin.email);
    const salah = kode === "000001" ? "000002" : "000001";
    for (const k of [salah, salah, salah, salah, salah, kode]) assert.match((await tekan(5, "p:simpan", { kode: k, pin: "284617", ulang: "284617" })).data.content, /Kode salah/);
    assert.equal((await alarm(admin, "buka", { pin: PIN })).status, 200);
  });
});
