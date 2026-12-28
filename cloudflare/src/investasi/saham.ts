import { type Env } from "../dasar/env";
import { requireSession } from "../akun/akses";
import { json } from "../dasar/http";

const YAHOO_EXCHANGE_SUFFIX: Record<string, string> = {
  IDX: ".JK",
};

const STOCK_PRICE_CACHE_MS = 5 * 60 * 1000;

export async function fetchStockPrice(symbol: string, exchange: string) {
  const suffix = YAHOO_EXCHANGE_SUFFIX[exchange.toUpperCase()] ?? "";
  const yahooSymbol = `${symbol.toUpperCase()}${suffix}`;
  const cacheKey = new Request(`https://cache.internal.leosiqra.com/stock-price/${encodeURIComponent(yahooSymbol)}`);
  const edgeCache = caches.default;

  const cached = await edgeCache.match(cacheKey);
  if (cached) {
    return (await cached.json()) as { price: number; currency: string; changePercent: number };
  }

  const res = await fetch(
    `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(yahooSymbol)}`,
    {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        Accept: "application/json",
      },
    }
  );
  if (!res.ok) {
    throw new Error(`Yahoo Finance error ${res.status}`);
  }

  const data = (await res.json()) as {
    chart?: {
      result?: Array<{
        meta?: { currency?: string; regularMarketPrice?: number; chartPreviousClose?: number; previousClose?: number };
      }>;
    };
  };
  const meta = data.chart?.result?.[0]?.meta;
  if (!meta || typeof meta.regularMarketPrice !== "number") {
    throw new Error(`Simbol ${yahooSymbol} tidak ditemukan.`);
  }

  const price = meta.regularMarketPrice;
  const prevClose = meta.chartPreviousClose ?? meta.previousClose;
  const changePercent = prevClose ? ((price - prevClose) / prevClose) * 100 : 0;
  const result = { price, currency: meta.currency || "IDR", changePercent };

  await edgeCache.put(
    cacheKey,
    new Response(JSON.stringify(result), {
      headers: { "content-type": "application/json", "Cache-Control": `max-age=${STOCK_PRICE_CACHE_MS / 1000}` },
    })
  );
  return result;
}

export async function handleStockPrice(request: Request, env: Env) {
  const authResult = await requireSession(env, request);
  if (authResult.error) {
    return authResult.error;
  }

  const url = new URL(request.url);
  const symbol = url.searchParams.get("symbol");
  const exchange = url.searchParams.get("exchange") || "IDX";
  if (!symbol) {
    return json({ error: "symbol wajib diisi." }, { status: 400 });
  }

  try {
    const data = await fetchStockPrice(symbol, exchange);
    return json(data);
  } catch (error) {
    console.error("fetchStockPrice failed", error);
    return json({ error: "Gagal mengambil harga saham." }, { status: 502 });
  }
}

type StockSearchResult = { symbol: string; name: string; exchangeCode: string; logoUrl: string };

async function fetchStockSearch(query: string, env: Env): Promise<StockSearchResult[]> {
  const cacheKey = new Request(`https://cache.internal.leosiqra.com/stock-search-v3/${encodeURIComponent(query.toLowerCase())}`);
  const edgeCache = caches.default;

  const cached = await edgeCache.match(cacheKey);
  if (cached) {
    return (await cached.json()) as StockSearchResult[];
  }

  const res = await fetch(
    `https://query1.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(query)}&quotesCount=12&newsCount=0`,
    {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        Accept: "application/json",
      },
    }
  );
  if (!res.ok) {
    throw new Error(`Yahoo Finance search error ${res.status}`);
  }

  const data = (await res.json()) as {
    quotes?: Array<{
      symbol: string;
      shortname?: string;
      longname?: string;
      quoteType?: string;
      exchDisp?: string;
    }>;
  };

  const results: StockSearchResult[] = (data.quotes ?? [])
    .filter((q) => q.quoteType === "EQUITY" || q.quoteType === "ETF")
    .slice(0, 8)
    .map((q) => {
      const isJakarta = q.symbol.endsWith(".JK");
      const stockCode = isJakarta ? q.symbol.slice(0, -3) : q.symbol;
      const exchangeCode = isJakarta ? "IDX" : q.exchDisp || "";
      const logoUrl = env.LOGO_DEV_TOKEN
        ? `https://img.logo.dev/ticker/${encodeURIComponent(q.symbol)}?token=${env.LOGO_DEV_TOKEN}&size=128`
        : "";
      return {
        symbol: stockCode,
        name: q.longname || q.shortname || stockCode,
        exchangeCode,
        logoUrl,
      };
    });

  await edgeCache.put(
    cacheKey,
    new Response(JSON.stringify(results), {
      headers: { "content-type": "application/json", "Cache-Control": "max-age=1800" },
    })
  );
  return results;
}

export async function handleStockSearch(request: Request, env: Env) {
  const authResult = await requireSession(env, request);
  if (authResult.error) {
    return authResult.error;
  }

  const url = new URL(request.url);
  const q = url.searchParams.get("q")?.trim();
  if (!q) {
    return json({ items: [] });
  }

  try {
    const items = await fetchStockSearch(q, env);
    return json({ items });
  } catch (error) {
    console.error("fetchStockSearch failed", error);
    return json({ error: "Gagal mencari saham." }, { status: 502 });
  }
}
