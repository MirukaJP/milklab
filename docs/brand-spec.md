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
| `primary` | string | **必須** | - | 主要アクション（CTAボタン、重要リンク等）の色。直接 Hex またはエイリアス。最も近い汎用ヒューパレット（Primary Anchor）の基準スケールとして展開される。 |
| `neutral` | string | 任意 | 無彩色スレート ($C=0.004, H=255^\circ$) | 基本テキスト、境界線、背景のベース色（`default`）。省略時はフラットな無彩色スレートを自動生成。指定時はウォームグレーやベージュ等の色相・彩度を保持した15段階スケールを生成。 |
| `secondary` | string | 任意 | 対比アクセント汎用ヒュー（自動選定） | 要所で目を引く第2ブランドカラー（アクセント）。省略時はステータス・`yellow`/`lime`・Primary Anchor を避け、スプリット補色寄りの汎用ヒューを自動割り当て。 |
| `tertiary` | string | 任意 | `smoke`（低彩度スモーキー系） | 第3ブランドカラー。省略時は `primary` の色相に馴染みつつ `primary` / `secondary` より控えめな低彩度パレット（$C=0.035\text{–}0.06$）を自動割り当て。 |
| `success` | string | 任意 | `green`（衝突時は `lime` へシフト） | 成功・完了ステータス色。ビビッド〜ストロング帯を保持し、`primary`/`secondary` が `green` の場合は自動で `lime` にシフト。 |
| `warning` | string | 任意 | `amber`（衝突時は `orange` へシフト） | 警告・注意ステータス色。`primary`/`secondary` が `amber` の場合は自動で `orange` にシフト。 |
| `danger` | string | 任意 | `red`（衝突時は `orange` へシフト） | エラー・危険ステータス色。`primary`/`secondary` が `red` の場合は自動で `orange` にシフト。 |
| *（任意個別パレット）* | string | 任意 | - | ブランド固有の語彙パレット（例: `milk`, `cafe`, `sky` 等）。何個でも定義可能。 |

> **エイリアス参照構文**:
> `seeds.colors` 内部では、`"{seeds.colors.sky}"` のように他のシードカラーへの参照が可能です。パーサーが自動的に循環参照なく解決します。

### 2.3 `seeds.typography`（タイポグラフィシード）

| フィールド | 型 | 必須 | デフォルト値 | 説明 |
| :--- | :--- | :---: | :--- | :--- |
| `language` | string | 任意 | `'ja'` | 既定フォントスタックの基準言語（`'ja'` または `'en'`）。 |
| `sans` | string | 任意 | 日本語既定（ICS MEDIA 準拠） | 基本サンセリフ。未指定時は `'ja'` で `"Helvetica Neue", Arial, "Hiragino Kaku Gothic ProN", "Hiragino Sans", "Noto Sans JP", sans-serif`、`'en'` で `system-ui, -apple-system, ...` を適用。 |
| `mono` | string | 任意 | `'Fira Code', 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace` | 等幅（コード）フォントスタック。 |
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
| `seeds.colors.neutral` | 欠落 | ℹ️ **自動導出適用** | 省略時は無彩色系スレート（$C=0.004, H=255^\circ$）を自動生成。 |
| `secondary / tertiary / success / warning / danger` | 欠落 | ℹ️ **自動マッピング適用** | 12色相汎用ヒューパレットおよび `smoke` へ自動割り当て（ステータス衝突時は自動シフト）。 |
| `typography.*` | 欠落 | ℹ️ **デフォルト値適用** | 日本語既定フォントスタック（ICS MEDIA 準拠、`language: 'en'` 時はシステムUIスタック）および 16px / 1.25 を安全に適用。 |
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

### 4.1 12色相汎用ヒューパレット × 15段階 OKLCH 生成アルゴリズム
`generator.ts` は、入力された `primary`（および任意の `neutral` 等）の Hex カラーから **W3C CSS Color 4 OKLCH 色空間** を用いて、純粋な物理パレット（**12色相汎用ヒュー** ＋ `neutral` ＋ `smoke`、各 **15段階 `25–975`**）を `primitives/colors.json` に自動合成し、セマンティック層（`foundations/color-light.json` / `color-dark.json`）で役割へバインディングします。

- **12色相汎用ヒュー定義**:
  - `red (25°)`, `orange (52°)`, `amber (78°)`, `yellow (100°)`, `lime (128°)`, `green (152°)`, `teal (185°)`, `cyan (218°)`, `blue (255°)`, `indigo (282°)`, `purple (308°)`, `pink (345°)`
  - `primary` に最も近い色相（Primary Anchor）はそのシード色基準でスケール化し、他色相は `primary` の色相ズレ（最大 $\pm 10^\circ$）と彩度感に合わせて緩やかに調和調整（ステータス色相 `red` / `amber` / `green` は鮮やかさの下限彩度を保証）。
- **目標知覚明度（15段階 `TARGET_LIGHTNESS`）**:
  - `25`: L = 0.985 / `50`: L = 0.965 / `100`: L = 0.935 / `150`: L = 0.90 / `200`: L = 0.86 / `300`: L = 0.805
  - `400`: L = 0.74 （ブライト〜ビビッド帯）
  - `500`: L = 0.64 （ビビッド基準帯）
  - `600`: L = 0.54 （ストロング / 白文字 WCAG AA+ 安定帯）
  - `700`: L = 0.44 （ディープ / Light テキスト高コントラスト帯）
  - `800`: L = 0.34 / `850`: L = 0.27 / `900`: L = 0.20 / `950`: L = 0.145 / `975`: L = 0.10
- **色相適応の明度リフトと暖色シフト**:
  - イエロー／アンバー／ライム域（`100° ± 42°`）は `L ∈ (0.44, 0.985)` において残りヘッドルームに比例した単調増加リフトを適用し、`25 / 50 / 100` の重複を防ぎつつ `200–400` の鮮やかさと明るさを維持。
  - 暗階調（`effectiveL < 0.78`）は最大 `-18°` の暖色シフトでオリーブ・茶濁を防止。
- **彩度エンベロープとシード色保持**:
  - 彩度エンベロープはリフト前の `targetL` 基準（$C_{\text{target}} = C_{\text{seed}} \times (0.06 + 0.94 \times \sin(L_{\text{target}} \times \pi)^{0.35})$）で計算し、sRGB 色域外は二分探索で最大有効彩度へマッピング。
  - シード色の明度 $L_{\text{seed}}$ はリフト後の `effectiveL` と比較（$|effectiveL - L_{\text{seed}}| < 0.03$）して最近傍ステップへ保持し、輝度の単調減少を崩さない。
- **コントラスト自動ペアリング（`resolveAccessibleRolePair`）**:
  - 高明度ピーク色相（`amber`, `yellow`, `lime`）が背景役割に割り当たる場合は `400` 背景 × `neutral.950` 濃色文字（WCAG AAA 級）を自動選択。
  - 通常色相は `600` 背景 × `white` 文字（WCAG AA+ 4.5:1 以上）を自動選択。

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
