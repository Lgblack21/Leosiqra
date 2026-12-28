import { type Env } from "../dasar/env";
import { requireSession } from "../akun/akses";
import { json } from "../dasar/http";

let qfToken: { value: string; exp: number } | null = null;

const qfHosts = (env: Env) =>
  env.QF_ENV === "prelive"
    ? { auth: "https://prelive-oauth2.quran.foundation", api: "https://apis-prelive.quran.foundation" }
    : { auth: "https://oauth2.quran.foundation", api: "https://apis.quran.foundation" };

async function qfAccessToken(env: Env, fresh = false) {
  if (!fresh && qfToken && qfToken.exp > Date.now() + 60_000) return qfToken.value;
  const res = await fetch(`${qfHosts(env).auth}/oauth2/token`, {
    method: "POST",
    headers: {
      authorization: `Basic ${btoa(`${env.QF_CLIENT_ID}:${env.QF_CLIENT_SECRET}`)}`,
      "content-type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials&scope=content",
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`QF token ${res.status}`);
  const body = (await res.json()) as { access_token?: string; expires_in?: number };
  if (!body.access_token) throw new Error("QF token kosong");
  qfToken = { value: body.access_token, exp: Date.now() + (body.expires_in ?? 3600) * 1000 };
  return qfToken.value;
}

async function qfGet(env: Env, path: string) {
  for (let attempt = 0; attempt < 2; attempt++) {
    const token = await qfAccessToken(env, attempt > 0);
    const res = await fetch(`${qfHosts(env).api}/content/api/v4${path}`, {
      headers: { "x-auth-token": token, "x-client-id": env.QF_CLIENT_ID!, accept: "application/json" },
      signal: AbortSignal.timeout(8000),
    });
    if (res.status === 401 && attempt === 0) continue;
    if (!res.ok) throw new Error(`QF ${path} ${res.status}`);
    return (await res.json()) as Record<string, unknown>;
  }
  throw new Error("QF tidak bisa diakses");
}

const qfAudioUrl = (u: string) =>
  /^https?:\/\//.test(u) ? u : u.startsWith("//") ? `https:${u}` : `https://verses.quran.foundation/${u.replace(/^\/+/, "")}`;

export async function handleMemberTeduh(request: Request, env: Env, url: URL) {
  const authResult = await requireSession(env, request);
  if (authResult.error) return authResult.error;
  if (request.method !== "GET") return json({ error: "Not found" }, { status: 404 });
  if (!env.QF_CLIENT_ID || !env.QF_CLIENT_SECRET) {
    return json({ error: "Audio murattal sedang disiapkan.", code: "audio_unconfigured" }, { status: 503 });
  }
  const cache = (caches as unknown as { default: Cache }).default;
  const cached = async (key: string, make: () => Promise<unknown>) => {
    const req = new Request(`https://cache.leosiqra.internal/teduh/${key}`);
    const hit = await cache.match(req);
    if (hit) return new Response(hit.body, { headers: { "content-type": "application/json", "cache-control": "no-store" } });
    const data = await make();
    await cache.put(req, new Response(JSON.stringify(data), { headers: { "content-type": "application/json", "cache-control": "public, max-age=86400" } }));
    return json(data);
  };
  try {
    if (url.pathname === "/api/member/teduh/reciters") {
      return await cached("reciters", async () => {
        const body = await qfGet(env, "/resources/recitations?language=id");
        const list = (body.recitations as { id: number; reciter_name?: string; style?: string | null; translated_name?: { name?: string } }[]) ?? [];
        return { items: list.map((r) => ({ id: r.id, name: r.translated_name?.name || r.reciter_name || `Qari ${r.id}`, style: r.style ?? null })) };
      });
    }
    if (url.pathname === "/api/member/teduh/audio") {
      const surah = Number(url.searchParams.get("surah"));
      const reciter = Number(url.searchParams.get("reciter") || 7);
      if (!Number.isInteger(surah) || surah < 1 || surah > 114 || !Number.isInteger(reciter) || reciter < 1 || reciter > 100000) {
        return json({ error: "Permintaan tidak valid." }, { status: 400 });
      }
      return await cached(`audio-${reciter}-${surah}`, async () => {
        const items: { key: string; url: string }[] = [];
        for (let page = 1; page <= 10; page++) {
          const body = await qfGet(env, `/recitations/${reciter}/by_chapter/${surah}?per_page=50&page=${page}`);
          for (const f of (body.audio_files as { verse_key: string; url: string }[]) ?? []) items.push({ key: f.verse_key, url: qfAudioUrl(f.url) });
          const next = (body.pagination as { next_page?: number | null } | undefined)?.next_page;
          if (!next) break;
        }
        return { reciter, items };
      });
    }
    return json({ error: "Not found" }, { status: 404 });
  } catch (e) {
    console.error("Teduh audio:", e instanceof Error ? e.message : e);
    return json({ error: "Audio sedang tidak tersedia. Coba lagi nanti.", code: "audio_unavailable" }, { status: 502 });
  }
}
