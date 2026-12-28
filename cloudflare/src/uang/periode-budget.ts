import { shiftDateStr } from "../dasar/tanggal";

export const budgetPeriodBounds = (startDay: number, today: string) => {
  const [y, m, d] = today.split("-").map(Number);
  let sy = y;
  let sm = m;
  if (d < startDay) {
    sm -= 1;
    if (sm < 1) { sm = 12; sy -= 1; }
  }
  const ey = sm === 12 ? sy + 1 : sy;
  const em = sm === 12 ? 1 : sm + 1;
  const pad = (n: number) => String(n).padStart(2, "0");
  const from = `${sy}-${pad(sm)}-${pad(startDay)}`;
  const to = `${ey}-${pad(em)}-${pad(startDay)}`;
  return { from, to, last: shiftDateStr(to, -1) };
};
