import { json, clientIpOf } from "../dasar/http";
import { type Env } from "../dasar/env";
import { checkRateLimit } from "../dasar/batas";
import { mcpCleanText } from "./dasar";
import { toBase64Url, sha256Hex } from "../dasar/kripto";
import { mcpRandomSecret } from "./rahasia";
import { nowIso } from "../dasar/umum";

const MCP_CLIENT_ID_RE = /^mcpc_[A-Za-z0-9_-]{22}$/;
const MCP_OAUTH_AUTH_METHODS = ["none", "client_secret_post", "client_secret_basic"] as const;

export type McpOAuthClient = {
  client_id: string;
  client_name: string;
  redirect_uris: string;
  auth_method: (typeof MCP_OAUTH_AUTH_METHODS)[number];
  secret_hash: string | null;
};

export const MCP_PUBLIC_CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET,POST,OPTIONS",
  "access-control-allow-headers": "content-type, authorization, mcp-protocol-version",
};

export const isMcpPublicOAuthPath = (pathname: string) =>
  pathname === "/oauth/token" || pathname === "/oauth/register" || pathname.startsWith("/.well-known/oauth-");

export const oauthJson = (data: unknown, status = 200) =>
  json(data, { status, headers: { "cache-control": "no-store", pragma: "no-cache", ...MCP_PUBLIC_CORS } });

export const oauthError = (error: string, description: string, status = 400) =>
  oauthJson({ error, error_description: description }, status);

export const mcpRedirectHost = (uri: string) => {
  try {
    return new URL(uri).host;
  } catch {
    return "";
  }
};

const mcpValidRedirectUri = (value: unknown): value is string => {
  if (typeof value !== "string" || value.length > 500) return false;
  let u: URL;
  try {
    u = new URL(value);
  } catch {
    return false;
  }
  if (u.hash || u.username || u.password) return false;
  if (u.protocol === "https:") return true;
  return u.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(u.hostname);
};

export const mcpResourceAllowed = (resource: string | null, origin: string) =>
  !resource || [`${origin}/mcp`, `${origin}/mcp/`, origin, `${origin}/`].includes(resource);

export const loadMcpOAuthClient = async (env: Env, clientId: string | null) => {
  if (!clientId || !MCP_CLIENT_ID_RE.test(clientId)) return null;
  return env.DB.prepare("SELECT client_id, client_name, redirect_uris, auth_method, secret_hash FROM mcp_oauth_clients WHERE client_id = ?")
    .bind(clientId)
    .first<McpOAuthClient>();
};

export const handleMcpProtectedResourceMetadata = (url: URL) =>
  oauthJson({
    resource: `${url.origin}/mcp`,
    authorization_servers: [url.origin],
    scopes_supported: ["read", "write"],
    bearer_methods_supported: ["header"],
    resource_name: "Leosiqra",
    resource_documentation: `${url.origin}/panduan`,
  });

export const handleMcpAuthServerMetadata = (url: URL) =>
  oauthJson({
    issuer: url.origin,
    authorization_endpoint: `${url.origin}/oauth/authorize`,
    token_endpoint: `${url.origin}/oauth/token`,
    registration_endpoint: `${url.origin}/oauth/register`,
    response_types_supported: ["code"],
    response_modes_supported: ["query"],
    grant_types_supported: ["authorization_code", "refresh_token"],
    code_challenge_methods_supported: ["S256"],
    token_endpoint_auth_methods_supported: [...MCP_OAUTH_AUTH_METHODS],
    scopes_supported: ["read", "write"],
    authorization_response_iss_parameter_supported: true,
  });

export async function handleMcpOAuthRegister(request: Request, env: Env) {
  if (request.method !== "POST") return oauthError("invalid_request", "Method not allowed", 405);
  if (!(await checkRateLimit(env, [`mcp-register:ip:${clientIpOf(request)}`]))) {
    return oauthError("slow_down", "Terlalu banyak pendaftaran klien. Coba lagi sebentar.", 429);
  }
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return oauthError("invalid_client_metadata", "Body harus JSON.");
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) return oauthError("invalid_client_metadata", "Body harus objek JSON.");
  const uris = body.redirect_uris;
  if (!Array.isArray(uris) || uris.length < 1 || uris.length > 5 || !uris.every(mcpValidRedirectUri)) {
    return oauthError("invalid_redirect_uri", "redirect_uris wajib 1–5 URL https (atau http loopback untuk klien lokal), tanpa fragment.");
  }
  const method = body.token_endpoint_auth_method ?? "client_secret_basic";
  if (!MCP_OAUTH_AUTH_METHODS.includes(method as McpOAuthClient["auth_method"])) {
    return oauthError("invalid_client_metadata", "token_endpoint_auth_method tidak didukung.");
  }
  const authMethod = method as McpOAuthClient["auth_method"];
  if (body.grant_types !== undefined && (!Array.isArray(body.grant_types) || !body.grant_types.includes("authorization_code"))) {
    return oauthError("invalid_client_metadata", "grant_types harus memuat authorization_code.");
  }
  if (body.response_types !== undefined && (!Array.isArray(body.response_types) || !body.response_types.includes("code"))) {
    return oauthError("invalid_client_metadata", "response_types harus memuat code.");
  }
  const clientName = mcpCleanText(body.client_name, 60) || "Aplikasi AI";
  const clientId = `mcpc_${toBase64Url(crypto.getRandomValues(new Uint8Array(16)).buffer as ArrayBuffer)}`;
  const secret = authMethod === "none" ? null : mcpRandomSecret("lsq_mcs_");
  const createdAt = nowIso();
  await env.DB.prepare(
    "INSERT INTO mcp_oauth_clients (client_id, client_name, redirect_uris, auth_method, secret_hash, created_at) VALUES (?, ?, ?, ?, ?, ?)"
  )
    .bind(clientId, clientName, JSON.stringify(uris), authMethod, secret ? await sha256Hex(secret) : null, createdAt)
    .run();
  return oauthJson(
    {
      client_id: clientId,
      ...(secret ? { client_secret: secret, client_secret_expires_at: 0 } : {}),
      client_id_issued_at: Math.floor(Date.parse(createdAt) / 1000),
      client_name: clientName,
      redirect_uris: uris,
      grant_types: ["authorization_code", "refresh_token"],
      response_types: ["code"],
      token_endpoint_auth_method: authMethod,
      scope: "read write",
    },
    201
  );
}
