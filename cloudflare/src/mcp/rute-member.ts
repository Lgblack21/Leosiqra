import { ALLOWED_ORIGINS, json } from "../dasar/http";
import { type Env } from "../dasar/env";
import { requireSession } from "../akun/akses";
import { handleListMcpTokens, handleCreateMcpToken, handleRevokeMcpToken, handleListMcpActivity } from "./kelola-token";
import { handleMcpAuthorizeInfo, handleMcpAuthorizeDecision } from "./oauth-izin";
import { mcpTableMissing } from "./cabut-token";

const mcpOriginAllowed = (request: Request) => {
  const origin = request.headers.get("origin");
  return Boolean(origin && ALLOWED_ORIGINS.has(origin));
};

export const MCP_MEMBER_BASE = "/api/member/mcp";

export async function handleMemberMcp(request: Request, env: Env, url: URL) {
  const authResult = await requireSession(env, request);
  if (authResult.error) return authResult.error;
  const user = authResult.session.user;
  const method = request.method;
  if (method !== "GET" && !mcpOriginAllowed(request)) {
    return json({ error: "Permintaan ditolak. Muat ulang halaman lalu coba lagi." }, { status: 403 });
  }
  try {
    const rest = url.pathname.slice(MCP_MEMBER_BASE.length).replace(/^\//, "");
    if (rest === "tokens") {
      if (method === "GET") return await handleListMcpTokens(env, user);
      if (method === "POST") return await handleCreateMcpToken(request, env, user);
      return json({ error: "Method not allowed" }, { status: 405 });
    }
    if (rest.startsWith("tokens/") && method === "DELETE") return await handleRevokeMcpToken(env, user, rest.slice("tokens/".length));
    if (rest === "activity" && method === "GET") return await handleListMcpActivity(env, user);
    if (rest === "authorize") {
      if (method === "GET") return await handleMcpAuthorizeInfo(env, user, url);
      if (method === "POST") return await handleMcpAuthorizeDecision(request, env, user, url);
      return json({ error: "Method not allowed" }, { status: 405 });
    }
    return json({ error: "Not found" }, { status: 404 });
  } catch (error) {
    if (mcpTableMissing(error)) {
      console.error("MCP: tabel mcp_* belum ada (migrasi 0010 belum diterapkan)");
      return json({ error: "Fitur hubungkan AI (MCP) belum aktif. Coba lagi nanti." }, { status: 503 });
    }
    if (error instanceof Error && error.message === "Payload JSON tidak valid.") {
      return json({ error: "Payload JSON tidak valid." }, { status: 400 });
    }
    throw error;
  }
}
