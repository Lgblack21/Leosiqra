export const wibDate = (iso: string) => new Date(Date.parse(iso) + 7 * 3600_000).toISOString().slice(0, 10);
export const STORY_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
