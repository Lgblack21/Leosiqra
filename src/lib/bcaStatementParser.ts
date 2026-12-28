import { parseIndoNumber } from './csvImport';

export interface BcaTransaction {
  date: string;
  note: string;
  amount: number;
  type: 'pemasukan' | 'pengeluaran';
  balance: number | null;
}

const INDO_MONTHS: Record<string, number> = {
  JANUARI: 1,
  FEBRUARI: 2,
  MARET: 3,
  APRIL: 4,
  MEI: 5,
  JUNI: 6,
  JULI: 7,
  AGUSTUS: 8,
  SEPTEMBER: 9,
  OKTOBER: 10,
  NOVEMBER: 11,
  DESEMBER: 12,
};

export function extractStatementPeriod(text: string): { year: number; month: number } | null {
  const m = text.match(/PERIODE\s*:?\s*([A-Za-z]+)\s+(\d{4})/i);
  if (!m) return null;
  const month = INDO_MONTHS[m[1].toUpperCase()];
  if (!month) return null;
  return { year: Number(m[2]), month };
}

const isFormattedAmountToken = (token: string) => /^\d{1,3}(,\d{3})+\.\d{2}$/.test(token);

const DATE_LINE_RE = /^(\d{1,2})\/(\d{1,2})\b(.*)$/;

export function parseBcaStatementText(text: string): BcaTransaction[] {
  const period = extractStatementPeriod(text);
  if (!period) return [];

  const lines = text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  const results: BcaTransaction[] = [];

  let i = 0;
  while (i < lines.length) {
    const head = lines[i].match(DATE_LINE_RE);
    if (!head) {
      i++;
      continue;
    }

    const day = Number(head[1]);
    const month = Number(head[2]);
    const blockLines = [head[3].trim()];

    let j = i + 1;
    while (j < lines.length && !DATE_LINE_RE.test(lines[j])) {
      blockLines.push(lines[j]);
      j++;
    }

    let amount: number | null = null;
    let isDebit = false;
    let balance: number | null = null;
    let amountLineIdx = -1;

    for (let k = 0; k < blockLines.length; k++) {
      const tokens = blockLines[k].split(/\s+/);
      const formatted = tokens.filter(isFormattedAmountToken);
      if (formatted.length === 0) continue;
      amount = parseIndoNumber(formatted[0]);
      isDebit = /\bDB\b/.test(blockLines[k]);
      if (formatted.length > 1) balance = parseIndoNumber(formatted[1]);
      amountLineIdx = k;
      break;
    }

    const description = blockLines
      .slice(0, amountLineIdx === -1 ? undefined : amountLineIdx)
      .filter((l) => !/^-?\d+(\.\d+)?$/.test(l) && l !== '-')
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();

    const isOpeningBalance = description.toUpperCase().startsWith('SALDO AWAL');

    if (amount !== null && amount > 0 && !isOpeningBalance) {
      const dateStr = `${period.year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      results.push({
        date: dateStr,
        note: description || '-',
        amount,
        type: isDebit ? 'pengeluaran' : 'pemasukan',
        balance,
      });
    }

    i = j;
  }

  return results;
}
