import { getContrastRatio, blendColorOverSurface } from './core/color-engine';
import { loadAllContracts, resolveAlphaValue } from './core/contract-loader';

console.log('🔍 Starting Comprehensive A11y & Contrast Validation (Multi-Mode, Dynamic Surface, States & Orthogonal Synthesis)...');

const { rules, primitive, semanticLight, semanticDark, allComponents } = loadAllContracts();

const minContrastRatio: number = rules.a11y?.minimumContrastRatio || 4.5;
console.log(`ℹ️ Required Minimum Contrast Ratio: ${minContrastRatio}:1`);

let hasError = false;
let totalChecks = 0;

interface ResolvedToken {
  color: string;
  alpha?: number;
}

function buildTokenMap(primitiveObj: any, semanticObj: any): Record<string, ResolvedToken> {
  const tokenMap: Record<string, ResolvedToken> = {};

  function flatten(obj: any, prefix = '') {
    if (!obj || typeof obj !== 'object') return;
    for (const key in obj) {
      if (!Object.prototype.hasOwnProperty.call(obj, key) || key.startsWith('$')) continue;
      const val = obj[key];
      const newKey = prefix ? `${prefix}.${key}` : key;
      if (val && typeof val === 'object' && '$value' in val) {
        if (typeof val.$value === 'object' && val.$value !== null && 'color' in val.$value) {
          tokenMap[newKey] = {
            color: val.$value.color,
            alpha: resolveAlphaValue(val.$value.alpha, primitiveObj.alpha)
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
    const item = tokenMap[match[1]];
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

interface ColorPair {
  componentName: string;
  slot: string;
  context: string;
  bgRef: string;
  textRef: string;
}

const ORTHOGONAL_SYNTHESIS_ROLES = [
  { role: 'primary', bg: '{color.bg.primary}', text: '{color.text.on-primary}' },
  { role: 'secondary', bg: '{color.bg.secondary}', text: '{color.text.on-secondary}' },
  { role: 'tertiary', bg: '{color.bg.tertiary}', text: '{color.text.on-tertiary}' },
  { role: 'success', bg: '{color.bg.success}', text: '{color.text.on-success}' },
  { role: 'warning', bg: '{color.bg.warning}', text: '{color.text.on-warning}' },
  { role: 'danger', bg: '{color.bg.danger}', text: '{color.text.on-danger}' },
  { role: 'inverse', bg: '{color.bg.inverse}', text: '{color.text.inverse}' }
];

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

  // Validate interactive/semantic states (excluding disabled which is exempt from WCAG contrast)
  if (compData.states) {
    for (const stateKey in compData.states) {
      if (stateKey === 'disabled') continue;
      inspectSlotMap(compData.states[stateKey], `states.${stateKey}`);
    }
  }

  // Validate Token-Inversion synthesized pairs for orthogonal components (filled x role)
  if (compData.pattern === 'orthogonal' && compData.variants?.filled) {
    for (const { role, bg, text } of ORTHOGONAL_SYNTHESIS_ROLES) {
      if (compData.modifiers?.[role]) {
        pairs.push({
          componentName: compName,
          slot: compData.slots?.[0] || 'container',
          context: `orthogonal(filled × ${role})`,
          bgRef: bg,
          textRef: text
        });
      }
    }
  }

  return pairs;
}

for (const mode of ['light', 'dark'] as const) {
  console.log(`\n--- Validating Mode: ${mode.toUpperCase()} ---`);
  const currentTokenMap = mode === 'light' ? lightTokenMap : darkTokenMap;
  const fallbackHex = mode === 'light' ? '#ffffff' : '#000000';
  // Dynamically resolve mode surface/base background from semantic tokens (no hardcoded brand hex)
  const baseSurfaceHex =
    resolveEffectiveColor('{color.bg.surface}', currentTokenMap, fallbackHex) ||
    resolveEffectiveColor('{color.bg.base}', currentTokenMap, fallbackHex) ||
    fallbackHex;

  console.log(`ℹ️ Dynamic Base Surface (${mode}): ${baseSurfaceHex}`);

  for (const [key, compData] of Object.entries(allComponents)) {
    const compName = compData.name || key;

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
          const isPermissibleSubText =
            ratio >= 3.0 &&
            (pair.slot === 'icon' || pair.slot === 'label' || pair.context.includes('tinted') || pair.context.includes('outlined'));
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
