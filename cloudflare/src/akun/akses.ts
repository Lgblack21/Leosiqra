import { json } from "../dasar/http";
import { type Env } from "../dasar/env";
import { readSession } from "./sesi";
import { catatPintuAdmin } from "../keamanan/situs";
import { wasMovedSession, deviceMovedResponse, appPlatformOf, appDeviceGate } from "./perangkat";

const INPUT_SCOPE_ROUTES: { method: string; path: RegExp; recentTx?: boolean }[] = [
  { method: "GET", path: /^\/api\/member\/(accounts|categories|preferences|profile|transactions)$/ },
  { method: "POST", path: /^\/api\/member\/(quick-transaction|transactions|categories|app-opened)$/ },
  { method: "POST", path: /^\/api\/member\/ai\/(parse-transaction|transcribe)$/ },
  { method: "POST", path: /^\/api\/member\/izin$/ },
  { method: "GET", path: /^\/api\/member\/places\/search$/ },
  { method: "PUT", path: /^\/api\/member\/(transactions|places)\/([^/]+)$/, recentTx: true },
  { method: "DELETE", path: /^\/api\/member\/transactions\/([^/]+)$/, recentTx: true },
];

const INPUT_EDIT_WINDOW_MS = 30 * 60 * 1000;

export const inputOnly = () =>
  json({ error: "Input Cepat hanya untuk mencatat transaksi. Buka aplikasi Leosiqra untuk fitur lainnya.", code: "input_only" }, { status: 403 });

export const requireSession = async (env: Env, request: Request, requiredRole?: "admin" | "user") => {
  const session = await readSession(env, request);
  if (!session) {
    if (await wasMovedSession(env, request)) return { error: deviceMovedResponse(env) };
    return { error: json({ error: "Unauthorized" }, { status: 401 }) };
  }
  if (requiredRole === "admin" && session.user.role !== "admin") {
    catatPintuAdmin(env, request, session.user);
    return { error: json({ error: "Forbidden" }, { status: 403 }) };
  }
  if (session.scope === "full" && appPlatformOf(request)) {
    const blocked = await appDeviceGate(env, request, session);
    if (blocked) return { error: blocked };
  }
  if (session.scope === "input") {
    const { pathname } = new URL(request.url);
    const rule = INPUT_SCOPE_ROUTES.find((r) => r.method === request.method && r.path.test(pathname));
    if (!rule || requiredRole === "admin") return { error: inputOnly() };
    if (rule.recentTx) {
      const txId = decodeURIComponent(pathname.split("/").pop() ?? "");
      const tx = await env.DB.prepare("SELECT created_at FROM transactions WHERE id = ? AND user_id = ?")
        .bind(txId, session.user.id)
        .first<{ created_at: string | null }>();
      const at = tx?.created_at ? Date.parse(tx.created_at.includes("T") ? tx.created_at : `${tx.created_at.replace(" ", "T")}Z`) : NaN;
      if (!tx || !Number.isFinite(at) || Date.now() - at > INPUT_EDIT_WINDOW_MS) return { error: inputOnly() };
    }
  }
  return { session };
};
