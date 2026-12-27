// Rapikan server Discord tim Leosiqra (idempoten, boleh dijalankan ulang):
// hapus channel lama (di luar daftar tim), atur kategori + nama ber-emoji + topik,
// ikon server & avatar bot = logo Leosiqra, channel #selamat-datang + panduan yang di-pin,
// keluarkan bot lama yang tidak dipakai. ID channel tim TIDAK berubah (DISCORD_CHANNELS
// di wrangler.toml tetap berlaku).
//   DISCORD_BOT_TOKEN=… node promo/discord-rapikan.mjs [--hapus-lama]
import fs from "node:fs";

const API = "https://discord.com/api/v10";
const GUILD = "1534276950078783498";
const BOT_KITA = "1586669011784171624";
const TOKEN = process.env.DISCORD_BOT_TOKEN;
if (!TOKEN) throw new Error("DISCORD_BOT_TOKEN kosong");
const HAPUS = process.argv.includes("--hapus-lama");

const call = async (method, path, body) => {
  for (let i = 0; i < 5; i++) {
    const res = await fetch(`${API}${path}`, {
      method,
      headers: { authorization: `Bot ${TOKEN}`, ...(body ? { "content-type": "application/json" } : {}), "x-audit-log-reason": "Rapikan server Leosiqra" },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (res.status === 429) {
      const d = await res.json().catch(() => ({}));
      await new Promise((r) => setTimeout(r, Math.ceil((d.retry_after ?? 2) * 1000) + 300));
      continue;
    }
    if (res.status === 204) return null;
    const d = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(`${method} ${path} → ${res.status} ${JSON.stringify(d).slice(0, 200)}`);
    return d;
  }
  throw new Error(`${method} ${path} → kena rate limit terus`);
};

// Kanal tim (ID tetap) → nama, topik, kategori.
const TIM = {
  video: { id: "1586706304108593182", name: "🎬・konten-video", topic: "Video promo harian dari Tim Konten. Kasih rating 🔥/👍/👎 atau 📝 Catatan; ⛔/🚀 buat atur posting 19:00.", cat: "konten" },
  gambar: { id: "1586706311272464465", name: "🖼️・gambar-promo", topic: "Upload gambar promo (PNG/JPG) di sini. Bot cek tulisan & klaimnya, bikin caption, lalu posting ke Instagram, Facebook, Threads.", cat: "konten" },
  artikel: { id: "1586706317937213521", name: "✍️・artikel-ceo", topic: "Draf artikel blog dari CEO Pertumbuhan. Tinggal ✅ Terbitkan atau ❌ Tolak.", cat: "konten" },
  dev: { id: "1586706324123689002", name: "🛠️・dev-it", topic: "Temuan, patch, dan antrean merge dari Tim Developer & IT.", cat: "tim" },
  deploy: { id: "1586706330234789930", name: "🚀・deploy", topic: "Laporan tiap kali website & server Leosiqra di-deploy.", cat: "tim" },
  laporan: { id: "1586706336274718791", name: "📊・laporan", topic: "Laporan routine, hasil posting sosmed, dan metrik.", cat: "tim" },
  peringatan: { id: "1586706342419234891", name: "🚨・peringatan", topic: "Ada yang gagal dan perlu dilihat.", cat: "penting" },
  admin: { id: "1586706348656034026", name: "🔐・admin", topic: "Permintaan akses dan pembayaran member baru.", cat: "penting" },
};
const KATEGORI = [
  { key: "mulai", name: "👋 MULAI", reuse: null },
  { key: "konten", name: "🎬 KONTEN & PROMOSI", reuse: "1586706299062714417" },
  { key: "tim", name: "🛠️ TIM & SISTEM", reuse: null },
  { key: "penting", name: "🚨 PENTING", reuse: null },
];

const main = async () => {
  const awal = await call("GET", `/guilds/${GUILD}/channels`);
  const idTim = new Set([...Object.values(TIM).map((c) => c.id), ...KATEGORI.map((k) => k.reuse).filter(Boolean)]);

  // 1) Kategori
  const kat = {};
  for (const [i, k] of KATEGORI.entries()) {
    const ada = k.reuse ? awal.find((c) => c.id === k.reuse) : awal.find((c) => c.type === 4 && c.name === k.name);
    kat[k.key] = ada ? (await call("PATCH", `/channels/${ada.id}`, { name: k.name, position: i })).id : (await call("POST", `/guilds/${GUILD}/channels`, { name: k.name, type: 4, position: i })).id;
    idTim.add(kat[k.key]);
    console.log(`kategori ${k.name} → ${kat[k.key]}`);
  }

  // 2) #selamat-datang
  let sambut = awal.find((c) => c.type === 0 && /selamat-datang$/.test(c.name));
  const sambutBody = { name: "👋・selamat-datang", topic: "Peta server tim Leosiqra: channel mana untuk apa.", parent_id: kat.mulai, position: 0 };
  sambut = sambut ? await call("PATCH", `/channels/${sambut.id}`, sambutBody) : await call("POST", `/guilds/${GUILD}/channels`, { ...sambutBody, type: 0 });
  idTim.add(sambut.id);
  // Hanya admin yang menulis di #selamat-datang.
  await call("PUT", `/channels/${sambut.id}/permissions/${GUILD}`, { type: 0, allow: "0", deny: String(1n << 11n) });

  // 3) Kanal tim
  let pos = 1;
  for (const c of Object.values(TIM)) {
    await call("PATCH", `/channels/${c.id}`, { name: c.name, topic: c.topic, parent_id: kat[c.cat], position: pos++ });
    console.log(`channel ${c.name}`);
  }

  // 4) Hapus channel lama
  const lama = awal.filter((c) => !idTim.has(c.id));
  for (const c of [...lama].sort((a, b) => (a.type === 4) - (b.type === 4))) {
    if (HAPUS) await call("DELETE", `/channels/${c.id}`);
    console.log(`${HAPUS ? "dihapus" : "akan dihapus"}: ${c.type === 4 ? "[kategori] " : "#"}${c.name}`);
  }

  // 5) Bot lama (role terkelola milik bot lain) → dikeluarkan
  const roles = await call("GET", `/guilds/${GUILD}/roles`);
  for (const r of roles) {
    const botId = r.tags?.bot_id;
    if (!botId || botId === BOT_KITA) continue;
    if (!HAPUS) {
      console.log(`akan dikeluarkan: bot ${r.name}`);
      continue;
    }
    await call("DELETE", `/guilds/${GUILD}/members/${botId}`)
      .then(() => console.log(`dikeluarkan: bot ${r.name}`))
      .catch((e) => console.log(`gagal keluarkan bot ${r.name} (role-nya di atas bot kita? keluarkan manual): ${e.message}`));
  }

  // 6) Ikon server, avatar bot
  const logo = `data:image/png;base64,${fs.readFileSync(new URL("../public/images/Logo-new.png", import.meta.url)).toString("base64")}`;
  await call("PATCH", `/guilds/${GUILD}`, { name: "Leosiqra", icon: logo, system_channel_id: sambut.id, system_channel_flags: 0b1111 });
  console.log("ikon server & channel sistem diperbarui");
  const me = await call("GET", "/users/@me");
  if (!me.avatar) {
    await call("PATCH", "/users/@me", { avatar: logo }).then(() => console.log("avatar bot dipasang")).catch((e) => console.log(`avatar bot: ${e.message}`));
  }

  // 7) Panduan (embed) di #selamat-datang — diedit kalau sudah ada, lalu di-pin.
  const m = (k) => `<#${TIM[k].id}>`;
  const embed = {
    color: 0x4f46e5,
    title: "Markas Tim Leosiqra",
    description:
      "Semua kabar tim masuk otomatis ke sini: video promo, gambar, artikel, laporan deploy, sampai member baru.\nTombol di bawah pesan bot langsung jalan, hasilnya dipakai tim besok paginya.",
    fields: [
      { name: "🎬 Konten & promosi", value: `${m("video")} video harian · rating 🔥/👍/👎, 📝 Catatan, ⛔/🚀 jadwal posting\n${m("gambar")} upload gambar → dicek, dibuatkan caption, diposting ke IG/FB/Threads\n${m("artikel")} draf artikel · ✅ Terbitkan / ❌ Tolak` },
      { name: "🛠️ Tim & sistem", value: `${m("dev")} temuan & patch Tim Developer\n${m("deploy")} laporan deploy website\n${m("laporan")} laporan routine, hasil posting, metrik` },
      { name: "🚨 Penting", value: `${m("peringatan")} ada yang gagal\n${m("admin")} permintaan akses & pembayaran` },
      { name: "Upload gambar promo", value: "PNG/JPG/WEBP maks 8 MB. Tulis arahan di pesan yang sama kalau perlu, misal *promo scan struk*. Klaim yang tidak ada di app akan ditahan dulu." },
    ],
    footer: { text: "leosiqra.com · @leosiqra_official" },
  };
  const pins = await call("GET", `/channels/${sambut.id}/pins`);
  const lamaPin = pins.find((p) => p.author?.id === BOT_KITA && p.embeds?.[0]?.title === embed.title);
  if (lamaPin) {
    await call("PATCH", `/channels/${sambut.id}/messages/${lamaPin.id}`, { embeds: [embed] });
    console.log("panduan diperbarui");
  } else {
    const msg = await call("POST", `/channels/${sambut.id}/messages`, { embeds: [embed], allowed_mentions: { parse: [] } });
    await call("PUT", `/channels/${sambut.id}/pins/${msg.id}`);
    console.log("panduan dikirim & di-pin");
  }

  const akhir = await call("GET", `/guilds/${GUILD}/channels`);
  console.log("\n== SERVER SEKARANG");
  for (const c of akhir.filter((c) => c.type === 4).sort((a, b) => a.position - b.position)) {
    console.log(c.name);
    for (const ch of akhir.filter((x) => x.parent_id === c.id).sort((a, b) => a.position - b.position)) console.log(`  #${ch.name}`);
  }
  for (const ch of akhir.filter((x) => x.type !== 4 && !x.parent_id)) console.log(`(tanpa kategori) #${ch.name}`);
};

main().catch((e) => {
  console.error(`✗ ${e.message}`);
  process.exit(1);
});
