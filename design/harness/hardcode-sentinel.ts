import * as fs from 'fs';
import * as path from 'path';
import {
  ROOT_DIR,
  CONTRACTS_DIR,
  GUIDELINE_DIR,
  PRIMITIVES_DIR,
  FOUNDATIONS_DIR,
  LAYOUTS_DIR,
  LEGACY_TOKENS_DIR,
  listContractDirs,
  loadJsonSafe
} from './core/contract-loader';

export interface HardcodeViolation {
  file: string;
  line: number;
  snippet: string;
  matchedValue: string;
  type: 'color' | 'dimension' | 'inline-style' | 'shorthand';
  suggestedToken?: string;
  tokenDeficiencyNotice: string;
}

interface ShowcaseClassWarning {
  file: string;
  className: string;
  snippet: string;
}

// 1. Build Token Dictionary for suggestions
interface TokenMeta {
  key: string;
  varName: string;
  value: any;
  type: string;
}

const tokenDictionary: TokenMeta[] = [];

function loadTokensRecursively(node: any, prefix = '') {
  if (typeof node !== 'object' || node === null) return;
  for (const key in node) {
    if (key.startsWith('$')) continue;
    const fullKey = prefix ? `${prefix}.${key}` : key;
    const child = node[key];
    if (child && typeof child === 'object') {
      if ('$value' in child) {
        tokenDictionary.push({
          key: fullKey,
          varName: `--${fullKey.replace(/\./g, '-')}`,
          value: child.$value,
          type: child.$type || 'dimension'
        });
      }
      loadTokensRecursively(child, fullKey);
    }
  }
}

function loadTokensFromDirectory(dir: string) {
  if (!fs.existsSync(dir)) return;
  for (const file of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, file.name);
    if (file.isDirectory()) {
      loadTokensFromDirectory(fullPath);
    } else if (file.name.endsWith('.json')) {
      loadTokensRecursively(loadJsonSafe(fullPath, {}));
    }
  }
}

if (fs.existsSync(LEGACY_TOKENS_DIR)) loadTokensFromDirectory(LEGACY_TOKENS_DIR);
loadTokensFromDirectory(PRIMITIVES_DIR);
loadTokensFromDirectory(FOUNDATIONS_DIR);
const layoutsTokensFile = path.join(LAYOUTS_DIR, 'tokens.json');
if (fs.existsSync(layoutsTokensFile)) {
  loadTokensRecursively(loadJsonSafe(layoutsTokensFile, {}));
}

// 2. Suggest Token or Provide Addition Guidance
function generateTokenGuidance(val: string, propertyContext: string): { suggestedToken?: string; notice: string } {
  const normalizedVal = val.trim().toLowerCase();

  let valPx: number | null = null;
  if (normalizedVal.endsWith('px')) {
    valPx = parseFloat(normalizedVal.replace('px', ''));
  } else if (normalizedVal.endsWith('rem')) {
    valPx = parseFloat(normalizedVal.replace('rem', '')) * 16;
  }

  const exactMatch = tokenDictionary.find((t) => {
    if (typeof t.value === 'string' && t.value.toLowerCase() === normalizedVal) return true;
    if (valPx !== null && typeof t.value === 'string') {
      if (t.value.endsWith('px') && parseFloat(t.value) === valPx) return true;
      if (t.value.endsWith('rem') && parseFloat(t.value) * 16 === valPx) return true;
    }
    return false;
  });

  if (exactMatch) {
    return {
      suggestedToken: exactMatch.varName,
      notice: `既存のトークン "{${exactMatch.key}}" (CSS変数: var(${exactMatch.varName})) が利用可能です。\n   ハードコードを置換してください: "var(${exactMatch.varName})"`
    };
  }

  const isColor = /(#[0-9a-fA-F]{3,8}|rgba?\(|hsla?\()/.test(normalizedVal);
  if (isColor) {
    return {
      notice:
        `【トークンの追加が必要です (Missing Color Token)】\n` +
        `   値 "${val}" に該当するカラートークンが存在しません。\n` +
        `   1. \`design/contracts/primitives/colors.json\` または \`foundations/color-light.json\` に新しいカラートークンを追加してください。\n` +
        `   2. トークン参照として使用してください: var(--color-custom)`
    };
  }

  if (valPx !== null) {
    return {
      notice:
        `【トークンの追加が必要です (Missing Spacing/Layout Token)】\n` +
        `   寸法 "${val}" (${valPx}px) に該当する設計トークンが存在しません。\n` +
        `   1. \`design/contracts/layouts/tokens.json\` または \`primitives/spacing.json\` に追加してください (${propertyContext})。\n` +
        `   2. トークン参照として使用してください: var(--layout-custom) または "{layout.custom}"`
    };
  }

  return {
    notice:
      `【トークンの追加が必要です】\n` +
      `   値 "${val}" に対応するトークンが契約（Contracts）に存在しません。\n` +
      `   \`design/contracts/primitives/\` または \`foundations/\` 以下の適切なトークンファイルに定義を追加し、トークン経由で参照してください。`
  };
}

// 3. Scan rules
const violations: HardcodeViolation[] = [];
const showcaseWarnings: ShowcaseClassWarning[] = [];
const FORBIDDEN_SHOWCASE_CLASS_REGEX = /\b(demo-container-(?:sm|md|lg)|demo-stage|demo-card|component-stage)\b/g;

function scanCssLine(line: string, fileRel: string, lineNum: number) {
  const trimmed = line.trim();
  if (trimmed.startsWith('/*') || trimmed.startsWith('//') || trimmed.startsWith('*')) return;
  if (/^(@|:|\.|#|[a-zA-Z0-9_\-\s,>+~:]+\{)/.test(trimmed) && !trimmed.includes(':')) return;

  const inlineStyleMatch = line.match(/style=["']([^"']+)["']/i);
  if (inlineStyleMatch) {
    const rawStyle = inlineStyleMatch[1];
    const strippedStyle = rawStyle.replace(/var\([^)]+\)/g, '');
    if (/(#[0-9a-fA-F]{3,8}|rgba?\([^)]*\)|\b[1-9]\d*(\.\d+)?(px|rem|em|vh|vw)\b)/i.test(strippedStyle)) {
      const guidance = generateTokenGuidance(strippedStyle, 'inline-style');
      violations.push({
        file: fileRel,
        line: lineNum,
        snippet: line.trim(),
        matchedValue: strippedStyle.trim(),
        type: 'inline-style',
        suggestedToken: guidance.suggestedToken,
        tokenDeficiencyNotice: guidance.notice
      });
      return;
    }
  }

  const propMatch = line.match(/^\s*([a-zA-Z-]+)\s*:\s*([^;]+);?/);
  if (propMatch) {
    const prop = propMatch[1].toLowerCase();
    const val = propMatch[2].trim();

    if (/^(0|0px|none|transparent|inherit|initial|auto|currentColor|solid|dashed|dotted)$/i.test(val)) return;

    const strippedVal = val.replace(/var\([^)]+\)/g, '');

    const colorMatch = strippedVal.match(/(#[0-9a-fA-F]{3,8}|rgba?\([^)]+\)|hsla?\([^)]+\))/i);
    if (colorMatch) {
      const guidance = generateTokenGuidance(colorMatch[1], prop);
      violations.push({
        file: fileRel,
        line: lineNum,
        snippet: line.trim(),
        matchedValue: colorMatch[1],
        type: 'color',
        suggestedToken: guidance.suggestedToken,
        tokenDeficiencyNotice: guidance.notice
      });
      return;
    }

    const dimMatch = strippedVal.match(/\b([1-9]\d*(\.\d+)?|0\.\d+)(px|rem|em|vh|vw)\b/i);
    if (dimMatch) {
      const guidance = generateTokenGuidance(dimMatch[0], prop);
      violations.push({
        file: fileRel,
        line: lineNum,
        snippet: line.trim(),
        matchedValue: dimMatch[0],
        type: 'dimension',
        suggestedToken: guidance.suggestedToken,
        tokenDeficiencyNotice: guidance.notice
      });
      return;
    }
  }
}

function scanShowcaseHtml(html: string, locationLabel: string) {
  const htmlLines = html.split('\n');
  htmlLines.forEach((hLine: string, hIdx: number) => {
    scanCssLine(hLine, `${locationLabel}:${hIdx + 1}`, hIdx + 1);
    let m: RegExpExecArray | null;
    FORBIDDEN_SHOWCASE_CLASS_REGEX.lastIndex = 0;
    while ((m = FORBIDDEN_SHOWCASE_CLASS_REGEX.exec(hLine)) !== null) {
      showcaseWarnings.push({
        file: `${locationLabel}:${hIdx + 1}`,
        className: m[1],
        snippet: hLine.trim().slice(0, 120)
      });
    }
  });
}

// 4. Scan files
function scanFile(filePath: string) {
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, 'utf8');
  const relPath = path.relative(ROOT_DIR, filePath);

  if (filePath.endsWith('.json')) {
    try {
      const data = JSON.parse(content);
      if (data.examples && Array.isArray(data.examples)) {
        data.examples.forEach((ex: any, idx: number) => {
          if (ex.html && typeof ex.html === 'string') {
            scanShowcaseHtml(ex.html, `${relPath} (examples[${idx}].html)`);
          }
        });
      }
      if (data.showcase && Array.isArray(data.showcase)) {
        data.showcase.forEach((sc: any, idx: number) => {
          if (sc.html && typeof sc.html === 'string') {
            scanShowcaseHtml(sc.html, `${relPath} (showcase[${idx}].html)`);
          }
        });
      }
    } catch {
      // Ignore parse errors (handled by validator.ts)
    }
    return;
  }

  const lines = content.split('\n');
  let inTokenLayer = false;
  lines.forEach((line, idx) => {
    if (filePath.endsWith('.css')) {
      if (/@layer\s+tokens\s*\{/.test(line)) {
        inTokenLayer = true;
        return;
      }
      if (inTokenLayer && /^\}\s*$/.test(line)) {
        inTokenLayer = false;
        return;
      }
      if (inTokenLayer) return;
    }

    scanCssLine(line, relPath, idx + 1);
  });
}

// Run Scans
console.log('🛡️  Starting Hardcode-Zero Sentinel Scan...');

if (fs.existsSync(GUIDELINE_DIR)) {
  fs.readdirSync(GUIDELINE_DIR)
    .filter((f) => f.endsWith('.css'))
    .forEach((f) => {
      scanFile(path.join(GUIDELINE_DIR, f));
    });
}

function scanContractsRecursively(dir: string) {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      scanContractsRecursively(fullPath);
    } else if (entry.name.endsWith('.json')) {
      scanFile(fullPath);
    }
  }
}

for (const dir of listContractDirs()) {
  scanContractsRecursively(dir);
}

scanFile(path.join(GUIDELINE_DIR, 'app.js'));

// 5. Output Report
if (showcaseWarnings.length > 0) {
  console.error('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.error(`🚨 [Showcase Governance Violation] ${showcaseWarnings.length} 件の非公式禁止クラス（demo-container-* 等）が検出されました！`);
  console.error('   【原則】docs/showcase-spec.md 原則2 に従い、公式レイアウトクラスまたは契約の maxWidth を使用してください。');
  console.error('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
  showcaseWarnings.forEach((w, idx) => {
    console.error(`[#${idx + 1}] ${w.file}`);
    console.error(`    禁止クラス: ".${w.className}"`);
    console.error(`    抜粋: "${w.snippet}"`);
  });
}

if (violations.length > 0 || showcaseWarnings.length > 0) {
  if (violations.length > 0) {
    console.error('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.error(`🚨 [Hardcode Sentinel] ${violations.length} 件のハードコードが検知されました！`);
    console.error('   【原則】ハードコードされたプロパティ・属性は何も形成されず除外されます。');
    console.error('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

    violations.forEach((v, idx) => {
      console.error(`[#${idx + 1}] ${v.file}:${v.line}`);
      console.error(`    コード: "${v.snippet}"`);
      console.error(`    検知値: "${v.matchedValue}" (${v.type})`);
      console.error(`    ⚠️  [Fail-Local 挙動]: このスタイルプロパティはトランスパイル・レンダリング時に除外され、何も形成されません。`);
      console.error(`    ${v.tokenDeficiencyNotice}`);
      console.error('────────────────────────────────────────────────────────────');
    });
  }

  console.error(`\n❌ 検証失敗: ハードコード ${violations.length} 件 / 非公式禁止クラス ${showcaseWarnings.length} 件を解消してください。\n`);
  process.exit(1);
} else {
  console.log('🎉 [Pass] No hardcoded styles or forbidden showcase classes detected! All styles are bound to semantic tokens.');
  process.exit(0);
}
