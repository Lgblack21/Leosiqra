import { type Tier, limitTier } from "../dasar/paket";
import { json } from "../dasar/http";
import { type Env } from "../dasar/env";
import { generateId, nowIso, todayWIB } from "../dasar/umum";

export type SwRole = "owner" | "editor" | "viewer";
export type SwWalletAccess = { id: string; name: string; currency: string; owner_id: string; archived_at: string | null; role: SwRole };

export const SW_LIMITS: Record<Tier, { wallets: number; members: number }> = {
  FREE: { wallets: 1, members: 3 },
  BASIC: { wallets: 2, members: 5 },
  PRO: { wallets: 5, members: 10 },
  MAX: { wallets: 15, members: 25 },
};

export const SW_ROLE_RANK: Record<SwRole, number> = { viewer: 1, editor: 2, owner: 3 };
export const SW_ID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const SW_MAX_AMOUNT = 1_000_000_000_000;
export const swLimitsFor = (plan: string | null | undefined, tier: Tier | undefined) => SW_LIMITS[limitTier(plan, tier)];

export const swCleanText = (value: unknown, max: number) =>
  typeof value === "string" ? value.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, max) : "";

export const swDisplayName = (name: string | null | undefined) => swCleanText(name, 60) || "Anggota";

export const swParseAmount = (value: unknown): number | null => {
  const n = typeof value === "string" ? (/^\d{1,13}$/.test(value) ? Number(value) : NaN) : value;
  if (typeof n !== "number" || !Number.isSafeInteger(n) || n <= 0 || n > SW_MAX_AMOUNT) return null;
  return n;
};

export const swForbidden = (message: string) => json({ error: message }, { status: 403 });

export const swActivity = (env: Env, walletId: string, actorId: string, action: string, targetId: string | null) =>
  env.DB.prepare("INSERT INTO sw_activity (id, wallet_id, actor_id, action, target_id, created_at) VALUES (?, ?, ?, ?, ?, ?)").bind(
    generateId(),
    walletId,
    actorId,
    action,
    targetId,
    nowIso()
  );

export const swNotifyMembers = async (env: Env, walletId: string) => {
  try {
    const { results } = await env.DB.prepare("SELECT user_id FROM sw_members WHERE wallet_id = ?").bind(walletId).all<{ user_id: string }>();
    await Promise.all(
      (results ?? []).map(async ({ user_id }) => {
        try {
          const room = env.REALTIME_ROOM.get(env.REALTIME_ROOM.idFromName(`member:${user_id}`));
          await room.fetch("https://realtime.internal/publish", {
            method: "POST",
            body: JSON.stringify({ event: "shared_wallet.changed", payload: { walletId } }),
          });
        } catch {
        }
      })
    );
  } catch (error) {
    console.error("Dompet bersama: gagal notifikasi realtime", error);
  }
};

export const swCurrentMonth = () => todayWIB().slice(0, 7);
