"use client";

import { useRef, useState } from "react";
import type { AnalysisResult, FoodItem, MealType } from "@/lib/types";
import { MEAL_EMOJI, MEAL_LABELS, MEAL_TYPES } from "@/lib/types";
import { round1, sumItems } from "@/lib/nutrition";
import { prepareImage } from "@/lib/image";

interface AnalyzerProps {
  defaultMealType: MealType;
  onSave: (mealType: MealType, items: FoodItem[], thumbnail?: string) => void;
  onClose: () => void;
}

type Stage = "select" | "analyzing" | "review";

const CONFIDENCE_LABEL: Record<AnalysisResult["confidence"], string> = {
  high: "高",
  medium: "中",
  low: "低",
};

export default function Analyzer({
  defaultMealType,
  onSave,
  onClose,
}: AnalyzerProps) {
  const [stage, setStage] = useState<Stage>("select");
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [thumbnail, setThumbnail] = useState<string | undefined>(undefined);
  const [items, setItems] = useState<FoodItem[]>([]);
  const [note, setNote] = useState<string>("");
  const [confidence, setConfidence] =
    useState<AnalysisResult["confidence"]>("medium");
  const [mealType, setMealType] = useState<MealType>(defaultMealType);

  const cameraInput = useRef<HTMLInputElement>(null);
  const libraryInput = useRef<HTMLInputElement>(null);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setError(null);
    setStage("analyzing");
    try {
      const prepared = await prepareImage(file);
      setPreview(prepared.dataUrl);
      setThumbnail(prepared.thumbnail);

      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          image: prepared.dataUrl,
          mediaType: prepared.mediaType,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "分析に失敗しました。");
      }

      const result = data as AnalysisResult;
      if (!result.isFood || result.items.length === 0) {
        setError(
          result.note ||
            "食べ物を認識できませんでした。別の写真でお試しください。",
        );
        setStage("select");
        return;
      }

      setItems(result.items);
      setNote(result.note);
      setConfidence(result.confidence);
      setStage("review");
    } catch (e) {
      setError(e instanceof Error ? e.message : "エラーが発生しました。");
      setStage("select");
    }
  }

  function updateItem(index: number, patch: Partial<FoodItem>) {
    setItems((prev) =>
      prev.map((it, i) => (i === index ? { ...it, ...patch } : it)),
    );
  }

  function removeItem(index: number) {
    setItems((prev) => prev.filter((_, i) => i !== index));
  }

  function addItem() {
    setItems((prev) => [
      ...prev,
      {
        name: "",
        quantity: "",
        calories: 0,
        protein: 0,
        fat: 0,
        carbs: 0,
        fiber: 0,
        salt: 0,
      },
    ]);
  }

  function handleSave() {
    const cleaned = items.filter((it) => it.name.trim() !== "");
    if (cleaned.length === 0) {
      setError("少なくとも1品目を入力してください。");
      return;
    }
    onSave(mealType, cleaned, thumbnail);
  }

  const totals = sumItems(items);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center">
      <div className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-xl sm:rounded-3xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
          <h2 className="text-lg font-bold">写真で記録</h2>
          <button
            onClick={onClose}
            className="rounded-full p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
            aria-label="閉じる"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path
                d="M6 6l12 12M18 6L6 18"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5">
          {error && (
            <div className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-100">
              {error}
            </div>
          )}

          {/* SELECT */}
          {stage === "select" && (
            <div className="space-y-3">
              <p className="text-sm text-gray-500">
                食事の写真を撮るか、ライブラリから選んでください。AIが料理を判別してカロリー・栄養素を推定します。
              </p>
              <button
                onClick={() => cameraInput.current?.click()}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-green-600 px-4 py-4 font-semibold text-white transition hover:bg-green-700"
              >
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M4 8a2 2 0 012-2h1.2a2 2 0 001.7-1l.5-.8a2 2 0 011.7-1h1.8a2 2 0 011.7 1l.5.8a2 2 0 001.7 1H18a2 2 0 012 2v8a2 2 0 01-2 2H6a2 2 0 01-2-2V8z"
                    stroke="currentColor"
                    strokeWidth="2"
                  />
                  <circle
                    cx="12"
                    cy="12"
                    r="3.2"
                    stroke="currentColor"
                    strokeWidth="2"
                  />
                </svg>
                カメラで撮影
              </button>
              <button
                onClick={() => libraryInput.current?.click()}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gray-100 px-4 py-4 font-semibold text-gray-700 transition hover:bg-gray-200"
              >
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                  <rect
                    x="3"
                    y="5"
                    width="18"
                    height="14"
                    rx="2"
                    stroke="currentColor"
                    strokeWidth="2"
                  />
                  <path
                    d="M3 15l5-4 4 3 3-2 6 5"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                写真を選択
              </button>

              <input
                ref={cameraInput}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={(e) => handleFile(e.target.files?.[0])}
              />
              <input
                ref={libraryInput}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleFile(e.target.files?.[0])}
              />
            </div>
          )}

          {/* ANALYZING */}
          {stage === "analyzing" && (
            <div className="flex flex-col items-center justify-center gap-4 py-10">
              {preview && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={preview}
                  alt="解析中の写真"
                  className="h-44 w-44 rounded-2xl object-cover"
                />
              )}
              <div className="flex items-center gap-2 text-gray-600">
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-green-600 border-t-transparent" />
                AIが食事を分析しています…
              </div>
            </div>
          )}

          {/* REVIEW */}
          {stage === "review" && (
            <div className="animate-fade-in space-y-4">
              <div className="flex items-center gap-3">
                {preview && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={preview}
                    alt="記録する写真"
                    className="h-16 w-16 rounded-xl object-cover"
                  />
                )}
                <div className="text-sm text-gray-600">
                  <div>
                    合計{" "}
                    <span className="font-bold text-gray-900">
                      {Math.round(totals.calories)} kcal
                    </span>
                  </div>
                  <div className="text-xs text-gray-500">
                    P {round1(totals.protein)} / F {round1(totals.fat)} / C{" "}
                    {round1(totals.carbs)} g ・ 推定精度{" "}
                    {CONFIDENCE_LABEL[confidence]}
                  </div>
                </div>
              </div>

              {note && (
                <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800 ring-1 ring-amber-100">
                  {note}
                </p>
              )}

              {/* Meal type selector */}
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  記録先
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {MEAL_TYPES.map((m) => (
                    <button
                      key={m}
                      onClick={() => setMealType(m)}
                      className={`rounded-xl py-2 text-sm transition ${
                        mealType === m
                          ? "bg-green-600 text-white"
                          : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                      }`}
                    >
                      <span className="mr-0.5">{MEAL_EMOJI[m]}</span>
                      {MEAL_LABELS[m]}
                    </button>
                  ))}
                </div>
              </div>

              {/* Editable item list */}
              <div className="space-y-3">
                {items.map((item, i) => (
                  <ItemEditor
                    key={i}
                    item={item}
                    onChange={(patch) => updateItem(i, patch)}
                    onRemove={() => removeItem(i)}
                  />
                ))}
              </div>

              <button
                onClick={addItem}
                className="w-full rounded-xl border border-dashed border-gray-300 py-2.5 text-sm font-medium text-gray-500 hover:border-gray-400 hover:text-gray-700"
              >
                ＋ 品目を追加
              </button>
            </div>
          )}
        </div>

        {/* Footer */}
        {stage === "review" && (
          <div className="border-t border-gray-100 px-5 py-4">
            <button
              onClick={handleSave}
              className="w-full rounded-2xl bg-green-600 py-3.5 font-semibold text-white transition hover:bg-green-700"
            >
              この内容で記録する
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

interface ItemEditorProps {
  item: FoodItem;
  onChange: (patch: Partial<FoodItem>) => void;
  onRemove: () => void;
}

function ItemEditor({ item, onChange, onRemove }: ItemEditorProps) {
  const numField = (
    label: string,
    key: keyof FoodItem,
    unit: string,
  ) => (
    <label className="flex flex-col gap-0.5">
      <span className="text-[11px] text-gray-400">
        {label} ({unit})
      </span>
      <input
        type="number"
        inputMode="decimal"
        min={0}
        value={item[key] as number}
        onChange={(e) =>
          onChange({ [key]: Math.max(0, parseFloat(e.target.value) || 0) })
        }
        className="w-full rounded-lg border border-gray-200 px-2 py-1.5 text-sm tabular-nums focus:border-green-500 focus:outline-none"
      />
    </label>
  );

  return (
    <div className="rounded-2xl bg-gray-50 p-3 ring-1 ring-gray-100">
      <div className="mb-2 flex items-start gap-2">
        <div className="flex-1 space-y-1.5">
          <input
            type="text"
            value={item.name}
            placeholder="料理名"
            onChange={(e) => onChange({ name: e.target.value })}
            className="w-full rounded-lg border border-gray-200 px-2.5 py-1.5 text-sm font-medium focus:border-green-500 focus:outline-none"
          />
          <input
            type="text"
            value={item.quantity}
            placeholder="量（例: 1人前 約200g）"
            onChange={(e) => onChange({ quantity: e.target.value })}
            className="w-full rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs text-gray-600 focus:border-green-500 focus:outline-none"
          />
        </div>
        <button
          onClick={onRemove}
          className="rounded-lg p-1.5 text-gray-300 hover:bg-red-50 hover:text-red-500"
          aria-label="削除"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <path
              d="M5 7h14M10 11v6M14 11v6M6 7l1 12a2 2 0 002 2h6a2 2 0 002-2l1-12M9 7V5a2 2 0 012-2h2a2 2 0 012 2v2"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {numField("カロリー", "calories", "kcal")}
        {numField("たんぱく質", "protein", "g")}
        {numField("脂質", "fat", "g")}
        {numField("炭水化物", "carbs", "g")}
        {numField("食物繊維", "fiber", "g")}
        {numField("食塩", "salt", "g")}
      </div>
    </div>
  );
}
