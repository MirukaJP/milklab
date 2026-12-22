import * as fs from 'fs';
import * as path from 'path';
import { parseBrandMd, validateAndEnrichBrand, getBrandMdPath } from './brand-validator';
import {
  generateOklchScale,
  generateUniversalPalette,
  resolveAccessibleRolePair,
  hexToRgb,
  DADS_FOCUS_COLORS,
  type SemanticRoleMapping
} from './core/color-engine';
import {
  ROOT_DIR,
  CONTRACTS_DIR,
  LEGACY_TOKENS_DIR,
  COMPONENTS_DIR,
  PRIMITIVES_DIR,
  FOUNDATIONS_DIR,
  LAYOUTS_DIR
} from './core/contract-loader';

console.log('🚀 Starting Generation Engine (BRAND.md -> Contracts Synthesis)...');

// 1. Parse and Validate Brand Specification
const brandMdPath = getBrandMdPath(ROOT_DIR);
const parsedBrand = parseBrandMd(brandMdPath);
const enrichedResult = validateAndEnrichBrand(parsedBrand);

if (!enrichedResult.valid) {
  console.error('🚨 Generation blocked by Brand Validator errors:');
  enrichedResult.errors.forEach((e) => console.error(e));
  process.exit(1);
}

const brand = enrichedResult.brand;
const seeds = brand.seeds;

console.log(`ℹ️ Generating contracts for brand: "${brand.title}" (${brand.name} v${brand.version})`);

// Ensure output directories exist
if (!fs.existsSync(COMPONENTS_DIR)) fs.mkdirSync(COMPONENTS_DIR, { recursive: true });

// Auto-seed contracts from templates if blank or incomplete
const TEMPLATES_DIR = path.resolve(__dirname, 'templates/contracts');

function copyRecursiveSync(src: string, dest: string) {
  if (!fs.existsSync(src)) return;
  if (!fs.existsSync(dest)) fs.mkdirSync(dest, { recursive: true });

  const entries = fs.readdirSync(src, { withFileTypes: true });
  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);

    if (entry.isDirectory()) {
      copyRecursiveSync(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

const isComponentsEmpty =
  (!fs.existsSync(COMPONENTS_DIR) ||
    fs.readdirSync(COMPONENTS_DIR).filter((f) => f.endsWith('.json')).length === 0) &&
  !fs.existsSync(path.join(LAYOUTS_DIR, 'primitives')) &&
  !fs.existsSync(path.join(LAYOUTS_DIR, 'micro'));

const isSemanticTokensMissing =
  !fs.existsSync(path.join(LEGACY_TOKENS_DIR, 'semantic-light.json')) &&
  !fs.existsSync(path.join(FOUNDATIONS_DIR, 'color-light.json'));

if (isComponentsEmpty || isSemanticTokensMissing) {
  console.log('ℹ️ Blank or incomplete contracts detected. Auto-seeding standard contracts & tokens from harness templates...');
  copyRecursiveSync(TEMPLATES_DIR, CONTRACTS_DIR);
  console.log('✅ Standard component contracts and tokens successfully seeded from templates.');
}

// 2.1 Synthesize universal 12-hue x 15-step palette + explicit overrides
const explicitKeySet = new Set(brand.explicitColorKeys || []);
const hasExplicitNeutral = explicitKeySet.has('neutral');
const universalPalette = generateUniversalPalette(
  seeds.colors.primary,
  hasExplicitNeutral ? seeds.colors.neutral : undefined
);
const R: SemanticRoleMapping = brand.roleMapping || universalPalette.roleMapping;

function buildPrimitiveColorBase(): Record<string, any> {
  const base: Record<string, any> = {};
  for (const [hueKey, scale] of Object.entries(universalPalette.scales)) {
    base[hueKey] = scale;
  }
  for (const [colorKey, hexVal] of Object.entries(seeds.colors)) {
    if (colorKey === 'primary' || colorKey === 'neutral') continue;
    if (explicitKeySet.has(colorKey) && hexVal && typeof hexVal === 'string' && hexVal.startsWith('#')) {
      base[colorKey] = generateOklchScale(hexVal);
    }
  }
  base.white = { $value: '#ffffff', $type: 'color' };
  base.black = { $value: '#000000', $type: 'color' };
  base['focus-outer'] = {
    $value: (seeds.focus?.outer_color || DADS_FOCUS_COLORS.outer).toLowerCase(),
    $type: 'color',
    $description: 'フォーカスインジケーター外枠色 (デフォルト: DADS黒 / ブランド指定時は調和色)'
  };
  base['focus-inner'] = {
    $value: (seeds.focus?.inner_color || DADS_FOCUS_COLORS.inner).toLowerCase(),
    $type: 'color',
    $description: 'フォーカスインジケーター内枠色 (デフォルト: DADS黄色 / ブランド指定時は調和色)'
  };
  return base;
}

const ALPHA_SCALE = {
  '0': { $value: 0, $type: 'alpha', $description: '0%: 完全透明' },
  '4': { $value: 0.04, $type: 'alpha', $description: '4%: 極微細ベール' },
  '8': { $value: 0.08, $type: 'alpha', $description: '8%: ホバー等の微細ベール' },
  '12': { $value: 0.12, $type: 'alpha', $description: '12%: 繊細な枠線・状態ベール' },
  '16': { $value: 0.16, $type: 'alpha', $description: '16%: アクティブ・弱透過' },
  '20': { $value: 0.2, $type: 'alpha', $description: '20%: Dark Tint背景・軽透過' },
  '30': { $value: 0.3, $type: 'alpha', $description: '30%: 強調ベール・インジケーター' },
  '45': { $value: 0.45, $type: 'alpha', $description: '45%: 中間透過・半透明オーバーレイ' },
  '60': { $value: 0.6, $type: 'alpha', $description: '60%: Light Tint背景・補助テキスト透過' },
  '75': { $value: 0.75, $type: 'alpha', $description: '75%: 強めの透過・遮蔽' },
  '88': { $value: 0.88, $type: 'alpha', $description: '88%: すりガラス・最上位透過ベール' },
  '100': { $value: 1, $type: 'alpha', $description: '100%: 完全不透明' }
};

const primitiveColorBase = buildPrimitiveColorBase();

const colorsPath = path.join(PRIMITIVES_DIR, 'colors.json');
if (fs.existsSync(colorsPath)) {
  const colorsJson = JSON.parse(fs.readFileSync(colorsPath, 'utf8'));
  if (!colorsJson.color) colorsJson.color = {};
  colorsJson.color.base = primitiveColorBase;
  colorsJson.alpha = ALPHA_SCALE;
  fs.writeFileSync(colorsPath, JSON.stringify(colorsJson, null, 2), 'utf8');
  console.log(`✅ Synthesized universal 12-hue x 15-step colors at: ${colorsPath}`);
}

function buildSemanticLight(roles: SemanticRoleMapping, scales: Record<string, any>) {
  const pri = resolveAccessibleRolePair(roles.primary, scales);
  const sec = resolveAccessibleRolePair(roles.secondary, scales);
  const ter = resolveAccessibleRolePair(roles.tertiary, scales);
  const suc = resolveAccessibleRolePair(roles.success, scales);
  const wrn = resolveAccessibleRolePair(roles.warning, scales);
  const dng = resolveAccessibleRolePair(roles.danger, scales);
  return {
    $schema: 'https://design-tokens.github.io/dtcg/1.0/schema.json',
    color: {
      bg: {
        base: { $value: '{color.base.neutral.25}', $type: 'color', $description: '画面メイン背景 (フラットな無彩色スレート neutral.25)' },
        surface: { $value: '{color.base.white}', $type: 'color', $description: 'カード・サイドバー等の手前レイヤー' },
        muted: { $value: '{color.base.neutral.100}', $type: 'color', $description: '控えめな操作やコンテナの背景 (neutral.100)' },
        primary: { $value: `{color.base.${roles.primary}.${pri.bgStep}}`, $type: 'color', $description: `プライマリ・アクション背景 (${roles.primary}.${pri.bgStep})` },
        secondary: { $value: `{color.base.${roles.secondary}.${sec.bgStep}}`, $type: 'color', $description: `アクセント・セカンダリ背景 (${roles.secondary}.${sec.bgStep})` },
        'secondary-muted': { $value: `{color.base.${roles.secondary}.50}`, $type: 'color', $description: `セカンダリのミュート背景 (${roles.secondary}.50)` },
        tertiary: { $value: `{color.base.${roles.tertiary}.${ter.bgStep}}`, $type: 'color', $description: `控えめな第3アクション背景 (${roles.tertiary}.${ter.bgStep})` },
        'tertiary-muted': { $value: `{color.base.${roles.tertiary}.50}`, $type: 'color', $description: `サードのミュート背景 (${roles.tertiary}.50)` },
        success: { $value: `{color.base.${roles.success}.${suc.bgStep}}`, $type: 'color', $description: `成功・完了ステータス背景 (${roles.success}.${suc.bgStep})` },
        'success-muted': { $value: `{color.base.${roles.success}.50}`, $type: 'color', $description: `成功・完了のミュート背景 (${roles.success}.50)` },
        warning: { $value: `{color.base.${roles.warning}.${wrn.bgStep}}`, $type: 'color', $description: `注意・警告ステータス背景 (${roles.warning}.${wrn.bgStep})` },
        'warning-muted': { $value: `{color.base.${roles.warning}.50}`, $type: 'color', $description: `注意・警告のミュート背景 (${roles.warning}.50)` },
        danger: { $value: `{color.base.${roles.danger}.${dng.bgStep}}`, $type: 'color', $description: `危険・エラーステータス背景 (${roles.danger}.${dng.bgStep})` },
        'danger-muted': { $value: `{color.base.${roles.danger}.50}`, $type: 'color', $description: `危険・エラーのミュート背景 (${roles.danger}.50)` },
        inverse: { $value: '{color.base.neutral.900}', $type: 'color', $description: '反転背景 (ダーク調コンテナ用)' },
        overlay: {
          $value: { color: '{color.base.neutral.950}', alpha: '{alpha.60}' },
          $type: 'color',
          $description: 'モーダル・ドロワー等の背景遮蔽オーバーレイ'
        }
      },
      tint: {
        neutral: { $type: 'color', $value: { color: '{color.base.neutral.200}', alpha: '{alpha.60}' }, $description: 'Neutral Tinted背景 (neutral.200 + alpha.60)' },
        primary: { $type: 'color', $value: { color: `{color.base.${roles.primary}.200}`, alpha: '{alpha.60}' }, $description: `Primary Tinted背景 (${roles.primary}.200 + alpha.60)` },
        secondary: { $type: 'color', $value: { color: `{color.base.${roles.secondary}.200}`, alpha: '{alpha.60}' }, $description: `Secondary Tinted背景 (${roles.secondary}.200 + alpha.60)` },
        tertiary: { $type: 'color', $value: { color: `{color.base.${roles.tertiary}.200}`, alpha: '{alpha.60}' }, $description: `Tertiary Tinted背景 (${roles.tertiary}.200 + alpha.60)` },
        success: { $type: 'color', $value: { color: `{color.base.${roles.success}.200}`, alpha: '{alpha.60}' }, $description: `Success Tinted背景 (${roles.success}.200 + alpha.60)` },
        warning: { $type: 'color', $value: { color: `{color.base.${roles.warning}.200}`, alpha: '{alpha.60}' }, $description: `Warning Tinted背景 (${roles.warning}.200 + alpha.60)` },
        danger: { $type: 'color', $value: { color: `{color.base.${roles.danger}.200}`, alpha: '{alpha.60}' }, $description: `Danger Tinted背景 (${roles.danger}.200 + alpha.60)` }
      },
      text: {
        base: { $value: '{color.base.neutral.900}', $type: 'color', $description: '基本テキスト (neutral.900)' },
        inverse: { $value: '{color.base.white}', $type: 'color', $description: '反転テキスト (純白 #ffffff)' },
        muted: { $value: '{color.base.neutral.700}', $type: 'color', $description: '補助テキスト (neutral.700 - WCAG 4.5:1準拠)' },
        disabled: { $value: '{color.base.neutral.500}', $type: 'color', $description: '無効・退行状態テキスト (neutral.500)' },
        primary: { $value: `{color.base.${roles.primary}.700}`, $type: 'color', $description: `プライマリテキスト・リンク (${roles.primary}.700)` },
        visited: { $value: '{color.base.purple.700}', $type: 'color', $description: '訪問済みリンクテキスト (purple.700 - WCAG 4.5:1準拠)' },
        secondary: { $value: `{color.base.${roles.secondary}.700}`, $type: 'color', $description: `セカンダリテキスト (${roles.secondary}.700)` },
        tertiary: { $value: `{color.base.${roles.tertiary}.700}`, $type: 'color', $description: `サードテキスト (${roles.tertiary}.700)` },
        success: { $value: `{color.base.${roles.success}.700}`, $type: 'color', $description: `成功・健康・安全を表すテキスト (${roles.success}.700)` },
        warning: { $value: `{color.base.${roles.warning}.700}`, $type: 'color', $description: `警告・注意を促すテキスト (${roles.warning}.700)` },
        danger: { $value: `{color.base.${roles.danger}.700}`, $type: 'color', $description: `エラー・危険を表すテキスト (${roles.danger}.700)` },
        'on-primary': { $value: pri.onToken, $type: 'color', $description: `bg.primary 上の文字色 (コントラスト自動判定: ${pri.onToken})` },
        'on-secondary': { $value: sec.onToken, $type: 'color', $description: `bg.secondary 上の文字色 (コントラスト自動判定: ${sec.onToken})` },
        'on-secondary-muted': { $value: `{color.base.${roles.secondary}.800}`, $type: 'color', $description: 'bg.secondary-muted 上の文字色' },
        'on-tertiary': { $value: ter.onToken, $type: 'color', $description: `bg.tertiary 上の文字色 (コントラスト自動判定: ${ter.onToken})` },
        'on-tertiary-muted': { $value: `{color.base.${roles.tertiary}.800}`, $type: 'color', $description: 'bg.tertiary-muted 上の文字色' },
        'on-success': { $value: suc.onToken, $type: 'color', $description: `bg.success 上の文字色 (コントラスト自動判定: ${suc.onToken})` },
        'on-success-muted': { $value: `{color.base.${roles.success}.800}`, $type: 'color', $description: 'bg.success-muted 上の文字色' },
        'on-warning': { $value: wrn.onToken, $type: 'color', $description: `bg.warning 上の文字色 (コントラスト自動判定: ${wrn.onToken})` },
        'on-warning-muted': { $value: `{color.base.${roles.warning}.900}`, $type: 'color', $description: 'bg.warning-muted 上の文字色' },
        'on-danger': { $value: dng.onToken, $type: 'color', $description: `bg.danger 上の文字色 (コントラスト自動判定: ${dng.onToken})` },
        'on-danger-muted': { $value: `{color.base.${roles.danger}.800}`, $type: 'color', $description: 'bg.danger-muted 上の文字色' }
      },
      border: {
        base: { $value: '{color.base.neutral.200}', $type: 'color', $description: '標準的な区切り線・コンポーネント枠 (neutral.200)' },
        control: { $value: '{color.base.neutral.600}', $type: 'color', $description: '操作可能なフォーム・コントロール境界線 (neutral.600 - WCAG 1.4.11 3:1以上準拠)' },
        neutral: { $value: '{color.base.neutral.800}', $type: 'color', $description: 'デフォルトのアウトライン枠線 (neutral.800)' },
        muted: { $value: '{color.base.neutral.150}', $type: 'color', $description: 'さらに控えめなミュート区切り線 (neutral.150)' },
        focus: { $value: '{color.base.focus-outer}', $type: 'color', $description: 'キーボードフォーカス・選択時の外枠アウトライン色 (DADS基準 / ブランド調和)' },
        'focus-inner': { $value: '{color.base.focus-inner}', $type: 'color', $description: '2重フォーカスリングの内側シャドウ色 (背景非依存の視認性担保)' },
        primary: { $value: `{color.base.${roles.primary}.500}`, $type: 'color', $description: `プライマリアクション枠線 (${roles.primary}.500)` },
        'primary-muted': { $value: `{color.base.${roles.primary}.200}`, $type: 'color', $description: 'プライマリ用の控えめな枠線・仕切り線' },
        secondary: { $value: `{color.base.${roles.secondary}.500}`, $type: 'color', $description: `セカンダリ枠線 (${roles.secondary}.500)` },
        'secondary-muted': { $value: `{color.base.${roles.secondary}.200}`, $type: 'color', $description: 'セカンダリ用の控えめな枠線' },
        tertiary: { $value: `{color.base.${roles.tertiary}.500}`, $type: 'color', $description: `サード枠線 (${roles.tertiary}.500)` },
        'tertiary-muted': { $value: `{color.base.${roles.tertiary}.200}`, $type: 'color', $description: 'サード用の控えめな枠線' },
        success: { $value: `{color.base.${roles.success}.500}`, $type: 'color', $description: `成功ステータス枠線 (${roles.success}.500)` },
        'success-muted': { $value: `{color.base.${roles.success}.200}`, $type: 'color', $description: '成功バッジ・通知用の控えめな枠線' },
        warning: { $value: `{color.base.${roles.warning}.500}`, $type: 'color', $description: `警告ステータス枠線 (${roles.warning}.500)` },
        'warning-muted': { $value: `{color.base.${roles.warning}.200}`, $type: 'color', $description: '注意・警告バッジ用ミュート枠線' },
        danger: { $value: `{color.base.${roles.danger}.500}`, $type: 'color', $description: `危険ステータス枠線 (${roles.danger}.500)` },
        'danger-muted': { $value: `{color.base.${roles.danger}.200}`, $type: 'color', $description: '危険・エラー用バッジやソフトアラート枠' },
        inverse: {
          $value: { color: '{color.base.neutral.50}', alpha: '{alpha.16}' },
          $type: 'color',
          $description: '反転コンテナ用の枠線・仕切り線 (neutral.50 + alpha.16)'
        }
      },
      state: {
        hover: { $type: 'color', $value: { color: '{color.base.neutral.900}', alpha: '{alpha.8}' }, $description: 'ホバー時に被せる Neutral-900 ベースの半透明シャドウベール (8%)' },
        active: { $type: 'color', $value: { color: '{color.base.neutral.900}', alpha: '{alpha.16}' }, $description: 'アクティブ・クリック時に被せる Neutral-900 ベースの半透明シャドウベール (16%)' }
      }
    }
  };
}

function buildSemanticDark(roles: SemanticRoleMapping, scales: Record<string, any>) {
  const pri = resolveAccessibleRolePair(roles.primary, scales);
  const sec = resolveAccessibleRolePair(roles.secondary, scales);
  const ter = resolveAccessibleRolePair(roles.tertiary, scales);
  const suc = resolveAccessibleRolePair(roles.success, scales);
  const wrn = resolveAccessibleRolePair(roles.warning, scales);
  const dng = resolveAccessibleRolePair(roles.danger, scales);
  return {
    $schema: 'https://design-tokens.github.io/dtcg/1.0/schema.json',
    color: {
      bg: {
        base: { $value: '{color.base.neutral.950}', $type: 'color', $description: '画面メイン背景 (neutral.950)' },
        surface: { $value: '{color.base.neutral.850}', $type: 'color', $description: 'カード・サイドバーなどの手前レイヤー (neutral.850)' },
        muted: { $value: '{color.base.neutral.900}', $type: 'color', $description: '控えめな操作やコンテナの背景 (neutral.900)' },
        primary: { $value: `{color.base.${roles.primary}.${pri.bgStep}}`, $type: 'color', $description: `プライマリ・アクション背景 (${roles.primary}.${pri.bgStep})` },
        secondary: { $value: `{color.base.${roles.secondary}.${sec.bgStep}}`, $type: 'color', $description: `アクセント・セカンダリ背景 (${roles.secondary}.${sec.bgStep})` },
        'secondary-muted': { $value: `{color.base.${roles.secondary}.950}`, $type: 'color', $description: `セカンダリの極深ミュート背景 (${roles.secondary}.950)` },
        tertiary: { $value: `{color.base.${roles.tertiary}.${ter.bgStep}}`, $type: 'color', $description: `控えめな第3アクション背景 (${roles.tertiary}.${ter.bgStep})` },
        'tertiary-muted': { $value: `{color.base.${roles.tertiary}.950}`, $type: 'color', $description: `サードの極深ミュート背景 (${roles.tertiary}.950)` },
        success: { $value: `{color.base.${roles.success}.${suc.bgStep}}`, $type: 'color', $description: `成功・完了ステータス背景 (${roles.success}.${suc.bgStep})` },
        'success-muted': { $value: `{color.base.${roles.success}.950}`, $type: 'color', $description: '成功・完了の極深ミュート背景 (バッジや通知用)' },
        warning: { $value: `{color.base.${roles.warning}.${wrn.bgStep}}`, $type: 'color', $description: `注意・警告ステータス背景 (${roles.warning}.${wrn.bgStep})` },
        'warning-muted': { $value: `{color.base.${roles.warning}.950}`, $type: 'color', $description: '注意・警告の極深ミュート背景' },
        danger: { $value: `{color.base.${roles.danger}.${dng.bgStep}}`, $type: 'color', $description: `危険・エラーステータス背景 (${roles.danger}.${dng.bgStep})` },
        'danger-muted': { $value: `{color.base.${roles.danger}.950}`, $type: 'color', $description: '危険・エラーの極深ミュート背景' },
        inverse: { $value: '{color.base.neutral.100}', $type: 'color', $description: '反転背景 (目に優しいオフホワイト neutral.100)' },
        overlay: {
          $value: { color: '{color.base.neutral.975}', alpha: '{alpha.88}' },
          $type: 'color',
          $description: 'モーダル・ドロワー等の背景遮蔽オーバーレイ'
        }
      },
      tint: {
        neutral: { $type: 'color', $value: { color: '{color.base.neutral.300}', alpha: '{alpha.20}' }, $description: 'Neutral Tinted背景 (neutral.300 + alpha.20)' },
        primary: { $type: 'color', $value: { color: `{color.base.${roles.primary}.500}`, alpha: '{alpha.20}' }, $description: `Primary Tinted背景 (${roles.primary}.500 + alpha.20)` },
        secondary: { $type: 'color', $value: { color: `{color.base.${roles.secondary}.500}`, alpha: '{alpha.20}' }, $description: `Secondary Tinted背景 (${roles.secondary}.500 + alpha.20)` },
        tertiary: { $type: 'color', $value: { color: `{color.base.${roles.tertiary}.500}`, alpha: '{alpha.20}' }, $description: `Tertiary Tinted背景 (${roles.tertiary}.500 + alpha.20)` },
        success: { $type: 'color', $value: { color: `{color.base.${roles.success}.500}`, alpha: '{alpha.20}' }, $description: `Success Tinted背景 (${roles.success}.500 + alpha.20)` },
        warning: { $type: 'color', $value: { color: `{color.base.${roles.warning}.500}`, alpha: '{alpha.20}' }, $description: `Warning Tinted背景 (${roles.warning}.500 + alpha.20)` },
        danger: { $type: 'color', $value: { color: `{color.base.${roles.danger}.500}`, alpha: '{alpha.20}' }, $description: `Danger Tinted背景 (${roles.danger}.500 + alpha.20)` }
      },
      text: {
        base: { $value: '{color.base.neutral.100}', $type: 'color', $description: '基本テキスト (neutral.100)' },
        inverse: { $value: '{color.base.neutral.900}', $type: 'color', $description: '反転テキスト (明るい背景の上用)' },
        muted: { $value: { color: '{color.text.base}', alpha: '{alpha.60}' }, $type: 'color', $description: '補助・ミュートテキスト (text.base + alpha.60)' },
        disabled: { $value: '{color.base.neutral.500}', $type: 'color', $description: '無効・退行状態テキスト (neutral.500)' },
        primary: { $value: `{color.base.${roles.primary}.300}`, $type: 'color', $description: `プライマリテキスト・リンク (${roles.primary}.300)` },
        visited: { $value: '{color.base.purple.300}', $type: 'color', $description: '訪問済みリンクテキスト (purple.300 - WCAG 4.5:1準拠)' },
        secondary: { $value: `{color.base.${roles.secondary}.300}`, $type: 'color', $description: `セカンダリテキスト (${roles.secondary}.300)` },
        tertiary: { $value: `{color.base.${roles.tertiary}.300}`, $type: 'color', $description: `サードテキスト (${roles.tertiary}.300)` },
        success: { $value: `{color.base.${roles.success}.300}`, $type: 'color', $description: `成功・健康・安全を表すテキスト (${roles.success}.300)` },
        warning: { $value: `{color.base.${roles.warning}.300}`, $type: 'color', $description: `警告・注意を促すテキスト (${roles.warning}.300)` },
        danger: { $value: `{color.base.${roles.danger}.300}`, $type: 'color', $description: `エラー・危険を表すテキスト (${roles.danger}.300)` },
        'on-primary': { $value: pri.onToken, $type: 'color', $description: `bg.primary 上の文字色 (コントラスト自動判定: ${pri.onToken})` },
        'on-secondary': { $value: sec.onToken, $type: 'color', $description: `bg.secondary 上の文字色 (コントラスト自動判定: ${sec.onToken})` },
        'on-secondary-muted': { $value: `{color.base.${roles.secondary}.300}`, $type: 'color', $description: 'bg.secondary-muted 上の文字色' },
        'on-tertiary': { $value: ter.onToken, $type: 'color', $description: `bg.tertiary 上の文字色 (コントラスト自動判定: ${ter.onToken})` },
        'on-tertiary-muted': { $value: `{color.base.${roles.tertiary}.300}`, $type: 'color', $description: 'bg.tertiary-muted 上の文字色' },
        'on-success': { $value: suc.onToken, $type: 'color', $description: `bg.success 上の文字色 (コントラスト自動判定: ${suc.onToken})` },
        'on-success-muted': { $value: `{color.base.${roles.success}.300}`, $type: 'color', $description: 'bg.success-muted 上の文字色' },
        'on-warning': { $value: wrn.onToken, $type: 'color', $description: `bg.warning 上の文字色 (コントラスト自動判定: ${wrn.onToken})` },
        'on-warning-muted': { $value: `{color.base.${roles.warning}.300}`, $type: 'color', $description: 'bg.warning-muted 上の文字色' },
        'on-danger': { $value: dng.onToken, $type: 'color', $description: `bg.danger 上の文字色 (コントラスト自動判定: ${dng.onToken})` },
        'on-danger-muted': { $value: `{color.base.${roles.danger}.300}`, $type: 'color', $description: 'bg.danger-muted 上の文字色' }
      },
      border: {
        base: { $value: '{color.base.neutral.700}', $type: 'color', $description: '標準的な区切り線・コンポーネント枠 (neutral.700)' },
        control: { $value: '{color.base.neutral.400}', $type: 'color', $description: '操作可能なフォーム・コントロール境界線 (neutral.400 - WCAG 1.4.11 3:1以上準拠)' },
        neutral: { $value: { color: '{color.base.neutral.200}', alpha: '{alpha.60}' }, $type: 'color', $description: 'デフォルトのアウトライン枠線 (neutral.200 + alpha.60)' },
        muted: { $value: '{color.base.neutral.800}', $type: 'color', $description: '控えめな区切り線 (neutral.800)' },
        focus: { $value: '{color.base.focus-outer}', $type: 'color', $description: 'キーボードフォーカス・選択時の外枠アウトライン色 (DADS基準 / ブランド調和)' },
        'focus-inner': { $value: '{color.base.focus-inner}', $type: 'color', $description: '2重フォーカスリングの内側シャドウ色 (背景非依存の視認性担保)' },
        primary: { $value: `{color.base.${roles.primary}.400}`, $type: 'color', $description: `プライマリアクション枠線 (${roles.primary}.400)` },
        'primary-muted': { $value: `{color.base.${roles.primary}.700}`, $type: 'color', $description: 'プライマリ用の控えめな枠線・仕切り線' },
        secondary: { $value: `{color.base.${roles.secondary}.400}`, $type: 'color', $description: `セカンダリ枠線 (${roles.secondary}.400)` },
        'secondary-muted': { $value: `{color.base.${roles.secondary}.700}`, $type: 'color', $description: 'セカンダリ用の控えめな枠線' },
        tertiary: { $value: `{color.base.${roles.tertiary}.400}`, $type: 'color', $description: `サード枠線 (${roles.tertiary}.400)` },
        'tertiary-muted': { $value: `{color.base.${roles.tertiary}.700}`, $type: 'color', $description: 'サード用の控えめな枠線' },
        success: { $value: `{color.base.${roles.success}.400}`, $type: 'color', $description: `成功ステータス枠線 (${roles.success}.400)` },
        'success-muted': { $value: `{color.base.${roles.success}.700}`, $type: 'color', $description: '成功バッジ・通知用の控えめな枠線' },
        warning: { $value: `{color.base.${roles.warning}.400}`, $type: 'color', $description: `警告ステータス枠線 (${roles.warning}.400)` },
        'warning-muted': { $value: `{color.base.${roles.warning}.700}`, $type: 'color', $description: '注意・警告バッジ用ミュート枠線' },
        danger: { $value: `{color.base.${roles.danger}.400}`, $type: 'color', $description: `危険ステータス枠線 (${roles.danger}.400)` },
        'danger-muted': { $value: `{color.base.${roles.danger}.700}`, $type: 'color', $description: '危険・エラー用バッジやソフトアラート枠' },
        inverse: { $value: '{color.base.neutral.300}', $type: 'color', $description: '反転コンテナ用の枠線・仕切り線' }
      },
      state: {
        hover: { $type: 'color', $value: { color: '{color.base.white}', alpha: '{alpha.16}' }, $description: 'ホバー時に被せる半透明グロウベール (16%)' },
        active: { $type: 'color', $value: { color: '{color.base.white}', alpha: '{alpha.30}' }, $description: 'アクティブ・クリック時に明瞭に灯る半透明グロウベール (30%)' }
      }
    }
  };
}

// 2.1b Synthesize foundations/color-light.json & foundations/color-dark.json
const colorLightPath = path.join(FOUNDATIONS_DIR, 'color-light.json');
if (fs.existsSync(FOUNDATIONS_DIR)) {
  fs.writeFileSync(colorLightPath, JSON.stringify(buildSemanticLight(R, primitiveColorBase), null, 2), 'utf8');
  console.log(`✅ Synthesized semantic light colors at: ${colorLightPath}`);
}

const colorDarkPath = path.join(FOUNDATIONS_DIR, 'color-dark.json');
if (fs.existsSync(FOUNDATIONS_DIR)) {
  fs.writeFileSync(colorDarkPath, JSON.stringify(buildSemanticDark(R, primitiveColorBase), null, 2), 'utf8');
  console.log(`✅ Synthesized semantic dark colors at: ${colorDarkPath}`);
}

// 2.2 Synthesize primitives/typography.json
const typoPath = path.join(PRIMITIVES_DIR, 'typography.json');
if (fs.existsSync(typoPath) && seeds.typography) {
  const typoJson = JSON.parse(fs.readFileSync(typoPath, 'utf8'));
  if (!typoJson.font) typoJson.font = {};
  if (!typoJson.font.family) typoJson.font.family = {};
  if (seeds.typography.sans) {
    typoJson.font.family.sans = { $value: seeds.typography.sans, $type: 'fontFamily', $description: 'Primary sans font' };
  }
  if (seeds.typography.mono) {
    typoJson.font.family.mono = { $value: seeds.typography.mono, $type: 'fontFamily', $description: 'Code and monospace font' };
  }
  fs.writeFileSync(typoPath, JSON.stringify(typoJson, null, 2), 'utf8');
  console.log(`✅ Synthesized typography at: ${typoPath}`);
}

// 2.3 Synthesize primitives/shape.json
const shapePath = path.join(PRIMITIVES_DIR, 'shape.json');
if (fs.existsSync(shapePath) && seeds.shape) {
  const shapeJson = JSON.parse(fs.readFileSync(shapePath, 'utf8'));
  if (!shapeJson.borderRadius) shapeJson.borderRadius = { base: {} };
  if (!shapeJson.borderRadius.base) shapeJson.borderRadius.base = {};
  if (seeds.shape.base_radius_px !== undefined) {
    shapeJson.borderRadius.base.md = {
      $value: `${seeds.shape.base_radius_px}px`,
      $type: 'dimension',
      $description: shapeJson.borderRadius.base.md?.$description || '標準要素（ボタン・入力欄）の丸み'
    };
  }
  if (seeds.shape.container_radius_px !== undefined) {
    shapeJson.borderRadius.base.lg = {
      $value: `${seeds.shape.container_radius_px}px`,
      $type: 'dimension',
      $description: shapeJson.borderRadius.base.lg?.$description || '中型コンテナ・入れ子カードの丸み'
    };
  }
  if (seeds.shape.capsule_radius_px !== undefined) {
    shapeJson.borderRadius.base.full = {
      $value: `${seeds.shape.capsule_radius_px}px`,
      $type: 'dimension',
      $description: shapeJson.borderRadius.base.full?.$description || 'カプセル・ピル形状の完全な丸み'
    };
  }
  fs.writeFileSync(shapePath, JSON.stringify(shapeJson, null, 2), 'utf8');
  console.log(`✅ Synthesized shape at: ${shapePath}`);
}

// 2.3b Synthesize primitives/elevation.json (neutral.950-based dynamic shadow + geometric blur scale)
const elevationPath = path.join(PRIMITIVES_DIR, 'elevation.json');
if (fs.existsSync(PRIMITIVES_DIR)) {
  const neutral950Hex = primitiveColorBase.neutral?.['950']?.$value || '#09090a';
  const [sr, sg, sb] = hexToRgb(neutral950Hex);
  const shadowRgba = (alpha: number) => `rgba(${sr}, ${sg}, ${sb}, ${alpha})`;
  const elevationJson = {
    $schema: 'https://design-tokens.github.io/dtcg/1.0/schema.json',
    shadow: {
      base: {
        none: {
          $value: 'none',
          $type: 'shadow',
          $description: '影なし (フラット要素用)'
        },
        xs: {
          $value: { offsetX: '0px', offsetY: '1px', blur: '3px', spread: '0px', color: shadowRgba(0.06) },
          $type: 'shadow',
          $description: 'ボタン・インプット等の極微細な接地影'
        },
        sm: {
          $value: { offsetX: '0px', offsetY: '2px', blur: '8px', spread: '0px', color: shadowRgba(0.08) },
          $type: 'shadow',
          $description: 'カードなどの静的で自然な薄い影'
        },
        md: {
          $value: { offsetX: '0px', offsetY: '4px', blur: '16px', spread: '-1px', color: shadowRgba(0.12) },
          $type: 'shadow',
          $description: 'ドロップダウンなどの少し浮いた影'
        },
        lg: {
          $value: { offsetX: '0px', offsetY: '8px', blur: '24px', spread: '-2px', color: shadowRgba(0.16) },
          $type: 'shadow',
          $description: 'ホバー時やダイアログの強い浮遊感'
        },
        xl: {
          $value: { offsetX: '0px', offsetY: '16px', blur: '36px', spread: '-4px', color: shadowRgba(0.2) },
          $type: 'shadow',
          $description: 'モーダル等の最前面の深い影'
        }
      }
    },
    blur: {
      base: {
        none: {
          $value: '0px',
          $type: 'dimension',
          $description: 'ブラーなし (0px)'
        },
        sm: {
          $value: '4px',
          $type: 'dimension',
          $description: 'すりガラス (弱・4px)'
        },
        md: {
          $value: '8px',
          $type: 'dimension',
          $description: 'すりガラス (標準・8px)'
        },
        lg: {
          $value: '16px',
          $type: 'dimension',
          $description: 'すりガラス (強・16px)'
        },
        xl: {
          $value: '24px',
          $type: 'dimension',
          $description: 'すりガラス (極強・24px)'
        }
      }
    }
  };
  fs.writeFileSync(elevationPath, JSON.stringify(elevationJson, null, 2), 'utf8');
  console.log(`✅ Synthesized elevation at: ${elevationPath}`);
}

// 2.3c Synthesize primitives/spacing.json (consecutive 0..128px grid + micro offsets + em/fluid/auto)
const spacingPath = path.join(PRIMITIVES_DIR, 'spacing.json');
if (fs.existsSync(PRIMITIVES_DIR)) {
  const gridPx = seeds.spacing?.grid_px && seeds.spacing.grid_px > 0 ? seeds.spacing.grid_px : 4;
  const microOffsets = Array.isArray(seeds.spacing?.micro_offsets) ? seeds.spacing.micro_offsets : [1, 2, 3];
  const baseSizePx = seeds.typography?.base_size_px && seeds.typography.base_size_px > 0 ? seeds.typography.base_size_px : 16;
  const maxStep = Math.floor(128 / gridPx);

  const spacingBase: Record<string, { $value: string; $type: string; $description: string }> = {
    '0': {
      $value: '0',
      $type: 'dimension',
      $description: '0px: ゼロ余白'
    }
  };
  for (let i = 1; i <= maxStep; i++) {
    const pxVal = i * gridPx;
    const remVal = Number((pxVal / baseSizePx).toFixed(4));
    spacingBase[String(i)] = {
      $value: `${remVal}rem`,
      $type: 'dimension',
      $description: `${pxVal}px (${i}×${gridPx}px グリッド)`
    };
  }
  for (const offset of microOffsets) {
    if (typeof offset === 'number' && offset > 0) {
      const key = offset === 1 ? 'px' : `${offset}px`;
      const remVal = Number((offset / baseSizePx).toFixed(4));
      spacingBase[key] = {
        $value: `${remVal}rem`,
        $type: 'dimension',
        $description: `${offset}px: 錯視・ストローク・微小オフセット補正`
      };
    }
  }

  const spacingJson = {
    $schema: 'https://design-tokens.github.io/dtcg/1.0/schema.json',
    spacing: {
      base: spacingBase,
      em: {
        '2xs': { $value: '0.25em', $type: 'dimension', $description: '0.25em: アイコン・テキスト間の最小ギャップ' },
        xs: { $value: '0.5em', $type: 'dimension', $description: '0.5em: 半文字分のインライン間隔' },
        sm: { $value: '0.75em', $type: 'dimension', $description: '0.75em: 見出し・リスト間のコンパクトな間隔' },
        base: { $value: '1em', $type: 'dimension', $description: '1em: 1文字分の標準段落・ブロック間隔' },
        lg: { $value: '1.5em', $type: 'dimension', $description: '1.5em: グループ区切りの広めの間隔' },
        xl: { $value: '2em', $type: 'dimension', $description: '2em: 2文字分の大きなセクション間隔' }
      },
      fluid: {
        xs: {
          $value: { min: '0.5rem', base: '0.4rem', rate: '0.5vw', max: '0.75rem' },
          $type: 'dimension',
          $description: '流動スケール: 8px〜12px (小ギャップ)'
        },
        sm: {
          $value: { min: '0.75rem', base: '0.65rem', rate: '0.4vw', max: '1rem' },
          $type: 'dimension',
          $description: '流動スケール: 12px〜16px (モジュール間隔)'
        },
        base: {
          $value: { min: '1rem', base: '0.8rem', rate: '0.8vw', max: '1.5rem' },
          $type: 'dimension',
          $description: '流動スケール: 16px〜24px (標準カード間隔)'
        },
        lg: {
          $value: { min: '1.5rem', base: '1.1rem', rate: '1.6vw', max: '2.5rem' },
          $type: 'dimension',
          $description: '流動スケール: 24px〜40px (ブロック区切り)'
        },
        xl: {
          $value: { min: '2rem', base: '1.4rem', rate: '2.5vw', max: '3.5rem' },
          $type: 'dimension',
          $description: '流動スケール: 32px〜56px (セクション間隔)'
        },
        '2xl': {
          $value: { min: '2.5rem', base: '1.5rem', rate: '4.0vw', max: '5rem' },
          $type: 'dimension',
          $description: '流動スケール: 40px〜80px (大セクション間隔)'
        }
      },
      auto: {
        $value: 'auto',
        $type: 'string',
        $description: '自動充填・中央寄せ (ネイティブ変換時は Spacer / weight 等へ対応)'
      }
    }
  };
  fs.writeFileSync(spacingPath, JSON.stringify(spacingJson, null, 2), 'utf8');
  console.log(`✅ Synthesized spacing (0..${maxStep * gridPx}px, grid=${gridPx}px) at: ${spacingPath}`);
}

// 2.4 Backward-compatible primitive.json if present
const primitivePath = path.join(LEGACY_TOKENS_DIR, 'primitive.json');
if (fs.existsSync(primitivePath)) {
  const primitiveJson = JSON.parse(fs.readFileSync(primitivePath, 'utf8'));
  if (!primitiveJson.color) primitiveJson.color = {};
  primitiveJson.color.base = buildPrimitiveColorBase();
  primitiveJson.alpha = ALPHA_SCALE;
  if (seeds.typography) {
    if (!primitiveJson.font) primitiveJson.font = {};
    if (!primitiveJson.font.family) primitiveJson.font.family = {};
    if (seeds.typography.sans) {
      primitiveJson.font.family.sans = { $value: seeds.typography.sans, $type: 'fontFamily', $description: 'Primary sans font' };
    }
    if (seeds.typography.mono) {
      primitiveJson.font.family.mono = { $value: seeds.typography.mono, $type: 'fontFamily', $description: 'Code and monospace font' };
    }
  }
  if (seeds.shape) {
    if (!primitiveJson.borderRadius) primitiveJson.borderRadius = { base: {} };
    if (!primitiveJson.borderRadius.base) primitiveJson.borderRadius.base = {};
    if (seeds.shape.base_radius_px !== undefined) {
      primitiveJson.borderRadius.base.md = {
        $value: `${seeds.shape.base_radius_px}px`,
        $type: 'dimension',
        $description: primitiveJson.borderRadius.base.md?.$description || '標準要素（ボタン・入力欄）の丸み'
      };
    }
    if (seeds.shape.container_radius_px !== undefined) {
      primitiveJson.borderRadius.base.lg = {
        $value: `${seeds.shape.container_radius_px}px`,
        $type: 'dimension',
        $description: primitiveJson.borderRadius.base.lg?.$description || '中型コンテナ・入れ子カードの丸み'
      };
    }
    if (seeds.shape.capsule_radius_px !== undefined) {
      primitiveJson.borderRadius.base.full = {
        $value: `${seeds.shape.capsule_radius_px}px`,
        $type: 'dimension',
        $description: primitiveJson.borderRadius.base.full?.$description || 'カプセル・ピル形状の完全な丸み'
      };
    }
  }
  fs.writeFileSync(primitivePath, JSON.stringify(primitiveJson, null, 2), 'utf8');
  console.log(`✅ Synthesized tokens at: ${primitivePath}`);
}

console.log('🎉 Generation Engine successfully synthesized all contracts from BRAND.md!');
