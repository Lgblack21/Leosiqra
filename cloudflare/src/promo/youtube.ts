import { type Env } from "../dasar/env";
import { type PromoQueueItem } from "./simpanan-antrean";
import { nowIso } from "../dasar/umum";

export const youtubeAccessToken = async (env: Env) => {
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: env.YT_CLIENT_ID ?? "", client_secret: env.YT_CLIENT_SECRET ?? "", refresh_token: env.YT_REFRESH_TOKEN ?? "", grant_type: "refresh_token" }),
  });
  const data = (await res.json().catch(() => ({}))) as { access_token?: string; error_description?: string; error?: string };
  if (!res.ok || !data.access_token) throw new Error(`Token YouTube gagal: ${data.error_description ?? data.error ?? res.status}`);
  return data.access_token;
};

export const stepYoutube = async (env: Env, item: PromoQueueItem) => {
  const st = (item.yt ??= {});
  if (st.id) return;
  const obj = await env.FILES_BUCKET?.get(`promo/videos/${item.id}.mp4`);
  if (!obj) throw new Error("file video hilang dari R2");
  const token = await youtubeAccessToken(env);
  const title = /#shorts/i.test(item.title) ? item.title : `${item.title} #Shorts`.slice(0, 100);
  const init = await fetch("https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status", {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json; charset=UTF-8", "x-upload-content-type": "video/mp4", "x-upload-content-length": String(obj.size) },
    body: JSON.stringify({
      snippet: { title, description: item.caption.slice(0, 4900), categoryId: "22", defaultLanguage: "id", defaultAudioLanguage: "id" },
      status: { privacyStatus: "public", selfDeclaredMadeForKids: false },
    }),
  });
  const session = init.headers.get("location");
  if (!init.ok || !session) throw new Error(`YouTube init ${init.status}: ${(await init.text()).slice(0, 150)}`);
  const up = await fetch(session, { method: "PUT", headers: { "content-type": "video/mp4", "content-length": String(obj.size) }, body: await obj.arrayBuffer() });
  const data = (await up.json().catch(() => ({}))) as { id?: string; error?: { message?: string } };
  if (!up.ok || !data.id) throw new Error(`YouTube upload ${up.status}: ${data.error?.message ?? ""}`.slice(0, 200));
  st.id = data.id;
  st.url = `https://youtube.com/shorts/${data.id}`;
  st.doneAt = nowIso();
};
