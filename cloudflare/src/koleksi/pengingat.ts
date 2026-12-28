import { type Env } from "../dasar/env";
import { COLLECTIBLE_REFRESH_HOURS, collectiblesTableMissing, cachedIdrRate } from "./dasar";
import { nowIso } from "../dasar/umum";
import { tcgdexCard } from "./kartu";
import { STEAM_PRICE_BATCH, skinportPrices } from "./steam";
import { sendWebPushToUser } from "../notifikasi/push";

const MARKET_KINDS_SQL = "('pokemon', 'steam')";
const COLLECTIBLE_ALERT_PCT = 0.2;
const COLLECTIBLE_ALERT_MIN_IDR = 50000;
const CRON_COLLECTIBLE_CARDS = 8;
const CRON_COLLECTIBLE_ALERT_USERS = 12;

export const refreshStaleCollectiblePrices = async (env: Env) => {
  const cutoff = new Date(Date.now() - COLLECTIBLE_REFRESH_HOURS * 3600e3).toISOString();
  const now = nowIso();
  try {
    const cards = await env.DB.prepare(
      `SELECT ref_id FROM collectibles WHERE kind = 'pokemon' AND ref_id IS NOT NULL AND (market_updated_at IS NULL OR market_updated_at < ?)
        GROUP BY ref_id ORDER BY MIN(COALESCE(market_updated_at, '')) LIMIT ?`
    )
      .bind(cutoff, CRON_COLLECTIBLE_CARDS)
      .all<{ ref_id: string }>();
    for (const { ref_id } of cards.results ?? []) {
      const card = await tcgdexCard(ref_id);
      if (!card) continue;
      const variants = await env.DB.prepare("SELECT DISTINCT variant FROM collectibles WHERE kind = 'pokemon' AND ref_id = ?").bind(ref_id).all<{ variant: string | null }>();
      const stmts = (variants.results ?? []).map(({ variant }) => {
        const p = (variant && card.prices[variant]) || Object.values(card.prices)[0];
        return env.DB.prepare(
          `UPDATE collectibles SET market_price = ?, market_currency = ?, market_updated_at = ? WHERE kind = 'pokemon' AND ref_id = ? AND ${variant === null ? "variant IS NULL" : "variant = ?"}`
        ).bind(...([p ? p.price : null, p ? p.currency : null, now, ref_id, ...(variant === null ? [] : [variant])] as (string | number | null)[]));
      });
      if (stmts.length) await env.DB.batch(stmts);
    }
    const items = await env.DB.prepare(
      `SELECT ref_id FROM collectibles WHERE kind = 'steam' AND ref_id IS NOT NULL AND (market_updated_at IS NULL OR market_updated_at < ?)
        GROUP BY ref_id ORDER BY MIN(COALESCE(market_updated_at, '')) LIMIT ?`
    )
      .bind(cutoff, STEAM_PRICE_BATCH)
      .all<{ ref_id: string }>();
    const names = (items.results ?? []).map((r) => r.ref_id);
    if (names.length) {
      const { prices, checked } = await skinportPrices(names);
      const stmts = [...checked].map((n) =>
        env.DB.prepare("UPDATE collectibles SET market_price = COALESCE(?, market_price), market_currency = 'USD', market_updated_at = ? WHERE kind = 'steam' AND ref_id = ?").bind(prices.get(n) ?? null, now, n)
      );
      if (stmts.length) await env.DB.batch(stmts);
    }
  } catch (error) {
    if (collectiblesTableMissing(error)) return;
    throw error;
  }
};

export const sendCollectiblePriceAlerts = async (env: Env) => {
  const [usd, eur] = await Promise.all([cachedIdrRate("USD"), cachedIdrRate("EUR")]);
  if (!usd || !eur) return;
  type Row = { id: string; user_id: string; name: string; quantity: number; market_price: number; alert_price: number; market_currency: string };
  let rows: Row[];
  try {
    await env.DB.prepare(`UPDATE collectibles SET alert_price = market_price WHERE alert_price IS NULL AND market_price > 0 AND kind IN ${MARKET_KINDS_SQL}`).run();
    const res = await env.DB.prepare(
      `SELECT id, user_id, name, quantity, market_price, alert_price, market_currency FROM (
         SELECT c.id, c.user_id, c.name, c.quantity, c.market_price, c.alert_price, c.market_currency,
                DENSE_RANK() OVER (ORDER BY c.user_id) AS ur,
                ROW_NUMBER() OVER (PARTITION BY c.user_id ORDER BY ABS(c.market_price - c.alert_price) * c.quantity DESC, c.id) AS rn
           FROM collectibles c JOIN users u ON u.id = c.user_id
          WHERE c.kind IN ${MARKET_KINDS_SQL} AND c.market_price > 0 AND c.alert_price > 0
            AND (c.market_price >= c.alert_price * ? OR c.market_price <= c.alert_price * ?)
            AND ABS(c.market_price - c.alert_price) * c.quantity * CASE c.market_currency WHEN 'USD' THEN ? WHEN 'EUR' THEN ? ELSE 0 END >= ?
            AND COALESCE(u.status, '') <> 'NONAKTIF'
            AND COALESCE(CASE WHEN json_valid(u.metadata_json) THEN json_extract(u.metadata_json, '$.prefs.notify.collectibles') END, 1) <> 0
       ) WHERE rn <= 10 AND ur <= ?`
    )
      .bind(1 + COLLECTIBLE_ALERT_PCT, 1 - COLLECTIBLE_ALERT_PCT, usd, eur, COLLECTIBLE_ALERT_MIN_IDR, CRON_COLLECTIBLE_ALERT_USERS)
      .all<Row>();
    rows = res.results ?? [];
  } catch (error) {
    if (collectiblesTableMissing(error) || (error instanceof Error && /no such column: alert_price/.test(error.message))) return;
    throw error;
  }
  const byUser = new Map<string, Row[]>();
  for (const r of rows) byUser.set(r.user_id, [...(byUser.get(r.user_id) ?? []), r]);
  for (const [userId, list] of byUser) {
    try {
      const claimed: (Row & { pct: number; idr: number })[] = [];
      for (const r of list) {
        const claim = await env.DB.prepare("UPDATE collectibles SET alert_price = ? WHERE id = ? AND user_id = ? AND alert_price = ?")
          .bind(r.market_price, r.id, userId, r.alert_price)
          .run();
        if (!claim.meta.changes) continue;
        const rate = r.market_currency === "EUR" ? eur : usd;
        claimed.push({ ...r, pct: (r.market_price - r.alert_price) / r.alert_price, idr: (r.market_price - r.alert_price) * rate * (Number(r.quantity) || 1) });
      }
      if (!claimed.length) continue;
      const merged = new Map<string, (typeof claimed)[number]>();
      for (const c of claimed) {
        const k = `${c.name}|${Math.round(c.pct * 100)}`;
        const m = merged.get(k);
        if (m) m.idr += c.idr;
        else merged.set(k, { ...c });
      }
      claimed.splice(0, claimed.length, ...[...merged.values()].sort((a, b) => Math.abs(b.idr) - Math.abs(a.idr)));
      const up = claimed.filter((c) => c.pct > 0).length;
      const title = up === claimed.length ? "📈 Harga koleksimu melonjak" : up === 0 ? "📉 Harga koleksimu turun" : "📊 Harga koleksimu bergerak";
      const fmt = (c: (typeof claimed)[number]) => `${c.name.slice(0, 40)} ${c.pct > 0 ? "+" : "−"}${Math.round(Math.abs(c.pct) * 100)}% (${c.idr > 0 ? "+" : "−"}Rp${Math.round(Math.abs(c.idr)).toLocaleString("id-ID")})`;
      const body = claimed.slice(0, 3).map(fmt).join(", ") + (claimed.length > 3 ? `, dan ${claimed.length - 3} lainnya.` : ".");
      await sendWebPushToUser(env, userId, title, body, "/kekayaan#koleksi");
    } catch (error) {
      console.error(`Peringatan harga koleksi ${userId} gagal:`, error);
    }
  }
};
