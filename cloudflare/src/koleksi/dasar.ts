import { fetchIdrConversionRate } from "../uang/kurs";

export const COLLECTIBLE_REFRESH_HOURS = 20;
export const collectiblesTableMissing = (error: unknown) => error instanceof Error && /no such table: (collectibles|collectible_value_history)/.test(error.message);

export const cachedIdrRate = async (currency: string) => {
  if (currency === "IDR") return 1;
  const cache = (caches as unknown as { default: Cache }).default;
  const key = new Request(`https://leosiqra.internal/fx/v1/${currency}`);
  const hit = await cache.match(key);
  if (hit) {
    const n = Number(await hit.text());
    if (Number.isFinite(n) && n > 0) return n;
  }
  const rate = await fetchIdrConversionRate(currency);
  if (rate) await cache.put(key, new Response(String(rate), { headers: { "cache-control": "public, max-age=21600" } }));
  return rate;
};
