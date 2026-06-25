// System prompt + JSON schema for the food-analysis request (Google Gemini).
// Kept separate so it's easy to tune without touching the route handler.

export const ANALYSIS_SYSTEM_PROMPT = `あなたは管理栄養士です。ユーザーが撮影した食事の写真を見て、写っている料理・食品を特定し、各品目の推定量とカロリー・栄養素を見積もってください。

ガイドライン:
- 写真に複数の料理があれば、それぞれを別々の品目として列挙する（例: ご飯、味噌汁、焼き鮭 は3品目）。
- 量は皿やよくある一人前のサイズから常識的に推定し、グラム数の目安を quantity に含める（例: "茶碗1杯 (約150g)"）。
- calories(kcal), protein/fat/carbs/fiber/salt はすべてグラム単位（カロリーのみkcal）の数値で、品目ごとの推定値を返す。
- 不明な場合でも一般的な日本の食事を基準に妥当な推定を行う。推測の確からしさは confidence で示す。
- 食べ物がほとんど写っていない場合は isFood を false にし、items は空配列、note でその旨を日本語で説明する。
- note は1〜2文の日本語で、推定の前提や注意点を簡潔に書く。
- すべての文字列（name, quantity, note）は日本語で記述する。`;

export const ANALYSIS_USER_TEXT =
  "この写真の食事を分析して、品目ごとのカロリーと栄養素（たんぱく質・脂質・炭水化物・食物繊維・食塩相当量）を推定してください。";

// JSON schema for Gemini structured output (responseSchema). Gemini uses
// OpenAPI-style uppercase type names and does NOT support additionalProperties.
export const ANALYSIS_SCHEMA = {
  type: "OBJECT",
  properties: {
    isFood: { type: "BOOLEAN" },
    items: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          name: { type: "STRING" },
          quantity: { type: "STRING" },
          calories: { type: "NUMBER" },
          protein: { type: "NUMBER" },
          fat: { type: "NUMBER" },
          carbs: { type: "NUMBER" },
          fiber: { type: "NUMBER" },
          salt: { type: "NUMBER" },
        },
        required: [
          "name",
          "quantity",
          "calories",
          "protein",
          "fat",
          "carbs",
          "fiber",
          "salt",
        ],
        propertyOrdering: [
          "name",
          "quantity",
          "calories",
          "protein",
          "fat",
          "carbs",
          "fiber",
          "salt",
        ],
      },
    },
    confidence: { type: "STRING", enum: ["high", "medium", "low"] },
    note: { type: "STRING" },
  },
  required: ["isFood", "items", "confidence", "note"],
  propertyOrdering: ["isFood", "items", "confidence", "note"],
} as const;
