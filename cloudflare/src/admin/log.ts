import { type Env } from "../dasar/env";
import { generateId } from "../dasar/umum";

export async function insertAdminLog(
  env: Env,
  adminEmail: string,
  action: string,
  target: string,
  note: string,
  color: string
) {
  const logTimestamp = new Date().toISOString();
  await env.DB.prepare(
    "INSERT INTO admin_logs (id, admin_email, action, target, note, color, timestamp, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
  )
    .bind(generateId(), adminEmail, action, target, note, color, logTimestamp, logTimestamp)
    .run();
}
