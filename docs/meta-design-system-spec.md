# メタ・デザインシステム仕様書 (Meta-Design System Specification)

本ドキュメントは、ブランドやプラットフォーム（Web / iOS / Android）に依存しない「メタ・デザインシステム」の総合仕様書です。
`BRAND.md` に `primary` の値と最小限の情報しかない場合であっても、基礎となるトークンおよびコンポーネント契約を自律的・数理的に完全生成し、アクセシビリティ（WCAG 2.1 AA）を100%保証するアーキテクチャを定義します。

---

## 1. システム概要とアーキテクチャ

メタ・デザインシステムは、特定のCSSフレームワークやUIライブラリに閉じた設計ではなく、UIを構成する**「意味論（Semantics）」「数理的関係（Mathematics）」「構造パターン（Patterns）」** を抽象化したデザイン契約システムです。

```
┌─────────────────────────────────────────────────────────────────────────────┐
│ Layer 1: BRAND.md (Brand Specification & Minimal Seed)                      │
│   - seeds.colors.primary (HEX 1点のみでシステム全体を起動可能)                 │
└──────────────────────────────────────┬──────────────────────────────────────┘
                                       │ generator.ts / brand-validator.ts
                                       ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│ Layer 2: Contracts (W3C DTCG Tokens & Component Schemas)                    │
│   ├── Tokens: Primitive (OKLCH知覚スケール) / Semantic (意図・役割)          │
│   └── Components: 7大構造パターンによる標準コア契約 (Token Inversion)         │
└──────────────────────────────────────┬──────────────────────────────────────┘
                                       │ validator.ts / a11y-validator.ts
                                       │ transpilers/css-variables.ts
                                       ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│ Layer 3: Cross-Platform Deliverables & Live Catalog                         │
│   ├── Web: Pure @layer CSS, Live Catalog JSON & HTML Preview                 │
│   └── Cross-Platform: iOS (SwiftUI) / Android (Jetpack Compose) 等価射影     │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Layer 1: 最小シードからの自律展開アルゴリズム

### 2.1 最小 `BRAND.md` 定義
最小限のブランド定義は以下の構成のみで成立します。

```yaml
---
name: minimal-seed
title: Minimal Seed Brand
version: 1.0.0

seeds:
  colors:
    primary: "#3b82f6"
---
```

### 2.2 12色相汎用ヒューパレットとセマンティック役割マッピング (OKLCH 色空間)
`generator.ts` および `brand-validator.ts` は、渡された `primary`（および任意の `neutral` 等）の HEX カラーを W3C CSS Color 4 の **OKLCH 色空間（$L$: 知覚明度, $C$: 彩度, $H$: 色相環角度）** へ変換し、**純粋な物理パレット（12色相汎用ヒュー ＋ `neutral` ＋ `smoke`、各15段階 `25–975`）** を生成した上で、セマンティック層で各役割へ割り当てます。

$$\text{HEX} \xrightarrow{\text{Gamma 解除}} \text{Linear sRGB} \xrightarrow{\text{M1 行列}} \text{LMS} \xrightarrow{\sqrt[3]{\cdot}} \text{Oklab} \xrightarrow{\text{極座標変換}} \text{OKLCH}(L, C, H)$$

| 役割キー | デフォルト割り当て / シフト規則 | 数理的意図・設計理由 |
| :--- | :--- | :--- |
| **`default`** | `neutral`（無彩色スレート $C=0.004, H=255^\circ$、指定時は指定色） | フラットで中立な構造・文字色。ウォームグレー等のカスタマイズも可能 |
| **`primary`** | Primary Anchor（`primary` 最近傍の汎用ヒュー。シード色を基準生成） | 主要CTA、主要操作、ブランドアイデンティティの中核 |
| **`secondary`** | 対比・スプリット補色寄りの汎用ヒュー（ステータス・`yellow`/`lime`・Primary Anchor 回避） | 要所で目を引くアクセントカラー |
| **`tertiary`** | `smoke`（`primary` 色相に馴染む低彩度 $C=0.035\text{–}0.06$） | `primary` / `secondary` より控えめな印象の第3色 |
| **`success`** | `green`（`primary`/`secondary` が `green` の場合は `lime` へシフト） | 完了・正常・安全の伝達（ビビッド〜ストロング帯） |
| **`warning`** | `amber`（`primary`/`secondary` が `amber` の場合は `orange` へシフト） | 警告・注意・保留の伝達（高明度時は `400` × `neutral.950` で AAA 級） |
| **`danger`** | `red`（`primary`/`secondary` が `red` の場合は `orange` へシフト） | エラー・破壊・危険の伝達（ビビッド〜ディープ帯） |
| **`inverse`** | Light: `neutral.900` / Dark: `neutral.100` | 目に優しいコントラスト反転（ツールチップ、強調カード） |

### 2.3 15段階展開スケールと色相適応リフト / Gamut Clipping 回避
各色相は以下の15段階知覚明度ターゲット（$L_{\text{target}}$）に展開されます。イエロー／アンバー／ライム域（`100° ± 42°`）には残りヘッドルーム比例の単調増加明度リフト（および暗部 `effectiveL < 0.78` の暖色シフト最大 `-18°`）を適用し、彩度 $C$ はリフト前の $L_{\text{target}}$ を基準としたエンベロープで制御します。

$$C_{\text{target}} = C_{\text{seed}} \times (0.06 + 0.94 \times \sin(L_{\text{target}} \times \pi)^{0.35})$$

```json
{
  "25": 0.985, "50": 0.965, "100": 0.935, "150": 0.9,  "200": 0.86,
  "300": 0.805, "400": 0.74,  "500": 0.64,  "600": 0.54, "700": 0.44,
  "800": 0.34,  "850": 0.27,  "900": 0.2,   "950": 0.145, "975": 0.1
}
```

背景色と文字色（`bg.<role>` × `text.on-<role>`）は `resolveAccessibleRolePair` により実測 WCAG コントラスト比で自動ペアリングされます（`amber`/`yellow`/`lime` は `400` × `neutral.950`、通常色相は `600` × `white`）。

---

## 3. Layer 2: 基礎トークン仕様 (Token Architecture)

トークンは W3C Design Tokens Community Group (DTCG) 仕様に準拠し、`$value`, `$type`, `$description` で記述されます。

### 3.1 プリミティブトークン (`tokens/primitive.json`)
* **Color Base**: `color.base.<hue>.<step>`（12色相汎用ヒュー + `neutral` + `smoke`、各 `25〜975`）
* **Alpha Scale (12段階・数値%)**: `0` / `4` / `8` / `12` / `16` / `20` / `30` / `45` / `60` / `75` / `88` / `100`
* **Border Radius (9段階)**:
  - `base.0`: 0px
  - `base.2xs`: 2px
  - `base.xs`: 4px
  - `base.sm`: 6px
  - `base.md`: 8px
  - `base.lg`: 12px
  - `base.xl`: 16px
  - `base.2xl`: 24px
  - `base.full`: 9999px (capsule)
* **Spacing**: `brand.md` 連動 4px 基準の連番グリッド（`0〜32` = `0〜128px`、`px / 2px / 3px`、`em`、`fluid`、`auto`）

### 3.2 セマンティックトークン仕様 (`semantic-light.json` / `semantic-dark.json`)
UIの役割・コンテキストに応じて、Light / Dark 各テーマで適切な Primitive トークンへバインドされます。

| セマンティックキー | Light テーマバインディング | Dark テーマバインディング | 役割・用途 |
| :--- | :--- | :--- | :--- |
| `color.bg.base` | `neutral.25` | `neutral.950` | Canvas 最背面背景 |
| `color.bg.surface` | `#ffffff` | `neutral.850` | Card, Panel, Modal 表面 |
| `color.bg.muted` | `neutral.100` | `neutral.800` | 非アクティブ背景、補助サーフェス |
| `color.bg.primary` | `primary.600` | `primary.500` | ソリッド Primary 背景 |
| `color.text.base` | `neutral.900` | `neutral.50` | 主要本文テキスト (CR $\ge$ 7:1) |
| `color.text.muted` | `neutral.600` | `neutral.400` | 補助・注釈テキスト (CR $\ge$ 4.5:1) |
| `color.text.inverse` | `#ffffff` | `neutral.950` | 反転背景上の文字 |
| `color.border.base` | `neutral.200` | `neutral.800` | 標準境界線 |
| `color.border.focus` | `primary.500` | `primary.400` | フォーカスリング |
| `color.tint.<role>` | `<role>.50` (透過合成) | `<role>.950` (透過合成) | 薄いステータス背景、Tinted バリアント |

---

## 4. Layer 2: 基礎コンポーネント仕様 (7大構造パターン)

コンポーネントはスタイルプロパティの直書きを排除し、コンポーネント固有の抽象スロット変数（`--btn-bg`, `--card-bg` 等）を経由してセマンティックトークンを注入する **「Token Inversion（トークン反転）パターン」** を採用します。

### 4.1 7大構造パターンの分類と責務

| パターン名 | 該当コンポーネント | スロット構成 | 主な振る舞い・バリアント |
| :--- | :--- | :--- | :--- |
| **1. 直交型 (`orthogonal`)** | `Button`, `Badge`, `Chip` | `container`, `icon`, `label` | 形態バリアント（filled, outlined, tinted）と役割モディファイア（primary, neutral 等）の直交合成 |
| **2. コンテナ型 (`container`)** | `Card`, `Alert`, `Callout`, `Blockquote`, `Drawer`, `HeaderContainer` | `container`, `header`, `body`, `footer`, `icon`, `title` | 境界線、Elevation、サーフェス背景、内包コンテンツの余白調停 |
| **3. コントロール型 (`control`)** | `Input`, `Select`, `Combobox`, `Switch`, `SearchBar` | `container`, `field`, `label`, `hint`, `addon`, `icon` | `:focus-visible` リング、バリデーション（valid, invalid）、無効（disabled） |
| **4. タイポグラフィ・インライン型 (`typography`, `inline`)** | `Heading`, `Link`, `Annotation`, `Copyright` | `title`, `description`, `container`, `text` | 階層スケール（H1〜H6）、視認性コントラスト、ホバーアンダーライン |
| **5. ナビゲーション・リスト型 (`nav`, `list`)** | `Tab`, `Pagination`, `MenuList`, `List` | `container`, `item`, `bullet`, `icon` | アクティブインジケーター、キーボード走査、リストスタイル |
| **6. オーバーレイ型 (`overlay`, `collapse`)** | `Dialog`, `Tooltip`, `Accordion` | `backdrop`, `window`, `content`, `trigger`, `panel` | レイヤー順序（z-index秩序）、開閉トランジション、フォーカストラップ |
| **7. レイアウト・構造型 (`layout`, `structure`)** | `Stack`, `Grid`, `Divider`, `FloatText` | `container`, `line`, `content` | 自動整列（横/縦）、等比グリッド、セパレーター、回り込み |

### 4.2 標準コアコンポーネント（全32種）一覧表

```
[Form & Controls]
├── Button: アクションボタン (Filled / Outlined / Tinted)
├── Input: テキスト入力・チェックボックス・ラジオ
├── Select: ネイティブ/カスタムドロップダウン
├── Combobox: オートコンプリート付き選択
├── Switch: ON/OFF トグル
└── SearchBar: 検索入力・クリアボタン

[Data Display & Badges]
├── Badge: 通知・カウントバッジ
├── Chip: 選択タグ・フィルターチップ
├── Card: 情報カードコンテナ
├── Alert: システム通知ブロック
├── Tooltip: ホバー補足オーバーレイ
├── Table: データグリッド・表組み
└── Loading: スピナー・インジケーター

[Typography & Content]
├── Heading: タイトル・見出し (H1-H6)
├── Link: アンカー・インラインアクション
├── List: 箇条書き・番号付きリスト
├── Blockquote: 引用文ブロック
├── Annotation: 脚注・注釈
├── Callout: ヒント・重要注意ボックス
└── Copyright: 著作権・権利表記

[Navigation & Structure]
├── Tab: タブ切り替えバー
├── Pagination: ページネーションコントロール
├── MenuList: ドロップダウン/サイドメニューリスト
├── Drawer: スライドインサイドバー
├── HeaderContainer: アプリケーションヘッダー枠
└── Carousel: スライドカルーセル

[Feedback & Overlay]
├── Dialog: モーダルダイアログ
└── Accordion: アコーディオン開閉パネル

[Layout & Architecture]
├── Stack: 垂直・水平自動レイアウト
├── Grid: レスポンシブグリッド
├── Divider: 区切り線 (水平/垂直)
└── FloatText: テキスト回り込み
```

### 4.3 刷新・精緻化された標準コンポーネント仕様詳細

| コンポーネント | スロット構成 | バリアント | 役割モディファイア | 主なステート・インタラクション |
| :--- | :--- | :--- | :--- | :--- |
| **`Accordion`** | `container`, `item`, `header`, `title`, `icon`, `content` | `bordered`, `separated`, `flush` | - | `expanded` ($180^\circ$ 回転、ティント背景), `disabled` |
| **`Alert`** | `container`, `icon`, `title`, `content`, `close-button` | `subtle`, `filled`, `outlined` | `neutral`, `primary`, `secondary`, `tertiary`, `success`, `warning`, `danger` | 閉じるボタンのホバー・フォーカス |
| **`Blockquote`** | `container`, `quote`, `caption`, `cite` | `accent-left`, `card`, `minimal` | `neutral`, `primary`, `secondary`, `tertiary` | 出典リンクハイライト、左ボーダーアクセント |
| **`Callout`** | `container`, `icon`, `title`, `content` | `accent-left`, `bordered`, `card` | `neutral`, `primary`, `secondary`, `tertiary`, `success`, `warning`, `danger` | アイコンとタイトルの視覚強調 |
| **`Carousel`** | `container`, `track`, `slide`, `nav-button`, `pagination` | `card`, `flat` | - | ナビゲーションボタンの浮上、ドットカプセル伸縮 |
| **`Combobox`** | `container`, `label`, `field`, `dropdown`, `option`, `hint` | - | - | `focus`, `disabled`, 候補ホバーハイライト |
| **`Dialog`** | `container`, `overlay`, `header`, `title`, `content`, `footer`, `close-button` | `sm`, `lg` | - | `open`, すりガラスオーバーレイ, 右寄せボタン配置 |
| **`Drawer`** | `container`, `overlay`, `header`, `title`, `content`, `footer`, `close-button` | `left`, `right` | - | `open`, スライドイン配置, 画面端固定 |
| **`HeaderContainer`** | `container`, `brand`, `nav`, `actions` | `bordered`, `floating`, `glass` | - | `sticky` (シャドウ浮上), 水平整列スロット |


---

## 5. Layer 3: 検証とプラットフォーム等価性

### 5.1 WCAG 2.1 AA コントラスト自動検証 (`a11y-validator.ts`)
全コンポーネントの「文字色 × 背景色」の組み合わせ（計176通り）について、実効コントラスト比を自動計算します。半透明（Tint / Alpha）背景に対しては、以下のアルファブレンド合成式により実効背景色 $C_{\text{effective}}$ を求めてから相対輝度を算出します。

$$C_{\text{effective}} = C_{\text{fg}} \times \alpha + C_{\text{bg}} \times (1 - \alpha)$$

* **判定基準**:
  - 通常テキスト（18pt未満 / 14pt太字未満）: **4.5:1 以上**
  - 大テキスト / 重要UI要素境界: **3.0:1 以上**

### 5.2 クロスプラットフォーム等価射影マトリクス
本システムで定義されたトークンとコンポーネント構造は、Web のみならず iOS および Android ネイティブUIへ 1:1 で安全に変換可能です。

| メタ・デザインシステム抽象 | Web Platform (CSS) | iOS (SwiftUI) | Android (Jetpack Compose) |
| :--- | :--- | :--- | :--- |
| **`layout.direction: horizontal`** | `display: flex; flex-direction: row` | `HStack(spacing: ...)` | `Row(horizontalArrangement = ...)` |
| **`layout.direction: vertical`** | `display: flex; flex-direction: column` | `VStack(spacing: ...)` | `Column(verticalArrangement = ...)` |
| **`spacing: auto`** | `margin: auto` / `justify-content: space-between` | `Spacer()` | `Spacer(modifier = Modifier.weight(1f))` |
| **`borderRadius.base.full`** | `border-radius: var(--radius-full)` | `.clipShape(Capsule())` | `Modifier.clip(CircleShape)` |
| **`color.bg.surface`** | `background-color: var(--color-bg-surface)` | `Color(uiColor: .systemBackground)` | `MaterialTheme.colorScheme.surface` |
| **`button.variant: filled`** | `.btn--filled.btn--primary` | `Button(...) { }.buttonStyle(.borderedProminent)` | `Button(colors = ButtonDefaults.buttonColors())` |
| **`button.variant: outlined`** | `.btn--outlined.btn--primary` | `Button(...) { }.buttonStyle(.bordered)` | `OutlinedButton(...)` |
| **`elevation.level-1`** | `box-shadow: var(--shadow-sm)` | `.shadow(radius: 2, y: 1)` | `Modifier.shadow(elevation = 2.dp)` |

---

## 6. 運用と拡張ガイドライン

1. **ブランドの切り替え**:
   - `BRAND.md` の Frontmatter を差し替えて `npm run start --prefix design/harness` を実行するだけで、新しいブランドの完全な CSS および カタログが自動生成されます。
2. **新規コンポーネントの追加**:
   - `design/contracts/components/<name>.json` を追加し、7大パターンのいずれかを指定。
   - `npm run start` を実行し、DTCG JSON スキーマおよび WCAG コントラスト検証をパスすることを確認します。
