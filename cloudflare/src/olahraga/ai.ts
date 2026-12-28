import { type Env } from "../dasar/env";
import { spendCoins, coinTableMissing, refundCoins } from "../langganan/belanja-koin";
import { getOpenRouterKey, stripJsonFences, isAiQuotaError, notifyAiQuotaOnce } from "../ai/openrouter";
import { json } from "../dasar/http";
import { type FitProfile, KONDISI } from "../../../src/lib/olahraga/types";
import { hitung as hitungFit } from "../../../src/lib/olahraga/hitung";

export const FIT_PROGRAM_MODELS = ["google/gemini-2.5-flash", "google/gemini-2.5-flash-lite"];

export const fitCharge = async (env: Env, userId: string, amount: number, kind: string, baseIdem: string, note: string): Promise<{ c: "ok" | "dup" | "kurang"; idem: string }> => {
  let idem = baseIdem;
  try {
    const prefix = `refund:${baseIdem}`;
    const refunds = await env.DB.prepare("SELECT COUNT(*) AS n FROM coin_ledger WHERE user_id = ? AND substr(idem_key, 1, ?) = ?")
      .bind(userId, prefix.length, prefix).first<{ n: number }>();
    if (refunds?.n) idem = `${baseIdem}#${refunds.n}`;
    return { c: await spendCoins(env, { userId, amount, kind, idemKey: idem, note }), idem };
  } catch (e) {
    if (coinTableMissing(e)) return { c: "kurang", idem };
    throw e;
  }
};

export const fitRefund = (env: Env, userId: string, amount: number, kind: string, idem: string, note: string) =>
  refundCoins(env, userId, amount, kind, idem, note).catch((e) => console.error("Refund Olahragaku gagal:", e));

export const fitAiJson = async (env: Env, prompt: string, maxTokens: number): Promise<unknown | null> => {
  const openRouter = await getOpenRouterKey(env);
  if (!openRouter) throw new Error("OpenRouter request gagal (503): key belum dipasang");
  const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${openRouter.key}`, "http-referer": env.APP_URL || "https://www.leosiqra.com", "x-title": env.APP_NAME || "Leosiqra" },
    body: JSON.stringify({ models: FIT_PROGRAM_MODELS, route: "fallback", messages: [{ role: "user", content: prompt }], temperature: 0.4, max_tokens: maxTokens, response_format: { type: "json_object" } }),
    signal: AbortSignal.timeout(60_000),
  });
  if (!response.ok) throw new Error(`OpenRouter request gagal (${response.status}): ${(await response.text()).slice(0, 300)}`);
  const data = (await response.json()) as { choices?: Array<{ message?: { content?: string } }> };
  try { return JSON.parse(stripJsonFences(data.choices?.[0]?.message?.content?.trim() ?? "")); } catch { return null; }
};

export const fitAiError = async (env: Env, error: unknown, refunded: boolean) => {
  if (isAiQuotaError(error)) await notifyAiQuotaOnce(env);
  console.error("Olahragaku: AI gagal", error instanceof Error ? error.message : error);
  return json({ error: `AI sedang gangguan.${refunded ? " LSQ-mu sudah dikembalikan." : ""} Coba lagi sebentar lagi.`, code: "ai_unavailable" }, { status: 503 });
};

export const fitProfilRingkas = (p: FitProfile, h: ReturnType<typeof hitungFit>) => {
  const kondisi = KONDISI.filter((k) => p.conditions.includes(k.key)).map((k) => k.label);
  return `${p.sex === "l" ? "Laki-laki" : "Perempuan"}, ${h.umur} th, ${p.heightCm} cm, ${p.weightKg} kg${p.goalKg ? ` (target ${p.goalKg} kg)` : ""}, IMT ${h.imt ?? "-"}. Kondisi: ${kondisi.length ? kondisi.join("; ") : "tidak ada"}. Target ${h.targetKalori} kkal & protein ${h.proteinG.min}–${h.proteinG.max} g/hari.`;
};
