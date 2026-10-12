---
name: contract-evolution
description: >-
  仕様（Contracts: rules.json, tokens/*.json, components/*.json）の変更や新規追加を行う際に、
  防壁スクリプト（hardcode-sentinel, validator, transpiler）の同期・更新と整合性検証を自律実行するスキル。
  コンポーネント追加、トークン追加、スタイリングルール変更のタスクで必ず発動する。
---

# Contract Evolution Protocol (仕様変更・防壁自動同期プロトコル)

本スキルは、デザインシステム憲法（`DESIGN.md`）および契約（`design/contracts/`）に変更・追加が発生した際、
監視・防壁スクリプト（`hardcode-sentinel.ts` 等）を即座に追従・アップデートさせ、**ハードコードが1箇所も残らない状態を完全に維持するための標準作業手順（SOP）** です。

---

## 遵守すべき大原則 (Core Commandments)

1. **Fail-Local 哲学の厳守**:
   「ハードコードで形成するくらいなら、何も形成しない」。プロパティ単位でハードコードを排除し、スタイル即値（`#hex`, `px`, `rem` など）の場当たり的な記述を一切許容しない。
2. **Contracts First**:
   コードやCSSに直接スタイルを書くのではなく、必ず `design/contracts/` 以下のトークンまたはコンポーネント契約を更新する。
3. **同期と防壁の常時稼働**:
   仕様を変更した後は、必ず `sync:guards` と `check:hardcode` を実行し、防壁スクリプトと仕様定義の乖離をゼロにする。

---

## 標準作業手順 (Standard Operating Procedure)

### Step 1: 仕様（Contracts）の更新または新規作成
目的とする変更に応じて、以下のファイルを編集します。

* **新トークンの追加**:
  - `design/contracts/primitives/*.json` (知覚スケール・基礎物理値)
  - `design/contracts/foundations/*.json` (意味論トークン)
  - `design/contracts/layouts/tokens.json` (レイアウト寸法トークン)
* **新レイアウト・コンポーネントの追加**:
  - `design/contracts/layouts/macro/<name>.json`, `micro/<name>.json` (画面骨格・整列プリミティブ)
  - `design/contracts/components/<name>.json` (UI対話・表示コンポーネント)
  - ※ サンプルHTML内のインラインスタイルにはハードコードを書かず、セマンティッククラスまたはトークン変数を使用すること。
* **単位・制約の追加**:
  - `design/contracts/rules.json` (例: `allowedUnits.spacing` への新規単位追加)

---

### Step 2: 防壁・テンプレートの自動同期 (Sync Guards)
仕様変更後、直ちに以下のコマンドを実行して防壁設定およびテンプレート契約を自動同期します。

```bash
npm run sync:guards --prefix design/harness
```

* **動作内容**:
  - `rules.json` の許容単位・禁止スタイルを防壁（Sentinel）設定に反映
  - アクティブな契約と `templates/contracts/` を自動同期
  - 単位やルールの矛盾（Unit Violation の可能性）を事前検知

---

### Step 3: ハードコード・ゼロ監視スキャン (Sentinel Guard Check)
変更したファイルおよび既存ファイル全体にハードコードが含まれていないかを検証します。

```bash
npm run check:hardcode --prefix design/harness
```

* **判定**:
  - ✅ **0件 (Pass)**: Step 4 へ進行。
  - 🚨 **検知された場合**:
    - ターミナルに表示される `[Token Deficiency Guide]` を確認。
    - 既存トークンが存在する場合は `var(--...)` に置換。
    - 存在しない場合は `contracts/tokens/` に定義を追加して再実行。
    - **ハードコードが残ったままタスクを完了することは厳禁。**

---

### Step 4: 全体パイプラインの完全実行 (Build & Verification)
ハーネス全体のビルド・バリデーションを実行し、すべてのテストがグリーンであることを確認します。

```bash
npm run start --prefix design/harness
```

このコマンドにより以下の検証が連動実行されます：
1. `sync:guards`: 防壁同期
2. `generator.ts`: シード自律展開
3. `hardcode-sentinel.ts`: ハードコード・ゼロ検証
4. `brand-validator.ts` / `validator.ts`: DTCG スキーマ検証
5. `a11y-validator.ts`: WCAG 2.1 AA コントラスト自動検証
6. `transpilers/css-variables.ts`: Pure @layer CSS & カタログ生成
