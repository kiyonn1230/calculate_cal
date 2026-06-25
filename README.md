# カロリースナップ 🍽️

食事の写真を撮るだけで、AI（Google Gemini Vision）が料理を判別し、カロリーと栄養素（PFC・食物繊維・食塩）を自動で推定・記録する「あすけん」風の Web アプリです。Gemini API の無料枠で運用できます。

## 主な機能

- 📸 **写真でカロリー推定** — カメラ撮影またはライブラリの写真から、料理ごとのカロリー・たんぱく質・脂質・炭水化物・食物繊維・食塩相当量を推定
- ✏️ **推定結果の編集** — 品目・量・数値をその場で修正してから記録
- 🍱 **食事区分** — 朝食 / 昼食 / 夕食 / 間食ごとに記録
- 🎯 **1日の目標とPFCバランス** — カロリーリングとマクロ栄養素のプログレスバーで達成状況を可視化
- 📅 **日付ごとの記録** — 過去の日も振り返り可能
- 💾 **ローカル保存** — データはブラウザの localStorage に保存（サーバー/DB 不要）

## 技術スタック

- [Next.js](https://nextjs.org/)（App Router）+ TypeScript
- Tailwind CSS v4
- [Google Gemini](https://ai.google.dev/) Vision API（`gemini-2.5-flash`、構造化JSON出力、無料枠あり）

## セットアップ

### 1. 依存関係のインストール

```bash
npm install
```

### 2. API キーの設定

[Google AI Studio](https://aistudio.google.com/apikey) で**無料**の API キーを取得し、`.env.local` を作成します。

```bash
cp .env.example .env.local
# .env.local を編集して GEMINI_API_KEY を設定
```

```
GEMINI_API_KEY=AIza...
# 任意: モデルを変更する場合（gemini-2.0-flash なども可）
# GEMINI_MODEL=gemini-2.5-flash
```

> API キーが未設定でもアプリは起動しますが、写真分析の実行時にエラーメッセージが表示されます。

### 3. 開発サーバーの起動

```bash
npm run dev
```

ブラウザで http://localhost:3000 を開きます。スマートフォンのブラウザならカメラ撮影も利用できます。

### 本番ビルド

```bash
npm run build
npm start
```

## 仕組み

1. ブラウザで写真を選択/撮影 → クライアント側で 1024px に縮小（`lib/image.ts`）
2. base64 にして `/api/analyze`（`app/api/analyze/route.ts`）へ送信
3. サーバーが Gemini Vision に画像を渡し、`responseSchema`（JSON スキーマ）で構造化された栄養データを取得
4. 結果を画面で確認・編集して記録、`localStorage` に保存

## ディレクトリ構成

```
app/
  api/analyze/route.ts   # Gemini Vision を呼ぶ API ルート
  page.tsx               # メイン画面（ダッシュボード）
  layout.tsx, globals.css
components/
  Analyzer.tsx           # 撮影 → 分析 → 編集 → 保存のフロー
  DailySummary.tsx       # カロリーリング + PFC バー
  CalorieRing.tsx, MacroBar.tsx
  MealList.tsx           # 食事区分ごとの記録一覧
  TargetsEditor.tsx      # 目標値の編集
lib/
  types.ts               # 型定義
  nutrition.ts           # 集計・PFC 計算・目標値
  storage.ts             # localStorage 永続化
  image.ts               # 画像の縮小・サムネイル生成
  prompt.ts              # システムプロンプト + JSON スキーマ
```

## 注意事項

- カロリー・栄養素は AI による**推定値**であり、正確な数値を保証するものではありません。医療・治療目的での利用は避けてください。
- 写真は分析のため Google Gemini API に送信されます。
- Gemini の無料枠にはレート上限（1分あたりのリクエスト数など）があります。個人利用なら通常は問題ありません。
