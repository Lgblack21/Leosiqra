import { type Env } from "../dasar/env";

interface BankLogoEntry {
  domain: string;
  aliases: string[];
}

const BANK_LOGO_ENTRIES: BankLogoEntry[] = [
  { domain: "bca.co.id", aliases: ["bca"] },
  { domain: "bankmandiri.co.id", aliases: ["bank mandiri", "mandiri"] },
  { domain: "bri.co.id", aliases: ["bri"] },
  { domain: "bni.co.id", aliases: ["bni"] },
  { domain: "cimbniaga.co.id", aliases: ["cimb niaga", "cimb"] },
  { domain: "danamon.co.id", aliases: ["danamon"] },
  { domain: "permatabank.com", aliases: ["permata"] },
  { domain: "btpn.com", aliases: ["btpn"] },
  { domain: "jenius.com", aliases: ["jenius"] },
  { domain: "ocbcnisp.com", aliases: ["ocbc nisp", "ocbc"] },
  { domain: "maybank.co.id", aliases: ["maybank"] },
  { domain: "bankmega.com", aliases: ["bank mega", "mega"] },
  { domain: "sinarmas.co.id", aliases: ["sinarmas"] },
  { domain: "btn.co.id", aliases: ["btn"] },
  { domain: "kbbukopin.co.id", aliases: ["bukopin", "kb bank"] },
  { domain: "panin.co.id", aliases: ["panin"] },
  { domain: "bankbjb.co.id", aliases: ["bjb", "bank jabar"] },
  { domain: "jago.com", aliases: ["bank jago", "jago"] },
  { domain: "seabank.co.id", aliases: ["seabank", "sea bank"] },
  { domain: "allobank.com", aliases: ["allo bank", "allobank"] },
  { domain: "dbs.com", aliases: ["dbs", "digibank"] },
  { domain: "hsbc.co.id", aliases: ["hsbc"] },
  { domain: "uob.co.id", aliases: ["uob"] },
  { domain: "sc.com", aliases: ["standard chartered", "stanchart"] },
  { domain: "citibank.co.id", aliases: ["citibank", "citi"] },
];

const EWALLET_LOGO_ENTRIES: BankLogoEntry[] = [
  { domain: "gojek.com", aliases: ["gopay"] },
  { domain: "ovo.id", aliases: ["ovo"] },
  { domain: "dana.id", aliases: ["dana"] },
  { domain: "shopeepay.co.id", aliases: ["shopeepay", "shopee pay"] },
  { domain: "linkaja.id", aliases: ["linkaja", "link aja"] },
  { domain: "flip.id", aliases: ["flip"] },
];

const matchLogoDomain = (accountName: string, entries: BankLogoEntry[]): string | null => {
  const q = accountName.trim().toLowerCase();
  if (!q) return null;
  for (const entry of entries) {
    for (const alias of entry.aliases) {
      if (q === alias || q.startsWith(`${alias} `)) return entry.domain;
    }
  }
  return null;
};

const matchIndonesianInstitutionLogo = (accountName: string, accountType: string, logoDevToken?: string): string | null => {
  const entries =
    accountType === "E-Wallet"
      ? EWALLET_LOGO_ENTRIES
      : accountType === "Bank Account" || accountType === "Credit Card"
        ? BANK_LOGO_ENTRIES
        : null;
  if (!entries) return null;

  const domain = matchLogoDomain(accountName, entries);
  if (!domain) return null;

  if (logoDevToken) {
    return `https://img.logo.dev/${domain}?token=${logoDevToken}&size=128&format=png`;
  }
  return `https://www.google.com/s2/favicons?sz=128&domain=${domain}`;
};

export const backfillIndonesianBankLogos = async (env: Env): Promise<{ updated: number; checked: number }> => {
  const { results } = await env.DB.prepare(
    `SELECT id, name, type FROM accounts
      WHERE logo_url IS NULL OR logo_url = '' OR logo_url LIKE 'https://www.google.com/s2/favicons%'`
  ).all<{ id: string; name: string; type: string }>();
  const rows = results ?? [];

  let updated = 0;
  for (const row of rows) {
    const matched = matchIndonesianInstitutionLogo(row.name, row.type, env.LOGO_DEV_TOKEN);
    if (!matched) continue;
    await env.DB.prepare(`UPDATE accounts SET logo_url = ? WHERE id = ?`).bind(matched, row.id).run();
    updated++;
  }
  return { updated, checked: rows.length };
};
