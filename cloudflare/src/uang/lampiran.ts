import { type Env } from "../dasar/env";

export const attachmentTableMissing = (error: unknown) => error instanceof Error && /no such table: transaction_attachments/.test(error.message);

export const deleteAttachmentRows = async (env: Env, rows: { id: string; r2_key: string }[]) => {
  if (!rows.length) return;
  if (env.FILES_BUCKET) await env.FILES_BUCKET.delete(rows.map((r) => r.r2_key));
  await env.DB.batch(rows.map((r) => env.DB.prepare("DELETE FROM transaction_attachments WHERE id = ?").bind(r.id)));
};

export const deleteAttachmentsForTransactions = async (env: Env, userId: string, transactionIds: string[]) => {
  try {
    if (!transactionIds.length) return;
    const rows = await env.DB.prepare(
      `SELECT id, r2_key FROM transaction_attachments WHERE user_id = ? AND transaction_id IN (${transactionIds.map(() => "?").join(",")})`
    )
      .bind(userId, ...transactionIds)
      .all<{ id: string; r2_key: string }>();
    await deleteAttachmentRows(env, rows.results ?? []);
  } catch (error) {
    if (!attachmentTableMissing(error)) console.error("Hapus lampiran gagal:", error instanceof Error ? error.message : error);
  }
};
