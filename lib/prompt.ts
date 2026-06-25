// System prompt + JSON schema for the food-analysis request.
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

// JSON schema for structured output. Note structured-output schemas must set
// additionalProperties:false and list every property in `required`; numeric and
// string constraints (min/max/minLength) are NOT supported, so they are omitted.
export const ANALYSIS_SCHEMA = {
  type: "object",
  properties: {
    isFood: {
      type: "boolean",
      description: "写真に食べ物が写っているか",
    },
    items: {
      type: "array",
      description: "特定した料理・食品の一覧",
      items: {
        type: "object",
        properties: {
          name: { type: "string", description: "料理名・食品名（日本語）" },
          quantity: {
            type: "string",
            description: "推定量（例: 茶碗1杯 (約150g)）",
          },
          calories: { type: "number", description: "エネルギー(kcal)" },
          protein: { type: "number", description: "たんぱく質(g)" },
          fat: { type: "number", description: "脂質(g)" },
          carbs: { type: "number", description: "炭水化物(g)" },
          fiber: { type: "number", description: "食物繊維(g)" },
          salt: { type: "number", description: "食塩相当量(g)" },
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
        additionalProperties: false,
      },
    },
    confidence: {
      type: "string",
      enum: ["high", "medium", "low"],
      description: "推定の確からしさ",
    },
    note: { type: "string", description: "ユーザー向けの短い補足（日本語）" },
  },
  required: ["isFood", "items", "confidence", "note"],
  additionalProperties: false,
} as const;
