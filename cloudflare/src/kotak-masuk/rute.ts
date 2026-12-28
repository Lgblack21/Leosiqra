import { type Env } from "../dasar/env";
import { requireSession } from "../akun/akses";
import { statusEmail, tabelEmailBelumAda, AKSI_EMAIL, ubahEmail, type AksiEmail, alamatUtuh } from "../email-masuk";
import { json, parseJson } from "../dasar/http";
import { checkRateLimit } from "../dasar/batas";
import { identitasKunci, sandiCocok } from "../akun/kunci-aplikasi";
import { NOTIF_MAX_ITEMS, bacaNotifItem, type NotifItem, simpanNotifInbox } from "./dari-notifikasi";
import { nowIso } from "../dasar/umum";

const inboxTableMissing = (error: unknown) => error instanceof Error && /no such table: inbox_items/.test(error.message);
type BarisInbox = { id: string; source: string; status: string; title: string | null; sender: string | null; suggestion_json: string | null; received_at: string | null; created_at: string };
const INBOX_KEMBAR_MS = 3 * 3600_000;

const susunInbox = (baris: BarisInbox[]) => {
  const semua = baris.map((r) => {
    let suggestion: { type?: unknown; amount?: unknown } | null = null;
    try {
      suggestion = r.suggestion_json ? JSON.parse(r.suggestion_json) : null;
    } catch {
      suggestion = null;
    }
    return { r, suggestion, pada: Date.parse(r.received_at ?? r.created_at) };
  });
  return semua
    .filter((x) => x.r.status === "BARU")
    .map(({ r, suggestion, pada }) => {
      const kembar = suggestion
        ? semua.find((y) => y.r.source !== r.source && y.suggestion?.type === suggestion.type && y.suggestion?.amount === suggestion.amount && Math.abs(y.pada - pada) <= INBOX_KEMBAR_MS)
        : undefined;
      return {
        id: r.id, source: r.source, title: r.title, sender: r.sender, receivedAt: r.received_at ?? r.created_at, suggestion,
        kembar: kembar ? { source: kembar.r.source, tersimpan: kembar.r.status === "DISIMPAN" } : null,
      };
    });
};

export async function handleMemberInbox(request: Request, env: Env, pathname: string) {
  const authResult = await requireSession(env, request);
  if (authResult.error) return authResult.error;
  const userId = authResult.session.user.id;
  const [, , , , sub, action] = pathname.split("/");
  try {
    if (!sub && request.method === "GET") {
      const kolom = "id, source, status, title, sender, suggestion_json, received_at, created_at";
      const [baru, disimpan] = await env.DB.batch<BarisInbox>([
        env.DB.prepare(`SELECT ${kolom} FROM inbox_items WHERE user_id = ? AND status = 'BARU' ORDER BY COALESCE(received_at, created_at) DESC LIMIT 100`).bind(userId),
        env.DB.prepare(`SELECT ${kolom} FROM inbox_items WHERE user_id = ? AND status = 'DISIMPAN' AND created_at > ? ORDER BY created_at DESC LIMIT 100`)
          .bind(userId, new Date(Date.now() - 7 * 86400_000).toISOString()),
      ]);
      const items = susunInbox([...(baru.results ?? []), ...(disimpan.results ?? [])]);
      const email = await statusEmail(env.DB, userId).catch((error) => {
        if (tabelEmailBelumAda(error)) return null;
        throw error;
      });
      return json({
        items,
        gmail: { enabled: false, lastCheckAt: null },
        email: { aktif: Boolean(email?.alamat), terakhir: email?.terakhir ?? null },
      });
    }

    if (sub === "email" && !action && request.method === "GET") return json(await statusEmail(env.DB, userId));
    if (sub === "email" && !action && request.method === "POST") {
      const { aksi } = await parseJson<{ aksi?: unknown }>(request);
      if (!(AKSI_EMAIL as readonly unknown[]).includes(aksi)) return json({ error: "Pilihan tidak valid." }, { status: 400 });
      return json(await ubahEmail(env.DB, userId, aksi as AksiEmail));
    }

    if (sub === "email" && action === "alamat" && request.method === "POST") {
      if (!(await checkRateLimit(env, [`email-alamat:${userId}`]))) return json({ error: "Terlalu banyak percobaan. Tunggu sebentar." }, { status: 429 });
      const { password } = await parseJson<{ password?: unknown }>(request);
      const { punyaSandi, hash } = await identitasKunci(env, userId);
      if (!punyaSandi) return json({ error: "Akunmu masuk dengan Google dan belum punya kata sandi. Buat kata sandi dulu di Keamanan akun.", code: "butuh_sandi" }, { status: 400 });
      if (!(await sandiCocok(env, hash, password))) return json({ error: "Kata sandi salah." }, { status: 400 });
      return json({ alamat: await alamatUtuh(env.DB, userId) }, { headers: { "cache-control": "no-store" } });
    }

    if (sub === "notif" && !action && request.method === "POST") {
      const payload = await parseJson<{ items?: unknown }>(request);
      if (!Array.isArray(payload.items) || payload.items.length > NOTIF_MAX_ITEMS) return json({ error: "Data tidak valid." }, { status: 400 });
      const items = payload.items.map(bacaNotifItem).filter((i): i is NotifItem => i !== null);
      if (items.length) await simpanNotifInbox(env, userId, items);
      return json({ ok: true, diterima: items.length });
    }

    if (sub && action && request.method === "POST") {
      const id = sub;
      if (action === "claim") {
        const res = await env.DB.prepare(`UPDATE inbox_items SET status = 'DISIMPAN', decided_at = ? WHERE id = ? AND user_id = ? AND status = 'BARU'`)
          .bind(nowIso(), id, userId)
          .run();
        if (!res.meta.changes) return json({ error: "Usulan ini sudah diproses." }, { status: 409 });
        return json({ ok: true });
      }
      if (action === "release") {
        await env.DB.prepare(`UPDATE inbox_items SET status = 'BARU', decided_at = NULL WHERE id = ? AND user_id = ? AND status = 'DISIMPAN' AND transaction_id IS NULL`)
          .bind(id, userId)
          .run();
        return json({ ok: true });
      }
      if (action === "link") {
        const payload = await parseJson<{ transactionId?: unknown }>(request);
        const transactionId = String(payload.transactionId ?? "");
        const tx = await env.DB.prepare("SELECT id FROM transactions WHERE id = ? AND user_id = ?").bind(transactionId, userId).first();
        if (!tx) return json({ error: "Transaksi tidak ditemukan." }, { status: 404 });
        await env.DB.prepare(`UPDATE inbox_items SET transaction_id = ? WHERE id = ? AND user_id = ? AND status = 'DISIMPAN'`)
          .bind(transactionId, id, userId)
          .run();
        return json({ ok: true });
      }
      if (action === "ignore") {
        await env.DB.prepare(`UPDATE inbox_items SET status = 'DIABAIKAN', decided_at = ? WHERE id = ? AND user_id = ? AND status = 'BARU'`)
          .bind(nowIso(), id, userId)
          .run();
        return json({ ok: true });
      }
    }
    return json({ error: "Not found" }, { status: 404 });
  } catch (error) {
    if (tabelEmailBelumAda(error)) return json({ error: "Catat dari email belum aktif. Coba lagi nanti." }, { status: 503 });
    if (inboxTableMissing(error)) {
      console.error("Kotak Masuk: tabel inbox_items belum ada (migrasi 0019 belum diterapkan)");
      return json({ error: "Fitur Kotak Masuk belum aktif. Coba lagi nanti." }, { status: 503 });
    }
    if (error instanceof Error && error.message === "Payload JSON tidak valid.") return json({ error: "Payload JSON tidak valid." }, { status: 400 });
    throw error;
  }
}
