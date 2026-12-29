import { insertAdminLog } from "../admin/log";
import { requireSession } from "../akun/akses";
import { signSession } from "../akun/sesi";
import { checkRateLimit } from "../dasar/batas";
import { type Env } from "../dasar/env";
import { getCookieValue, json, parseJson } from "../dasar/http";
import { constantTimeEqual } from "../dasar/kripto";
import { samarkanEmail } from "../dasar/umum";
import { bacaPin, cekPin, kirimKodePin, simpanPin } from "./pin";

const HEADER_PIN = "x-leosiqra-pin";
const BUKA_MS = 30 * 60_000;
const JALUR = new Set(["/api/admin/alarm", "/api/admin/ai-status", "/api/admin/ai-key", "/api/admin/settings"]);

export const butuhPin = (url: URL, method: string) => {
  if (url.pathname === "/api/admin/settings" && method === "GET" && url.searchParams.get("ringkas") === "1") return false;
  return JALUR.has(url.pathname) || url.pathname.startsWith("/api/admin/debug/");
};

const tandaBuka = (env: Env, request: Request, sandi: string, sampai: string) =>
  signSession(env, `pintu-pin:${getCookieValue(request, env.SESSION_COOKIE_NAME)?.split(".")[0]}:${sampai}:${sandi}`);

const buatTiket = async (env: Env, request: Request) => {
  const pin = await bacaPin(env);
  if (!pin) return null;
  const sampai = String(Date.now() + BUKA_MS);
  return `${sampai}.${await tandaBuka(env, request, pin.sandi, sampai)}`;
};

export const jagaPin = async (request: Request, env: Env): Promise<Response | null> => {
  const auth = await requireSession(env, request, "admin");
  if (auth.error) return auth.error;
  const tolak = json({ error: "Masukkan PIN dulu untuk membuka halaman ini.", code: "pin_admin" }, { status: 403 });
  const [sampai, tanda] = (request.headers.get(HEADER_PIN) ?? "").split(".");
  if (!/^\d{13}$/.test(sampai) || !tanda || Number(sampai) <= Date.now()) return tolak;
  const pin = await bacaPin(env);
  if (!pin || !constantTimeEqual(tanda, await tandaBuka(env, request, pin.sandi, sampai))) return tolak;
  return null;
};

export async function handlePintuPin(request: Request, env: Env) {
  const auth = await requireSession(env, request, "admin");
  if (auth.error) return auth.error;
  const admin = auth.session.user;
  const ada = Boolean(await bacaPin(env));
  if (request.method === "GET") return json({ ada, email: samarkanEmail(admin.email) });

  const isi = await parseJson<{ aksi?: string; pin?: string; kode?: string }>(request);
  const tolak = ({ galat, status }: { galat: string; status: number }) => json({ error: galat }, { status });
  if (isi.aksi === "masuk") {
    const galat = await cekPin(env, isi.pin);
    return galat ? tolak(galat) : json({ tiket: await buatTiket(env, request) });
  }
  if (isi.aksi !== "kode" && isi.aksi !== "simpan") return tolak({ galat: "Aksi tidak dikenal.", status: 400 });
  if (ada) return tolak({ galat: "PIN sudah ada. Menggantinya hanya bisa dari Discord.", status: 409 });
  if (isi.aksi === "kode") {
    if (!(await checkRateLimit(env, [`pin:${admin.id}`]))) return tolak({ galat: "Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.", status: 429 });
    const galat = await kirimKodePin(env, admin);
    return galat ? tolak(galat) : json({ ok: true });
  }
  const galat = await simpanPin(env, admin, isi.kode, isi.pin);
  if (galat) return tolak(galat);
  await insertAdminLog(env, admin.email, "Pasang PIN admin", "Keamanan admin", "PIN pertama dibuat dengan kode email", "indigo");
  return json({ tiket: await buatTiket(env, request) });
}
