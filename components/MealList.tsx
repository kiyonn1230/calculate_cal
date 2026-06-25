import type { MealEntry, MealType } from "@/lib/types";
import { MEAL_EMOJI, MEAL_LABELS, MEAL_TYPES } from "@/lib/types";
import { round1, sumItems } from "@/lib/nutrition";

interface MealListProps {
  meals: MealEntry[];
  onAdd: (mealType: MealType) => void;
  onDelete: (id: string) => void;
}

/** The day's log, grouped into breakfast / lunch / dinner / snack sections. */
export default function MealList({ meals, onAdd, onDelete }: MealListProps) {
  return (
    <div className="space-y-3">
      {MEAL_TYPES.map((mealType) => {
        const entries = meals.filter((m) => m.mealType === mealType);
        const items = entries.flatMap((e) => e.items);
        const totals = sumItems(items);

        return (
          <section
            key={mealType}
            className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-gray-100"
          >
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 font-bold text-gray-800">
                <span className="text-xl">{MEAL_EMOJI[mealType]}</span>
                {MEAL_LABELS[mealType]}
                <span className="text-sm font-normal text-gray-400">
                  {Math.round(totals.calories)} kcal
                </span>
              </h3>
              <button
                onClick={() => onAdd(mealType)}
                className="rounded-full bg-green-50 px-3 py-1 text-sm font-medium text-green-700 transition hover:bg-green-100"
              >
                ＋ 追加
              </button>
            </div>

            {entries.length === 0 ? (
              <p className="mt-3 text-sm text-gray-400">まだ記録がありません。</p>
            ) : (
              <ul className="mt-3 space-y-3">
                {entries.map((entry) => (
                  <li key={entry.id} className="flex gap-3">
                    {entry.thumbnail && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={entry.thumbnail}
                        alt=""
                        className="h-12 w-12 shrink-0 rounded-xl object-cover"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      {entry.items.map((it, i) => (
                        <div
                          key={i}
                          className="flex items-baseline justify-between gap-2 text-sm"
                        >
                          <span className="truncate text-gray-700">
                            {it.name}
                            {it.quantity && (
                              <span className="ml-1 text-xs text-gray-400">
                                {it.quantity}
                              </span>
                            )}
                          </span>
                          <span className="shrink-0 tabular-nums text-gray-500">
                            {Math.round(it.calories)} kcal
                          </span>
                        </div>
                      ))}
                      <div className="mt-1 text-xs text-gray-400">
                        P {round1(sumItems(entry.items).protein)} / F{" "}
                        {round1(sumItems(entry.items).fat)} / C{" "}
                        {round1(sumItems(entry.items).carbs)} g
                      </div>
                    </div>
                    <button
                      onClick={() => onDelete(entry.id)}
                      className="self-start rounded-lg p-1 text-gray-300 hover:bg-red-50 hover:text-red-500"
                      aria-label="記録を削除"
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                        <path
                          d="M6 6l12 12M18 6L6 18"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                        />
                      </svg>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}
