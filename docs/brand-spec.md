# Brand Specification (Layer 1) 仕様書

## 1. 概要とアーキテクチャ

### 1.1 `BRAND.md` の位置づけ
`BRAND.md` は、メタ・デザインシステムハーネスにおける最上位概念である **Layer 1（ブランドの憲法・シード定義）** です。
本リポジトリのハーネス（生成・検証・ビルドエンジン）は特定のブランドに依存しない汎用的な設計になっており、**ルートディレクトリにある `BRAND.md` を差し替えるだけで、異なるブランドのデザインシステム（DTCGトークン、コンポーネント契約、CSS、カタログ、ガイドライン）を同等品質で自動構築・再現** できます。

```
┌─────────────────────────────────────────────────────────────────────────┐
│ Layer 1: BRAND.md (Brand Specification & Core Seeds)                   │
│   - Frontmatter: 数理的シード (Colors, Typography, Shape, Spacing)      │
│   - Body Markdown: 自然言語の意図 (情景, レイヤー構造, 規律)            │
└────────────────────────────────────┬────────────────────────────────────┘
                                     │ generator.ts / brand-validator.ts
                                     ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ Layer 2: DTCG Tokens & Component Contracts (JSON Schema)                │
│   - tokens/primitive.json, semantic-*.json, components/*.json          │
└────────────────────────────────────┬────────────────────────────────────┘
                                     │ validator.ts / a11y-validator.ts
                                     ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ Layer 3: Web Platform Deliverables & Live Catalog                       │
│   - @layer CSS (Base, Tokens, Components) / Live Styleguide             │
└─────────────────────────────────────────────────────────────────────────┘
```

### 1.2 なぜ Markdown + Frontmatter のハイブリッド形式なのか
- **Frontmatter (YAML)**: ハーネス（プログラム）が機械的に解釈し、OKLCH カラースケールやフォント・角丸・余白のベーストークンを自動合成するための厳格な構造化データ。
- **Body (Markdown)**: 単純な数値では表現しきれない「ブランドの世界観」「朝と夜の情景」「レイヤー構造と配色の意図」「演出の規律」を自然言語で記述する設計憲法。AI アシスタントや人間がデザイントークンの微調整や新規コンポーネントを追加する際の指針となります。

---

## 2. Frontmatter（構造化シードパラメータ）仕様

`BRAND.md` の冒頭に `---` で囲まれた YAML 形式で記述します。

```yaml
---
name: milklab
title: Milk & Coffee
version: 1.0.0

seeds:
  colors:
    milk: "#fbfbfc"
    cafe: "#735f4c"
    sky: "#5290d2"
    patisserie: "#f58814"
    berry: "#d8476a"
    herb: "#42a182"
    lavender: "#926bba"
    primary: "{seeds.colors.sky}"
    neutral: "{seeds.colors.cafe}"
    secondary: "{seeds.colors.lavender}"
    tertiary: "{seeds.colors.patisserie}"
    success: "{seeds.colors.herb}"
    warning: "{seeds.colors.patisserie}"
    danger: "{seeds.colors.berry}"

  typography:
    sans: "'Outfit', 'Noto Sans JP', 'Hiragino Kaku Gothic ProN', sans-serif"
    mono: "'Fira Code', 'JetBrains Mono', 'Menlo', 'Monaco', 'Consolas', monospace"
    base_size_px: 16
    scale_ratio: 1.25
    google_fonts_url: "https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;500;600;700&family=Outfit:wght@400;500;600;700&family=Fira+Code:wght@400;500&display=swap"

  shape:
    style: "fluid-capsule"
    base_radius_px: 8
    container_radius_px: 12
    capsule_radius_px: 9999

  spacing:
    grid_px: 4
    micro_offsets: [1, 2, 3]
---
```

### 2.1 メタデータ項目

| フィールド | 型 | 必須 | デフォルト値 | 説明 |
| :--- | :--- | :---: | :--- | :--- |
| `name` | string | **必須** | - | システム識別子。英小文字・数字・ハイフン・アンダースコアのみ（例: `milklab`, `my-brand`）。 |
| `title` | string | 任意 | `name` と同じ | ブランドの正式表示名（例: `Milk & Coffee`）。カタログのタイトルやヘッダーに表示されます。 |
| `version` | string | 任意 | `1.0.0` | ブランド仕様のセマンティックバージョニング。 |

### 2.2 `seeds.colors`（カラーシード）

ブランドの核となる色相・トーンを定義します。

| フィールド | 型 | 必須 | デフォルト値 / 自動導出ルール | 説明 |
| :--- | :--- | :---: | :--- | :--- |
| `primary` | string | **必須** | - | 主要アクション（CTAボタン、重要リンク等）の色。直接 Hex またはエイリアス。 |
| `neutral` | string | 任意 | OKLCH調和グレー ($C \le 0.025$) | 基本テキスト、境界線、ダークテーマ背景のベースとなる色。省略時は `primary` のニュアンスに合わせた上品なグレーを自動合成。 |
| `secondary` | string | 任意 | OKLCH類似色 (+45°) | サブアクセントトーン（第2のブランドカラー）。省略時は `primary` から色相移動して自動合成。 |
| `tertiary` | string | 任意 | OKLCH補色 (+180°) | 第3のブランドカラー。省略時は `primary` の対比色相から自動合成。 |
| `success` | string | 任意 | OKLCH適合グリーン | 成功・完了ステータス色。省略時は `primary` のトーン感に合わせたグリーンを自動導出。 |
| `warning` | string | 任意 | OKLCH適合アンバー | 警告・注意ステータス色。省略時は `primary` のトーン感に合わせたアンバーを自動導出。 |
| `danger` | string | 任意 | OKLCH適合クリムゾン | エラー・危険ステータス色。省略時は `primary` のトーン感に合わせたクリムゾンを自動導出。 |
| *（任意個別パレット）* | string | 任意 | - | ブランド固有の語彙パレット（例: `milk`, `cafe`, `sky` 等）。何個でも定義可能。 |

> **エイリアス参照構文**:
> `seeds.colors` 内部では、`"{seeds.colors.sky}"` のように他のシードカラーへの参照が可能です。パーサーが自動的に循環参照なく解決します。

### 2.3 `seeds.typography`（タイポグラフィシード）

| フィールド | 型 | 必須 | デフォルト値 | 説明 |
| :--- | :--- | :---: | :--- | :--- |
| `sans` | string | 任意 | `sans-serif` | 基本のサンセリフフォントスタック。 |
| `mono` | string | 任意 | `'Fira Code', monospace` | 等幅（コード）フォントスタック。 |
| `base_size_px` | number | 任意 | `16` | ルートフォントサイズ（px）。 |
| `scale_ratio` | number | 任意 | `1.25` (Major Third) | 見出しスケールの拡大比率。 |
| `google_fonts_url` | string | 任意 | - | カタログ表示時に動的 `<link>` 注入される Google Fonts の CSS URL。 |

### 2.4 `seeds.shape`（形状・角丸シード）

| フィールド | 型 | 必須 | デフォルト値 | 対応トークン | 説明 |
| :--- | :--- | :---: | :--- | :--- | :--- |
| `style` | string | 任意 | `fluid-capsule` | 形状スタイルの名称（`fluid-capsule`, `rounded`, `sharp` 等）。 |
| `base_radius_px` | number | 任意 | `8` | `borderRadius.base.md` | ボタンや入力欄などの基本要素の角丸。 |
| `container_radius_px`| number | 任意 | `12` | `borderRadius.base.lg` | カードやモーダルなどの外枠コンテナの角丸。 |
| `capsule_radius_px` | number | 任意 | `9999` | `borderRadius.base.full` | ピル型バッジ・ボタン用の完全な丸み。 |

### 2.5 `seeds.spacing`（スペーシングシード）

| フィールド | 型 | 必須 | デフォルト値 | 説明 |
| :--- | :--- | :---: | :--- | :--- |
| `grid_px` | number | 任意 | `4` | 基準となる静的グリッド幅（4px）。 |
| `micro_offsets` | number[] | 任意 | `[1, 2, 3]` | 錯視調整用の微小オフセットピクセル配列。 |

---

## 3. フォールバックマトリクス（未定義時の挙動）

| 項目 | 状態 | ハーネスの処理 | 理由 / アクション |
| :--- | :---: | :--- | :--- |
| `name` | 欠落 | 🚨 **エラー停止 (Exit 1)** | システムを識別する一意キーのため必須。ユーザーに修正を差し戻す。 |
| `seeds.colors.primary` | 欠落 | 🚨 **エラー停止 (Exit 1)** | プライマリ色がなければブランドが成立しないため必須。 |
| `seeds.colors.neutral` | 欠落 | ℹ️ **自動導出適用** | 省略時は `primary` に調和した OKLCH 微量彩度グレーを自動適用。 |
| `secondary / tertiary / success / warning / danger` | 欠落 | ⚠️ **警告表示 ＋ 自動導出** | `primary` の OKLCH 色相・トーンから全自動で調和カラーを生成して継続。 |
| `typography.*` | 欠落 | ℹ️ **デフォルト値適用** | `sans-serif` (16px / 1.25) を安全に適用。 |
| `shape.*` | 欠落 | ℹ️ **デフォルト値適用** | 8px (md) / 12px (lg) / 9999px (full) を安全に適用。 |
| `spacing.*` | 欠落 | ℹ️ **デフォルト値適用** | 4px グリッド ＋ [1, 2, 3]px 錯視補正を安全に適用。 |

---

## 4. ハーネス処理フローと変換ルール

`BRAND.md` が入力されると、ハーネスは以下の順序で完全に自動処理します。

```
BRAND.md
  │
  ├─ 1. brand-validator.ts (検証 & デフォルト補完)
  │
  ├─ 2. generator.ts (OKLCH 知覚均等スケール合成 -> primitive.json)
  │
  ├─ 3. validator.ts (JSON Schema & DTCG 構文検証)
  │
  ├─ 4. a11y-validator.ts (WCAG 4.5:1 / 3.0:1 コントラスト全ペア検証)
  │
  └─ 5. transpilers/css-variables.ts (@layer CSS & catalog.json 生成)
```

### 4.1 OKLCH 知覚均等カラースケール生成アルゴリズム
`generator.ts` は、入力された任意の Hex カラーから **W3C CSS Color 4 OKLCH 色空間** を用いて、人間の知覚に最適化された 11 段階（50〜950）のトーンスケールを自動合成します。

- **目標知覚明度（Target Lightness Curve）**:
  - `50`: L = 0.97 （極淡背景・ティント用）
  - `100`: L = 0.93 （薄いコンテナ背景）
  - `200`: L = 0.86 （淡いボーダー・バッジ）
  - `300`: L = 0.77 （補助枠線）
  - `400`: L = 0.66 （中明度アクセント）
  - `500`: L = 0.55 （標準アクセント）
  - `600`: L = 0.45 （コントラスト背景）
  - `700`: L = 0.36 （テキスト用高コントラスト色）
  - `800`: L = 0.27 （濃色テキスト）
  - `900`: L = 0.18 （最濃色テキスト・反転背景）
  - `950`: L = 0.11 （最深色）
- **特徴**:
  - 白（`#ffffff`）や黒（`#140e0b`）などの極端な明度のシードカラーが渡された場合でも、同一色が重複せず、滑らかなグレースケール／ダークスケールが自動生成されます。
  - パステルカラーやディープカラーであっても、明度50%の前提にとらわれず均等なグラデーションが担保されます。

### 4.2 コントラスト比自動検証（`a11y-validator.ts`）
生成されたトークンを用いて、Light / Dark 両モードにおける全コンポーネント（Button, Badge, Card, Heading, Input 等）の「文字色 × 背景色」の組み合わせ（計46ペア以上）について、アルファブレンドを考慮した実効コントラスト比を計算し、**WCAG 2.1 AA 基準（通常テキスト 4.5:1 / 大テキスト・UI 3.0:1）** をクリアしているかを検証します。

### 4.3 CSS トランスパイルとカタログ生成
- CSS カスケードレイヤー（`@layer base`, `@layer tokens`, `@layer components`）を出力。
- Button / Badge などの直交バリアント合成（Orthogonal Variant Synthesis）および Card の変数オーケストレーションを自動解決。
- `app.js` が参照する `catalog.json` を同期生成し、ブラウザ上でリアルタイムプレビューを可能にします。

### 4.4 グラデーション指定時のソリッドカラー・フォールバック機構
ブランド仕様やコンポーネント契約において背景にグラデーション（`$type: "gradient"`）が指定された場合、ハーネスは自動的に**プログレッシブ・エンハンスメント構文（二重出力）**を生成します。

- **CSS 出力例**:
  ```css
  /* ① ソリッドカラー・フォールバック（グラデーション非対応、印刷、OSハイコントラストモード用） */
  background-color: var(--color-bg-primary);
  /* ② グラデーション（対応ブラウザでの前面重畳） */
  background-image: linear-gradient(135deg, var(--color-base-sky-600), var(--color-base-lavender-500));
  ```
- **フォールバック解決優先度**:
  1. トークン定義で明示された `fallback` プロパティ値
  2. 未指定時はグラデーションの始点色 `from` または同ロールのセマンティック背景色

---

## 5. Body（自然言語ブランドコンセプト）記述ガイドライン

`BRAND.md` の本文には、ブランドの設計思想を自然言語で記述します。基本の 7 セクションに加え、具体的なコンポーネントへの要望がある場合は第 8 セクションをオプショナルとして追加できます。

### セクション構成一覧

1. **`## 1. 全体コンセプト`**:
   - ブランドのテーマ、キーワード、印象（クリア、オーガニック、親しみやすさ等）を簡潔に定義。
2. **`## 2. ２つの時間のストーリーと情景`**:
   - Light テーマと Dark テーマを単なる明度反転ではなく、「どのような時間・情景・感情を表現するのか」をストーリーとして記述。
3. **`## 3. レイヤー構造と基本配色方針 (Layer & Semantic Foundations)`**:
   - **Canvas 背景 (`background.base`)**、**Surface レイヤー (`background.surface`)**、**Text (`text.base`, `text.muted`)** の組み合わせと役割分担を Light / Dark それぞれについて明記。
4. **`## 4. カラーパレットの意図 (Color Intent)`**:
   - `seeds.colors` で定義した各色相が、生活空間やストーリーの何を象徴しているかを説明。
5. **`## 5. 形状と空間の意図 (Shape & Spacing Philosophy)`**:
   - 角丸の適用基準（柔らかさ vs 規律）、Glassmorphism（すりガラス）の使い所、4層ハイブリッドスペーシング（Static, Micro, Em, Fluid）の運用ルール。
6. **`## 6. タイポグラフィとフォント構成 (Typography & Hierarchy)`**:
   - 書体の選定理由と階層化ルール。
7. **`## 7. 演出の規律と引き算の美学 (Zero-Noise & Minimalist Directives)`**:
   - 装飾的ノイズの排除ルール、ホバー等のインタラクションにおけるフィードバック方針。
8. **`## 8. コンポーネントデザイン指針 (Component Design Directives) [任意]`**:
   - ボタン（形状・階層・バリアント）、カード（サーフェス・境界・シャドウ）、入力フォーム（フォーカス・状態表現）など、特定のコンポーネントに対する造形的・配色的なこだわりや方向性がある場合に記述。
   - **未記述の場合**: デザイントークン契約に基づく汎用の標準ルールが適用されます。特定のコンポーネントをブラッシュアップしたい場合に記述することで、AI やエンジニアによる実装・調整精度が飛躍的に向上します。

---

## 6. 新規 `BRAND.md` 作成用スターターテンプレート

新しいブランドを立ち上げる際は、以下のテンプレートをコピーして `BRAND.md` に配置し、値を編集してください。

```markdown
---
name: mybrand
title: My Brand Name
version: 1.0.0

seeds:
  colors:
    # 1. コアカラーパレット (Hex)
    base_blue: "#2563eb"
    base_slate: "#475569"
    base_emerald: "#059669"
    base_amber: "#d97706"
    base_rose: "#e11d48"
    base_violet: "#7c3aed"

    # 2. セマンティック割り当て (エイリアスまたはHex)
    primary: "{seeds.colors.base_blue}"
    neutral: "{seeds.colors.base_slate}"
    secondary: "{seeds.colors.base_violet}"
    tertiary: "{seeds.colors.base_emerald}"
    success: "{seeds.colors.base_emerald}"
    warning: "{seeds.colors.base_amber}"
    danger: "{seeds.colors.base_rose}"

  typography:
    sans: "'Inter', 'Noto Sans JP', sans-serif"
    mono: "'JetBrains Mono', monospace"
    base_size_px: 16
    scale_ratio: 1.25
    google_fonts_url: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Noto+Sans+JP:wght@400;500;700&display=swap"

  shape:
    style: "rounded"
    base_radius_px: 6
    container_radius_px: 12
    capsule_radius_px: 9999

  spacing:
    grid_px: 4
    micro_offsets: [1, 2, 3]
---

# Brand Concept (My Brand Name)

このドキュメントは、ブランド固有のデザインコンセプトと意図を定義する Layer 1 仕様書です。

---

## 1. 全体コンセプト
* **テーマ**: 高い信頼性と洗練されたモダンプロフェッショナリズム。
* **印象**: クリア、知的、ミニマル、高機能。

## 2. ２つの時間のストーリーと情景
* **Light Theme: 「クリアな昼のワークスペース」**
  * 自然光が満ちるオフィス。視認性が高く、知的で清潔感のある空間。
* **Dark Theme: 「夜のディープフォーカス」**
  * 集中を妨げない低刺激で落ち着いたダーク空間。

## 3. レイヤー構造と基本配色方針 (Layer & Semantic Foundations)
### ① Light Theme
* **Canvas (`background.base`)**: `base_slate.50`（極薄のクールグレー）
* **Surface (`background.surface`)**: `white`（清潔な純白コンテナ）
* **Text (`text.base`, `text.muted`)**: `base_slate.900`（濃色テキスト） / `base_slate.700`（補助テキスト）

### ② Dark Theme
* **Canvas (`background.base`)**: `base_slate.900`（深みのあるスレートダーク）
* **Surface (`background.surface`)**: `base_slate.950`（手前のレイヤー）
* **Text (`text.base`, `text.muted`)**: `base_slate.50`（高コントラスト白） / `base_slate.300`（補助テキスト）

## 4. カラーパレットの意図 (Color Intent)
* **`base_blue` (Primary)**: 知性と信頼性を象徴するプライマリアクション。
* **`base_slate` (Neutral)**: 構造とタイポグラフィを支える無機質で端正なスケール。

## 5. 形状と空間の意図 (Shape & Spacing Philosophy)
* **角丸**: 6px の程よい丸みで親しみやすさとプロフェッショナル感を両立。
* **余白**: 4px 基準の秩序ある間取り。

## 6. タイポグラフィとフォント構成 (Typography & Hierarchy)
* **Inter & Noto Sans JP**: 国際的で読みやすい幾何学サンセリフ。

## 7. 演出の規律と引き算の美学 (Zero-Noise & Minimalist Directives)
* 不要な装飾枠線や多色グラデーションを排除し、コンテンツを主役に立てる。
```
