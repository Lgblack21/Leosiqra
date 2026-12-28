import { type Env } from "../dasar/env";
import { handleMcpOAuthToken } from "./oauth-token";
import { handleMcpOAuthRegister, oauthError } from "./oauth-klien";
import { handleMcpOAuthAuthorize } from "./oauth-izin";
import { mcpTableMissing } from "./cabut-token";

export async function handleMcpOAuthPublic(request: Request, env: Env, url: URL) {
  try {
    if (url.pathname === "/oauth/token") return await handleMcpOAuthToken(request, env);
    if (url.pathname === "/oauth/register") return await handleMcpOAuthRegister(request, env);
    if (url.pathname === "/oauth/authorize") return await handleMcpOAuthAuthorize(request, env, url);
    return null;
  } catch (error) {
    if (mcpTableMissing(error)) {
      console.error("MCP OAuth: tabel mcp_oauth_*/mcp_refresh_* belum ada (migrasi 0011 belum diterapkan)");
      return oauthError("temporarily_unavailable", "Login AI (OAuth) belum aktif. Pakai token manual dulu.", 503);
    }
    throw error;
  }
}
