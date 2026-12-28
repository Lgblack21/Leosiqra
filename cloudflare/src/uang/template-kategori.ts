import { type CategoryKindPref, readUserPrefs, CATEGORY_STYLES_MAX } from "../akun/preferensi";
import { type Env } from "../dasar/env";
import { nowIso, generateId } from "../dasar/umum";
import { requireSession } from "../akun/akses";
import { json } from "../dasar/http";

const CATEGORY_TEMPLATE_VERSION = 1;

const CATEGORY_TEMPLATE: { category: string; kind: CategoryKindPref; emoji: string; color: string; subs: string[] }[] = [
  { category: "Makanan & Minuman", kind: "pengeluaran", emoji: "🍜", color: "orange", subs: ["Makan", "Jajan & Kopi", "Belanja Dapur"] },
  { category: "Transportasi", kind: "pengeluaran", emoji: "🛵", color: "indigo", subs: ["Bensin", "Parkir & Tol", "Transportasi Online"] },
  { category: "Tagihan & Utilitas", kind: "pengeluaran", emoji: "💡", color: "amber", subs: ["Listrik", "Air", "Internet & Pulsa"] },
  { category: "Belanja", kind: "pengeluaran", emoji: "🛍️", color: "pink", subs: ["Pakaian", "Elektronik", "Rumah Tangga"] },
  { category: "Hiburan", kind: "pengeluaran", emoji: "🎬", color: "violet", subs: ["Langganan", "Nonton & Musik", "Jalan-jalan"] },
  { category: "Kesehatan", kind: "pengeluaran", emoji: "💊", color: "teal", subs: ["Obat", "Dokter", "Olahraga"] },
  { category: "Tempat Tinggal", kind: "pengeluaran", emoji: "🏠", color: "sky", subs: ["Sewa & Kos", "Cicilan Rumah", "Perawatan Rumah"] },
  { category: "Pendidikan", kind: "pengeluaran", emoji: "📚", color: "blue", subs: ["Sekolah & Kuliah", "Kursus", "Buku"] },
  { category: "Keluarga & Sosial", kind: "pengeluaran", emoji: "🤝", color: "green", subs: ["Kirim ke Keluarga", "Kondangan & Hadiah", "Donasi"] },
  { category: "Perawatan Diri", kind: "pengeluaran", emoji: "💈", color: "purple", subs: ["Salon & Cukur", "Skincare"] },
  { category: "Gaji", kind: "pemasukan", emoji: "💼", color: "green", subs: ["Gaji Bulanan", "Bonus & THR"] },
  { category: "Usaha & Freelance", kind: "pemasukan", emoji: "💻", color: "teal", subs: ["Proyek", "Penjualan"] },
  { category: "Hasil Investasi", kind: "pemasukan", emoji: "📈", color: "violet", subs: ["Dividen", "Bunga"] },
  { category: "Hadiah & Cashback", kind: "pemasukan", emoji: "🎁", color: "pink", subs: ["Hadiah", "Cashback"] },
  { category: "Pemasukan", kind: "pemasukan", emoji: "✨", color: "slate", subs: ["Pendapatan Lain"] },
];

export const applyCategoryTemplate = async (env: Env, userId: string, opts: { addGroups: boolean }) => {
  const prefs = await readUserPrefs(env, userId);
  const { results } = await env.DB.prepare("SELECT DISTINCT category FROM categories WHERE user_id = ?").bind(userId).all<{ category: string }>();
  const owned = new Set((results ?? []).map((r) => r.category.toLowerCase()));
  const now = nowIso();
  const statements: D1PreparedStatement[] = [];
  let addedGroups = 0;
  const styles = { ...prefs.categoryStyles };
  const kinds = { ...prefs.categoryKinds };
  for (const t of CATEGORY_TEMPLATE) {
    const has = owned.has(t.category.toLowerCase());
    if (!has && opts.addGroups) {
      addedGroups++;
      t.subs.forEach((sub, i) => {
        statements.push(
          env.DB.prepare(
            `INSERT INTO categories (id, user_id, category, sub_category, status, sort_order, created_at, updated_at)
             SELECT ?, ?, ?, ?, 'VERIFIED', ?, ?, ?
              WHERE NOT EXISTS (SELECT 1 FROM categories WHERE user_id = ? AND category = ? AND sub_category = ?)`
          ).bind(generateId(), userId, t.category, sub, i, now, now, userId, t.category, sub)
        );
      });
    }
    if (has || opts.addGroups) {
      if (!styles[t.category] && Object.keys(styles).length < CATEGORY_STYLES_MAX) styles[t.category] = { emoji: t.emoji, color: t.color };
      if (!kinds[t.category] && Object.keys(kinds).length < CATEGORY_STYLES_MAX) kinds[t.category] = t.kind;
    }
  }
  statements.push(
    env.DB.prepare(
      `UPDATE users SET metadata_json = json_set(CASE WHEN json_valid(metadata_json) THEN metadata_json ELSE '{}' END,
              '$.prefs.categoryStyles', json(?), '$.prefs.categoryKinds', json(?), '$.prefs.categoryTemplate', ?)
        WHERE id = ?`
    ).bind(JSON.stringify(styles), JSON.stringify(kinds), CATEGORY_TEMPLATE_VERSION, userId)
  );
  await env.DB.batch(statements);
  return { addedGroups };
};

export async function handleCategoryTemplateSync(request: Request, env: Env) {
  const authResult = await requireSession(env, request);
  if (authResult.error) return authResult.error;
  const userId = authResult.session.user.id;
  const claim = await env.DB.prepare(
    `UPDATE users SET metadata_json = json_set(CASE WHEN json_valid(metadata_json) THEN metadata_json ELSE '{}' END, '$.prefs.categoryTemplate', ?)
      WHERE id = ? AND COALESCE(currency_initialized, 0) = 1
        AND COALESCE(CASE WHEN json_valid(metadata_json) THEN json_extract(metadata_json, '$.prefs.categoryTemplate') END, 0) < ?`
  )
    .bind(CATEGORY_TEMPLATE_VERSION, userId, CATEGORY_TEMPLATE_VERSION)
    .run();
  if (!claim.meta.changes) return json({ ok: true, applied: false });
  try {
    const out = await applyCategoryTemplate(env, userId, { addGroups: true });
    return json({ ok: true, applied: true, ...out });
  } catch (error) {
    await env.DB.prepare(`UPDATE users SET metadata_json = json_remove(metadata_json, '$.prefs.categoryTemplate') WHERE id = ? AND json_valid(metadata_json)`)
      .bind(userId)
      .run()
      .catch(() => undefined);
    console.error("Sinkron template kategori gagal:", error instanceof Error ? error.message : error);
    return json({ error: "Gagal menyiapkan kategori. Coba lagi nanti." }, { status: 500 });
  }
}
