import { type Env } from "../dasar/env";
import { igCall } from "./instagram";
import { type PromoQueueItem } from "./simpanan-antrean";
import { promoImageUrl, promoMediaUrl } from "./media";
import { nowIso } from "../dasar/umum";

export const facebookPageToken = async (env: Env) => {
  const d = await igCall(String(env.FB_PAGE_ID), env.IG_ACCESS_TOKEN ?? "", { fields: "access_token" });
  if (!d.access_token) throw new Error("token Halaman Facebook tidak didapat (cek aset Halaman & izin pages_manage_posts)");
  return String(d.access_token);
};

export const stepFacebook = async (env: Env, item: PromoQueueItem) => {
  const st = (item.fb ??= {});
  if (st.id) return;
  const token = await facebookPageToken(env);
  if (item.jenis === "gambar") {
    const ph = await igCall(`${env.FB_PAGE_ID}/photos`, token, { url: await promoImageUrl(env, item.id), caption: item.caption, published: "true" }, "POST");
    st.id = String(ph.post_id ?? ph.id ?? "");
    if (!st.id) throw new Error("Facebook tidak memberi id posting foto");
    st.url = `https://www.facebook.com/${st.id}`;
    st.doneAt = nowIso();
    return;
  }
  if (!st.container) {
    const start = await igCall(`${env.FB_PAGE_ID}/video_reels`, token, { upload_phase: "start" }, "POST");
    const videoId = String(start.video_id ?? "");
    if (!videoId) throw new Error("Facebook tidak memberi video_id");
    const up = await fetch(`https://rupload.facebook.com/video-upload/v23.0/${videoId}`, {
      method: "POST",
      headers: { authorization: `OAuth ${token}`, file_url: await promoMediaUrl(env, item.id) },
    });
    const ud = (await up.json().catch(() => ({}))) as { success?: boolean; error?: { message?: string }; debug_info?: { message?: string } };
    if (!up.ok || !ud.success) throw new Error(`Facebook unggah ${up.status}: ${ud.error?.message ?? ud.debug_info?.message ?? "gagal"}`.slice(0, 200));
    st.container = videoId;
    return;
  }
  const v = await igCall(st.container, token, { fields: "status" });
  const status = (v.status ?? {}) as { video_status?: string; uploading_phase?: { status?: string } };
  if (status.video_status === "error") throw new Error("Facebook gagal memproses video");
  if (status.uploading_phase?.status && status.uploading_phase.status !== "complete") return;
  const fin = await igCall(`${env.FB_PAGE_ID}/video_reels`, token, { upload_phase: "finish", video_id: st.container, video_state: "PUBLISHED", description: item.caption }, "POST");
  if (!fin.success) throw new Error("Facebook menolak penerbitan Reel");
  st.id = st.container;
  const info = await igCall(st.id, token, { fields: "permalink_url" }).catch(() => ({}) as Record<string, unknown>);
  const link = String(info.permalink_url ?? "");
  st.url = link ? (link.startsWith("http") ? link : `https://www.facebook.com${link}`) : `https://www.facebook.com/reel/${st.id}`;
  st.doneAt = nowIso();
};
