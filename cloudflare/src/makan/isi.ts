export const MEALS_NOT_READY = "Sehatku sedang disiapkan di server (menunggu pembaruan database). Coba lagi nanti.";
export const mealsTableMissing = (e: unknown) => e instanceof Error && /no such table: meals/i.test(e.message);
export const MEAL_SLOTS = ["sarapan", "siang", "malam", "camilan"] as const;
export type MealSlot = (typeof MEAL_SLOTS)[number];
export const MEAL_PHOTO_MAX_BYTES = 2 * 1024 * 1024;
export const MEAL_FOOD_CATEGORY = "Makanan & Minuman";

export const mealSlotOf = (time: string): MealSlot => {
  const h = Number(time.slice(0, 2));
  return h >= 4 && h < 10 ? "sarapan" : h >= 10 && h < 15 ? "siang" : h >= 17 && h < 22 ? "malam" : "camilan";
};

export const mealNum = (v: unknown, max: number) => (typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= max ? Math.round(v * 10) / 10 : null);
export const mealText = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/[\u0000-\u001f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, max) : "");
export type MealItem = { name: string; portion: string; kcal: number | null; protein: number | null; carbs: number | null; fat: number | null };

export const cleanMealItems = (raw: unknown): MealItem[] =>
  (Array.isArray(raw) ? raw : [])
    .map((x) => {
      const r = (x && typeof x === "object" ? x : {}) as Record<string, unknown>;
      const name = mealText(r.name, 60);
      return name ? { name, portion: mealText(r.portion, 40), kcal: mealNum(r.kcal, 5000), protein: mealNum(r.protein, 500), carbs: mealNum(r.carbs, 1000), fat: mealNum(r.fat, 500) } : null;
    })
    .filter((x): x is MealItem => x !== null)
    .slice(0, 12);

export const mealMondayOf = (date: string) => {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
};
