"use client";

import { useState } from "react";
import type { DailyTargets } from "@/lib/types";

interface TargetsEditorProps {
  targets: DailyTargets;
  onSave: (targets: DailyTargets) => void;
  onClose: () => void;
}

/** Modal for editing the daily calorie / PFC goals. */
export default function TargetsEditor({
  targets,
  onSave,
  onClose,
}: TargetsEditorProps) {
  const [draft, setDraft] = useState<DailyTargets>(targets);

  function update(key: keyof DailyTargets, value: string) {
    setDraft((prev) => ({
      ...prev,
      [key]: Math.max(0, parseFloat(value) || 0),
    }));
  }

  const field = (label: string, key: keyof DailyTargets, unit: string) => (
    <label className="flex items-center justify-between gap-3">
      <span className="text-sm text-gray-700">{label}</span>
      <span className="flex items-center gap-1.5">
        <input
          type="number"
          inputMode="decimal"
          min={0}
          value={draft[key]}
          onChange={(e) => update(key, e.target.value)}
          className="w-24 rounded-lg border border-gray-200 px-3 py-1.5 text-right text-sm tabular-nums focus:border-green-500 focus:outline-none"
        />
        <span className="w-10 text-sm text-gray-400">{unit}</span>
      </span>
    </label>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center">
      <div className="w-full max-w-sm rounded-t-3xl bg-white p-6 shadow-xl sm:rounded-3xl">
        <h2 className="mb-4 text-lg font-bold">1日の目標</h2>
        <div className="space-y-4">
          {field("カロリー", "calories", "kcal")}
          {field("たんぱく質", "protein", "g")}
          {field("脂質", "fat", "g")}
          {field("炭水化物", "carbs", "g")}
        </div>
        <div className="mt-6 flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 rounded-2xl bg-gray-100 py-3 font-medium text-gray-600 hover:bg-gray-200"
          >
            キャンセル
          </button>
          <button
            onClick={() => onSave(draft)}
            className="flex-1 rounded-2xl bg-green-600 py-3 font-semibold text-white hover:bg-green-700"
          >
            保存
          </button>
        </div>
      </div>
    </div>
  );
}
