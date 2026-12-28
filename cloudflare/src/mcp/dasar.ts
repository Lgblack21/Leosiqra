import { type Env } from "../dasar/env";

export const MCP_TOKEN_PREFIX = "lsq_mcp_";
export type McpAuth = { tokenId: string; userId: string; scopes: Set<string>; plan: "FREE" | "PRO" };
export class McpToolError extends Error {}

export const mcpCleanText = (value: unknown, max: number) =>
  typeof value === "string" ? value.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, max) : "";

export type McpToolDef = {
  name: string;
  title: string;
  description: string;
  write: boolean;
  pro?: boolean;
  inputSchema: Record<string, unknown>;
  run: (env: Env, auth: McpAuth, args: Record<string, unknown>) => Promise<{ data: unknown; summary: string }>;
};
