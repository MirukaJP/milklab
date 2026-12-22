# Contracts Generation & Specification (Layer 2) 仕様書

## 1. 概要とアーキテクチャ

### 1.1 `contracts` の位置づけ
`contracts` は、メタ・デザインシステムハーネスにおける **Layer 2（デザイン契約・トークンおよびコンポーネント構造の単一定義源）** です。
Layer 1 である `BRAND.md`（ブランド憲法・数理シード）を入力とし、W3C DTCG (Design Tokens Community Group) 仕様に完全準拠した JSON 形式のトークンおよびコンポーネント仕様を定義・合成・検証します。

```
┌─────────────────────────────────────────────────────────────────────────┐
│ Layer 1: BRAND.md (Brand Specification & Core Seeds)                   │
│   - Frontmatter: シードパラメータ (primary, neutral, typography, shape) │
└────────────────────────────────────┬────────────────────────────────────┘
                                     │ generator.ts / brand-validator.ts
                                     ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ Layer 2: DTCG Tokens & Component Contracts (JSON Schema)                │
│   - Primitive Tokens: primitive.json (OKLCH Scale Synthesis)            │
│   - Semantic Tokens: semantic-light.json, semantic-dark.json            │
│   - Component Contracts: components/*.json                              │
│   - Validation Rules: rules.json, tokens.schema.json, components.schema │
└────────────────────────────────────┬────────────────────────────────────┘
                                     │ validator.ts / a11y-validator.ts
                                     │ transpilers/css-variables.ts
                                     ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ Layer 3: Web Platform Deliverables & Live Catalog                       │
│   - Pure @layer CSS (minimal-seed.css / <brand-slug>.css)               │
│   - Interactive Component Catalog (catalog.json / index.html)           │
└─────────────────────────────────────────────────────────────────────────┘
```

### 1.2 コア設計原則
1. **完全なブランド非依存性**: 特定のブランド名（例: `sky`, `cafe`, `milk` 等）を直接契約内に保持せず、汎用的な 8 大役割キー（`neutral`, `inverse`, `primary`, `secondary`, `tertiary`, `success`, `warning`, `danger`）で抽象化します。
2. **数理的OKLCH自動合成**: ブランドの最小シードカラーから、知覚的均一性とアクセシビリティを備えた **12色相汎用ヒューパレット ＋ `neutral` ＋ `smoke`（各15段階 `25–975`）** を OKLCH 色空間で全自動算出し、セマンティック層へ役割マッピングします。
3. **Token Inversion（トークン反転）パターン**: コンポーネント契約はスタイルプロパティの直書きを避け、コンポーネント固有の抽象変数（例: `--btn-bg`, `--card-bg`）を経由してセマンティックトークンへ接続します。
4. **標準コアコンポーネントの定義とハーネス組み込み**: どのようなブランドであっても必須となる基本コンポーネント群を「標準コアコンポーネント」として定義し、ハーネス（`harness`）が標準対応・最適化します。
5. **宣言型パターンによる任意コンポーネント拡張**: 必須コア以外の任意コンポーネント（直交型・コンテナ型等）が追加された場合でも、個別コード修正を行わずスキームのパターン宣言（`pattern: "orthogonal"` 等）のみで自動合成・描画できる構造とします。
6. **自動バリデーション保証**: 合成・生成されたすべての契約は、DTCG JSON スキーマ検証および WCAG 2.1 AA (4.5:1) コントラスト判定をパスすることを必須条件とします。
7. **ブランク契約からの自動初期化・自律復元**: `design/contracts/` 内が空（ブランク状態）であっても、ハーネス内のマスターテンプレート（`design/harness/templates/contracts/`）から全 32 コンポーネント契約およびセマンティックトークン仕様が全自動で復元・初期化され、`BRAND.md` の入力から単一コマンドで完全ビルドされます。


### 1.3 標準コアコンポーネント（Mandatory Core Components）定型一覧
どのようなブランドのデザインシステムであっても全自動合成および表示保証の対象となる標準コアコンポーネントの分類と一覧です。

| カテゴリ | コンポーネント名 | トークン/構造パターン | 概要・用途 |
| :--- | :--- | :--- | :--- |
| **フォーム & コントロール** | `Button` (ボタン) | 直交型 (`orthogonal`) | アクションボタン（Filled/Outlined/Tinted） |
| | `Input` (テキスト入力/チェックボックス/ラジオ) | コントロール型 (`control`) | フォーム入力・選択要素・アドオン |
| | `Select` (セレクトボックス) | コントロール型 (`control`) | ドロップダウン選択要素 |
| | `Combobox` (コンボボックス) | コントロール型 (`control`) | 検索補完付き選択要素 |
| | `Switch` (スイッチ / トグル) | コントロール型 (`control`) | ON/OFF トグルスイッチ |
| | `SearchBar` (検索バー) | コントロール型 (`control`) | アイコン・クリア機能付き検索 |
| **データ表示 & バッジ** | `Badge` (バッジ) | 直交型 (`orthogonal`) | ステータス・カウント通知バッジ |
| | `Chip` (チップ) | 直交型 (`orthogonal`) | 削除可能タグ・フィルターチップ |
| | `Card` (カード / パネル) | コンテナ型 (`container`) | 情報コンテナ・カードレイヤー |
| | `Alert` (アラート / 通知) | コンテナ型 (`container`) | システム通知・メッセージブロック |
| | `Tooltip` (ツールチップ) | オーバーレイ型 (`overlay`) | ホバー時補足テキスト表示 |
| | `Table` (テーブル) | 表形式型 (`table`) | データグリッド・表組み |
| | `Loading` (ローディングインジケーター) | ステート型 (`state`) | スピナー・プログレス・スケルトン |
| **タイポグラフィ & 文書コンテンツ** | `Heading` (見出し) | タイポグラフィ型 (`typography`) | タイトル・セクション見出し |
| | `Link` (リンク / アンカー) | インライン型 (`inline`) | ハイパーリンク・インラインアクション |
| | `List` (箇条書き・番号付きリスト) | リスト型 (`list`) | bullet / ordered リスト表示 |
| | `Blockquote` (引用ブロック) | コンテナ型 (`container`) | 引用・強調文ブロック |
| | `Annotation` (注釈 / キャプション) | インライン型 (`inline`) | 脚注・補足注釈テキスト |
| | `Callout` (注釈ブロック) | コンテナ型 (`container`) | 強調注意・ヒントコンテナ |
| | `Copyright` (コピーライト / 権利表記) | インライン型 (`inline`) | フッター著作権表記 |
| **ナビゲーション (`navigation`)** | `TopBar` (トップバー) | ナビゲーション型 (`nav`) | ブランドロゴ・ナビ・アクション統合ヘッダー |
| | `Tab` (タブナビゲーション) | ナビゲーション型 (`nav`) | 切り替えタブバー |
| | `Pagination` (ページネーション) | ナビゲーション型 (`nav`) | ページ送りコントロール |
| | `MenuList` (メニューリスト) | ナビゲーション型 (`nav`) | ドロップダウン/サイドメニューリスト |
| **フィードバック (`feedback`)** | `Alert` (アラート / 通知) | コンテナ型 (`container`) | システム通知・メッセージブロック |
| | `Loading` (ローディングインジケーター) | ステート型 (`state`) | スピナー・プログレス・スケルトン |
| **オーバーレイ & 開閉 (`overlay-disclosure`)** | `Dialog` (ダイアログ / モーダル) | オーバーレイ型 (`overlay`) | モーダル対話ウィンドウ |
| | `Drawer` (ドロワーメニュー / サイドバー) | オーバーレイ型 (`overlay`) | 画面端から出現するスライドメニュー |
| | `Tooltip` (ツールチップ) | オーバーレイ型 (`overlay`) | ホバー時補足テキスト表示 |
| | `Accordion` (アコーディオン) | 折りたたみ型 (`collapse`) | 開閉式コンテンツパネル |
| **レイアウトプリミティブ (`layouts/primitives`)** | `Stack` (レイアウトスタック) | レイアウト型 (`layout`) | 垂直・水平自動レイアウト |
| | `Grid` (グリッド) | レイアウト型 (`layout`) | グリッドレスポンシブ配置 |
| | `ScrollContainer` (スクロールコンテナ) | レイアウト型 (`layout`) | 安全な軸別スクロール制御 |

---

## 2. Contracts 入力・補完仕様 (`brand-validator.ts`)

### 2.1 `BRAND.md` 解析と入力バリデーション
`brand-validator.ts` はワークスペース直下の `BRAND.md`（または `brand.md`）を読み込み、以下の必須項目を検査します。

* **必須属性**:
  * `name`: ブランドID（小文字英数字・ハイフン `^[a-z0-9_-]+$`）
  * `title`: ブランド表示名
  * `version`: セマンティックバージョニング（例: `1.0.0`）
  * `seeds.colors.primary`: プライマリカラーの HEX コード（例: `#3b82f6`）

### 2.2 推論・導出補完ルール (Derived Defaults)
`BRAND.md` でシードカラーや形状パラメータが省略された場合、ハーネスが最適なデフォルト値を全自動補完します。

| パラメータ | 必須/補完 | 補完条件・自動導出ロジック (OKLCH 知覚色空間) |
| :--- | :--- | :--- |
| `seeds.colors.primary` | **必須** | 未指定の場合はエラー。最も近い汎用ヒュー（Primary Anchor）の基準スケールとして展開。 |
| `seeds.colors.secondary` | マッピング | 未指定時はステータス・`yellow`/`lime`・Primary Anchor を避け、対比（スプリット補色寄り）の汎用ヒューへ自動割り当て。 |
| `seeds.colors.tertiary` | マッピング | 未指定時は `primary` 色相に馴染む低彩度 `smoke`（$C=0.035\text{–}0.06$）へ自動割り当て。 |
| `seeds.colors.neutral` | 補完 | 未指定時は無彩色スレート（$C=0.004, H=255^\circ$）。指定時はその色相・彩度を保持した15段階スケールを生成。 |
| `seeds.colors.success` | マッピング | 未指定時は `green`（`primary`/`secondary` が `green` なら `lime` へシフト）。 |
| `seeds.colors.warning` | マッピング | 未指定時は `amber`（`primary`/`secondary` が `amber` なら `orange` へシフト）。 |
| `seeds.colors.danger` | マッピング | 未指定時は `red`（`primary`/`secondary` が `red` なら `orange` へシフト）。 |
| `seeds.typography.language` | 補完 | 未指定時は `'ja'` |
| `seeds.typography.sans` | 補完 | 未指定時は `'ja'` で `"Helvetica Neue", Arial, "Hiragino Kaku Gothic ProN", "Hiragino Sans", "Noto Sans JP", sans-serif`、`'en'` で `system-ui, -apple-system, 'Hiragino Sans', 'Hiragino Kaku Gothic ProN', 'Noto Sans JP', sans-serif` |
| `seeds.typography.mono` | 補完 | 未指定時は `"'Fira Code', 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace"` |
| `seeds.shape.base_radius_px` | 補完 | 未指定時は `8` (8px) |
| `seeds.shape.container_radius_px` | 補完 | 未指定時は `12` (12px) |
| `seeds.shape.capsule_radius_px` | 補完 | 未指定時は `9999` (9999px) |

---

## 3. トークン自動合成ロジック (`generator.ts`)

`generator.ts` は、`brand-validator.ts` から受け取った補完済みシードをもとに、`primitive.json` を生成・更新します。

### 3.1 OKLCH 知覚平均色空間アルゴリズム
人間の視覚特性に適合した OKLCH 色空間を採用し、シード HEX コードから高精度なカラースケールを合成します。

#### 色空間変換パイプライン
$$\text{HEX / sRGB} \xrightarrow{\text{ガンマ解除}} \text{Linear sRGB} \xrightarrow{\text{M1 行列}} \text{LMS} \xrightarrow{\sqrt[3]{\cdot}} \text{Oklab} \xrightarrow{\text{極座標変換}} \text{OKLCH} (L, C, H)$$

#### 15段階展開スケール (`TARGET_LIGHTNESS`)
12色相汎用ヒュー（`red`, `orange`, `amber`, `yellow`, `lime`, `green`, `teal`, `cyan`, `blue`, `indigo`, `purple`, `pink`）、`neutral`、および `smoke`（＋明示指定された任意パレット）ごとに、以下の知覚明度ターゲットで15ステップを生成します。

```json
{
  "25": 0.985, "50": 0.965, "100": 0.935, "150": 0.9,  "200": 0.86,
  "300": 0.805, "400": 0.74,  "500": 0.64,  "600": 0.54, "700": 0.44,
  "800": 0.34,  "850": 0.27,  "900": 0.2,   "950": 0.145, "975": 0.1
}
```

#### 色相適応の明度リフトとクロマエンベロープ
* **明度リフト（イエロー／アンバー／ライム域）**: `100° ± 42°` の色相に対し、`L ∈ (0.44, 0.985)` の範囲で残りヘッドルーム（`0.985 - targetL`）に比例した単調増加リフトを適用します。暗階調（`effectiveL < 0.78`）は最大 `-18°` の暖色シフトでオリーブ・茶濁を防止します。
* **クロマエンベロープ**: リフト前のターゲット明度 $L_{\text{target}}$ を基準に、高明度・低明度での sRGB Gamut Clipping を防ぎつつ `200–600` の鮮やかさを保ちます。
$$C_{\text{target}} = C_{\text{seed}} \times (0.06 + 0.94 \times \sin(L_{\text{target}} \times \pi)^{0.35})$$

#### 入力 HEX 精度の厳格保持
シードカラーの明度 $L_{\text{seed}}$ とリフト後の実効明度 $L_{\text{effective}}$ の差が一定範囲内（$|L_{\text{effective}} - L_{\text{seed}}| < 0.03$）であり、かつ無色彩でない場合、入力された HEX コードを最近傍ステップにそのまま採用し、全15ステップの輝度単調性を維持します。

#### セマンティック役割マッピングとコントラスト自動ペアリング
`generator.ts` は `roleMapping` に従って `foundations/color-light.json` / `color-dark.json` を合成し、`resolveAccessibleRolePair` で背景ステップと文字色のコントラストを自動担保します（高明度ピーク色相 `amber`/`yellow`/`lime` は `400` × `neutral.950`、通常色相は `600` × `white`）。

### 3.2 プリミティブトークン出力 (`primitive.json`)
合成された各カラースケールに加え、純白（`#ffffff`）、純黒（`#000000`）、フォント、角丸、および以下の共通透過度スケール（`alpha`）を出力・保持します。

```json
{
  "alpha": {
    "0":   { "$value": 0,    "$type": "alpha" },
    "4":   { "$value": 0.04, "$type": "alpha" },
    "8":   { "$value": 0.08, "$type": "alpha" },
    "12":  { "$value": 0.12, "$type": "alpha" },
    "16":  { "$value": 0.16, "$type": "alpha" },
    "20":  { "$value": 0.2,  "$type": "alpha" },
    "30":  { "$value": 0.3,  "$type": "alpha" },
    "45":  { "$value": 0.45, "$type": "alpha" },
    "60":  { "$value": 0.6,  "$type": "alpha" },
    "75":  { "$value": 0.75, "$type": "alpha" },
    "88":  { "$value": 0.88, "$type": "alpha" },
    "100": { "$value": 1,    "$type": "alpha" }
  }
}
```

---

## 4. 契約構造とフォーマット仕様 (`design/contracts/`)

### 4.1 ディレクトリ構造 (4層ドメイン分離アーキテクチャ)
```
design/contracts/
├── rules.json                   # システム全体の絶対制約 (WCAG比, BP)
├── tokens.schema.json           # W3C DTCG Token JSON Schema
├── components.schema.json       # Component Contract JSON Schema
├── primitives/                  # 【Tier 1: Primitives】文脈を持たない生の物理値・スケール
│   ├── colors.json              # OKLCH 12色相汎用ヒュー + neutral + smoke (各15段階 25–975) & alpha 12段階 (0–100)
│   ├── typography.json          # フォントファミリー、サイズ、ウェイト、行高 (none〜loose)、文字詰め (punct-half〜wider)
│   ├── spacing.json             # 4px基準 0〜128px 連番 (0〜32) + px/2px/3px + em/fluid/auto
│   ├── shape.json               # 角丸物理スケール (0, 2xs, xs, sm, md, lg, xl, 2xl, full)
│   ├── elevation.json           # neutral.950 動的シャドウ (none〜xl) & ブラー (0〜24px)
│   └── motion.json              # duration (none〜slower), easing (linear〜ease-in-out)
├── foundations/                 # 【Tier 2: Foundations】UI上の意味・役割・ルール
│   ├── color-light.json         # Lightテーマ意味論カラー (bg, text, border, tint)
│   ├── color-dark.json          # Darkテーマ意味論カラー (bg, text, border, tint)
│   ├── typography.json          # 複合タイポグラフィ Mixin (display, body, caption, code)
│   ├── shape.json               # 意味論的角丸 (element, container, nested-container, pill, sharp)
│   ├── elevation.json           # 深度レベル (level-1〜3) & zIndex レイヤー順序
│   ├── material.json            # サーフェス・すりガラス Mixin (surface, glass)
│   ├── interaction.json         # 状態不透明度 (opacity: invisible/disabled/pending/solid) & focusRing 定義
│   └── motion.json              # セマンティックトランジション (colors, transform, fade)
├── layouts/                     # 【Tier 3: Layouts】純粋な空間秩序・配置プリミティブ
│   ├── tokens.json              # レイアウト寸法 (container, column, proportion, ch/lh 単位)
│   └── primitives/              # 装飾を持たない純粋な配置・スクロールプリミティブ
│       ├── stack.json           # 1次元配置 (vertical / horizontal, gap, align)
│       ├── grid.json            # 2次元自動展開グリッド (auto-fill, column-width)
│       └── scroll-container.json# 安全な軸別スクロール制御
└── components/                  # 【Tier 4: Components】6カテゴリ分類されたUI部品 (全 30 種)
    ├── button.json, badge.json, card.json, top-bar.json, divider.json, float-text.json, ...
```

### 4.2 セマンティックトークン仕様 (`foundations/color-light.json` / `color-dark.json`)
画面・コンポーネント全体で利用される意図（Intent）に応じた汎用 8 大役割キー構造を定義します。

* **`color.bg`**: `base`, `surface`, `muted`, `primary`, `secondary`, `tertiary`, `success`, `warning`, `danger`, `inverse`
* **`color.tint`**: `neutral`, `primary`, `secondary`, `tertiary`, `success`, `warning`, `danger` (透過ベール背景)
* **`color.text`**: `base`, `inverse`, `muted`, `disabled`, `primary`, `secondary`, `tertiary`, `success`, `warning`, `danger`, `on-primary`, `on-secondary`, `on-tertiary` 等
* **`color.border`**: `base`, `neutral`, `muted`, `focus`, `primary`, `secondary`, `tertiary`, `success`, `warning`, `danger`, `inverse`

### 4.3 コンポーネント契約仕様 (`components/*.json`)
すべてのコンポーネントは以下の共通構造プロパティを保持します。

1. **`name` / `className`**: コンポーネント名および BEM クラス名（例: `btn`, `card`）。
2. **`pattern`**: 構造パターン指定（`orthogonal`, `container`, `control`, `typography`, `overlay`, `layout` 等）。
3. **`slots`**: 構成スロットリスト（例: `["container", "icon", "label"]`）。最初のスロットがルートとなります。
4. **`base`**: ルートおよび各スロットの標準スタイル定義。
5. **`variants`**: 形態バリアント（例: `filled`, `outlined`, `tinted`）。
6. **`modifiers`**: 色・役割モディファイア（`neutral`, `inverse`, `primary`, `secondary`, `tertiary`, `success`, `warning`, `danger`）。
7. **`states` / `allowedStates`**: 状態スタイル（`hover`, `active`, `focus`, `disabled` 等）。

---

## 5. 検証およびトランスパイル仕様

### 5.1 DTCG スキーマ構造検証 (`validator.ts`)
`validator.ts` は、すべての トークン JSON ファイルおよび コンポーネント JSON ファイルが `tokens.schema.json` および `components.schema.json` に準拠しているかを厳格に検査します。未知のプロパティや不適切な `$type` / `$value` フォーマットは即座に拒否されます。

### 5.2 Multi-Mode WCAG 2.1 AA コントラスト検証 (`a11y-validator.ts`)
`a11y-validator.ts` は、デザイン契約内で定義されている組み合わせ（Light / Dark 各 26 組、計 52 パターン）に対して色覚アクセシビリティ自動計算を行います。

* **透過（Alpha Blend）合成計算**:
  半透明背景（すりガラス・Tint背景）の場合、背景の合成色 $C_{\text{effective}} = C_{\text{fg}} \times \alpha + C_{\text{bg}} \times (1 - \alpha)$ を計算したうえで相対輝度 $L$ を算出。
* **判定基準**:
  すべてのセマンティック背景色と文字色の組み合わせにおいて、コントラスト比 $CR \ge 4.5:1$（WCAG 2.1 AA 準拠）を満たすことを必須とします。

### 5.3 CSS 変数 & カタログトランスパイル (`css-variables.ts`)
`css-variables.ts` は契約ファイルを読み込み、可読性の高い純粋 CSS および `catalog.json` を生成します。

* **カスケードレイヤー構造**:
  ```css
  @layer reset, tokens, base, components, utilities;
  ```
* **出力ファイル**:
  `design/guideline/minimal-seed.css` （または `<brand-slug>.css`）
  `design/guideline/catalog.json`

---

## 6. ブランドプリセット管理仕様 (`brand-manager.ts`)

複数のブランドデザインシステムを安全に検証・切り替えるため、CLI ツールが提供されています。

| コマンド | 説明 | 動作概要 |
| :--- | :--- | :--- |
| `npm run brand:save -- <slug>` | ブランド保存 | 現在の `BRAND.md` と `design/contracts` を `brands/<slug>/` へアーカイブ。 |
| `npm run brand:load -- <slug>` | ブランド復元 | `brands/<slug>/` からワークスペースルートへ展開。 |
| `npm run brand:list` | 一覧表示 | `brands/` 内に保存されているプリセット一覧を表示。 |

---

## 7. 今後の拡張・改定プロセス

1. **仕様の変更手順**:
   - 本仕様書（`docs/contracts-spec.md`）の変更案を作成。
   - `generator.ts` または `contracts/*.json` を更新。
   - `npm run start --prefix design/harness` を実行し、全 52 個の A11y テストと DTCG スキーマ検証の通過を確認。
