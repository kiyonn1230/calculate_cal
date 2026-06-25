import type {
  DailyTargets,
  FoodItem,
  NutritionTotals,
} from "./types";

/**
 * Default daily targets, loosely based on a ~2200 kcal reference diet with a
 * balanced PFC ratio (protein 15% / fat 25% / carbs 60%). Users can adjust
 * these in the app; they are only a starting point.
 */
export const DEFAULT_TARGETS: DailyTargets = {
  calories: 2200,
  protein: 83, // 15% of 2200 kcal / 4 kcal/g
  fat: 61, // 25% of 2200 kcal / 9 kcal/g
  carbs: 330, // 60% of 2200 kcal / 4 kcal/g
};

const EMPTY_TOTALS: NutritionTotals = {
  calories: 0,
  protein: 0,
  fat: 0,
  carbs: 0,
  fiber: 0,
  salt: 0,
};

/** Round to one decimal place to keep displayed numbers tidy. */
export function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

/** Sum the nutrition across a list of food items. */
export function sumItems(items: FoodItem[]): NutritionTotals {
  return items.reduce<NutritionTotals>(
    (acc, item) => ({
      calories: acc.calories + (item.calories || 0),
      protein: acc.protein + (item.protein || 0),
      fat: acc.fat + (item.fat || 0),
      carbs: acc.carbs + (item.carbs || 0),
      fiber: acc.fiber + (item.fiber || 0),
      salt: acc.salt + (item.salt || 0),
    }),
    { ...EMPTY_TOTALS },
  );
}

/** Sum nutrition across multiple item groups (e.g. all meals of a day). */
export function sumTotals(groups: NutritionTotals[]): NutritionTotals {
  return groups.reduce<NutritionTotals>(
    (acc, t) => ({
      calories: acc.calories + t.calories,
      protein: acc.protein + t.protein,
      fat: acc.fat + t.fat,
      carbs: acc.carbs + t.carbs,
      fiber: acc.fiber + t.fiber,
      salt: acc.salt + t.salt,
    }),
    { ...EMPTY_TOTALS },
  );
}

/**
 * PFC energy breakdown as a percentage of total macro-derived calories.
 * Returns whole-number percentages that sum to ~100.
 */
export function pfcRatio(totals: NutritionTotals): {
  protein: number;
  fat: number;
  carbs: number;
} {
  const pCal = totals.protein * 4;
  const fCal = totals.fat * 9;
  const cCal = totals.carbs * 4;
  const sum = pCal + fCal + cCal;
  if (sum <= 0) return { protein: 0, fat: 0, carbs: 0 };
  return {
    protein: Math.round((pCal / sum) * 100),
    fat: Math.round((fCal / sum) * 100),
    carbs: Math.round((cCal / sum) * 100),
  };
}

/** Clamp a 0..1 progress value. */
export function clamp01(n: number): number {
  if (Number.isNaN(n)) return 0;
  return Math.max(0, Math.min(1, n));
}
