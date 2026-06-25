"use client";

import { useEffect, useMemo, useState } from "react";
import type { DailyTargets, FoodItem, MealEntry, MealType } from "@/lib/types";
import { sumItems } from "@/lib/nutrition";
import {
  loadMeals,
  loadTargets,
  newId,
  saveMeals,
  saveTargets,
  todayISO,
} from "@/lib/storage";
import { DEFAULT_TARGETS } from "@/lib/nutrition";
import DailySummary from "@/components/DailySummary";
import MealList from "@/components/MealList";
import Analyzer from "@/components/Analyzer";
import TargetsEditor from "@/components/TargetsEditor";

function shiftDate(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00`);
  d.setDate(d.getDate() + days);
  return todayISO(d);
}

function formatDateLabel(iso: string): string {
  const d = new Date(`${iso}T00:00:00`);
  const today = todayISO();
  const weekday = ["日", "月", "火", "水", "木", "金", "土"][d.getDay()];
  const base = `${d.getMonth() + 1}月${d.getDate()}日 (${weekday})`;
  if (iso === today) return `今日 ・ ${base}`;
  if (iso === shiftDate(today, -1)) return `昨日 ・ ${base}`;
  return base;
}

export default function Home() {
  const [hydrated, setHydrated] = useState(false);
  const [meals, setMeals] = useState<MealEntry[]>([]);
  const [targets, setTargets] = useState<DailyTargets>(DEFAULT_TARGETS);
  const [date, setDate] = useState<string>(todayISO());

  const [analyzerOpen, setAnalyzerOpen] = useState(false);
  const [analyzerMeal, setAnalyzerMeal] = useState<MealType>("breakfast");
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Load persisted state on mount (client only).
  useEffect(() => {
    setMeals(loadMeals());
    setTargets(loadTargets());
    setHydrated(true);
  }, []);

  // Persist whenever state changes (after initial hydration).
  useEffect(() => {
    if (hydrated) saveMeals(meals);
  }, [meals, hydrated]);
  useEffect(() => {
    if (hydrated) saveTargets(targets);
  }, [targets, hydrated]);

  const dayMeals = useMemo(
    () => meals.filter((m) => m.date === date),
    [meals, date],
  );

  const totals = useMemo(
    () => sumItems(dayMeals.flatMap((m) => m.items)),
    [dayMeals],
  );

  function openAnalyzer(mealType: MealType) {
    setAnalyzerMeal(mealType);
    setAnalyzerOpen(true);
  }

  function handleSaveMeal(
    mealType: MealType,
    items: FoodItem[],
    thumbnail?: string,
  ) {
    const entry: MealEntry = {
      id: newId(),
      date,
      mealType,
      items,
      thumbnail,
      createdAt: Date.now(),
    };
    setMeals((prev) => [...prev, entry]);
    setAnalyzerOpen(false);
  }

  function handleDeleteMeal(id: string) {
    setMeals((prev) => prev.filter((m) => m.id !== id));
  }

  return (
    <div className="mx-auto min-h-screen max-w-xl px-4 pb-28 pt-6">
      {/* Header */}
      <header className="mb-5">
        <div className="flex items-center justify-between">
          <h1 className="flex items-center gap-2 text-xl font-bold text-gray-900">
            <span className="text-2xl">🍽️</span> カロリースナップ
          </h1>
          <button
            onClick={() => setSettingsOpen(true)}
            className="rounded-full p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
            aria-label="目標を設定"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
              <path
                d="M12 15a3 3 0 100-6 3 3 0 000 6z"
                stroke="currentColor"
                strokeWidth="2"
              />
              <path
                d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 11-4 0v-.09A1.65 1.65 0 008 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H2a2 2 0 110-4h.09A1.65 1.65 0 003.6 8a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06a1.65 1.65 0 001.82.33H8a1.65 1.65 0 001-1.51V2a2 2 0 114 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V8a1.65 1.65 0 001.51 1H22a2 2 0 110 4h-.09a1.65 1.65 0 00-1.51 1z"
                stroke="currentColor"
                strokeWidth="2"
              />
            </svg>
          </button>
        </div>

        {/* Date navigation */}
        <div className="mt-3 flex items-center justify-between rounded-2xl bg-white px-2 py-1.5 shadow-sm ring-1 ring-gray-100">
          <button
            onClick={() => setDate((d) => shiftDate(d, -1))}
            className="rounded-xl px-3 py-1.5 text-gray-500 hover:bg-gray-100"
            aria-label="前の日"
          >
            ‹
          </button>
          <span className="text-sm font-medium text-gray-700">
            {formatDateLabel(date)}
          </span>
          <button
            onClick={() => setDate((d) => shiftDate(d, 1))}
            disabled={date >= todayISO()}
            className="rounded-xl px-3 py-1.5 text-gray-500 hover:bg-gray-100 disabled:opacity-30"
            aria-label="次の日"
          >
            ›
          </button>
        </div>
      </header>

      <div className="space-y-4">
        <DailySummary totals={totals} targets={targets} />
        <MealList
          meals={dayMeals}
          onAdd={openAnalyzer}
          onDelete={handleDeleteMeal}
        />
      </div>

      {/* Floating add button */}
      <button
        onClick={() => openAnalyzer("breakfast")}
        className="fixed bottom-6 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full bg-green-600 px-6 py-4 font-semibold text-white shadow-lg shadow-green-600/30 transition hover:bg-green-700"
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
          <path
            d="M4 8a2 2 0 012-2h1.2a2 2 0 001.7-1l.5-.8a2 2 0 011.7-1h1.8a2 2 0 011.7 1l.5.8a2 2 0 001.7 1H18a2 2 0 012 2v8a2 2 0 01-2 2H6a2 2 0 01-2-2V8z"
            stroke="currentColor"
            strokeWidth="2"
          />
          <circle cx="12" cy="12" r="3.2" stroke="currentColor" strokeWidth="2" />
        </svg>
        写真で記録
      </button>

      {analyzerOpen && (
        <Analyzer
          defaultMealType={analyzerMeal}
          onSave={handleSaveMeal}
          onClose={() => setAnalyzerOpen(false)}
        />
      )}

      {settingsOpen && (
        <TargetsEditor
          targets={targets}
          onSave={(t) => {
            setTargets(t);
            setSettingsOpen(false);
          }}
          onClose={() => setSettingsOpen(false)}
        />
      )}
    </div>
  );
}
