import { type Env } from "../dasar/env";
import { requireSession } from "../akun/akses";
import { parseJson, json } from "../dasar/http";
import { todayWIB } from "../dasar/umum";
import {
  getOpenRouterKey,
  PARSE_TRANSACTION_MODELS,
  isAiQuotaError,
  notifyAiQuotaOnce,
  AI_QUOTA_MESSAGE,
  stripJsonFences,
} from "./openrouter";
import { CARD_NETWORKS } from "../uang/kartu";

const CARD_SCAN_DAILY_LIMIT = 20;

export async function handleScanCreditCard(request: Request, env: Env) {
  const authResult = await requireSession(env, request);
  if (authResult.error) return authResult.error;
  const userId = authResult.session.user.id;
  const payload = await parseJson<{ imageBase64?: unknown }>(request);
  const imageBase64 = typeof payload.imageBase64 === "string" ? payload.imageBase64.replace(/^data:[^,]*,/, "") : "";
  if (!imageBase64 || !/^[A-Za-z0-9+/=\s]+$/.test(imageBase64.slice(0, 200))) return json({ error: "Kirim foto kartu." }, { status: 400 });
  if (imageBase64.length > 7_000_000) return json({ error: "Foto terlalu besar (maks. ±5 MB)." }, { status: 413 });

  const today = todayWIB();
  const quota = await env.DB.prepare(
    `UPDATE users SET metadata_json = json_set(CASE WHEN json_valid(metadata_json) THEN metadata_json ELSE '{}' END, '$.cardScanAi',
            json_object('day', ?, 'n', CASE WHEN json_valid(metadata_json) AND json_extract(metadata_json, '$.cardScanAi.day') = ?
                                           THEN COALESCE(json_extract(metadata_json, '$.cardScanAi.n'), 0) + 1 ELSE 1 END))
      WHERE id = ?
        AND NOT (json_valid(metadata_json) AND json_extract(metadata_json, '$.cardScanAi.day') = ?
                 AND COALESCE(json_extract(metadata_json, '$.cardScanAi.n'), 0) >= ?)`
  )
    .bind(today, today, userId, today, CARD_SCAN_DAILY_LIMIT)
    .run();
  if (!quota.meta.changes) return json({ error: `Batas pindai kartu hari ini (${CARD_SCAN_DAILY_LIMIT}x) sudah habis. Isi manual dulu ya.` }, { status: 429 });
  const refund = () =>
    env.DB.prepare(
      `UPDATE users SET metadata_json = json_set(metadata_json, '$.cardScanAi.n', MAX(0, COALESCE(json_extract(metadata_json, '$.cardScanAi.n'), 1) - 1))
        WHERE id = ? AND json_valid(metadata_json) AND json_extract(metadata_json, '$.cardScanAi.day') = ?`
    ).bind(userId, today).run().catch(() => undefined);

  const openRouter = await getOpenRouterKey(env);
  if (!openRouter) {
    await refund();
    return json({ error: "AI belum dikonfigurasi." }, { status: 503 });
  }
  const systemPrompt = `Kamu membaca foto BAGIAN DEPAN kartu kredit/debit.
Balas HANYA satu objek JSON valid: {"is_card": boolean, "bank": string | null, "network": "visa" | "mastercard" | "jcb" | "amex" | "gpn" | null, "last4": string | null}
Aturan:
- bank: nama bank penerbit singkat seperti tertulis/logo (mis. "BCA", "Mandiri", "BNI", "BRI", "CIMB Niaga", "UOB"), null kalau tidak terlihat.
- network: dari logo jaringan di kartu, null kalau tidak terlihat.
- last4: HANYA 4 digit TERAKHIR nomor kartu. JANGAN pernah menulis nomor kartu lengkap, nama pemilik, masa berlaku, atau CVV.
- is_card false kalau gambar bukan kartu bank.`;
  let raw = "";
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
        models: PARSE_TRANSACTION_MODELS,
        route: "fallback",
        messages: [
          { role: "system", content: systemPrompt },
          {
            role: "user",
            content: [
              { type: "text", text: "Baca kartu ini." },
              { type: "image_url", image_url: { url: `data:image/jpeg;base64,${imageBase64}` } },
            ],
          },
        ],
        temperature: 0,
        max_tokens: 200,
        response_format: { type: "json_object" },
      }),
    });
    if (!response.ok) throw new Error(`OpenRouter request gagal (${response.status})`);
    const data = (await response.json()) as { choices?: Array<{ message?: { content?: string } }> };
    raw = data.choices?.[0]?.message?.content?.trim() ?? "";
  } catch (error) {
    await refund();
    if (isAiQuotaError(error)) {
      await notifyAiQuotaOnce(env);
      return json({ error: AI_QUOTA_MESSAGE }, { status: 503 });
    }
    console.error("Pindai kartu gagal:", error instanceof Error ? error.message.slice(0, 80) : "unknown");
    return json({ error: "AI sedang gangguan. Coba lagi sebentar lagi, atau isi manual." }, { status: 503 });
  }

  let parsed: { is_card?: unknown; bank?: unknown; network?: unknown; last4?: unknown } = {};
  try {
    parsed = JSON.parse(stripJsonFences(raw));
  } catch {
    return json({ error: "Kartu tidak terbaca. Coba foto lebih terang dan lurus, atau isi manual." }, { status: 422 });
  }
  if (parsed.is_card === false) return json({ error: "Foto ini sepertinya bukan kartu. Coba foto bagian depan kartu." }, { status: 422 });
  const digits = typeof parsed.last4 === "string" || typeof parsed.last4 === "number" ? String(parsed.last4).replace(/\D/g, "") : "";
  const last4 = digits.length >= 4 ? digits.slice(-4) : null;
  const network = typeof parsed.network === "string" && CARD_NETWORKS.has(parsed.network.toLowerCase()) ? parsed.network.toLowerCase() : null;
  const bank = typeof parsed.bank === "string" ? parsed.bank.replace(/[^\p{L}\p{N} &.-]/gu, "").trim().slice(0, 40) || null : null;
  if (!last4 && !network && !bank) return json({ error: "Kartu tidak terbaca. Coba foto lebih terang dan lurus, atau isi manual." }, { status: 422 });
  return json({ ok: true, bank, network, last4 });
}
