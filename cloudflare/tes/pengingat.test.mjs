import { describe, test, before } from "node:test";
import assert from "node:assert/strict";
import { createECDH, randomBytes, randomUUID } from "node:crypto";
import { Response } from "miniflare";
import { siapkanServer } from "./alat.mjs";

const kunci = () => {
  const pasangan = createECDH("prime256v1");
  pasangan.generateKeys();
  return { publik: pasangan.getPublicKey("base64url"), rahasia: pasangan.getPrivateKey("base64url") };
};
const vapid = kunci();
const s = siapkanServer({ VAPID_PUBLIC_KEY: vapid.publik, VAPID_PRIVATE_KEY: vapid.rahasia });
const TIAP_MENIT = "* * * * *";
const HARIAN = "0 3 * * *";
const TENGAH_MALAM = "1 17 * * *";
const JALUR = "/api/member/reminders";
const SENIN = "2027-03-01T03:00:00.000Z";
const RABU = "2027-03-10T03:00:00.000Z";

const matikan = (orang, jenis) => s.ubah("UPDATE users SET metadata_json = json_set(COALESCE(metadata_json, '{}'), ?, json('false')) WHERE id = ?", `$.prefs.notify.${jenis}`, orang.id);
const jalankan = async (cron, waktu, kali = 2) => {
  await s.jam(waktu);
  await Promise.all(Array.from({ length: kali }, () => s.cron(cron, new Date(waktu))));
};
const judul = async (orang) => (await s.notif(orang)).map((n) => n.title);

describe("pengingat buatan sendiri", () => {
  before(() => s.jam(RABU));

  test("isian diperiksa dan pengingat orang lain tidak tersentuh", async () => {
    const [orang, lain] = await Promise.all([s.member(), s.member()]);
    const dasar = { title: "Bayar kos", amount: 500_000, dueAt: "2027-03-11T02:00:00.000Z" };
    for (const salah of [{ title: " " }, { amount: -5 }, { dueAt: "besok" }, { dueAt: "2027-03-09T02:00:00.000Z" }, { dueAt: "+275760-01-01T00:00:00Z" }, { repeat: "harian" }]) {
      assert.equal((await orang.post(JALUR, { ...dasar, ...salah })).status, 400, JSON.stringify(salah));
    }
    const { status, data } = await orang.post(JALUR, dasar);
    assert.equal(status, 201);
    assert.deepEqual([(await lain.put(`${JALUR}/${data.id}`, { title: "Diambil" })).status, (await lain.hapus(`${JALUR}/${data.id}`)).status], [404, 404]);
    const [isi] = (await orang.get(JALUR)).data.items;
    assert.deepEqual([isi.title, isi.amount, isi.repeat, isi.active], ["Bayar kos", 500_000, "none", true]);
    assert.equal((await orang.hapus(`${JALUR}/${data.id}`)).status, 200);
    assert.deepEqual((await orang.get(JALUR)).data.items, []);
  });

  test("maksimal 50 pengingat", async () => {
    const orang = await s.member();
    for (let i = 0; i < 50; i++) await s.ubah("INSERT INTO reminders (id, user_id, title, due_at, created_at, updated_at) VALUES (?, ?, 'x', '2027-12-01T00:00:00.000Z', 'x', 'x')", randomUUID(), orang.id);
    assert.equal((await orang.post(JALUR, { title: "Ke-51", dueAt: "2027-03-11T02:00:00.000Z" })).status, 400);
  });

  test("terkirim sekali walau jadwal jalan dua kali, bulanan tanggal 31 tidak bergeser", async () => {
    const orang = await s.member();
    await orang.post(JALUR, { title: "Sekali", amount: 25_000, dueAt: "2027-03-31T02:00:00.000Z" });
    await orang.post(JALUR, { title: "Bulanan", dueAt: "2027-03-31T02:00:00.000Z", repeat: "monthly" });
    await jalankan(TIAP_MENIT, "2027-03-31T01:59:00.000Z");
    assert.deepEqual(await judul(orang), []);
    await jalankan(TIAP_MENIT, "2027-03-31T02:01:00.000Z");
    const kabar = await s.notif(orang);
    assert.deepEqual(kabar.map((n) => n.title).sort(), ["⏰ Bulanan", "⏰ Sekali"]);
    assert.equal(kabar.find((n) => n.title === "⏰ Sekali").url, "/input-cepat?teks=Sekali%2025000");
    const jadwal = async () => Object.fromEntries((await orang.get(JALUR)).data.items.map((i) => [i.title, [i.dueAt, i.active]]));
    assert.deepEqual(await jadwal(), { Bulanan: ["2027-04-30T02:00:00.000Z", true], Sekali: ["2027-03-31T02:00:00.000Z", false] });
    await jalankan(TIAP_MENIT, "2027-06-15T02:00:00.000Z");
    assert.deepEqual((await jadwal()).Bulanan, ["2027-06-30T02:00:00.000Z", true]);
    assert.equal((await judul(orang)).length, 3);
    await s.jam(RABU);
  });

  test("dijeda, dilanjutkan, dan dimatikan lewat pengaturan", async () => {
    const orang = await s.member();
    const { id } = (await orang.post(JALUR, { title: "Mingguan", dueAt: "2027-03-11T02:00:00.000Z", repeat: "weekly" })).data;
    await orang.put(`${JALUR}/${id}`, { active: false });
    await jalankan(TIAP_MENIT, "2027-03-20T02:00:00.000Z");
    assert.deepEqual(await judul(orang), []);
    await orang.put(`${JALUR}/${id}`, { active: true });
    assert.equal((await orang.get(JALUR)).data.items[0].dueAt, "2027-03-25T02:00:00.000Z");
    await matikan(orang, "reminders");
    await jalankan(TIAP_MENIT, "2027-03-25T02:00:30.000Z");
    assert.deepEqual(await judul(orang), []);
    assert.equal((await orang.get(JALUR)).data.items[0].dueAt, "2027-04-01T02:00:00.000Z");
    await s.jam(RABU);
  });
});

describe("pengingat otomatis", () => {
  test("tutup hari hanya di jamnya, sekali, dan tidak untuk yang sudah mencatat", async () => {
    const [orang, sudah, nonaktif] = await Promise.all([s.member(), s.member(), s.member({ status: "NONAKTIF" })]);
    for (const o of [orang, sudah, nonaktif]) await s.ubah(`UPDATE users SET metadata_json = '{"prefs":{"reminder":{"on":true,"time":"20:30"}}}' WHERE id = ?`, o.id);
    await s.catat(sudah, "pengeluaran", 1000, "Makan", "2027-03-10");
    await jalankan(TIAP_MENIT, "2027-03-10T13:00:00.000Z");
    assert.deepEqual(await judul(orang), []);
    await jalankan(TIAP_MENIT, "2027-03-10T13:30:00.000Z");
    await jalankan(TIAP_MENIT, "2027-03-10T13:40:00.000Z");
    assert.deepEqual([await judul(orang), await judul(sudah), await judul(nonaktif)], [["Waktunya tutup hari"], [], []]);
  });

  test("anggaran memberi kabar di 80% dan 100%, sekali per periode", async () => {
    const [orang, diam] = await Promise.all([s.member(), s.member()]);
    await matikan(diam, "budget");
    for (const o of [orang, diam]) {
      await s.ubah("INSERT INTO budgets (id, user_id, type, category, amount, period, created_at, updated_at) VALUES (?, ?, 'pengeluaran', 'Makan', 100000, 'monthly', 'x', 'x')", randomUUID(), o.id);
      await s.catat(o, "pengeluaran", 79_000, "Makan", "2027-03-05");
    }
    await s.catat(orang, "pengeluaran", 900_000, "Makan", "2027-02-20");
    const cek = () => jalankan(TIAP_MENIT, "2027-03-10T04:05:00.000Z");
    await cek();
    assert.deepEqual(await judul(orang), []);
    await s.catat(orang, "pengeluaran", 6_000, "Makan", "2027-03-06");
    await cek();
    await cek();
    assert.deepEqual(await judul(orang), ["⚠️ Anggaran Makan sudah 85%"]);
    for (const o of [orang, diam]) await s.catat(o, "pengeluaran", 50_000, "Makan", "2027-03-07");
    await cek();
    await cek();
    assert.deepEqual([await judul(orang), await judul(diam)], [["⚠️ Anggaran Makan sudah 85%", "🚨 Anggaran Makan sudah habis"], []]);
  });

  test("tagihan rutin, hutang, langganan, dan kartu diingatkan sesuai harinya", async () => {
    const [orang, diam] = await Promise.all([s.member(), s.member()]);
    for (const jenis of ["bills", "subscriptions"]) await matikan(diam, jenis);
    for (const o of [orang, diam]) {
      const akun = await s.rekening(o);
      await s.ubah("INSERT INTO recurring (id, user_id, name, type, category, account_id, amount, interval, next_date, created_at, updated_at) VALUES (?, ?, 'Internet', 'Pengeluaran', 'Tagihan', ?, 300000, 'Bulanan', '2027-03-13', 'x', 'x')", randomUUID(), o.id, akun);
      await s.ubah("INSERT INTO recurring (id, user_id, name, type, category, account_id, amount, interval, next_date, created_at, updated_at) VALUES (?, ?, 'Masih lama', 'Pengeluaran', 'Tagihan', ?, 300000, 'Bulanan', '2027-03-14', 'x', 'x')", randomUUID(), o.id, akun);
      const hutang = randomUUID();
      await s.catat(o, "debt", 1_000_000, "Hutang", "2027-01-01", { id: hutang, lender_name: "Budi", payment_status: "belum", payload_json: '{"due":{"date":"2027-03-11"}}' });
      await s.catat(o, "pengeluaran", 400_000, "Bayar Hutang", "2027-02-01", { related_type: "debt", related_id: hutang });
      await s.catat(o, "debt", 50_000, "Piutang", "2027-01-01", { lender_name: "Lunas", payment_status: "lunas", payload_json: '{"due":{"date":"2027-03-11"}}' });
      for (const [nama, cycle, anchor, status, coba] of [["Bulanan", "bulanan", "2027-01-11", "aktif", null], ["Tahunan lewat", "tahunan", "2026-04-11", "aktif", null], ["Coba", "bulanan", "2027-03-01", "coba", "2027-03-12"]]) {
        await s.ubah("INSERT INTO subscriptions (id, user_id, name, amount, cycle, anchor_date, status, trial_end, created_at, updated_at) VALUES (?, ?, ?, 54000, ?, ?, ?, ?, 'x', 'x')", randomUUID(), o.id, nama, cycle, anchor, status, coba);
      }
    }
    const kartu = randomUUID();
    await s.ubah("INSERT INTO accounts (id, user_id, name, type, balance, currency, payload_json, created_at, updated_at) VALUES (?, ?, 'Kartu Tes', 'Credit Card', -750000, 'IDR', '{\"statementDay\":25,\"dueDay\":13}', 'x', 'x')", kartu, orang.id);
    await s.catat(orang, "pengeluaran", 250_000, "Belanja", "2027-03-02", { account_id: kartu });
    await jalankan(HARIAN, RABU);
    await jalankan(HARIAN, RABU, 1);
    const isi = await s.notif(orang);
    const cari = (awal) => isi.filter((n) => n.title.startsWith(awal));
    assert.deepEqual(
      [cari("📅").map((n) => n.title), cari("⏰").map((n) => [n.title, n.body.includes("600.000")]), cari("💳").map((n) => n.title), cari("⏳").map((n) => n.title), cari("💸")],
      [["📅 Internet Rp 300.000 — 3 hari lagi (13/03)"], [["⏰ Hutang ke Budi jatuh tempo besok", true]], ["💳 Bulanan Rp 54.000 ditagih besok"], ["⏳ Masa coba Coba habis lusa"], []],
    );
    assert.deepEqual(cari("Tagihan Kartu Tes").map((n) => [n.title, n.body.includes("500.000")]), [["Tagihan Kartu Tes jatuh tempo 3 hari lagi", true]]);
    await jalankan(HARIAN, "2027-03-12T03:00:00.000Z");
    assert.equal((await judul(orang)).filter((j) => j === "Tagihan Kartu Tes jatuh tempo besok").length, 1);
    const { payload_json: setelan } = await s.satu("SELECT payload_json FROM accounts WHERE id = ?", kartu);
    assert.deepEqual([JSON.parse(setelan).statementDay, JSON.parse(setelan).dueDay], [25, 13]);
    assert.deepEqual(await judul(diam), []);
  });

  test("masa aktif diingatkan di H-3 dan H-1", async () => {
    const orang = await s.member({ plan: "PRO", paket: "PRO", habis: "2027-03-13T03:00:00.000Z" });
    await jalankan(HARIAN, RABU);
    await jalankan(HARIAN, "2027-03-11T03:00:00.000Z");
    await jalankan(HARIAN, "2027-03-12T03:00:00.000Z");
    assert.deepEqual(await judul(orang), ["⏳ Paket PRO kamu habis 3 hari lagi", "⏳ Paket PRO kamu habis besok"]);
  });

  test("batas lapor SPT dikabarkan sekali walau jadwal jalan dua kali", async () => {
    const orang = await s.member();
    const endpoint = "https://fcm.googleapis.com/fcm/send/tes-spt";
    s.palsu[endpoint] = () => new Response(null, { status: 201 });
    await s.ubah("INSERT INTO push_subscriptions (id, user_id, endpoint, p256dh, auth, created_at, updated_at) VALUES (?, ?, ?, ?, ?, 'x', 'x')", randomUUID(), orang.id, endpoint, kunci().publik, randomBytes(16).toString("base64url"));
    s.keluar.length = 0;
    const terkirim = () => s.keluar.filter((k) => k.url === endpoint).length;
    await jalankan(TENGAH_MALAM, "2027-03-18T17:01:00.000Z");
    assert.equal(terkirim(), 0);
    await jalankan(TENGAH_MALAM, "2027-03-19T17:01:00.000Z");
    await jalankan(TENGAH_MALAM, "2027-03-19T17:01:00.000Z", 1);
    assert.equal(terkirim(), 1);
    await s.ubah("DELETE FROM push_subscriptions WHERE user_id = ?", orang.id);
  });

  test("ringkasan kemarin, wawasan Senin, dan rekap bulanan", async () => {
    const [orang, diam] = await Promise.all([s.member(), s.member()]);
    for (const jenis of ["summary", "weekly", "monthly"]) await matikan(diam, jenis);
    for (const o of [orang, diam]) {
      await s.catat(o, "pemasukan", 5_000_000, "Gaji", "2027-02-01");
      await s.catat(o, "pengeluaran", 100_000, "Makan", "2027-02-18");
      await s.catat(o, "pengeluaran", 200_000, "Makan", "2027-02-28T05:00:00.000Z");
    }
    await jalankan(TENGAH_MALAM, "2027-02-28T17:01:00.000Z");
    await jalankan(TENGAH_MALAM, "2027-02-28T17:01:00.000Z", 1);
    assert.deepEqual((await s.notif(orang)).map((n) => [n.title, n.body]), [["Ringkasan Kemarin", "Pengeluaran Rp 200.000"]]);
    await jalankan(HARIAN, SENIN);
    const isi = (await s.notif(orang)).slice(1);
    assert.deepEqual(isi.map((n) => n.title).sort(), ["📊 Pengeluaran Makan naik 100% minggu ini", "🗓️ Rekap Februari"]);
    assert.match(isi.find((n) => n.title.includes("Rekap")).body, /Masuk Rp 5\.000\.000 · Keluar Rp 300\.000 · Terbesar: Makan/);
    assert.deepEqual(await judul(diam), []);
  });
});

describe("riwayat notifikasi", () => {
  test("dibaca, dihapus, dan dipulihkan hanya oleh pemiliknya", async () => {
    await s.jam(RABU);
    const [orang, lain] = await Promise.all([s.member(), s.member()]);
    const buat = async (waktu) => {
      const id = randomUUID();
      await s.ubah("INSERT INTO notifications (id, user_id, title, body, url, created_at) VALUES (?, ?, 'Halo', 'Isi', '/x', ?)", id, orang.id, waktu);
      return id;
    };
    const [satu] = [await buat(RABU), await buat("2027-03-09T03:00:00.000Z")];
    const N = "/api/member/notifications";
    const jumlah = async () => { const { items, unread } = (await orang.get(N)).data; return [items.length, unread]; };
    for (const aksi of [() => lain.post(`${N}/${satu}/read`), () => lain.hapus(`${N}/${satu}`), () => lain.post(`${N}/read-all`)]) await aksi();
    assert.deepEqual(await jumlah(), [2, 2]);
    await orang.post(`${N}/${satu}/read`);
    assert.deepEqual(await jumlah(), [2, 1]);
    await orang.hapus(`${N}/${satu}`);
    assert.deepEqual(await jumlah(), [1, 1]);
    await lain.post(`${N}/${satu}/restore`);
    assert.deepEqual(await jumlah(), [1, 1]);
    await orang.post(`${N}/${satu}/restore`);
    await orang.post(`${N}/read-all`);
    assert.deepEqual(await jumlah(), [2, 0]);
  });

  test("bersih-bersih harian hanya membuang yang sudah lama", async () => {
    const orang = await s.member();
    const isi = (hari) => new Date(Date.parse(RABU) - hari * 86_400_000).toISOString();
    for (const hari of [61, 59]) await s.ubah("INSERT INTO notifications (id, user_id, title, created_at) VALUES (?, ?, ?, ?)", randomUUID(), orang.id, `umur ${hari}`, isi(hari));
    const usulan = (status, hari) => s.ubah("INSERT INTO inbox_items (id, user_id, source, source_ref, status, title, created_at) VALUES (?, ?, 'notif', ?, ?, ?, ?)", randomUUID(), orang.id, randomUUID(), status, `${status} ${hari}`, isi(hari));
    await Promise.all([usulan("BARU", 200), usulan("DISIMPAN", 91), usulan("DIABAIKAN", 89)]);
    const sesi = (nama, hari) => s.ubah("INSERT INTO sessions (id, user_id, role, expires_at, created_at, last_seen_at) VALUES (?, ?, 'user', ?, 'x', 'x')", nama, orang.id, isi(hari));
    await Promise.all([sesi("basi", 8), sesi("baru-habis", 6)]);
    await jalankan(HARIAN, RABU, 1);
    assert.deepEqual(await judul(orang), ["umur 59"]);
    assert.deepEqual((await s.baris("SELECT title FROM inbox_items WHERE user_id = ? ORDER BY title", orang.id)).map((r) => r.title), ["BARU 200", "DIABAIKAN 89"]);
    assert.deepEqual((await s.baris("SELECT id FROM sessions WHERE user_id = ? AND id IN ('basi', 'baru-habis')", orang.id)).map((r) => r.id), ["baru-habis"]);
  });
});
