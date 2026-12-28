import { type Env } from "../dasar/env";

export const daysBetweenIso = (startIso: string, endIso: string) =>
  Math.max(0, Math.round((new Date(endIso).getTime() - new Date(startIso).getTime()) / 86400000));

export const computeDepositResult = (invested: number, ratePercent: number, taxPercent: number, days: number) => {
  const grossInterest = invested * (ratePercent / 100) * (days / 365);
  const taxAmount = grossInterest * (taxPercent / 100);
  const interestOnly = grossInterest - taxAmount;
  return { interestOnly, totalResult: invested + interestOnly };
};

export const findProjectionRowId = async (env: Env, parentId: string, userId: string, parentName: string) => {
  const byRelation = await env.DB.prepare(
    `SELECT id FROM investments WHERE related_investment_id = ? AND user_id = ? AND status = 'Planned' LIMIT 1`
  )
    .bind(parentId, userId)
    .first<{ id: string }>();
  if (byRelation) return byRelation.id;

  const byName = await env.DB.prepare(
    `SELECT id FROM investments WHERE user_id = ? AND status = 'Planned' AND name = ? LIMIT 1`
  )
    .bind(userId, `${parentName} (Hasil Akhir)`)
    .first<{ id: string }>();
  return byName?.id ?? null;
};
