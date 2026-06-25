import { NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import type { AnalysisResult, FoodItem } from "@/lib/types";
import {
  ANALYSIS_SCHEMA,
  ANALYSIS_SYSTEM_PROMPT,
  ANALYSIS_USER_TEXT,
} from "@/lib/prompt";

export const runtime = "nodejs";
// Vision analysis can take a little while; allow up to 60s.
export const maxDuration = 60;

const MODEL = process.env.ANTHROPIC_MODEL || "claude-opus-4-8";

const ALLOWED_MEDIA_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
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

export async function POST(req: Request) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          "ANTHROPIC_API_KEY が設定されていません。.env.local にキーを設定してサーバーを再起動してください。",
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
      { error: "対応していない画像形式です（JPEG/PNG/WebP/GIF のみ）。" },
      { status: 400 },
    );
  }

  // Strip a possible data-URL prefix; the API wants bare base64.
  const base64 = image.includes(",") ? image.split(",")[1] : image;

  const client = new Anthropic({ apiKey });

  try {
    const message = await client.messages.create({
      model: MODEL,
      max_tokens: 4096,
      system: ANALYSIS_SYSTEM_PROMPT,
      // Constrain the response to our JSON schema so the first text block is
      // guaranteed-valid JSON we can parse.
      output_config: {
        format: {
          type: "json_schema",
          schema: ANALYSIS_SCHEMA,
        },
      },
      messages: [
        {
          role: "user",
          content: [
            {
              type: "image",
              source: {
                type: "base64",
                media_type: mediaType,
                data: base64,
              },
            },
            { type: "text", text: ANALYSIS_USER_TEXT },
          ],
        },
      ],
    });

    if (message.stop_reason === "refusal") {
      return NextResponse.json(
        { error: "この画像は分析できませんでした。別の写真をお試しください。" },
        { status: 422 },
      );
    }

    const textBlock = message.content.find((b) => b.type === "text");
    if (!textBlock || textBlock.type !== "text") {
      return NextResponse.json(
        { error: "分析結果を取得できませんでした。" },
        { status: 502 },
      );
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(textBlock.text);
    } catch {
      return NextResponse.json(
        { error: "分析結果の形式が不正でした。もう一度お試しください。" },
        { status: 502 },
      );
    }

    const result = normalize(parsed);
    return NextResponse.json(result);
  } catch (err: unknown) {
    // Map common Anthropic SDK errors to friendly messages.
    if (err instanceof Anthropic.APIError) {
      const status = err.status ?? 500;
      if (status === 401) {
        return NextResponse.json(
          { error: "APIキーが無効です。設定を確認してください。" },
          { status: 502 },
        );
      }
      if (status === 429) {
        return NextResponse.json(
          { error: "リクエストが多すぎます。少し待って再試行してください。" },
          { status: 429 },
        );
      }
      return NextResponse.json(
        { error: `分析サービスでエラーが発生しました (${status})。` },
        { status: 502 },
      );
    }
    console.error("analyze route error:", err);
    return NextResponse.json(
      { error: "予期しないエラーが発生しました。" },
      { status: 500 },
    );
  }
}
