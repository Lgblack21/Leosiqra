import { beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import { Response } from "miniflare";
import { FOTO, hariIni, siapkanServer } from "./alat.mjs";

const s = siapkanServer({ OPENROUTER_API_KEY: "kunci-ai-palsu" });
const CHAT = "https://openrouter.ai/api/v1/chat/completions";
const FOTO_MENTAH = FOTO.split(",")[1];
const PRO = { plan: "PRO", paket: "PRO", habis: "2099-01-01T00:00:00.000Z" };
let kiriman = [];
const jawab = (isi, status = 200) => {
  s.palsu[CHAT] = (teks) => {
    kiriman.push(JSON.parse(teks));
    return status === 200
      ? Response.json({ choices: [{ message: { content: typeof isi === "string" ? isi : JSON.stringify(isi) } }] })
      : new Response("rusak", { status });
  };
};
const member = async (pilihan) => {
  const orang = await s.member(pilihan);
  assert.equal((await orang.post("/api/member/izin", { jenis: "ai", setuju: true })).status, 200);
  return orang;
};
const kuota = async (orang) => (await orang.get("/api/member/ai/quota")).data;
const tanya = (orang, prompt = "Aku boros di mana?", isi = {}) => orang.post("/api/member/ai/chat", { prompt, ...isi });
beforeEach(() => {
  kiriman = [];
  jawab("Aman kok");
});

describe("chat Leo", () => {
  test("memakai angka hitungan server, data sendiri, dan ingat obrolan sebelumnya", async () => {
    const [orang, asing] = await Promise.all([member(), member()]);
    const rekening = await s.rekening(orang, 1_000_000);
    await s.rekening(asing, 7_654_321);
    const catat = (type, amount, category) => orang.post("/api/member/quick-transaction", { type, amount, category, account_id: rekening });
    assert.equal((await catat("pengeluaran", 75_000, "Kopi")).status, 201);
    await catat("pemasukan", 500_000, "Gaji");
    assert.equal((await tanya(orang)).data.answer, "Aman kok");
    await tanya(orang, "Terus?");
    const [pertama, kedua] = kiriman.map((k) => k.messages);
    const data = JSON.parse(pertama[0].content.split("## Data keuangan user (JSON)\n")[1]);
    assert.equal(data.totalBalanceIdr, 1_425_000);
    assert.deepEqual([data.monthSummary.totalPemasukanFormatted, data.monthSummary.totalPengeluaranFormatted], ["Rp500.000", "Rp75.000"]);
    assert.deepEqual([data.analisis.pengeluaranPerKategori[0].kategori, data.analisis.pengeluaranPerKategori[0].bulanIni], ["Kopi", "Rp75.000"]);
    assert.ok(!pertama[0].content.includes("7654321"));
    assert.deepEqual(kedua.slice(1).map((m) => [m.role, m.content]), [["user", "Aku boros di mana?"], ["assistant", "Aman kok"], ["user", "Terus?"]]);
    assert.equal((await orang.get("/api/member/ai/chat/history")).data.item.messages.length, 4);
    assert.equal((await asing.get("/api/member/ai/chat/history")).data.item, null);
    await orang.hapus("/api/member/ai/chat/history");
    assert.equal((await orang.get("/api/member/ai/chat/history")).data.item, null);
  });

  test("dua pesan pertama yang dikirim bersamaan sama-sama tersimpan", async () => {
    const orang = await member();
    const jawaban = await Promise.all([tanya(orang, "pertama"), tanya(orang, "kedua")]);
    assert.deepEqual(jawaban.map((j) => j.status), [200, 200]);
    const { item } = (await orang.get("/api/member/ai/chat/history")).data;
    const pesan = item.messages.filter((p) => p.role === "user").map((p) => p.content);
    assert.deepEqual(pesan.sort(), ["kedua", "pertama"]);
  });

  test("jatah harian tidak bisa dilewati walau dikirim bersamaan", async () => {
    const orang = await member();
    await tanya(orang);
    const jawaban = await Promise.all(Array.from({ length: 6 }, () => tanya(orang)));
    assert.deepEqual(jawaban.map((j) => j.status).sort(), [200, 200, 200, 200, 429, 429]);
    assert.equal(jawaban.find((j) => j.status === 429).data.code, "ai_limit");
    assert.equal(kiriman.length, 5);
    const { chat, tier } = await kuota(orang);
    assert.deepEqual([chat, tier], [{ used: 5, limit: 5, pro: 50 }, "FREE"]);
    assert.equal((await kuota(await member(PRO))).chat.limit, 50);
  });

  test("jatah kembali kalau AI gagal, dan pesan aslinya tidak bocor", async () => {
    const orang = await member();
    jawab("", 500);
    const rusak = await tanya(orang);
    jawab("", 402);
    const habis = await tanya(orang);
    assert.deepEqual([rusak.status, habis.status, habis.data.code], [502, 503, "ai_quota"]);
    assert.ok(!/OpenRouter|rusak/.test(rusak.teks + habis.teks));
    assert.equal((await tanya(orang, " ")).status, 400);
    assert.equal((await tanya(orang, "a".repeat(2001))).status, 400);
    assert.equal((await kuota(orang)).chat.used, 0);
    assert.equal((await tanya(s.pengunjung())).status, 401);
  });

  test("tanpa izin Pemrosesan AI tidak ada yang dikirim ke AI", async () => {
    const orang = await s.member();
    const semua = () => Promise.all([
      tanya(orang),
      orang.post("/api/member/ai/parse-transaction", { text: "bakso 25 ribu" }),
      orang.post("/api/member/cards/scan", { imageBase64: FOTO }),
    ]);
    assert.deepEqual((await semua()).map((j) => [j.status, j.data.code]), Array(3).fill([403, "butuh_izin"]));
    await orang.post("/api/member/izin", { jenis: "ai", setuju: true });
    await orang.post("/api/member/izin", { jenis: "ai", setuju: false });
    assert.deepEqual((await semua()).map((j) => j.status), [403, 403, 403]);
    assert.equal(kiriman.length, 0);
  });

  test("riwayat dari perangkat dipangkas sebelum disimpan", async () => {
    const orang = await member();
    const messages = Array.from({ length: 205 }, (_, i) => ({ role: "user", text: `${i}`.padEnd(i === 204 ? 30_000 : 1, "x") }));
    assert.equal((await orang.put("/api/member/ai/chat/history", { messages })).status, 201);
    const { item } = (await orang.get("/api/member/ai/chat/history")).data;
    assert.deepEqual([item.messages.length, item.messages.at(-1).text.length], [200, 20_000]);
  });
});

describe("baca transaksi", () => {
  const baca = (orang, isi) => orang.post("/api/member/ai/parse-transaction", isi);
  const hasil = { type: "pengeluaran", amount: 25_000, category: "karangan ai", account: "tidak ada", date: hariIni(3), note: " Bakso ", confidence: "yakin" };

  test("teks tidak memakai jatah, dan karangan AI dibuang", async () => {
    const orang = await member();
    const rekening = await s.rekening(orang);
    const { name } = await s.satu("SELECT name FROM accounts WHERE id = ?", rekening);
    jawab(`\`\`\`json\n${JSON.stringify(hasil)}\n\`\`\``);
    assert.deepEqual((await baca(orang, { text: "bakso 25 ribu" })).data, {
      ok: true, attachmentId: null,
      suggestion: { type: "pengeluaran", amount: 25_000, category: null, sub_category: null, note: "Bakso", confidence: "low", account_id: null, date: null },
    });
    jawab({ ...hasil, account: name.toUpperCase(), date: hariIni(-1) });
    const { suggestion } = (await baca(orang, { text: "kemarin bakso" })).data;
    assert.deepEqual([suggestion.account_id, suggestion.date], [rekening, hariIni(-1)]);
    assert.equal((await kuota(orang)).scan.used, 0);
  });

  test("foto memakai jatah, yang bukan struk tetap terhitung, dan gangguan dikembalikan", async () => {
    const orang = await member();
    jawab("maaf, bukan struk");
    assert.equal((await baca(orang, { imageBase64: FOTO_MENTAH })).status, 422);
    assert.equal((await kuota(orang)).scan.used, 1);
    jawab("", 500);
    assert.equal((await baca(orang, { imageBase64: FOTO_MENTAH })).data.code, "ai_unavailable");
    assert.equal((await kuota(orang)).scan.used, 1);
    for (const isi of [{}, { text: "a", imageBase64: FOTO_MENTAH }, { text: "a".repeat(1001) }]) assert.equal((await baca(orang, isi)).status, 400);
    assert.equal((await kuota(orang)).scan.used, 1);
  });

  test("foto struk jadi lampiran milik sendiri, dan yang tidak dipakai dibersihkan", async () => {
    const [orang, asing] = await Promise.all([member(), member()]);
    const rekening = await s.rekening(orang);
    jawab({ ...hasil, place_name: "Toko Tes", place_address: null });
    const { data } = await baca(orang, { imageBase64: FOTO_MENTAH });
    assert.deepEqual(data.suggestion.place, { name: "Toko Tes", address: null });
    const jalur = `/api/member/attachments/${data.attachmentId}`;
    const transaksi = (await orang.post("/api/member/quick-transaction", { type: "pengeluaran", amount: 1_000, category: "Kopi", account_id: rekening })).data.id;
    for (const coba of [asing.get(jalur), asing.hapus(jalur), asing.post(`${jalur}/link`, { transactionId: transaksi }), orang.post(`${jalur}/link`, { transactionId: "bukan" })]) {
      assert.equal((await coba).status, 404);
    }
    assert.equal((await orang.post(`${jalur}/link`, { transactionId: transaksi })).status, 200);
    assert.equal((await orang.post(`${jalur}/link`, { transactionId: transaksi })).status, 409);
    const foto = await orang.get(jalur);
    assert.deepEqual([foto.status, foto.header.get("content-type"), foto.header.get("content-security-policy")], [200, "image/png", "default-src 'none'; sandbox"]);

    const lama = (await baca(orang, { imageBase64: FOTO_MENTAH })).data.attachmentId;
    await s.ubah("UPDATE transaction_attachments SET created_at = '2026-01-01T00:00:00.000Z' WHERE user_id = ?", orang.id);
    await s.cron("0 3 * * *");
    assert.deepEqual([(await orang.get(jalur)).status, (await orang.get(`/api/member/attachments/${lama}`)).status], [200, 404]);

    await orang.put("/api/member/preferences", { saveAttachments: false });
    assert.equal((await baca(orang, { imageBase64: FOTO_MENTAH })).data.attachmentId, null);
  });
});

describe("suara dan kartu", () => {
  test("rekaman ditranskrip, berkas selain WAV ditolak tanpa memakai jatah", async () => {
    const orang = await member();
    const wav = new Uint8Array(100);
    wav.set(Buffer.from("RIFF"), 0);
    wav.set(Buffer.from("WAVE"), 8);
    const kirim = (isi, jenis = "audio/wav") => orang.post("/api/member/ai/transcribe", isi, { "content-type": jenis });
    jawab(' "bakso 25 ribu"\n');
    assert.deepEqual((await kirim(wav)).data, { text: "bakso 25 ribu" });
    jawab("-");
    assert.deepEqual((await kirim(wav)).data, { text: "" });
    assert.deepEqual([(await kirim(new Uint8Array(100))).status, (await kirim(wav, "audio/mpeg")).status, (await kirim(new Uint8Array(10))).status], [415, 415, 400]);
    assert.equal((await kuota(orang)).voice.used, 2);
  });

  test("pindai kartu hanya mengembalikan 4 digit terakhir", async () => {
    const orang = await member();
    const pindai = () => orang.post("/api/member/cards/scan", { imageBase64: FOTO });
    const jatah = async () => (await s.satu("SELECT json_extract(metadata_json, '$.cardScanAi.n') AS n FROM users WHERE id = ?", orang.id)).n;
    jawab({ is_card: true, bank: "BCA<script>", network: "VISA", last4: "4111 1111 1111 1234" });
    const { data, teks } = await pindai();
    assert.deepEqual(data, { ok: true, bank: "BCAscript", network: "visa", last4: "1234" });
    assert.ok(!teks.includes("4111"));
    jawab({ is_card: false });
    assert.equal((await pindai()).status, 422);
    jawab("", 500);
    assert.equal((await pindai()).status, 503);
    assert.equal(await jatah(), 2);
    await s.ubah("UPDATE users SET metadata_json = json_set(metadata_json, '$.cardScanAi.n', 20) WHERE id = ?", orang.id);
    assert.equal((await pindai()).status, 429);
  });
});

describe("pengaturan akun", () => {
  test("tersimpan sebagian demi sebagian, nilai aneh ditolak, ingatan masuk ke obrolan", async () => {
    const orang = await member();
    const ubah = (isi) => orang.put("/api/member/preferences", isi);
    assert.equal((await ubah({ goals: ["budget"], reminder: { on: true, time: "07:30" }, categoryStyle: { name: "Kopi", emoji: "☕", color: "amber" } })).status, 200);
    assert.equal((await ubah({ aiMemory: { style: "singkat aja", about: "suka kopi" }, budgetStartDay: 25, tema: "ninja" })).status, 200);
    for (const isi of [{ goals: ["terbang"] }, { reminder: { on: true, time: "07:15" } }, { saveAttachments: "ya" }, { features: ["hilang"] }, { budgetStartDay: 31 }, { categoryStyle: { name: "X", emoji: "abc", color: "amber" } }]) {
      assert.equal((await ubah(isi)).status, 400, JSON.stringify(isi));
    }
    const { item } = (await orang.get("/api/member/preferences")).data;
    assert.deepEqual([item.goals, item.reminder, item.categoryStyles, item.budgetStartDay, item.tema, item.saveAttachments], [["budget"], { on: true, time: "07:30" }, { Kopi: { emoji: "☕", color: "amber" } }, 25, "ninja", true]);
    await tanya(orang);
    assert.match(kiriman[0].messages[0].content, /Cara bicara yang diminta: singkat aja[\s\S]+Tentang user: suka kopi/);
  });
});
