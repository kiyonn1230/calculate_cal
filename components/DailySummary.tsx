import type { DailyTargets, NutritionTotals } from "@/lib/types";
import { pfcRatio, round1 } from "@/lib/nutrition";
import CalorieRing from "./CalorieRing";
import MacroBar from "./MacroBar";

interface DailySummaryProps {
  totals: NutritionTotals;
  targets: DailyTargets;
}

/** Top-of-page summary card: calorie ring + PFC bars + extras. */
export default function DailySummary({ totals, targets }: DailySummaryProps) {
  const ratio = pfcRatio(totals);

  return (
    <section className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-gray-100">
      <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center sm:gap-8">
        <CalorieRing consumed={totals.calories} target={targets.calories} />

        <div className="w-full flex-1 space-y-4">
          <MacroBar
            label="たんぱく質 P"
            value={totals.protein}
            target={targets.protein}
            color="#f59e0b"
          />
          <MacroBar
            label="脂質 F"
            value={totals.fat}
            target={targets.fat}
            color="#ec4899"
          />
          <MacroBar
            label="炭水化物 C"
            value={totals.carbs}
            target={targets.carbs}
            color="#3b82f6"
          />

          <div className="flex flex-wrap gap-x-6 gap-y-1 pt-1 text-sm text-gray-600">
            <span>
              PFCバランス{" "}
              <span className="font-medium text-gray-800">
                {ratio.protein}:{ratio.fat}:{ratio.carbs}
              </span>
            </span>
            <span>
              食物繊維{" "}
              <span className="font-medium text-gray-800">
                {round1(totals.fiber)}g
              </span>
            </span>
            <span>
              食塩{" "}
              <span className="font-medium text-gray-800">
                {round1(totals.salt)}g
              </span>
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
