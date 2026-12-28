import { type Env } from "../dasar/env";
import { rateLimiterMissing } from "../dasar/batas";
import { requireSession } from "../akun/akses";
import { json, parseJson } from "../dasar/http";
import { tcgdexCard, type TcgCard, tcgSetIdOf, tcgdexSet, TCGDEX_ID_RE } from "./kartu";
import { STEAM_SYNC_COOLDOWN_MS, resolveSteamId64, fetchSteamInventory, skinportPrices, steamIconUrl } from "./steam";
import { nowIso, generateId } from "../dasar/umum";
import { snapshotCollectibleValue } from "./nilai";
import { COLLECTIBLE_REFRESH_HOURS, collectiblesTableMissing } from "./dasar";
import { sanitizeCollectibleFields } from "./isi";
import { deleteItemPhotos, sniffImageType } from "../dasar/gambar";
import { checkItemPhotoRateLimit, ITEM_PHOTO_MAX_BYTES } from "../barang/dasar";

const COLLECTIBLE_KINDS = ["pokemon", "steam", "lainnya"] as const;
const COLLECTIBLES_MAX_PER_USER = 2000;

const COLLECTIBLE_COLUMNS =
  "id, kind, ref_id, name, set_name, number, rarity, variant, image_url, CASE WHEN photo_key IS NULL THEN 0 ELSE 1 END AS has_photo, quantity, purchase_price, manual_value, market_price, market_currency, market_updated_at, condition, grade, acquired_date, note, created_at, updated_at";

const checkCollectibleRateLimit = async (env: Env, userId: string): Promise<boolean> => {
  if (!env.MCP_RATE_LIMITER) return rateLimiterMissing(env, "MCP_RATE_LIMITER");
  const { success } = await env.MCP_RATE_LIMITER.limit({ key: `koleksi:user:${userId}` });
  return success;
};

export async function handleCollectibleRoutes(request: Request, env: Env, pathname: string, url: URL) {
  const authResult = await requireSession(env, request);
  if (authResult.error) return authResult.error;
  const userId = authResult.session.user.id;
  try {
    if (pathname === "/api/member/collectibles/pokemon/search" && request.method === "GET") {
      if (!(await checkCollectibleRateLimit(env, userId))) return json({ error: "Terlalu cepat. Coba lagi sebentar." }, { status: 429 });
      const q = (url.searchParams.get("q") ?? "").replace(/[\u0000-\u001f<>]/g, " ").trim().slice(0, 60);
      const m = /^(.*?)(?:\s+#?(\d{1,4}[a-z]?)(?:\s*\/\s*\d{1,4})?)?$/i.exec(q);
      const name = (m?.[1] ?? q).trim();
      const number = m?.[2]?.replace(/^0+(?=\d)/, "");
      if (name.length < 2) return json({ items: [] });
      const list = await fetch(`https://api.tcgdex.net/v2/en/cards?name=${encodeURIComponent(name)}&pagination:itemsPerPage=60`, { headers: { accept: "application/json" } })
        .then((r) => (r.ok ? (r.json() as Promise<Array<{ id: string; localId: string; name: string; image?: string }>>) : []))
        .catch(() => []);
      const picked = (Array.isArray(list) ? list : [])
        .filter((c) => c?.id && c.image && (!number || String(c.localId).replace(/^0+(?=\d)/, "").toLowerCase() === number.toLowerCase()))
        .slice(0, 12);
      const cards = (await Promise.all(picked.map((c) => tcgdexCard(c.id)))).filter((c): c is TcgCard => !!c);
      const best = (c: TcgCard) => Math.max(0, ...Object.values(c.prices).map((p) => (p.currency === "USD" ? p.price : p.price * 1.08)));
      cards.sort((a, b) => best(b) - best(a));
      return json({ items: cards });
    }
    const cardMatch = /^\/api\/member\/collectibles\/pokemon\/card\/([^/]+)$/.exec(pathname);
    if (cardMatch && request.method === "GET") {
      const card = await tcgdexCard(decodeURIComponent(cardMatch[1]));
      if (!card) return json({ error: "Kartu tidak ditemukan." }, { status: 404 });
      return json({ item: card });
    }

    if (pathname === "/api/member/collectibles/pokemon/sets" && request.method === "GET") {
      const { results } = await env.DB.prepare("SELECT DISTINCT ref_id FROM collectibles WHERE user_id = ? AND kind = 'pokemon' AND ref_id IS NOT NULL")
        .bind(userId)
        .all<{ ref_id: string }>();
      const owned = new Map<string, number>();
      for (const { ref_id } of results ?? []) {
        const sid = tcgSetIdOf(ref_id);
        if (sid) owned.set(sid, (owned.get(sid) ?? 0) + 1);
      }
      const top = [...owned.entries()].sort((a, b) => b[1] - a[1]).slice(0, 20);
      const sets = await Promise.all(top.map(async ([sid, n]) => {
        const s = await tcgdexSet(sid);
        return s && s.official > 0 ? { ...s, owned: n } : null;
      }));
      return json({ items: sets.filter(Boolean) });
    }

    if (pathname === "/api/member/collectibles/steam/import" && request.method === "POST") {
      if (!(await checkCollectibleRateLimit(env, userId))) return json({ error: "Terlalu cepat. Coba lagi sebentar." }, { status: 429 });
      const raw = await parseJson<{ profile?: unknown }>(request);
      const meta = await env.DB.prepare("SELECT CASE WHEN json_valid(metadata_json) THEN json_extract(metadata_json, '$.steam') END AS steam FROM users WHERE id = ?")
        .bind(userId)
        .first<{ steam: string | null }>();
      let linked: { id?: string; syncedAt?: string } = {};
      try { linked = meta?.steam ? JSON.parse(meta.steam) : {}; } catch { linked = {}; }
      if (linked.syncedAt && Date.now() - Date.parse(linked.syncedAt) < STEAM_SYNC_COOLDOWN_MS) return json({ error: "Baru saja disinkron. Coba lagi 2 menit lagi." }, { status: 429 });
      const input = typeof raw.profile === "string" ? raw.profile.slice(0, 200) : linked.id ?? "";
      if (!input.trim()) return json({ error: "Tempel tautan profil Steam atau Steam ID kamu." }, { status: 400 });
      const id64 = await resolveSteamId64(input);
      if (!id64) return json({ error: "Profil Steam tidak ditemukan. Cek lagi tautannya." }, { status: 400 });
      const inv = await fetchSteamInventory(id64);
      if (!inv.ok) return json({ error: inv.error }, { status: inv.status });
      const existing = await env.DB.prepare("SELECT id, ref_id FROM collectibles WHERE user_id = ? AND kind = 'steam'").bind(userId).all<{ id: string; ref_id: string }>();
      const have = new Map((existing.results ?? []).map((r) => [r.ref_id, r.id]));
      const others = await env.DB.prepare("SELECT COUNT(*) AS n FROM collectibles WHERE user_id = ? AND kind <> 'steam'").bind(userId).first<{ n: number }>();
      const room = Math.max(0, COLLECTIBLES_MAX_PER_USER - Number(others?.n ?? 0));
      const items = inv.items.sort((a, b) => b.count - a.count).slice(0, room);
      const { prices } = await skinportPrices(items.map((i) => i.name));
      const now = nowIso();
      const stmts: D1PreparedStatement[] = [];
      let added = 0;
      let updated = 0;
      const keep = new Set<string>();
      for (const it of items) {
        keep.add(it.name);
        const price = prices.get(it.name);
        const img = it.icon ? steamIconUrl(it.icon) : null;
        const oldId = have.get(it.name);
        if (oldId) {
          updated++;
          stmts.push(
            env.DB.prepare(
              `UPDATE collectibles SET quantity = ?, set_name = ?, image_url = COALESCE(?, image_url),
                 market_price = COALESCE(?, market_price), market_currency = 'USD', market_updated_at = CASE WHEN ? IS NULL THEN market_updated_at ELSE ? END, updated_at = ?
               WHERE id = ? AND user_id = ?`
            ).bind(it.count, it.type, img, price ?? null, price ?? null, now, now, oldId, userId)
          );
        } else {
          added++;
          stmts.push(
            env.DB.prepare(
              `INSERT INTO collectibles (id, user_id, kind, ref_id, name, set_name, image_url, quantity, purchase_price, market_price, market_currency, market_updated_at, created_at, updated_at)
               VALUES (?, ?, 'steam', ?, ?, ?, ?, ?, 0, ?, 'USD', ?, ?, ?)`
            ).bind(generateId(), userId, it.name, it.name.slice(0, 80), it.type, img, it.count, price ?? null, price != null ? now : null, now, now)
          );
        }
      }
      let removed = 0;
      if (inv.complete && items.length === inv.items.length) {
        for (const [name, id] of have) {
          if (keep.has(name)) continue;
          removed++;
          stmts.push(env.DB.prepare("DELETE FROM collectibles WHERE id = ? AND user_id = ? AND kind = 'steam'").bind(id, userId));
        }
      }
      for (let i = 0; i < stmts.length; i += 100) await env.DB.batch(stmts.slice(i, i + 100));
      await env.DB.prepare(`UPDATE users SET metadata_json = json_set(CASE WHEN json_valid(metadata_json) THEN metadata_json ELSE '{}' END, '$.steam', json(?)) WHERE id = ?`)
        .bind(JSON.stringify({ id: id64, syncedAt: now }), userId)
        .run();
      await snapshotCollectibleValue(env, userId).catch(() => undefined);
      return json({ ok: true, steamId: id64, total: items.length, added, updated, removed, priced: items.filter((i) => prices.has(i.name)).length, truncated: items.length < inv.items.length });
    }
    if (pathname === "/api/member/collectibles/steam" && request.method === "DELETE") {
      await env.DB.batch([
        env.DB.prepare("DELETE FROM collectibles WHERE user_id = ? AND kind = 'steam'").bind(userId),
        env.DB.prepare("UPDATE users SET metadata_json = json_remove(metadata_json, '$.steam') WHERE id = ? AND json_valid(metadata_json)").bind(userId),
      ]);
      await snapshotCollectibleValue(env, userId).catch(() => undefined);
      return json({ ok: true });
    }

    if (pathname === "/api/member/collectibles/refresh" && request.method === "POST") {
      if (!(await checkCollectibleRateLimit(env, userId))) return json({ ok: true, updated: 0 });
      const cutoff = new Date(Date.now() - COLLECTIBLE_REFRESH_HOURS * 3600e3).toISOString();
      const { results } = await env.DB.prepare(
        `SELECT DISTINCT ref_id FROM collectibles WHERE user_id = ? AND kind = 'pokemon' AND ref_id IS NOT NULL
           AND (market_updated_at IS NULL OR market_updated_at < ?) LIMIT 25`
      )
        .bind(userId, cutoff)
        .all<{ ref_id: string }>();
      let updated = 0;
      const now = nowIso();
      for (const { ref_id } of results ?? []) {
        const card = await tcgdexCard(ref_id);
        if (!card) continue;
        const rows = await env.DB.prepare("SELECT id, variant FROM collectibles WHERE user_id = ? AND kind = 'pokemon' AND ref_id = ?").bind(userId, ref_id).all<{ id: string; variant: string | null }>();
        const stmts = (rows.results ?? []).map((r) => {
          const p = (r.variant && card.prices[r.variant]) || Object.values(card.prices)[0];
          return env.DB.prepare("UPDATE collectibles SET market_price = ?, market_currency = ?, market_updated_at = ? WHERE id = ? AND user_id = ?").bind(p ? p.price : null, p ? p.currency : null, now, r.id, userId);
        });
        if (stmts.length) {
          await env.DB.batch(stmts);
          updated += stmts.length;
        }
      }
      const steamRows = await env.DB.prepare(
        `SELECT DISTINCT ref_id FROM collectibles WHERE user_id = ? AND kind = 'steam' AND ref_id IS NOT NULL
           AND (market_updated_at IS NULL OR market_updated_at < ?) LIMIT 100`
      )
        .bind(userId, cutoff)
        .all<{ ref_id: string }>();
      const names = (steamRows.results ?? []).map((r) => r.ref_id);
      if (names.length) {
        const { prices, checked } = await skinportPrices(names);
        const stmts = [...checked].map((n) =>
          env.DB.prepare(
            "UPDATE collectibles SET market_price = COALESCE(?, market_price), market_currency = 'USD', market_updated_at = ? WHERE user_id = ? AND kind = 'steam' AND ref_id = ?"
          ).bind(prices.get(n) ?? null, now, userId, n)
        );
        if (stmts.length) {
          await env.DB.batch(stmts);
          updated += prices.size;
        }
      }
      await snapshotCollectibleValue(env, userId);
      return json({ ok: true, updated });
    }

    if (pathname === "/api/member/collectibles") {
      if (request.method === "GET") {
        const rows = await env.DB.prepare(`SELECT ${COLLECTIBLE_COLUMNS} FROM collectibles WHERE user_id = ? ORDER BY created_at DESC LIMIT ?`).bind(userId, COLLECTIBLES_MAX_PER_USER).all();
        const hist = await env.DB.prepare("SELECT day, value_idr, cost_idr FROM collectible_value_history WHERE user_id = ? ORDER BY day DESC LIMIT 366").bind(userId).all();
        const meta = await env.DB.prepare("SELECT CASE WHEN json_valid(metadata_json) THEN json_extract(metadata_json, '$.steam') END AS steam FROM users WHERE id = ?")
          .bind(userId)
          .first<{ steam: string | null }>();
        let steam: { id?: string; syncedAt?: string } | null = null;
        try { steam = meta?.steam ? JSON.parse(meta.steam) : null; } catch { steam = null; }
        return json({ items: rows.results ?? [], history: (hist.results ?? []).reverse(), steam: steam?.id ? { id: steam.id, syncedAt: steam.syncedAt ?? null } : null });
      }
      if (request.method === "POST") {
        const raw = await parseJson<Record<string, unknown>>(request);
        const kind = typeof raw.kind === "string" && (COLLECTIBLE_KINDS as readonly string[]).includes(raw.kind) ? raw.kind : null;
        if (!kind) return json({ error: "Jenis koleksi tidak dikenal." }, { status: 400 });
        if (kind === "steam") return json({ error: "Item Steam ditambahkan lewat Impor Steam." }, { status: 400 });
        const parsed = sanitizeCollectibleFields(raw);
        if (!parsed.ok) return json({ error: parsed.error }, { status: 400 });
        const f = parsed.fields;
        let card: TcgCard | null = null;
        if (kind === "pokemon") {
          if (typeof raw.ref_id !== "string" || !TCGDEX_ID_RE.test(raw.ref_id)) return json({ error: "Kartu tidak dikenal." }, { status: 400 });
          card = await tcgdexCard(raw.ref_id);
          if (!card) return json({ error: "Data kartu tidak bisa diambil. Coba lagi sebentar." }, { status: 502 });
          if (f.variant && !card.prices[f.variant]) f.variant = null;
        } else if (!f.name) {
          return json({ error: "Nama koleksi wajib diisi." }, { status: 400 });
        }
        const price = card ? (f.variant && card.prices[f.variant]) || Object.values(card.prices)[0] : undefined;
        const id = generateId();
        const now = nowIso();
        const res = await env.DB.prepare(
          `INSERT INTO collectibles (id, user_id, kind, ref_id, name, set_name, number, rarity, variant, image_url, quantity, purchase_price, manual_value,
             market_price, market_currency, market_updated_at, condition, grade, acquired_date, note, created_at, updated_at)
           SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
            WHERE (SELECT COUNT(*) FROM collectibles WHERE user_id = ?) < ?`
        )
          .bind(
            id, userId, kind, card?.id ?? null, card ? card.name : f.name!, card?.set ?? null, card?.number ?? null, card?.rarity ?? null,
            card ? f.variant ?? (Object.keys(card.prices)[0] ?? null) : null, card?.image ?? null, f.quantity ?? 1, f.purchase_price ?? 0,
            kind === "lainnya" ? f.manual_value ?? null : null, price ? price.price : null, price ? price.currency : null, card ? now : null,
            f.condition ?? null, f.grade ?? null, f.acquired_date ?? null, f.note ?? null, now, now, userId, COLLECTIBLES_MAX_PER_USER
          )
          .run();
        if (!res.meta.changes) return json({ error: `Maksimal ${COLLECTIBLES_MAX_PER_USER} koleksi.` }, { status: 409 });
        await snapshotCollectibleValue(env, userId).catch(() => undefined);
        return json({ ok: true, id }, { status: 201 });
      }
      return json({ error: "Method not allowed" }, { status: 405 });
    }

    const rest = pathname.slice("/api/member/collectibles/".length);
    const [id, action, extra] = rest.split("/");
    if (!id || extra !== undefined || !/^[0-9a-f-]{36}$/i.test(id)) return json({ error: "Not found" }, { status: 404 });
    const row = await env.DB.prepare("SELECT id, kind, ref_id, photo_key FROM collectibles WHERE id = ? AND user_id = ?")
      .bind(id, userId)
      .first<{ id: string; kind: string; ref_id: string | null; photo_key: string | null }>();
    if (!row) return json({ error: "Koleksi tidak ditemukan." }, { status: 404 });

    if (!action && request.method === "PUT") {
      const parsed = sanitizeCollectibleFields(await parseJson<Record<string, unknown>>(request));
      if (!parsed.ok) return json({ error: parsed.error }, { status: 400 });
      const f = parsed.fields;
      if (row.kind !== "lainnya") delete f.name;
      if (row.kind !== "lainnya") delete f.manual_value;
      if (row.kind === "steam") delete f.variant;
      const extraSet: string[] = [];
      const extraVals: (string | number | null)[] = [];
      if (row.kind === "pokemon" && f.variant !== undefined && row.ref_id) {
        const card = await tcgdexCard(row.ref_id);
        const p = card && f.variant ? card.prices[f.variant] : undefined;
        if (!p) return json({ error: "Cetakan tidak tersedia untuk kartu ini." }, { status: 400 });
        extraSet.push("market_price = ?", "market_currency = ?", "market_updated_at = ?");
        extraVals.push(p.price, p.currency, nowIso());
      } else if (row.kind !== "pokemon") delete f.variant;
      const entries = Object.entries(f);
      if (!entries.length && !extraSet.length) return json({ error: "Tidak ada yang diubah." }, { status: 400 });
      await env.DB.prepare(`UPDATE collectibles SET ${[...entries.map(([k]) => `${k} = ?`), ...extraSet].join(", ")}, updated_at = ? WHERE id = ? AND user_id = ?`)
        .bind(...entries.map(([, v]) => v), ...extraVals, nowIso(), id, userId)
        .run();
      if (extraSet.length) await env.DB.prepare("UPDATE collectibles SET alert_price = NULL WHERE id = ? AND user_id = ?").bind(id, userId).run().catch(() => undefined);
      await snapshotCollectibleValue(env, userId).catch(() => undefined);
      return json({ ok: true });
    }
    if (!action && request.method === "DELETE") {
      await env.DB.prepare("DELETE FROM collectibles WHERE id = ? AND user_id = ?").bind(id, userId).run();
      await deleteItemPhotos(env, [row.photo_key]);
      await snapshotCollectibleValue(env, userId).catch(() => undefined);
      return json({ ok: true });
    }
    if (action === "photo") {
      if (request.method === "GET") {
        if (!row.photo_key) return json({ error: "Belum ada foto." }, { status: 404 });
        const obj = await env.FILES_BUCKET?.get(row.photo_key);
        if (!obj) return json({ error: "Foto tidak ada." }, { status: 404 });
        return new Response(obj.body, {
          headers: { "content-type": obj.httpMetadata?.contentType || "image/jpeg", "cache-control": "private, max-age=86400", "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'; sandbox" },
        });
      }
      if (request.method === "PUT") {
        if (row.kind !== "lainnya") return json({ error: "Kartu Pokémon & item Steam memakai gambar resmi." }, { status: 400 });
        if (!env.FILES_BUCKET) return json({ error: "Penyimpanan foto belum aktif." }, { status: 503 });
        if (!(await checkItemPhotoRateLimit(env, userId))) return json({ error: "Terlalu sering mengunggah foto. Coba lagi sebentar lagi." }, { status: 429 });
        const payload = await parseJson<{ imageBase64?: unknown }>(request);
        if (typeof payload.imageBase64 !== "string" || !payload.imageBase64) return json({ error: "Foto wajib dikirim." }, { status: 400 });
        if (payload.imageBase64.length > Math.ceil((ITEM_PHOTO_MAX_BYTES * 4) / 3) + 100) return json({ error: "Foto terlalu besar (maks 2 MB)." }, { status: 413 });
        let bytes: Uint8Array;
        try {
          bytes = Uint8Array.from(atob(payload.imageBase64.replace(/^data:[^,]*,/, "").replace(/\s/g, "")), (c) => c.charCodeAt(0));
        } catch {
          return json({ error: "Foto tidak terbaca." }, { status: 400 });
        }
        if (bytes.length > ITEM_PHOTO_MAX_BYTES) return json({ error: "Foto terlalu besar (maks 2 MB)." }, { status: 413 });
        const type = sniffImageType(bytes);
        if (!type) return json({ error: "Format foto harus JPG, PNG, atau WebP." }, { status: 400 });
        const key = `collectibles/${userId}/${id}-${generateId().slice(0, 8)}`;
        await env.FILES_BUCKET.put(key, bytes, { httpMetadata: { contentType: type } });
        const res = await env.DB.prepare("UPDATE collectibles SET photo_key = ?, updated_at = ? WHERE id = ? AND user_id = ?").bind(key, nowIso(), id, userId).run();
        if (!res.meta.changes) { await deleteItemPhotos(env, [key]); return json({ error: "Koleksi tidak ditemukan." }, { status: 404 }); }
        await deleteItemPhotos(env, [row.photo_key]);
        return json({ ok: true });
      }
      if (request.method === "DELETE") {
        await env.DB.prepare("UPDATE collectibles SET photo_key = NULL, updated_at = ? WHERE id = ? AND user_id = ?").bind(nowIso(), id, userId).run();
        await deleteItemPhotos(env, [row.photo_key]);
        return json({ ok: true });
      }
    }
    return json({ error: "Not found" }, { status: 404 });
  } catch (error) {
    if (collectiblesTableMissing(error)) {
      console.error("Koleksiku: tabel belum ada (migrasi 0025 belum diterapkan)");
      return json({ error: "Fitur Koleksiku belum aktif. Coba lagi nanti." }, { status: 503 });
    }
    if (error instanceof Error && error.message === "Payload JSON tidak valid.") return json({ error: "Payload JSON tidak valid." }, { status: 400 });
    throw error;
  }
}
