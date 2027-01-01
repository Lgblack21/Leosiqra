import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { build } from "esbuild";
import { fileURLToPath } from "node:url";
import { FOTO, SANDI, hariIni, siapkanServer } from "./alat.mjs";

const s = siapkanServer();
const ref = () => ({ request_id: randomUUID() });
const jadwal = (jumlah, mulai = 1, jarak = 1) => Array.from({ length: jumlah }, (_, i) => hariIni(mulai + i * jarak));

const siapkan = async (saldo) => {
  const orang = await s.member({ plan: "PRO", paket: "PRO", habis: "2099-01-01T00:00:00.000Z" });
  const toko = await s.usaha(orang, { jenis: "pinjaman", saldo });
  const jalur = `${toko.jalur}/pinjaman`;
  const anggota = async (nama = "Ani") => {
    const { data } = await orang.post(`${jalur}/peminjam`, { name: nama, wa: "081234567890", address: "Jalan Tes 1" });
    await orang.put(`${jalur}/peminjam/${data.id}/foto`, { imageBase64: FOTO });
    await orang.put(`${jalur}/peminjam/${data.id}/ktp`, { imageBase64: FOTO });
    const daftar = await orang.post(`${jalur}/peminjam/${data.id}/daftar`, { consent: true });
    assert.equal(daftar.status, 201, daftar.teks);
    return data.id;
  };
  const pinjam = (borrower_id, isi = {}) =>
    orang.post(`${jalur}/loans`, {
      borrower_id, principal: 500_000, admin_fee: 50_000, installment: 60_000, count: 10, frequency: "harian", due_dates: jadwal(10), ...ref(), ...isi,
    });
  const bayar = (id, amount, isi = {}) => orang.post(`${jalur}/loans/${id}/pay`, { amount, ...ref(), ...isi });
  const lihat = async (id) => (await orang.get(jalur)).data.loans.find((l) => l.id === id);
  return { orang, toko, jalur, anggota, pinjam, bayar, lihat, kas: () => s.saldoKas(toko.kas) };
};

const dibuat = async (janji) => {
  const jawaban = await janji;
  assert.equal(jawaban.status, 201, jawaban.teks);
  return jawaban.data;
};

describe("mencairkan pinjaman", () => {
  test("admin dan simpanan dipotong dari uang yang diserahkan", async () => {
    const p = await siapkan();
    const ani = await p.anggota();
    const { id, handed } = await dibuat(p.pinjam(ani, { savings: 20_000 }));
    assert.equal(handed, 430_000);
    assert.equal(await p.kas(), 570_000);
    const pinjaman = await p.lihat(id);
    assert.deepEqual([pinjaman.principal, pinjaman.total, pinjaman.paid, pinjaman.savings, pinjaman.status], [500_000, 600_000, 0, 20_000, "aktif"]);
  });

  test("admin yang dibayar terpisah masuk kas sebagai catatan sendiri", async () => {
    const p = await siapkan();
    const { handed } = await dibuat(p.pinjam(await p.anggota(), { admin_mode: "terpisah" }));
    assert.equal(handed, 500_000);
    assert.equal(await p.kas(), 550_000);
  });

  test("total kembali boleh diisi sendiri selama cocok dengan angsurannya", async () => {
    const p = await siapkan();
    const ani = await p.anggota();
    const isi = { principal: 1_000_000, admin_fee: 0, installment: 366_667, count: 3, due_dates: jadwal(3, 30, 30), frequency: "bulanan" };
    assert.equal((await p.pinjam(ani, { ...isi, total: 1_200_000 })).status, 400);
    assert.equal((await p.pinjam(ani, { ...isi, total: 733_334 })).status, 400);
    const { id } = await dibuat(p.pinjam(ani, { ...isi, total: 1_100_000 }));
    assert.equal((await p.lihat(id)).total, 1_100_000);
  });

  test("kiriman bersamaan hanya cair sekali dan satu orang satu pinjaman aktif", async () => {
    const p = await siapkan(5_000_000);
    const ani = await p.anggota();
    const jawaban = await Promise.all([p.pinjam(ani), p.pinjam(ani), p.pinjam(ani)]);
    assert.deepEqual(jawaban.map((j) => j.status).sort(), [201, 409, 409]);
    assert.equal(await p.kas(), 4_550_000);
  });

  test("ditolak kalau kas kurang, belum jadi anggota, jadwal salah, atau bukan PRO", async () => {
    const p = await siapkan(100_000);
    const ani = await p.anggota();
    assert.equal((await p.pinjam(ani)).data.code, "kas_kurang");
    assert.equal((await p.pinjam(ani, { due_dates: jadwal(9) })).status, 400);
    assert.equal((await p.pinjam(ani, { due_dates: [...jadwal(9), hariIni(1)] })).status, 400);
    assert.equal((await p.pinjam(ani, { installment: 40_000 })).status, 400);
    const { data } = await p.orang.post(`${p.jalur}/peminjam`, { name: "Budi" });
    assert.equal((await p.pinjam(data.id)).data.code, "not_member");
    await s.ubah("UPDATE users SET plan = 'FREE', metadata_json = '{}' WHERE id = ?", p.orang.id);
    assert.equal((await p.pinjam(ani)).status, 403);
    assert.equal(await p.kas(), 100_000);
  });
});

describe("angsuran", () => {
  test("mengurangi sisa, tidak bisa lebih, dan lunas otomatis", async () => {
    const p = await siapkan();
    const { id } = await dibuat(p.pinjam(await p.anggota()));
    assert.equal((await dibuat(p.bayar(id, 60_000))).lunas, false);
    assert.equal((await p.lihat(id)).paid, 60_000);
    assert.equal((await p.bayar(id, 540_001)).status, 409);
    assert.equal((await dibuat(p.bayar(id, 540_000))).lunas, true);
    assert.equal(await p.kas(), 1_150_000);
    assert.equal((await p.lihat(id)).status, "lunas");
    assert.equal((await p.bayar(id, 1)).status, 409);
  });

  test("kiriman ganda dan bersamaan tidak menagih dua kali", async () => {
    const p = await siapkan();
    const { id } = await dibuat(p.pinjam(await p.anggota()));
    const sama = ref();
    assert.deepEqual((await Promise.all([p.bayar(id, 60_000, sama), p.bayar(id, 60_000, sama)])).map((j) => j.status).sort(), [201, 409]);
    assert.deepEqual((await Promise.all([p.bayar(id, 540_000), p.bayar(id, 540_000)])).map((j) => j.status).sort(), [201, 409]);
    assert.equal(await p.kas(), 1_150_000);
  });

  test("potongan pelunasan maksimal sebesar jasa dan kembali saat angsurannya dihapus", async () => {
    const p = await siapkan();
    const { id } = await dibuat(p.pinjam(await p.anggota()));
    assert.equal((await p.bayar(id, 499_999, { settle: true, discount: 100_001 })).status, 409);
    assert.equal((await p.bayar(id, 500_000, { settle: true, discount: 50_000 })).status, 409);
    const lunas = await dibuat(p.bayar(id, 520_000, { settle: true, discount: 80_000 }));
    assert.equal(lunas.lunas, true);
    let pinjaman = await p.lihat(id);
    assert.deepEqual([pinjaman.total, pinjaman.discount, pinjaman.paid], [520_000, 80_000, 520_000]);
    assert.equal(await p.kas(), 1_070_000);
    assert.equal((await p.orang.hapus(`${p.toko.jalur}/entries/${lunas.id}`)).status, 200);
    pinjaman = await p.lihat(id);
    assert.deepEqual([pinjaman.total, pinjaman.discount, pinjaman.paid, pinjaman.status], [600_000, 0, 0, "aktif"]);
    assert.equal(await p.kas(), 550_000);
  });

  test("hapus pinjaman ditolak selama ada angsuran, lalu kas kembali penuh", async () => {
    const p = await siapkan();
    const { id } = await dibuat(p.pinjam(await p.anggota(), { admin_mode: "terpisah", savings: 10_000 }));
    const angsuran = await dibuat(p.bayar(id, 60_000));
    assert.equal((await p.orang.hapus(`${p.jalur}/loans/${id}`)).status, 409);
    await p.orang.hapus(`${p.toko.jalur}/entries/${angsuran.id}`);
    assert.equal((await p.orang.hapus(`${p.jalur}/loans/${id}`)).status, 200);
    assert.equal(await p.kas(), 1_000_000);
    assert.equal(await p.lihat(id), undefined);
  });
});

describe("simpanan anggota", () => {
  test("yang dikunci baru bisa diambil setelah lunas", async () => {
    const p = await siapkan();
    const ani = await p.anggota();
    const { id } = await dibuat(p.pinjam(ani, { savings: 50_000, savings_policy: "lunas" }));
    const tarik = (amount) => p.orang.post(`${p.jalur}/peminjam/${ani}/tarik`, { amount, ...ref() });
    assert.equal((await tarik(1)).status, 409);
    await dibuat(p.bayar(id, 600_000));
    assert.equal((await tarik(50_001)).status, 409);
    const sebelum = await p.kas();
    await dibuat(tarik(50_000));
    assert.equal(await p.kas(), sebelum - 50_000);
    assert.equal((await tarik(1)).status, 409);
  });

  test("dipakai bayar angsuran tanpa menggerakkan kas", async () => {
    const p = await siapkan();
    const { id } = await dibuat(p.pinjam(await p.anggota(), { savings: 50_000 }));
    const sebelum = await p.kas();
    assert.equal((await p.bayar(id, 50_001, { from_savings: true })).status, 409);
    await dibuat(p.bayar(id, 50_000, { from_savings: true }));
    assert.equal(await p.kas(), sebelum);
    const { loans, borrowers } = (await p.orang.get(p.jalur)).data;
    assert.deepEqual([loans[0].paid, loans[0].savings_used, borrowers[0].savings], [50_000, 50_000, 0]);
  });
});

describe("bunga, jadwal, dan denda", () => {
  const bulanan = { principal: 600_000, admin_fee: 0, installment: 220_000, count: 3, frequency: "bulanan" };

  test("bayar bunga memundurkan jadwal sebulan tanpa mengurangi sisa, dan bisa dibatalkan", async () => {
    const p = await siapkan();
    const due_dates = ["2026-01-31", "2026-02-28", "2026-03-31"];
    const { id } = await dibuat(p.pinjam(await p.anggota(), { ...bulanan, date: "2026-01-01", due_dates }));
    const bunga = await dibuat(p.orang.post(`${p.jalur}/loans/${id}/bunga`, { amount: 60_000, admin: 5_000, ...ref() }));
    assert.equal(bunga.nextDue, "2026-02-28");
    let pinjaman = await p.lihat(id);
    assert.deepEqual(JSON.parse(pinjaman.due_dates_json), ["2026-02-28", "2026-03-28", "2026-04-30"]);
    assert.equal(pinjaman.paid, 0);
    assert.equal(await p.kas(), 465_000);
    assert.equal((await p.orang.hapus(`${p.jalur}/loans/${id}/bunga/${bunga.id}`)).status, 200);
    pinjaman = await p.lihat(id);
    assert.deepEqual(JSON.parse(pinjaman.due_dates_json), due_dates);
    assert.equal(await p.kas(), 400_000);
  });

  test("geser jadwal menjaga tanggal yang sudah dibayar", async () => {
    const p = await siapkan();
    const { id } = await dibuat(p.pinjam(await p.anggota()));
    await dibuat(p.bayar(id, 120_000));
    const lama = jadwal(10);
    const geser = (due_dates, isi = {}) => p.orang.put(`${p.jalur}/loans/${id}/jadwal`, { due_dates, ...isi });
    assert.equal((await geser(jadwal(10, 2))).status, 400);
    const baru = [...lama.slice(0, 2), ...jadwal(8, 4)];
    assert.equal((await geser(baru, { expected_paid: 60_000 })).status, 409);
    assert.equal((await geser(baru, { expected_paid: 120_000 })).data.kept, 2);
    assert.deepEqual(JSON.parse((await p.lihat(id)).due_dates_json), baru);
  });

  test("denda hanya kalau dinyalakan dan pinjamannya telat, di luar sisa pinjaman", async () => {
    const p = await siapkan();
    const { id } = await dibuat(p.pinjam(await p.anggota(), { date: hariIni(-5), due_dates: jadwal(10, -4) }));
    assert.equal((await p.bayar(id, 60_000, { denda: 5_000 })).status, 409);
    const { data } = await p.orang.put(`${p.jalur}/denda`, { on: true, satuan: "rp", nilai: 5_000, per: "hari", toleransi: 1, maks: 0 });
    assert.deepEqual([data.denda.on, data.denda.nilai, data.denda.toleransi], [true, 5_000, 1]);
    const sebelum = await p.kas();
    const angsuran = await dibuat(p.bayar(id, 60_000, { denda: 5_000 }));
    assert.equal(await p.kas(), sebelum + 65_000);
    const { loans, dendas } = (await p.orang.get(p.jalur)).data;
    assert.equal(loans[0].paid, 60_000);
    assert.deepEqual(JSON.parse(dendas[0].dues), jadwal(3, -4));
    await p.orang.hapus(`${p.toko.jalur}/entries/${angsuran.id}`);
    assert.equal(await p.kas(), sebelum);
  });

  test("laporan memisahkan yang dibayar sebelum dan di dalam rentang", async () => {
    const p = await siapkan();
    const { id } = await dibuat(p.pinjam(await p.anggota(), { date: hariIni(-20), due_dates: jadwal(10, -19) }));
    await dibuat(p.bayar(id, 60_000, { date: hariIni(-15) }));
    await dibuat(p.bayar(id, 120_000, { date: hariIni(-5) }));
    const { data } = await p.orang.get(`${p.jalur}/laporan?from=${hariIni(-10)}&to=${hariIni()}`);
    assert.deepEqual([data.loans[0].paid_before, data.loans[0].paid_to], [60_000, 180_000]);
    assert.deepEqual(data.payments.map((b) => b.amount), [120_000]);
  });
});

describe("tim pinjaman", () => {
  const akunTim = async (p, role) => {
    const username = `tes-${randomUUID().slice(0, 8)}`;
    const { id } = await dibuat(p.orang.post("/api/member/staff", { name: "Dedi", username, password: SANDI, shop_ids: [p.toko.id], role, kas: { [p.toko.id]: p.toko.kas } }));
    const tim = s.pengunjung();
    assert.equal((await tim.post("/api/staff/login", { username, password: SANDI })).status, 200);
    return { ...tim, id };
  };

  test("Petugas mencairkan dan menagih atas namanya, tanpa hak pemilik", async () => {
    const p = await siapkan();
    const ani = await p.anggota();
    const petugas = await akunTim(p, "petugas");
    const jalur = `/api/staff/shops/${p.toko.id}/pinjaman`;
    const { id } = await dibuat(petugas.post(`${jalur}/loans`, { borrower_id: ani, principal: 500_000, admin_fee: 50_000, installment: 60_000, count: 10, frequency: "harian", due_dates: jadwal(10), date: hariIni(-9), ...ref() }));
    assert.equal((await p.lihat(id)).disbursed_on, hariIni());
    const { id: angsuran } = await dibuat(petugas.post(`${jalur}/loans/${id}/pay`, { amount: 60_000, date: hariIni(-3), ...ref() }));
    assert.deepEqual(await s.satu("SELECT date, by_name, by_staff_id FROM shop_entries WHERE id = ?", angsuran), { date: hariIni(), by_name: "Dedi", by_staff_id: petugas.id });
    assert.equal((await petugas.post(`${jalur}/loans/${id}/pay`, { amount: 500_000, settle: true, discount: 40_000, ...ref() })).status, 403);
    assert.equal((await petugas.hapus(`${jalur}/loans/${id}`)).status, 403);
    assert.equal((await petugas.get(`${jalur}/laporan`)).status, 403);
    assert.equal((await petugas.post(`${jalur}/hadiah`, { item: "payung", amount: 1_000, ...ref() })).status, 403);
    assert.equal((await petugas.get(p.jalur)).status, 401);
    const lain = await siapkan();
    assert.equal((await petugas.get(`/api/staff/shops/${lain.toko.id}/pinjaman`)).status, 403);
  });

  test("Penagih hanya bisa menagih, dan setoran tidak bisa melebihi yang dipegang", async () => {
    const p = await siapkan();
    const { id } = await dibuat(p.pinjam(await p.anggota()));
    const penagih = await akunTim(p, "penagih");
    const tagihan = `/api/staff/shops/${p.toko.id}/tagihan`;
    await akunTim(p, "petugas");
    const awal = (await p.orang.get(`${p.jalur}/tim`)).data.members.find((m) => m.id === penagih.id).held;
    assert.equal(awal, 550_000);
    await dibuat(p.orang.post(`${p.jalur}/tim`, { staff_id: penagih.id, amount: awal, ...ref() }));
    await dibuat(penagih.post(`${tagihan}/${id}/bayar`, { amount: 60_000, ...ref() }));
    const { data } = await penagih.get(tagihan);
    assert.deepEqual([data.loans[0].paid, data.loans[0].paid_by_me_today, data.pegang.held], [60_000, 60_000, 60_000]);
    assert.equal((await penagih.get(`/api/staff/shops/${p.toko.id}/pinjaman`)).status, 403);
    const setor = (amount) => p.orang.post(`${p.jalur}/tim`, { staff_id: penagih.id, amount, ...ref() });
    assert.equal((await setor(60_001)).status, 409);
    await dibuat(setor(40_000));
    assert.equal((await p.orang.get(`${p.jalur}/tim`)).data.members.find((m) => m.id === penagih.id).held, 20_000);
    assert.equal(await p.kas(), 610_000);
  });

  test("tim satu orang: uang tunainya selalu sama dengan kas, lalu dihitung per orang saat bertambah", async () => {
    const p = await siapkan();
    const { id } = await dibuat(p.pinjam(await p.anggota()));
    const emy = await akunTim(p, "petugas");
    const tim = async () => (await p.orang.get(`${p.jalur}/tim`)).data;
    const pegang = async (orang) => (await tim()).members.find((m) => m.id === orang.id)?.held;
    const sama = async () => {
      const kas = await p.kas();
      assert.equal(await pegang(emy), kas);
      assert.equal((await emy.get(`/api/staff/shops/${p.toko.id}/pinjaman`)).data.pegang.held, kas);
      return kas;
    };
    assert.deepEqual([(await tim()).solo, (await tim()).started], [true, true]);
    assert.equal(await sama(), 550_000);
    await dibuat(emy.post(`/api/staff/shops/${p.toko.id}/pinjaman/loans/${id}/pay`, { amount: 60_000, ...ref() }));
    await dibuat(p.bayar(id, 60_000));
    await dibuat(p.orang.post(`${p.jalur}/hadiah`, { item: "payung", amount: 70_000, ...ref() }));
    assert.equal(await sama(), 600_000);
    assert.equal((await p.orang.post(`${p.jalur}/tim`, { staff_id: emy.id, amount: 1_000, ...ref() })).status, 409);

    const budi = await akunTim(p, "penagih");
    assert.equal((await tim()).solo, false);
    assert.deepEqual([await pegang(emy), await pegang(budi), await p.kas()], [600_000, 0, 600_000]);
    await dibuat(budi.post(`/api/staff/shops/${p.toko.id}/tagihan/${id}/bayar`, { amount: 60_000, ...ref() }));
    assert.deepEqual([await pegang(emy), await pegang(budi)], [600_000, 60_000]);

    await p.orang.put(`/api/member/staff/${emy.id}`, { disabled: true });
    assert.deepEqual([(await tim()).solo, await pegang(emy), await pegang(budi)], [true, 0, 660_000]);
    await p.orang.put(`/api/member/staff/${emy.id}`, { disabled: false });
    assert.deepEqual([(await tim()).solo, await pegang(emy), await pegang(budi)], [false, 0, 660_000]);
  });

  test("akun tim yang dinonaktifkan langsung keluar", async () => {
    const p = await siapkan();
    const petugas = await akunTim(p, "petugas");
    assert.equal((await petugas.get("/api/staff/me")).status, 200);
    await p.orang.put(`/api/member/staff/${petugas.id}`, { disabled: true });
    assert.equal((await petugas.get("/api/staff/me")).status, 401);
  });
});

describe("milik orang lain", () => {
  test("pinjaman dan foto anggota tidak bisa dibuka atau diubah", async () => {
    const p = await siapkan();
    const ani = await p.anggota();
    const { id } = await dibuat(p.pinjam(ani));
    const asing = await siapkan();
    for (const jalur of [p.jalur, asing.jalur]) {
      assert.equal((await asing.orang.post(`${jalur}/loans/${id}/pay`, { amount: 1_000, ...ref() })).status, 404);
      assert.equal((await asing.orang.hapus(`${jalur}/loans/${id}`)).status, 404);
      assert.equal((await asing.orang.get(`${jalur}/peminjam/${ani}/ktp`)).status, 404);
    }
    const foto = await p.orang.get(`${p.jalur}/peminjam/${ani}/ktp`);
    assert.deepEqual([foto.status, foto.header.get("cache-control")], [200, "private, no-store"]);
  });
});

describe("hadiah anggota", () => {
  test("beli hadiah jadi biaya sekali dan kembali saat dihapus", async () => {
    const p = await siapkan(200_000);
    const beli = (isi = {}) => p.orang.post(`${p.jalur}/hadiah`, { item: "10 payung", amount: 150_000, ...ref(), ...isi });
    const sama = ref();
    const jawaban = await Promise.all([beli(sama), beli(sama)]);
    assert.deepEqual(jawaban.map((j) => j.status).sort(), [201, 409]);
    assert.equal(await p.kas(), 50_000);
    assert.equal((await beli()).data.code, "kas_kurang");
    assert.equal((await beli({ item: " " })).status, 400);
    assert.equal((await beli({ amount: 0 })).status, 400);
    assert.equal(await p.kas(), 50_000);
    const id = jawaban.find((j) => j.status === 201).data.id;
    assert.equal((await p.orang.hapus(`${p.toko.jalur}/entries/${id}`)).status, 200);
    assert.equal(await p.kas(), 200_000);
  });

  test("barang yang sudah dibeli dibagikan tanpa mengurangi kas lagi", async () => {
    const p = await siapkan(200_000);
    const ani = await p.anggota();
    const beri = (isi) => p.orang.post(`${p.jalur}/peminjam/${ani}/hadiah`, { jenis: "hadiah", ...ref(), ...isi });
    const sama = ref();
    await dibuat(beri({ barang: "1 payung", amount: 99_000, poin: -40, ...sama }));
    assert.equal((await beri({ barang: "1 payung", ...sama })).status, 409);
    assert.equal(await p.kas(), 200_000);
    assert.equal((await beri({})).status, 400);
    await dibuat(beri({ amount: 50_000 }));
    assert.equal(await p.kas(), 150_000);
    const { hadiah } = (await p.orang.get(p.jalur)).data;
    assert.deepEqual(hadiah.map((h) => [h.amount, h.barang]).sort((a, b) => a[0] - b[0]), [[0, "1 payung"], [50_000, null]]);
  });

  test("orang lain tidak bisa mencatat beli hadiah", async () => {
    const p = await siapkan();
    const asing = await siapkan();
    assert.equal((await asing.orang.post(`${p.jalur}/hadiah`, { item: "payung", amount: 1_000, ...ref() })).status, 404);
    assert.equal(await p.kas(), 1_000_000);
  });
});

describe("poin anggota", () => {
  const muat = async () => {
    const hasil = await build({
      entryPoints: [fileURLToPath(new URL("../../src/lib/usaha/pinjaman.ts", import.meta.url))],
      tsconfig: fileURLToPath(new URL("../../tsconfig.json", import.meta.url)),
      bundle: true, format: "esm", platform: "node", write: false,
    });
    return (await import(`data:text/javascript;base64,${Buffer.from(hasil.outputFiles[0].text).toString("base64")}`)).poinAnggota;
  };
  const pinjaman = (isi = {}) => ({ id: "l1", borrowerId: "ani", installment: 100, count: 4, total: 400, paid: 0, status: "aktif", dueDates: ["2027-01-01", "2027-01-02", "2027-01-03", "2027-01-04"], ...isi });
  const bayar = (date, amount = 100) => ({ id: date, loanId: "l1", date, amount, createdAt: date });

  test("telat dipotong, yang belum dibayar ikut dihitung, dan bisa minus", async () => {
    const poin = await muat();
    const hitung = (l, b, bunga, kini) => {
      const x = poin([l], b, bunga, kini).get("ani");
      return [x.poin, x.level.nama, x.telat];
    };
    assert.deepEqual(hitung(pinjaman(), [], [], "2027-01-01"), [0, "Perunggu", 0]);
    assert.deepEqual(hitung(pinjaman(), [], [], "2027-01-03"), [-40, "Kurang lancar", 2]);
    assert.deepEqual(hitung(pinjaman({ paid: 200 }), [bayar("2027-01-01"), bayar("2027-01-03")], [], "2027-01-03"), [-10, "Kurang lancar", 1]);
    const lancar = ["2027-01-01", "2027-01-02", "2027-01-03", "2027-01-04"].map((d) => bayar(d));
    assert.deepEqual(hitung(pinjaman({ paid: 400, status: "lunas" }), lancar, [], "2027-02-01"), [90, "Perunggu", 0]);
    const telat = [...lancar.slice(0, 3), bayar("2027-01-09")];
    assert.deepEqual(hitung(pinjaman({ paid: 400, status: "lunas" }), telat, [], "2027-02-01"), [10, "Perunggu", 1]);
    const bunga = (date) => ({ loanId: "l1", due: "2026-12-31", date });
    assert.deepEqual(hitung(pinjaman(), [], [bunga("2026-12-31"), bunga("2027-01-01")], "2027-01-01"), [-10, "Kurang lancar", 1]);
  });
});
