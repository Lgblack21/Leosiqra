// Cek baku: apakah akun demo bisa login (dipakai record.mjs untuk scene `device`).
//
//   node promo/cek-login.mjs            → exit 0 sehat, 1 login ditolak/akun bermasalah,
//                                          2 kredensial tidak ada, 3 tidak bisa menjangkau server
//   node promo/cek-login.mjs --json     → satu baris JSON {ok, status, base, alasan}
//
// Kenapa skrip ini ada: tiap routine dulu menulis cek sendiri pakai Python urllib,
// dan UA default urllib diblokir Cloudflare (403) walau akun demo sehat → ragu
// palsu "login demo rusak" (kesalahan `cek-login-urllib-403`). Skrip ini memakai
// fetch Node dengan UA peramban + header Origin (wajib untuk POST di Worker), dan
// membedakan "diblokir/ditantang" (403 HTML → coba alamat Worker langsung) dari
// "login benar-benar ditolak" (401/4xx JSON → berhenti, jangan coba ulang supaya
// tidak memicu rate limit login).
//
// Env: DEMO_EMAIL + DEMO_PASSWORD (atau promo/.demo.env); DEMO_APP_URL / DEMO_FALLBACK_URL opsional.
// Tidak pernah mencetak email, password, atau cookie.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36";
const asJson = process.argv.includes("--json");

const readDemoEnv = () => {
  const file = join(import.meta.dirname, ".demo.env");
  if (!existsSync(file)) return {};
  return Object.fromEntries(readFileSync(file, "utf8").split("\n").filter((l) => l.includes("=")).map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim()]));
};

const done = (code, info) => {
  if (asJson) console.log(JSON.stringify({ ok: code === 0, ...info }));
  else console.log(`${code === 0 ? "✅" : "❌"} ${info.alasan}${info.base ? ` (${info.base}${info.status ? `, HTTP ${info.status}` : ""})` : ""}`);
  process.exit(code);
};

const env = readDemoEnv();
const email = process.env.DEMO_EMAIL || env.DEMO_EMAIL;
const password = process.env.DEMO_PASSWORD || env.DEMO_PASSWORD;
if (!email || !password) done(2, { status: null, base: null, alasan: "DEMO_EMAIL/DEMO_PASSWORD tidak ada di env maupun promo/.demo.env" });

const bases = [...new Set([process.env.DEMO_APP_URL || "https://www.leosiqra.com", process.env.DEMO_FALLBACK_URL || "https://membersite-leosiqra.leowendry.workers.dev"])];

const isChallenge = (res) => [403, 429, 503].includes(res.status) && !(res.headers.get("content-type") || "").includes("json");

let lastNet = null;
for (const base of bases) {
  const origin = new URL(base).origin;
  let res;
  try {
    res = await fetch(`${base}/api/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json", origin, "user-agent": UA, accept: "application/json" },
      body: JSON.stringify({ email, password }),
      redirect: "manual",
      signal: AbortSignal.timeout(20000),
    });
  } catch (e) {
    lastNet = { status: null, base, alasan: `server tidak terjangkau: ${e?.cause?.code || e?.name || "error"}` };
    continue;
  }
  if (isChallenge(res)) {
    lastNet = { status: res.status, base, alasan: "diblokir/ditantang proteksi bot di semua alamat (bukan berarti akun rusak)" };
    continue;
  }
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    // Pesan error dari Worker sudah ramah user & tanpa data sensitif; tetap dipotong.
    const pesan = String(data?.error || data?.message || "").slice(0, 120);
    done(1, { status: res.status, base, alasan: `login demo ditolak${pesan ? `: ${pesan}` : ""}` });
  }
  const cookie = (res.headers.getSetCookie?.() ?? []).map((c) => c.split(";")[0]).join("; ");
  if (!cookie) done(1, { status: res.status, base, alasan: "login 200 tapi tidak ada cookie sesi" });
  // Pastikan sesinya benar-benar terbaca server (GET /api/auth/me).
  const me = await fetch(`${base}/api/auth/me`, { headers: { cookie, origin, "user-agent": UA, accept: "application/json" }, signal: AbortSignal.timeout(20000) }).catch(() => null);
  const meData = me ? await me.json().catch(() => ({})) : {};
  if (!me || !me.ok || !meData?.user) done(1, { status: me?.status ?? null, base, alasan: "login OK tapi /api/auth/me tidak mengenali sesi" });
  // Tutup sesi cek ini supaya tidak menumpuk (batas sesi per akun).
  await fetch(`${base}/api/auth/logout`, { method: "POST", headers: { cookie, origin, "user-agent": UA }, signal: AbortSignal.timeout(10000) }).catch(() => null);
  done(0, { status: 200, base, alasan: "akun demo sehat: login + sesi terbaca" });
}
done(3, lastNet || { status: null, base: null, alasan: "tidak ada alamat yang bisa dicoba" });
