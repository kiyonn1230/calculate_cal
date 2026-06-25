// Shared domain types for the calorie / nutrition app.

export type MealType = "breakfast" | "lunch" | "dinner" | "snack";

export const MEAL_TYPES: MealType[] = [
  "breakfast",
  "lunch",
  "dinner",
  "snack",
];

export const MEAL_LABELS: Record<MealType, string> = {
  breakfast: "朝食",
  lunch: "昼食",
  dinner: "夕食",
  snack: "間食",
};

export const MEAL_EMOJI: Record<MealType, string> = {
  breakfast: "🌅",
  lunch: "🍱",
  dinner: "🌙",
  snack: "🍎",
};

/** A single identified food/dish with estimated nutrition. */
export interface FoodItem {
  /** Dish or ingredient name, e.g. "白米", "鶏の唐揚げ". */
  name: string;
  /** Estimated portion, e.g. "茶碗1杯 (約150g)". */
  quantity: string;
  /** Energy in kilocalories. */
  calories: number;
  /** Protein in grams. */
  protein: number;
  /** Fat in grams. */
  fat: number;
  /** Carbohydrates in grams. */
  carbs: number;
  /** Dietary fiber in grams. */
  fiber: number;
  /** Salt equivalent in grams (食塩相当量). */
  salt: number;
}

/** Result of analysing a single photo. */
export interface AnalysisResult {
  /** Whether the image actually contains food. */
  isFood: boolean;
  items: FoodItem[];
  /** Model's self-assessed confidence in the estimates. */
  confidence: "high" | "medium" | "low";
  /** Short note for the user (e.g. caveats, what was assumed). */
  note: string;
}

/** A saved meal in the user's daily log. */
export interface MealEntry {
  id: string;
  /** ISO date string YYYY-MM-DD. */
  date: string;
  mealType: MealType;
  items: FoodItem[];
  /** Optional small thumbnail (data URL) of the analysed photo. */
  thumbnail?: string;
  createdAt: number;
}

/** Daily nutrition goals. */
export interface DailyTargets {
  calories: number;
  protein: number;
  fat: number;
  carbs: number;
}

/** Aggregated totals across a set of food items. */
export interface NutritionTotals {
  calories: number;
  protein: number;
  fat: number;
  carbs: number;
  fiber: number;
  salt: number;
}
