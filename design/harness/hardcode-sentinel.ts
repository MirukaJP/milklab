import * as fs from 'fs';
import * as path from 'path';

export interface HardcodeViolation {
  file: string;
  line: number;
  snippet: string;
  matchedValue: string;
  type: 'color' | 'dimension' | 'inline-style' | 'shorthand';
  suggestedToken?: string;
  tokenDeficiencyNotice: string;
}

const ROOT_DIR = path.resolve(__dirname, '../../');
const CONTRACTS_DIR = path.resolve(ROOT_DIR, 'design/contracts');
const TOKENS_DIR = path.join(CONTRACTS_DIR, 'tokens');
const GUIDELINE_DIR = path.resolve(ROOT_DIR, 'design/guideline');
const TRANSPILERS_DIR = path.resolve(__dirname, 'transpilers');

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
          type: child.$type || 'dimension',
        });
      }
      loadTokensRecursively(child, fullKey);
    }
  }
}

function loadTokensFromDirectory(dir: string) {
  if (!fs.existsSync(dir)) return;
  const files = fs.readdirSync(dir, { withFileTypes: true });
  for (const file of files) {
    const fullPath = path.join(dir, file.name);
    if (file.isDirectory()) {
      loadTokensFromDirectory(fullPath);
    } else if (file.name.endsWith('.json')) {
      try {
        const data = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
        loadTokensRecursively(data);
      } catch (e) {}
    }
  }
}

if (fs.existsSync(TOKENS_DIR)) loadTokensFromDirectory(TOKENS_DIR);
loadTokensFromDirectory(path.join(CONTRACTS_DIR, 'primitives'));
loadTokensFromDirectory(path.join(CONTRACTS_DIR, 'foundations'));
const layoutsTokensFile = path.join(CONTRACTS_DIR, 'layouts/tokens.json');
if (fs.existsSync(layoutsTokensFile)) {
  try {
    loadTokensRecursively(JSON.parse(fs.readFileSync(layoutsTokensFile, 'utf8')));
  } catch (e) {}
}

// 2. Suggest Token or Provide Addition Guidance
function generateTokenGuidance(val: string, propertyContext: string): { suggestedToken?: string; notice: string } {
  // Check if existing token matches closely
  const normalizedVal = val.trim().toLowerCase();
  
  // Clean raw units
  let valPx: number | null = null;
  if (normalizedVal.endsWith('px')) {
    valPx = parseFloat(normalizedVal.replace('px', ''));
  } else if (normalizedVal.endsWith('rem')) {
    valPx = parseFloat(normalizedVal.replace('rem', '')) * 16;
  }

  // Look for match in existing tokens
  const exactMatch = tokenDictionary.find(t => {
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

  // If no match found, guide how to define a new token
  const isColor = /(#[0-9a-fA-F]{3,8}|rgba?\(|hsla?\()/.test(normalizedVal);
  if (isColor) {
    return {
      notice: `【トークンの追加が必要です (Missing Color Token)】\n` +
              `   値 "${val}" に該当するカラートークンが存在しません。\n` +
              `   1. \`design/contracts/primitives/colors.json\` または \`foundations/color-light.json\` に新しいカラートークンを追加してください。\n` +
              `      例:\n` +
              `      "color": { "custom": { "$value": "${val}", "$type": "color" } }\n` +
              `   2. トークン参照として使用してください: var(--color-custom)`
    };
  }

  if (valPx !== null) {
    return {
      notice: `【トークンの追加が必要です (Missing Spacing/Layout Token)】\n` +
              `   寸法 "${val}" (${valPx}px) に該当する設計トークンが存在しません。\n` +
              `   1. \`design/contracts/layouts/tokens.json\` または \`primitives/spacing.json\` に追加してください。\n` +
              `      例 (\`tokens.json\`):\n` +
              `      "layout": {\n` +
              `        "custom": { "$value": "${val}", "$type": "dimension", "$description": "${propertyContext}用カスタム幅/余白" }\n` +
              `      }\n` +
              `   2. トークン参照として使用してください: var(--layout-custom) または "{layout.custom}"`
    };
  }

  return {
    notice: `【トークンの追加が必要です】\n` +
            `   値 "${val}" に対応するトークンが契約（Contracts）に存在しません。\n` +
            `   \`design/contracts/primitives/\` または \`foundations/\` 以下の適切なトークンファイルに定義を追加し、トークン経由で参照してください。`
  };
}

// 3. Scan rules
const violations: HardcodeViolation[] = [];

// Helper to check line for hardcodes
function scanCssLine(line: string, fileRel: string, lineNum: number) {
  // Ignore comments
  const trimmed = line.trim();
  if (trimmed.startsWith('/*') || trimmed.startsWith('//') || trimmed.startsWith('*')) return;
  // Ignore @layer, @media, @import, :root, selectors, standard css properties without raw values
  if (/^(@|:|\.|#|[a-zA-Z0-9_\-\s,>+~:]+\{)/.test(trimmed) && !trimmed.includes(':')) return;

  // Check for inline style attribute in HTML/JS
  const inlineStyleMatch = line.match(/style=["']([^"']+)["']/i);
  if (inlineStyleMatch) {
    const rawStyle = inlineStyleMatch[1];
    // Strip var(...) completely before checking for raw hardcoded units or colors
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

  // Check property declarations: e.g. "padding: 12px;" or "width: 280px;"
  const propMatch = line.match(/^\s*([a-zA-Z\-]+)\s*:\s*([^;]+);?/);
  if (propMatch) {
    const prop = propMatch[1].toLowerCase();
    const val = propMatch[2].trim();

    // Ignore transitions, font definitions with multiple fallbacks if purely keywords
    // Whitelist: standard resets like "margin: 0", "padding: 0", "border: none", "background: transparent"
    if (/^(0|0px|none|transparent|inherit|initial|auto|currentColor|solid|dashed|dotted)$/i.test(val)) return;

    // Strip var(...) and calc with vars
    const strippedVal = val.replace(/var\([^)]+\)/g, '');

    // Check for hardcoded colors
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

    // Check for hardcoded dimensions: 12px, 1.25rem, etc. (excluding 0, 0px, calc with only vars, and var(...) refs)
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

// 4. Scan files
function scanFile(filePath: string) {
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, 'utf8');
  const relPath = path.relative(ROOT_DIR, filePath);
  const lines = content.split('\n');

  // JSON contracts scan
  if (filePath.endsWith('.json')) {
    try {
      const data = JSON.parse(content);
      // Check "html" field in component contracts
      if (data.examples && Array.isArray(data.examples)) {
        data.examples.forEach((ex: any, idx: number) => {
          if (ex.html && typeof ex.html === 'string') {
            const htmlLines = ex.html.split('\n');
            htmlLines.forEach((hLine: string, hIdx: number) => {
              scanCssLine(hLine, `${relPath} (examples[${idx}].html:${hIdx + 1})`, hIdx + 1);
            });
          }
        });
      }
      if (data.showcase && Array.isArray(data.showcase)) {
        data.showcase.forEach((sc: any, idx: number) => {
          if (sc.html && typeof sc.html === 'string') {
            const htmlLines = sc.html.split('\n');
            htmlLines.forEach((hLine: string, hIdx: number) => {
              scanCssLine(hLine, `${relPath} (showcase[${idx}].html:${hIdx + 1})`, hIdx + 1);
            });
          }
        });
      }
    } catch (e) {}
    return;
  }

  // CSS, JS, TS scan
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
      if (inTokenLayer) return; // Skip token variable definitions
    }

    scanCssLine(line, relPath, idx + 1);
  });
}

// Run Scans
console.log('🛡️  Starting Hardcode-Zero Sentinel Scan...');

// Scan all css files in guideline directory
if (fs.existsSync(GUIDELINE_DIR)) {
  fs.readdirSync(GUIDELINE_DIR).filter(f => f.endsWith('.css')).forEach(f => {
    scanFile(path.join(GUIDELINE_DIR, f));
  });
}

// Scan component contracts across components/ and layouts/
function scanContractsRecursively(dir: string) {
  if (!fs.existsSync(dir)) return;
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      scanContractsRecursively(fullPath);
    } else if (entry.name.endsWith('.json')) {
      scanFile(fullPath);
    }
  }
}

scanContractsRecursively(path.join(CONTRACTS_DIR, 'components'));
scanContractsRecursively(path.join(CONTRACTS_DIR, 'layouts/macro'));
scanContractsRecursively(path.join(CONTRACTS_DIR, 'layouts/micro'));

// Scan guideline app.js
scanFile(path.join(GUIDELINE_DIR, 'app.js'));

// 5. Output Report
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

  console.error(`\n❌ 検証失敗: 合計 ${violations.length} 箇所のハードコードをトークンに置き換えるか、Contracts に定義を追加してください。\n`);
  process.exit(1);
} else {
  console.log('🎉 [Pass] No hardcoded styles detected! All styles are bound to semantic tokens.');
  process.exit(0);
}
