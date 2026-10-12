# Showcase Specification & Governance Guide (docs/showcase-spec.md)

本仕様書は、メタ・デザインシステム「Milklab」において、各コンポーネント契約（`design/contracts/components/*.json`）の `showcase` プロパティを記述・保守するための**厳格な記述標準（Showcase Governance Specification）**です。
エージェントおよび開発者は、例外なく本ドキュメントの規約を遵守してショーケースを記述しなければなりません。

---

## 1. 目的と位置づけ

### 1.1 ガイドラインの自律展開（Data-Driven Showcase）
本デザインシステムにおいて、ガイドラインポータル（`design/guideline/`）は「手動でデザインする静的サイト」ではなく、**「契約（Contracts JSON）から自律展開されるビューア」**です。
各コンポーネントの視覚的リファレンス、バリアント展開、利用例はすべて `design/contracts/components/*.json` の `showcase` プロパティによって定義されます。

### 1.2 掲載スタイルの不変性（Showcase Governance）
コンポーネントを追加・更新するたびにサンプルの余白や装飾、見出し構造が揺らぐことを防止するため、本仕様書はショーケースに記述できる HTML の構造・クラス・余白を厳格に標準化します。

---

## 2. JSON スキーマ構造規約

コンポーネント契約 JSON の `showcase` プロパティは、以下のオブジェクト配列で構成します：

```json
"showcase": [
  {
    "title": "1. Outlined Variants (.btn--outlined)",
    "description": "背景を持たず枠線のみで構成されたセカンダリアクション用ボタンです。",
    "html": "<div class=\"stack stack--horizontal stack--gap-md stack--wrap\"><button class=\"btn btn--outlined\">Default</button><button class=\"btn btn--outlined btn--primary\">Primary</button></div>"
  }
]
```

### フィールド定義
1. **`title` (string, 必須)**:
   * 形式: `連番. バリアント・機能名 (.公式クラス名)`
   * 例: `1. Outlined Variants (.btn--outlined)`, `2. Sizes Scale (5 Levels)`
2. **`description` (string, 任意)**:
   * 用途、コンテキスト、またはアクセシビリティ上の注意点を簡潔に記述します。
   * HTML タグは含めずプレーンテキストとして記述します（ポータル側で安全にエスケープ処理されます）。
3. **`html` (string, 必須)**:
   * 実際にレンダリングされるサンプル HTML 文字列です。
   * 以下の「HTML 記述の 5 大原則」に厳格に準拠しなければなりません。

---

## 3. HTML 記述の 5 大原則 (The 5 Rules of Showcase HTML)

### 原則 1: アドホックなインラインスタイルの絶対禁止 (Hardcode-Zero)
* `style="width: 200px;"` や生のカラーコード（`style="color: #3b82f6;"`）などの生値（px, rem, hex 等）は一切記述してはなりません。
* ハーネスの防壁スクリプト（`hardcode-sentinel.ts`）は `showcase[].html` を自動走査しており、ハードコードが検知された場合は即座にビルドを失敗させます。
* 要素の幅・余白・配置制御は、デザインシステムのセマンティッククラス（`.width-full` 等）やレイアウトコンポーネント（`stack`, `grid`）を使用してください。
* やむを得ず `style` を用いる場合は、必ずデザインシステム公式トークン変数（`var(--spacing-base-4)` 等）のみを使用してください。

### 原則 2: 標準レイアウトコンポーネントによる配置標準化
ショーケース内の要素配置は、必ずデザインシステム公式のレイアウトクラスを用いて構造化します：

* **横並び要素（ボタン、バッジ、チップ等の並び）**:
  ```html
  <div class="stack stack--horizontal stack--gap-md stack--wrap">
    <button class="btn btn--primary">保存</button>
    <button class="btn btn--outlined">キャンセル</button>
  </div>
  ```
* **縦並び要素（入力フォーム、リスト、スタック等の並び）**:
  ```html
  <div class="stack stack--gap-md">
    <div class="input">...</div>
    <div class="input">...</div>
  </div>
  ```
* **カードやグリッド配置（複数要素のレスポンシブ配置）**:
  ```html
  <div class="grid grid--gap-lg grid--cols-wide">
    <div class="card">...</div>
    <div class="card">...</div>
  </div>
  ```
* **非標準オレオレクラスの禁止**:
  `.component-stage`, `.demo-stage`, `.demo-container-*` 等の非公式クラスを作成・使用してはなりません。

### 原則 3: ブランド中立性と普遍的例文の徹底
* 特定のブランド名（「Milk & Coffee」など）に依存した文言をハードコードしてはなりません。
* UI ラベルには普遍的な語彙を使用します：
  * アクション: `送信`, `保存`, `キャンセル`, `更新`, `削除`, `戻る`, `次へ`
  * 状態: `通常 (Normal)`, `読み込み中 (Loading)`, `無効 (Disabled)`
  * フォーム: `お名前`, `メールアドレス`, `パスワード`, `検索キーワード`
* 長文サンプルが必要な場合は、和文・欧文・数字がバランスよく含まれた普遍的な文章を使用します。

### 原則 4: コンテキストに応じたカード囲みの標準化
* 背景色と同化しやすい単独コンポーネント（例: `Annotation`, 単体のテキスト系要素等）は、標準のカードで囲んで境界を明瞭にします：
  ```html
  <div class="card card--bordered">
    <div class="card__content">
      <div class="annotation">
        <span class="annotation__mark">※1</span>
        <span class="annotation__content">注釈テキストの普遍的なサンプルです。</span>
      </div>
    </div>
  </div>
  ```
* 既に `card` コンポーネントであるものや、自律的な境界線を持つコンポーネントをさらに外側からカードで囲む「マトリョーシカ構造」は禁止します。

### 原則 5: アクセシビリティ (a11y) の標準準拠
* アイコンのみのボタン（Close ボタンや検索ボタン等）には、必ず `aria-label="閉じる"` 等を付与してください。
* 入力要素には必ず正規スロット構造（`.input__label`, `.input__controls`, `.input__field`, `.input__hint`）を正しく組み合わせ、アクセシビリティ検証（WCAG 2.1 AA）に適合させてください。

---

## 4. コンポーネントカテゴリ別の推奨パターン集

### 4.1 フォーム & コントロール系 (`Input`, `Select`, `Switch`, `SearchBar`)
* 画面幅に関わらず自然に読めるよう、**縦並び（`stack stack--gap-md`）** を基本とします。
* サイズ展開（sm / base / lg）や状態（Normal / Focus / Disabled / Invalid）ごとにブロックを分割して定義します。

### 4.2 直交型アクション系 (`Button`, `Badge`, `Chip`)
* バリアント（Filled / Outlined / Tinted / Ghost 等）ごとにブロックを分割します。
* 各ブロック内では、折り返し可能な **横並び（`stack stack--horizontal stack--gap-md stack--wrap`）** で各色（Default, Primary, Secondary, Success, Warning, Danger）を整列させます。

### 4.3 コンテナ & サーフェス系 (`Card`, `Alert`, `Callout`)
* バリアント（Bordered, Muted, Primary 等）ごとにブロックを分割します。
* スロット（Header, Content, Footer 等）の構成パターンを網羅して提示します。

---

## 5. 移行とガバナンスの運用ルール

1. **二重管理の防止（テンプレート完全同期）**:
   * `design/contracts/components/*.json` を変更した際は、必ず `design/harness/templates/contracts/components/*.json` も同時に更新しなければなりません。
2. **変更後の検証義務**:
   * ショーケースを変更・追加した後は、必ず `npm run validate --prefix design/harness` を実行し、Sentinel 違反およびスキーマ違反が 0 件であることを確認しなければなりません。
