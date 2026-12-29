export const SUMBER = ["situs", "cloudflare", "github", "email"] as const;
export type Sumber = (typeof SUMBER)[number];
export type Alarm = { sumber: Sumber; judul: string; baris: string[]; genting?: boolean; tombolPin?: boolean };

export const polos = (teks: unknown, maks = 120) =>
  String(teks ?? "")
    .replace(/https?:\/\//gi, "")
    .replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e]+/g, " ")
    .replace(/[`*_~|<>@#\\[\]()]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maks);

export const samarkanAkun = (identitas: string) => {
  const [depan, domain] = identitas.trim().split("@");
  return polos(`${depan.slice(0, 2)}•••${domain ? ` di ${domain}` : ""}`, 60);
};

export const jamWib = (ms: number) =>
  `${new Date(ms + 7 * 3600_000).toISOString().slice(0, 16).replace("T", " ")} WIB`;

export const tulisAlarm = ({ judul, baris, genting }: Alarm, sekarang: number) =>
  [`${genting ? "🚨" : "⚠️"} **${judul}**`, ...baris.filter(Boolean).slice(0, 15), `-# ${jamWib(sekarang)}`].join("\n");
