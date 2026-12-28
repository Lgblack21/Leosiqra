import { beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import { createHash, generateKeyPairSync, sign } from "node:crypto";
import { RAHASIA_PROMO, formulir, siapkanServer } from "./alat.mjs";

const { publicKey, privateKey } = generateKeyPairSync("ed25519");
const s = siapkanServer({
  OPENROUTER_API_KEY: "kunci-ai",
  TELEGRAM_BOT_TOKEN: "bot-tg",
  TELEGRAM_CHAT_ID: "77",
  DISCORD_BOT_TOKEN: "bot-dc",
  DISCORD_PUBLIC_KEY: Buffer.from(publicKey.export({ format: "jwk" }).x, "base64url").toString("hex"),
  DISCORD_GUILD_ID: "111111",
  DISCORD_OWNER_IDS: "222222",
  DISCORD_CHANNELS: JSON.stringify({ laporan: "10001", gambar: "10002", video: "10003", artikel: "10004" }),
  GITHUB_DISPATCH_TOKEN: "github",
  IG_USER_ID: "1",
  FB_PAGE_ID: "2",
  IG_ACCESS_TOKEN: "EAAtes",
  YT_CLIENT_ID: "y",
  YT_CLIENT_SECRET: "y",
  YT_REFRESH_TOKEN: "y",
});
const IZIN = { "x-promo-secret": RAHASIA_PROMO };
const status = async (daftar) => (await Promise.all(daftar)).map((j) => j.status);
const keluarKe = (bagian) => s.keluar.filter((k) => k.url.includes(bagian));
const publik = () => s.pengunjung();
const jalankan = () => s.cron("* * * * *", new Date("2026-12-28T05:10:00.000Z"));
const antrean = async (id) => (await publik().get("/api/promo/queue", IZIN)).data.items.find((i) => i.id === id);
const daftarkan = async (id, isi = {}) => {
  assert.equal((await kirimBerkas("PUT", `/api/promo/upload?id=${id}`, new Uint8Array(50), { ...IZIN, "content-type": "video/mp4" })).status, 200);
  return publik().post("/api/promo/queue", { id, title: `Judul ${id}`, caption: "Isi", ...isi }, IZIN);
};
const kirimBerkas = (metode, jalur, isi, header) => publik()[metode === "PUT" ? "put" : "post"](jalur, isi, header);

let pesanDiscord = [];
const meta = (isi, { url, method }) => {
  const { pathname, searchParams } = new URL(url);
  const jalur = pathname.replace("/v23.0/", "");
  const balas = {
    "GET 2": { access_token: "EAAhalaman", name: "Halaman" },
    "POST 1/media": { id: "wadah" },
    "GET wadah": { status_code: "FINISHED" },
    "POST 1/media_publish": { id: "ig1" },
    "GET ig1": { permalink: "https://instagram.tes/1" },
    "POST 2/video_reels": { video_id: "fbv", success: true },
    "GET fbv": searchParams.get("fields") === "status" ? { status: { uploading_phase: { status: "complete" } } } : { permalink_url: "/reel/1" },
    "POST 2/photos": { post_id: "foto1" },
    "GET 1": { username: "leosiqra" },
  }[`${method} ${jalur}`];
  return Response.json(balas ?? { error: { message: `tidak dikenal ${method} ${jalur}` } }, { status: balas ? 200 : 400 });
};

beforeEach(() => {
  s.keluar.length = 0;
  pesanDiscord = [];
  s.palsu = {
    "https://graph.facebook.com/": meta,
    "https://rupload.facebook.com/": { success: true },
    "https://api.telegram.org/": { ok: true, result: { message_id: 5 } },
    "https://api.github.com/": () => new Response(null, { status: 204 }),
    "https://discord.com/": (isi, { url, method }) => {
      if (method !== "GET") return Response.json({ id: "1" });
      if (url.includes("/guilds/")) return Response.json({ owner_id: "333333" });
      const sesudah = new URL(url).searchParams.get("after");
      return Response.json(sesudah ? pesanDiscord.filter((p) => BigInt(p.id) > BigInt(sesudah)) : [{ id: "100" }]);
    },
  };
});

describe("izin rute promosi", () => {
  test("semua rute butuh rahasia yang benar", async () => {
    const JALUR = [
      ["post", "script"], ["get", "history"], ["put", "history"], ["post", "telegram"], ["post", "gambar"], ["get", "telegram-webhook"], ["post", "telegram-webhook"],
      ["get", "articles"], ["put", "upload?id=abcd"], ["get", "queue"], ["post", "queue"], ["get", "meta-check"], ["get", "stats"], ["get", "draft?key=playbook"], ["put", "draft?key=playbook"],
    ];
    for (const header of [{}, { "x-promo-secret": "salah" }]) {
      const hasil = await status(JALUR.map(([metode, jalur]) => (metode === "get" ? publik().get(`/api/promo/${jalur}`, header) : publik()[metode](`/api/promo/${jalur}`, {}, header))));
      assert.deepEqual(hasil, JALUR.map(() => 401));
    }
    const admin = await s.admin();
    assert.equal((await admin.get("/api/promo/stats")).status, 401);
    assert.equal(s.keluar.length, 0);
  });

  test("statistik hanya angka gabungan, tanpa akun demo dan admin", async () => {
    const awal = (await publik().get("/api/promo/stats", IZIN)).data.members;
    const orang = await s.member({ plan: "PRO", habis: "2099-01-01T00:00:00.000Z" });
    const demo = await s.member();
    await s.ubah("UPDATE users SET email = 'tim+demo@gmail.com' WHERE id = ?", demo.id);
    await s.admin();
    const { data, teks } = await publik().get("/api/promo/stats", IZIN);
    assert.deepEqual([data.members.total - awal.total, data.members.pro - awal.pro], [1, 1]);
    assert.ok(!teks.includes(orang.email) && !teks.includes(orang.id) && !teks.includes("Orang Tes"));
  });

  test("naskah: model dan batas token dikunci server", async () => {
    s.palsu["https://openrouter.ai/"] = { choices: [{ message: { content: "{}" } }] };
    assert.equal((await publik().post("/api/promo/script", { system: "a", user: "x".repeat(12_001) }, IZIN)).status, 400);
    assert.equal((await publik().post("/api/promo/script", { system: "a", user: "b", model: "mahal", max_tokens: 99_999 }, IZIN)).status, 200);
    const kirim = JSON.parse(keluarKe("openrouter.ai/api/v1/chat")[0].isi);
    assert.deepEqual([kirim.max_tokens, kirim.models.every((m) => m.startsWith("google/gemini")), kirim.model], [1500, true, undefined]);
  });

  test("draf dan riwayat disimpan, rating lama tidak hilang", async () => {
    assert.equal((await publik().put("/api/promo/draft?key=../rahasia", { data: {} }, IZIN)).status, 400);
    assert.equal((await publik().put("/api/promo/draft?key=playbook", { data: { a: 1 } }, IZIN)).status, 200);
    assert.deepEqual((await publik().get("/api/promo/draft?key=playbook", IZIN)).data, { data: { a: 1 } });
    await s.simpanBerkas("promo/history.json", [{ id: "vid1", rating: 1, note: "bagus" }]);
    await publik().put("/api/promo/history", { items: [{ id: "vid1", topik: "x" }, { id: "vid2" }] }, IZIN);
    const { items } = (await publik().get("/api/promo/history", IZIN)).data;
    assert.deepEqual([items[0].rating, items[0].note, items[0].topik, items.length], [1, "bagus", "x", 2]);
  });
});

describe("antrean posting video", () => {
  test("diposting sekali, platform yang gagal tidak mengulang yang berhasil", async () => {
    assert.equal((await publik().post("/api/promo/queue", { id: "belum-ada" }, IZIN)).status, 400);
    await daftarkan("video-a", { postAt: "2026-01-01T00:00:00Z" });
    for (let i = 0; i < 5; i++) await jalankan();
    const item = await antrean("video-a");
    assert.deepEqual([item.status, item.ig.id, item.fb.id, item.yt.tries, item.yt.id], ["terposting", "ig1", "fbv", 3, undefined]);
    assert.deepEqual([keluarKe("/1/media_publish").length, keluarKe("/2/video_reels").length], [1, 2]);
    assert.equal(keluarKe("/channels/10001/messages").filter((k) => k.isi.includes("video-a")).length, 1);

    const ulang = (nama) => publik().post("/api/promo/queue", { id: "video-a", ulang: nama, postAt: "2026-01-01T00:00:00Z" }, IZIN);
    assert.deepEqual([(await ulang(["ig"])).status, (await ulang(["tiktok"])).status], [409, 400]);
    assert.deepEqual((await ulang(["ig", "yt"])).data.ulang, ["yt"]);
    for (let i = 0; i < 4; i++) await jalankan();
    assert.equal(keluarKe("/1/media_publish").length, 1);
  });

  test("platform yang gagal berhenti di percobaan ketiga walau yang lain masih diproses", async () => {
    let lamaDiproses = true;
    s.palsu["https://graph.facebook.com/"] = (isi, permintaan) => (lamaDiproses && permintaan.url.includes("fields=status_code") ? Response.json({ status_code: "IN_PROGRESS" }) : meta(isi, permintaan));
    await daftarkan("video-lama", { postAt: "2026-01-01T00:00:00Z" });
    for (let i = 0; i < 5; i++) await jalankan();
    const item = await antrean("video-lama");
    assert.deepEqual([item.status, item.yt.tries, item.fb.id, item.ig.id], ["terjadwal", 3, "fbv", undefined]);
    assert.equal(keluarKe("/2/video_reels").length, 2);
    lamaDiproses = false;
    await jalankan();
    assert.equal((await antrean("video-lama")).status, "terposting");
  });

  test("yang belum waktunya, dibatalkan, atau antrean terkunci tidak diposting", async () => {
    await daftarkan("video-nanti", { postAt: "2099-01-01T00:00:00Z" });
    await daftarkan("video-kunci", { postAt: "2026-01-01T00:00:00Z" });
    await s.simpanBerkas("promo/queue.lock", Date.now());
    await jalankan();
    assert.equal(keluarKe("graph.facebook.com").length, 0);
    await s.simpanBerkas("promo/queue.lock", Date.now() - 6 * 60_000);
    await jalankan();
    assert.deepEqual([(await antrean("video-kunci")).ig.container, (await antrean("video-nanti")).ig], ["wadah", undefined]);
  });

  test("tautan video hanya berlaku dengan tanda tangan dan 2 hari", async () => {
    await daftarkan("video-b", { postAt: "2026-01-01T00:00:00Z" });
    await jalankan();
    const isi = keluarKe("/1/media").map((k) => new URLSearchParams(k.isi).get("video_url")).find((u) => u?.includes("video-b"));
    const { pathname, search } = new URL(isi);
    assert.deepEqual(
      await status([publik().get(pathname + search), publik().get(pathname + search.slice(0, -1) + (search.endsWith("0") ? "1" : "0")), publik().get(pathname.replace("video-b", "video-a") + search), publik().get(pathname)]),
      [200, 404, 404, 404],
    );
    await s.jam(new Date(Date.now() + 3 * 86_400_000).toISOString());
    assert.equal((await publik().get(pathname + search)).status, 404);
    await s.jam(null);
  });
});

describe("tombol Discord", () => {
  const tekan = (isi, { kunci = privateKey, admin = false, uid = "222222", server = "111111" } = {}) => {
    const badan = Buffer.from(JSON.stringify({ type: 3, guild_id: server, channel_id: "10003", member: { permissions: admin ? "8" : "0", user: { id: uid } }, message: { id: "9", components: [] }, ...isi }));
    const waktu = "1700000000";
    return publik().post("/api/promo/discord-interactions", new Uint8Array(badan), {
      "content-type": "application/json",
      "x-signature-timestamp": waktu,
      "x-signature-ed25519": sign(null, Buffer.concat([Buffer.from(waktu), badan]), kunci).toString("hex"),
    });
  };
  const tombol = (custom_id, pilihan) => tekan({ data: { custom_id } }, pilihan);

  test("tanda tangan palsu, server lain, dan bukan admin ditolak", async () => {
    await s.simpanBerkas("promo/history.json", [{ id: "vid1" }]);
    assert.equal((await tekan({ type: 1 }, { kunci: generateKeyPairSync("ed25519").privateKey })).status, 401);
    assert.deepEqual((await tekan({ type: 1 })).data, { type: 1 });
    for (const pilihan of [{ uid: "999999" }, { server: "555555", admin: true }]) assert.equal((await tombol("r:vid1:1", pilihan)).data.data.flags, 64);
    assert.equal((await publik().get("/api/promo/history", IZIN)).data.items[0].rating, undefined);
    await tombol("r:vid1:2", { uid: "999999", admin: true });
    assert.equal((await publik().get("/api/promo/history", IZIN)).data.items[0].rating, 2);
  });

  test("artikel disetujui sekali, antrean bisa dibatalkan", async () => {
    await Promise.all([tombol("a:cara-hemat:y")]);
    assert.match((await tombol("a:cara-hemat:y")).data.data.content, /sedang diproses/);
    assert.equal(keluarKe("publish-article.yml").length, 1);
    await tombol("a:artikel-jelek:n");
    assert.match((await tombol("a:artikel-jelek:y")).data.data.content, /sudah ditolak/);
    assert.equal(keluarKe("publish-article.yml").length, 1);

    await daftarkan("video-c", { postAt: "2026-01-01T00:00:00Z" });
    await tombol("q:video-c:x");
    await jalankan();
    const item = await antrean("video-c");
    assert.deepEqual([item.status, item.ig], ["batal", undefined]);
  });

  test("catatan ditempel ke video yang benar", async () => {
    await s.simpanBerkas("promo/history.json", [{ id: "vid1", note: "lama" }, { id: "vid2" }]);
    await tekan({ type: 5, data: { custom_id: "m:vid1", components: [{ components: [{ value: "hook bagus" }] }] } });
    assert.deepEqual((await publik().get("/api/promo/history", IZIN)).data.items.map((i) => i.note), ["lama | hook bagus", undefined]);
  });
});

describe("tombol Telegram", () => {
  const token = createHash("sha256").update(`tg-hook:${RAHASIA_PROMO}`).digest("hex");
  const kait = (isi, kunci = token) => publik().post("/api/promo/telegram-hook", isi, { "x-telegram-bot-api-secret-token": kunci });

  test("hanya token webhook dan chat pemilik yang diterima", async () => {
    await s.simpanBerkas("promo/history.json", [{ id: "vid1", tgMessageId: 42 }]);
    const rating = (dari) => ({ callback_query: { id: "1", data: "r:vid1:3", from: { id: dari }, message: { message_id: 42, chat: { id: dari } } } });
    const item = async () => (await publik().get("/api/promo/history", IZIN)).data.items[0];
    assert.equal((await kait(rating(77), "salah")).status, 401);
    await kait(rating(88));
    assert.equal((await item()).rating, undefined);
    await kait(rating(77));
    assert.equal((await item()).rating, 3);
    for (const chat of [88, 77]) await kait({ message: { message_id: 50, text: `catatan ${chat}`, chat: { id: chat }, reply_to_message: { message_id: 42 } } });
    assert.equal((await item()).note, "catatan 77");
  });

  test("webhook dipasang ulang kalau alamatnya salah", async () => {
    s.palsu["https://api.telegram.org/"] = { ok: true, result: { url: "https://lain.tes" } };
    assert.equal((await publik().get("/api/promo/telegram-webhook", IZIN)).data.fixed, true);
    assert.equal(JSON.parse(keluarKe("/setWebhook")[0].isi).secret_token, token);
  });

  test("video diteruskan ke Discord dan Telegram dengan tombol rating", async () => {
    const [isi, header] = await formulir({ video: new File([new Uint8Array(20)], "a.mp4"), id: "vid1", caption: "<b>Halo</b>", schedule: "1" });
    const { data } = await publik().post("/api/promo/telegram", isi, { ...IZIN, ...header });
    assert.deepEqual([data.ok, data.discord.channel, data.messageId], [true, "video", 5]);
    assert.ok(keluarKe("/channels/10003/messages")[0].isi.includes("r:vid1:1") && keluarKe("/channels/10003/messages")[0].isi.includes("**Halo**"));
    assert.ok(keluarKe("/sendVideo")[0].isi.includes("q:vid1:x"));
  });
});

describe("gambar promo dari Discord", () => {
  const analisis = (isi) => {
    s.palsu["https://openrouter.ai/"] = { choices: [{ message: { content: JSON.stringify({ isi: "Gambar", teks: "", masalah: [], aman: true, judul: "Judul", caption: "Catat dulu", hashtags: ["#hemat"], ...isi }) } }] };
  };
  const unggah = async (id, lain = {}) => {
    const [isi, header] = await formulir({ image: new File([new Uint8Array([0xff, 0xd8, 0xff, 1])], "a.jpg"), id, channel: "10002", pesan: "12345", ...lain });
    return publik().post("/api/promo/gambar", isi, { ...IZIN, ...header });
  };

  test("yang lolos cek langsung diposting sekali, yang bermasalah ditahan", async () => {
    analisis();
    assert.deepEqual(await status([unggah("salah"), unggah("g-10001", { channel: "10001" }), unggah("g-10001", { image: new File(["GIF"], "a.jpg") })]), [400, 400, 400]);
    const { data } = await unggah("g-20001");
    assert.deepEqual([data.aman, data.status, data.ig?.id, data.fb?.id], [true, "terposting", "ig1", "foto1"]);
    assert.deepEqual((await unggah("g-20001")).data, { ok: true, ulang: true });
    assert.equal(keluarKe("/1/media_publish").length, 1);

    analisis({ aman: true, masalah: ["Ada logo bank"] });
    assert.deepEqual([(await unggah("g-20002")).data.status, (await antrean("g-20002")).postAt], ["terjadwal", "2099-01-01T00:00:00.000Z"]);
    await jalankan();
    assert.equal(keluarKe("/1/media_publish").length, 1);
  });

  test("hanya gambar dari pemilik server yang diproses, dan sekali", async () => {
    const pesan = (id, uid, lain = {}) => ({ id, content: "arahan", author: { id: uid }, attachments: [{ url: "https://cdn.discordapp.com/attachments/1/a.png", content_type: "image/png", size: 100 }], ...lain });
    await jalankan();
    pesanDiscord = [pesan("201", "999999"), pesan("202", "333333"), pesan("203", "222222", { attachments: [{ url: "https://jahat.tes/a.png", content_type: "image/png" }] }), pesan("204", "333333", { author: { id: "333333", bot: true } })];
    await jalankan();
    await jalankan();
    assert.deepEqual(keluarKe("gambar-promo.yml").map((k) => JSON.parse(k.isi).inputs.id), ["g-202"]);
  });
});

describe("cek sambungan", () => {
  test("meta-check tidak membocorkan token", async () => {
    const { data, teks } = await publik().get("/api/promo/meta-check", IZIN);
    assert.deepEqual([data.instagram, data.facebook], [{ ok: true, username: "leosiqra" }, { ok: true, name: "Halaman" }]);
    assert.ok(!teks.includes("EAA"));
  });
});
