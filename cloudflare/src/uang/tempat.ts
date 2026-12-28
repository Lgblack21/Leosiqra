import { type Env } from "../dasar/env";

export const deletePlacesForTransactions = async (env: Env, userId: string, ids: string[]) => {
  if (!ids.length) return;
  await env.DB.prepare(`DELETE FROM tx_places WHERE user_id = ? AND tx_id IN (${ids.map(() => "?").join(",")})`)
    .bind(userId, ...ids)
    .run()
    .catch((e) => {
      if (!placesTableMissing(e)) console.error("Hapus lokasi transaksi gagal:", e);
    });
};

export const placesTableMissing = (e: unknown) => e instanceof Error && /no such table: tx_places/i.test(e.message);
