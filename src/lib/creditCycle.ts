export interface CardCycleSettings {
  statementDay?: number;
  dueDay?: number;
  minPaymentPercent?: number;
  minPaymentAmount?: number;
}

export interface CardFlow {
  date: string;
  delta: number;
}

export interface CardCycle {
  statementDate: string;
  nextStatementDate: string;
  dueDate: string;
  daysUntilDue: number;
  amountDue: number;
  minPayment: number;
  overdue: boolean;
}

const pad = (n: number) => String(n).padStart(2, '0');
const ymd = (y: number, m: number, d: number) => {
  const date = new Date(Date.UTC(y, m, d));
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
};
const parts = (s: string) => {
  const [y, m, d] = s.slice(0, 10).split('-').map(Number);
  return { y, m: m - 1, d };
};

export const clampCycleDay = (day: number | undefined): number | undefined => {
  if (day === undefined || day === null || !Number.isFinite(Number(day))) return undefined;
  return Math.min(28, Math.max(1, Math.round(Number(day))));
};

export const daysBetween = (from: string, to: string) => {
  const a = parts(from);
  const b = parts(to);
  return Math.round((Date.UTC(b.y, b.m, b.d) - Date.UTC(a.y, a.m, a.d)) / 86400000);
};

export const lastStatementDate = (today: string, statementDay: number) => {
  const t = parts(today);
  return t.d >= statementDay ? ymd(t.y, t.m, statementDay) : ymd(t.y, t.m - 1, statementDay);
};

export const dueDateFor = (statementDate: string, dueDay: number) => {
  const s = parts(statementDate);
  return dueDay > s.d ? ymd(s.y, s.m, dueDay) : ymd(s.y, s.m + 1, dueDay);
};

export const isCycleConfigured = (settings: CardCycleSettings | undefined) =>
  Boolean(clampCycleDay(settings?.statementDay) && clampCycleDay(settings?.dueDay));

export const computeCardCycle = (
  usedNow: number,
  flows: CardFlow[],
  settings: CardCycleSettings | undefined,
  today: string,
): CardCycle | null => {
  const statementDay = clampCycleDay(settings?.statementDay);
  const dueDay = clampCycleDay(settings?.dueDay);
  if (!statementDay || !dueDay) return null;

  const statementDate = lastStatementDate(today, statementDay);
  const s = parts(statementDate);
  const nextStatementDate = ymd(s.y, s.m + 1, statementDay);
  const dueDate = dueDateFor(statementDate, dueDay);

  const spendSinceStatement = flows
    .filter((f) => f.date.slice(0, 10) > statementDate && f.delta > 0)
    .reduce((sum, f) => sum + f.delta, 0);
  const amountDue = Math.max(0, Math.round((usedNow - spendSinceStatement) * 100) / 100);

  const pct = Math.max(0, Number(settings?.minPaymentPercent ?? 10));
  const floor = Math.max(0, Number(settings?.minPaymentAmount ?? 0));
  const minPayment = amountDue <= 0 ? 0 : Math.min(amountDue, Math.max(floor, Math.ceil((amountDue * pct) / 100)));

  const daysUntilDue = daysBetween(today, dueDate);
  return {
    statementDate,
    nextStatementDate,
    dueDate,
    daysUntilDue,
    amountDue,
    minPayment,
    overdue: daysUntilDue < 0 && amountDue > 0,
  };
};
