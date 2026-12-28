import { type Env } from "../dasar/env";
import { todayWIB, nowIso, generateId } from "../dasar/umum";
import { mealShift, readMealTarget } from "../makan/target";
import { requireSession } from "../akun/akses";
import { parseJson, json } from "../dasar/http";
import { buildUserContext } from "./konteks";
import { readUserPrefs } from "../akun/preferensi";
import { runAiAssistant } from "./asisten";
import { bahasaUser } from "../dasar/bahasa";
import { isAiQuotaError, notifyAiQuotaOnce, AI_QUOTA_MESSAGE } from "./openrouter";

const AI_CHAT_PAGES: Record<string, string> = {
  makan: "Olahragaku › Makan — catatan makan harian dari foto (kalori & gizi perkiraan AI), bisa langsung dicatat jadi pengeluaran Makanan & Minuman. Jawab soal makan, gizi umum, dan belanja makan; bukan diagnosis medis.",
  kesehatan: "Sehatku › Cek — cek kesehatan rutin & pencegahan (panduan umum, sebut sumber resmi seperti Kemenkes bila relevan). Bukan diagnosis; sarankan ke tenaga kesehatan untuk keluhan.",
  asuransi: "Sehatku › Asuransi — biaya kesehatan setahun (kategori Kesehatan), polis milik user (premi, jatuh tempo), dan klaim reimburse. Jelaskan istilah asuransi dengan bahasa awam; jangan merekomendasikan produk/perusahaan tertentu dan bukan nasihat medis/hukum.",
  cerita: "Cerita Hari Ini — jurnal harian dengan mood, foto, ilustrasi AI, dan ringkasan uang hari itu.",
  fokus: "Fokus bareng Leo — timer fokus/pomodoro, musik, latihan napas.",
  ladang: "Ladangku — usaha (kasir, stok, tim), jual barang nganggur, dan tagih utang.",
  investasi: "Investasiku — portofolio saham, reksa dana, deposito, emas, kripto.",
};

const aiMealContext = async (env: Env, userId: string) => {
  try {
    const today = todayWIB();
    const rows = await env.DB.prepare("SELECT date, time, slot, name, kcal, protein, carbs, fat, price FROM meals WHERE user_id = ? AND date >= ? ORDER BY date DESC, time DESC LIMIT 40").bind(userId, mealShift(today, -6)).all();
    return { hariIni: today, targetKkal: await readMealTarget(env, userId), makan7Hari: rows.results ?? [] };
  } catch {
    return { catatan: "Olahragaku › Makan belum aktif / belum ada data." };
  }
};

export async function handleAiChat(request: Request, env: Env) {
  const authResult = await requireSession(env, request);
  if (authResult.error) {
    return authResult.error;
  }

  const payload = await parseJson<{ prompt?: string; page?: unknown }>(request);
  if (!payload.prompt?.trim()) {
    return json({ error: "Prompt wajib diisi." }, { status: 400 });
  }
  if (payload.prompt.length > 2000) {
    return json({ error: "Pesan terlalu panjang (maksimal 2.000 karakter)." }, { status: 400 });
  }
  if (env.AI_PARSE_RATE_LIMITER) {
    const { success } = await env.AI_PARSE_RATE_LIMITER.limit({ key: `ai-chat:user:${authResult.session.user.id}` });
    if (!success) {
      return json({ error: "Terlalu banyak pesan dalam waktu singkat. Coba lagi sebentar lagi." }, { status: 429 });
    }
  }

  let existing:
    | { id: string; messages_json: string }
    | { user_id: string; messages_json: string }
    | null = null;
  let useLegacyAiChatSchema = false;
  try {
    existing = await env.DB.prepare("SELECT id, messages_json FROM ai_chats WHERE user_id = ?")
      .bind(authResult.session.user.id)
      .first<{ id: string; messages_json: string }>();
  } catch {
    useLegacyAiChatSchema = true;
    existing = await env.DB.prepare("SELECT user_id, messages_json FROM ai_chats WHERE user_id = ?")
      .bind(authResult.session.user.id)
      .first<{ user_id: string; messages_json: string }>();
  }

  const nextMessages: Array<{ role: string; content: string; createdAt: string }> = existing
    ? JSON.parse(existing.messages_json)
    : [];

  const history = (nextMessages as Array<Record<string, unknown>>)
    .map((m) => {
      const role = m.role === "user" ? "user" : m.role === "assistant" || m.role === "model" ? "assistant" : null;
      const content = typeof m.content === "string" ? m.content : typeof m.text === "string" ? m.text : "";
      return role && content.trim() ? { role: role as "user" | "assistant", content } : null;
    })
    .filter((m): m is { role: "user" | "assistant"; content: string } => m !== null);

  const baseContext = await buildUserContext(env, authResult.session.user.id);
  const page = typeof payload.page === "string" && AI_CHAT_PAGES[payload.page] ? payload.page : null;
  const userContext = page ? { ...baseContext, halamanAktif: { halaman: AI_CHAT_PAGES[page], ...(page === "makan" ? { makanku: await aiMealContext(env, authResult.session.user.id) } : {}) } } : baseContext;
  const { aiMemory } = await readUserPrefs(env, authResult.session.user.id);
  let answer: string;
  try {
    answer = await runAiAssistant(env, payload.prompt, userContext, history, aiMemory, bahasaUser(request));
  } catch (error) {
    if (isAiQuotaError(error)) {
      console.warn("AI quota (402):", error instanceof Error ? error.message : error);
      await notifyAiQuotaOnce(env);
      return json({ error: AI_QUOTA_MESSAGE, code: "ai_quota" }, { status: 503 });
    }
    console.error("AI chat gagal:", error);
    return json({ error: "AI lagi ada gangguan sebentar. Coba kirim ulang ya." }, { status: 502 });
  }

  const userId = authResult.session.user.id;
  const giliran = [
    { role: "user", content: payload.prompt, createdAt: nowIso() },
    { role: "assistant", content: answer, createdAt: nowIso() },
  ];
  let messages = [...nextMessages, ...giliran].slice(-200);
  let baru = !existing;
  if (baru) {
    const kolom = useLegacyAiChatSchema ? "" : "id, ";
    const nilai = useLegacyAiChatSchema ? [] : [generateId()];
    const hasil = await env.DB.prepare(
      `INSERT INTO ai_chats (${kolom}user_id, messages_json, updated_at)
       SELECT ${nilai.map(() => "?, ").join("")}?, ?, CURRENT_TIMESTAMP
        WHERE NOT EXISTS (SELECT 1 FROM ai_chats WHERE user_id = ?)`
    )
      .bind(...nilai, userId, JSON.stringify(messages), userId)
      .run();
    baru = hasil.meta.changes > 0;
    if (!baru) {
      const lain = await env.DB.prepare("SELECT messages_json FROM ai_chats WHERE user_id = ?").bind(userId).first<{ messages_json: string }>();
      messages = [...(JSON.parse(lain?.messages_json || "[]") as typeof nextMessages), ...giliran].slice(-200);
    }
  }
  if (!baru) {
    await env.DB.prepare("UPDATE ai_chats SET messages_json = ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ?")
      .bind(JSON.stringify(messages), userId)
      .run();
  }

  return json({ answer, messages });
}
