export type CryptoPrices = Record<string, { usd?: number; usd_24h_change?: number }>;
export const EXPECTED_CRYPTO_IDS = ["bitcoin", "ethereum", "solana", "holotoken", "pax-gold"];

export const fetchCryptoFromCoinGecko = async (apiKey?: string): Promise<CryptoPrices | null> => {
  try {
    const headers: Record<string, string> = {
      "User-Agent": "Leosiqra/1.0 (+https://www.leosiqra.com)",
      Accept: "application/json",
    };
    if (apiKey) headers["x-cg-demo-api-key"] = apiKey;
    const res = await fetch(
      "https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,solana,holotoken,pax-gold&vs_currencies=usd&include_24hr_change=true",
      { headers }
    );
    if (!res.ok) {
      console.error("CoinGecko fetch gagal:", res.status, (await res.text()).slice(0, 200));
      return null;
    }
    return (await res.json()) as CryptoPrices;
  } catch (error) {
    console.error("CoinGecko fetch error:", error);
    return null;
  }
};

const BINANCE_SYMBOL_TO_ID: Record<string, string> = {
  BTCUSDT: "bitcoin",
  ETHUSDT: "ethereum",
  SOLUSDT: "solana",
  HOTUSDT: "holotoken",
  PAXGUSDT: "pax-gold",
};

export const fetchCryptoFromBinance = async (): Promise<CryptoPrices | null> => {
  try {
    const symbolsParam = encodeURIComponent(JSON.stringify(Object.keys(BINANCE_SYMBOL_TO_ID)));
    const res = await fetch(`https://api.binance.com/api/v3/ticker/24hr?symbols=${symbolsParam}`, {
      headers: { "User-Agent": "Leosiqra/1.0 (+https://www.leosiqra.com)", Accept: "application/json" },
    });
    if (!res.ok) {
      console.error("Binance fetch gagal:", res.status, (await res.text()).slice(0, 200));
      return null;
    }
    const raw = (await res.json()) as Array<{ symbol: string; lastPrice: string; priceChangePercent: string }>;
    const crypto: CryptoPrices = {};
    for (const t of raw) {
      const id = BINANCE_SYMBOL_TO_ID[t.symbol];
      if (!id) continue;
      crypto[id] = { usd: Number(t.lastPrice), usd_24h_change: Number(t.priceChangePercent) };
    }
    return crypto;
  } catch (error) {
    console.error("Binance fetch error:", error);
    return null;
  }
};
