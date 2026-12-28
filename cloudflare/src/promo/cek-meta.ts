import { type Env } from "../dasar/env";
import { isPromoAuthorized } from "./izin";
import { json } from "../dasar/http";
import { promoPostingEnabled } from "./antrean";
import { isMetaBusinessToken, igCall, instagramToken } from "./instagram";
import { facebookPageToken } from "./facebook";
import { akunThreads } from "../threads";
import { promoTelegram } from "./kabar-tim";

export async function handlePromoMetaCheck(request: Request, env: Env) {
  if (!isPromoAuthorized(request, env)) return json({ error: "Unauthorized" }, { status: 401 });
  const token = env.IG_ACCESS_TOKEN ?? "";
  const out: Record<string, unknown> = { enabled: promoPostingEnabled(env), tokenType: !token ? "kosong" : isMetaBusinessToken(token) ? "system-user" : "instagram-login" };
  if (env.IG_USER_ID && token) {
    out.instagram = await igCall(env.IG_USER_ID, await instagramToken(env), { fields: "username" })
      .then((d) => ({ ok: true, username: d.username }))
      .catch((e) => ({ ok: false, error: String(e instanceof Error ? e.message : e) }));
  }
  if (env.FB_PAGE_ID && isMetaBusinessToken(token)) {
    out.facebook = await facebookPageToken(env)
      .then((pt) => igCall(String(env.FB_PAGE_ID), pt, { fields: "name" }))
      .then((d) => ({ ok: true, name: d.name }))
      .catch((e) => ({ ok: false, error: String(e instanceof Error ? e.message : e) }));
  }
  if (env.THREADS_ACCESS_TOKEN) {
    out.threads = await akunThreads(env, (teks) => promoTelegram(env, teks))
      .then((a) => ({
        ok: Boolean(a?.panjang && !a.error),
        username: a?.username || undefined,
        berakhir: a?.berakhir ? new Date(a.berakhir).toISOString() : undefined,
        error: a?.error,
      }))
      .catch((e) => ({ ok: false, error: String(e instanceof Error ? e.message : e) }));
  }
  return json(out);
}
