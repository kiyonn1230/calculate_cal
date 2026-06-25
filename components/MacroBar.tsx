import { clamp01, round1 } from "@/lib/nutrition";

interface MacroBarProps {
  label: string;
  value: number;
  target: number;
  unit?: string;
  color: string;
}

/** Single macro nutrient progress bar (e.g. protein consumed vs target). */
export default function MacroBar({
  label,
  value,
  target,
  unit = "g",
  color,
}: MacroBarProps) {
  const progress = clamp01(target > 0 ? value / target : 0);
  const over = target > 0 && value > target;

  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between text-sm">
        <span className="font-medium text-gray-700">{label}</span>
        <span className="tabular-nums text-gray-500">
          <span className={over ? "font-semibold text-red-500" : "text-gray-800"}>
            {round1(value)}
          </span>
          {` / ${target}${unit}`}
        </span>
      </div>
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-gray-200">
        <div
          className="h-full rounded-full transition-all duration-500 ease-out"
          style={{
            width: `${progress * 100}%`,
            backgroundColor: over ? "#ef4444" : color,
          }}
        />
      </div>
    </div>
  );
}
