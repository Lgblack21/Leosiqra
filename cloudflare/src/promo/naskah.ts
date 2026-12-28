import { type Env } from "../dasar/env";
import { isPromoAuthorized } from "./izin";
import { json, parseJson } from "../dasar/http";
import { getOpenRouterKey, notifyAiQuotaOnce } from "../ai/openrouter";

const PROMO_MODELS = ["google/gemini-2.5-flash", "google/gemini-2.5-flash-lite"];

export async function handlePromoScript(request: Request, env: Env) {
  if (!isPromoAuthorized(request, env)) return json({ error: "Unauthorized" }, { status: 401 });
  const payload = await parseJson<{ system?: string; user?: string }>(request);
  const system = String(payload.system ?? "");
  const user = String(payload.user ?? "");
  if (!system || !user || system.length > 12_000 || user.length > 12_000) {
    return json({ error: "Prompt tidak valid." }, { status: 400 });
  }
  const openRouter = await getOpenRouterKey(env);
  if (!openRouter) return json({ error: "AI belum dikonfigurasi." }, { status: 503 });
  const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${openRouter.key}`,
      "http-referer": env.APP_URL || "https://www.leosiqra.com",
      "x-title": "Leosiqra Promo",
    },
    body: JSON.stringify({
      models: PROMO_MODELS,
      route: "fallback",
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
      temperature: 1,
      max_tokens: 1500,
      response_format: { type: "json_object" },
    }),
  });
  if (!response.ok) {
    const detail = (await response.text()).slice(0, 300);
    if (response.status === 402) await notifyAiQuotaOnce(env);
    console.error("Promo script OpenRouter gagal:", response.status, detail);
    return json({ error: `AI gagal (${response.status})` }, { status: 502 });
  }
  const data = (await response.json()) as { choices?: Array<{ message?: { content?: string } }> };
  return json({ content: data.choices?.[0]?.message?.content ?? "" });
}

export async function handlePromoDraft(request: Request, env: Env, url: URL) {
  if (!isPromoAuthorized(request, env)) return json({ error: "Unauthorized" }, { status: 401 });
  const bucket = env.FILES_BUCKET;
  if (!bucket) return json({ error: "Penyimpanan belum dikonfigurasi." }, { status: 503 });
  const key = url.searchParams.get("key") ?? "";
  if (!/^(draft-\d{4}-\d{2}-\d{2}|playbook)$/.test(key)) return json({ error: "key tidak valid." }, { status: 400 });
  const r2Key = `promo/${key}.json`;
  if (request.method === "GET") {
    const obj = await bucket.get(r2Key);
    return json({ data: obj ? JSON.parse(await obj.text()) : null });
  }
  const body = await request.text();
  if (body.length > 200_000) return json({ error: "Draft terlalu besar." }, { status: 413 });
  let data: unknown;
  try {
    data = (JSON.parse(body) as { data?: unknown }).data;
  } catch {
    return json({ error: "JSON tidak valid." }, { status: 400 });
  }
  if (data === null || typeof data !== "object") return json({ error: "data harus objek." }, { status: 400 });
  await bucket.put(r2Key, JSON.stringify(data), { httpMetadata: { contentType: "application/json" } });
  return json({ ok: true });
}
