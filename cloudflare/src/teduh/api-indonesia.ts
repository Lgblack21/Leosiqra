import { type Env } from "../dasar/env";

export async function apiIndonesia(env: Env, path: string) {
  const res = await fetch(`https://use.apiindonesia.id/api/v1${path}`, {
    headers: { "x-api-key": env.APIINDONESIA_KEY!, accept: "application/json" },
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw new Error(`API Indonesia ${path} ${res.status}`);
  return (await res.json()) as { data?: unknown; meta?: unknown };
}
