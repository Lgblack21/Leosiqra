import { type Env } from "./env";
import { requireSession } from "../akun/akses";
import { LOGO_DOMAINS } from "./logo";
import { json } from "./http";

const LOGO_UA = { "User-Agent": "Mozilla/5.0 (compatible; LeosiqraBot/1.0; +https://www.leosiqra.com)" };

const APP_ICONS: Record<string, { id?: number; term?: string; seller: RegExp }> = {
  "netflix.com": { term: "Netflix", seller: /netflix/i },
  "spotify.com": { term: "Spotify", seller: /spotify/i },
  "youtube.com": { term: "YouTube", seller: /google/i },
  "disneyplus.com": { term: "Disney+ Hotstar", seller: /disney|novi digital|star/i },
  "primevideo.com": { term: "Prime Video", seller: /amazon/i },
  "max.com": { term: "Max HBO", seller: /warner|wbd|max/i },
  "vidio.com": { term: "Vidio", seller: /vidio|emtek|kmk/i },
  "viu.com": { term: "Viu", seller: /viu|pccw/i },
  "wetv.vip": { term: "WeTV", seller: /tencent|image future|wetv/i },
  "iq.com": { term: "iQIYI", seller: /iqiyi/i },
  "music.apple.com": { term: "Apple Music", seller: /apple/i },
  "joox.com": { term: "JOOX", seller: /tencent|joox/i },
  "dropbox.com": { term: "Dropbox", seller: /dropbox/i },
  "openai.com": { term: "ChatGPT", seller: /openai/i },
  "claude.ai": { term: "Claude by Anthropic", seller: /anthropic/i },
  "gemini.google.com": { term: "Google Gemini", seller: /google/i },
  "one.google.com": { term: "Google One", seller: /google/i },
  "canva.com": { term: "Canva", seller: /canva/i },
  "microsoft.com": { term: "Microsoft 365 Copilot", seller: /microsoft/i },
  "adobe.com": { term: "Adobe Lightroom", seller: /adobe/i },
  "notion.so": { term: "Notion", seller: /notion/i },
  "zoom.us": { term: "Zoom Workplace", seller: /zoom/i },
  "playstation.com": { term: "PlayStation App", seller: /sony|playstation/i },
  "xbox.com": { term: "Xbox", seller: /microsoft/i },
  "nintendo.com": { term: "Nintendo Switch App", seller: /nintendo/i },
  "indihome.co.id": { term: "myIndiHome", seller: /telkom/i },
  "biznethome.net": { term: "Biznet Home", seller: /biznet|supra/i },
  "firstmedia.com": { term: "First Media", seller: /link net|first media/i },
  "myrepublic.co.id": { term: "MyRepublic Indonesia", seller: /myrepublic|eka mas/i },
  "telkomsel.com": { term: "MyTelkomsel", seller: /telkomsel/i },
  "xl.co.id": { term: "myXL", seller: /xl/i },
  "im3.id": { term: "myIM3", seller: /indosat/i },
  "smartfren.com": { term: "MySF", seller: /smartfren/i },
  "tri.co.id": { term: "bima+", seller: /hutchison|indosat|tri/i },
  "byu.id": { term: "by.U", seller: /telkomsel/i },
  "pln.co.id": { term: "PLN Mobile", seller: /pln|perusahaan listrik/i },
  "bpjs-kesehatan.go.id": { term: "Mobile JKN", seller: /bpjs/i },
  "grab.com": { term: "Grab", seller: /grab/i },
  "shopee.co.id": { term: "Shopee", seller: /shopee/i },
  "tokopedia.com": { term: "Tokopedia", seller: /tokopedia/i },
  "duolingo.com": { term: "Duolingo", seller: /duolingo/i },
  "gramedia.com": { term: "Gramedia Digital", seller: /gramedia/i },
  "ruangguru.com": { term: "Ruangguru", seller: /ruang ?guru/i },
  "bca.co.id": { term: "BCA mobile", seller: /central asia/i },
  "bankmandiri.co.id": { id: 1555414743, seller: /mandiri/i },
  "bri.co.id": { id: 1439730817, seller: /rakyat indonesia/i },
  "bni.co.id": { id: 6499518320, seller: /negara indonesia/i },
  "bankbsi.co.id": { id: 1410072458, seller: /syariah indonesia/i },
  "btn.co.id": { id: 6443466424, seller: /tabungan negara/i },
  "cimbniaga.co.id": { id: 505917174, seller: /cimb/i },
  "permatabank.com": { term: "PermataMobile X", seller: /permata/i },
  "danamon.co.id": { term: "D-Bank PRO Danamon", seller: /danamon/i },
  "ocbc.id": { term: "OCBC mobile Indonesia", seller: /ocbc/i },
  "jago.com": { term: "Bank Jago", seller: /jago/i },
  "jenius.com": { term: "Jenius", seller: /btpn|smbc/i },
  "btpn.com": { term: "Jenius", seller: /btpn|smbc/i },
  "seabank.co.id": { term: "SeaBank Indonesia", seller: /seabank|bke|sea/i },
  "blubybcadigital.id": { term: "blu by BCA Digital", seller: /bca digital/i },
  "allobank.com": { term: "Allo Bank", seller: /allo/i },
  "krom.id": { term: "Krom Bank", seller: /krom|bisnis internasional/i },
  "maybank.co.id": { term: "Maybank2u ID", seller: /maybank/i },
  "dbs.com": { term: "digibank by DBS Indonesia", seller: /dbs/i },
  "uob.co.id": { term: "TMRW Indonesia UOB", seller: /uob/i },
  "hsbc.co.id": { term: "HSBC Indonesia", seller: /hsbc/i },
  "citibank.co.id": { term: "Citibank Indonesia", seller: /citi/i },
  "sc.com": { term: "SC Mobile Indonesia", seller: /standard chartered/i },
  "bankmega.com": { term: "M-Smile Bank Mega", seller: /mega/i },
  "sinarmas.co.id": { term: "SimobiPlus", seller: /sinarmas/i },
  "panin.co.id": { term: "Panin Mobile", seller: /panin/i },
  "bankbjb.co.id": { term: "DIGI by bjb", seller: /bjb|jawa barat/i },
  "kbbukopin.co.id": { term: "KB Star", seller: /kb |bukopin/i },
  "gojek.com": { term: "GoPay", seller: /gojek|gopay|goto/i },
  "ovo.id": { term: "OVO", seller: /ovo|visionet/i },
  "dana.id": { term: "DANA Dompet Digital", seller: /dana|espay/i },
  "shopeepay.co.id": { term: "Shopee", seller: /shopee/i },
  "linkaja.id": { term: "LinkAja", seller: /linkaja|fintek karya/i },
  "flip.id": { term: "Flip transfer", seller: /flip/i },
  "paypal.com": { term: "PayPal", seller: /paypal/i },
  "wise.com": { term: "Wise", seller: /wise/i },
  "revolut.com": { term: "Revolut", seller: /revolut/i },
};

const appStoreIcon = async (d: string) => {
  const cfg = APP_ICONS[d];
  if (!cfg) return null;
  try {
    const api = cfg.id
      ? `https://itunes.apple.com/lookup?id=${cfg.id}&country=id`
      : `https://itunes.apple.com/search?term=${encodeURIComponent(cfg.term ?? "")}&country=id&entity=software&limit=8`;
    const res = await fetch(api, { headers: LOGO_UA, cf: { cacheTtl: 86400 } } as RequestInit);
    if (!res.ok) return null;
    const data = (await res.json()) as { results?: Array<{ artworkUrl512?: string; artworkUrl100?: string; sellerName?: string; artistName?: string }> };
    const app = (data.results ?? []).find((a) => cfg.seller.test(`${a.sellerName ?? ""} ${a.artistName ?? ""}`));
    const art = app?.artworkUrl512 ?? app?.artworkUrl100?.replace(/\/\d+x\d+bb\./, "/512x512bb.");
    return art && art.startsWith("https://") ? await fetchLogoImage(art) : null;
  } catch {
    return null;
  }
};

const fetchLogoImage = async (target: string) => {
  try {
    const res = await fetch(target, { headers: LOGO_UA, redirect: "follow", cf: { cacheTtl: 86400 } } as RequestInit);
    const type = (res.headers.get("content-type") ?? "").toLowerCase().split(";")[0].trim();
    if (!res.ok || !/^image\/(png|jpeg|jpg|webp|gif|x-icon|vnd\.microsoft\.icon)$/.test(type)) return null;
    const body = await res.arrayBuffer();
    if (body.byteLength < 600 || body.byteLength > 500_000) return null;
    return { body, type };
  } catch {
    return null;
  }
};

const pickLogoLinks = (html: string, base: string) => {
  const out: { href: string; score: number }[] = [];
  for (const tag of html.match(/<link\b[^>]*>/gi) ?? []) {
    const rel = /\brel\s*=\s*["']([^"']+)["']/i.exec(tag)?.[1]?.toLowerCase() ?? "";
    const href = /\bhref\s*=\s*["']([^"']+)["']/i.exec(tag)?.[1];
    if (!href || !/(apple-touch-icon|\bicon\b)/.test(rel) || /\.svg(\?|$)/i.test(href)) continue;
    const size = Number(/\bsizes\s*=\s*["'](\d+)x\d+/i.exec(tag)?.[1] ?? 0);
    const score = (rel.includes("apple-touch-icon") ? 1000 : 0) + size;
    try { out.push({ href: new URL(href, base).toString(), score }); } catch {  }
  }
  return out.sort((a, b) => b.score - a.score).map((l) => l.href).filter((h) => h.startsWith("https://"));
};

export async function handleLogo(request: Request, env: Env, url: URL) {
  const authResult = await requireSession(env, request);
  if (authResult.error) return authResult.error;
  const d = (url.searchParams.get("d") ?? "").trim().toLowerCase();
  if (!LOGO_DOMAINS.has(d)) return json({ error: "Not found" }, { status: 404 });
  const cache = (caches as unknown as { default: Cache }).default;
  const cacheKey = new Request(`https://leosiqra.internal/logo/v2/${d}`);
  const hit = await cache.match(cacheKey);
  if (hit) return hit;

  let found: { body: ArrayBuffer; type: string } | null = await appStoreIcon(d);
  for (const host of found ? [] : [`www.${d}`, d]) {
    found = (await fetchLogoImage(`https://${host}/apple-touch-icon.png`)) ?? (await fetchLogoImage(`https://${host}/apple-touch-icon-precomposed.png`));
    if (found) break;
  }
  if (!found) {
    try {
      const page = await fetch(`https://www.${d}/`, { headers: LOGO_UA, redirect: "follow" });
      if (page.ok) {
        const html = (await page.text()).slice(0, 300_000);
        for (const href of pickLogoLinks(html, page.url || `https://www.${d}/`).slice(0, 4)) {
          found = await fetchLogoImage(href);
          if (found) break;
        }
      }
    } catch {  }
  }
  found ??= await fetchLogoImage(`https://t3.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&url=${encodeURIComponent(`https://${d}`)}&size=128`);

  const response = found
    ? new Response(found.body, { headers: { "content-type": found.type, "cache-control": "public, max-age=604800", "x-content-type-options": "nosniff" } })
    : new Response("Not found", { status: 404, headers: { "cache-control": "public, max-age=86400" } });
  await cache.put(cacheKey, response.clone());
  return response;
}
