import { jawabAI } from './ai';
import { beritaContoh, kriptoContoh, sahamContoh } from './pasarContoh';

// Server demo tidak boleh mengirim apa pun keluar. Yang lewat hanya data publik tanpa data pengguna
// (kurs, harga kripto, kartu Pokémon, cari tempat), dengan batas waktu supaya layar tidak menggantung.
const BOLEH = new Set(['open.er-api.com', 'api.coingecko.com', 'api.binance.com', 'api.tcgdex.net', 'nominatim.openstreetmap.org']);
const KURS_CADANGAN = { IDR: 1, USD: 1 / 16300, SGD: 1 / 12600, EUR: 1 / 18900, JPY: 1 / 105, CNY: 1 / 2280, MYR: 1 / 3950, AUD: 1 / 10800, GBP: 1 / 21900, KRW: 1 / 11.4 };

const fetchAsli = globalThis.fetch?.bind(globalThis);
const json = (isi: unknown, status = 200) => new Response(JSON.stringify(isi), { status, headers: { 'content-type': 'application/json' } });

const kursCadangan = (dasar: string) => {
  const kurs = KURS_CADANGAN as Record<string, number>;
  const acuan = kurs[dasar];
  if (!acuan) return json({ result: 'error' }, 404);
  return json({ result: 'success', base_code: dasar, rates: Object.fromEntries(Object.entries(kurs).map(([k, v]) => [k, v / acuan])) });
};

globalThis.fetch = async (tujuan: RequestInfo | URL, opsi?: RequestInit) => {
  const url = new URL(tujuan instanceof Request ? tujuan.url : String(tujuan));
  if (url.origin === globalThis.location?.origin && url.pathname.startsWith('/demo/')) return fetchAsli(url);
  if (url.hostname === 'openrouter.ai') {
    if (!url.pathname.endsWith('/chat/completions')) return json({ data: {} });
    return json(jawabAI(JSON.parse(String(opsi?.body ?? '{}'))));
  }
  if (url.hostname === 'query1.finance.yahoo.com') {
    const isi = sahamContoh(url);
    return isi ? json(isi) : json({ error: 'demo' }, 404);
  }
  if (url.hostname === 'www.cnbcindonesia.com') return new Response(url.pathname === '/market/rss' ? beritaContoh() : '');
  if (BOLEH.has(url.hostname) && (opsi?.method ?? 'GET') === 'GET') {
    // Header khusus (User-Agent, kunci) dibuang supaya tetap permintaan CORS sederhana.
    const res = await fetchAsli(url, { credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(4000) }).catch(() => null);
    if (res?.ok) return res;
    if (url.pathname === '/api/v3/simple/price') return json(kriptoContoh(url));
    if (url.hostname === 'open.er-api.com') return kursCadangan(url.pathname.split('/').pop() ?? 'USD');
  }
  return json({ error: 'demo' }, 503);
};
