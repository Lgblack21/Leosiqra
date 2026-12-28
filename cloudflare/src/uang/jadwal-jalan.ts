import { type Env } from "../dasar/env";
import { todayWIB, nowIso, generateId } from "../dasar/umum";
import { sendWebPushToUser, formatCurrencyForPush } from "../notifikasi/push";
import { resolveIdrAmount } from "./kurs";

type RecurringRow = {
  id: string;
  user_id: string;
  name: string;
  type: string;
  category: string;
  account_id: string | null;
  amount: number;
  interval: string;
  next_date: string;
  note: string | null;
};

const advanceNextDate = (dateStr: string, interval: string): string => {
  const d = new Date(dateStr);
  switch (interval) {
    case "Harian":
      d.setUTCDate(d.getUTCDate() + 1);
      break;
    case "Mingguan":
      d.setUTCDate(d.getUTCDate() + 7);
      break;
    case "Dua Mingguan":
      d.setUTCDate(d.getUTCDate() + 14);
      break;
    case "Tahunan":
      d.setUTCFullYear(d.getUTCFullYear() + 1);
      break;
    case "Bulanan":
    case "Dua Bulanan":
    case "Tiga Bulanan":
    default: {
      const months = interval === "Dua Bulanan" ? 2 : interval === "Tiga Bulanan" ? 3 : 1;
      const day = d.getUTCDate();
      d.setUTCDate(1);
      d.setUTCMonth(d.getUTCMonth() + months);
      const daysInNewMonth = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
      d.setUTCDate(Math.min(day, daysInNewMonth));
      break;
    }
  }
  return d.toISOString();
};

const RECURRING_CATCHUP_DAYS = 3;

const dayDiff = (fromDay: string, toDay: string) =>
  Math.round((Date.parse(`${toDay}T00:00:00Z`) - Date.parse(`${fromDay}T00:00:00Z`)) / 86_400_000);

export const processDueRecurringTransactions = async (env: Env) => {
  const todayStr = todayWIB();
  const { results } = await env.DB.prepare(
    `SELECT id, user_id, name, type, category, account_id, amount, interval, next_date, note
       FROM recurring
      WHERE status = 'ACTIVE' AND amount > 0 AND substr(next_date, 1, 10) <= ?`
  )
    .bind(todayStr)
    .all<RecurringRow>();

  for (const row of results ?? []) {
    try {
      const normalizedType = row.type?.toLowerCase();

      if (normalizedType !== "tabungan" && normalizedType !== "pemasukan" && normalizedType !== "pengeluaran") {
        await env.DB.prepare("UPDATE recurring SET status = 'PAUSED', updated_at = ? WHERE id = ?")
          .bind(nowIso(), row.id)
          .run();
        console.error(`Recurring ${row.id} punya type tidak didukung ("${row.type}") — dijeda otomatis.`);
        continue;
      }

      let nextDate = row.next_date;

      if (dayDiff(nextDate.slice(0, 10), todayStr) > RECURRING_CATCHUP_DAYS) {
        let target = nextDate;
        let skipped = 0;
        while (dayDiff(target.slice(0, 10), todayStr) > RECURRING_CATCHUP_DAYS && skipped < 5000) {
          target = advanceNextDate(target, row.interval);
          skipped += 1;
        }
        const skip = await env.DB.prepare(
          "UPDATE recurring SET next_date = ?, updated_at = ? WHERE id = ? AND next_date = ? AND status = 'ACTIVE'"
        )
          .bind(target, nowIso(), row.id, nextDate)
          .run();
        if (!skip.meta.changes) continue;
        console.warn(`Recurring ${row.id}: ${skipped} jadwal terlewat dilompati (${nextDate.slice(0, 10)} -> ${target.slice(0, 10)}).`);
        try {
          await sendWebPushToUser(
            env,
            row.user_id,
            "Jadwal Berulang Terlewat",
            `${row.name}: ${skipped} jadwal yang sudah lewat tidak dicatat otomatis supaya saldo tidak dobel. Cek & catat manual kalau perlu. Jadwal berikutnya ${target.slice(0, 10)}.`,
            "/recurring"
          );
        } catch (error) {
          console.error(`Notifikasi lompat recurring ${row.id} gagal:`, error);
        }
        nextDate = target;
      }

      let guard = 0;
      while (nextDate.slice(0, 10) <= todayStr && guard < RECURRING_CATCHUP_DAYS + 2) {
        guard += 1;
        const executed = await executeRecurringOccurrence(env, { ...row, next_date: nextDate }, nextDate.slice(0, 10));
        if (!executed) break;
        nextDate = advanceNextDate(nextDate, row.interval);
      }
    } catch (error) {
      console.error(`Gagal eksekusi recurring ${row.id}:`, error);
      continue;
    }
  }
};

const executeRecurringOccurrence = async (env: Env, row: RecurringRow, occurrenceDay: string): Promise<boolean> => {
  const normalizedType = row.type?.toLowerCase();
  let currency = "IDR";
  if (row.account_id) {
    const acc = await env.DB.prepare("SELECT currency FROM accounts WHERE id = ? AND user_id = ?")
      .bind(row.account_id, row.user_id)
      .first<{ currency: string }>();
    currency = acc?.currency || "IDR";
  }
  const amountIdr = await resolveIdrAmount(currency, row.amount, undefined);
  const now = nowIso();

  const claimToken = `${now}#${generateId()}`;
  const claimed = "EXISTS (SELECT 1 FROM recurring WHERE id = ? AND updated_at = ?)";
  const statements: D1PreparedStatement[] = [
    env.DB.prepare(
      "UPDATE recurring SET next_date = ?, updated_at = ? WHERE id = ? AND next_date = ? AND status = 'ACTIVE'"
    ).bind(advanceNextDate(row.next_date, row.interval), claimToken, row.id, row.next_date),
  ];

  const txId = generateId();
  let pushTitle: string;
  let pushBody: string;
  let pushUrl: string;
  if (normalizedType === "tabungan") {
    const displayDate = new Date(`${occurrenceDay}T00:00:00Z`).toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
    const savingId = generateId();
    statements.push(
      env.DB.prepare(
        `INSERT INTO savings (
           id, user_id, description, amount, amount_idr, currency, category, sub_category,
           from_account, to_goal, transaction_type, date, display_date, created_at, updated_at
         ) SELECT ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?, 'Setoran', ?, ?, ?, ? WHERE ${claimed}`
      ).bind(
        savingId, row.user_id, row.note || `Setoran otomatis: ${row.name}`, row.amount, amountIdr, currency,
        row.category, row.account_id ?? "", row.category, occurrenceDay, displayDate, now, now,
        row.id, claimToken
      )
    );
    if (row.account_id) {
      statements.push(
        env.DB.prepare(`UPDATE accounts SET balance = balance - ? WHERE id = ? AND user_id = ? AND ${claimed}`)
          .bind(row.amount, row.account_id, row.user_id, row.id, claimToken)
      );
    }
    pushTitle = "Setoran Tabungan Otomatis";
    pushBody = `${row.name} (${row.category}) - ${formatCurrencyForPush(row.amount, currency)} berhasil disetor otomatis ke tabungan.`;
    pushUrl = "/tabungan";
  } else {
    const txType = normalizedType;
    statements.push(
      env.DB.prepare(
        `INSERT INTO transactions (
           id, user_id, type, amount, amount_idr, category, currency, account_id,
           date, display_date, note, status, related_id, related_type, created_at, updated_at
         ) SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'VERIFIED', ?, 'recurring', ?, ? WHERE ${claimed}`
      ).bind(
        txId, row.user_id, txType, row.amount, amountIdr, row.category, currency, row.account_id,
        occurrenceDay, occurrenceDay, row.note || `Otomatis dari Recurring: ${row.name}`, row.id, now, now,
        row.id, claimToken
      )
    );
    if (row.account_id) {
      statements.push(
        env.DB.prepare(`UPDATE accounts SET balance = balance + ? WHERE id = ? AND user_id = ? AND ${claimed}`)
          .bind(txType === "pemasukan" ? row.amount : -row.amount, row.account_id, row.user_id, row.id, claimToken)
      );
    }
    pushTitle = "Transaksi Berulang Tercatat";
    pushBody = `${row.name} (${row.category}) - ${formatCurrencyForPush(row.amount, currency)} sudah tercatat otomatis.`;
    pushUrl = "/recurring";
  }

  const batchResults = await env.DB.batch(statements);
  if (!batchResults[0]?.meta.changes) {
    return false;
  }

  try {
    if (normalizedType !== "tabungan") {
      const durableId = env.REALTIME_ROOM.idFromName(`member:${row.user_id}`);
      await env.REALTIME_ROOM.get(durableId).fetch("https://realtime.internal/publish", {
        method: "POST",
        body: JSON.stringify({ event: "transaction.created", payload: { id: txId, userId: row.user_id } }),
      });
    }
    await sendWebPushToUser(env, row.user_id, pushTitle, pushBody, pushUrl);
  } catch (error) {
    console.error(`Notifikasi recurring ${row.id} gagal (transaksi tetap tercatat):`, error);
  }
  return true;
};
