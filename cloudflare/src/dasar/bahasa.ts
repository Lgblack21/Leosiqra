import { getCookieValue } from "./http";
import { cocokkanNotif } from "../../../src/lib/bahasa/polaNotif";

export type BahasaUser = "id" | "en" | "zh";
export const keBahasa = (v: unknown): BahasaUser => (v === "en" || v === "zh" ? v : "id");
export const bahasaUser = (request: Request): BahasaUser => keBahasa(getCookieValue(request, "leosiqra_bahasa"));

export const sqlBahasa = (kolomUserId: string) =>
  `(SELECT CASE WHEN json_valid(ub.metadata_json) THEN json_extract(ub.metadata_json, '$.prefs.bahasa') END FROM users ub WHERE ub.id = ${kolomUserId})`;

export const pilihBahasa = <T,>(b: BahasaUser, id: T, en: T, zh: T): T => (b === "en" ? en : b === "zh" ? zh : id);
export const teksNotif = (teks: string, b: BahasaUser) => (b === "id" ? teks : cocokkanNotif(teks, b === "en" ? 0 : 1) ?? teks);
