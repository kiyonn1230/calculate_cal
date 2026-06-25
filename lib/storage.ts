import type { DailyTargets, MealEntry } from "./types";
import { DEFAULT_TARGETS } from "./nutrition";

// Lightweight localStorage-backed persistence. No backend / DB required —
// the daily log lives in the browser. All functions are no-ops on the server.

const MEALS_KEY = "calorie-snap:meals";
const TARGETS_KEY = "calorie-snap:targets";

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

/** Local date as YYYY-MM-DD (not UTC, so "today" matches the user's clock). */
export function todayISO(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function loadMeals(): MealEntry[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(MEALS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as MealEntry[]) : [];
  } catch {
    return [];
  }
}

export function saveMeals(meals: MealEntry[]): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(MEALS_KEY, JSON.stringify(meals));
  } catch {
    // Quota exceeded or storage disabled — fail silently.
  }
}

export function loadTargets(): DailyTargets {
  if (!isBrowser()) return DEFAULT_TARGETS;
  try {
    const raw = window.localStorage.getItem(TARGETS_KEY);
    if (!raw) return DEFAULT_TARGETS;
    const parsed = JSON.parse(raw) as Partial<DailyTargets>;
    return { ...DEFAULT_TARGETS, ...parsed };
  } catch {
    return DEFAULT_TARGETS;
  }
}

export function saveTargets(targets: DailyTargets): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(TARGETS_KEY, JSON.stringify(targets));
  } catch {
    // ignore
  }
}

/** Generate a reasonably-unique id without external deps. */
export function newId(): string {
  if (isBrowser() && window.crypto?.randomUUID) {
    return window.crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}
