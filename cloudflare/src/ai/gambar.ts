import { type Env } from "../dasar/env";
import { getOpenRouterKey } from "./openrouter";
import { bytesToBase64 } from "./suara";
import { sniffImageType } from "../dasar/gambar";

const STORY_IMAGE_MODELS = ["google/gemini-2.5-flash-image", "google/gemini-2.5-flash-image-preview"];
export class StoryAiError extends Error {}

export const generateStoryImage = async (env: Env, prompt: string, photo?: { bytes: Uint8Array; type: string } | null) => {
  const openRouter = await getOpenRouterKey(env);
  if (!openRouter) throw new StoryAiError("AI belum aktif (API key OpenRouter belum dipasang admin).");
  const models = env.OPENROUTER_IMAGE_MODEL ? [env.OPENROUTER_IMAGE_MODEL, ...STORY_IMAGE_MODELS.filter((m) => m !== env.OPENROUTER_IMAGE_MODEL)] : STORY_IMAGE_MODELS;
  const content = photo
    ? [{ type: "text", text: prompt }, { type: "image_url", image_url: { url: `data:${photo.type};base64,${bytesToBase64(photo.bytes)}` } }]
    : prompt;
  let lastError = "Gagal membuat ilustrasi. Coba lagi sebentar lagi.";
  for (const model of models) {
    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${openRouter.key}`,
        "http-referer": env.APP_URL || "https://www.leosiqra.com",
        "x-title": env.APP_NAME || "Leosiqra",
      },
      body: JSON.stringify({ model, modalities: ["image", "text"], messages: [{ role: "user", content }] }),
    });
    if (!response.ok) {
      const body = (await response.text().catch(() => "")).slice(0, 400);
      console.error("Ilustrasi cerita: OpenRouter", model, response.status, body);
      lastError = response.status === 402 ? "Saldo AI (OpenRouter) admin habis — hubungi admin." : response.status === 429 ? "AI sedang ramai. Coba lagi sebentar lagi." : `AI menolak membuat gambar (kode ${response.status}).`;
      if (response.status === 402) break;
      continue;
    }
    type Img = { image_url?: { url?: string }; imageUrl?: { url?: string }; url?: string };
    const data = (await response.json().catch(() => ({}))) as { choices?: { message?: { images?: Img[]; content?: unknown } }[] };
    const msg = data.choices?.[0]?.message;
    const parts = Array.isArray(msg?.content) ? (msg!.content as Img[]) : [];
    const url = [...(msg?.images ?? []), ...parts].map((i) => i?.image_url?.url ?? i?.imageUrl?.url ?? i?.url ?? "").find((u) => u.startsWith("data:image/")) ?? "";
    const m = /^data:(image\/(?:png|jpeg|webp));base64,(.+)$/s.exec(url);
    if (!m) {
      console.error("Ilustrasi cerita: tanpa gambar", model, JSON.stringify(data).slice(0, 300));
      lastError = "AI tidak mengirim gambar (mungkin foto/cerita ditolak filter keamanan). Coba foto atau kalimat lain.";
      continue;
    }
    const binary = atob(m[2].replace(/\s/g, ""));
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    const type = sniffImageType(bytes);
    if (!type || bytes.length > 8 * 1024 * 1024) { lastError = "Gambar dari AI tidak valid."; continue; }
    return { bytes, type };
  }
  throw new StoryAiError(lastError);
};
