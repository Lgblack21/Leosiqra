#!/usr/bin/env node
// Harga reksa dana (NAB) & obligasi/SBN harian → Worker Leosiqra.
//
// Kenapa di GitHub Actions, bukan di Worker: data mentah Pasardana 6–20 MB per jenis — parse-nya
// ~60–180 ms CPU, jauh di atas batas CPU Worker (paket Free ±10 ms). Di sini diringkas jadi
// ±400 KB lalu dikirim ke POST /api/promo/market-data (kunci x-promo-secret); Worker cukup
// menyimpannya di R2 dan membaca versi ringkas itu.
//
// Pemakaian:  PROMO_SECRET=… [API=https://www.leosiqra.com] node scripts/harga-pasar.mjs [--dry]
// --dry = cuma cetak ringkasan, tidak mengirim.

const API = (process.env.API || 'https://www.leosiqra.com').replace(/\/$/, '');
const SECRET = process.env.PROMO_SECRET || '';
const DRY = process.argv.includes('--dry');
const UA = { 'User-Agent': 'Leosiqra/1.0 (+https://www.leosiqra.com)', Accept: 'application/json' };

const today = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
const daysAgo = (n) => new Date(Date.now() + 7 * 3600e3 - n * 86400e3).toISOString().slice(0, 10);

async function getJson(url) {
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(120_000) });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return await r.json();
    } catch (e) {
      if (i === 2) throw new Error(`${url}: ${e instanceof Error ? e.message : e}`);
      await new Promise((ok) => setTimeout(ok, 5000 * (i + 1)));
    }
  }
}

// Jenis reksa dana di Pasardana (Type) → label.
const FUND_TYPE = { 0: 'Campuran', 1: 'Saham', 2: 'Pendapatan Tetap', 3: 'Pasar Uang', 4: 'Terproteksi', 5: 'Penyertaan Terbatas', 6: 'DINFRA', 7: 'Global', 8: 'ETF/Indeks' };
const shortMi = (s) => String(s || '').replace(/,?\s*PT\.?$/i, '').replace(/^PT\.?\s+/i, '').trim().slice(0, 40);
const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);

const [fundsRaw, bondsRaw] = await Promise.all([
  getJson('https://pasardana.id/api/FundSearchResult/GetAll'),
  getJson('https://pasardana.id/api/Bond/GetAll'),
]);

// Reksa dana: hanya yang punya NAB dan diperbarui ≤ 60 hari terakhir.
const funds = (Array.isArray(fundsRaw) ? fundsRaw : [])
  .filter((f) => num(f.NetAssetValue) > 0 && String(f.LastUpdate || '').slice(0, 10) >= daysAgo(60) && f.Name)
  .map((f) => ({
    i: String(f.Id),
    n: String(f.Name).trim().slice(0, 90),
    v: num(f.NetAssetValue),
    d: String(f.LastUpdate).slice(0, 10),
    t: FUND_TYPE[f.Type] ?? 'Lainnya',
    c: f.Currency === 1 ? 'USD' : 'IDR',
    m: shortMi(f.InvestmentManagerName),
    s: f.Sharia ? 1 : 0,
  }));

// Obligasi/SBN: yang masih aktif & belum jatuh tempo. Harga = % dari nominal (LastPrice; null kalau belum pernah ditransaksikan).
const bonds = (Array.isArray(bondsRaw) ? bondsRaw : [])
  .filter((b) => b.IsActive && b.SecurityCode && String(b.MatureDate || '').slice(0, 10) > today)
  .map((b) => {
    const last = b.BondLastData || {};
    const p = num(last.LastPrice);
    return {
      c: String(b.SecurityCode).trim().toUpperCase().slice(0, 24),
      n: String(b.Name || b.SecurityCode).trim().slice(0, 90),
      r: num(b.InterestRate),
      k: String(b.InterestType || '').slice(0, 12),
      f: String(b.InterestFrequency || '').slice(0, 2),
      m: String(b.MatureDate).slice(0, 10),
      p: p && p > 1 && p < 1000 ? p : null,
      d: last.DateModified ? String(last.DateModified).slice(0, 10) : null,
      cur: String(b.Currency || 'IDR').slice(0, 3),
      g: b.Type === 'G' ? 1 : 0,
      s: b.IsSharia ? 1 : 0,
    };
  });

const sizes = { funds: JSON.stringify(funds).length, bonds: JSON.stringify(bonds).length };
console.log(`Reksa dana: ${funds.length} (${Math.round(sizes.funds / 1024)} KB) · Obligasi/SBN: ${bonds.length}, ${bonds.filter((b) => b.p).length} berharga (${Math.round(sizes.bonds / 1024)} KB)`);
if (funds.length < 300 || bonds.length < 300) throw new Error('Data terlalu sedikit — sumber mungkin berubah. Tidak dikirim.');
if (DRY) process.exit(0);
if (!SECRET) throw new Error('PROMO_SECRET kosong.');

// Dikirim per jenis (badan kecil → parse di Worker tetap ringan).
for (const [kind, items] of [['funds', funds], ['bonds', bonds]]) {
  const res = await fetch(`${API}/api/promo/market-data?kind=${kind}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-promo-secret': SECRET, ...UA },
    body: JSON.stringify({ at: new Date().toISOString(), items }),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`Kirim ${kind} gagal: HTTP ${res.status} ${text.slice(0, 200)}`);
  console.log(`Terkirim ${kind}:`, text.slice(0, 200));
}
