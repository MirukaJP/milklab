import * as fs from 'fs';
import * as path from 'path';
import { parseBrandMd, validateAndEnrichBrand } from './brand-validator';

console.log('🚀 Starting Generation Engine (brand.md -> Contracts Synthesis)...');

const ROOT_DIR = path.resolve(__dirname, '../../');
const CONTRACTS_DIR = path.resolve(__dirname, '../contracts');
const TOKENS_DIR = path.join(CONTRACTS_DIR, 'tokens');
const COMPONENTS_DIR = path.join(CONTRACTS_DIR, 'components');

// 1. Parse and Validate Brand Specification
const brandMdPath = path.join(ROOT_DIR, 'brand.md');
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

// 2. Synthesize Tokens
// Helper: Hex color manipulation (tone steps generator)
function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const bigint = parseInt(clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean, 16);
  return [(bigint >> 16) & 255, (bigint >> 8) & 255, bigint & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return '#' + [clamp(r), clamp(g), clamp(b)].map(x => x.toString(16).padStart(2, '0')).join('');
}

function mixHex(hex1: string, hex2: string, weight: number): string {
  const [r1, g1, b1] = hexToRgb(hex1);
  const [r2, g2, b2] = hexToRgb(hex2);
  const w = weight;
  return rgbToHex(r1 * (1 - w) + r2 * w, g1 * (1 - w) + g2 * w, b1 * (1 - w) + b2 * w);
}

function generateScale(baseHex: string, lightSurface = '#ffffff', darkSurface = '#140e0b') {
  return {
    "50":  { "$value": mixHex(baseHex, lightSurface, 0.92), "$type": "color" },
    "100": { "$value": mixHex(baseHex, lightSurface, 0.82), "$type": "color" },
    "200": { "$value": mixHex(baseHex, lightSurface, 0.65), "$type": "color" },
    "300": { "$value": mixHex(baseHex, lightSurface, 0.45), "$type": "color" },
    "400": { "$value": mixHex(baseHex, lightSurface, 0.22), "$type": "color" },
    "500": { "$value": baseHex, "$type": "color" },
    "600": { "$value": mixHex(baseHex, darkSurface, 0.28), "$type": "color" },
    "700": { "$value": mixHex(baseHex, darkSurface, 0.48), "$type": "color" },
    "800": { "$value": mixHex(baseHex, darkSurface, 0.68), "$type": "color" },
    "900": { "$value": mixHex(baseHex, darkSurface, 0.82), "$type": "color" },
    "950": { "$value": mixHex(baseHex, darkSurface, 0.92), "$type": "color" }
  };
}

// 2.1 Generate primitive.json if not exists or merge seeds
const primitivePath = path.join(TOKENS_DIR, 'primitive.json');
let primitiveJson: any = {};
if (fs.existsSync(primitivePath)) {
  primitiveJson = JSON.parse(fs.readFileSync(primitivePath, 'utf8'));
}

// Update color base with seeds
if (!primitiveJson.color) primitiveJson.color = { base: {} };
if (!primitiveJson.color.base) primitiveJson.color.base = {};

const surfaceLight = seeds.colors.surface_light || '#ffffff';
const surfaceDark = seeds.colors.surface_dark || '#140e0b';

for (const [colorKey, hexVal] of Object.entries(seeds.colors)) {
  if (hexVal && typeof hexVal === 'string' && hexVal.startsWith('#')) {
    primitiveJson.color.base[colorKey] = generateScale(hexVal, surfaceLight, surfaceDark);
  }
}
primitiveJson.color.base.white = { "$value": "#ffffff", "$type": "color" };
primitiveJson.color.base.black = { "$value": "#000000", "$type": "color" };

// Update typography seeds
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

// Update shape seeds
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

console.log('🎉 Generation Engine successfully synthesized all contracts from brand.md!');
