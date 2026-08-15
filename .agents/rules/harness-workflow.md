# Harness Error Resolution Workflow

本プロジェクトにおいて、AIエージェントが `npm run build` または `validator.ts` によるビルドエラー（Harness Validation Failed）に直面した場合、以下の行動規範を例外なく遵守すること。
これは、AIが当てずっぽうな修正を繰り返して無限ループに陥ることを防ぎ、アーキテクチャの原則に沿った論理的な解決を導くための重要なルールです。

## 1. エラー原因の分析 (Analyze)
エラーに直面した場合、**直ちにコードを書き換えて再実行してはならない。**
まずはエラーメッセージを読み込み、以下のどのルールに違反したかを分析すること。
* `Naming Violation`: 予約語の衝突や命名規則違反。
* `Math Violation`: グリッド (4px) ベースや事前定義された Micro Offset から外れた数値の使用。
* `Design Rule Violation`: `#FFF` や `1px` などのハードコード、または `calc()` 等のCSS特有関数の使用。
* `Cross-Platform Violation`: `flexDirection` や `display` といった Web依存プロパティの使用、`[disabled]` といった DOM セレクタの使用、または `{spacing} {spacing}` といったショートハンドの文字列使用。
* `Component Schema Violation`: 許可されていない Slot や State 名の使用。

## 2. アーキテクチャの原則に沿った解決 (Abstract)
エラーの原因が「CSSやDOM依存」であった場合、CSSを書くのではなく、**抽象概念 (Semantic Abstraction)** へ移行すること。
* 例1: `flexDirection` や `display: flex` は削除し、`"layout": { "$value": { "direction": "horizontal", "wrap": true }, "$type": "layout" }` に置き換える。
* 例2: `padding: "{x} {y}"` は削除し、`"padding": { "$value": { "paddingY": "{x}", "paddingX": "{y}" }, "$type": "dimension" }` のようにオブジェクトプロパティに展開する。
* 例3: `states` の `:focus-within` キーは `focus` にリネームする。

## 3. 無限ループの防止 (Circuit Breaker)
* エージェントは自身の思考履歴（またはトランスクリプト）を確認し、**「同じ原因のエラー」で3回連続してバリデーションに失敗した場合、自律的なリトライを即座に中止すること。**
* 中止後、ユーザーに対して「どのように抽象化・解決すべきか判断がつかないため、設計のヒントをください」と報告し、指示を仰ぐこと。

## 4. トランスパイラへの委譲 (Transpilation Delegation)
コンポーネント (JSON) 側で Web 専用のプロパティを解決しようとしないこと。もし抽象概念からの変換先（例: `$type: layout` をどうCSSにするか）が `css-variables.ts` に実装されていない場合は、Component JSON ではなく **`css-variables.ts` の `resolveTokenProperties` 等のトランスパイルロジック側をアップデートすること**。

## 5. ガイドラインとカタログの自動更新 (Catalog Synchronization)
* 新しいトークンやコンポーネントの JSON を作成・変更した際は、`npm run build` を実行することで `catalog.json` および `{brand}.css`（例: `milklab.css`）が自動生成され、ガイドラインUI（`index.html`）に即座に反映される。
* 個別のコンポーネントサンプルのために静的 HTML を増やすのではなく、データ駆動（JSON）で完結させること。
