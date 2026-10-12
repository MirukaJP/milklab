import * as fs from 'fs';
import * as path from 'path';
import { parseBrandMd, validateAndEnrichBrand, getBrandMdPath } from './brand-validator';

console.log('🚀 Starting Generation Engine (BRAND.md -> Contracts Synthesis)...');

const ROOT_DIR = path.resolve(__dirname, '../../');
const CONTRACTS_DIR = path.resolve(__dirname, '../contracts');
const TOKENS_DIR = path.join(CONTRACTS_DIR, 'tokens');
const COMPONENTS_DIR = path.join(CONTRACTS_DIR, 'components');

// 1. Parse and Validate Brand Specification
const brandMdPath = getBrandMdPath(ROOT_DIR);
const parsedBrand = parseBrandMd(brandMdPath);
const enrichedResult = validateAndEnrichBrand(parsedBrand);

if (!enrichedResult.valid) {
  console.error('🚨 Generation blocked by Brand Validator errors:');
  enrichedResult.errors.forEach(e => console.error(e));
  process.exit(1);
}

const brand = enrichedResult.brand;
const seeds = brand.seeds;

console.log(`ℹ️ Generating contracts for brand: "${brand.title}" (${brand.name} v${brand.version})`);

// Ensure output directories exist
if (!fs.existsSync(TOKENS_DIR)) fs.mkdirSync(TOKENS_DIR, { recursive: true });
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

const PRIMITIVES_DIR = path.join(CONTRACTS_DIR, 'primitives');
const FOUNDATIONS_DIR = path.join(CONTRACTS_DIR, 'foundations');
const LAYOUTS_DIR = path.join(CONTRACTS_DIR, 'layouts');

const isComponentsEmpty = (!fs.existsSync(COMPONENTS_DIR) ||
  fs.readdirSync(COMPONENTS_DIR).filter(f => f.endsWith('.json')).length === 0) &&
  (!fs.existsSync(path.join(LAYOUTS_DIR, 'micro')));

const isSemanticTokensMissing = !fs.existsSync(path.join(TOKENS_DIR, 'semantic-light.json')) &&
  !fs.existsSync(path.join(FOUNDATIONS_DIR, 'color-light.json'));

if (isComponentsEmpty || isSemanticTokensMissing) {
  console.log('ℹ️ Blank or incomplete contracts detected. Auto-seeding standard contracts & tokens from harness templates...');
  copyRecursiveSync(TEMPLATES_DIR, CONTRACTS_DIR);
  console.log('✅ Standard component contracts and tokens successfully seeded from templates.');
}


// 2. Synthesize Tokens
// OKLCH Color Space & Perceptual Color Scale Synthesis Engine

function srgbToLinear(c: number): number {
  const norm = c / 255;
  return norm <= 0.04045 ? norm / 12.92 : Math.pow((norm + 0.055) / 1.055, 2.4);
}

function linearToSrgb(c: number): number {
  return c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(Math.max(0, c), 1 / 2.4) - 0.055;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const bigint = parseInt(clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean, 16);
  return [(bigint >> 16) & 255, (bigint >> 8) & 255, bigint & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return '#' + [clamp(r), clamp(g), clamp(b)].map(x => x.toString(16).padStart(2, '0')).join('');
}

function srgbToOklab(r: number, g: number, b: number): [number, number, number] {
  const lr = srgbToLinear(r);
  const lg = srgbToLinear(g);
  const lb = srgbToLinear(b);

  const l = 0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb;
  const m = 0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb;
  const s = 0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb;

  const l_ = Math.cbrt(l);
  const m_ = Math.cbrt(m);
  const s_ = Math.cbrt(s);

  return [
    0.2104542553 * l_ + 0.7936177850 * m_ - 0.0040720468 * s_,
    1.9779984951 * l_ - 2.4285922050 * m_ + 0.4505937099 * s_,
    0.0259040371 * l_ + 0.7827717662 * m_ - 0.8086757660 * s_
  ];
}

function oklabToOklch(L: number, a: number, b: number): [number, number, number] {
  const C = Math.sqrt(a * a + b * b);
  let H = (Math.atan2(b, a) * 180) / Math.PI;
  if (H < 0) H += 360;
  return [L, C, H];
}

function oklchToOklab(L: number, C: number, H: number): [number, number, number] {
  const rad = (H * Math.PI) / 180;
  return [L, C * Math.cos(rad), C * Math.sin(rad)];
}

function oklabToLinear(L: number, a: number, b: number): [number, number, number] {
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.2914855480 * b;

  const l = l_ * l_ * l_;
  const m = m_ * m_ * m_;
  const s = s_ * s_ * s_;

  return [
    +4.0767434787 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s
  ];
}

function isInsideSrgb(r: number, g: number, b: number): boolean {
  return r >= 0 && r <= 1 && g >= 0 && g <= 1 && b >= 0 && b <= 1;
}

function oklchToHex(L: number, C: number, H: number): string {
  // Clamp L to valid range
  const clampedL = Math.max(0, Math.min(1, L));
  let currentC = C;

  // Gamut mapping by reducing Chroma if outside sRGB
  for (let step = 0; step < 20; step++) {
    const [labL, a, b] = oklchToOklab(clampedL, currentC, H);
    const [lr, lg, lb] = oklabToLinear(labL, a, b);
    if (isInsideSrgb(lr, lg, lb) || currentC <= 0.0001) {
      const r = Math.round(linearToSrgb(lr) * 255);
      const g = Math.round(linearToSrgb(lg) * 255);
      const b_ = Math.round(linearToSrgb(lb) * 255);
      return rgbToHex(r, g, b_);
    }
    currentC *= 0.9;
  }

  const [labL, a, b] = oklchToOklab(clampedL, 0, H);
  const [lr, lg, lb] = oklabToLinear(labL, a, b);
  return rgbToHex(
    Math.round(linearToSrgb(lr) * 255),
    Math.round(linearToSrgb(lg) * 255),
    Math.round(linearToSrgb(lb) * 255)
  );
}

// Target perceptual lightness scale across steps (Lightest -> Darkest)
const TARGET_LIGHTNESS: Record<string, number> = {
  "50":  0.97,
  "100": 0.93,
  "200": 0.86,
  "300": 0.77,
  "400": 0.66,
  "500": 0.55,
  "600": 0.45,
  "700": 0.36,
  "800": 0.27,
  "900": 0.18,
  "950": 0.11
};

function generateScale(baseHex: string, _lightSurface = '#ffffff', _darkSurface = '#140e0b') {
  const [r, g, b] = hexToRgb(baseHex);
  const [inL, inA, inB] = srgbToOklab(r, g, b);
  const [seedL, seedC, seedH] = oklabToOklch(inL, inA, inB);

  // Detect pure white or pure neutral
  const isPureNeutral = seedC < 0.01;

  // Find closest step for the seed color to preserve exact input if possible
  let closestStep = "500";
  let minDiff = 999;
  for (const [step, targetL] of Object.entries(TARGET_LIGHTNESS)) {
    const diff = Math.abs(targetL - seedL);
    if (diff < minDiff) {
      minDiff = diff;
      closestStep = step;
    }
  }

  const result: Record<string, { $value: string; $type: string }> = {};

  for (const [step, targetL] of Object.entries(TARGET_LIGHTNESS)) {
    if (minDiff < 0.03 && step === closestStep && !isPureNeutral) {
      // If the seed color is close to this step, preserve original input hex
      result[step] = { "$value": baseHex.toLowerCase(), "$type": "color" };
      continue;
    }

    if (isPureNeutral) {
      // For pure neutral (like #ffffff or #000000), generate clean monochrome scale
      result[step] = { "$value": oklchToHex(targetL, 0, 0), "$type": "color" };
    } else {
      // Natural chroma curve: tapers at extreme lightness (0 and 1) to avoid gamut clipping and harshness
      const chromaEnvelope = Math.sin(targetL * Math.PI);
      const targetC = seedC * (0.4 + 0.6 * chromaEnvelope);
      result[step] = { "$value": oklchToHex(targetL, targetC, seedH), "$type": "color" };
    }
  }

  return result;
}

// 2.1 Synthesize primitives/colors.json
const colorsPath = path.join(PRIMITIVES_DIR, 'colors.json');
if (fs.existsSync(colorsPath)) {
  const colorsJson = JSON.parse(fs.readFileSync(colorsPath, 'utf8'));
  if (!colorsJson.color) colorsJson.color = {};
  colorsJson.color.base = {};
  for (const [colorKey, hexVal] of Object.entries(seeds.colors)) {
    if (hexVal && typeof hexVal === 'string' && hexVal.startsWith('#')) {
      colorsJson.color.base[colorKey] = generateScale(hexVal);
    }
  }
  colorsJson.color.base.white = { "$value": "#ffffff", "$type": "color" };
  colorsJson.color.base.black = { "$value": "#000000", "$type": "color" };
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
    typoJson.font.family.sans = { "$value": seeds.typography.sans, "$type": "fontFamily", "$description": "Primary sans font" };
  }
  if (seeds.typography.mono) {
    typoJson.font.family.mono = { "$value": seeds.typography.mono, "$type": "fontFamily", "$description": "Code and monospace font" };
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
    shapeJson.borderRadius.base.md = { "$value": `${seeds.shape.base_radius_px}px`, "$type": "dimension" };
  }
  if (seeds.shape.container_radius_px !== undefined) {
    shapeJson.borderRadius.base.lg = { "$value": `${seeds.shape.container_radius_px}px`, "$type": "dimension" };
  }
  if (seeds.shape.capsule_radius_px !== undefined) {
    shapeJson.borderRadius.base.full = { "$value": `${seeds.shape.capsule_radius_px}px`, "$type": "dimension" };
  }
  fs.writeFileSync(shapePath, JSON.stringify(shapeJson, null, 2), 'utf8');
  console.log(`✅ Synthesized shape at: ${shapePath}`);
}

// 2.4 Backward-compatible primitive.json if present
const primitivePath = path.join(TOKENS_DIR, 'primitive.json');
if (fs.existsSync(primitivePath)) {
  const primitiveJson = JSON.parse(fs.readFileSync(primitivePath, 'utf8'));
  if (!primitiveJson.color) primitiveJson.color = {};
  primitiveJson.color.base = {};
  for (const [colorKey, hexVal] of Object.entries(seeds.colors)) {
    if (hexVal && typeof hexVal === 'string' && hexVal.startsWith('#')) {
      primitiveJson.color.base[colorKey] = generateScale(hexVal);
    }
  }
  primitiveJson.color.base.white = { "$value": "#ffffff", "$type": "color" };
  primitiveJson.color.base.black = { "$value": "#000000", "$type": "color" };
  if (seeds.typography) {
    if (!primitiveJson.font) primitiveJson.font = {};
    if (!primitiveJson.font.family) primitiveJson.font.family = {};
    if (seeds.typography.sans) {
      primitiveJson.font.family.sans = { "$value": seeds.typography.sans, "$type": "fontFamily", "$description": "Primary sans font" };
    }
    if (seeds.typography.mono) {
      primitiveJson.font.family.mono = { "$value": seeds.typography.mono, "$type": "fontFamily", "$description": "Code and monospace font" };
    }
  }
  if (seeds.shape) {
    if (!primitiveJson.borderRadius) primitiveJson.borderRadius = { base: {} };
    if (!primitiveJson.borderRadius.base) primitiveJson.borderRadius.base = {};
    if (seeds.shape.base_radius_px !== undefined) {
      primitiveJson.borderRadius.base.md = { "$value": `${seeds.shape.base_radius_px}px`, "$type": "dimension" };
    }
    if (seeds.shape.container_radius_px !== undefined) {
      primitiveJson.borderRadius.base.lg = { "$value": `${seeds.shape.container_radius_px}px`, "$type": "dimension" };
    }
    if (seeds.shape.capsule_radius_px !== undefined) {
      primitiveJson.borderRadius.base.full = { "$value": `${seeds.shape.capsule_radius_px}px`, "$type": "dimension" };
    }
  }
  fs.writeFileSync(primitivePath, JSON.stringify(primitiveJson, null, 2), 'utf8');
  console.log(`✅ Synthesized tokens at: ${primitivePath}`);
}

console.log('🎉 Generation Engine successfully synthesized all contracts from BRAND.md!');
