export const toIsoIfDateLike = (value: unknown) => {
  if (value instanceof Date) {
    return value.toISOString();
  }
  if (typeof value === "string") {
    const parsed = Date.parse(value);
    if (!Number.isNaN(parsed)) {
      return new Date(parsed).toISOString();
    }
  }
  if (value && typeof value === "object" && "value" in (value as Record<string, unknown>)) {
    const raw = (value as Record<string, unknown>).value;
    if (typeof raw === "string" || raw instanceof Date) {
      const parsed = Date.parse(String(raw));
      if (!Number.isNaN(parsed)) {
        return new Date(parsed).toISOString();
      }
    }
  }
  return value ?? null;
};
