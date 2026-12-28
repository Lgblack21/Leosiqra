import { type AvatarPrefs, sanitizeAvatar } from "./sesi";
import { sanitizeTagName } from "../uang/catat";
import { type Env } from "../dasar/env";

export const PREF_GOALS = ["arus_uang", "budget", "nabung", "hutang", "pajak", "aset"] as const;
export const PREF_INPUT_MODES = ["ketik", "suara", "foto"] as const;
export const PREF_FEATURES = ["ai", "kartu", "tabungan", "hutang", "investasi", "transfer", "rutin", "dompet_bersama", "pasar", "tahunan", "pajak", "impor", "kotak_masuk", "jejak", "langganan", "ladang", "usahaku", "fokus", "cerita", "makan", "sehat", "olahraga", "stiker", "kanvas", "cek", "peta", "teduh"] as const;
export const PREF_TIME_RE = /^([01]\d|2[0-3]):(00|30)$/;
export const CATEGORY_COLORS = ["blue", "sky", "indigo", "teal", "green", "amber", "orange", "red", "pink", "purple", "violet", "slate"] as const;
export const CATEGORY_STYLES_MAX = 200;
export const CATEGORY_EMOJI_RE = /^[^\x00-\x7F]{1,16}$/u;
type CategoryStyle = { emoji: string; color: string };
export const CATEGORY_KINDS = ["pengeluaran", "pemasukan"] as const;
export type CategoryKindPref = (typeof CATEGORY_KINDS)[number];

export const sanitizeCategoryKinds = (raw: unknown): Record<string, CategoryKindPref> => {
  const out: Record<string, CategoryKindPref> = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
  for (const [key, value] of Object.entries(raw as Record<string, unknown>).slice(0, CATEGORY_STYLES_MAX)) {
    if (key.length < 1 || key.length > 60 || !(CATEGORY_KINDS as readonly unknown[]).includes(value)) continue;
    out[key] = value as CategoryKindPref;
  }
  return out;
};

export type UserPrefs = {
  goals: string[];
  inputMode: string | null;
  reminder: { on: boolean; time: string };
  categoryStyles: Record<string, CategoryStyle>;
  avatar: AvatarPrefs | null;
  saveAttachments: boolean;
  features: string[] | null;
  categoryKinds: Record<string, CategoryKindPref>;
  budgetStartDay: number;
  tags: { enabled: boolean; list: { name: string; color: string }[] };
  amountKeypad: "standar" | "kalkulator";
  notify: NotifyPrefs;
  showMascot: boolean;
  seasonal: boolean;
  aiMemory: AiMemory;
  cuanTarget: number;
  tema: string | null;
};

export const PREF_TEMAS = ["bawaan", "imut", "ninja", "samudra", "batik", "angkasa", "singa", "kucing", "anjing", "astronot"] as const;
export const AI_MEMORY_KEYS = ["style", "learned", "about"] as const;
export const AI_MEMORY_MAX = 600;
export type AiMemory = Record<(typeof AI_MEMORY_KEYS)[number], string>;

const cleanAiMemoryText = (v: unknown) =>
  typeof v === "string" ? v.replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, "").replace(/\n{3,}/g, "\n\n").trim().slice(0, AI_MEMORY_MAX) : "";

export const sanitizeAiMemory = (raw: unknown): AiMemory => {
  const r = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  return Object.fromEntries(AI_MEMORY_KEYS.map((k) => [k, cleanAiMemoryText(r[k])])) as AiMemory;
};

export const NOTIFY_KEYS = ["reminders", "summary", "weekly", "monthly", "budget", "bills", "warranty", "subscriptions", "collectibles", "loans"] as const;
export type NotifyPrefs = Record<(typeof NOTIFY_KEYS)[number], boolean>;

const sanitizeNotify = (raw: unknown): NotifyPrefs => {
  const r = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  return Object.fromEntries(NOTIFY_KEYS.map((k) => [k, r[k] !== false])) as NotifyPrefs;
};

const DEFAULT_PREFS: UserPrefs = { goals: [], inputMode: null, reminder: { on: false, time: "20:00" }, categoryStyles: {}, avatar: null, saveAttachments: true, features: null, categoryKinds: {}, budgetStartDay: 1, tags: { enabled: false, list: [] }, amountKeypad: "standar", notify: sanitizeNotify(null), showMascot: true, seasonal: true, aiMemory: sanitizeAiMemory(null), cuanTarget: 0, tema: null };
export const TAGS_MAX = 40;

export const sanitizeTagsPref = (raw: unknown): UserPrefs["tags"] => {
  const r = raw && typeof raw === "object" ? (raw as { enabled?: unknown; list?: unknown }) : {};
  const list: { name: string; color: string }[] = [];
  for (const item of Array.isArray(r.list) ? r.list : []) {
    const it = item as { name?: unknown; color?: unknown } | null;
    const name = sanitizeTagName(it?.name);
    if (!name || list.some((x) => x.name.toLowerCase() === name.toLowerCase())) continue;
    const color = typeof it?.color === "string" && (CATEGORY_COLORS as readonly string[]).includes(it.color) ? it.color : "slate";
    list.push({ name, color });
    if (list.length >= TAGS_MAX) break;
  }
  return { enabled: r.enabled === true, list };
};

const sanitizeCuanTarget = (raw: unknown) => (Number.isInteger(raw) && (raw as number) >= 0 && (raw as number) <= 1e11 ? (raw as number) : 0);
const sanitizeBudgetStartDay = (raw: unknown) => (Number.isInteger(raw) && (raw as number) >= 1 && (raw as number) <= 28 ? (raw as number) : 1);

export const sanitizeFeatures = (raw: unknown): string[] | null =>
  Array.isArray(raw) ? [...new Set(raw.filter((f): f is string => (PREF_FEATURES as readonly unknown[]).includes(f)))] : null;

const sanitizeCategoryStyles = (raw: unknown): Record<string, CategoryStyle> => {
  const out: Record<string, CategoryStyle> = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
  for (const [key, value] of Object.entries(raw as Record<string, unknown>).slice(0, CATEGORY_STYLES_MAX)) {
    const v = value as { emoji?: unknown; color?: unknown } | null;
    if (key.length < 1 || key.length > 60 || !v || typeof v !== "object") continue;
    if (typeof v.emoji !== "string" || !CATEGORY_EMOJI_RE.test(v.emoji)) continue;
    if (typeof v.color !== "string" || !(CATEGORY_COLORS as readonly string[]).includes(v.color)) continue;
    out[key] = { emoji: v.emoji, color: v.color };
  }
  return out;
};

export const readUserPrefs = async (env: Env, userId: string): Promise<UserPrefs> => {
  const row = await env.DB.prepare(
    `SELECT CASE WHEN json_valid(metadata_json) THEN json_extract(metadata_json, '$.prefs') END AS v FROM users WHERE id = ?`
  )
    .bind(userId)
    .first<{ v: string | null }>();
  let raw: Partial<UserPrefs> = {};
  try {
    raw = row?.v ? (JSON.parse(row.v) as Partial<UserPrefs>) : {};
  } catch {
    raw = {};
  }
  return {
    goals: Array.isArray(raw.goals) ? raw.goals.filter((g) => (PREF_GOALS as readonly string[]).includes(g)) : [],
    inputMode: typeof raw.inputMode === "string" && (PREF_INPUT_MODES as readonly string[]).includes(raw.inputMode) ? raw.inputMode : null,
    reminder: {
      on: raw.reminder?.on === true,
      time: typeof raw.reminder?.time === "string" && PREF_TIME_RE.test(raw.reminder.time) ? raw.reminder.time : DEFAULT_PREFS.reminder.time,
    },
    categoryStyles: sanitizeCategoryStyles(raw.categoryStyles),
    avatar: sanitizeAvatar(raw.avatar),
    saveAttachments: raw.saveAttachments !== false,
    features: sanitizeFeatures(raw.features),
    categoryKinds: sanitizeCategoryKinds(raw.categoryKinds),
    budgetStartDay: sanitizeBudgetStartDay(raw.budgetStartDay),
    tags: sanitizeTagsPref(raw.tags),
    amountKeypad: raw.amountKeypad === "kalkulator" ? "kalkulator" : "standar",
    notify: sanitizeNotify(raw.notify),
    showMascot: raw.showMascot !== false,
    seasonal: raw.seasonal !== false,
    aiMemory: sanitizeAiMemory(raw.aiMemory),
    cuanTarget: sanitizeCuanTarget(raw.cuanTarget),
    tema: (PREF_TEMAS as readonly unknown[]).includes(raw.tema) ? (raw.tema as string) : null,
  };
};
