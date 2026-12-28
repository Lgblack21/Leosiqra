import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync, randomUUID } from "node:crypto";
import { SANDI, kodeOtp, siapkanServer } from "./alat.mjs";

const kunciFcm = generateKeyPairSync("rsa", { modulusLength: 2048, publicKeyEncoding: { type: "spki", format: "pem" }, privateKeyEncoding: { type: "pkcs8", format: "pem" } }).privateKey;
const s = siapkanServer({ FCM_SERVICE_ACCOUNT: JSON.stringify({ project_id: "tes", client_email: "tes@tes.id", private_key: kunciFcm }) });
s.palsu["https://fcm.googleapis.com/v1/"] = { name: "palsu" };
const HP = { "user-agent": "Mozilla/5.0 (Linux; Android 15) LeosiqraApp/android" };
const masuk = (orang, akun, tambahan = {}, header) => orang.post("/api/auth/login", { email: akun.email, password: SANDI, ...tambahan }, header);
const google = async (orang, email, jalur = "/api/auth/google") => {
  const mulai = await orang.get(jalur);
  assert.equal(mulai.status, 302, mulai.teks);
  const state = new URL(mulai.header.get("location")).searchParams.get("state");
  return orang.get(`/api/auth/google/callback?code=${encodeURIComponent(email)}&state=${state}`);
};
const tujuan = (jawaban) => decodeURIComponent(jawaban.header.get("location"));
const jumlahSesi = async (akun) => (await s.satu("SELECT COUNT(*) AS n FROM sessions WHERE user_id = ?", akun.id)).n;
const pasang2fa = async (orang) => {
  const mulai = await orang.patch("/api/member/2fa", { aksi: "mulai", currentPassword: SANDI });
  assert.equal(mulai.status, 200, mulai.teks);
  const code = await kodeOtp(mulai.data.secret);
  const aktif = await orang.patch("/api/member/2fa", { aksi: "aktifkan", setupToken: mulai.data.setupToken, code });
  assert.equal(aktif.status, 200, aktif.teks);
  return { rahasia: mulai.data.secret, pemulihan: aktif.data.recoveryCodes };
};

describe("masuk lewat Google", () => {
  test("email baru dibuatkan akun, email lama masuk ke akunnya", async () => {
    const email = `${randomUUID()}@tes.id`;
    const baru = s.pengunjung();
    assert.match(tujuan(await google(baru, email)), /\/dashboard$/);
    assert.equal((await baru.get("/api/auth/me")).data.user.email, email);
    await google(s.pengunjung(), email);
    assert.equal((await s.satu("SELECT COUNT(*) AS n FROM users WHERE email = ?", email)).n, 1);
  });

  test("state palsu dan akun nonaktif ditolak tanpa sesi", async () => {
    const akun = await s.buatAkun({ status: "NONAKTIF" });
    const orang = s.pengunjung();
    assert.match(tujuan(await google(orang, akun.email)), /dinonaktifkan/);
    await orang.get("/api/auth/google");
    assert.match(tujuan(await orang.get(`/api/auth/google/callback?code=${akun.email}&state=palsu`)), /tidak valid/);
    assert.equal(orang.kuki.leosiqra_session, undefined);
    assert.equal(await jumlahSesi(akun), 0);
  });

  test("akun dengan 2FA tetap diminta kode", async () => {
    const orang = await s.member();
    const { rahasia } = await pasang2fa(orang);
    const lain = s.pengunjung();
    assert.match(tujuan(await google(lain, orang.email)), /google2fa=1/);
    assert.equal(lain.kuki.leosiqra_session, undefined);
    assert.equal((await lain.post("/api/auth/google/2fa", { twoFactorToken: "abc" })).status, 401);
    assert.equal((await lain.post("/api/auth/google/2fa", { twoFactorToken: await kodeOtp(rahasia) })).status, 200);
    assert.equal((await lain.get("/api/member/profile")).status, 200);
  });
});

describe("pasang 2FA", () => {
  test("butuh sandi dan kode yang benar, kunci tersimpan terenkripsi", async () => {
    const orang = await s.member();
    assert.equal((await orang.patch("/api/member/2fa", { aksi: "mulai" })).status, 400);
    assert.equal((await orang.patch("/api/member/2fa", { aksi: "mulai", currentPassword: "SandiSalah#1" })).status, 401);
    const { rahasia } = await pasang2fa(orang);
    const { two_factor_secret: tersimpan } = await s.satu("SELECT two_factor_secret FROM users WHERE id = ?", orang.id);
    assert.ok(tersimpan.startsWith("enc1.") && !tersimpan.includes(rahasia));
  });

  test("kode pemulihan hanya berlaku sekali", async () => {
    const orang = await s.member();
    const { pemulihan } = await pasang2fa(orang);
    assert.equal(pemulihan.length, 8);
    assert.equal((await masuk(s.pengunjung(), orang, { twoFactorToken: pemulihan[0] })).status, 200);
    assert.equal((await masuk(s.pengunjung(), orang, { twoFactorToken: pemulihan[0] })).status, 401);
  });
});

describe("aplikasi HP", () => {
  const masukHp = async (akun) => {
    const hp = s.pengunjung();
    const jawaban = await masuk(hp, akun, {}, HP);
    assert.equal(jawaban.status, 200, jawaban.teks);
    return hp;
  };

  test("masuk di web disetujui dari HP dengan angka yang cocok", async () => {
    const akun = await s.buatAkun();
    const hp = await masukHp(akun);
    const web = s.pengunjung();
    const minta = await masuk(web, akun);
    assert.equal(minta.status, 202);
    assert.equal(minta.data.needsApproval, true);
    assert.equal((await web.get("/api/auth/persetujuan")).data.status, "menunggu");
    const { items } = (await hp.get("/api/member/persetujuan", HP)).data;
    assert.ok(items[0].pilihan.includes(minta.data.angka));
    assert.equal((await hp.post(`/api/member/persetujuan/${items[0].id}`, { angka: minta.data.angka, setuju: true }, HP)).data.status, "disetujui");
    assert.equal((await web.get("/api/auth/persetujuan")).status, 200);
    assert.equal((await web.get("/api/member/profile")).status, 200);
  });

  test("angka yang salah menolak permintaan masuk", async () => {
    const akun = await s.buatAkun();
    const hp = await masukHp(akun);
    const web = s.pengunjung();
    const { angka } = (await masuk(web, akun)).data;
    const { items } = (await hp.get("/api/member/persetujuan", HP)).data;
    const salah = items[0].pilihan.find((n) => n !== angka);
    assert.equal((await hp.post(`/api/member/persetujuan/${items[0].id}`, { angka: salah, setuju: true }, HP)).data.status, "ditolak");
    assert.equal((await web.get("/api/auth/persetujuan")).status, 403);
    assert.equal(web.kuki.leosiqra_session, undefined);
  });

  const pasangToken = async (hp) => {
    const token = `token-${randomUUID()}`;
    assert.equal((await hp.post("/api/member/native-push-token", { token, platform: "android" }, HP)).status, 200);
    return token;
  };
  const pushKe = (token) => s.keluar.filter((k) => k.url.startsWith("https://fcm.googleapis.com/v1/")).map((k) => JSON.parse(k.isi).message).filter((m) => m.token === token);

  test("permintaan masuk langsung dikirim ke HP, juga saat aplikasi terkunci", async () => {
    const akun = await s.buatAkun();
    const hp = await masukHp(akun);
    const token = await pasangToken(hp);
    await hp.get("/api/member/app-lock", HP);
    await hp.post("/api/member/app-lock/lock", {}, HP);
    assert.equal((await hp.get("/api/member/app-lock", HP)).data.adaPermintaan, false);
    assert.equal((await masuk(s.pengunjung(), akun)).data.needsApproval, true);
    const [kabar] = pushKe(token);
    assert.equal(kabar.android.notification.channel_id, "masuk");
    assert.equal(kabar.android.ttl, "300s");
    assert.equal((await hp.get("/api/member/persetujuan", HP)).status, 423);
    const kunci = (await hp.get("/api/member/app-lock", HP)).data;
    assert.equal(kunci.terkunci, true);
    assert.equal(kunci.adaPermintaan, true);
  });

  test("pindah HP mengabari dan mengeluarkan HP lama saat itu juga", async () => {
    const akun = await s.buatAkun();
    const lama = await masukHp(akun);
    const token = await pasangToken(lama);
    const baru = s.pengunjung();
    const minta = await masuk(baru, akun, {}, HP);
    assert.equal(minta.data.target, "app");
    const { items } = (await lama.get("/api/member/persetujuan", HP)).data;
    await lama.post(`/api/member/persetujuan/${items[0].id}`, { angka: minta.data.angka, setuju: true }, HP);
    assert.equal((await baru.get("/api/auth/persetujuan", HP)).status, 200);
    assert.deepEqual(pushKe(token).map((m) => m.notification.title), ["Ada yang mau memakai akunmu di HP lain", "Akunmu masuk di HP lain"]);
    const keluar = await lama.get("/api/member/persetujuan", HP);
    assert.equal(keluar.status, 401);
    assert.equal(keluar.data.code, "device_moved");
    assert.equal((await s.satu("SELECT COUNT(*) AS n FROM native_push_tokens WHERE token = ?", token)).n, 0);
    assert.equal((await baru.get("/api/member/profile", HP)).status, 200);
  });

  test("kunci aplikasi menutup data sampai sandi benar", async () => {
    const akun = await s.buatAkun();
    const hp = await masukHp(akun);
    assert.equal((await hp.get("/api/member/app-lock", HP)).data.aktif, true);
    assert.equal((await hp.get("/api/member/profile", HP)).status, 200);
    await hp.post("/api/member/app-lock/lock", {}, HP);
    assert.equal((await hp.get("/api/member/profile", HP)).status, 423);
    assert.equal((await hp.post("/api/member/app-lock/unlock", { password: "SandiSalah#1" }, HP)).status, 401);
    assert.equal((await hp.post("/api/member/app-lock/unlock", { password: SANDI }, HP)).status, 200);
    assert.equal((await hp.get("/api/member/profile", HP)).status, 200);
  });
});

describe("sesi terbatas dan daftar perangkat", () => {
  test("sesi Input Cepat hanya bisa mencatat", async () => {
    const orang = await s.member();
    const cepat = s.pengunjung();
    assert.equal((await masuk(cepat, orang, { scope: "input" })).status, 200);
    assert.equal((await cepat.get("/api/member/accounts")).status, 200);
    assert.equal((await cepat.get("/api/member/investments")).status, 403);
    assert.equal((await cepat.patch("/api/member/2fa", { aksi: "mulai", currentPassword: SANDI })).status, 403);
  });

  test("perangkat lain bisa dikeluarkan, tetapi bukan milik orang lain", async () => {
    const orang = await s.member();
    const kedua = await s.sesi(orang);
    const lain = await s.member();
    const id = kedua.kuki.leosiqra_session.split(".")[0];
    assert.equal((await orang.get("/api/member/sessions")).status, 200);
    await lain.hapus(`/api/member/sessions/${id}`);
    assert.equal((await kedua.get("/api/member/profile")).status, 200);
    assert.equal((await orang.hapus(`/api/member/sessions/${id}`)).status, 200);
    assert.equal((await kedua.get("/api/member/profile")).status, 401);
  });
});

describe("notifikasi", () => {
  test("langganan push tersimpan untuk pemiliknya dan harus lengkap", async () => {
    const orang = await s.member();
    const endpoint = `https://fcm.googleapis.com/fcm/send/${randomUUID()}`;
    const isi = { endpoint, keys: { p256dh: "B".repeat(87), auth: "A".repeat(22) } };
    const simpan = await orang.post("/api/member/push-subscription", isi);
    assert.ok(simpan.status < 300, simpan.teks);
    assert.equal((await s.satu("SELECT user_id FROM push_subscriptions WHERE endpoint = ?", endpoint)).user_id, orang.id);
    assert.equal((await orang.post("/api/member/push-subscription", { endpoint })).status, 400);
  });
});
