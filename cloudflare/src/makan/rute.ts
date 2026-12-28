import { type Env } from "../dasar/env";
import { requireSession } from "../akun/akses";
import { todayWIB, nowIso, generateId } from "../dasar/umum";
import { STORY_DATE_RE } from "../dasar/hari-wib";
import { isRealDateStr } from "../dasar/masukan";
import {
  mealMondayOf,
  type MealItem,
  cleanMealItems,
  mealsTableMissing,
  MEAL_FOOD_CATEGORY,
  mealText,
  type MealSlot,
  MEAL_SLOTS,
  mealSlotOf,
  mealNum,
  MEAL_PHOTO_MAX_BYTES,
  MEALS_NOT_READY,
} from "./isi";
import { mealShift, readMealTarget } from "./target";
import { userTier, isProTier } from "../langganan/paket-user";
import { aiQuotaUsed, AI_LIMITS } from "../ai/kuota";
import { json, parseJson } from "../dasar/http";
import { MEAL_AI_PRICE } from "./analisis";
import { coinBalances } from "../langganan/saldo-koin";
import { sniffImageType } from "../dasar/gambar";
import { quickTxBalanceStatements } from "../uang/catat";

export async function handleMemberMeals(request: Request, env: Env, url: URL) {
  const auth = await requireSession(env, request);
  if (auth.error) return auth.error;
  const userId = auth.session.user.id;
  const parts = url.pathname.split("/").filter(Boolean);
  const id = parts[3];
  const sub = parts[4];
  try {
    if (!id && request.method === "GET") {
      const today = todayWIB();
      const qd = url.searchParams.get("date") ?? "";
      const date = STORY_DATE_RE.test(qd) && isRealDateStr(qd) && qd <= today && qd >= "2000-01-01" ? qd : today;
      const monday = mealMondayOf(date);
      const sunday = mealShift(monday, 6);
      let ready = true;
      let items: Record<string, unknown>[] = [];
      let week: { date: string; count: number; kcal: number; spend: number }[] = [];
      let streak = 0;
      try {
        const rows = await env.DB.prepare(
          "SELECT id, date, time, slot, name, items_json, kcal, protein, carbs, fat, score, tip, price, note, ai, CASE WHEN photo_key IS NULL THEN 0 ELSE 1 END AS has_photo, CASE WHEN tx_id IS NOT NULL AND EXISTS (SELECT 1 FROM transactions t WHERE t.id = meals.tx_id AND t.user_id = meals.user_id) THEN 1 ELSE 0 END AS recorded, updated_at FROM meals WHERE user_id = ? AND date = ? ORDER BY time, created_at"
        ).bind(userId, date).all<Record<string, unknown>>();
        items = (rows.results ?? []).map((r) => {
          let parsedItems: MealItem[] = [];
          try { parsedItems = cleanMealItems(JSON.parse(String(r.items_json ?? "[]"))); } catch {  }
          const { items_json: _drop, ...rest } = r;
          void _drop;
          return { ...rest, items: parsedItems };
        });
        const wk = await env.DB.prepare(
          "SELECT date, COUNT(*) AS c, COALESCE(SUM(kcal), 0) AS k, COALESCE(SUM(CASE WHEN tx_id IS NOT NULL AND EXISTS (SELECT 1 FROM transactions t WHERE t.id = meals.tx_id AND t.user_id = meals.user_id) THEN price ELSE 0 END), 0) AS s FROM meals WHERE user_id = ? AND date BETWEEN ? AND ? GROUP BY date"
        ).bind(userId, monday, sunday).all<{ date: string; c: number; k: number; s: number }>();
        const byDate = new Map((wk.results ?? []).map((r) => [r.date, r]));
        week = Array.from({ length: 7 }, (_, i) => {
          const d = mealShift(monday, i);
          const r = byDate.get(d);
          return { date: d, count: Number(r?.c) || 0, kcal: Math.round(Number(r?.k) || 0), spend: Math.round(Number(r?.s) || 0) };
        });
        const recent = await env.DB.prepare("SELECT DISTINCT date FROM meals WHERE user_id = ? AND date <= ? ORDER BY date DESC LIMIT 400").bind(userId, today).all<{ date: string }>();
        const set = new Set((recent.results ?? []).map((r) => r.date));
        for (let d = 0; d < 400; d++) {
          const key = mealShift(today, -d);
          if (set.has(key)) streak += 1;
          else if (d > 0) break;
        }
      } catch (e) {
        if (!mealsTableMissing(e)) throw e;
        ready = false;
        week = Array.from({ length: 7 }, (_, i) => ({ date: mealShift(monday, i), count: 0, kcal: 0, spend: 0 }));
      }
      const food = await env.DB.prepare(
        "SELECT ROUND(COALESCE(SUM(COALESCE(amount_idr, amount)), 0)) AS s FROM transactions WHERE user_id = ? AND type = 'pengeluaran' AND category = ? AND substr(date, 1, 10) BETWEEN ? AND ?"
      ).bind(userId, MEAL_FOOD_CATEGORY, monday, sunday).first<{ s: number }>();
      const accounts = await env.DB.prepare(
        "SELECT id, name FROM accounts WHERE user_id = ? AND COALESCE(currency, 'IDR') = 'IDR' AND COALESCE(type, '') NOT IN ('Credit Card', 'kartu') ORDER BY COALESCE(sort_order, 0), created_at LIMIT 30"
      ).bind(userId).all<{ id: string; name: string }>().catch(() => ({ results: [] as { id: string; name: string }[] }));
      const tier = await userTier(env, userId);
      const pro = isProTier(tier);
      const used = await aiQuotaUsed(env, userId);
      return json({
        ready,
        date,
        today,
        items,
        week,
        streak,
        target: await readMealTarget(env, userId),
        foodSpendWeek: Math.round(Number(food?.s) || 0),
        accounts: accounts.results ?? [],
        ai: { used: used.meal, limit: AI_LIMITS.meal[tier], pro, proLimit: AI_LIMITS.meal.PRO, price: MEAL_AI_PRICE, coins: await coinBalances(env, userId).then((b) => b.balance).catch(() => 0) },
      });
    }

    if (id === "target" && request.method === "PUT") {
      const raw = await parseJson<{ kcal?: unknown }>(request);
      const kcal = typeof raw.kcal === "number" && Number.isInteger(raw.kcal) && raw.kcal >= 800 && raw.kcal <= 6000 ? raw.kcal : null;
      if (!kcal) return json({ error: "Target kalori 800–6.000 kkal." }, { status: 400 });
      await env.DB.prepare("UPDATE users SET metadata_json = json_set(CASE WHEN json_valid(metadata_json) THEN metadata_json ELSE '{}' END, '$.mealTarget', ?) WHERE id = ?").bind(kcal, userId).run();
      return json({ ok: true, target: kcal });
    }

    if (!id && request.method === "POST") {
      const raw = await parseJson<Record<string, unknown>>(request);
      const requestId = typeof raw.request_id === "string" && /^[0-9a-f-]{36}$/i.test(raw.request_id) ? raw.request_id.toLowerCase() : null;
      if (!requestId) return json({ error: "Permintaan tidak valid. Muat ulang halaman." }, { status: 400 });
      const name = mealText(raw.name, 60);
      if (!name) return json({ error: "Isi nama makanannya." }, { status: 400 });
      const today = todayWIB();
      const date = typeof raw.date === "string" && STORY_DATE_RE.test(raw.date) && isRealDateStr(raw.date) && raw.date <= today && raw.date >= "2000-01-01" ? raw.date : today;
      const time = typeof raw.time === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(raw.time) ? raw.time : new Date(Date.now() + 7 * 3600_000).toISOString().slice(11, 16);
      const slot: MealSlot = (MEAL_SLOTS as readonly unknown[]).includes(raw.slot) ? (raw.slot as MealSlot) : mealSlotOf(time);
      const items = cleanMealItems(raw.items);
      const kcal = mealNum(raw.kcal, 10000);
      const price = typeof raw.price === "number" && Number.isFinite(raw.price) && raw.price >= 0 && raw.price <= 1e9 ? Math.round(raw.price) : null;
      const recordExpense = raw.record_expense === true && price !== null && price > 0;
      const score = Number.isInteger(raw.score) && (raw.score as number) >= 1 && (raw.score as number) <= 5 ? (raw.score as number) : null;
      let accountId: string | null = null;
      if (recordExpense) {
        const acc = typeof raw.account_id === "string" ? raw.account_id : "";
        const owned = acc
          ? await env.DB.prepare("SELECT id FROM accounts WHERE id = ? AND user_id = ? AND COALESCE(currency, 'IDR') = 'IDR' AND COALESCE(type, '') NOT IN ('Credit Card', 'kartu')").bind(acc, userId).first<{ id: string }>()
          : null;
        if (!owned) return json({ error: "Pilih rekening Rupiah untuk pengeluarannya." }, { status: 400 });
        accountId = owned.id;
      }
      let photoKey: string | null = null;
      if (typeof raw.photoBase64 === "string" && raw.photoBase64) {
        if (!env.FILES_BUCKET) return json({ error: "Penyimpanan foto belum aktif." }, { status: 503 });
        if (raw.photoBase64.length > Math.ceil(((MEAL_PHOTO_MAX_BYTES * 4) / 3) * 1.1) + 200) return json({ error: "Foto terlalu besar (maks 2 MB)." }, { status: 413 });
        let bytes: Uint8Array;
        try {
          const binary = atob(raw.photoBase64.replace(/^data:[^,]*,/, "").replace(/\s/g, ""));
          bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
        } catch {
          return json({ error: "Foto tidak terbaca." }, { status: 400 });
        }
        if (bytes.length > MEAL_PHOTO_MAX_BYTES) return json({ error: "Foto terlalu besar (maks 2 MB)." }, { status: 413 });
        const type = sniffImageType(bytes);
        if (!type) return json({ error: "Format foto harus JPG, PNG, atau WebP." }, { status: 400 });
        photoKey = `meals/${userId}/${requestId}`;
        await env.FILES_BUCKET.put(photoKey, bytes, { httpMetadata: { contentType: type } });
      }
      const now = nowIso();
      const txId = recordExpense ? generateId() : null;
      const statements: D1PreparedStatement[] = [
        env.DB.prepare(
          `INSERT OR IGNORE INTO meals (id, user_id, date, time, slot, name, items_json, kcal, protein, carbs, fat, score, tip, price, tx_id, photo_key, note, ai, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        ).bind(
          requestId, userId, date, time, slot, name, JSON.stringify(items), kcal === null ? null : Math.round(kcal),
          mealNum(raw.protein, 2000), mealNum(raw.carbs, 4000), mealNum(raw.fat, 2000), score, mealText(raw.tip, 160) || null,
          price, txId, photoKey, mealText(raw.note, 200) || null, raw.ai === true ? 1 : 0, now, now
        ),
      ];
      if (txId && accountId && price) {
        statements.push(
          env.DB.prepare(
            `INSERT INTO transactions (id, user_id, type, amount, amount_idr, category, sub_category, currency, account_id, date, display_date, note, status, related_id, related_type, payload_json, created_at, updated_at)
             SELECT ?, ?, 'pengeluaran', ?, ?, ?, ?, 'IDR', ?, ?, ?, ?, 'VERIFIED', ?, 'meal', ?, ?, ?
              WHERE EXISTS (SELECT 1 FROM meals WHERE id = ? AND user_id = ? AND tx_id = ?)`
          ).bind(txId, userId, price, price, MEAL_FOOD_CATEGORY, slot === "camilan" ? "Jajan & Kopi" : "Makan", accountId, date, date, name, requestId, JSON.stringify({ mealId: requestId }), now, now, requestId, userId, txId),
          ...quickTxBalanceStatements(env, userId, txId, accountId, "pengeluaran", price)
        );
      }
      const res = await env.DB.batch(statements);
      if (!res[0]?.meta.changes) {
        if (photoKey && env.FILES_BUCKET) {
          const keep = await env.DB.prepare("SELECT photo_key FROM meals WHERE id = ? AND user_id = ?").bind(requestId, userId).first<{ photo_key: string | null }>();
          if (keep?.photo_key !== photoKey) await env.FILES_BUCKET.delete(photoKey).catch(() => undefined);
        }
        return json({ ok: true, id: requestId, duplicate: true });
      }
      if (txId) {
        try {
          const durableId = env.REALTIME_ROOM.idFromName(`member:${userId}`);
          await env.REALTIME_ROOM.get(durableId).fetch("https://realtime.internal/publish", { method: "POST", body: JSON.stringify({ event: "transaction.created", payload: { id: txId, userId } }) });
        } catch {  }
      }
      return json({ ok: true, id: requestId, tx_id: txId }, { status: 201 });
    }

    if (!id) return json({ error: "Rute tidak dikenal." }, { status: 404 });
    const row = await env.DB.prepare("SELECT id, photo_key, tx_id FROM meals WHERE id = ? AND user_id = ?").bind(id, userId).first<{ id: string; photo_key: string | null; tx_id: string | null }>();
    if (!row) return json({ error: "Catatan makan tidak ditemukan." }, { status: 404 });

    if (sub === "photo" && request.method === "GET") {
      const obj = row.photo_key ? await env.FILES_BUCKET?.get(row.photo_key) : null;
      if (!obj) return json({ error: "Belum ada foto." }, { status: 404 });
      return new Response(obj.body, { headers: { "content-type": obj.httpMetadata?.contentType || "image/jpeg", "cache-control": "private, max-age=86400", "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'" } });
    }
    if (!sub && request.method === "PATCH") {
      const raw = await parseJson<Record<string, unknown>>(request);
      const sets: string[] = [];
      const vals: unknown[] = [];
      if (raw.name !== undefined) {
        const n = mealText(raw.name, 60);
        if (!n) return json({ error: "Isi nama makanannya." }, { status: 400 });
        sets.push("name = ?"); vals.push(n);
      }
      if (raw.slot !== undefined) {
        if (!(MEAL_SLOTS as readonly unknown[]).includes(raw.slot)) return json({ error: "Waktu makan tidak dikenal." }, { status: 400 });
        sets.push("slot = ?"); vals.push(raw.slot);
      }
      if (raw.time !== undefined) {
        if (typeof raw.time !== "string" || !/^([01]\d|2[0-3]):[0-5]\d$/.test(raw.time)) return json({ error: "Jam tidak valid." }, { status: 400 });
        sets.push("time = ?"); vals.push(raw.time);
      }
      for (const [k, max] of [["kcal", 10000], ["protein", 2000], ["carbs", 4000], ["fat", 2000]] as const) {
        if (raw[k] === undefined) continue;
        if (raw[k] !== null && mealNum(raw[k], max) === null) return json({ error: "Angka gizi tidak valid." }, { status: 400 });
        sets.push(`${k} = ?`); vals.push(raw[k] === null ? null : k === "kcal" ? Math.round(mealNum(raw[k], max)!) : mealNum(raw[k], max));
      }
      if (raw.note !== undefined) { sets.push("note = ?"); vals.push(mealText(raw.note, 200) || null); }
      if (raw.items !== undefined) { sets.push("items_json = ?"); vals.push(JSON.stringify(cleanMealItems(raw.items))); }
      if (raw.score !== undefined) { sets.push("score = ?"); vals.push(Number.isInteger(raw.score) && (raw.score as number) >= 1 && (raw.score as number) <= 5 ? raw.score : null); }
      if (raw.tip !== undefined) { sets.push("tip = ?"); vals.push(mealText(raw.tip, 160) || null); }
      if (raw.ai === true) sets.push("ai = 1");
      if (!sets.length) return json({ error: "Tidak ada yang diubah." }, { status: 400 });
      await env.DB.prepare(`UPDATE meals SET ${sets.join(", ")}, updated_at = ? WHERE id = ? AND user_id = ?`).bind(...vals, nowIso(), id, userId).run();
      return json({ ok: true });
    }
    if (!sub && request.method === "DELETE") {
      await env.DB.prepare("DELETE FROM meals WHERE id = ? AND user_id = ?").bind(id, userId).run();
      if (row.photo_key) await env.FILES_BUCKET?.delete(row.photo_key).catch(() => undefined);
      return json({ ok: true, tx_kept: Boolean(row.tx_id) });
    }
    return json({ error: "Rute tidak dikenal." }, { status: 404 });
  } catch (e) {
    if (mealsTableMissing(e)) return json({ error: MEALS_NOT_READY }, { status: 503 });
    throw e;
  }
}
