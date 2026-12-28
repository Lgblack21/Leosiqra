import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { generateSecret } from "otplib";
import { SANDI, kodeOtp, siapkanServer, sisaHari } from "./alat.mjs";

const s = siapkanServer();
const masuk = (orang, akun, tambahan = {}) => orang.post("/api/auth/login", { email: akun.email, password: SANDI, ...tambahan });
const pernahMasuk = async (akun) => {
  const orang = s.pengunjung();
  const tunda = await masuk(orang, akun);
  assert.equal(tunda.status, 202);
  const selesai = await orang.post("/api/auth/kode", { code: kodeDariEmail(akun.email) });
  assert.equal(selesai.status, 200, selesai.teks);
  return orang;
};
const emailUntuk = (alamat) => s.keluar.filter((k) => k.url.startsWith("https://api.resend.com/") && k.isi.includes(alamat)).at(-1);
const kodeDariEmail = (alamat) => {
  const kode = /\b\d{6}\b/.exec(JSON.parse(emailUntuk(alamat).isi).text);
  assert.ok(kode, "email berisi kode 6 angka");
  return kode[0];
};

describe("daftar akun", () => {
  test("akun baru langsung masuk dan dapat masa coba", async () => {
    const orang = s.pengunjung();
    const email = `${randomUUID()}@tes.id`;
    const jawaban = await orang.post("/api/auth/register", { name: "Baru", email: email.toUpperCase(), password: SANDI });
    assert.equal(jawaban.status, 201);
    const akun = await s.satu("SELECT email, plan, status, role, password_hash, expired_at FROM users WHERE email = ?", email);
    assert.equal(akun.plan, "FREE");
    assert.equal(akun.status, "AKTIF");
    assert.equal(akun.role, "user");
    assert.ok(!akun.password_hash.includes(SANDI));
    assert.ok(sisaHari(akun.expired_at) > 6.9 && sisaHari(akun.expired_at) <= 7);
    assert.equal((await orang.get("/api/member/profile")).status, 200);
  });

  test("email yang sudah terdaftar ditolak dan sandinya tidak berubah", async () => {
    const akun = await s.buatAkun();
    const sebelum = await s.satu("SELECT password_hash FROM users WHERE id = ?", akun.id);
    const jawaban = await s.pengunjung().post("/api/auth/register", { name: "Penyusup", email: akun.email, password: "SandiLain#1" });
    assert.equal(jawaban.status, 409);
    assert.deepEqual(await s.satu("SELECT password_hash FROM users WHERE id = ?", akun.id), sebelum);
  });

  test("data tidak lengkap, sandi pendek, dan email salah ditolak", async () => {
    for (const isi of [
      { name: "A", email: "a@tes.id" },
      { name: "A", email: "a@tes.id", password: "pendek" },
      { name: "A", email: "bukan-email", password: SANDI },
    ]) {
      assert.equal((await s.pengunjung().post("/api/auth/register", isi)).status, 400);
    }
  });

  test("tidak bisa mendaftar sebagai admin atau PRO", async () => {
    const email = `${randomUUID()}@tes.id`;
    await s.pengunjung().post("/api/auth/register", { name: "A", email, password: SANDI, role: "admin", plan: "PRO" });
    assert.deepEqual(await s.satu("SELECT role, plan FROM users WHERE email = ?", email), { role: "user", plan: "FREE" });
  });
});

describe("masuk", () => {
  test("perangkat baru diminta kode email, lalu perangkat itu dikenali", async () => {
    const akun = await s.buatAkun();
    const orang = s.pengunjung();
    const tunda = await masuk(orang, akun);
    assert.equal(tunda.status, 202);
    assert.equal(tunda.data.needsEmailCode, true);
    assert.equal(orang.kuki.leosiqra_session, undefined);
    assert.equal((await orang.get("/api/member/profile")).status, 401);

    const kode = kodeDariEmail(akun.email);
    const salah = String((Number(kode) + 1) % 1_000_000).padStart(6, "0");
    assert.equal((await orang.post("/api/auth/kode", { code: salah })).status, 401);
    assert.equal((await orang.post("/api/auth/kode", { code: kode })).status, 200);
    assert.equal((await orang.get("/api/member/profile")).status, 200);

    await orang.post("/api/auth/logout");
    const lagi = await masuk(orang, akun);
    assert.equal(lagi.status, 200);
    assert.equal(lagi.data.user.id, akun.id);
  });

  test("sandi salah dan email tidak terdaftar menjawab pesan yang sama", async () => {
    const akun = await s.buatAkun();
    const salah = await masuk(s.pengunjung(), akun, { password: "SandiSalah#1" });
    const takAda = await masuk(s.pengunjung(), { email: "tidak-ada@tes.id" });
    assert.equal(salah.status, 401);
    assert.equal(takAda.status, 401);
    assert.equal(salah.data.error, takAda.data.error);
    assert.equal((await s.satu("SELECT COUNT(*) AS n FROM sessions WHERE user_id = ?", akun.id)).n, 0);
  });

  test("percobaan beruntun dari satu alamat dibatasi", async () => {
    const orang = s.pengunjung();
    const status = [];
    for (let i = 0; i < 12; i++) status.push((await masuk(orang, { email: `coba-${i}@tes.id` })).status);
    assert.equal(status[0], 401);
    assert.ok(status.includes(429), status.join());
  });

  test("akun nonaktif tidak bisa masuk dan sesi lamanya mati", async () => {
    const akun = await s.buatAkun();
    const lama = await s.sesi(akun);
    assert.equal((await lama.get("/api/member/profile")).status, 200);
    await s.ubah("UPDATE users SET status = 'NONAKTIF' WHERE id = ?", akun.id);
    assert.equal((await masuk(s.pengunjung(), akun)).status, 403);
    assert.equal((await lama.get("/api/member/profile")).status, 401);
    assert.equal((await s.satu("SELECT COUNT(*) AS n FROM sessions WHERE user_id = ?", akun.id)).n, 0);
  });

  test("akun dengan 2FA butuh kode yang benar", async () => {
    const rahasia = generateSecret();
    const akun = await s.buatAkun({ rahasia2fa: rahasia });
    const orang = s.pengunjung();
    const diminta = await masuk(orang, akun);
    assert.equal(diminta.status, 202);
    assert.equal(diminta.data.needsTwoFactor, true);
    const kode = kodeOtp(rahasia);
    const salah = String((Number(kode) + 1) % 1_000_000).padStart(6, "0");
    assert.equal((await masuk(orang, akun, { twoFactorToken: salah })).status, 401);
    assert.equal(orang.kuki.leosiqra_session, undefined);
    assert.equal((await masuk(orang, akun, { twoFactorToken: kodeOtp(rahasia) })).status, 200);
  });
});

describe("sesi", () => {
  test("keluar mematikan sesi di server", async () => {
    const orang = await s.member();
    const salinan = s.pengunjung({ ...orang.kuki });
    assert.equal((await salinan.get("/api/member/profile")).status, 200);
    assert.equal((await orang.post("/api/auth/logout")).status, 200);
    assert.equal((await salinan.get("/api/member/profile")).status, 401);
  });

  test("cookie yang diubah atau kedaluwarsa ditolak", async () => {
    const orang = await s.member();
    const [id, tanda] = orang.kuki.leosiqra_session.split(".");
    assert.equal((await s.pengunjung({ leosiqra_session: `${id}.${"A".repeat(tanda.length)}` }).get("/api/member/profile")).status, 401);
    assert.equal((await s.pengunjung({ leosiqra_session: id }).get("/api/member/profile")).status, 401);
    await s.ubah("UPDATE sessions SET expires_at = '2020-01-01T00:00:00.000Z' WHERE user_id = ?", orang.id);
    assert.equal((await orang.get("/api/member/profile")).status, 401);
  });
});

describe("lupa sandi", () => {
  test("link dari email mengganti sandi sekali saja dan mengeluarkan semua perangkat", async () => {
    const akun = await s.buatAkun();
    const perangkat = await pernahMasuk(akun);
    const orang = s.pengunjung();
    assert.equal((await orang.post("/api/auth/password/forgot", { email: akun.email })).status, 200);
    const token = decodeURIComponent(/reset-password\?token=([^\s"&\\]+)/.exec(emailUntuk(akun.email).isi)[1]);
    assert.equal((await orang.post("/api/auth/password/reset", { token, password: "SandiBaru#456" })).status, 200);
    assert.equal((await orang.post("/api/auth/password/reset", { token, password: "SandiKedua#789" })).status, 400);
    assert.equal((await perangkat.get("/api/member/profile")).status, 401);
    assert.equal((await masuk(perangkat, akun)).status, 401);
    assert.equal((await masuk(perangkat, akun, { password: "SandiBaru#456" })).status, 200);
  });

  test("email yang tidak terdaftar menjawab sama tanpa mengirim apa pun", async () => {
    const akun = await s.buatAkun();
    const ada = await s.pengunjung().post("/api/auth/password/forgot", { email: akun.email });
    const jumlah = s.keluar.length;
    const takAda = await s.pengunjung().post("/api/auth/password/forgot", { email: "tidak-ada@tes.id" });
    assert.deepEqual([takAda.status, takAda.data], [ada.status, ada.data]);
    assert.equal(s.keluar.length, jumlah);
  });
});
