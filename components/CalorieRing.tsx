import { clamp01 } from "@/lib/nutrition";

interface CalorieRingProps {
  consumed: number;
  target: number;
}

/** Circular progress ring showing calories consumed vs. target. */
export default function CalorieRing({ consumed, target }: CalorieRingProps) {
  const size = 200;
  const stroke = 16;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = clamp01(target > 0 ? consumed / target : 0);
  const dash = circumference * progress;
  const remaining = Math.round(target - consumed);
  const over = remaining < 0;

  return (
    <div className="relative inline-flex items-center justify-center">
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#e5e7eb"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={over ? "#ef4444" : "#16a34a"}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circumference}`}
          className="transition-all duration-500 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-4xl font-bold tabular-nums">
          {Math.round(consumed)}
        </span>
        <span className="text-xs text-gray-500">/ {target} kcal</span>
        <span
          className={`mt-1 text-sm font-medium ${
            over ? "text-red-500" : "text-green-600"
          }`}
        >
          {over ? `${Math.abs(remaining)} kcal 超過` : `あと ${remaining} kcal`}
        </span>
      </div>
    </div>
  );
}
