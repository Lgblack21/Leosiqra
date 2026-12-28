const STEAM_NAME_RE = /^[^\u0000-\u001f<>]{1,200}$/;
const STEAM_ICON_RE = /^[A-Za-z0-9_-]{20,600}$/;
export const STEAM_SYNC_COOLDOWN_MS = 2 * 60e3;
export const STEAM_PRICE_BATCH = 50;
const STEAM_PRICE_MAX_BATCHES = 4;
const STEAM_MARKET_MAX_PER_CALL = 15;
export const steamIconUrl = (icon: string) => `https://community.cloudflare.steamstatic.com/economy/image/${icon}/256fx256f`;

export const skinportPrices = async (names: string[]): Promise<{ prices: Map<string, number>; checked: Set<string> }> => {
  const prices = new Map<string, number>();
  const checked = new Set<string>();
  const cache = (caches as unknown as { default: Cache }).default;
  const coolKey = new Request("https://leosiqra.internal/skinport/v1/cooldown");
  const usable = [...new Set(names)].filter((n) => STEAM_NAME_RE.test(n) && !n.includes(","));
  for (const n of names) if (n.includes(",")) checked.add(n);
  if (!usable.length) return { prices, checked };
  let skinportDown = !!(await cache.match(coolKey));
  for (let i = 0; !skinportDown && i < usable.length && i / STEAM_PRICE_BATCH < STEAM_PRICE_MAX_BATCHES; i += STEAM_PRICE_BATCH) {
    const batch = usable.slice(i, i + STEAM_PRICE_BATCH);
    const qs = new URLSearchParams({ app_id: "730", currency: "USD", market_hash_name: batch.join(",") });
    try {
      const res = await fetch(`https://api.skinport.com/v1/sales/history?${qs}`, { headers: { accept: "application/json", "accept-encoding": "br" } });
      if (!res.ok) {
        await cache.put(coolKey, new Response("1", { headers: { "cache-control": "public, max-age=300" } }));
        skinportDown = true;
        break;
      }
      const list = (await res.json()) as Array<{ market_hash_name?: string; last_7_days?: { median?: number | null }; last_30_days?: { median?: number | null }; last_90_days?: { median?: number | null } }>;
      for (const n of batch) checked.add(n);
      for (const it of Array.isArray(list) ? list : []) {
        const p = Number(it?.last_7_days?.median ?? it?.last_30_days?.median ?? it?.last_90_days?.median);
        if (it?.market_hash_name && Number.isFinite(p) && p > 0) prices.set(it.market_hash_name, Math.round(p * 100) / 100);
      }
    } catch {
      skinportDown = true;
      break;
    }
  }
  if (skinportDown) {
    for (const n of usable.filter((x) => !checked.has(x)).slice(0, STEAM_MARKET_MAX_PER_CALL)) {
      try {
        const res = await fetch(`https://steamcommunity.com/market/priceoverview/?appid=730&currency=1&market_hash_name=${encodeURIComponent(n)}`, { headers: { accept: "application/json" } });
        if (res.status === 429) break;
        if (!res.ok) continue;
        const d = (await res.json()) as { success?: boolean; median_price?: string; lowest_price?: string };
        checked.add(n);
        const p = Number(String(d?.median_price ?? d?.lowest_price ?? "").replace(/[^0-9.]/g, ""));
        if (d?.success && Number.isFinite(p) && p > 0) prices.set(n, Math.round(p * 100) / 100);
      } catch {
        break;
      }
    }
  }
  return { prices, checked };
};

export const resolveSteamId64 = async (input: string): Promise<string | null> => {
  const s = input.trim().replace(/\/+$/, "");
  const id64 = /(?:^|\/profiles\/)(7656119\d{10})$/.exec(s);
  if (id64) return id64[1];
  const vanity = /(?:^|steamcommunity\.com\/id\/)([A-Za-z0-9_-]{2,32})$/.exec(s);
  if (!vanity) return null;
  try {
    const res = await fetch(`https://steamcommunity.com/id/${vanity[1]}?xml=1`, { headers: { accept: "text/xml" }, redirect: "manual" });
    if (!res.ok) return null;
    const m = /<steamID64>(7656119\d{10})<\/steamID64>/.exec((await res.text()).slice(0, 20000));
    return m ? m[1] : null;
  } catch {
    return null;
  }
};

type SteamInvItem = { name: string; count: number; icon: string | null; type: string | null };

export const fetchSteamInventory = async (id64: string): Promise<{ ok: true; items: SteamInvItem[]; complete: boolean } | { ok: false; error: string; status: number }> => {
  const byName = new Map<string, SteamInvItem>();
  let start: string | null = null;
  let complete = false;
  for (let page = 0; page < 2; page++) {
    let res: Response;
    try {
      res = await fetch(`https://steamcommunity.com/inventory/${id64}/730/2?l=english&count=2000${start ? `&start_assetid=${start}` : ""}`, { headers: { accept: "application/json" } });
    } catch {
      return { ok: false, error: "Steam tidak bisa dihubungi. Coba lagi sebentar.", status: 502 };
    }
    if (res.status === 401 || res.status === 403) return { ok: false, error: "Inventaris Steam ini privat. Ubah Privasi → Inventaris jadi Publik, lalu coba lagi.", status: 400 };
    if (res.status === 429) return { ok: false, error: "Steam sedang membatasi permintaan. Coba lagi beberapa menit lagi.", status: 429 };
    if (!res.ok) return { ok: false, error: "Inventaris tidak bisa diambil dari Steam. Coba lagi sebentar.", status: 502 };
    const d = (await res.json().catch(() => null)) as null | {
      assets?: Array<{ classid?: string; instanceid?: string; amount?: string }>;
      descriptions?: Array<{ classid?: string; instanceid?: string; market_hash_name?: string; marketable?: number; icon_url?: string; type?: string }>;
      more_items?: number; last_assetid?: string;
    };
    if (!d) return { ok: false, error: "Inventaris tidak bisa dibaca. Coba lagi sebentar.", status: 502 };
    const desc = new Map((d.descriptions ?? []).map((x) => [`${x.classid}_${x.instanceid}`, x]));
    for (const a of d.assets ?? []) {
      const x = desc.get(`${a.classid}_${a.instanceid}`);
      const name = x?.market_hash_name;
      if (!x || x.marketable !== 1 || !name || !STEAM_NAME_RE.test(name)) continue;
      const cur = byName.get(name) ?? { name, count: 0, icon: x.icon_url && STEAM_ICON_RE.test(x.icon_url) ? x.icon_url : null, type: x.type ? String(x.type).replace(/[\u0000-\u001f<>]/g, " ").slice(0, 60) : null };
      cur.count += Math.max(1, Math.min(9999, Number(a.amount) || 1));
      byName.set(name, cur);
    }
    if (d.more_items && d.last_assetid && /^\d{1,24}$/.test(d.last_assetid)) start = d.last_assetid;
    else { complete = true; break; }
  }
  return { ok: true, items: [...byName.values()].map((i) => ({ ...i, count: Math.min(9999, i.count) })), complete };
};
