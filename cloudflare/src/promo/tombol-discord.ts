import { type Env } from "../dasar/env";
import { type DiscordRow, discordRow } from "./discord";
import { json } from "../dasar/http";
import { handlePinDiscord } from "../keamanan/pin-discord";
import { DISCORD_API } from "../notifikasi/telegram";
import { promoHistoryLoad, promoHistorySave } from "./riwayat";
import { nowIso } from "../dasar/umum";
import { PROMO_RATINGS, PROMO_SLUG_RE } from "./tetapan";
import { setPromoQueueStatus } from "./antrean";
import { approvePromoArticle } from "./artikel";

const hexBytes = (hex: string) => new Uint8Array((hex.match(/../g) ?? []).map((h) => parseInt(h, 16)));

const verifyDiscordSignature = async (request: Request, env: Env, body: string) => {
  const sig = request.headers.get("x-signature-ed25519") ?? "";
  const ts = request.headers.get("x-signature-timestamp") ?? "";
  if (!env.DISCORD_PUBLIC_KEY || !/^[0-9a-f]{64}$/i.test(env.DISCORD_PUBLIC_KEY) || !/^[0-9a-f]{128}$/i.test(sig) || !/^\d{1,12}$/.test(ts)) return false;
  const key = await crypto.subtle.importKey("raw", hexBytes(env.DISCORD_PUBLIC_KEY), { name: "Ed25519" }, false, ["verify"]);
  return crypto.subtle.verify({ name: "Ed25519" }, key, hexBytes(sig), new TextEncoder().encode(ts + body));
};

type DiscordInteraction = {
  type: number;
  guild_id?: string;
  channel_id?: string;
  member?: { permissions?: string; user?: { id?: string } };
  user?: { id?: string };
  data?: { custom_id?: string; components?: { components?: { custom_id?: string; value?: string }[] }[] };
  message?: { id?: string; components?: DiscordRow[] };
};

export async function handlePromoDiscordInteractions(request: Request, env: Env) {
  const body = await request.text();
  if (body.length > 100_000 || !(await verifyDiscordSignature(request, env, body).catch(() => false))) {
    return new Response("invalid request signature", { status: 401 });
  }
  let it: DiscordInteraction;
  try {
    it = JSON.parse(body) as DiscordInteraction;
  } catch {
    return new Response("bad request", { status: 400 });
  }
  if (it.type === 1) return json({ type: 1 });

  const reply = (content: string, ephemeral = false) =>
    json({ type: 4, data: { content: content.slice(0, 1900), flags: ephemeral ? 64 : 0, allowed_mentions: { parse: [] } } });

  if (env.DISCORD_GUILD_ID && it.guild_id !== env.DISCORD_GUILD_ID) return reply("Server ini tidak dikenali.", true);
  const uid = it.member?.user?.id ?? it.user?.id ?? "";
  const owners = (env.DISCORD_OWNER_IDS ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  let isAdmin = false;
  try {
    isAdmin = (BigInt(it.member?.permissions ?? "0") & 8n) === 8n;
  } catch {
    isAdmin = false;
  }
  if (!isAdmin && !owners.includes(uid)) return reply("Hanya admin server yang bisa memakai tombol ini.", true);

  const cid = String(it.data?.custom_id ?? "");
  if (cid.startsWith("p:")) {
    const kotak = (it.data?.components ?? []).flatMap((baris) => baris.components ?? []);
    return handlePinDiscord(env, { jenis: it.type, id: cid, uid, isian: Object.fromEntries(kotak.map((k) => [k.custom_id ?? "", String(k.value ?? "")])) });
  }
  const rows = (it.message?.components ?? []).map((row) => ({ ...row, components: row.components.map((b) => ({ ...b })) }));
  const editButtons = async (next: DiscordRow[]) => {
    if (!it.channel_id || !it.message?.id || !env.DISCORD_BOT_TOKEN) return;
    await fetch(`${DISCORD_API}/channels/${it.channel_id}/messages/${it.message.id}`, {
      method: "PATCH",
      headers: { authorization: `Bot ${env.DISCORD_BOT_TOKEN}`, "content-type": "application/json" },
      body: JSON.stringify({ components: next }),
    }).catch(() => null);
  };
  const statusRow = (prefix: string, label: string, ref: string) =>
    rows.map((row) =>
      row.components.some((b) => b.custom_id?.startsWith(prefix))
        ? discordRow(
            ...row.components.filter((b) => !b.custom_id?.startsWith(prefix)),
            { type: 2, style: 2, label: label.slice(0, 80), custom_id: `n:${ref}`, disabled: true }
          )
        : row
    );

  if (it.type === 3) {
    let m: RegExpExecArray | null;
    if ((m = /^c:([A-Za-z0-9_-]{4,40})$/.exec(cid))) {
      return json({
        type: 9,
        data: {
          custom_id: `m:${m[1]}`,
          title: "Catatan untuk video ini",
          components: [{ type: 1, components: [{ type: 4, custom_id: "note", label: "Catatan buat tim konten", style: 2, min_length: 2, max_length: 500, required: true, placeholder: "mis. hook-nya kepanjangan, suaranya enak" }] }],
        },
      });
    }
    if ((m = /^r:([A-Za-z0-9_-]{4,40}):([1-3])$/.exec(cid))) {
      const items = await promoHistoryLoad(env);
      const item = items.find((x) => x.id === m![1]);
      if (!item) return reply("Video ini tidak ada di riwayat.", true);
      item.rating = Number(m[2]);
      item.ratedAt = nowIso();
      await promoHistorySave(env, items);
      await editButtons(
        rows.map((row) => ({
          ...row,
          components: row.components.map((b) => {
            const mm = /^r:[A-Za-z0-9_-]{4,40}:([1-3])$/.exec(b.custom_id ?? "");
            return mm ? { ...b, label: (mm[1] === m![2] ? "✅ " : "") + PROMO_RATINGS[Number(mm[1]) - 1], style: mm[1] === m![2] ? 1 : 2 } : b;
          }),
        }))
      );
      return reply(`✅ Rating tersimpan: ${PROMO_RATINGS[item.rating - 1]}. Tim konten memakai ini untuk video besok. Mau kasih catatan? Tekan 📝 Catatan.`);
    }
    if ((m = /^q:([A-Za-z0-9_-]{4,40}):([xp])$/.exec(cid))) {
      const text = await setPromoQueueStatus(env, m[1], m[2] === "x" ? "batal" : "sekarang");
      const label = text.startsWith("⛔") ? "⛔ Posting dibatalkan" : text.startsWith("🚀") ? "🚀 Akan diposting ±10 menit" : text.startsWith("Sudah") ? "✅ Sudah terposting" : null;
      if (label) await editButtons(statusRow("q:", label, m[1]));
      return reply(text);
    }
    if ((m = /^a:([a-z0-9-]{3,50}):([yn])$/.exec(cid)) && PROMO_SLUG_RE.test(m[1])) {
      const r = await approvePromoArticle(env, m[1], m[2] === "y");
      if (r.label) await editButtons(statusRow("a:", r.label, m[1]));
      return reply(r.text);
    }
    if (cid.startsWith("n:")) return reply("Sudah diproses.", true);
    return reply("Tombol tidak dikenali.", true);
  }

  if (it.type === 5) {
    const m = /^m:([A-Za-z0-9_-]{4,40})$/.exec(cid);
    const note = String(it.data?.components?.[0]?.components?.[0]?.value ?? "").trim();
    if (!m || !note) return reply("Catatan kosong, tidak disimpan.", true);
    const items = await promoHistoryLoad(env);
    const item = items.find((x) => x.id === m[1]);
    if (!item) return reply("Video ini tidak ada di riwayat.", true);
    item.note = [item.note, note.slice(0, 500)].filter(Boolean).join(" | ").slice(-1000);
    await promoHistorySave(env, items);
    return reply(`📝 Catatan disimpan, dipakai tim konten besok:\n> ${note.slice(0, 500).replace(/\n/g, "\n> ")}`);
  }
  return reply("Interaksi tidak dikenali.", true);
}
