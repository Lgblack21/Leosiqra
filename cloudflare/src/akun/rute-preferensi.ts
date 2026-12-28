import { type Env } from "../dasar/env";
import { getCookieValue, json, parseJson } from "../dasar/http";
import { bahasaUser } from "../dasar/bahasa";
import { requireSession } from "./akses";
import {
  readUserPrefs,
  type UserPrefs,
  PREF_GOALS,
  PREF_INPUT_MODES,
  PREF_TIME_RE,
  CATEGORY_EMOJI_RE,
  CATEGORY_COLORS,
  CATEGORY_STYLES_MAX,
  PREF_FEATURES,
  sanitizeFeatures,
  CATEGORY_KINDS,
  type CategoryKindPref,
  AI_MEMORY_KEYS,
  AI_MEMORY_MAX,
  sanitizeAiMemory,
  NOTIFY_KEYS,
  type NotifyPrefs,
  PREF_TEMAS,
  TAGS_MAX,
  sanitizeTagsPref,
  sanitizeCategoryKinds,
} from "./preferensi";
import { sanitizeAvatar } from "./sesi";

const simpanBahasaAkun = async (env: Env, request: Request, userId: string) => {
  if (!getCookieValue(request, "leosiqra_bahasa")) return;
  const b = bahasaUser(request);
  try {
    await env.DB.prepare(
      `UPDATE users SET metadata_json = json_set(CASE WHEN json_valid(metadata_json) THEN metadata_json ELSE '{}' END, '$.prefs.bahasa', ?)
        WHERE id = ? AND COALESCE(CASE WHEN json_valid(metadata_json) THEN json_extract(metadata_json, '$.prefs.bahasa') END, 'id') <> ?`
    )
      .bind(b, userId, b)
      .run();
  } catch (error) {
    console.error("Gagal menyimpan bahasa akun:", error);
  }
};

export async function handleUserPreferences(request: Request, env: Env) {
  const authResult = await requireSession(env, request);
  if (authResult.error) return authResult.error;
  const userId = authResult.session.user.id;
  const current = await readUserPrefs(env, userId);
  if (request.method === "GET") {
    await simpanBahasaAkun(env, request, userId);
    return json({ item: current });
  }

  const payload = await parseJson<{ goals?: unknown; inputMode?: unknown; reminder?: unknown; categoryStyle?: unknown; avatar?: unknown; saveAttachments?: unknown; features?: unknown; categoryKind?: unknown; categoryKindsMerge?: unknown; budgetStartDay?: unknown; tags?: unknown; amountKeypad?: unknown; notify?: unknown; showMascot?: unknown; seasonal?: unknown; aiMemory?: unknown; cuanTarget?: unknown; tema?: unknown }>(request);
  const next: UserPrefs = { ...current, reminder: { ...current.reminder }, categoryStyles: { ...current.categoryStyles }, categoryKinds: { ...current.categoryKinds } };
  if (payload.goals !== undefined) {
    if (!Array.isArray(payload.goals) || payload.goals.length > PREF_GOALS.length || payload.goals.some((g) => !(PREF_GOALS as readonly unknown[]).includes(g))) {
      return json({ error: "Pilihan tujuan tidak valid." }, { status: 400 });
    }
    next.goals = [...new Set(payload.goals as string[])];
  }
  if (payload.inputMode !== undefined) {
    if (payload.inputMode !== null && !(PREF_INPUT_MODES as readonly unknown[]).includes(payload.inputMode)) {
      return json({ error: "Cara mencatat tidak valid." }, { status: 400 });
    }
    next.inputMode = payload.inputMode as string | null;
  }
  if (payload.reminder !== undefined) {
    const r = payload.reminder as { on?: unknown; time?: unknown } | null;
    if (!r || typeof r !== "object" || typeof r.on !== "boolean" || (r.time !== undefined && (typeof r.time !== "string" || !PREF_TIME_RE.test(r.time)))) {
      return json({ error: "Pengingat harus { on: true/false, time: \"HH:00\" atau \"HH:30\" }." }, { status: 400 });
    }
    next.reminder = { on: r.on, time: typeof r.time === "string" ? r.time : current.reminder.time };
  }
  if (payload.categoryStyle !== undefined) {
    const c = payload.categoryStyle as { name?: unknown; emoji?: unknown; color?: unknown; remove?: unknown } | null;
    const name = c && typeof c.name === "string" ? c.name.trim() : "";
    if (!c || typeof c !== "object" || name.length < 1 || name.length > 60) {
      return json({ error: "Nama kategori tidak valid." }, { status: 400 });
    }
    if (c.remove === true) {
      delete next.categoryStyles[name];
    } else {
      if (typeof c.emoji !== "string" || !CATEGORY_EMOJI_RE.test(c.emoji) || typeof c.color !== "string" || !(CATEGORY_COLORS as readonly string[]).includes(c.color)) {
        return json({ error: "Ikon atau warna kategori tidak valid." }, { status: 400 });
      }
      if (!(name in next.categoryStyles) && Object.keys(next.categoryStyles).length >= CATEGORY_STYLES_MAX) {
        return json({ error: "Terlalu banyak kategori berikon." }, { status: 400 });
      }
      next.categoryStyles[name] = { emoji: c.emoji, color: c.color };
    }
  }
  if (payload.avatar !== undefined) {
    const avatar = sanitizeAvatar(payload.avatar);
    if (!avatar) return json({ error: "Pilihan avatar tidak valid." }, { status: 400 });
    next.avatar = avatar;
  }
  if (payload.saveAttachments !== undefined) {
    if (typeof payload.saveAttachments !== "boolean") return json({ error: "Pilihan simpan lampiran tidak valid." }, { status: 400 });
    next.saveAttachments = payload.saveAttachments;
  }
  if (payload.features !== undefined) {
    if (!Array.isArray(payload.features) || payload.features.length > PREF_FEATURES.length || payload.features.some((f) => !(PREF_FEATURES as readonly unknown[]).includes(f))) {
      return json({ error: "Pilihan fitur tidak valid." }, { status: 400 });
    }
    next.features = sanitizeFeatures(payload.features);
  }
  if (payload.categoryKind !== undefined) {
    const k = payload.categoryKind as { name?: unknown; kind?: unknown; remove?: unknown } | null;
    const name = k && typeof k.name === "string" ? k.name.trim() : "";
    if (!k || typeof k !== "object" || name.length < 1 || name.length > 60) return json({ error: "Nama kategori tidak valid." }, { status: 400 });
    if (k.remove === true) delete next.categoryKinds[name];
    else {
      if (!(CATEGORY_KINDS as readonly unknown[]).includes(k.kind)) return json({ error: "Jenis kategori tidak valid." }, { status: 400 });
      if (!(name in next.categoryKinds) && Object.keys(next.categoryKinds).length >= CATEGORY_STYLES_MAX) return json({ error: "Terlalu banyak kategori." }, { status: 400 });
      next.categoryKinds[name] = k.kind as CategoryKindPref;
    }
  }
  if (payload.aiMemory !== undefined) {
    const m = payload.aiMemory as Record<string, unknown> | null;
    if (!m || typeof m !== "object" || Array.isArray(m) || Object.entries(m).some(([k, v]) => !(AI_MEMORY_KEYS as readonly string[]).includes(k) || typeof v !== "string" || v.length > AI_MEMORY_MAX * 2)) {
      return json({ error: `Ingatan asisten tidak valid (maks ${AI_MEMORY_MAX} karakter per kolom).` }, { status: 400 });
    }
    next.aiMemory = sanitizeAiMemory({ ...current.aiMemory, ...m });
  }
  for (const key of ["showMascot", "seasonal"] as const) {
    if (payload[key] === undefined) continue;
    if (typeof payload[key] !== "boolean") return json({ error: "Pilihan tampilan tidak valid." }, { status: 400 });
    next[key] = payload[key] as boolean;
  }
  if (payload.notify !== undefined) {
    const n = payload.notify as Record<string, unknown> | null;
    if (!n || typeof n !== "object" || Array.isArray(n) || Object.entries(n).some(([k, v]) => !(NOTIFY_KEYS as readonly string[]).includes(k) || typeof v !== "boolean")) {
      return json({ error: "Pilihan notifikasi tidak valid." }, { status: 400 });
    }
    next.notify = { ...current.notify, ...(n as Partial<NotifyPrefs>) };
  }
  if (payload.cuanTarget !== undefined) {
    if (!Number.isInteger(payload.cuanTarget) || (payload.cuanTarget as number) < 0 || (payload.cuanTarget as number) > 1e11) return json({ error: "Target cuan tidak valid." }, { status: 400 });
    next.cuanTarget = payload.cuanTarget as number;
  }
  if (payload.tema !== undefined) {
    if (!(PREF_TEMAS as readonly unknown[]).includes(payload.tema)) return json({ error: "Pilihan tema tidak valid." }, { status: 400 });
    next.tema = payload.tema as string;
  }
  if (payload.amountKeypad !== undefined) {
    if (payload.amountKeypad !== "standar" && payload.amountKeypad !== "kalkulator") return json({ error: "Pilihan keyboard nominal tidak valid." }, { status: 400 });
    next.amountKeypad = payload.amountKeypad;
  }
  if (payload.tags !== undefined) {
    const t = payload.tags as { enabled?: unknown; list?: unknown } | null;
    if (!t || typeof t !== "object" || typeof t.enabled !== "boolean" || !Array.isArray(t.list) || t.list.length > TAGS_MAX) {
      return json({ error: `Tag harus { enabled, list } dengan maksimal ${TAGS_MAX} tag.` }, { status: 400 });
    }
    next.tags = sanitizeTagsPref(t);
  }
  if (payload.budgetStartDay !== undefined) {
    if (!Number.isInteger(payload.budgetStartDay) || (payload.budgetStartDay as number) < 1 || (payload.budgetStartDay as number) > 28) {
      return json({ error: "Awal periode harus tanggal 1–28." }, { status: 400 });
    }
    next.budgetStartDay = payload.budgetStartDay as number;
  }
  if (payload.categoryKindsMerge !== undefined) {
    for (const [name, kind] of Object.entries(sanitizeCategoryKinds(payload.categoryKindsMerge))) {
      if (!(name in next.categoryKinds) && Object.keys(next.categoryKinds).length < CATEGORY_STYLES_MAX) next.categoryKinds[name] = kind;
    }
  }
  await env.DB.prepare(
    `UPDATE users
        SET metadata_json = json_set(CASE WHEN json_valid(metadata_json) THEN metadata_json ELSE '{}' END,
              '$.prefs.goals', json(?), '$.prefs.inputMode', ?, '$.prefs.reminder', json(?), '$.prefs.categoryStyles', json(?),
              '$.prefs.avatar', json(?), '$.prefs.saveAttachments', json(?), '$.prefs.features', json(?), '$.prefs.categoryKinds', json(?),
              '$.prefs.budgetStartDay', ?, '$.prefs.tags', json(?), '$.prefs.amountKeypad', ?, '$.prefs.notify', json(?), '$.prefs.showMascot', json(?), '$.prefs.seasonal', json(?), '$.prefs.aiMemory', json(?), '$.prefs.cuanTarget', ?, '$.prefs.tema', ?)
      WHERE id = ?`
  )
    .bind(JSON.stringify(next.goals), next.inputMode, JSON.stringify(next.reminder), JSON.stringify(next.categoryStyles), JSON.stringify(next.avatar), JSON.stringify(next.saveAttachments), JSON.stringify(next.features), JSON.stringify(next.categoryKinds), next.budgetStartDay, JSON.stringify(next.tags), next.amountKeypad, JSON.stringify(next.notify), JSON.stringify(next.showMascot), JSON.stringify(next.seasonal), JSON.stringify(next.aiMemory), next.cuanTarget, next.tema, userId)
    .run();
  return json({ ok: true, item: next });
}
