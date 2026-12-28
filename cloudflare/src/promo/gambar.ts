import { type Env } from "../dasar/env";
import { isPromoAuthorized } from "./izin";
import { json } from "../dasar/http";
import { discordChannels } from "../notifikasi/telegram";
import { loadPromoQueue, savePromoQueue } from "./simpanan-antrean";
import { analisisGambarPromo } from "./analisis-gambar";
import { promoImageUrl } from "./media";
import { HANDLES as PROMO_HANDLES } from "../../../promo/content.mjs";
import { nowIso } from "../dasar/umum";
import { promoPostingEnabled } from "./antrean";
import { discordReply } from "./gambar-discord";
import { discordRow, discordButton } from "./discord";
import { processPromoQueue } from "./posting";

const PROMO_GAMBAR_TAHAN = "2099-01-01T00:00:00.000Z";
const GAMBAR_ID_RE = /^g-\d{5,25}$/;

export async function handlePromoGambar(request: Request, env: Env) {
  if (!isPromoAuthorized(request, env)) return json({ error: "Unauthorized" }, { status: 401 });
  if (!env.FILES_BUCKET) return json({ error: "Penyimpanan belum dikonfigurasi." }, { status: 503 });
  const form = await request.formData().catch(() => null);
  const image = form?.get("image");
  const id = String(form?.get("id") ?? "");
  const channelId = String(form?.get("channel") ?? "");
  const pesan = String(form?.get("pesan") ?? "");
  if (!form || !(image instanceof File) || !GAMBAR_ID_RE.test(id) || !/^\d{5,25}$/.test(channelId) || !/^\d{5,25}$/.test(pesan)) {
    return json({ error: "Form tidak valid." }, { status: 400 });
  }
  if (channelId !== discordChannels(env).gambar) return json({ error: "Channel tidak dikenali." }, { status: 400 });
  if (image.size > 8 * 1024 * 1024) return json({ error: "Gambar terlalu besar." }, { status: 413 });
  const head = new Uint8Array(await image.slice(0, 3).arrayBuffer());
  if (head[0] !== 0xff || head[1] !== 0xd8 || head[2] !== 0xff) return json({ error: "Gambar harus JPEG." }, { status: 400 });
  if ((await loadPromoQueue(env)).some((x) => x.id === id)) return json({ ok: true, ulang: true });
  try {
    await env.FILES_BUCKET.put(`promo/images/${id}.jpg`, await image.arrayBuffer(), { httpMetadata: { contentType: "image/jpeg" } });
    const a = await analisisGambarPromo(env, await promoImageUrl(env, id), String(form.get("arahan") ?? ""));
    const caption = `${a.caption}\n\n📲 Coba gratis 14 hari: ${PROMO_HANDLES.site}\n\n${a.hashtags.join(" ")}`;
    const items = await loadPromoQueue(env);
    if (items.some((x) => x.id === id)) return json({ ok: true, ulang: true });
    items.push({
      id,
      jenis: "gambar",
      title: a.judul,
      caption,
      postAt: a.aman ? nowIso() : PROMO_GAMBAR_TAHAN,
      status: "terjadwal",
      createdAt: nowIso(),
      discord: { channel: channelId, message: pesan },
    });
    await savePromoQueue(env, items);
    const on = promoPostingEnabled(env);
    const tujuan = [on.ig && "Instagram", on.fb && "Facebook", on.th && "Threads"].filter(Boolean).join(", ") || "(belum ada sosmed yang aktif)";
    const bingkai = String(form.get("bingkai") ?? "");
    const info = [
      `🔍 **Analisis:** ${a.isi}`,
      a.teks ? `**Tulisan di gambar:** ${a.teks}` : "",
      bingkai ? `🖼️ ${bingkai.slice(0, 160)}` : "",
      a.aman
        ? `✅ **Lolos cek.** Langsung diposting ke ${tujuan}. Link-nya menyusul di sini.`
        : `⚠️ **Ditahan dulu, ada yang perlu dicek:**\n${a.masalah.map((m) => `• ${m}`).join("\n")}\nTekan 🚀 kalau tetap mau diposting ke ${tujuan}.`,
      "",
      `**Caption:**\n${caption}`,
    ].filter((x) => x !== "").join("\n");
    await discordReply(
      env,
      channelId,
      pesan,
      info,
      a.aman ? [discordRow(discordButton("⛔ Batal posting", `q:${id}:x`, 4))] : [discordRow(discordButton("🚀 Posting tetap", `q:${id}:p`, 3), discordButton("⛔ Batal", `q:${id}:x`, 4))]
    );
    if (a.aman) await processPromoQueue(env);
    const after = (await loadPromoQueue(env)).find((x) => x.id === id);
    return json({ ok: true, aman: a.aman, masalah: a.masalah, status: after?.status, ig: after?.ig, fb: after?.fb, th: after?.th });
  } catch (err) {
    const why = String(err instanceof Error ? err.message : err).slice(0, 200);
    await discordReply(env, channelId, pesan, `⚠️ Gambar ini belum bisa diproses: ${why}. Tidak ada yang diposting. Coba kirim ulang.`).catch(() => null);
    return json({ error: why }, { status: 502 });
  }
}
