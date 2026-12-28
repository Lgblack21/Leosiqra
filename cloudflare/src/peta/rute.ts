import { cleanText } from "../dasar/isian";
import { type Env } from "../dasar/env";
import { requireSession } from "../akun/akses";
import { parseJson, json } from "../dasar/http";
import { nowIso } from "../dasar/umum";
import { placesTableMissing } from "../uang/tempat";

const PLACE_SOURCES = ["gps", "cari", "pin", "struk"] as const;
type PlaceArea = { kel: string | null; kec: string | null; kota: string | null; prov: string | null };

const parsePlaceArea = (a: Record<string, string> | undefined | null): PlaceArea | null => {
  if (!a || a.country_code !== "id") return null;
  const clean = (v: string | undefined) => cleanText(v, 80);
  const jakarta = /jakarta/i.test(a.city ?? "") || a["ISO3166-2-lvl4"] === "ID-JK";
  const kec = clean(a.district ?? a.municipality ?? (jakarta || a.village ? a.suburb : undefined));
  const kel = clean(a.village ?? (a.district ? a.suburb : undefined) ?? a.quarter ?? a.hamlet);
  const kota = clean(jakarta ? (a.city_district ?? a.city) : (a.city ?? a.county ?? a.regency ?? a.town));
  const prov = clean(a.state ?? (jakarta ? "DKI Jakarta" : undefined));
  if (!kec && !kel && !kota) return null;
  return { kel, kec, kota, prov };
};

export async function handleMemberPlaces(request: Request, env: Env, url: URL) {
  const authResult = await requireSession(env, request);
  if (authResult.error) return authResult.error;
  const userId = authResult.session.user.id;
  const pathname = url.pathname;
  try {
    if (pathname === "/api/member/places/areas" && request.method === "POST") {
      const raw = await parseJson<{ points?: unknown }>(request);
      const keys = [...new Set(
        (Array.isArray(raw.points) ? raw.points : []).slice(0, 60).flatMap((p) => {
          const lat = Number((p as { lat?: unknown })?.lat);
          const lng = Number((p as { lng?: unknown })?.lng);
          if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return [];
          return [`${lat.toFixed(3)},${lng.toFixed(3)}`];
        })
      )].slice(0, 40);
      const cache = (caches as unknown as { default: Cache }).default;
      const keyReq = (k: string) => new Request(`https://cache.leosiqra.internal/area?k=${encodeURIComponent(k)}`);
      const areas: Record<string, PlaceArea | null> = {};
      const misses: string[] = [];
      for (const k of keys) {
        const hit = await cache.match(keyReq(k));
        if (hit) areas[k] = ((await hit.json().catch(() => ({ area: null }))) as { area: PlaceArea | null }).area;
        else misses.push(k);
      }
      let done = 0;
      if (misses.length && env.AI_PARSE_RATE_LIMITER) {
        const { success } = await env.AI_PARSE_RATE_LIMITER.limit({ key: `geo-area:user:${userId}` });
        if (!success) return json({ areas, pending: misses.length });
      }
      for (const k of misses.slice(0, 4)) {
        if (done > 0) await new Promise((r) => setTimeout(r, 1100));
        const [lat, lng] = k.split(",");
        const upstream = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=14&addressdetails=1&accept-language=id`,
          { headers: { "User-Agent": "Leosiqra/3 (+https://www.leosiqra.com)", Referer: "https://www.leosiqra.com/" }, signal: AbortSignal.timeout(6000) }
        ).catch(() => null);
        if (!upstream || !upstream.ok) break;
        const body = (await upstream.json().catch(() => null)) as { address?: Record<string, string> } | null;
        const area = parsePlaceArea(body?.address);
        areas[k] = area;
        done++;
        await cache.put(keyReq(k), new Response(JSON.stringify({ area }), {
          headers: { "content-type": "application/json", "cache-control": `public, max-age=${area ? 7776000 : 604800}` },
        }));
      }
      return json({ areas, pending: misses.length - done });
    }
    if (pathname === "/api/member/places/search" && request.method === "GET") {
      const q = (url.searchParams.get("q") ?? "").trim().replace(/\s+/g, " ");
      if (q.length < 3 || q.length > 100) return json({ error: "Ketik minimal 3 huruf nama tempat." }, { status: 400 });
      if (env.AI_PARSE_RATE_LIMITER) {
        const { success } = await env.AI_PARSE_RATE_LIMITER.limit({ key: `geo:user:${userId}` });
        if (!success) return json({ error: "Terlalu banyak pencarian. Coba lagi sebentar." }, { status: 429 });
      }
      const target = `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=0&limit=6&countrycodes=id&accept-language=id&q=${encodeURIComponent(q)}`;
      const cacheKey = new Request(`https://cache.leosiqra.internal/geo?q=${encodeURIComponent(q.toLowerCase())}`);
      const cache = (caches as unknown as { default: Cache }).default;
      let res = await cache.match(cacheKey);
      if (!res) {
        const upstream = await fetch(target, {
          headers: { "User-Agent": "Leosiqra/3 (+https://www.leosiqra.com)", Referer: "https://www.leosiqra.com/" },
          signal: AbortSignal.timeout(8000),
        }).catch(() => null);
        if (!upstream || !upstream.ok) return json({ error: "Pencarian tempat sedang tidak tersedia. Geser pin di peta saja." }, { status: 502 });
        const raw = (await upstream.json().catch(() => [])) as { lat?: string; lon?: string; name?: string; display_name?: string }[];
        const items = (Array.isArray(raw) ? raw : []).slice(0, 6).flatMap((r) => {
          const lat = Number(r.lat);
          const lng = Number(r.lon);
          if (!Number.isFinite(lat) || !Number.isFinite(lng)) return [];
          return [{ lat, lng, name: cleanText(r.name, 120) ?? cleanText(r.display_name, 120), address: cleanText(r.display_name, 240) }];
        });
        res = new Response(JSON.stringify({ items }), { headers: { "content-type": "application/json", "cache-control": "public, max-age=2592000" } });
        await cache.put(cacheKey, res.clone());
      }
      return new Response(res.body, { headers: { "content-type": "application/json", "cache-control": "no-store" } });
    }
    if (pathname === "/api/member/places" && request.method === "GET") {
      const days = Math.min(400, Math.max(1, Number(url.searchParams.get("days")) || 90));
      const since = new Date(Date.now() + 7 * 3600_000 - days * 86400_000).toISOString().slice(0, 10);
      const rows = await env.DB.prepare(
        `SELECT p.tx_id, p.lat, p.lng, p.name, p.address, p.source, t.date, t.created_at, t.type, t.amount, t.amount_idr, t.currency, t.category, t.sub_category, t.note
           FROM tx_places p JOIN transactions t ON t.id = p.tx_id AND t.user_id = p.user_id
          WHERE p.user_id = ? AND t.date >= ? ORDER BY t.date DESC LIMIT 3000`
      ).bind(userId, since).all();
      return json({ items: rows.results ?? [], ready: true });
    }
    if (pathname === "/api/member/places" && request.method === "DELETE") {
      const r = await env.DB.prepare("DELETE FROM tx_places WHERE user_id = ?").bind(userId).run();
      return json({ ok: true, deleted: r.meta?.changes ?? 0 });
    }
    const m = /^\/api\/member\/places\/([A-Za-z0-9_-]{1,64})$/.exec(pathname);
    if (m && request.method === "PUT") {
      const raw = await parseJson<Record<string, unknown>>(request);
      const lat = Number(raw.lat);
      const lng = Number(raw.lng);
      if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
        return json({ error: "Koordinat tidak valid." }, { status: 400 });
      }
      const source = (PLACE_SOURCES as readonly unknown[]).includes(raw.source) ? (raw.source as string) : "pin";
      const own = await env.DB.prepare("SELECT 1 FROM transactions WHERE id = ? AND user_id = ?").bind(m[1], userId).first();
      if (!own) return json({ error: "Transaksi tidak ditemukan." }, { status: 404 });
      const now = nowIso();
      await env.DB.prepare(
        `INSERT INTO tx_places (tx_id, user_id, lat, lng, name, address, source, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(tx_id) DO UPDATE SET lat = excluded.lat, lng = excluded.lng, name = excluded.name,
           address = excluded.address, source = excluded.source, updated_at = excluded.updated_at
         WHERE tx_places.user_id = excluded.user_id`
      ).bind(m[1], userId, Math.round(lat * 1e6) / 1e6, Math.round(lng * 1e6) / 1e6, cleanText(raw.name, 120), cleanText(raw.address, 240), source, now, now).run();
      return json({ ok: true });
    }
    if (m && request.method === "DELETE") {
      await env.DB.prepare("DELETE FROM tx_places WHERE tx_id = ? AND user_id = ?").bind(m[1], userId).run();
      return json({ ok: true });
    }
    return json({ error: "Not found" }, { status: 404 });
  } catch (e) {
    if (placesTableMissing(e)) {
      if (request.method === "GET" && pathname === "/api/member/places") return json({ items: [], ready: false });
      return json({ error: "Peta Belanja belum aktif (menunggu pembaruan database)." }, { status: 503 });
    }
    if (e instanceof Error && e.message === "Payload JSON tidak valid.") return json({ error: "Payload JSON tidak valid." }, { status: 400 });
    throw e;
  }
}
