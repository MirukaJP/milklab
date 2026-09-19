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
    accent: "{seeds.colors.lavender}"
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

# Brand Concept (Milk & Coffee)

このドキュメントは、本プロジェクト（ブランド）固有のデザインコンセプトや意図を自然言語で定義するものです。
AIアシスタントやデザイナー・エンジニアは、具体的なデザイントークン（JSON）を設計・修正する前に、必ずこのドキュメントを参照してブランドの意図を汲み取ってください。

---

## 1. 全体コンセプト: "Milk & Coffee"
* **テーマ**: 牛乳の持つ「なめらかさ」「純粋さ」と、香り豊かなコーヒーの「温かみ」「コク」を組み合わせた、透明感と心地よいコントラストが共存するモダンデザイン。
* **印象**: クリアでフレッシュ、かつ有機的（オーガニック）な親しみやすさ。

## 2. ２つの時間のストーリーと情景
本ブランドでは、ライトテーマとダークテーマを単なる「白と黒の背景切り替え」として扱いません。２つの明度差を、**1日の特定の心地よい時間と情景**として再構築します。

* **Light Theme: 「気持ちの良い晴れた日の朝食」**
  * 窓から差し込む暖かな陽光、新鮮な空気、みずみずしい食材。明るくポジティブで解放感があり、爽やかなコントラストで満たされる世界。
  * グラスに注がれた冷たいミルクがメインイメージ。
* **Dark Theme: 「すべてが落ち着いた夜のひとり時間（夜食）」**
  * 照明を控えめにして楽しむ静かな没入タイム。過度な刺激（純粋な原色の眩しさ）を避け、温かみとコクのある低明度・静寂・安心感を提供する世界。
  * ほっとするコーヒーがメインイメージ。

## 3. レイヤー構造と基本配色方針 (Layer & Semantic Foundations)
本ブランドでは、画面の空間的奥行き（深度）と情報の可読性を担保するため、背景・サーフェス・テキストの階層関係を以下のように定義します。

### 共通
* **Primary**: `sky.500`（牛乳のパッケージをイメージするスカイブルー。ボタンや重要なリンクなどに使用する）
  * background: `sky.500`
  * text: `sky.600`
  * border: `sky.500`
* **Accent**: `lavender.500`（アクセントカラーとして使用する）
  * background: `lavender.500`
  * text: `lavender.600`
  * border: `lavender.500`
* **Success**: `herb.500`（成功ステータスに使用する）
  * background: `herb.600`
  * text: `herb.600`
  * border: `herb.500`
* **Warning**: `patisserie.500`（警告ステータスに使用する）
  * background: `patisserie.500`
  * text: `patisserie.700`
  * border: `patisserie.500`
* **Danger**: `berry.500`（危険ステータスに使用する）
  * background: `berry.500`
  * text: `berry.600`
  * border: `berry.500`

### Light Theme（気持ちの良い晴れた日の朝食）
* Background:
  * **Canvas / Main Background (`background.base`)**: `sky.50`（朝の澄んだ空気を感じさせる極薄のスカイブルー）
  * **Surface / Container Layer (`background.surface`)**: `white`（新鮮な純白ミルクの清潔感あるコンテナ面。背面の空色からくっきりと浮き出るレイヤー）
  * **Primary (`background.primary`)** : `sky.500`（牛乳のパッケージをイメージするスカイブルー。ボタンや重要なリンクなどに使用する）
    * この背景の上のテキストは`white`のみ許可される
  * **反転背景色 (`background.inverse`)**: `cafe.900`（視認性を確保するために必ず `cafe.900` を使用）
* Text:
  * **基本テキスト (`text.base`)** : `cafe.900`（深煎りエスプレッソの濃厚なカフェダーク。純黒を避け、温かみと高いコントラスト比を両立）
  * **補助テキスト (`text.muted`)**: `cafe.700`（視認性と落ち着きを兼ね備えたカフェミディアム）
  * **反転色テキスト (`text.inverse`)**: `white` (視認性を確保するために必ず `white` を使用)
* Border:
  * **基本ボーダー (`border.base`)**: `sky.200`（朝の澄んだ空気を感じさせる極薄のスカイブルー）
  * **控えめボーダー (`border.muted`)**: `sky.100`（アクセントカラーとして使用する）

### Dark Theme（静かな夜のひとり時間）
 * Background:
  * **Canvas / Main Background (`background.base`)**: `cafe.950`（より深いコクを持った最深のダークカフェ空間）
  * **Surface / Container Layer (`background.surface`)**: `cafe.800`（手前に浮き上がるダークカフェのコンテナ面。または `milk` の極微細ベール）
  * **Primary (`background.primary`)** : `sky.500`（牛乳のパッケージをイメージするスカイブルー。ボタンや重要なリンクなどに使用する）
    * この背景の上のテキストは`white`のみ許可される
  * **反転背景色 (`background.inverse`)**: `white`（視認性を確保するために必ず `white` を使用）
* Text:
  * **基本テキスト (`text.base`)** : `cafe.50`（柔らかく灯る温かいミルクホワイト）
  * **補助テキスト (`text.muted`)**: `cafe.300`（静かで眩しくない補助テキスト）
  * **反転色テキスト (`text.inverse`)**: `cafe.900` (視認性を確保するために必ず `cafe.900` を使用)
* Border:
  * **基本ボーダー (`border.base`)**: `cafe.600`（標準的な区切り線・コンポーネント枠）
  * **控えめボーダー (`border.muted`)**: `cafe.700`（アクセントカラーとして使用する）


## 4. カラーパレットの意図 (Color Intent)
各カラーパレットは、**「窓から見える景色」「食卓に並ぶ飲み物や料理」「部屋とテーブルの空間を美しく整え、リラックスした雰囲気作りをもたらす装飾（植物・アロマ）」**という**生活空間の3次元ストーリー**として配置されています。

1. **食卓を支えるベース＆ドリンク (Café & Neutral)**
   * **`milk`**: 朝を告げる新鮮な牛乳とミルクフォーム。温かみを感じるクリームホワイト。
   * **`cafe`** (Milk + Coffee): 浅煎りラテから深煎りエスプレッソまでを包括するカフェスケール。従来の無機質なグレーを排し、温かみとコクを持ったグレイスケールとしてすべてのニュートラル（テキスト、枠線、暗色背景）を支える。

2. **窓から見える空と時間経過 (Scenery)**
   * **`sky`**: 朝食の窓辺（100〜300）の快晴の空から、日中の清潔なロイヤル・サファイアブルー（400〜600/Primary Action）、そしてすべてが静めどまってゆく夜空の星陰（700〜950）までをつなぐ透明なタイムライン。

3. **食卓を彩る食材と美食 (Food & Dessert)**
   * **`patisserie` (Warning/注目)**: 朝のシリアルやとろけるバターから、香ばしい黄金色の焼き加減、そして夜食に寄り添うタルトなどの焼き菓子までを現すゴールド・アンバー。
   * **`berry` (Danger/Error)**: 朝の軽やかないちごミルクから、夜食のケーキに添える大人のバーガンディ/フランボワーズまで。暗闇でも心地よい存在感を維持する上品な赤。

4. **空間を飾る安らぎの植物とアロマ (Room & Decoration)**
   * **`herb` (Success/完了)**: 朝採りハーブや新鮮なサラダから、夜寝る前の温かく沈静するハーブティー・緑茶まで。安心・成功ステータスに寄り添う新鮮な緑。
   * **`lavender` (Relax & Magic)**: 朝の心地よい涼み・さわやかなハーブの香りから、夜のひとり時間を静かに包み込んで極上の「眠りと安らぎ」を導くリフレッシュ・アロマパープル。心とお部屋を美しくトーンダウンさせ、深い安眠や特別な集中をもたらす装飾色。

## 5. 形状と空間の意図 (Shape & Spacing Philosophy)
* **丸み (Border Radius)**: 柔らかさと親密さを与えるために主要要素の角には一貫した丸み（`radius-fluid: 9999px` など）を適用する。一方で、規律や計測を示すような境界やインジケーター等の構造的要素には装飾的な丸みを排し（`radius: 0`）、機能に合わせた図形的シャープさを持たせること。
* **Glassmorphism (すりガラス効果)**: UIの重なり（階層）を表現するために、単純な不透明色の塗り重ねではなく、半透明の `milk.glass` や `cafe.glass` に `backdrop-filter: blur()` を組み合わせ、背面の層を適度に透過させる表現を適切に使用する。可読性を維持するため、モーダルやカードなどの機能的な重なり表現にとどめること。
  * **`milk.glass`**: 白濁したミルクの清潔感と透明感を表現する浅明度すりガラス層。
    * 朝（Light）: 背景 `white` 60%透過 (`alpha.firm`) / ボーダー `white`
    * 夜（Dark）: 背景 `white` 16%透過 (`alpha.low`) / ボーダー `milk.600`
  * **`cafe.glass`**: カフェ・エスプレッソの深みと落ち着きを表現する濃明度すりガラス層。
    * 朝（Light）: 背景 `cafe.500` 16%透過 (`alpha.low`) / ボーダー `cafe.500`
    * 夜（Dark）: 背景 `cafe.950` 60%透過 (`alpha.firm`) / ボーダー `cafe.800`
* **間取りとハイブリッド・スケール構成 (Spacing Strategy)**:
  * 過密な詰込みを避けた、ゆとりのあるレイアウトを構築する。この意図を正確に具現化するため、スペーシング・トークンは以下の明確な用途を持った4層（Hybrid Space Scale）で構成する。
    1. **Static Scale (4px グリッド)**: 構造の数理的秩序を守るため、大枠の余白は4の倍数（0〜128px）を厳格な基準とする。
    2. **Micro Optical Adjustment (1〜3px)**: アイコンとテキストの隣接時などに生じる「人間的な目の視覚的ズレ」を修正するための例外的な錯視補正としてのみ適用させる単一ピクセル群。
    3. **Proportional Scale (em)**: ボタンのパディングや段落内部など、テキストのフォントサイズと連動して比例縮尺させるべき箇所には、固定ピクセルではなく比例単位（`em`）を義務付ける。（※キー名は "property" との混同を避けるため「proportional / em」と明記する）。
    4. **Fluid Macro Scale (clamp) & Auto**: 画面幅の変化に順応させたいレイヤー区切りには `clamp()` による可変値を用い、空間の自動補正・無限延伸には `auto` キーワードを用いる。

## 6. タイポグラフィとフォント構成 (Typography & Hierarchy)
* **フォントファミリーの選定**: 朝・夜いずれのテーマにおいても、モダンで透明感が高く、画面上でのクリアな視認性と優れた汎用性を達成するため、「**Outfit & Noto Sans JP**」を公式フォントファミリーとして固定指定する。
* **機能重視のスケール統制**: 装飾やアドホックな書体の見かけやすさに頼ることを断絶し、役割ごとに階層化されたサイズと定数による行高・太さの連鎖（トークン仕様）のみによって文字情報を構成する。

## 7. 演出の規律と引き算の美学 (Zero-Noise & Minimalist Directives)
* **装飾的ノイズの徹底排除**: 一時的な視覚の映えを目的とした「無意義な多色の混在」「グラデーションの乱用」「装飾枠線や意味のない区切り線」を強力に禁止する。
* **直感的でシンプルなインタラクション**:
  * 静的に置いてある通常の UI 要素や展示見本（ショーケース）においては、幾何学的な形とその間の『余白』自体の価値を見せるため、不要な色変更・過剰演出を加えないこと。
  * `hover` などのユーザー操作が発生した際のアクションフィードバックも過剰な動きや光を取り入れず、必要な領域のみを明確な単一色（例：スカイブルー `sky-100` / `#e0f2fe` などの穏やかな面での反応）で塗りつぶし変更するにとどめるなど、機能的で明確な状態提示に専念すること。

## 8. コンポーネントデザイン指針 (Component Design Directives) [任意]
ブランド固有のコンポーネント表現や造形的こだわりがある場合に記述します（未記述の場合は汎用標準ルールが適用されます）。

* **Button (ボタン)**:
  * 形状: 丸みのあるカプセル形状（`radius-fluid` / `radius.pill`）または適度な丸み（`radius.md`）を採用し、親しみやすさと押しやすさを両立。
  * バリアント体系と色彩:
    * `Filled (塗りつぶし)`: 中央から外側に向けて少し明るくなる微細な放射グラデーション（`radial-gradient`）を施す。同時に、グラデーション非対応時やハイコントラストモード等のフォールバックとしてソリッド単色背景（`background-color`）を維持する。
      * `Default Filled`: 朝（Light）: `neutral.700` から `neutral.800`（内側: `cafe.700` -> 外側: `cafe.800`） / 夜（Dark）: `cafe.100` から `white`（内側: `cafe.100` -> 外側: `white`）
      * `Primary Filled`: `primary.600` から `primary.500`（内側: `sky.600` -> 外側: `sky.500`）
      * `Accent Filled`: `accent.600` から `accent.500`（内側: `lavender.600` -> 外側: `lavender.500`）
    * `Outlined (枠線)`: 背景を透過（`transparent`）させ、カフェトーンのボーダー（`color.border.neutral`）で控えめな存在感を演出。
    * `Tinted (淡色ソフト背景)`: ミルク色や淡いカフェトーン（`color.tint.neutral`）の背景を用いて、柔らかなタッチターゲットを形成。
    * `Plain (透明・基底)`: 枠線や背景を持たず、基本テキスト色（`color.text.base`）のみで構成される最小限の基底スタイル。
    * `ステート系の禁止規律`: `Success`, `Warning`, `Danger` の各ステートカラーは、主要な意思決定アクション（Primary / Accent）との視覚的衝突や画面ノイズを防ぐため、**`Filled`（塗りつぶし）バリアントでの使用を禁止**する。ステート系のアクション・警告・通知ボタンには、必ず `Outlined`（枠線）、`Plain`（透明）、または `Tinted`（淡色ソフト背景）を使用すること。
* **Card (カード)**:
  * バリアント体系とレイヤー構造:
    * `Filled (塗りつぶし)`: 朝（Light）は純白の清潔なサーフェス（`background.surface`）、夜（Dark）は深みのあるダークカフェ（`cafe.800` / `background.surface`）として浮き上がらせる。
    * `Bordered (枠線)`: 濃い境界線や過剰なドロップシャドウは避け、極薄のボーダー（`border.neutral` / `border.muted`）で境界を表現。
    * `Glass (すりガラス)`: 半透明のミルクガラス（`milk.50` + 30%透過）に `backdrop-filter: blur()` を組み合わせ、背面の層を適度に透過させる表現。
* **Input / Form Control (入力フォーム)**:
  * 視覚的安定性: 背景色はサーフェスと馴染む透明感のあるトーンとし、フォーカス時に `primary`（`sky`）のフォーカスリング（`border.focus`）を穏やかに表示。
  * 状態表現: プレースホルダーは `text.muted`、エラー時は `danger`（`berry`）のアクセントを適切に付与。
