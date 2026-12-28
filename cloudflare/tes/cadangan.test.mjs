import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { siapkanServer } from "./alat.mjs";
import { bukaCadangan } from "../../scripts/cek-cadangan.mjs";

const saluran = { video: "10001", gambar: "10002", artikel: "10003", dev: "10004", deploy: "10005", laporan: "10006", peringatan: "10007", admin: "10008" };
const s = siapkanServer({ DISCORD_BOT_TOKEN: "bot-palsu", DISCORD_CHANNELS: JSON.stringify(saluran) });
const jalan = (jam) => s.cron("* * * * *", new Date(`2026-12-28T${jam}:00.000Z`));
const kabar = () => s.keluar.filter((k) => k.isi.includes("Cadangan database"));

describe("cadangan database harian", () => {
  test("isi cadangan sama persis dengan database saat dibuka lagi", async () => {
    const orang = await s.member({ plan: "PRO", habis: "2099-01-01T00:00:00.000Z" });
    const rekening = await s.rekening(orang, 123_456);
    await s.catat(orang, "pengeluaran", 0.1 + 0.2, "Makan", "2026-12-01", { account_id: rekening, note: "Bu Ani's; kopi\nbaris dua ☕ -- \"kutip\" '); DROP TABLE users;" });
    await s.catat(orang, "pemasukan", 1e15 + 0.5, "Gaji", "2026-12-02", { account_id: rekening, note: null });
    await s.usaha(orang);
    await s.ubah(
      `WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 450)
       INSERT INTO transactions (id, user_id, type, amount, category, account_id, date, status, created_at, updated_at)
       SELECT 'banyak-' || i, ?, 'pengeluaran', i, 'Makan', ?, '2026-12-03', 'VERIFIED', '2026-12-03', '2026-12-03' FROM n`,
      orang.id, rekening,
    );
    await jalan("19:21");
    assert.deepEqual(await s.berkasCadangan(), []);
    await jalan("19:22");
    const [berkas, ...lain] = await s.berkasCadangan();
    assert.deepEqual(lain, []);
    assert.match(berkas.nama, /^\d{4}-\d\d-\d\d\.sql$/);
    const { db, jumlah } = await bukaCadangan(berkas.isi);
    const benda = "SELECT type, name, sql FROM sqlite_master WHERE sql IS NOT NULL AND name NOT LIKE 'sqlite\\_%' ESCAPE '\\' AND name NOT LIKE '\\_cf%' ESCAPE '\\' ORDER BY type, name";
    const semua = await s.baris(benda);
    assert.deepEqual(db.exec(benda)[0].values, semua.map((b) => Object.values(b)));
    const tabel = semua.filter((b) => b.type === "table").map((b) => b.name);
    let berisi = 0;
    for (const nama of tabel) {
      const asli = (await s.baris(`SELECT * FROM "${nama}" ORDER BY rowid`)).map((b) => Object.values(b));
      const salinan = db.exec(`SELECT * FROM "${nama}" ORDER BY rowid`)[0]?.values ?? [];
      if (nama in jumlah) assert.deepEqual(salinan, asli, nama);
      else assert.deepEqual(salinan, [], nama);
      if (salinan.length) berisi += 1;
    }
    assert.ok(berisi >= 5);
    assert.equal(jumlah.transactions, 452);
    const tanpaIsi = tabel.filter((nama) => !(nama in jumlah));
    assert.ok(tanpaIsi.includes("sessions") && tanpaIsi.includes("login_otps") && tanpaIsi.includes("mcp_tokens"));
    assert.equal((await s.satu("SELECT COUNT(*) AS n FROM sessions")).n, 1);
    db.close();
  });

  test("percobaan kedua tidak menimpa, dan cadangan yang ada tidak dikabarkan", async () => {
    const [{ isi }] = await s.berkasCadangan();
    await s.member();
    await jalan("19:32");
    await jalan("19:42");
    assert.deepEqual((await s.berkasCadangan()).map((b) => b.isi), [isi]);
    assert.equal(kabar().length, 0);
  });

  test("cadangan yang tidak ada dikabarkan, dan percobaan kedua membuatnya", async () => {
    await s.kosongkanCadangan();
    await jalan("19:42");
    assert.equal(kabar().length, 1);
    await jalan("19:32");
    assert.equal((await s.berkasCadangan()).length, 1);
  });

  test("berkas terpotong atau kurang baris ketahuan", async () => {
    const [{ isi }] = await s.berkasCadangan();
    await assert.rejects(bukaCadangan(isi.slice(0, -200)));
    await assert.rejects(bukaCadangan(isi.replace(/\nINSERT INTO "users" VALUES [^\n]*\n/, "\n")), /users: seharusnya/);
  });
});
