export const dayParts = (dateStr: string) => {
  const [y, m, d] = dateStr.split("-").map(Number);
  return { day: d, isLast: new Date(Date.UTC(y, m, 0)).getUTCDate() === d ? 1 : 0 };
};
