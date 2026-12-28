import { SHOTS } from "./record.mjs";

export const FITUR_LAMA = { quick: "quick", scan: "scan", voice: "voice", ai: "ai", savings: "savings", budget: "budget", debt: "debt", level: "level", stats: "stats", market: "market", recurring: "recurring", tax: "tax" };
export const fiturDari = (h) => {
  if (h.fitur) return [h.fitur];
  return [...new Set([...(h.shots ?? []).map((s) => SHOTS[s]?.fitur), ...(h.screens ?? []).map((s) => FITUR_LAMA[s])].filter(Boolean))];
};
