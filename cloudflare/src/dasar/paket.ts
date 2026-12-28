export type Tier = "FREE" | "BASIC" | "PRO" | "MAX";
export const PAID_TIERS = ["BASIC", "PRO", "MAX"] as const;
export type PaidTier = (typeof PAID_TIERS)[number];
export const TIER_LABEL: Record<Tier, string> = { FREE: "FREE", BASIC: "Basic", PRO: "PRO", MAX: "MAX" };
export const isPaidTier = (v: unknown): v is PaidTier => PAID_TIERS.includes(v as PaidTier);
export const paketSql = (t = "") => `CASE WHEN json_valid(${t}metadata_json) THEN json_extract(${t}metadata_json, '$.paket') END`;

export const tierOf = (plan: unknown, expiredAt: string | null | undefined, paket: unknown): Tier => {
  const active = !expiredAt || new Date(expiredAt).getTime() > Date.now();
  if (!active) return "FREE";
  if (plan === "PRO") return paket === "MAX" ? "MAX" : "PRO";
  return paket === "BASIC" && expiredAt ? "BASIC" : "FREE";
};

export const limitTier = (plan: unknown, tier: Tier | undefined): Tier => (plan === "PRO" ? (tier === "MAX" ? "MAX" : "PRO") : tier === "BASIC" ? "BASIC" : "FREE");

export const readPaket = (metadataJson: string | null | undefined): unknown => {
  try { return (JSON.parse(metadataJson ?? "{}") as { paket?: unknown } | null)?.paket; } catch { return undefined; }
};
