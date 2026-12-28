import { type Env } from "../dasar/env";
import { requireSession } from "../akun/akses";
import { todayWIB, nowIso, generateId } from "../dasar/umum";
import { json, parseJson } from "../dasar/http";
import { STORY_DATE_RE } from "../dasar/hari-wib";
import { isRealDateStr } from "../dasar/masukan";
import { storyDaySummary, STORY_TEXT_MAX, STORY_PHOTO_MAX_BYTES, STORY_STYLES, storyImagePrompt, storiesTableMissing } from "./isi";
import { storyAiQuota, STORY_AI_FREE, STORY_AI_PRICE } from "../ai/jatah-cerita";
import { userTier } from "../langganan/paket-user";
import { sniffImageType } from "../dasar/gambar";
import { checkAiParseRateLimit } from "../dasar/batas";
import { spendCoins, coinTableMissing, refundCoins } from "../langganan/belanja-koin";
import { fmtLsq } from "../langganan/koin";
import { generateStoryImage, StoryAiError } from "../ai/gambar";

export async function handleMemberStories(request: Request, env: Env, url: URL) {
  const authResult = await requireSession(env, request);
  if (authResult.error) return authResult.error;
  const user = authResult.session.user;
  const userId = user.id;
  const parts = url.pathname.split("/").filter(Boolean);
  const date = parts[3];
  const sub = parts[4];
  const imgResponse = (obj: R2ObjectBody) =>
    new Response(obj.body, { headers: { "content-type": obj.httpMetadata?.contentType || "image/jpeg", "cache-control": "private, max-age=86400", "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'; sandbox" } });
  try {
    if (!date && request.method === "GET") {
      const year = /^\d{4}$/.test(url.searchParams.get("year") ?? "") ? url.searchParams.get("year")! : todayWIB().slice(0, 4);
      const rows = await env.DB.prepare(
        "SELECT date, mood, text, CASE WHEN photo_key IS NULL THEN 0 ELSE 1 END AS has_photo, CASE WHEN ai_key IS NULL THEN 0 ELSE 1 END AS has_ai, updated_at FROM stories WHERE user_id = ? AND substr(date, 1, 4) = ? ORDER BY date DESC"
      ).bind(userId, year).all();
      const spend = await env.DB.prepare(
        "SELECT substr(date, 1, 10) AS d, ROUND(SUM(COALESCE(amount_idr, amount))) AS s FROM transactions WHERE user_id = ? AND type = 'pengeluaran' AND substr(date, 1, 4) = ? GROUP BY d"
      ).bind(userId, year).all<{ d: string; s: number }>();
      const recent = await env.DB.prepare("SELECT date FROM stories WHERE user_id = ? AND date <= ? ORDER BY date DESC LIMIT 400").bind(userId, todayWIB()).all<{ date: string }>();
      const set = new Set((recent.results ?? []).map((r) => r.date));
      let streak = 0;
      for (let d = 0; d < 400; d++) {
        const key = new Date(Date.now() + 7 * 3600_000 - d * 86400_000).toISOString().slice(0, 10);
        if (set.has(key)) streak += 1;
        else if (d > 0) break;
      }
      return json({ items: rows.results ?? [], spend: Object.fromEntries((spend.results ?? []).map((r) => [r.d, r.s])), streak, total: set.size, ready: true });
    }
    if (!date || !STORY_DATE_RE.test(date) || !isRealDateStr(date) || date > todayWIB() || date < "2000-01-01") return json({ error: "Tanggal tidak valid." }, { status: 400 });
    const row = await env.DB.prepare("SELECT date, mood, text, photo_key, ai_key, updated_at FROM stories WHERE user_id = ? AND date = ?").bind(userId, date).first<{ date: string; mood: number | null; text: string | null; photo_key: string | null; ai_key: string | null; updated_at: string }>();
    const ensureRow = () => env.DB.prepare("INSERT OR IGNORE INTO stories (user_id, date, created_at, updated_at) VALUES (?, ?, ?, ?)").bind(userId, date, nowIso(), nowIso()).run();

    if (!sub && request.method === "GET") {
      return json({
        story: row ? { date: row.date, mood: row.mood, text: row.text, has_photo: Boolean(row.photo_key), has_ai: Boolean(row.ai_key), updated_at: row.updated_at } : null,
        summary: await storyDaySummary(env, userId, date),
        ai: await storyAiQuota(env, userId, await userTier(env, userId)),
      });
    }
    if (!sub && request.method === "PUT") {
      const raw = await parseJson<Record<string, unknown>>(request);
      const mood = raw.mood === null ? null : Number.isInteger(raw.mood) && (raw.mood as number) >= 1 && (raw.mood as number) <= 5 ? (raw.mood as number) : undefined;
      const text = typeof raw.text === "string" ? raw.text.replace(/[\u0000-\u0008\u000b-\u001f]/g, "").trim().slice(0, STORY_TEXT_MAX) : undefined;
      if (raw.mood !== undefined && mood === undefined) return json({ error: "Mood tidak valid." }, { status: 400 });
      if (mood === undefined && text === undefined) return json({ error: "Tidak ada yang disimpan." }, { status: 400 });
      const now = nowIso();
      await env.DB.prepare(
        `INSERT INTO stories (user_id, date, mood, text, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(user_id, date) DO UPDATE SET mood = CASE WHEN ? THEN excluded.mood ELSE stories.mood END,
           text = CASE WHEN ? THEN excluded.text ELSE stories.text END, updated_at = excluded.updated_at`
      ).bind(userId, date, mood ?? null, text ?? null, now, now, mood !== undefined ? 1 : 0, text !== undefined ? 1 : 0).run();
      return json({ ok: true });
    }
    if (!sub && request.method === "DELETE") {
      if (!row) return json({ error: "Cerita tidak ditemukan." }, { status: 404 });
      await env.DB.prepare("DELETE FROM stories WHERE user_id = ? AND date = ?").bind(userId, date).run();
      const keys = [row.photo_key, row.ai_key].filter((k): k is string => Boolean(k));
      if (keys.length && env.FILES_BUCKET) await env.FILES_BUCKET.delete(keys).catch(() => undefined);
      return json({ ok: true });
    }

    if (sub === "photo" || sub === "ai") {
      const col = sub === "photo" ? "photo_key" : "ai_key";
      const current = sub === "photo" ? row?.photo_key : row?.ai_key;
      if (request.method === "GET") {
        if (!current) return json({ error: "Belum ada gambar." }, { status: 404 });
        const obj = await env.FILES_BUCKET?.get(current);
        if (!obj) return json({ error: "Gambar tidak ada." }, { status: 404 });
        return imgResponse(obj);
      }
      if (request.method === "DELETE") {
        if (!current) return json({ ok: true });
        await env.DB.prepare(`UPDATE stories SET ${col} = NULL, updated_at = ? WHERE user_id = ? AND date = ?`).bind(nowIso(), userId, date).run();
        await env.FILES_BUCKET?.delete(current).catch(() => undefined);
        return json({ ok: true });
      }
    }
    if (sub === "photo" && request.method === "PUT") {
      if (!env.FILES_BUCKET) return json({ error: "Penyimpanan foto belum aktif." }, { status: 503 });
      const payload = await parseJson<{ imageBase64?: unknown }>(request);
      if (typeof payload.imageBase64 !== "string" || !payload.imageBase64) return json({ error: "Foto wajib dikirim." }, { status: 400 });
      if (payload.imageBase64.length > Math.ceil((STORY_PHOTO_MAX_BYTES * 4) / 3) + 100) return json({ error: "Foto terlalu besar (maks 2 MB)." }, { status: 413 });
      let bytes: Uint8Array;
      try {
        const binary = atob(payload.imageBase64.replace(/^data:[^,]*,/, "").replace(/\s/g, ""));
        bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
      } catch {
        return json({ error: "Foto tidak terbaca." }, { status: 400 });
      }
      if (bytes.length > STORY_PHOTO_MAX_BYTES) return json({ error: "Foto terlalu besar (maks 2 MB)." }, { status: 413 });
      const type = sniffImageType(bytes);
      if (!type) return json({ error: "Format foto harus JPG, PNG, atau WebP." }, { status: 400 });
      const key = `stories/${userId}/${date}-p-${generateId().slice(0, 8)}`;
      await ensureRow();
      await env.FILES_BUCKET.put(key, bytes, { httpMetadata: { contentType: type } });
      await env.DB.prepare("UPDATE stories SET photo_key = ?, updated_at = ? WHERE user_id = ? AND date = ?").bind(key, nowIso(), userId, date).run();
      if (row?.photo_key) await env.FILES_BUCKET.delete(row.photo_key).catch(() => undefined);
      return json({ ok: true });
    }
    if (sub === "ai" && request.method === "POST") {
      if (!env.FILES_BUCKET) return json({ error: "Penyimpanan gambar belum aktif." }, { status: 503 });
      const text = (row?.text ?? "").trim();
      const aiRaw = await parseJson<Record<string, unknown>>(request).catch(() => ({} as Record<string, unknown>));
      const style = typeof aiRaw.style === "string" && STORY_STYLES[aiRaw.style] ? aiRaw.style : "anime";
      let photo: { bytes: Uint8Array; type: string } | null = null;
      if (row?.photo_key) {
        const obj = await env.FILES_BUCKET.get(row.photo_key);
        if (obj) {
          const bytes = new Uint8Array(await obj.arrayBuffer());
          const type = sniffImageType(bytes);
          if (type) photo = { bytes, type };
        }
      }
      if (!photo && text.length < 8) return json({ error: "Tambahkan foto atau tulis ceritanya dulu (minimal satu kalimat)." }, { status: 400 });
      if (!(await checkAiParseRateLimit(env, userId))) return json({ error: "Terlalu sering. Coba lagi sebentar lagi." }, { status: 429 });
      const today = todayWIB().slice(0, 7);
      const tier = await userTier(env, userId);
      const free = STORY_AI_FREE[tier];
      let charged: "free" | "coin" | null = null;
      const chargeKey = `story_ai:${userId}:${generateId()}`;
      if (free > 0) {
        const res = await env.DB.prepare(
          `UPDATE users SET metadata_json = json_set(CASE WHEN json_valid(metadata_json) THEN metadata_json ELSE '{}' END, '$.storyAi',
              json_object('day', ?, 'n', CASE WHEN json_valid(metadata_json) AND json_extract(metadata_json, '$.storyAi.day') = ? THEN COALESCE(json_extract(metadata_json, '$.storyAi.n'), 0) + 1 ELSE 1 END))
            WHERE id = ? AND COALESCE(CASE WHEN json_valid(metadata_json) AND json_extract(metadata_json, '$.storyAi.day') = ? THEN json_extract(metadata_json, '$.storyAi.n') END, 0) < ?`
        ).bind(today, today, userId, today, free).run();
        if (res.meta.changes) charged = "free";
      }
      if (!charged) {
        try {
          if ((await spendCoins(env, { userId, amount: STORY_AI_PRICE, kind: "story_ai", idemKey: chargeKey, note: `Ilustrasi Cerita ${date}` })) === "ok") charged = "coin";
        } catch (e) {
          if (!coinTableMissing(e)) throw e;
        }
      }
      if (!charged) return json({ error: `${free > 0 ? "Jatah gratis bulan ini habis. " : ""}Ilustrasi ${fmtLsq(STORY_AI_PRICE)} — saldo LSQ-mu belum cukup. Top up di Profil › Leosiqra Coin.`, code: "no_coins" }, { status: 402 });
      try {
        const img = await generateStoryImage(env, storyImagePrompt(text, row?.mood ?? null, style, Boolean(photo)), photo);
        const key = `stories/${userId}/${date}-ai-${generateId().slice(0, 8)}`;
        await env.FILES_BUCKET.put(key, img.bytes, { httpMetadata: { contentType: img.type } });
        await env.DB.prepare("UPDATE stories SET ai_key = ?, updated_at = ? WHERE user_id = ? AND date = ?").bind(key, nowIso(), userId, date).run();
        if (row?.ai_key) await env.FILES_BUCKET.delete(row.ai_key).catch(() => undefined);
      } catch (e) {
        if (charged === "free") {
          await env.DB.prepare(
            "UPDATE users SET metadata_json = json_set(metadata_json, '$.storyAi.n', MAX(0, COALESCE(json_extract(metadata_json, '$.storyAi.n'), 1) - 1)) WHERE id = ? AND json_valid(metadata_json) AND json_extract(metadata_json, '$.storyAi.day') = ?"
          ).bind(userId, today).run().catch(() => undefined);
        } else {
          await refundCoins(env, userId, STORY_AI_PRICE, "story_ai", chargeKey, `Pengembalian ilustrasi ${date}`).catch(() => undefined);
        }
        if (!(e instanceof StoryAiError)) console.error("Ilustrasi Cerita gagal:", e instanceof Error ? e.message : String(e));
        return json({ error: e instanceof StoryAiError ? e.message : "Gagal membuat ilustrasi. Coba lagi sebentar lagi." }, { status: 502 });
      }
      return json({ ok: true, charged, ai: await storyAiQuota(env, userId, tier).catch(() => null) });
    }
    return json({ error: "Not found" }, { status: 404 });
  } catch (e) {
    if (storiesTableMissing(e)) {
      if (request.method === "GET" && !date) return json({ items: [], spend: {}, streak: 0, total: 0, ready: false });
      return json({ error: "Cerita Hari Ini belum aktif (menunggu pembaruan database). Coba lagi nanti." }, { status: 503 });
    }
    if (e instanceof Error && e.message === "Payload JSON tidak valid.") return json({ error: "Payload JSON tidak valid." }, { status: 400 });
    throw e;
  }
}
