import { type Env } from "../dasar/env";
import { requireSession } from "../akun/akses";
import { takeAiQuota, releaseAiQuota } from "../ai/kuota";
import { generateId } from "../dasar/umum";
import { spendCoins, coinTableMissing, refundCoins } from "../langganan/belanja-koin";
import { json, parseJson } from "../dasar/http";
import { fmtLsq } from "../langganan/koin";
import { checkAiParseRateLimit } from "../dasar/batas";
import { mealText, MEAL_PHOTO_MAX_BYTES, cleanMealItems } from "./isi";
import {
  getOpenRouterKey,
  PARSE_TRANSACTION_MODELS,
  isAiQuotaError,
  notifyAiQuotaOnce,
  AI_QUOTA_MESSAGE,
  stripJsonFences,
} from "../ai/openrouter";
import { aturanBahasaAi, BAHASA_JSON } from "../ai/bahasa";
import { bahasaUser } from "../dasar/bahasa";

export const MEAL_AI_PRICE = 200;

export const withMealCharge = async (request: Request, env: Env, run: () => Promise<Response>) => {
  const auth = await requireSession(env, request);
  if (auth.error) return auth.error;
  const userId = auth.session.user.id;
  let charged: "free" | "coin" | null = null;
  const q = await takeAiQuota(env, userId, "meal");
  if (q.ok) charged = "free";
  const chargeKey = `meal_ai:${userId}:${generateId()}`;
  if (!charged) {
    try {
      if ((await spendCoins(env, { userId, amount: MEAL_AI_PRICE, kind: "meal_ai", idemKey: chargeKey, note: "Analisis makanan" })) === "ok") charged = "coin";
    } catch (e) {
      if (!coinTableMissing(e)) throw e;
    }
  }
  if (!charged) {
    return json({
      error: `Jatah gratis hari ini (${q.limit}×) habis. Analisis berikutnya ${fmtLsq(MEAL_AI_PRICE)} — saldo LSQ-mu belum cukup. Top up di Profil › Leosiqra Coin.`,
      code: "no_coins", price: MEAL_AI_PRICE, limit: q.limit, pro: q.pro,
    }, { status: 402 });
  }
  const refund = async () => {
    if (charged === "free") await releaseAiQuota(env, userId, "meal");
    else await refundCoins(env, userId, MEAL_AI_PRICE, "meal_ai", chargeKey, "Pengembalian analisis makanan").catch(() => undefined);
  };
  let res: Response;
  try {
    res = await run();
  } catch (e) {
    await refund();
    throw e;
  }
  if (!res.ok) {
    if (res.status !== 422) await refund();
    return res;
  }
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  return json({ ...data, charged, price: charged === "coin" ? MEAL_AI_PRICE : 0 });
};

export async function handleMealAnalyze(request: Request, env: Env) {
  const auth = await requireSession(env, request);
  if (auth.error) return auth.error;
  if (!(await checkAiParseRateLimit(env, auth.session.user.id))) return json({ error: "Terlalu sering. Coba lagi sebentar lagi." }, { status: 429 });
  const payload = await parseJson<{ imageBase64?: unknown; hint?: unknown; text?: unknown }>(request);
  const b64 = typeof payload.imageBase64 === "string" ? payload.imageBase64.replace(/^data:[^,]*,/, "").replace(/\s/g, "") : "";
  const text = mealText(payload.text, 300);
  if (!b64 && text.length < 3) return json({ error: "Kirim foto makanan atau ketik menunya dulu." }, { status: 400 });
  if (b64.length > Math.ceil((MEAL_PHOTO_MAX_BYTES * 4) / 3) + 100) return json({ error: "Foto terlalu besar (maks 2 MB)." }, { status: 413 });
  const hint = mealText(payload.hint, 120);
  const openRouter = await getOpenRouterKey(env);
  if (!openRouter) return json({ error: "AI belum aktif (API key OpenRouter belum dipasang admin).", code: "ai_unavailable" }, { status: 503 });
  const systemPrompt = `Kamu ahli gizi yang menaksir makanan dari foto atau dari ketikan menu, untuk orang Indonesia.
Balas HANYA satu objek JSON valid tanpa teks lain:
{"is_food": boolean, "name": string, "emoji": string, "items": [{"name": string, "portion": string, "kcal": number, "protein": number, "carbs": number, "fat": number}], "price_idr": number | null, "score": 1-5, "tip": string}
Aturan:
- is_food=false kalau foto/ketikan bukan makanan/minuman (lalu name="" dan items=[]).
- Dari ketikan: pakai porsi umum yang wajar kalau porsi tidak disebut; ikuti jumlah yang ditulis (mis. "2 potong").
- name: nama hidangan singkat dalam Bahasa Indonesia (mis. "Nasi goreng telur"), maks 50 karakter.
- items: tiap komponen yang terlihat (nasi, lauk, sayur, minuman), portion perkiraan ("1 piring", "150 g").
- kcal, protein, carbs, fat (gram) = PERKIRAAN wajar per komponen sesuai porsi; angka saja.
- price_idr: perkiraan harga wajar beli di Indonesia (warung/kafe sesuai tampilan) dalam rupiah bulat; null kalau masakan rumah atau tidak bisa ditebak.
- score: keseimbangan gizi 1 (kurang seimbang) – 5 (sangat seimbang).
- tip: satu kalimat santai & positif, saran kecil yang praktis (bukan diagnosis medis), maks 140 karakter.${aturanBahasaAi(bahasaUser(request), BAHASA_JSON)}`;
  let raw = "";
  try {
    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${openRouter.key}`, "http-referer": env.APP_URL || "https://www.leosiqra.com", "x-title": env.APP_NAME || "Leosiqra" },
      body: JSON.stringify({
        models: PARSE_TRANSACTION_MODELS,
        route: "fallback",
        messages: [
          { role: "system", content: systemPrompt },
          b64
            ? { role: "user", content: [{ type: "text", text: hint || text ? `Keterangan dari pengguna: ${hint || text}` : "Taksir makanan di foto ini." }, { type: "image_url", image_url: { url: `data:image/jpeg;base64,${b64}` } }] }
            : { role: "user", content: `Menu yang dimakan (ketikan pengguna): """${text}"""` },
        ],
        temperature: 0.2,
        max_tokens: 1200,
        response_format: { type: "json_object" },
      }),
    });
    if (!response.ok) throw new Error(`OpenRouter request gagal (${response.status}): ${(await response.text()).slice(0, 300)}`);
    const data = (await response.json()) as { choices?: Array<{ message?: { content?: string } }> };
    raw = data.choices?.[0]?.message?.content?.trim() ?? "";
  } catch (error) {
    if (isAiQuotaError(error)) {
      await notifyAiQuotaOnce(env);
      return json({ error: AI_QUOTA_MESSAGE, code: "ai_quota" }, { status: 503 });
    }
    console.error("Makanku: AI gagal", error instanceof Error ? error.message : error);
    return json({ error: "AI sedang gangguan. Coba lagi sebentar lagi.", code: "ai_unavailable" }, { status: 503 });
  }
  let parsed: Record<string, unknown> = {};
  try {
    parsed = JSON.parse(stripJsonFences(raw)) as Record<string, unknown>;
  } catch {
    return json({ error: b64 ? "Leo belum bisa mengenali foto ini. Coba foto lebih dekat & terang." : "Leo belum paham menunya. Coba tulis lebih jelas, mis. \"nasi + ayam goreng + sayur\"." }, { status: 422 });
  }
  const items = cleanMealItems(parsed.items);
  const name = mealText(parsed.name, 60);
  if (parsed.is_food === false || !name || !items.length) return json({ error: b64 ? "Sepertinya ini bukan makanan. Coba foto piringnya dari atas ya." : "Sepertinya itu bukan makanan atau minuman. Coba tulis nama menunya." }, { status: 422 });
  const sum = (k: "kcal" | "protein" | "carbs" | "fat") => Math.round(items.reduce((a, i) => a + (i[k] ?? 0), 0) * 10) / 10;
  const price = typeof parsed.price_idr === "number" && Number.isFinite(parsed.price_idr) && parsed.price_idr > 0 && parsed.price_idr < 10_000_000 ? Math.round(parsed.price_idr / 500) * 500 : null;
  const score = Number.isInteger(parsed.score) && (parsed.score as number) >= 1 && (parsed.score as number) <= 5 ? (parsed.score as number) : null;
  return json({
    name,
    emoji: mealText(parsed.emoji, 8) || "🍽️",
    items,
    kcal: Math.round(sum("kcal")),
    protein: sum("protein"),
    carbs: sum("carbs"),
    fat: sum("fat"),
    price_estimate: price,
    score,
    tip: mealText(parsed.tip, 160),
  });
}
