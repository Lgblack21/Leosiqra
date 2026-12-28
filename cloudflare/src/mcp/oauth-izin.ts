import { isProTier } from "../langganan/paket-user";
import { type McpOAuthClient, loadMcpOAuthClient, mcpResourceAllowed, mcpRedirectHost } from "./oauth-klien";
import { type Env } from "../dasar/env";
import { type AppUser } from "../akun/sesi";
import { json, parseJson } from "../dasar/http";
import { checkRateLimit } from "../dasar/batas";
import { nowIso } from "../dasar/umum";
import { mcpRandomSecret } from "./rahasia";
import { sha256Hex } from "../dasar/kripto";

const MCP_CODE_TTL_MS = 10 * 60 * 1000;
const MCP_MAX_OAUTH_CONNECTIONS = 10;
const MCP_PKCE_CHALLENGE_RE = /^[A-Za-z0-9_-]{43}$/;
const MCP_VERIFIED_HOSTS = ["claude.ai", "claude.com", "chatgpt.com", "openai.com"];

const mcpIsVerifiedHost = (host: string) => {
  const h = host.toLowerCase().replace(/:\d+$/, "");
  return MCP_VERIFIED_HOSTS.some((v) => h === v || h.endsWith(`.${v}`));
};

type McpAuthorizeParsed =
  | { ok: true; client: McpOAuthClient; redirectUri: string; state: string | null; codeChallenge: string; writeRequested: boolean }
  | { ok: false; error: string; description: string; redirect?: string };

const mcpErrorRedirect = (redirectUri: string, origin: string, error: string, description: string, state: string | null) => {
  const target = new URL(redirectUri);
  target.searchParams.set("error", error);
  target.searchParams.set("error_description", description);
  if (state !== null) target.searchParams.set("state", state);
  target.searchParams.set("iss", origin);
  return target.toString();
};

const parseMcpAuthorizeRequest = async (env: Env, params: URLSearchParams, origin: string): Promise<McpAuthorizeParsed> => {
  const client = await loadMcpOAuthClient(env, params.get("client_id"));
  if (!client) return { ok: false, error: "invalid_client", description: "Aplikasi AI tidak dikenal. Ulangi pemasangan dari aplikasinya." };
  const redirectUri = params.get("redirect_uri") ?? "";
  let registered: string[] = [];
  try {
    registered = JSON.parse(client.redirect_uris) as string[];
  } catch {
    registered = [];
  }
  if (!redirectUri || !registered.includes(redirectUri)) {
    return { ok: false, error: "invalid_request", description: "Alamat kembali (redirect_uri) tidak cocok dengan aplikasi ini." };
  }
  const state = params.get("state");
  const fail = (error: string, description: string): McpAuthorizeParsed => ({
    ok: false,
    error,
    description,
    redirect: mcpErrorRedirect(redirectUri, origin, error, description, state),
  });
  if (state !== null && state.length > 500) return fail("invalid_request", "state terlalu panjang.");
  if (params.get("response_type") !== "code") return fail("unsupported_response_type", "response_type harus code.");
  const codeChallenge = params.get("code_challenge") ?? "";
  if (params.get("code_challenge_method") !== "S256" || !MCP_PKCE_CHALLENGE_RE.test(codeChallenge)) {
    return fail("invalid_request", "PKCE S256 wajib (code_challenge + code_challenge_method=S256).");
  }
  if (!mcpResourceAllowed(params.get("resource"), origin)) return fail("invalid_target", "resource harus server MCP Leosiqra.");
  const scope = params.get("scope");
  const writeRequested = scope === null || scope.split(" ").includes("write");
  return { ok: true, client, redirectUri, state, codeChallenge, writeRequested };
};

export async function handleMcpOAuthAuthorize(request: Request, env: Env, url: URL) {
  const parsed = await parseMcpAuthorizeRequest(env, url.searchParams, url.origin);
  if (!parsed.ok && parsed.redirect) return Response.redirect(parsed.redirect, 302);
  const target = new URL("/izinkan-ai", url.origin);
  if (!parsed.ok) {
    target.searchParams.set("error", parsed.description);
    return Response.redirect(target.toString(), 302);
  }
  target.search = url.search;
  return Response.redirect(target.toString(), 302);
}

export async function handleMcpAuthorizeInfo(env: Env, user: AppUser, url: URL) {
  const parsed = await parseMcpAuthorizeRequest(env, url.searchParams, url.origin);
  if (!parsed.ok) return json({ error: parsed.description, redirectTo: parsed.redirect ?? null }, { status: 400 });
  const host = mcpRedirectHost(parsed.redirectUri);
  return json({
    clientName: parsed.client.client_name,
    redirectHost: host,
    verified: mcpIsVerifiedHost(host),
    writeRequested: parsed.writeRequested,
    canWrite: true,
    canWriteMoney: isProTier(user.tier ?? "FREE"),
    userName: user.name,
    userEmail: user.email,
  });
}

export async function handleMcpAuthorizeDecision(request: Request, env: Env, user: AppUser, url: URL) {
  const payload = await parseJson<{ query?: unknown; allow?: unknown; write?: unknown }>(request);
  if (typeof payload.query !== "string" || payload.query.length > 4000) {
    return json({ error: "Permintaan izin tidak valid." }, { status: 400 });
  }
  const parsed = await parseMcpAuthorizeRequest(env, new URLSearchParams(payload.query), url.origin);
  if (!parsed.ok) return json({ error: parsed.description, redirectTo: parsed.redirect ?? null }, { status: 400 });
  if (payload.allow !== true) {
    return json({
      redirectTo: mcpErrorRedirect(parsed.redirectUri, url.origin, "access_denied", "Member menolak akses.", parsed.state),
    });
  }
  if (!(await checkRateLimit(env, [`mcp-authorize:user:${user.id}`]))) {
    return json({ error: "Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi." }, { status: 429 });
  }
  const now = nowIso();
  const connections = await env.DB.prepare(
    `SELECT COUNT(DISTINCT t.id) AS n
       FROM mcp_tokens t
       JOIN mcp_refresh_tokens r ON r.family_id = t.id AND r.user_id = t.user_id
      WHERE t.user_id = ? AND t.source = 'oauth' AND t.revoked_at IS NULL
        AND r.used_at IS NULL AND r.revoked_at IS NULL AND r.expires_at > ?`
  )
    .bind(user.id, now)
    .first<{ n: number }>();
  if ((connections?.n ?? 0) >= MCP_MAX_OAUTH_CONNECTIONS) {
    return json({ error: `Maksimal ${MCP_MAX_OAUTH_CONNECTIONS} aplikasi AI terhubung. Putuskan yang lama di Profil → Hubungkan ke AI.` }, { status: 400 });
  }
  const write = payload.write === true && parsed.writeRequested;
  const code = mcpRandomSecret("lsq_mcc_");
  await env.DB.batch([
    env.DB.prepare("DELETE FROM mcp_oauth_codes WHERE user_id = ? AND expires_at < ?")
      .bind(user.id, new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()),
    env.DB.prepare(
      `INSERT INTO mcp_oauth_codes (code_hash, user_id, client_id, redirect_uri, code_challenge, scopes, expires_at, used_at, family_id, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, NULL, NULL, ?)`
    ).bind(
      await sha256Hex(code),
      user.id,
      parsed.client.client_id,
      parsed.redirectUri,
      parsed.codeChallenge,
      write ? "read write" : "read",
      new Date(Date.now() + MCP_CODE_TTL_MS).toISOString(),
      now
    ),
  ]);
  const target = new URL(parsed.redirectUri);
  target.searchParams.set("code", code);
  if (parsed.state !== null) target.searchParams.set("state", parsed.state);
  target.searchParams.set("iss", url.origin);
  return json({ redirectTo: target.toString() });
}
