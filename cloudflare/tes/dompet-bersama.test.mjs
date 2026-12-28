import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { hariIni, siapkanServer } from "./alat.mjs";

const s = siapkanServer();
const DOMPET = "/api/member/shared-wallets";
const status = async (daftar) => (await Promise.all(daftar)).map((j) => j.status);
const buat = async (orang, name = "Rumah") => {
  const jawaban = await orang.post(DOMPET, { name });
  assert.equal(jawaban.status, 201, jawaban.teks);
  return `${DOMPET}/${jawaban.data.id}`;
};
const undang = async (pemilik, jalur, isi = { role: "editor" }) => (await pemilik.post(`${jalur}/invites`, isi)).data;
const gabung = (orang, token) => orang.post(`${DOMPET}/join`, { token });
const masukkan = async (pemilik, jalur, orang, role) => {
  const { token } = await undang(pemilik, jalur, { role });
  assert.equal((await gabung(orang, token)).status, 201);
};
const catat = (orang, jalur, isi = {}) =>
  orang.post(`${jalur}/transactions`, { type: "pengeluaran", amount: 50_000, category: "Belanja", clientRequestId: randomUUID(), ...isi });
const orangOrang = (n, pilihan) => Promise.all(Array.from({ length: n }, () => s.member(pilihan)));

describe("dompet bersama", () => {
  test("orang luar dijawab 404 di semua alamat dompet", async () => {
    const [pemilik, asing] = await orangOrang(2);
    const jalur = await buat(pemilik);
    const { id } = (await catat(pemilik, jalur)).data;
    assert.deepEqual(
      await status([
        asing.get(jalur), asing.patch(jalur, { name: "Punyaku" }), asing.hapus(jalur), asing.get(`${jalur}/transactions`), catat(asing, jalur),
        asing.patch(`${jalur}/transactions/${id}`, { amount: 1 }), asing.put(`${jalur}/budgets`, { category: "X", amount: 1 }),
        asing.post(`${jalur}/invites`, { role: "editor" }), asing.patch(`${jalur}/members/${asing.id}`, { role: "owner" }), asing.get(`${DOMPET}/bukan-id`),
      ]),
      Array(10).fill(404),
    );
    assert.equal((await s.pengunjung().get(DOMPET)).status, 401);
    const milikAsing = await buat(asing);
    assert.equal((await asing.patch(`${milikAsing}/transactions/${id}`, { amount: 1 })).status, 404);
  });

  test("kiriman ulang tidak dobel, saldo dan budget dihitung dari catatan", async () => {
    const pemilik = await s.member();
    const jalur = await buat(pemilik);
    await catat(pemilik, jalur, { type: "pemasukan", amount: 500_000, category: "Iuran" });
    const clientRequestId = randomUUID();
    assert.deepEqual((await status([catat(pemilik, jalur, { clientRequestId }), catat(pemilik, jalur, { clientRequestId })])).sort(), [200, 201]);
    await pemilik.put(`${jalur}/budgets`, { category: "Belanja", amount: 200_000 });
    const isi = (await pemilik.get(jalur)).data;
    assert.deepEqual([isi.balance, isi.income, isi.expense], [450_000, 500_000, 50_000]);
    assert.deepEqual(isi.budgets, [{ category: "Belanja", amount: 200_000, spent: 50_000 }]);
    const salah = [{ amount: 0 }, { amount: 1.5 }, { amount: "1.000" }, { amount: 2e12 }, { type: "transfer" }, { category: " " }, { date: "2026-02-30" }, { clientRequestId: "x" }];
    assert.deepEqual(await status(salah.map((beda) => catat(pemilik, jalur, beda))), Array(salah.length).fill(400));
    const { items } = (await pemilik.get(`${jalur}/transactions?month=${hariIni().slice(0, 7)}`)).data;
    assert.equal(items.length, 2);
    await pemilik.hapus(`${jalur}/transactions/${items.find((t) => t.type === "pengeluaran").id}`);
    assert.equal((await pemilik.get(DOMPET)).data.items[0].balance, 500_000);
  });

  test("Pengamat hanya melihat, Editor hanya mengubah catatannya sendiri", async () => {
    const [pemilik, editor, pengamat] = await orangOrang(3);
    const jalur = await buat(pemilik);
    await masukkan(pemilik, jalur, editor, "editor");
    await masukkan(pemilik, jalur, pengamat, "viewer");
    const punyaPemilik = (await catat(pemilik, jalur)).data.id;
    const punyaEditor = (await catat(editor, jalur)).data.id;
    assert.deepEqual(
      await status([
        catat(pengamat, jalur), pengamat.patch(`${jalur}/transactions/${punyaPemilik}`, { amount: 1 }), pengamat.put(`${jalur}/budgets`, { category: "X", amount: 1 }),
        editor.patch(`${jalur}/transactions/${punyaPemilik}`, { amount: 1 }), editor.hapus(`${jalur}/transactions/${punyaPemilik}`),
        editor.patch(jalur, { name: "Baru" }), editor.hapus(jalur), editor.post(`${jalur}/invites`, { role: "editor" }),
        editor.patch(`${jalur}/members/${pengamat.id}`, { role: "editor" }), editor.hapus(`${jalur}/members/${pengamat.id}`),
      ]),
      Array(10).fill(403),
    );
    assert.deepEqual(await status([editor.patch(`${jalur}/transactions/${punyaEditor}`, { amount: 10_000 }), pemilik.patch(`${jalur}/transactions/${punyaEditor}`, { note: "Dicek" })]), [200, 200]);
    const isi = await pengamat.get(jalur);
    assert.equal(isi.data.balance, -60_000);
    assert.deepEqual(isi.data.invites, []);
    assert.ok(!isi.teks.includes("@tes.id"));
    assert.equal((await pemilik.hapus(jalur)).status, 409);
  });

  test("undangan sekali pakai tidak bisa dipakai beberapa orang sekaligus", async () => {
    const [pemilik, c, ...rebutan] = await orangOrang(10, { plan: "PRO", habis: "2099-01-01T00:00:00.000Z" });
    const jalur = await buat(pemilik);
    const { token, id } = await undang(pemilik, jalur);
    assert.ok(!(await pemilik.get(jalur)).teks.includes(token));
    assert.equal(await s.satu("SELECT 1 FROM sw_invites WHERE token_hash = ?", token), null);
    assert.deepEqual((await status(rebutan.map((orang) => gabung(orang, token)))).sort(), [201, ...Array(7).fill(404)]);
    const dicabut = await undang(pemilik, jalur);
    assert.equal((await pemilik.hapus(`${jalur}/invites/${dicabut.id}`)).status, 200);
    const basi = await undang(pemilik, jalur);
    await s.ubah("UPDATE sw_invites SET expires_at = '2026-01-01T00:00:00.000Z' WHERE id = ?", basi.id);
    assert.deepEqual(await status([gabung(c, token), gabung(c, dicabut.token), gabung(c, basi.token), gabung(c, "asal")]), [404, 404, 404, 404]);
    assert.equal((await s.satu("SELECT used_count FROM sw_invites WHERE id = ?", id)).used_count, 1);
  });

  test("batas dompet dan anggota mengikuti paket pemilik", async () => {
    const [pemilik, ...lain] = await orangOrang(4);
    const jalur = await buat(pemilik);
    assert.equal((await pemilik.post(DOMPET, { name: "Kedua" })).status, 403);
    const { token, id } = await undang(pemilik, jalur, { role: "viewer", maxUses: 5 });
    assert.deepEqual((await status(lain.map((orang) => gabung(orang, token)))).sort(), [201, 201, 409]);
    assert.equal((await s.satu("SELECT used_count FROM sw_invites WHERE id = ?", id)).used_count, 2);
    const anggota = (await pemilik.get(jalur)).data;
    assert.deepEqual([anggota.members.length, anggota.memberLimit], [3, 3]);
    await pemilik.patch(jalur, { archived: true });
    assert.deepEqual(await status([catat(pemilik, jalur), pemilik.post(`${jalur}/invites`, { role: "editor" })]), [403, 403]);
    await buat(pemilik, "Kedua");
    assert.equal((await pemilik.patch(jalur, { archived: false })).status, 403);
  });

  test("paket yang sudah habis memakai batas gratis tanpa menghapus dompet yang ada", async () => {
    const habis = "2099-01-01T00:00:00.000Z";
    for (const paket of [null, "MAX"]) {
      const pemilik = await s.member({ plan: "PRO", paket, habis });
      const jalur = await buat(pemilik);
      await buat(pemilik, "Kedua");
      await s.ubah("UPDATE users SET expired_at = '2026-01-01T00:00:00.000Z' WHERE id = ?", pemilik.id);
      const ditolak = await pemilik.post(DOMPET, { name: "Ketiga" });
      assert.equal(ditolak.status, 403);
      assert.ok(ditolak.data.error.includes("Upgrade"));
      const daftar = (await pemilik.get(DOMPET)).data;
      assert.deepEqual([daftar.items.length, daftar.limits.wallets, daftar.limits.members], [2, 1, 3]);
      assert.equal((await pemilik.get(jalur)).data.memberLimit, 3);
      assert.equal((await catat(pemilik, jalur)).status, 201);
    }
  });

  test("kepemilikan pindah tepat ke satu orang, yang dikeluarkan kehilangan akses", async () => {
    const [pemilik, a, b] = await orangOrang(3);
    const jalur = await buat(pemilik);
    await masukkan(pemilik, jalur, a, "editor");
    await masukkan(pemilik, jalur, b, "editor");
    assert.deepEqual(await status([pemilik.hapus(`${jalur}/members/${pemilik.id}`), pemilik.patch(`${jalur}/members/${pemilik.id}`, { role: "viewer" })]), [400, 400]);
    const pindah = await status([a, b].map((orang) => pemilik.patch(`${jalur}/members/${orang.id}`, { role: "owner" })));
    assert.equal(pindah.filter((k) => k === 200).length, 1);
    const baru = pindah[0] === 200 ? a : b;
    const peran = await s.baris("SELECT user_id, role FROM sw_members WHERE wallet_id = ?", jalur.split("/").at(-1));
    assert.deepEqual(peran.filter((p) => p.role === "owner").map((p) => p.user_id), [baru.id]);
    assert.equal((await baru.hapus(`${jalur}/members/${pemilik.id}`)).status, 200);
    assert.equal((await pemilik.get(jalur)).status, 404);
    const sibuk = await s.member();
    await buat(sibuk);
    await masukkan(baru, jalur, sibuk, "editor");
    assert.equal((await baru.patch(`${jalur}/members/${sibuk.id}`, { role: "owner" })).status, 409);
  });
});
