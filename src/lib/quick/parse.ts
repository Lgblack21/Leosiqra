export type QuickType = 'pengeluaran' | 'pemasukan';

export interface QuickDraft {
  type?: QuickType;
  amount?: number;
  accountId?: string;
  category?: string;
  subCategory?: string;
  note?: string;
  date?: string;
  attachmentId?: string;
  place?: { name: string | null; address: string | null };
}

export interface ParseContext {
  accounts: Array<{ id?: string; name: string }>;
  categories: Array<{ category: string; subCategory: string }>;
  history: Array<{ type: string; category?: string; subCategory?: string; note?: string }>;
  today: string;
}

const MULTIPLIERS: Record<string, number> = {
  rb: 1e3,
  ribu: 1e3,
  k: 1e3,
  rbu: 1e3,
  jt: 1e6,
  juta: 1e6,
  jta: 1e6,
  m: 1e9,
  miliar: 1e9,
  milyar: 1e9,
  M: 1e9,
};

const UNITS: Record<string, number> = {
  satu: 1,
  dua: 2,
  tiga: 3,
  empat: 4,
  lima: 5,
  enam: 6,
  tujuh: 7,
  delapan: 8,
  sembilan: 9,
};
const FIXED: Record<string, number> = { sepuluh: 10, sebelas: 11, seratus: 100 };

export const wordsToDigits = (text: string) => {
  const out: string[] = [];
  let total = 0;
  let current = 0;
  let lastUnit = 0;
  let active = false;
  const flush = () => {
    if (active) out.push(String(total + current));
    total = 0;
    current = 0;
    lastUnit = 0;
    active = false;
  };
  for (const raw of text.split(/\s+/)) {
    const t = raw.toLowerCase().replace(/[.,!?]$/, '');
    if (t in UNITS) {
      lastUnit = UNITS[t];
      current += lastUnit;
      active = true;
    } else if (t in FIXED) {
      current += FIXED[t];
      lastUnit = 0;
      active = true;
    } else if (t === 'seribu') {
      total += 1000;
      lastUnit = 0;
      active = true;
    } else if (active && t === 'belas') {
      current += 10;
      lastUnit = 0;
    } else if (active && t === 'puluh') {
      current += lastUnit * 9;
      lastUnit = 0;
    } else if (active && t === 'ratus') {
      current += lastUnit * 99;
      lastUnit = 0;
    } else if (active && (t === 'ribu' || t === 'rb')) {
      total += (current || 1) * 1e3;
      current = 0;
      lastUnit = 0;
    } else if (active && t === 'juta') {
      total += (current || 1) * 1e6;
      current = 0;
      lastUnit = 0;
    } else {
      flush();
      out.push(raw);
    }
  }
  flush();
  return out.join(' ');
};

export const parseAmount = (text: string): { value: number; match: string } | null => {
  const re = /(?:rp\.?\s*)?(\d+(?:[.,]\d+)*)\s*(rb|rbu|ribu|k|jt|jta|juta|miliar|milyar|m)?\b/gi;
  let best: { value: number; match: string; suffixed: boolean } | null = null;
  for (const m of text.matchAll(re)) {
    const num = m[1];
    const suffix = m[2]?.toLowerCase();
    let value: number;
    if (suffix) {
      value = Number(num.replace(',', '.').replace(/\.(?=.*\.)/g, '')) * (MULTIPLIERS[suffix] ?? 1);
    } else if (/^\d{1,3}([.,]\d{3})+$/.test(num)) {
      value = Number(num.replace(/[.,]/g, ''));
    } else {
      value = Number(num.replace(',', '.'));
    }
    if (!Number.isFinite(value) || value <= 0) continue;
    const suffixed = Boolean(suffix);
    if (!best || (suffixed && !best.suffixed) || (suffixed === best.suffixed && value > best.value)) {
      best = { value: Math.round(value * 100) / 100, match: m[0], suffixed };
    }
  }
  return best ? { value: best.value, match: best.match } : null;
};

const shiftDate = (today: string, days: number) => {
  const [y, m, d] = today.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d - days));
  return dt.toISOString().slice(0, 10);
};

export const parseDate = (text: string, today: string): { date?: string; match?: string } => {
  const t = text.toLowerCase();
  const nAgo = /(\d+)\s*hari\s*(?:yang\s*)?(?:lalu|kemarin)/.exec(t);
  if (nAgo) return { date: shiftDate(today, Math.min(60, Number(nAgo[1]))), match: nAgo[0] };
  const lusa = /kemarin\s*lusa|kmrn\s*lusa/.exec(t);
  if (lusa) return { date: shiftDate(today, 2), match: lusa[0] };
  const kemarin = /\b(kemarin|kemaren|kmrn|kmarin)\b/.exec(t);
  if (kemarin) return { date: shiftDate(today, 1), match: kemarin[0] };
  const hariIni = /\b(hari ini|tadi pagi|tadi siang|tadi malam|tadi)\b/.exec(t);
  if (hariIni) return { match: hariIni[0] };
  return {};
};

const INCOME_WORDS =
  /\b(gaji|gajian|terima|diterima|nerima|dapat|dapet|masuk|pemasukan|bonus|thr|refund|cashback|dibayar|dibayarin|jual|jualan|untung|transferan|kiriman|dikasih|hadiah|bunga|dividen)\b/i;
const EXPENSE_WORDS = /\b(beli|bayar|belanja|jajan|keluar|pengeluaran|makan|isi|top ?up|langganan|sewa|cicil)\b/i;
const FILLER = /\b(pakai|pake|pk|via|lewat|dari|ke|di|untuk|buat|sama|dengan|dgn|yang|yg|dan|rp\.?)\b/gi;
const GENERIC_ACCOUNT_TOKENS = new Set([
  'bank',
  'card',
  'kartu',
  'kredit',
  'debit',
  'akun',
  'rekening',
  'tabungan',
  'wallet',
  'usd',
  'idr',
]);

const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
const hasWord = (haystack: string, needle: string) => ` ${haystack} `.includes(` ${needle} `);
const mentions = (haystack: string, name: string) =>
  hasWord(haystack, name) ||
  (name.length >= 4 && !name.includes(' ') && haystack.split(' ').some((w) => w.startsWith(name)));

export const matchAccount = (
  text: string,
  accounts: ParseContext['accounts'],
): { id: string; match: string } | null => {
  const t = norm(text);
  const full = accounts
    .filter((a) => a.id && norm(a.name) && hasWord(t, norm(a.name)))
    .sort((a, b) => norm(b.name).length - norm(a.name).length)[0];
  if (full?.id) return { id: full.id, match: full.name };
  for (const word of t.split(' ')) {
    if (word.length < 3 || GENERIC_ACCOUNT_TOKENS.has(word)) continue;
    const owners = accounts.filter((a) => a.id && norm(a.name).split(' ').includes(word));
    if (owners.length === 1) return { id: owners[0].id!, match: word };
  }
  return null;
};

const matchCategory = (text: string, ctx: ParseContext, type?: QuickType) => {
  const t = norm(text);
  if (!t) return null;
  const subs = ctx.categories.flatMap((c) =>
    c.subCategory
      .split(',')
      .map((s) => ({ category: c.category, subCategory: s.trim() }))
      .filter((x) => x.subCategory),
  );
  const bySub = subs
    .filter((x) => norm(x.subCategory).length >= 3 && mentions(t, norm(x.subCategory)))
    .sort((a, b) => b.subCategory.length - a.subCategory.length)[0];
  if (bySub) return bySub;
  const byCat = ctx.categories
    .filter((c) => norm(c.category).length >= 3 && mentions(t, norm(c.category)))
    .sort((a, b) => b.category.length - a.category.length)[0];
  if (byCat) {
    const options = subs.filter((x) => x.category === byCat.category);
    return { category: byCat.category, subCategory: options.length === 1 ? options[0].subCategory : '' };
  }
  const words = t.split(' ').filter((w) => w.length >= 3);
  for (const h of ctx.history) {
    if (!h.category || (type && h.type !== type)) continue;
    const hay = norm(`${h.note ?? ''} ${h.subCategory ?? ''}`);
    if (words.some((w) => hasWord(hay, w)))
      return { category: h.category, subCategory: h.subCategory ?? '', type: h.type };
  }
  return null;
};

const samakan = (text: string, bahasa: 'en' | 'zh') => {
  const kaliKan = (s: string) =>
    s.replace(/(\d+(?:\.\d+)?)\s*(亿|万|千)(?:(\d)(?!\d|\.)千?)?/g, (_m, n: string, u: string, sisa?: string) => {
      const k = u === '亿' ? 1e8 : u === '万' ? 1e4 : 1e3;
      return ` ${Math.round(Number(n) * k + (sisa ? (Number(sisa) * k) / 10 : 0))} `;
    });
  let s = text;
  if (bahasa === 'zh') {
    const ANGKA: Record<string, string> = {
      一: '1',
      二: '2',
      两: '2',
      三: '3',
      四: '4',
      五: '5',
      六: '6',
      七: '7',
      八: '8',
      九: '9',
    };
    s = s.replace(/[一二两三四五六七八九](?=[万千亿])|(?<=[万千亿])[一二两三四五六七八九]/g, (c) => ANGKA[c]);
    s = kaliKan(s)
      .replace(/(\d+)\s*天前/g, ' $1 hari lalu ')
      .replace(/大前天/g, ' 3 hari lalu ')
      .replace(/前天/g, ' kemarin lusa ')
      .replace(/昨天|昨晚/g, ' kemarin ')
      .replace(/今天|今早|今晚|刚才/g, ' hari ini ')
      .replace(/印尼盾|卢比|盾/g, ' ')
      .replace(/(\p{Script=Han})([A-Za-z])/gu, '$1 $2')
      .replace(/([A-Za-z])(\p{Script=Han})/gu, '$1 $2');
  }
  return s
    .replace(/(\d+(?:[.,]\d+)*)\s*(?:thousand|grand)\b/gi, '$1rb')
    .replace(/(\d+(?:[.,]\d+)*)\s*(?:million|mio|mil|m)\b/gi, '$1jt')
    .replace(/(\d+(?:[.,]\d+)*)\s*(?:billion|bn|b)\b/gi, '$1miliar')
    .replace(/\b(?:the )?day before yesterday\b/gi, 'kemarin lusa')
    .replace(/\byesterday\b|\blast night\b/gi, 'kemarin')
    .replace(/\b(\d+)\s*days?\s*ago\b/gi, '$1 hari lalu')
    .replace(/\b(?:today|this morning|this afternoon|tonight)\b/gi, 'hari ini');
};
const INCOME_LAIN =
  /\b(salary|paycheck|wages?|received?|income|got paid|refund|sold|dividend|interest|gift from)\b|工资|薪水|收入|收到|奖金|退款|卖出|股息|利息/i;
const EXPENSE_LAIN =
  /\b(buy|bought|pay|paid|spent|spend|lunch|dinner|breakfast|groceries|coffee|rent|bill)\b|买|付|花|支出|午餐|晚餐|早餐|咖啡|房租|账单/i;
const FILLER_LAIN = /\b(with|using|via|from|to|at|for|the|and|on|in|rp|idr)\b|[，。、]|用|在/gi;

const capitalize = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);

export const parseQuickText = (input: string, ctx: ParseContext, bahasa: 'id' | 'en' | 'zh' = 'id'): QuickDraft => {
  const draft: QuickDraft = {};
  let rest = wordsToDigits(bahasa === 'id' ? input.trim() : samakan(input.trim(), bahasa));

  const amount = parseAmount(rest);
  if (amount) {
    draft.amount = amount.value;
    rest = rest.replace(amount.match, ' ');
  }
  const date = parseDate(rest, ctx.today);
  if (date.match) {
    if (date.date) draft.date = date.date;
    rest = rest.replace(new RegExp(date.match, 'i'), ' ');
  }
  const account = matchAccount(rest, ctx.accounts);
  if (account) {
    draft.accountId = account.id;
    rest = rest.replace(new RegExp(account.match.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'), ' ');
  }
  if (INCOME_WORDS.test(rest)) draft.type = 'pemasukan';
  else if (EXPENSE_WORDS.test(rest)) draft.type = 'pengeluaran';
  else if (bahasa !== 'id' && INCOME_LAIN.test(rest)) draft.type = 'pemasukan';
  else if (bahasa !== 'id' && EXPENSE_LAIN.test(rest)) draft.type = 'pengeluaran';

  const cat = matchCategory(rest, ctx, draft.type);
  if (cat) {
    draft.category = cat.category;
    draft.subCategory = cat.subCategory || undefined;
    if (!draft.type && 'type' in cat && (cat.type === 'pemasukan' || cat.type === 'pengeluaran')) draft.type = cat.type;
  }

  const note = (bahasa === 'id' ? rest : rest.replace(FILLER_LAIN, ' '))
    .replace(FILLER, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (note) draft.note = capitalize(note);
  return draft;
};
