import { type BahasaUser } from "../dasar/bahasa";

const MONTH_NAMES_ID = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

export const formatYmLabel = (ym: string, b: BahasaUser = "id") => {
  const [y, m] = ym.split("-").map(Number);
  if (b === "zh") return `${y}年${m}月`;
  if (b === "en") return new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(y, m - 1, 1)));
  return `${MONTH_NAMES_ID[m - 1] ?? ym} ${y}`;
};
