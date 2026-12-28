import { type Env } from "../dasar/env";
import { sanitizeKerja, type FitKerja } from "../../../src/lib/olahraga/program";

export const readFitKerja = async (env: Env, userId: string) => {
  const row = await env.DB.prepare("SELECT CASE WHEN json_valid(metadata_json) THEN json_extract(metadata_json, '$.fitKerja') END AS k FROM users WHERE id = ?")
    .bind(userId).first<{ k: string | null }>();
  try { return sanitizeKerja(row?.k ? JSON.parse(row.k) : null); } catch { return sanitizeKerja(null); }
};

export const writeFitKerja = (env: Env, userId: string, k: FitKerja) =>
  env.DB.prepare("UPDATE users SET metadata_json = json_set(CASE WHEN json_valid(metadata_json) THEN metadata_json ELSE '{}' END, '$.fitKerja', json(?)) WHERE id = ?")
    .bind(JSON.stringify(k), userId).run();
