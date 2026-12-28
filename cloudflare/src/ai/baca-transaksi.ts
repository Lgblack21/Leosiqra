import { type Env } from "../dasar/env";
import {
  getOpenRouterKey,
  aiFail,
  PARSE_TRANSACTION_MODELS,
  isAiQuotaError,
  notifyAiQuotaOnce,
  AI_QUOTA_MESSAGE,
  stripJsonFences,
} from "./openrouter";
import { todayWIB } from "../dasar/umum";
import { daysBetween } from "../../../src/lib/creditCycle";
import { requireSession } from "../akun/akses";
import { checkAiParseRateLimit } from "../dasar/batas";
import { json, parseJson } from "../dasar/http";
import { stashReceiptAttachment } from "../uang/lampiran-struk";

type ParsedTransactionSuggestion = {
  type: "pengeluaran" | "pemasukan";
  amount: number;
  category: string | null;
  sub_category: string | null;
  note: string | null;
  confidence: "high" | "medium" | "low";
  account_id?: string | null;
  date?: string | null;
  place?: { name: string | null; address: string | null } | null;
};

export const aiSaysNotTransaction = (ai: { status: number; body: Record<string, unknown> }) => ai.status === 422 && ai.body.code !== "ai_unavailable";

export async function aiExtractTransaction(env: Env, userId: string, input: { text?: string; imageBase64?: string }) {
  const hasImage = typeof input.imageBase64 === "string" && input.imageBase64.trim().length > 0;
  const openRouter = await getOpenRouterKey(env);
  if (!openRouter) {
    return aiFail({ ok: false, error: "AI belum dikonfigurasi.", code: "ai_unavailable" }, 422);
  }

  const categoryRows = await env.DB.prepare(
    `SELECT category, sub_category FROM categories WHERE user_id = ? ORDER BY category ASC`
  )
    .bind(userId)
    .all<{ category: string; sub_category: string }>();
  const userCategories = (categoryRows.results ?? []).map((c) => ({
    category: c.category,
    sub_category: c.sub_category,
  }));
  const accountRows = await env.DB.prepare(`SELECT id, name, type, currency FROM accounts WHERE user_id = ?`)
    .bind(userId)
    .all<{ id: string; name: string; type: string; currency: string }>();
  const userAccounts = accountRows.results ?? [];
  const today = todayWIB();

  const systemPrompt = `Kamu adalah asisten yang mengekstrak detail transaksi keuangan dari foto struk/nota ATAU teks hasil transkrip suara pengguna.
Balas HANYA dengan satu objek JSON valid, TANPA teks lain, TANPA markdown code fence, sesuai skema persis berikut:
{
  "type": "pengeluaran" | "pemasukan",
  "amount": <angka, tanpa simbol mata uang atau pemisah ribuan>,
  "category": <string, harus SALAH SATU dari daftar berikut, atau null kalau tidak yakin>,
  "sub_category": <string sub-kategori dari kategori yang dipilih, atau null>,
  "note": <string ringkas, misal nama merchant/deskripsi, atau null>,
  "confidence": "high" | "medium" | "low",
  "account": <nama rekening PERSIS dari daftar rekening di bawah kalau pengguna menyebutnya (mis. "pakai BCA", "dari cash"), atau null>,
  "date": <"YYYY-MM-DD" kalau pengguna menyebut waktu (mis. "kemarin", "2 hari lalu", "tanggal 25") atau tanggal tercetak di struk, atau null>,
  "place_name": <nama toko/merchant PERSIS seperti tercetak di struk (mis. "Indomaret Cipete Raya"), atau null kalau bukan struk / tidak ada>,
  "place_address": <alamat toko PERSIS seperti tercetak di struk (jalan, kelurahan/kecamatan, kota), atau null kalau tidak tercetak — JANGAN menebak>
}

Hari ini (WIB): ${today}.

Daftar kategori pengguna yang SAH (jangan mengarang nama di luar daftar ini):
${JSON.stringify(userCategories)}

Daftar rekening pengguna (pakai nama persis, jangan mengarang):
${JSON.stringify(userAccounts.map((a) => ({ name: a.name, type: a.type, currency: a.currency })))}`;

  const userContent = hasImage
    ? [
        { type: "text", text: "Ekstrak detail transaksi dari foto struk/nota ini." },
        { type: "image_url", image_url: { url: `data:image/jpeg;base64,${input.imageBase64}` } },
      ]
    : input.text!.trim();

  let rawContent: string;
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
          { role: "user", content: userContent },
        ],
        temperature: 0.2,
        max_tokens: 800,
        response_format: { type: "json_object" },
      }),
    });
    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`OpenRouter request gagal (${response.status}): ${errText.slice(0, 300)}`);
    }
    const data = (await response.json()) as { choices?: Array<{ message?: { content?: string } }> };
    rawContent = data.choices?.[0]?.message?.content?.trim() ?? "";
  } catch (error) {
    if (isAiQuotaError(error)) {
      console.warn("AI quota (402):", error instanceof Error ? error.message : error);
      await notifyAiQuotaOnce(env);
      return aiFail({ ok: false, error: AI_QUOTA_MESSAGE, code: "ai_quota" }, 503);
    }
    console.error("AI ekstrak transaksi gagal:", error instanceof Error ? error.message : error);
    return aiFail({ ok: false, error: "AI sedang gangguan. Coba lagi sebentar lagi, atau isi manual.", code: "ai_unavailable" }, 422);
  }

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(stripJsonFences(rawContent));
  } catch {
    return aiFail(
      {
        ok: false,
        error: "AI tidak bisa membaca data transaksi dari input ini. Coba foto/ucapan yang lebih jelas, atau isi manual.",
      },
      422
    );
  }

  const type = parsed.type === "pengeluaran" || parsed.type === "pemasukan" ? parsed.type : null;
  const amount = Number(parsed.amount);
  if (!type || !Number.isFinite(amount) || amount <= 0) {
    return aiFail(
      {
        ok: false,
        error: "AI tidak bisa membaca data transaksi dari input ini. Coba foto/ucapan yang lebih jelas, atau isi manual.",
      },
      422
    );
  }

  const matchedCategory = userCategories.find(
    (c) => c.category.toLowerCase() === String(parsed.category ?? "").toLowerCase()
  );

  const suggestion: ParsedTransactionSuggestion = {
    type,
    amount,
    category: matchedCategory?.category ?? null,
    sub_category: matchedCategory ? String(parsed.sub_category ?? matchedCategory.sub_category ?? "") || null : null,
    note: typeof parsed.note === "string" && parsed.note.trim() ? parsed.note.trim() : null,
    confidence: parsed.confidence === "high" || parsed.confidence === "medium" || parsed.confidence === "low"
      ? parsed.confidence
      : "low",
    account_id: null,
    date: null,
  };

  const aiAccount = String(parsed.account ?? "").trim().toLowerCase();
  if (aiAccount) {
    suggestion.account_id = userAccounts.find((a) => a.name.toLowerCase() === aiAccount)?.id ?? null;
  }
  const aiDate = String(parsed.date ?? "").trim().slice(0, 10);
  if (/^\d{4}-\d{2}-\d{2}$/.test(aiDate) && aiDate <= today && daysBetween(aiDate, today) <= 60) {
    suggestion.date = aiDate;
  }
  if (hasImage) {
    const placeName = typeof parsed.place_name === "string" ? parsed.place_name.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, 120) : "";
    const placeAddress = typeof parsed.place_address === "string" ? parsed.place_address.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, 240) : "";
    if (placeName || placeAddress) suggestion.place = { name: placeName || null, address: placeAddress || null };
  }

  return { ok: true as const, suggestion };
}

export async function handleParseTransaction(request: Request, env: Env) {
  const authResult = await requireSession(env, request);
  if (authResult.error) return authResult.error;

  if (!(await checkAiParseRateLimit(env, authResult.session.user.id))) {
    return json({ error: "Terlalu banyak permintaan AI. Coba lagi dalam beberapa saat." }, { status: 429 });
  }

  const payload = await parseJson<{ text?: string; imageBase64?: string }>(request);
  const hasText = typeof payload.text === "string" && payload.text.trim().length > 0;
  const hasImage = typeof payload.imageBase64 === "string" && payload.imageBase64.trim().length > 0;
  if (hasText === hasImage) {
    return json({ error: "Kirim salah satu: teks atau foto, tidak boleh dua-duanya atau kosong." }, { status: 400 });
  }
  if (hasText && payload.text!.length > 1000) {
    return json({ error: "Teks terlalu panjang (maksimal 1.000 karakter)." }, { status: 400 });
  }
  if (hasImage && payload.imageBase64!.length > 7_000_000) {
    return json({ error: "Foto terlalu besar. Coba foto ulang dengan resolusi lebih kecil." }, { status: 413 });
  }

  const ai = await aiExtractTransaction(env, authResult.session.user.id, hasImage ? { imageBase64: payload.imageBase64 } : { text: payload.text });
  if (!ai.ok) return json(ai.body, { status: ai.status });
  const suggestion = ai.suggestion;

  const attachmentId = hasImage ? await stashReceiptAttachment(env, authResult.session.user.id, payload.imageBase64!) : null;
  return json({ ok: true, suggestion, attachmentId });
}
