// Persetujuan khusus (AI, data kesehatan) dan versi Syarat & Ketentuan yang disetujui.
// Disimpan di users.metadata_json:
//   $.persetujuan.ai / $.persetujuan.kesehatan = { v, setuju, pada }
//   $.persetujuan.ketentuan = { v, pada }
//   $.persetujuan.riwayat = [{ jenis, v, setuju, pada }, ...] (bukti, 40 terakhir)
import { JENIS_IZIN, KODE_BUTUH_IZIN, VERSI_IZIN, VERSI_KETENTUAN, type CatatanIzin, type JenisIzin, type StatusIzin } from "../../src/lib/persetujuan";

const MAKS_RIWAYAT = 40;

type Tersimpan = Partial<Record<JenisIzin, CatatanIzin>> & { riwayat?: unknown[]; ketentuan?: { v: string; pada: string } };

const bacaTersimpan = async (db: D1Database, userId: string): Promise<Tersimpan> => {
  const r = await db
    .prepare("SELECT CASE WHEN json_valid(metadata_json) THEN json_extract(metadata_json, '$.persetujuan') END AS p FROM users WHERE id = ?")
    .bind(userId)
    .first<{ p: string | null }>();
  try {
    const p = r?.p ? (JSON.parse(r.p) as unknown) : null;
    return p && typeof p === "object" ? (p as Tersimpan) : {};
  } catch {
    return {};
  }
};

const berlaku = (c: CatatanIzin | undefined, jenis: JenisIzin) => c?.setuju === true && c.v >= VERSI_IZIN[jenis];

export const statusIzin = async (db: D1Database, userId: string): Promise<StatusIzin> => {
  const t = await bacaTersimpan(db, userId);
  return Object.fromEntries(JENIS_IZIN.map((j) => [j, { setuju: berlaku(t[j], j), pada: t[j]?.pada ?? null }])) as StatusIzin;
};

/** Izin pertama yang belum ada, atau null kalau semuanya sudah diberikan. */
export const izinKurang = async (db: D1Database, userId: string, perlu: JenisIzin[]): Promise<JenisIzin | null> => {
  if (!perlu.length) return null;
  const t = await bacaTersimpan(db, userId);
  return perlu.find((j) => !berlaku(t[j], j)) ?? null;
};

export const jawabanButuhIzin = (jenis: JenisIzin) => ({
  error:
    jenis === "ai"
      ? "Fitur AI butuh izinmu dulu. Buka Pengaturan, lalu Privasi & keamanan, dan nyalakan Pemrosesan AI."
      : "Fitur kesehatan butuh izinmu dulu. Buka Pengaturan, lalu Privasi & keamanan, dan nyalakan Data kesehatan.",
  code: KODE_BUTUH_IZIN,
  izin: jenis,
});

export const catatIzin = async (db: D1Database, userId: string, jenis: JenisIzin, setuju: boolean) => {
  const catatan: CatatanIzin = { v: VERSI_IZIN[jenis], setuju, pada: new Date().toISOString() };
  const lama = (await bacaTersimpan(db, userId)).riwayat;
  const riwayat = [...(Array.isArray(lama) ? lama : []), { jenis, ...catatan }].slice(-MAKS_RIWAYAT);
  await db
    .prepare(
      `UPDATE users SET metadata_json = json_set(CASE WHEN json_valid(metadata_json) THEN metadata_json ELSE '{}' END,
              '$.persetujuan.${jenis}', json(?), '$.persetujuan.riwayat', json(?)) WHERE id = ?`
    )
    .bind(JSON.stringify(catatan), JSON.stringify(riwayat), userId)
    .run();
};

/** metadata_json awal akun baru: versi ketentuan yang tampil saat mendaftar. */
export const metadataDaftar = () => JSON.stringify({ persetujuan: { ketentuan: { v: VERSI_KETENTUAN, pada: new Date().toISOString() } } });
