import { isProTier } from "../langganan/paket-user";
import { type Env } from "../dasar/env";
import { type AppUser } from "../akun/sesi";
import { nowIso, generateId } from "../dasar/umum";
import { mcpTableMissing, revokeMcpRefreshTokens } from "./cabut-token";
import { json, parseJson } from "../dasar/http";
import { checkRateLimit } from "../dasar/batas";
import { mcpCleanText, MCP_TOKEN_PREFIX } from "./dasar";
import { toBase64Url, sha256Hex } from "../dasar/kripto";
import { SW_ID_RE } from "../dompet-bersama/dasar";

const MCP_TOKEN_DAYS = new Set([30, 90, 365]);
const MCP_MAX_ACTIVE_TOKENS = 10;
type McpTokenRow = { id: string; name: string; token_hint: string; scopes: string; source: string; expires_at: string; last_used_at: string | null; created_at: string };

export async function handleListMcpTokens(env: Env, user: AppUser) {
  const now = nowIso();
  const manual = await env.DB.prepare(
    `SELECT id, name, token_hint, scopes, source, expires_at, last_used_at, created_at
       FROM mcp_tokens
      WHERE user_id = ? AND source = 'manual' AND revoked_at IS NULL AND expires_at > ?
      ORDER BY created_at DESC`
  )
    .bind(user.id, now)
    .all<McpTokenRow>();
  let oauth: McpTokenRow[] = [];
  try {
    const rows = await env.DB.prepare(
      `SELECT t.id, t.name, t.token_hint, t.scopes, t.source, MAX(r.expires_at) AS expires_at, t.last_used_at, t.created_at
         FROM mcp_tokens t
         JOIN mcp_refresh_tokens r ON r.family_id = t.id AND r.user_id = t.user_id
        WHERE t.user_id = ? AND t.source = 'oauth' AND t.revoked_at IS NULL
          AND r.used_at IS NULL AND r.revoked_at IS NULL AND r.expires_at > ?
        GROUP BY t.id
        ORDER BY t.created_at DESC`
    )
      .bind(user.id, now)
      .all<McpTokenRow>();
    oauth = rows.results ?? [];
  } catch (error) {
    if (!mcpTableMissing(error)) throw error;
  }
  return json({
    items: [...oauth, ...(manual.results ?? [])].map((t) => ({
      id: t.id,
      name: t.name,
      hint: t.token_hint,
      scopes: t.scopes.split(" "),
      source: t.source,
      expiresAt: t.expires_at,
      lastUsedAt: t.last_used_at,
      createdAt: t.created_at,
    })),
    canWrite: true,
    canWriteMoney: isProTier(user.tier ?? "FREE"),
  });
}

export async function handleCreateMcpToken(request: Request, env: Env, user: AppUser) {
  if (!(await checkRateLimit(env, [`mcp-token:user:${user.id}`]))) {
    return json({ error: "Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi." }, { status: 429 });
  }
  const payload = await parseJson<{ name?: unknown; expiresDays?: unknown; write?: unknown }>(request);
  const name = mcpCleanText(payload.name, 60);
  if (!name) return json({ error: "Beri nama token, mis. \"Claude di laptop\"." }, { status: 400 });
  const days = Number(payload.expiresDays);
  if (!MCP_TOKEN_DAYS.has(days)) return json({ error: "Masa berlaku token harus 30, 90, atau 365 hari." }, { status: 400 });
  const write = payload.write === true;

  const now = nowIso();
  const active = await env.DB.prepare(
    "SELECT COUNT(*) AS n FROM mcp_tokens WHERE user_id = ? AND source = 'manual' AND revoked_at IS NULL AND expires_at > ?"
  )
    .bind(user.id, now)
    .first<{ n: number }>();
  if ((active?.n ?? 0) >= MCP_MAX_ACTIVE_TOKENS) {
    return json({ error: `Maksimal ${MCP_MAX_ACTIVE_TOKENS} token aktif. Cabut token lama dulu.` }, { status: 400 });
  }
  const token = MCP_TOKEN_PREFIX + toBase64Url(crypto.getRandomValues(new Uint8Array(32)).buffer as ArrayBuffer);
  const id = generateId();
  const expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
  const scopes = write ? "read write" : "read";
  await env.DB.prepare(
    `INSERT INTO mcp_tokens (id, user_id, name, token_hash, token_hint, scopes, source, client_id, expires_at, revoked_at, last_used_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?, 'manual', NULL, ?, NULL, NULL, ?)`
  )
    .bind(id, user.id, name, await sha256Hex(token), token.slice(-4), scopes, expiresAt, now)
    .run();
  return json({ ok: true, id, token, name, scopes: scopes.split(" "), expiresAt }, { status: 201 });
}

export async function handleRevokeMcpToken(env: Env, user: AppUser, tokenId: string) {
  if (!SW_ID_RE.test(tokenId)) return json({ error: "Token tidak ditemukan." }, { status: 404 });
  const res = await env.DB.prepare("UPDATE mcp_tokens SET revoked_at = ? WHERE id = ? AND user_id = ? AND revoked_at IS NULL")
    .bind(nowIso(), tokenId, user.id)
    .run();
  if ((res.meta?.changes ?? 0) === 0) return json({ error: "Token tidak ditemukan." }, { status: 404 });
  await revokeMcpRefreshTokens(env, user.id, tokenId);
  return json({ ok: true });
}

export async function handleListMcpActivity(env: Env, user: AppUser) {
  const cutoff = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString();
  await env.DB.prepare("DELETE FROM mcp_activity WHERE user_id = ? AND created_at < ?").bind(user.id, cutoff).run();
  const rows = await env.DB.prepare(
    `SELECT a.tool, a.ok, a.summary, a.created_at, t.name AS token_name
       FROM mcp_activity a
       LEFT JOIN mcp_tokens t ON t.id = a.token_id AND t.user_id = a.user_id
      WHERE a.user_id = ?
      ORDER BY a.created_at DESC
      LIMIT 100`
  )
    .bind(user.id)
    .all<{ tool: string; ok: number; summary: string | null; created_at: string; token_name: string | null }>();
  return json({
    items: (rows.results ?? []).map((r) => ({
      tool: r.tool,
      ok: r.ok === 1,
      summary: r.summary,
      tokenName: r.token_name,
      createdAt: r.created_at,
    })),
  });
}
