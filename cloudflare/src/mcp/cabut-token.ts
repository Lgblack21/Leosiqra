import { type Env } from "../dasar/env";
import { nowIso } from "../dasar/umum";

export const mcpTableMissing = (error: unknown) => error instanceof Error && /no such table: mcp_/.test(error.message);

export const revokeMcpRefreshTokens = async (env: Env, userId: string, familyId?: string) => {
  try {
    if (familyId) {
      await env.DB.prepare("UPDATE mcp_refresh_tokens SET revoked_at = ? WHERE user_id = ? AND family_id = ? AND revoked_at IS NULL")
        .bind(nowIso(), userId, familyId)
        .run();
    } else {
      await env.DB.prepare("UPDATE mcp_refresh_tokens SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL").bind(nowIso(), userId).run();
    }
  } catch (error) {
    if (!mcpTableMissing(error)) console.error("Cabut refresh token MCP gagal:", error);
  }
};

export const revokeAllMcpTokens = async (env: Env, userId: string) => {
  try {
    await env.DB.prepare("UPDATE mcp_tokens SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL").bind(nowIso(), userId).run();
  } catch (error) {
    if (!mcpTableMissing(error)) console.error("Cabut token MCP gagal:", error);
  }
  await revokeMcpRefreshTokens(env, userId);
};
