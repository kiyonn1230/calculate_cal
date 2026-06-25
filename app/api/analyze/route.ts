import { NextResponse } from "next/server";
import type { AnalysisResult, FoodItem } from "@/lib/types";
import {
  ANALYSIS_SCHEMA,
  ANALYSIS_SYSTEM_PROMPT,
  ANALYSIS_USER_TEXT,
} from "@/lib/prompt";

export const runtime = "nodejs";
// Vision analysis can take a little while; allow up to 60s.
export const maxDuration = 60;

// Free-tier-friendly Gemini model. Override with GEMINI_MODEL if desired
// (e.g. gemini-2.0-flash). The API key is read from GEMINI_API_KEY.
const MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";

const ALLOWED_MEDIA_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
] as const;

type AllowedMediaType = (typeof ALLOWED_MEDIA_TYPES)[number];

function isAllowedMediaType(v: unknown): v is AllowedMediaType {
  return (
    typeof v === "string" &&
    (ALLOWED_MEDIA_TYPES as readonly string[]).includes(v)
  );
}

function toNumber(v: unknown): number {
  const n = typeof v === "string" ? parseFloat(v) : (v as number);
  return Number.isFinite(n) ? Math.max(0, n) : 0;
}

/** Coerce raw model JSON into a well-formed AnalysisResult. */
function normalize(raw: unknown): AnalysisResult {
  const obj = (raw ?? {}) as Record<string, unknown>;
  const rawItems = Array.isArray(obj.items) ? obj.items : [];
  const items: FoodItem[] = rawItems.map((it) => {
    const r = (it ?? {}) as Record<string, unknown>;
    return {
      name: String(r.name ?? "不明な料理"),
      quantity: String(r.quantity ?? ""),
      calories: toNumber(r.calories),
      protein: toNumber(r.protein),
      fat: toNumber(r.fat),
      carbs: toNumber(r.carbs),
      fiber: toNumber(r.fiber),
      salt: toNumber(r.salt),
    };
  });
  const confidence =
    obj.confidence === "high" || obj.confidence === "low"
      ? obj.confidence
      : "medium";
  return {
    isFood: obj.isFood !== false && items.length > 0 ? true : Boolean(obj.isFood),
    items,
    confidence,
    note: typeof obj.note === "string" ? obj.note : "",
  };
}

interface GeminiResponse {
  candidates?: {
    content?: { parts?: { text?: string }[] };
    finishReason?: string;
  }[];
  promptFeedback?: { blockReason?: string };
  error?: { message?: string; status?: string };
}

export async function POST(req: Request) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          "GEMINI_API_KEY が設定されていません。Vercel の環境変数（またはローカルの .env.local）にキーを設定してください。",
      },
      { status: 503 },
    );
  }

  let body: { image?: unknown; mediaType?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "リクエストの解析に失敗しました。" },
      { status: 400 },
    );
  }

  const { image, mediaType } = body;
  if (typeof image !== "string" || image.length === 0) {
    return NextResponse.json(
      { error: "画像データがありません。" },
      { status: 400 },
    );
  }
  if (!isAllowedMediaType(mediaType)) {
    return NextResponse.json(
      { error: "対応していない画像形式です（JPEG/PNG/WebP/HEIC のみ）。" },
      { status: 400 },
    );
  }

  // Strip a possible data-URL prefix; the API wants bare base64.
  const base64 = image.includes(",") ? image.split(",")[1] : image;

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;

  const payload = {
    systemInstruction: {
      parts: [{ text: ANALYSIS_SYSTEM_PROMPT }],
    },
    contents: [
      {
        role: "user",
        parts: [
          { inline_data: { mime_type: mediaType, data: base64 } },
          { text: ANALYSIS_USER_TEXT },
        ],
      },
    ],
    generationConfig: {
      responseMimeType: "application/json",
      responseSchema: ANALYSIS_SCHEMA,
      temperature: 0.4,
    },
  };

  let res: Response;
  try {
    res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify(payload),
    });
  } catch {
    return NextResponse.json(
      { error: "分析サービスに接続できませんでした。通信環境を確認してください。" },
      { status: 502 },
    );
  }

  let data: GeminiResponse;
  try {
    data = (await res.json()) as GeminiResponse;
  } catch {
    return NextResponse.json(
      { error: "分析サービスから不正な応答が返りました。" },
      { status: 502 },
    );
  }

  if (!res.ok) {
    if (res.status === 400 || res.status === 401 || res.status === 403) {
      return NextResponse.json(
        { error: "APIキーが無効か権限がありません。設定を確認してください。" },
        { status: 502 },
      );
    }
    if (res.status === 429) {
      return NextResponse.json(
        {
          error:
            "無料枠の上限に達したか、リクエストが多すぎます。少し待って再試行してください。",
        },
        { status: 429 },
      );
    }
    return NextResponse.json(
      { error: `分析サービスでエラーが発生しました (${res.status})。` },
      { status: 502 },
    );
  }

  // Safety / policy block.
  if (data.promptFeedback?.blockReason) {
    return NextResponse.json(
      { error: "この画像は分析できませんでした。別の写真をお試しください。" },
      { status: 422 },
    );
  }

  const text = data.candidates?.[0]?.content?.parts
    ?.map((p) => p.text ?? "")
    .join("")
    .trim();

  if (!text) {
    return NextResponse.json(
      { error: "分析結果を取得できませんでした。もう一度お試しください。" },
      { status: 502 },
    );
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return NextResponse.json(
      { error: "分析結果の形式が不正でした。もう一度お試しください。" },
      { status: 502 },
    );
  }

  return NextResponse.json(normalize(parsed));
}
