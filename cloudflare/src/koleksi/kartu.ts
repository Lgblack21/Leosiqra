export const TCGDEX_ID_RE = /^[a-z0-9][a-z0-9.\-_]{0,39}$/i;
export type TcgCard = { id: string; name: string; set: string; number: string; rarity: string | null; image: string | null; prices: Record<string, { price: number; currency: "USD" | "EUR" }> };

export const tcgdexCard = async (id: string): Promise<TcgCard | null> => {
  if (!TCGDEX_ID_RE.test(id)) return null;
  const cache = (caches as unknown as { default: Cache }).default;
  const key = new Request(`https://leosiqra.internal/tcgdex/v1/${id}`);
  let res = await cache.match(key);
  if (!res) {
    try {
      const live = await fetch(`https://api.tcgdex.net/v2/en/cards/${encodeURIComponent(id)}`, { headers: { accept: "application/json" } });
      if (!live.ok) return null;
      res = new Response(await live.text(), { headers: { "content-type": "application/json", "cache-control": "public, max-age=43200" } });
      await cache.put(key, res.clone());
    } catch {
      return null;
    }
  }
  try {
    const c = (await res.json()) as {
      id?: string; name?: string; localId?: string; rarity?: string; image?: string; set?: { name?: string };
      pricing?: { tcgplayer?: Record<string, unknown> | null; cardmarket?: Record<string, unknown> | null } | null;
    };
    if (!c?.id || !c.name) return null;
    const prices: TcgCard["prices"] = {};
    const tp = c.pricing?.tcgplayer;
    if (tp && typeof tp === "object") {
      for (const [k, v] of Object.entries(tp)) {
        if (k === "unit" || k === "updated" || !v || typeof v !== "object") continue;
        const o = v as { marketPrice?: unknown; midPrice?: unknown };
        const price = Number(o.marketPrice ?? o.midPrice);
        if (Number.isFinite(price) && price > 0 && /^[a-z0-9-]{1,40}$/.test(k)) prices[k] = { price, currency: "USD" };
      }
    }
    const cm = c.pricing?.cardmarket;
    if (!Object.keys(prices).length && cm && typeof cm === "object") {
      const o = cm as Record<string, unknown>;
      const n = Number(o.trend ?? o.avg);
      const h = Number(o["trend-holo"] ?? o["avg-holo"]);
      if (Number.isFinite(n) && n > 0) prices["cardmarket"] = { price: n, currency: "EUR" };
      if (Number.isFinite(h) && h > 0) prices["cardmarket-holo"] = { price: h, currency: "EUR" };
    }
    const image = typeof c.image === "string" && c.image.startsWith("https://assets.tcgdex.net/") ? c.image : null;
    return { id: c.id, name: String(c.name).slice(0, 80), set: String(c.set?.name ?? "").slice(0, 80), number: String(c.localId ?? "").slice(0, 20), rarity: c.rarity ? String(c.rarity).slice(0, 40) : null, image, prices };
  } catch {
    return null;
  }
};

type TcgSet = { id: string; name: string; logo: string | null; symbol: string | null; official: number; total: number };

export const tcgdexSet = async (id: string): Promise<TcgSet | null> => {
  if (!TCGDEX_ID_RE.test(id)) return null;
  const cache = (caches as unknown as { default: Cache }).default;
  const key = new Request(`https://leosiqra.internal/tcgdex-set/v1/${id}`);
  let res = await cache.match(key);
  if (!res) {
    try {
      const live = await fetch(`https://api.tcgdex.net/v2/en/sets/${encodeURIComponent(id)}`, { headers: { accept: "application/json" } });
      if (!live.ok) return null;
      const s = (await live.json()) as { id?: string; name?: string; logo?: string; symbol?: string; cardCount?: { official?: number; total?: number } };
      if (!s?.id || !s.name) return null;
      const slim = {
        id: s.id, name: String(s.name).slice(0, 80),
        logo: typeof s.logo === "string" && s.logo.startsWith("https://assets.tcgdex.net/") ? s.logo : null,
        symbol: typeof s.symbol === "string" && s.symbol.startsWith("https://assets.tcgdex.net/") ? s.symbol : null,
        official: Math.max(0, Number(s.cardCount?.official) || 0), total: Math.max(0, Number(s.cardCount?.total) || 0),
      };
      res = new Response(JSON.stringify(slim), { headers: { "content-type": "application/json", "cache-control": "public, max-age=86400" } });
      await cache.put(key, res.clone());
    } catch {
      return null;
    }
  }
  try {
    return (await res.json()) as TcgSet;
  } catch {
    return null;
  }
};

export const tcgSetIdOf = (refId: string) => {
  const i = refId.lastIndexOf("-");
  return i > 0 ? refId.slice(0, i) : null;
};
