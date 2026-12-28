import { toBase64Url, constantTimeEqual, sha256Hex } from "../dasar/kripto";
import { type Env } from "../dasar/env";
import { nowIso, generateId } from "../dasar/umum";
import { oauthJson, oauthError, loadMcpOAuthClient, mcpResourceAllowed, mcpRedirectHost } from "./oauth-klien";
import { rateLimiterMissing } from "../dasar/batas";
import { isNonaktif } from "../akun/sesi";
import { mcpRandomSecret } from "./rahasia";
import { MCP_TOKEN_PREFIX } from "./dasar";

const MCP_ACCESS_TTL_SECONDS = 60 * 60;
const MCP_REFRESH_TTL_DAYS = 30;
const MCP_REFRESH_PREFIX = "lsq_mcr_";
const MCP_REFRESH_RE = /^lsq_mcr_[A-Za-z0-9_-]{43}$/;
const MCP_CODE_RE = /^lsq_mcc_[A-Za-z0-9_-]{43}$/;
const MCP_PKCE_VERIFIER_RE = /^[A-Za-z0-9._~-]{43,128}$/;

const mcpSha256B64Url = async (value: string) =>
  toBase64Url(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)));

const revokeMcpConnection = async (env: Env, familyId: string) => {
  const now = nowIso();
  await env.DB.batch([
    env.DB.prepare("UPDATE mcp_tokens SET revoked_at = ? WHERE id = ? AND revoked_at IS NULL").bind(now, familyId),
    env.DB.prepare("UPDATE mcp_refresh_tokens SET revoked_at = ? WHERE family_id = ? AND revoked_at IS NULL").bind(now, familyId),
  ]);
};

const mcpTokenResponse = (accessToken: string, refreshToken: string, scopes: string) =>
  oauthJson({
    access_token: accessToken,
    token_type: "Bearer",
    expires_in: MCP_ACCESS_TTL_SECONDS,
    refresh_token: refreshToken,
    scope: scopes,
  });

const mcpRefreshExpiry = () => new Date(Date.now() + MCP_REFRESH_TTL_DAYS * 24 * 60 * 60 * 1000).toISOString();

export async function handleMcpOAuthToken(request: Request, env: Env) {
  if (request.method !== "POST") return oauthError("invalid_request", "Method not allowed", 405);
  let params: URLSearchParams;
  try {
    const type = request.headers.get("content-type") ?? "";
    if (type.includes("application/json")) {
      const body = (await request.json()) as Record<string, unknown>;
      params = new URLSearchParams();
      for (const [k, v] of Object.entries(body ?? {})) if (typeof v === "string") params.set(k, v);
    } else {
      params = new URLSearchParams(await request.text());
    }
  } catch {
    return oauthError("invalid_request", "Body tidak valid.");
  }

  let clientId = params.get("client_id");
  let clientSecret = params.get("client_secret");
  const basic = /^Basic\s+(\S+)$/i.exec(request.headers.get("authorization") ?? "");
  if (basic) {
    try {
      const decoded = atob(basic[1]);
      const sep = decoded.indexOf(":");
      if (sep < 0) throw new Error("basic");
      clientId = decodeURIComponent(decoded.slice(0, sep));
      clientSecret = decodeURIComponent(decoded.slice(sep + 1));
    } catch {
      return oauthError("invalid_client", "Header Authorization klien tidak valid.", 401);
    }
  }
  const client = await loadMcpOAuthClient(env, clientId);
  if (!client) return oauthError("invalid_client", "Klien tidak dikenal.", 401);
  if (client.secret_hash) {
    if (!clientSecret || !constantTimeEqual(await sha256Hex(clientSecret), client.secret_hash)) {
      return oauthError("invalid_client", "Autentikasi klien gagal.", 401);
    }
  }
  if (!env.MCP_RATE_LIMITER) {
    if (!rateLimiterMissing(env, "MCP_RATE_LIMITER")) return oauthError("temporarily_unavailable", "Coba lagi nanti.", 503);
  } else if (!(await env.MCP_RATE_LIMITER.limit({ key: `mcp-oauth-token:${client.client_id}` })).success) {
    return oauthError("slow_down", "Terlalu banyak permintaan token. Tunggu sebentar.", 429);
  }

  const grantType = params.get("grant_type");
  const now = nowIso();

  if (grantType === "authorization_code") {
    const code = params.get("code") ?? "";
    if (!MCP_CODE_RE.test(code)) return oauthError("invalid_grant", "Kode otorisasi tidak valid.");
    const codeHash = await sha256Hex(code);
    const claim = await env.DB.prepare("UPDATE mcp_oauth_codes SET used_at = ? WHERE code_hash = ? AND used_at IS NULL AND expires_at > ?")
      .bind(now, codeHash, now)
      .run();
    const row = await env.DB.prepare(
      "SELECT user_id, client_id, redirect_uri, code_challenge, scopes, used_at, family_id FROM mcp_oauth_codes WHERE code_hash = ?"
    )
      .bind(codeHash)
      .first<{ user_id: string; client_id: string; redirect_uri: string; code_challenge: string; scopes: string; used_at: string | null; family_id: string | null }>();
    if ((claim.meta?.changes ?? 0) === 0) {
      if (row?.used_at && row.family_id) await revokeMcpConnection(env, row.family_id);
      return oauthError("invalid_grant", "Kode otorisasi kedaluwarsa atau sudah dipakai.");
    }
    if (!row || row.client_id !== client.client_id) return oauthError("invalid_grant", "Kode bukan untuk klien ini.");
    if (params.get("redirect_uri") !== row.redirect_uri) return oauthError("invalid_grant", "redirect_uri tidak cocok.");
    const verifier = params.get("code_verifier") ?? "";
    if (!MCP_PKCE_VERIFIER_RE.test(verifier) || !constantTimeEqual(await mcpSha256B64Url(verifier), row.code_challenge)) {
      return oauthError("invalid_grant", "PKCE code_verifier salah.");
    }
    if (!mcpResourceAllowed(params.get("resource"), new URL(request.url).origin)) {
      return oauthError("invalid_target", "resource harus server MCP Leosiqra.");
    }
    const owner = await env.DB.prepare("SELECT status FROM users WHERE id = ?").bind(row.user_id).first<{ status: string }>();
    if (!owner || isNonaktif(owner.status)) return oauthError("invalid_grant", "Akun tidak aktif.");

    const familyId = generateId();
    const accessToken = mcpRandomSecret(MCP_TOKEN_PREFIX);
    const refreshToken = mcpRandomSecret(MCP_REFRESH_PREFIX);
    const host = mcpRedirectHost(row.redirect_uri);
    const name = `${client.client_name} · ${host}`.slice(0, 60);
    await env.DB.batch([
      env.DB.prepare(
        `INSERT INTO mcp_tokens (id, user_id, name, token_hash, token_hint, scopes, source, client_id, expires_at, revoked_at, last_used_at, created_at)
         VALUES (?, ?, ?, ?, ?, ?, 'oauth', ?, ?, NULL, NULL, ?)`
      ).bind(
        familyId,
        row.user_id,
        name,
        await sha256Hex(accessToken),
        accessToken.slice(-4),
        row.scopes,
        client.client_id,
        new Date(Date.now() + MCP_ACCESS_TTL_SECONDS * 1000).toISOString(),
        now
      ),
      env.DB.prepare(
        `INSERT INTO mcp_refresh_tokens (id, user_id, family_id, token_hash, client_id, scopes, used_at, revoked_at, expires_at, created_at)
         VALUES (?, ?, ?, ?, ?, ?, NULL, NULL, ?, ?)`
      ).bind(generateId(), row.user_id, familyId, await sha256Hex(refreshToken), client.client_id, row.scopes, mcpRefreshExpiry(), now),
      env.DB.prepare("UPDATE mcp_oauth_codes SET family_id = ? WHERE code_hash = ?").bind(familyId, codeHash),
    ]);
    return mcpTokenResponse(accessToken, refreshToken, row.scopes);
  }

  if (grantType === "refresh_token") {
    const presented = params.get("refresh_token") ?? "";
    if (!MCP_REFRESH_RE.test(presented)) return oauthError("invalid_grant", "Refresh token tidak valid.");
    const tokenHash = await sha256Hex(presented);
    const row = await env.DB.prepare(
      "SELECT id, user_id, family_id, client_id, scopes, used_at, revoked_at, expires_at FROM mcp_refresh_tokens WHERE token_hash = ?"
    )
      .bind(tokenHash)
      .first<{ id: string; user_id: string; family_id: string; client_id: string; scopes: string; used_at: string | null; revoked_at: string | null; expires_at: string }>();
    if (!row || row.client_id !== client.client_id) return oauthError("invalid_grant", "Refresh token tidak valid.");
    if (row.used_at) {
      await revokeMcpConnection(env, row.family_id);
      return oauthError("invalid_grant", "Refresh token sudah dipakai. Hubungkan ulang dari aplikasinya.");
    }
    if (row.revoked_at || row.expires_at <= now) return oauthError("invalid_grant", "Refresh token kedaluwarsa atau dicabut.");
    const claim = await env.DB.prepare("UPDATE mcp_refresh_tokens SET used_at = ? WHERE id = ? AND used_at IS NULL AND revoked_at IS NULL")
      .bind(now, row.id)
      .run();
    if ((claim.meta?.changes ?? 0) === 0) return oauthError("invalid_grant", "Refresh token sudah dipakai.");
    const owner = await env.DB.prepare("SELECT status FROM users WHERE id = ?").bind(row.user_id).first<{ status: string }>();
    if (!owner || isNonaktif(owner.status)) return oauthError("invalid_grant", "Akun tidak aktif.");

    const accessToken = mcpRandomSecret(MCP_TOKEN_PREFIX);
    const refreshToken = mcpRandomSecret(MCP_REFRESH_PREFIX);
    const alive = "EXISTS (SELECT 1 FROM mcp_tokens WHERE id = ? AND user_id = ? AND revoked_at IS NULL)";
    const results = await env.DB.batch([
      env.DB.prepare("UPDATE mcp_tokens SET token_hash = ?, token_hint = ?, expires_at = ? WHERE id = ? AND user_id = ? AND revoked_at IS NULL").bind(
        await sha256Hex(accessToken),
        accessToken.slice(-4),
        new Date(Date.now() + MCP_ACCESS_TTL_SECONDS * 1000).toISOString(),
        row.family_id,
        row.user_id
      ),
      env.DB.prepare(
        `INSERT INTO mcp_refresh_tokens (id, user_id, family_id, token_hash, client_id, scopes, used_at, revoked_at, expires_at, created_at)
         SELECT ?, ?, ?, ?, ?, ?, NULL, NULL, ?, ? WHERE ${alive}`
      ).bind(generateId(), row.user_id, row.family_id, await sha256Hex(refreshToken), client.client_id, row.scopes, mcpRefreshExpiry(), now, row.family_id, row.user_id),
      env.DB.prepare("DELETE FROM mcp_refresh_tokens WHERE family_id = ? AND expires_at < ?").bind(row.family_id, now),
    ]);
    if ((results[0].meta?.changes ?? 0) === 0) return oauthError("invalid_grant", "Koneksi sudah diputus. Hubungkan ulang dari aplikasinya.");
    return mcpTokenResponse(accessToken, refreshToken, row.scopes);
  }

  return oauthError("unsupported_grant_type", "grant_type harus authorization_code atau refresh_token.");
}
