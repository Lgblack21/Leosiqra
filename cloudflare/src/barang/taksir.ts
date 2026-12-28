import { type Env } from "../dasar/env";
import { todayWIB, nowIso, generateId } from "../dasar/umum";
import { checkAiParseRateLimit } from "../dasar/batas";
import { json, parseJson } from "../dasar/http";
import { ITEM_PHOTO_MAX_BYTES, listingsTableMissing } from "./dasar";
import { sniffImageType, deleteItemPhotos } from "../dasar/gambar";
import { getOpenRouterKey, isAiQuotaError, notifyAiQuotaOnce, AI_QUOTA_MESSAGE, stripJsonFences } from "../ai/openrouter";
import { aturanBahasaAi, BAHASA_JSON } from "../ai/bahasa";
import { bahasaUser } from "../dasar/bahasa";

const APPRAISE_DAILY_LIMIT = 5;
const LISTINGS_MAX_ACTIVE = 50;
const APPRAISE_CONDITIONS = ["Seperti baru", "Bagus", "Ada pemakaian", "Perlu servis"] as const;
const APPRAISE_MODELS = ["google/gemini-2.5-flash", "google/gemini-2.5-flash-lite"];

const appraiseQuota = async (env: Env, userId: string, delta: 1 | -1) => {
  const today = todayWIB();
  if (delta === -1) {
    await env.DB.prepare(
      `UPDATE users SET metadata_json = json_set(metadata_json, '$.appraiseAi.n', MAX(0, COALESCE(json_extract(metadata_json, '$.appraiseAi.n'), 1) - 1))
        WHERE id = ? AND json_valid(metadata_json) AND json_extract(metadata_json, '$.appraiseAi.day') = ?`
    ).bind(userId, today).run();
    return true;
  }
  const res = await env.DB.prepare(
    `UPDATE users SET metadata_json = json_set(CASE WHEN json_valid(metadata_json) THEN metadata_json ELSE '{}' END, '$.appraiseAi',
            json_object('day', ?, 'n', CASE WHEN json_valid(metadata_json) AND json_extract(metadata_json, '$.appraiseAi.day') = ?
                                           THEN COALESCE(json_extract(metadata_json, '$.appraiseAi.n'), 0) + 1 ELSE 1 END))
      WHERE id = ?
        AND NOT (json_valid(metadata_json) AND json_extract(metadata_json, '$.appraiseAi.day') = ?
                 AND COALESCE(json_extract(metadata_json, '$.appraiseAi.n'), 0) >= ?)`
  ).bind(today, today, userId, today, APPRAISE_DAILY_LIMIT).run();
  return res.meta.changes > 0;
};

export async function handleItemAppraise(request: Request, env: Env, userId: string) {
  if (!(await checkAiParseRateLimit(env, userId))) return json({ error: "Terlalu banyak permintaan AI. Coba lagi dalam beberapa saat." }, { status: 429 });
  const raw = await parseJson<Record<string, unknown>>(request);
  const text = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/[\u0000-\u001f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, max) : "");
  const name = text(raw.name, 100);
  if (name.length < 2) return json({ error: "Isi nama barangnya dulu." }, { status: 400 });
  const condition = typeof raw.condition === "string" && (APPRAISE_CONDITIONS as readonly string[]).includes(raw.condition) ? raw.condition : "Bagus";
  const variant = text(raw.variant, 100);
  const completeness = text(raw.completeness, 200);
  const minus = text(raw.minus, 200);
  const area = text(raw.area, 60);
  let photo: { bytes: Uint8Array; type: string; b64: string } | null = null;
  if (typeof raw.image_base64 === "string" && raw.image_base64) {
    const b64 = raw.image_base64.replace(/^data:[^,]*,/, "").replace(/\s/g, "");
    if (b64.length > Math.ceil((ITEM_PHOTO_MAX_BYTES * 4) / 3) + 100) return json({ error: "Foto terlalu besar (maks 2 MB)." }, { status: 413 });
    let bytes: Uint8Array;
    try { bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)); } catch { return json({ error: "Foto tidak terbaca." }, { status: 400 }); }
    const type = sniffImageType(bytes);
    if (!type) return json({ error: "Format foto harus JPG, PNG, atau WebP." }, { status: 400 });
    photo = { bytes, type, b64 };
  }
  const itemId = typeof raw.item_id === "string" && /^[0-9a-f-]{36}$/i.test(raw.item_id) ? raw.item_id : null;
  let listing: { id: string; photo_key: string | null } | null = null;
  if (typeof raw.listing_id === "string" && /^[0-9a-f-]{36}$/i.test(raw.listing_id)) {
    listing = await env.DB.prepare("SELECT id, photo_key FROM listings WHERE id = ? AND user_id = ? AND status = 'dijual'").bind(raw.listing_id, userId).first<{ id: string; photo_key: string | null }>().catch(() => null);
  } else if (itemId) {
    listing = await env.DB.prepare("SELECT id, photo_key FROM listings WHERE item_id = ? AND user_id = ? AND status = 'dijual' ORDER BY updated_at DESC LIMIT 1").bind(itemId, userId).first<{ id: string; photo_key: string | null }>().catch(() => null);
  }
  let bought = "";
  if (itemId) {
    const it = await env.DB.prepare("SELECT purchase_price, currency, purchase_date FROM items WHERE id = ? AND user_id = ?")
      .bind(itemId, userId)
      .first<{ purchase_price: number; currency: string | null; purchase_date: string | null }>()
      .catch(() => null);
    if (it && Number(it.purchase_price) > 0) bought = `Dibeli ${it.currency || "IDR"} ${Math.round(Number(it.purchase_price))}${it.purchase_date ? ` pada ${it.purchase_date}` : ""}.`;
  }
  const openRouter = await getOpenRouterKey(env);
  if (!openRouter) return json({ error: "AI belum dikonfigurasi. Coba lagi nanti." }, { status: 503 });
  if (!(await appraiseQuota(env, userId, 1))) return json({ error: `Batas taksir harga hari ini (${APPRAISE_DAILY_LIMIT}×) sudah habis. Coba lagi besok.` }, { status: 429 });
  const useWeb = env.OPENROUTER_APPRAISE_WEB !== "false";
  const systemPrompt = `Kamu penaksir harga barang BEKAS di Indonesia dan penulis iklan jual yang jujur.
${useWeb ? "Gunakan hasil pencarian web: iklan/listing barang yang SAMA (OLX, Tokopedia, Shopee, Facebook Marketplace, Carousell, Bukalapak, forum jual-beli) dalam Rupiah. Utamakan barang bekas, bukan harga baru." : "Tidak ada hasil pencarian web — taksir dari pengetahuanmu dan sebutkan bahwa ini perkiraan kasar."}
Sesuaikan dengan kondisi, kelengkapan, dan minus. Jangan melebih-lebihkan.${photo ? "\nAda FOTO barang: pastikan barangnya sesuai nama (kalau beda, pakai yang terlihat di foto), nilai kondisinya dari foto (lecet, kusam, retak), dan sebut temuan itu di deskripsi dengan jujur." : ""}
Balas HANYA satu objek JSON valid:
{
  "seen": <kalau ada foto: 1 kalimat apa yang terlihat & kondisinya; selain itu null>,
  "price_low": <angka Rupiah, harga bawah pasaran bekas>,
  "price_fair": <angka Rupiah, harga wajar untuk kondisi ini>,
  "price_high": <angka Rupiah, harga atas / kalau sabar>,
  "quick_sale": <angka Rupiah, harga supaya cepat laku 1–3 hari>,
  "basis": <1–2 kalimat: dasar taksiran, mis. "5 iklan Sony A6000 kit bekas Rp4,5–6 jt">,
  "comparables": [ { "title": <judul iklan>, "price": <angka Rupiah>, "url": <URL iklan dari hasil pencarian> } ],
  "title": <judul iklan maks 70 karakter, menarik tapi jujur>,
  "description": <deskripsi iklan 4–8 baris bahasa Indonesia santai-sopan: kondisi, kelengkapan, minus apa adanya, alasan jual opsional, lokasi COD kalau ada; tanpa emoji berlebihan; tanpa nomor HP>,
  "tips": <1 kalimat tips supaya cepat laku>
}
Angka tanpa titik/koma. comparables maks 6, HANYA dari hasil pencarian (kosongkan kalau tidak ada).${aturanBahasaAi(
    bahasaUser(request),
    `Ini berlaku untuk "seen", "basis", dan "tips". "title" dan "description" tetap bahasa Indonesia karena iklannya dipasang di Indonesia. ${BAHASA_JSON}`
  )}`;
  const userPrompt = [`Barang: ${name}`, variant && `Varian: ${variant}`, `Kondisi: ${condition}`, completeness && `Kelengkapan: ${completeness}`, minus && `Minus: ${minus}`, area && `Lokasi: ${area}`, bought].filter(Boolean).join("\n");
  let content = "";
  let citations: { url: string; title: string }[] = [];
  try {
    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${openRouter.key}`,
        "http-referer": env.APP_URL || "https://www.leosiqra.com",
        "x-title": env.APP_NAME || "Leosiqra",
      },
      body: JSON.stringify({
        models: APPRAISE_MODELS,
        route: "fallback",
        temperature: 0.3,
        max_tokens: 1400,
        messages: [
          { role: "system", content: systemPrompt },
          {
            role: "user",
            content: photo
              ? [{ type: "text", text: `${userPrompt}\n\nCari harga bekasnya lalu tulis iklannya.` }, { type: "image_url", image_url: { url: `data:${photo.type};base64,${photo.b64}` } }]
              : `${userPrompt}\n\nCari harga bekasnya lalu tulis iklannya.`,
          },
        ],
        ...(useWeb ? { plugins: [{ id: "web", max_results: 6, search_prompt: `Hasil pencarian iklan jual "${name}${variant ? ` ${variant}` : ""}" bekas di Indonesia:` }] } : {}),
      }),
    });
    if (!response.ok) throw new Error(`OpenRouter request gagal (${response.status}): ${(await response.text()).slice(0, 300)}`);
    const data = (await response.json()) as { choices?: Array<{ message?: { content?: string; annotations?: Array<{ type?: string; url_citation?: { url?: string; title?: string } }> } }> };
    const msg = data.choices?.[0]?.message;
    content = msg?.content?.trim() ?? "";
    citations = (msg?.annotations ?? [])
      .filter((a) => a?.type === "url_citation" && typeof a.url_citation?.url === "string" && /^https:\/\//.test(a.url_citation.url))
      .map((a) => ({ url: a.url_citation!.url!.slice(0, 500), title: text(a.url_citation!.title, 120) }));
  } catch (error) {
    await appraiseQuota(env, userId, -1).catch(() => undefined);
    if (isAiQuotaError(error)) {
      await notifyAiQuotaOnce(env);
      return json({ error: AI_QUOTA_MESSAGE, code: "ai_quota" }, { status: 503 });
    }
    console.error("AI taksir barang gagal:", error instanceof Error ? error.message : error);
    return json({ error: "AI sedang gangguan. Coba lagi sebentar lagi." }, { status: 502 });
  }
  let p: Record<string, unknown>;
  try {
    p = JSON.parse(stripJsonFences(content.slice(content.indexOf("{"), content.lastIndexOf("}") + 1)));
  } catch {
    await appraiseQuota(env, userId, -1).catch(() => undefined);
    return json({ error: "AI belum bisa menaksir barang ini. Coba tulis nama/tipe lebih lengkap." }, { status: 422 });
  }
  const money = (v: unknown) => {
  const n = Math.round(Number(typeof v === "string" ? v.trim().replace(/[.,]\d{1,2}$/, "").replace(/\D/g, "") : v));
    return Number.isFinite(n) && n > 0 && n <= 1e11 ? n : null;
  };
  const [low, fair, high] = [money(p.price_low), money(p.price_fair), money(p.price_high)].filter((n): n is number => n !== null).sort((a, b) => a - b).concat([NaN, NaN, NaN]).slice(0, 3) as number[];
  if (!Number.isFinite(low)) {
    await appraiseQuota(env, userId, -1).catch(() => undefined);
    return json({ error: "AI belum menemukan harga untuk barang ini. Coba tulis merek & tipenya." }, { status: 422 });
  }
  const fairV = Number.isFinite(fair) ? fair : low;
  const highV = Number.isFinite(high) ? high : fairV;
  const quick = money(p.quick_sale);
  const norm = (u: string) => u.replace(/[?#].*$/, "").replace(/\/+$/, "").toLowerCase();
  const cited = new Map(citations.map((c) => [norm(c.url), c]));
  const seen = new Set<string>();
  const comparables = (Array.isArray(p.comparables) ? p.comparables : [])
    .map((c) => (c && typeof c === "object" ? (c as Record<string, unknown>) : {}))
    .filter((c) => typeof c.url === "string" && cited.has(norm(c.url)))
    .map((c) => ({ title: text(c.title, 120) || cited.get(norm(String(c.url)))!.title || "Iklan", price: money(c.price), url: cited.get(norm(String(c.url)))!.url }))
    .filter((c) => !seen.has(c.url) && seen.add(c.url))
    .slice(0, 6);
  const used = await env.DB.prepare("SELECT CASE WHEN json_valid(metadata_json) AND json_extract(metadata_json, '$.appraiseAi.day') = ? THEN json_extract(metadata_json, '$.appraiseAi.n') END AS n FROM users WHERE id = ?")
    .bind(todayWIB(), userId)
    .first<{ n: number | null }>();
  const sources = citations.filter((c) => !seen.has(c.url)).slice(0, 6 - comparables.length).map((c) => ({ title: c.title || new URL(c.url).hostname, price: null, url: c.url }));
  const appraisal = {
    price_low: low,
    price_fair: Math.min(Math.max(fairV, low), highV),
    price_high: highV,
    quick_sale: quick && quick <= highV ? quick : Math.round(low * 0.95),
    basis: text(p.basis, 300) || null,
    seen: photo ? text(p.seen, 240) || null : null,
    comparables: [...comparables, ...sources],
    tips: text(p.tips, 200) || null,
    web: useWeb,
  };
  const title = text(p.title, 90) || name;
  const description = typeof p.description === "string" ? p.description.replace(/[\u0000-\u0008\u000b-\u001f<>]/g, "").replace(/\n{3,}/g, "\n\n").trim().slice(0, 1500) : "";
  let listingId: string | null = null;
  try {
    const now = nowIso();
    let photoKey: string | null = listing?.photo_key ?? null;
    if (photo && env.FILES_BUCKET) {
      const key = `listings/${userId}/${listing?.id ?? "baru"}-${generateId().slice(0, 8)}`;
      await env.FILES_BUCKET.put(key, photo.bytes, { httpMetadata: { contentType: photo.type } });
      if (listing?.photo_key) await deleteItemPhotos(env, [listing.photo_key]);
      photoKey = key;
    }
    const fields = [name, variant || null, condition, completeness || null, minus || null, area || null, photoKey, JSON.stringify(appraisal), appraisal.price_fair, title, description];
    if (listing) {
      await env.DB.prepare(
        `UPDATE listings SET name = ?, variant = ?, condition = ?, completeness = ?, minus = ?, area = ?, photo_key = ?, appraisal_json = ?, price = ?, title = ?, description = ?, updated_at = ?
          WHERE id = ? AND user_id = ? AND status = 'dijual'`
      ).bind(...fields, now, listing.id, userId).run();
      listingId = listing.id;
    } else {
      const id = generateId();
      const res = await env.DB.prepare(
        `INSERT INTO listings (id, user_id, item_id, name, variant, condition, completeness, minus, area, photo_key, appraisal_json, price, title, description, status, created_at, updated_at)
         SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'dijual', ?, ? WHERE (SELECT COUNT(*) FROM listings WHERE user_id = ? AND status = 'dijual') < ?`
      ).bind(id, userId, itemId, ...fields, now, now, userId, LISTINGS_MAX_ACTIVE).run();
      if (res.meta.changes) listingId = id;
      else if (photoKey) await deleteItemPhotos(env, [photoKey]);
    }
  } catch (error) {
    if (!listingsTableMissing(error)) console.error("Simpan iklan gagal:", error instanceof Error ? error.message : error);
  }
  return json({
    ok: true,
    listingId,
    appraisal: { ...appraisal, title, description, remaining: Math.max(0, APPRAISE_DAILY_LIMIT - Number(used?.n ?? 0)) },
  });
}
