export const fetchIdrConversionRate = async (currency: string): Promise<number | null> => {
  try {
    const response = await fetch(`https://open.er-api.com/v6/latest/${encodeURIComponent(currency)}`);
    if (!response.ok) return null;
    const data = (await response.json()) as { rates?: Record<string, number> };
    const rate = data.rates?.IDR;
    return typeof rate === "number" && Number.isFinite(rate) ? rate : null;
  } catch {
    return null;
  }
};

export const resolveIdrAmount = async (
  currency: string,
  amount: number,
  providedIdr: unknown
): Promise<number> => {
  if (typeof providedIdr === "number" && Number.isFinite(providedIdr) && providedIdr > 0) {
    return providedIdr;
  }
  if (currency && currency !== "IDR") {
    const rate = await fetchIdrConversionRate(currency);
    if (rate) return amount * rate;
  }
  return amount;
};
