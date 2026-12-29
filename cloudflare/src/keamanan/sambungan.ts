import { insertAdminLog } from "../admin/log";
import { requireSession } from "../akun/akses";
import { checkRateLimit } from "../dasar/batas";
import { type Env } from "../dasar/env";
import { json, parseJson } from "../dasar/http";
import { readAppSecret, saveAppSecret } from "../dasar/rahasia-aplikasi";
import { discordChannels } from "../notifikasi/telegram";
import { perintahAlarm, type StatusAlarm } from "./alarm";
import { bacaSambunganCloudflare, RAHASIA_CLOUDFLARE, sambungkanCloudflare } from "./cloudflare";
import { alamatAlarm, gantiKunciGithub, kunciGithub } from "./kunci";
import { bacaPin, cekPin } from "./pin";

export async function handleAdminAlarm(request: Request, env: Env) {
  const auth = await requireSession(env, request, "admin");
  if (auth.error) return auth.error;
  const admin = auth.session.user;

  if (request.method === "GET") {
    const [status, rahasia] = await Promise.all([perintahAlarm<StatusAlarm>(env, { aksi: "status" }), readAppSecret(env, RAHASIA_CLOUDFLARE)]);
    const ch = discordChannels(env);
    return json({
      discord: Boolean(env.DISCORD_BOT_TOKEN && (ch.peringatan ?? ch.admin ?? ch.laporan)),
      cloudflareTersambung: Boolean(bacaSambunganCloudflare(rahasia)),
      status,
    });
  }

  const isi = await parseJson<{ aksi?: string; bagian?: string; token?: string; pin?: string }>(request);
  const tolak = ({ galat, status }: { galat: string; status: number }) => json({ error: galat }, { status });

  if (isi.aksi === "tes") {
    if (!(await checkRateLimit(env, [`alarm:${admin.id}`]))) return tolak({ galat: "Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.", status: 429 });
    const hasil = await perintahAlarm<{ ok: boolean }>(env, { aksi: "tes", tombolPin: Boolean(await bacaPin(env)) });
    return hasil?.ok ? json({ ok: true }) : json({ error: "Discord menolak pesannya. Cek bot dan channel-nya." }, { status: 502 });
  }
  const galatPin = await cekPin(env, isi.pin);
  if (galatPin) return tolak(galatPin);

  if (isi.aksi === "buka") {
    if (isi.bagian === "github") return json({ alamatGithub: `${env.APP_URL}/api/keamanan/github`, kunciGithub: await kunciGithub(env) });
    if (isi.bagian === "email") return json({ alamatEmail: await alamatAlarm(env) });
    return json({ ok: true });
  }
  if (isi.aksi === "ganti-kunci-github") {
    const baru = await gantiKunciGithub(env, admin.email);
    await perintahAlarm(env, { aksi: "lupa-github" });
    await insertAdminLog(env, admin.email, "Ganti kunci webhook GitHub", "Alarm keamanan", "Kunci lama tidak berlaku lagi", "amber");
    return json({ alamatGithub: `${env.APP_URL}/api/keamanan/github`, kunciGithub: baru });
  }
  if (isi.aksi === "putus-cloudflare") {
    await env.DB.prepare("DELETE FROM app_secrets WHERE id = ?").bind(RAHASIA_CLOUDFLARE).run();
    await perintahAlarm(env, { aksi: "ulang-cloudflare" });
    await insertAdminLog(env, admin.email, "Putuskan alarm Cloudflare", "Alarm keamanan", "Aktivitas akun Cloudflare tidak dipantau lagi", "amber");
    return json({ ok: true });
  }
  if (isi.aksi === "sambung-cloudflare") {
    const token = String(isi.token ?? "").trim();
    if (!/^[A-Za-z0-9_-]{30,200}$/.test(token)) return json({ error: "Format token Cloudflare tidak valid." }, { status: 400 });
    let sambungan;
    try {
      sambungan = await sambungkanCloudflare(token);
    } catch (error) {
      return json({ error: error instanceof Error ? error.message : "Token tidak bisa dicek." }, { status: 400 });
    }
    await saveAppSecret(env, RAHASIA_CLOUDFLARE, JSON.stringify(sambungan), admin.email);
    await perintahAlarm(env, { aksi: "ulang-cloudflare", lanjut: true });
    await perintahAlarm(env, { aksi: "periksa-cloudflare" });
    await insertAdminLog(env, admin.email, "Sambungkan alarm Cloudflare", "Alarm keamanan", "Aktivitas akun Cloudflare dipantau", "indigo");
    return json({ ok: true });
  }
  return json({ error: "Aksi tidak dikenal." }, { status: 400 });
}
