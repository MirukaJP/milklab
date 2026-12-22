# Design Harness Constitution (DESIGN.md)

このドキュメントは、本プロジェクトにおける「デザインハーネス（メタ・デザインシステム）」の憲法（Layer 1）です。
人間およびAIアシスタントは、デザインに関わる全ての実装において、本ドキュメントの原則と `contracts/` の仕様に例外なく従う必要があります。

---

## 1. 哲学と理念 (Philosophy & Mission)

本システムは、「特定のUIライブラリ」や「単一のビジュアルデザイン」を構築するものではありません。
ブランドやプラットフォーム（Web / iOS / Android）に依存せず、`BRAND.md` に `primary` の値と僅かな情報しかない場合であっても、基礎となるトークンとコンポーネントを数学的・意味論的に自律生成する**「メタ・デザインシステム（Meta-Design System）」の根幹アーキテクチャ**を確立・維持することを目的とします。

---

## 2. 3層アーキテクチャ (3-Tier Architecture)

システムの一貫性と純粋性は、以下の3層構造によって維持されます。

```
┌─────────────────────────────────────────────────────────────────────────────┐
│ Layer 1: 憲法とシード (DESIGN.md / BRAND.md)                                 │
│   - DESIGN.md: 思想・大原則・AIディレクティブ・構造パターン定義              │
│   - BRAND.md: ブランド憲法および最小シードパラメータ (primary 等)            │
└──────────────────────────────────────┬──────────────────────────────────────┘
                                       │ generator.ts / brand-validator.ts
                                       ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│ Layer 2: 契約仕様 (Contracts: 4層ドメイン分離アーキテクチャ)                  │
│   - Primitives: primitives/*.json (文脈を持たない生の物理値・スケール)        │
│   - Foundations: foundations/*.json (意味論カラー・タイポ・形状・深度・操作)   │
│   - Layouts: layouts/ (空間寸法 tokens.json, primitives/ 純粋配置プリミティブ)│
│   - Components: components/*.json (6カテゴリ分類された純粋なUI部品)           │
│   - Validation Rules: rules.json, tokens.schema.json, components.schema     │
└──────────────────────────────────────┬──────────────────────────────────────┘
                                       │ validator.ts / a11y-validator.ts
                                       │ transpilers/css-variables.ts
                                       ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│ Layer 3: 検証とプラットフォーム成果物 (Harness & Deliverables)               │
│   - Multi-Mode WCAG 2.1 AA (4.5:1 / 3.0:1) 色覚自動検証エンジン              │
│   - Web: Pure @layer CSS, Live Catalog & Styleguide                         │
│   - Cross-Platform Adapters: SwiftUI / Jetpack Compose 等価抽象             │
└─────────────────────────────────────────────────────────────────────────────┘
```

* **Layer 1: 憲法 (DESIGN.md & BRAND.md)**: 思想と大原則。ブランド固有のシード情報と世界観の定義。
* **Layer 2: 仕様 (Contracts)**: `/design/contracts/` に配置される仕様ファイル群。デザイン意図の「唯一の真実情報 (Single Source of Truth)」。
* **Layer 3: 検証・成果物 (Harness & Deliverables)**: `/design/harness/` に配置されるエンジン群。契約の制約を自動検証し、プラットフォーム向け成果物を出力。

---

## 3. AI / エージェント・ディレクティブ (AI Directives)

AIアシスタント（エージェント）および開発者が本プロジェクトでコードや契約を記述する際、以下のルールを**例外なく**遵守すること。

1. **仕様 (Contracts) の絶対視**: コンポーネントの実装やデザインスタイルの適用は、必ず `/design/contracts/` 以下の JSON 仕様に基づかなければならない。
2. **ハードコード絶対禁止と局所不形成（Fail-Local 哲学）**:
   - 生のカラーコード（`#hex`, `rgb`, `hsl`）や生の寸法値（`px`, `rem`, `em`, `vh`, `vw`）を直接記述することを固く禁ずる。
   - **「ハードコードで形成するくらいなら、何も形成しない」**: 万一ハードコードが混入した場合、システム全体をクラッシュさせるのではなく、ハードコードされたプロパティ・属性のみをトランスパイラおよびレンダラが出力から完全に除外・ドロップ（無効化）する。
   - 必要なスタイル値が存在しない場合は、ハードコードで代用するのではなく、必ず `contracts/tokens/` にセマンティックトークンを追加・定義してから参照すること。
3. **ハードコード・ゼロ監視ガード (Hardcode-Zero Sentinel)**:
   - 全CSS、Contracts JSON（サンプルHTMLを含む）、ランタイムスクリプトを走査する `hardcode-sentinel.ts` が検証パイプラインの最前線で作動する。
   - 1箇所のハードコードも残した状態でのビルド・タスク完了は許却されず、Exit code 1 で強制ブロックされる。
   - トークン不足が検知された場合、Sentinel は追加すべき Contracts の配置場所および JSON スニペットを自動案内する。
4. **Contracts 変更の手続き**: 仕様にない新しいコンポーネントや状態 (State) を追加したい場合は、必ず先に `/design/contracts/` 内の JSON 仕様を更新し、承認を得てから実装すること。
5. **検証 (Harness) の完全通過**: 生成したコードおよび仕様は、常に Harness (Layer 3) の Hardcode-Zero 検証、DTCG JSON スキーマ検証および WCAG 2.1 AA コントラスト検証を100%通過するものでなければならない。
6. **曖昧な命名の排除 (Explicit Naming)**: トークンなどのキー名・変数名において、一般的なプログラミング用語や既存概念（`prop`, `var`, `val`, `default`, `type` など）と混同を招く省略を行ってはならない。意図が正確かつ唯一に解釈できる名称（例: `proportional`, `primary`, `neutral` 等）を使用すること。
7. **仕様外の装飾・ノイズの禁止 (Proscription of Ad-hoc Ornamentation)**: 視覚的な目新しさを作るためであっても、対象ブランドの Contracts に定義されていないグラデーション、多色の混在、余分な境界線、無意義なアニメーションを勝手に追記してはならない。

---

## 4. コア原則 (Core Architectural Principles)

### 4.1 最小シード自律展開原則 (Zero-to-One Autonomous Derivation)
本システムは、`BRAND.md` に `seeds.colors.primary`（HEX 1色）と基本メタデータしか存在しない場合でも、UIシステム全体を完全に自己展開できなければならない。
* **12色相 × 15段階の汎用 OKLCH プリミティブ**: `primary` を基準アンカーとして 12色相汎用ヒュー（`red`〜`pink`）、無彩色スレート `neutral`（指定時は色相・彩度を保持）、低彩度 `smoke` の各15段階（`25–975`）を合成する。イエロー／アンバー／ライム域には単調増加の明度リフトと暗部暖色シフトを適用し、`effectiveL` 基準でシード色を保持する。
* **セマンティック役割マッピングとコントラスト自動ペアリング**: `default` は `neutral`、`secondary` は対比・スプリット補色系の汎用ヒュー、`tertiary` は控えめな `smoke`、`success`/`warning`/`danger` は `green`/`amber`/`red`（`primary`/`secondary` と衝突時は `lime`/`orange` へ自動シフト）へ割り当て、`bg.<role>` × `text.on-<role>` は実測 WCAG コントラスト比で自動選択する（高明度色相は `400` × `neutral.950`、通常色相は `600` × `white`）。

### 4.2 分離の原則とトークン反転 (Token Inversion Pattern)
スタイルの定義（Tokens）と、構造・振る舞い（Components）は完全に分離される。
* コンポーネント契約はスタイルプロパティの即値を直接参照せず、コンポーネント固有の抽象スロット変数（例: `--btn-bg`, `--card-bg`）を介してセマンティックトークンへ接続する。

### 4.3 7大コンポーネント構造パターン
すべてのUIコンポーネントは、以下の7つの構造パターンのいずれかに帰属し、一貫したスロット設計・状態管理・トークン注入が行われる。

1. **直交型 (`orthogonal`)**: `Button`, `Badge`, `Chip`
   - 形状バリアント（filled, outlined, tinted）と役割モディファイア（primary, secondary, neutral, etc.）が直交合成される。
2. **コンテナ型 (`container`)**: `Card`, `Alert`, `Callout`, `Blockquote`
   - 空間の境界を画定し、Canvas と Surface の視覚的ヒエラルキーを統率する。
3. **コントロール型 (`control`)**: `Input`, `Select`, `Combobox`, `Switch`, `SearchBar`
   - 入力・選択・トグル操作を担い、フォーカス（`:focus-visible`）、無効（`disabled`）、バリデーション状態を厳格に保持する。
4. **タイポグラフィ・インライン型 (`typography`, `inline`)**: `Heading`, `Link`, `Annotation`, `Copyright`
   - 文字情報の階層（H1〜H6）、可読性、ハイパーリンク挙動を規定する。
5. **ナビゲーション・リスト型 (`nav`, `list`)**: `TopBar`, `Tab`, `Pagination`, `MenuList`, `List`
   - 階層移動、ページネーション、アイテムリストの構造的関係性を定義する。
6. **オーバーレイ型 (`overlay`, `collapse`)**: `Dialog`, `Drawer`, `Tooltip`, `Accordion`
   - 画面の浮遊レイヤー、開閉コンテナ、モーダル対話と深度（Elevation）を制御する。
7. **レイアウト・構造型 (`layout`, `structure`)**: `Stack`, `Grid`, `ScrollContainer`, `Divider`, `FloatText`
   - 空間の配置・スクロール秩序、区切り、メディア回り込みを抽象化する。

### 4.4 アクセシビリティ・ファースト (Accessibility by Default)
* すべてのテキストと背景の組み合わせにおいて、**WCAG 2.1 AA 基準（通常テキスト 4.5:1 以上、大テキスト・UI境界 3.0:1 以上）** を Light / Dark 両テーマで数学的に強制する。
* 半透明（Alpha Blend）カラーや Glassmorphism を用いる場合も、実効合成色（Effective Blended Color）を計算した上でコントラストを自動検証する。

### 4.5 プラットフォーム不変性と等価的セマンティクス (Cross-Platform Equivalence)
* トークンは単なる「CSSの値」ではなく、プラットフォーム共通の設計意図（Design Intent）である。
* 空間充填を表す `auto` や比率・伸縮キーワードを設計トークンとして定義することで、Web（CSS Flexbox/Grid）のみならず、iOS（SwiftUI: `HStack`, `VStack`, `Spacer()`）や Android（Jetpack Compose: `Row`, `Column`, `Modifier.weight()`）への安全なトランスレーションを保証する。
