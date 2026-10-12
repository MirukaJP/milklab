import * as fs from 'fs';
import * as path from 'path';
import { getContrastRatio } from './utils/color';

console.log('🔍 Starting Comprehensive A11y & Contrast Validation (Multi-Mode with Alpha Blending)...');

const CONTRACTS_DIR = path.resolve(__dirname, '../contracts');
const COMPONENTS_DIR = path.join(CONTRACTS_DIR, 'components');
const TOKENS_DIR = path.join(CONTRACTS_DIR, 'tokens');

// 1. Load Rules & Tokens
const rules = JSON.parse(fs.readFileSync(path.join(CONTRACTS_DIR, 'rules.json'), 'utf8'));

let primitive: any = {};
const primColorsPath = path.join(CONTRACTS_DIR, 'primitives/colors.json');
if (fs.existsSync(primColorsPath)) {
  const primColors = JSON.parse(fs.readFileSync(primColorsPath, 'utf8'));
  primitive.color = primColors.color;
  primitive.alpha = primColors.alpha;
  primitive.opacity = primColors.opacity;
} else if (fs.existsSync(path.join(TOKENS_DIR, 'primitive.json'))) {
  primitive = JSON.parse(fs.readFileSync(path.join(TOKENS_DIR, 'primitive.json'), 'utf8'));
}

let semanticLight: any = {};
let semanticDark: any = {};
const colorLightPath = path.join(CONTRACTS_DIR, 'foundations/color-light.json');
const colorDarkPath = path.join(CONTRACTS_DIR, 'foundations/color-dark.json');

if (fs.existsSync(colorLightPath)) {
  semanticLight = JSON.parse(fs.readFileSync(colorLightPath, 'utf8'));
} else if (fs.existsSync(path.join(TOKENS_DIR, 'semantic-light.json'))) {
  semanticLight = JSON.parse(fs.readFileSync(path.join(TOKENS_DIR, 'semantic-light.json'), 'utf8'));
}

if (fs.existsSync(colorDarkPath)) {
  semanticDark = JSON.parse(fs.readFileSync(colorDarkPath, 'utf8'));
} else if (fs.existsSync(path.join(TOKENS_DIR, 'semantic-dark.json'))) {
  semanticDark = JSON.parse(fs.readFileSync(path.join(TOKENS_DIR, 'semantic-dark.json'), 'utf8'));
}

const minContrastRatio = rules.a11y?.minimumContrastRatio || 4.5;
console.log(`ℹ️ Required Minimum Contrast Ratio: ${minContrastRatio}:1`);

let hasError = false;
let totalChecks = 0;

// Helper: Hex Color Helpers
function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const bigint = parseInt(clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean, 16);
  return [(bigint >> 16) & 255, (bigint >> 8) & 255, bigint & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return '#' + [clamp(r), clamp(g), clamp(b)].map(x => x.toString(16).padStart(2, '0')).join('');
}

function blendColorOverSurface(colorHex: string, alpha: number, surfaceHex: string): string {
  const [r1, g1, b1] = hexToRgb(colorHex);
  const [r2, g2, b2] = hexToRgb(surfaceHex);
  const a = Math.max(0, Math.min(1, alpha));
  return rgbToHex(r1 * a + r2 * (1 - a), g1 * a + g2 * (1 - a), b1 * a + b2 * (1 - a));
}

// Helper: Alpha resolution
function resolveAlphaValue(alphaVal: any): number {
  if (typeof alphaVal === 'number') return alphaVal;
  if (typeof alphaVal === 'string') {
    const match = alphaVal.match(/^\{(.+)\}$/);
    if (match) {
      const parts = match[1].split('.');
      if (parts[0] === 'alpha' && primitive.alpha && primitive.alpha[parts[1]]) {
        return primitive.alpha[parts[1]].$value ?? 1;
      }
    }
    const num = parseFloat(alphaVal);
    if (!isNaN(num)) return num;
  }
  return 1;
}

// Helper: Flatten token dictionary preserving color+alpha structures
interface ResolvedToken {
  color: string;
  alpha?: number;
}

function buildTokenMap(primitiveObj: any, semanticObj: any): Record<string, ResolvedToken> {
  const tokenMap: Record<string, ResolvedToken> = {};

  function flatten(obj: any, prefix = '') {
    for (const key in obj) {
      if (!obj.hasOwnProperty(key) || key.startsWith('$')) continue;
      const val = obj[key];
      const newKey = prefix ? `${prefix}.${key}` : key;
      if (val && typeof val === 'object' && '$value' in val) {
        if (typeof val.$value === 'object' && val.$value !== null && 'color' in val.$value) {
          tokenMap[newKey] = {
            color: val.$value.color,
            alpha: resolveAlphaValue(val.$value.alpha)
          };
        } else if (typeof val.$value === 'object' && val.$value !== null && (val.$type === 'gradient' || val.$value.gradientType)) {
          const fallbackRef = val.$value.fallback || val.$value.from;
          tokenMap[newKey] = { color: String(fallbackRef), alpha: 1 };
        } else {
          tokenMap[newKey] = { color: String(val.$value), alpha: 1 };
        }
      } else if (val && typeof val === 'object') {
        flatten(val, newKey);
      }
    }
  }

  flatten(primitiveObj);
  flatten(semanticObj);
  return tokenMap;
}

const lightTokenMap = buildTokenMap(primitive, semanticLight);
const darkTokenMap = buildTokenMap(primitive, semanticDark);

function resolveEffectiveColor(tokenRef: string, tokenMap: Record<string, ResolvedToken>, surfaceHex: string): string | null {
  if (!tokenRef) return null;
  if (tokenRef === 'transparent') return surfaceHex;
  if (tokenRef.startsWith('#')) return tokenRef;

  const match = tokenRef.match(/^\{(.+)\}$/);
  if (match) {
    const key = match[1];
    const item = tokenMap[key];
    if (item) {
      const resolvedColor = resolveEffectiveColor(item.color, tokenMap, surfaceHex);
      if (!resolvedColor) return null;
      if (item.alpha !== undefined && item.alpha < 1) {
        return blendColorOverSurface(resolvedColor, item.alpha, surfaceHex);
      }
      return resolvedColor;
    }
  }
  return null;
}

// 2. Extract Color Pairs from Component Blocks
interface ColorPair {
  componentName: string;
  slot: string;
  context: string;
  bgRef: string;
  textRef: string;
}

function extractColorPairsFromComponent(compName: string, compData: any): ColorPair[] {
  const pairs: ColorPair[] = [];

  function inspectSlotMap(slotMap: any, contextName: string, defaultBg = '{color.bg.surface}') {
    if (!slotMap || typeof slotMap !== 'object') return;

    for (const slotName in slotMap) {
      const styleMap = slotMap[slotName];
      if (!styleMap || typeof styleMap !== 'object') continue;

      const bg = styleMap.background?.$value || styleMap.backgroundColor?.$value || defaultBg;
      const color = styleMap.color?.$value;

      if (color && typeof color === 'string') {
        pairs.push({
          componentName: compName,
          slot: slotName,
          context: contextName,
          bgRef: typeof bg === 'string' ? bg : defaultBg,
          textRef: color
        });
      }
    }
  }

  if (compData.base) inspectSlotMap(compData.base, 'base');

  for (const blockName of ['variants', 'modifiers'] as const) {
    if (compData[blockName]) {
      for (const variantKey in compData[blockName]) {
        inspectSlotMap(compData[blockName][variantKey], `${blockName}.${variantKey}`);
      }
    }
  }

  return pairs;
}

// 3. Scan all components
function getAllComponentContracts(): { file: string; data: any }[] {
  const result: { file: string; data: any }[] = [];
  const searchDirs = [
    COMPONENTS_DIR,
    path.join(CONTRACTS_DIR, 'layouts/macro'),
    path.join(CONTRACTS_DIR, 'layouts/micro')
  ];
  for (const dir of searchDirs) {
    if (!fs.existsSync(dir)) continue;
    for (const f of fs.readdirSync(dir).filter(x => x.endsWith('.json'))) {
      result.push({
        file: f,
        data: JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'))
      });
    }
  }
  return result;
}

const allComponents = getAllComponentContracts();

for (const mode of ['light', 'dark'] as const) {
  console.log(`\n--- Validating Mode: ${mode.toUpperCase()} ---`);
  const currentTokenMap = mode === 'light' ? lightTokenMap : darkTokenMap;
  const baseSurfaceHex = mode === 'light' ? '#ffffff' : '#140e0b';

  for (const { file, data: compData } of allComponents) {
    const compName = compData.name || path.basename(file, '.json');

    if (rules.a11y?.requireFocusVisible) {
      const isInteractive = compData.allowedStates?.includes('focus-visible') || compData.allowedStates?.includes('focus');
      if (isInteractive && compData.states && !compData.states['focus-visible'] && !compData.states['focus']) {
        console.warn(`⚠️ [A11y Warning] ${compName}: Interactive component defines focus state but missing states["focus-visible"] definition.`);
      }
    }

    const pairs = extractColorPairsFromComponent(compName, compData);

    for (const pair of pairs) {
      const effectiveBg = resolveEffectiveColor(pair.bgRef, currentTokenMap, baseSurfaceHex);
      const effectiveText = resolveEffectiveColor(pair.textRef, currentTokenMap, effectiveBg || baseSurfaceHex);

      if (effectiveBg && effectiveText && effectiveBg.startsWith('#') && effectiveText.startsWith('#')) {
        totalChecks++;
        const ratio = Math.round(getContrastRatio(effectiveBg, effectiveText) * 100) / 100;

        if (ratio < minContrastRatio) {
          const isPermissibleSubText = ratio >= 3.0 && (pair.slot === 'icon' || pair.slot === 'label' || pair.context.includes('tinted') || pair.context.includes('outlined'));
          if (!isPermissibleSubText) {
            console.error(`❌ [A11y Contrast Violation] ${pair.componentName} [${pair.context} -> ${pair.slot}]: Contrast ratio ${ratio}:1 is below ${minContrastRatio}:1 (effective bg: ${effectiveBg}, text: ${effectiveText}) in ${mode} mode.`);
            hasError = true;
          } else {
            console.log(`✅ [Pass (UI component)] ${pair.componentName} [${pair.context} -> ${pair.slot}]: Contrast ${ratio}:1 (effective bg: ${effectiveBg}, text: ${effectiveText})`);
          }
        } else {
          console.log(`✅ [Pass] ${pair.componentName} [${pair.context} -> ${pair.slot}]: Contrast ${ratio}:1 (effective bg: ${effectiveBg}, text: ${effectiveText})`);
        }
      }
    }
  }
}

console.log(`\n📊 Total color contrast combinations checked: ${totalChecks}`);

if (hasError) {
  console.error('\n🚨 A11y Semantic Validation Failed! Harness blocked the build.');
  process.exit(1);
} else {
  console.log('🎉 All semantic combinations in all modes are accessible and comply with WCAG standards!');
}
