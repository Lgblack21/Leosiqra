import { type Env } from "../dasar/env";
import { todayWIB } from "../dasar/umum";
import { sendWebPushToAllUsers } from "../notifikasi/push";

const TAX_DEADLINE_REMINDERS: Record<string, string> = {
  "02-01": "SPT Tahunan Pajak Penghasilan jatuh tempo 31 Maret. Cek draft otomatis kamu sekarang di Pajak Center — masih ada waktu ~2 bulan buat siap-siap.",
  "03-20": "Tinggal 11 hari lagi menuju batas lapor SPT Tahunan (31 Maret). Cek & siapkan draft di Pajak Center sebelum kena telat lapor.",
};

export const sendTaxDeadlineReminders = async (env: Env) => {
  const today = todayWIB();
  const body = TAX_DEADLINE_REMINDERS[today.slice(5)];
  if (!body) return;
  if (env.FILES_BUCKET && !(await env.FILES_BUCKET.put(`pengingat/spt-${today}`, "", { onlyIf: { etagDoesNotMatch: "*" } }))) return;
  await sendWebPushToAllUsers(env, "Pengingat SPT Tahunan", body, "/pajak-center");
};
