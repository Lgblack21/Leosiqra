import { type Env } from "../dasar/env";
import { requireSession } from "../akun/akses";
import { json } from "../dasar/http";

const COINGECKO_PROXY_RULES: Record<string, { params: string[]; ttl: number }> = {
  "simple/price": { params: ["ids", "vs_currencies", "include_24hr_change"], ttl: 60 },
  "coins/markets": { params: ["vs_currency", "ids", "price_change_percentage"], ttl: 60 },
  search: { params: ["query"], ttl: 86400 },
};

export async function handleCoinGeckoProxy(request: Request, env: Env, subpath: string) {
  const authResult = await requireSession(env, request);
  if (authResult.error) return authResult.error;
  const rule = COINGECKO_PROXY_RULES[subpath];
  if (!rule) return json({ error: "Not found" }, { status: 404 });

  const incoming = new URL(request.url);
  const upstream = new URL(`https://api.coingecko.com/api/v3/${subpath}`);
  for (const name of rule.params) {
    const value = incoming.searchParams.get(name);
    if (value === null) continue;
    if (value.length > 600) return json({ error: "Parameter terlalu panjang." }, { status: 400 });
    upstream.searchParams.set(name, value);
  }

  const cacheKey = new Request(upstream.toString());
  const cache = (caches as unknown as { default: Cache }).default;
  const cached = await cache.match(cacheKey).catch(() => undefined);
  if (cached) return new Response(cached.body, { headers: { "content-type": "application/json", "cache-control": "private, max-age=30" } });

  const headers: Record<string, string> = { "User-Agent": "Leosiqra/1.0 (+https://www.leosiqra.com)", Accept: "application/json" };
  if (env.COINGECKO_API_KEY) headers["x-cg-demo-api-key"] = env.COINGECKO_API_KEY;
  const res = await fetch(upstream.toString(), { headers }).catch(() => null);
  if (!res || !res.ok) {
    console.error("CoinGecko proxy gagal:", subpath, res?.status);
    return json({ error: "Data kripto sedang tidak tersedia. Coba lagi sebentar." }, { status: 502 });
  }
  const body = await res.text();
  await cache
    .put(cacheKey, new Response(body, { headers: { "content-type": "application/json", "cache-control": `public, max-age=${rule.ttl}` } }))
    .catch(() => undefined);
  return new Response(body, { headers: { "content-type": "application/json", "cache-control": "private, max-age=30" } });
}
