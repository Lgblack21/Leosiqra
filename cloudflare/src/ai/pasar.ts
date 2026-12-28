import { type Env } from "../dasar/env";
import { fetchCryptoFromCoinGecko, type CryptoPrices, EXPECTED_CRYPTO_IDS, fetchCryptoFromBinance } from "../investasi/kripto";

type MarketSnapshot = { text: string; fetchedAt: number; degraded: boolean };
let marketSnapshotCache: MarketSnapshot | null = null;
const MARKET_CACHE_MS = 5 * 60 * 1000;
const MARKET_DEGRADED_CACHE_MS = 20 * 1000;
const MARKET_CACHE_KEY = new Request("https://cache.internal.leosiqra.com/market-snapshot-v2");

export const fetchMarketSnapshot = async (env: Env): Promise<string> => {
  if (marketSnapshotCache) {
    const ttl = marketSnapshotCache.degraded ? MARKET_DEGRADED_CACHE_MS : MARKET_CACHE_MS;
    if (Date.now() - marketSnapshotCache.fetchedAt < ttl) {
      return marketSnapshotCache.text;
    }
  }

  const edgeCache = caches.default;
  const cachedRes = await edgeCache.match(MARKET_CACHE_KEY);
  if (cachedRes) {
    const text = await cachedRes.text();
    const cacheControl = cachedRes.headers.get("cache-control") ?? "";
    const maxAgeMatch = cacheControl.match(/max-age=(\d+)/);
    const degraded = maxAgeMatch ? Number(maxAgeMatch[1]) * 1000 <= MARKET_DEGRADED_CACHE_MS : false;
    marketSnapshotCache = { text, fetchedAt: Date.now(), degraded };
    return text;
  }

  try {
    const [coinGeckoCrypto, fxRes] = await Promise.all([
      fetchCryptoFromCoinGecko(env.COINGECKO_API_KEY),
      fetch("https://open.er-api.com/v6/latest/USD", {
        headers: { "User-Agent": "Leosiqra/1.0 (+https://www.leosiqra.com)", Accept: "application/json" },
      }),
    ]);

    let crypto: CryptoPrices = coinGeckoCrypto ?? {};
    const coinGeckoMissing = EXPECTED_CRYPTO_IDS.filter((id) => crypto[id]?.usd === undefined);
    if (coinGeckoMissing.length > 0) {
      console.error(`CoinGecko tidak lengkap (hilang: ${coinGeckoMissing.join(", ")}) — coba fallback Binance.`);
      const binanceCrypto = await fetchCryptoFromBinance();
      if (binanceCrypto) {
        crypto = { ...binanceCrypto, ...crypto };
      }
    }

    if (!fxRes.ok) {
      console.error("Exchange-rate fetch gagal:", fxRes.status, (await fxRes.text()).slice(0, 200));
    }
    if (Object.keys(crypto).length === 0 && !fxRes.ok) {
      if (marketSnapshotCache) return marketSnapshotCache.text;
      throw new Error(`Fetch data pasar gagal total (crypto kosong, fx ${fxRes.status})`);
    }

    const fx = fxRes.ok ? ((await fxRes.json()) as { rates?: Record<string, number> }) : {};
    const idrRate = fx.rates?.IDR;

    const missingIds = EXPECTED_CRYPTO_IDS.filter((id) => crypto[id]?.usd === undefined);
    const isDegraded = missingIds.length > 0 || idrRate === undefined;
    if (missingIds.length > 0) {
      console.error(`Data pasar tetap tidak lengkap setelah fallback — ID hilang: ${missingIds.join(", ")}`);
    }

    const NA = "tidak tersedia";
    const fmtUsd = (n?: number) =>
      typeof n === "number" ? `$${n.toLocaleString("en-US", { maximumFractionDigits: n < 1 ? 6 : 2 })}` : NA;
    const fmtChange = (n?: number) => (typeof n === "number" ? `${n >= 0 ? "+" : ""}${n.toFixed(2)}%` : NA);
    const goldPerGramIdr =
      crypto["pax-gold"]?.usd && idrRate ? (crypto["pax-gold"].usd * idrRate) / 31.1035 : undefined;

    const lines = [
      `USD/IDR: ${idrRate ? `Rp${Math.round(idrRate).toLocaleString("id-ID")}` : NA}`,
      `BTC/USD: ${fmtUsd(crypto.bitcoin?.usd)} (${fmtChange(crypto.bitcoin?.usd_24h_change)} 24 jam)`,
      `ETH/USD: ${fmtUsd(crypto.ethereum?.usd)} (${fmtChange(crypto.ethereum?.usd_24h_change)} 24 jam)`,
      `SOL/USD: ${fmtUsd(crypto.solana?.usd)} (${fmtChange(crypto.solana?.usd_24h_change)} 24 jam)`,
      `HOT/USD: ${fmtUsd(crypto.holotoken?.usd)} (${fmtChange(crypto.holotoken?.usd_24h_change)} 24 jam)`,
      `Emas (XAU) per gram: ${goldPerGramIdr ? `Rp${Math.round(goldPerGramIdr).toLocaleString("id-ID")}` : NA} (${fmtChange(crypto["pax-gold"]?.usd_24h_change)} 24 jam)`,
    ];

    const text = lines.join("\n");
    const cacheMs = isDegraded ? MARKET_DEGRADED_CACHE_MS : MARKET_CACHE_MS;
    marketSnapshotCache = { text, fetchedAt: Date.now(), degraded: isDegraded };
    await edgeCache.put(
      MARKET_CACHE_KEY,
      new Response(text, { headers: { "Cache-Control": `max-age=${cacheMs / 1000}` } })
    );
    return text;
  } catch (error) {
    console.error("Gagal mengambil data pasar untuk AI:", error);
    return marketSnapshotCache?.text ?? "Data pasar sedang tidak tersedia saat ini.";
  }
};
