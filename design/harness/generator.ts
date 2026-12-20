import * as fs from 'fs';
import * as path from 'path';
import { parseBrandMd, validateAndEnrichBrand, getBrandMdPath } from './brand-validator';
import { generateOklchScale, DADS_FOCUS_COLORS } from './core/color-engine';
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

// 2.1 Synthesize primitives/colors.json
const colorsPath = path.join(PRIMITIVES_DIR, 'colors.json');
if (fs.existsSync(colorsPath)) {
  const colorsJson = JSON.parse(fs.readFileSync(colorsPath, 'utf8'));
  if (!colorsJson.color) colorsJson.color = {};
  colorsJson.color.base = {};
  for (const [colorKey, hexVal] of Object.entries(seeds.colors)) {
    if (hexVal && typeof hexVal === 'string' && hexVal.startsWith('#')) {
      colorsJson.color.base[colorKey] = generateOklchScale(hexVal);
    }
  }
  colorsJson.color.base.white = { $value: '#ffffff', $type: 'color' };
  colorsJson.color.base.black = { $value: '#000000', $type: 'color' };
  colorsJson.color.base['focus-outer'] = {
    $value: (seeds.focus?.outer_color || DADS_FOCUS_COLORS.outer).toLowerCase(),
    $type: 'color',
    $description: 'フォーカスインジケーター外枠色 (デフォルト: DADS黒 / ブランド指定時は調和色)'
  };
  colorsJson.color.base['focus-inner'] = {
    $value: (seeds.focus?.inner_color || DADS_FOCUS_COLORS.inner).toLowerCase(),
    $type: 'color',
    $description: 'フォーカスインジケーター内枠色 (デフォルト: DADS黄色 / ブランド指定時は調和色)'
  };
  fs.writeFileSync(colorsPath, JSON.stringify(colorsJson, null, 2), 'utf8');
  console.log(`✅ Synthesized colors at: ${colorsPath}`);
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
    shapeJson.borderRadius.base.md = { $value: `${seeds.shape.base_radius_px}px`, $type: 'dimension' };
  }
  if (seeds.shape.container_radius_px !== undefined) {
    shapeJson.borderRadius.base.lg = { $value: `${seeds.shape.container_radius_px}px`, $type: 'dimension' };
  }
  if (seeds.shape.capsule_radius_px !== undefined) {
    shapeJson.borderRadius.base.full = { $value: `${seeds.shape.capsule_radius_px}px`, $type: 'dimension' };
  }
  fs.writeFileSync(shapePath, JSON.stringify(shapeJson, null, 2), 'utf8');
  console.log(`✅ Synthesized shape at: ${shapePath}`);
}

// 2.4 Backward-compatible primitive.json if present
const primitivePath = path.join(LEGACY_TOKENS_DIR, 'primitive.json');
if (fs.existsSync(primitivePath)) {
  const primitiveJson = JSON.parse(fs.readFileSync(primitivePath, 'utf8'));
  if (!primitiveJson.color) primitiveJson.color = {};
  primitiveJson.color.base = {};
  for (const [colorKey, hexVal] of Object.entries(seeds.colors)) {
    if (hexVal && typeof hexVal === 'string' && hexVal.startsWith('#')) {
      primitiveJson.color.base[colorKey] = generateOklchScale(hexVal);
    }
  }
  primitiveJson.color.base.white = { $value: '#ffffff', $type: 'color' };
  primitiveJson.color.base.black = { $value: '#000000', $type: 'color' };
  primitiveJson.color.base['focus-outer'] = {
    $value: (seeds.focus?.outer_color || DADS_FOCUS_COLORS.outer).toLowerCase(),
    $type: 'color',
    $description: 'フォーカスインジケーター外枠色 (デフォルト: DADS黒 / ブランド指定時は調和色)'
  };
  primitiveJson.color.base['focus-inner'] = {
    $value: (seeds.focus?.inner_color || DADS_FOCUS_COLORS.inner).toLowerCase(),
    $type: 'color',
    $description: 'フォーカスインジケーター内枠色 (デフォルト: DADS黄色 / ブランド指定時は調和色)'
  };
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
      primitiveJson.borderRadius.base.md = { $value: `${seeds.shape.base_radius_px}px`, $type: 'dimension' };
    }
    if (seeds.shape.container_radius_px !== undefined) {
      primitiveJson.borderRadius.base.lg = { $value: `${seeds.shape.container_radius_px}px`, $type: 'dimension' };
    }
    if (seeds.shape.capsule_radius_px !== undefined) {
      primitiveJson.borderRadius.base.full = { $value: `${seeds.shape.capsule_radius_px}px`, $type: 'dimension' };
    }
  }
  fs.writeFileSync(primitivePath, JSON.stringify(primitiveJson, null, 2), 'utf8');
  console.log(`✅ Synthesized tokens at: ${primitivePath}`);
}

console.log('🎉 Generation Engine successfully synthesized all contracts from BRAND.md!');
