import { type Env } from "./env";

const hariLalu = (n: number) => new Date(Date.now() - n * 86400000).toISOString();

export const bersihkanDataLama = async (env: Env) => {
  const tugas: [string, string][] = [
    ["DELETE FROM sessions WHERE expires_at < ?", hariLalu(7)],
    ["DELETE FROM login_otps WHERE created_at < ?", hariLalu(30)],
    ["DELETE FROM login_approvals WHERE created_at < ?", hariLalu(30)],
    ["DELETE FROM password_reset_tokens WHERE created_at < ?", hariLalu(30)],
    ["DELETE FROM mcp_oauth_codes WHERE created_at < ?", hariLalu(7)],
    ["DELETE FROM inbox_items WHERE status <> 'BARU' AND COALESCE(decided_at, created_at) < ?", hariLalu(90)],
  ];
  for (const [sql, batas] of tugas) {
    try {
      await env.DB.prepare(sql).bind(batas).run();
    } catch (error) {
      if (!/no such table/i.test(error instanceof Error ? error.message : "")) console.error("Bersihkan data lama:", error);
    }
  }
};
