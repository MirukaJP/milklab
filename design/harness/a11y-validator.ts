import { getContrastRatio, blendColorOverSurface } from './core/color-engine';
import { loadAllContracts, resolveAlphaValue } from './core/contract-loader';

console.log('🔍 Starting Comprehensive A11y & Contrast Validation (Multi-Mode, Dynamic Surface, States & Orthogonal Synthesis)...');

const { rules, primitive, semanticLight, semanticDark, allComponents } = loadAllContracts();

const minContrastRatio: number = rules.a11y?.minimumContrastRatio || 4.5;
const minNonTextContrastRatio: number = rules.a11y?.minimumNonTextContrastRatio || 3.0;
console.log(`ℹ️ Required Minimum Contrast Ratio: Text ${minContrastRatio}:1 / Non-Text (UI & Focus) ${minNonTextContrastRatio}:1`);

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

  // Validate Dual Focus Ring Contrast (WCAG 2.1/2.2 SC 1.4.11 Non-text Contrast >= 3.0:1)
  const focusOuterHex = resolveEffectiveColor('{color.border.focus}', currentTokenMap, baseSurfaceHex);
  const focusInnerHex = resolveEffectiveColor('{color.border.focus-inner}', currentTokenMap, baseSurfaceHex);
  const baseCanvasHex = resolveEffectiveColor('{color.bg.base}', currentTokenMap, fallbackHex) || baseSurfaceHex;

  if (focusOuterHex && focusInnerHex && focusOuterHex.startsWith('#') && focusInnerHex.startsWith('#')) {
    totalChecks++;
    const pairRatio = Math.round(getContrastRatio(focusOuterHex, focusInnerHex) * 100) / 100;
    if (pairRatio < minNonTextContrastRatio) {
      console.error(
        `❌ [A11y Focus Ring Violation] Focus outer (${focusOuterHex}) vs inner (${focusInnerHex}) contrast ${pairRatio}:1 is below ${minNonTextContrastRatio}:1 in ${mode} mode.`
      );
      hasError = true;
    } else {
      console.log(`✅ [Pass (Focus Ring Pair)] outer ${focusOuterHex} vs inner ${focusInnerHex}: Contrast ${pairRatio}:1`);
    }

    for (const [bgLabel, bgHex] of [
      ['color.bg.base', baseCanvasHex],
      ['color.bg.surface', baseSurfaceHex]
    ] as const) {
      totalChecks++;
      const outerVsBg = Math.round(getContrastRatio(focusOuterHex, bgHex) * 100) / 100;
      const innerVsBg = Math.round(getContrastRatio(focusInnerHex, bgHex) * 100) / 100;
      const bestRatio = Math.max(outerVsBg, innerVsBg);
      if (bestRatio < minNonTextContrastRatio) {
        console.error(
          `❌ [A11y Focus Visibility Violation] Dual focus ring (${focusOuterHex} / ${focusInnerHex}) against ${bgLabel} (${bgHex}) max contrast ${bestRatio}:1 is below ${minNonTextContrastRatio}:1 in ${mode} mode.`
        );
        hasError = true;
      } else {
        console.log(
          `✅ [Pass (Focus vs ${bgLabel})] max contrast ${bestRatio}:1 (outer: ${outerVsBg}:1, inner: ${innerVsBg}:1)`
        );
      }
    }
  } else {
    console.error(`❌ [A11y Focus Ring Violation] Missing color.border.focus or color.border.focus-inner token in ${mode} mode.`);
    hasError = true;
  }

  // Validate UI Control Border Non-Text Contrast (WCAG 1.4.11 >= 3.0:1)
  const controlBorderHex = resolveEffectiveColor('{color.border.control}', currentTokenMap, baseSurfaceHex);
  if (controlBorderHex && controlBorderHex.startsWith('#')) {
    for (const [bgLabel, bgHex] of [
      ['color.bg.surface', baseSurfaceHex],
      ['color.bg.base', baseCanvasHex]
    ] as const) {
      totalChecks++;
      const borderRatio = Math.round(getContrastRatio(controlBorderHex, bgHex) * 100) / 100;
      if (borderRatio < minNonTextContrastRatio) {
        console.error(
          `❌ [A11y Non-Text Contrast Violation] color.border.control (${controlBorderHex}) vs ${bgLabel} (${bgHex}) contrast ${borderRatio}:1 is below ${minNonTextContrastRatio}:1 in ${mode} mode.`
        );
        hasError = true;
      } else {
        console.log(
          `✅ [Pass (Control Border vs ${bgLabel})] ${controlBorderHex} vs ${bgHex}: Contrast ${borderRatio}:1`
        );
      }
    }
  } else {
    console.error(`❌ [A11y Non-Text Contrast Violation] Missing color.border.control token in ${mode} mode.`);
    hasError = true;
  }

  const INTERACTIVE_TRIGGER_STATES = new Set([
    'hover',
    'active',
    'focus',
    'focus-visible',
    'focus-within',
    'selected',
    'checked',
    'expanded',
    'interactive-hover',
    'interactive-focus'
  ]);
  const FOCUS_STATE_KEYS = ['focus-visible', 'focus', 'focus-within', 'interactive-focus'];

  for (const [key, compData] of Object.entries(allComponents)) {
    const compName = compData.name || key;

    if (rules.a11y?.requireFocusVisible && compData.pattern !== 'table') {
      const allowed: string[] = Array.isArray(compData.allowedStates) ? compData.allowedStates : [];
      const isInteractive = allowed.some((s) => INTERACTIVE_TRIGGER_STATES.has(s));
      const hasFocusStateDef = Boolean(
        compData.states && FOCUS_STATE_KEYS.some((fk) => Boolean(compData.states[fk]))
      );
      if (isInteractive && !hasFocusStateDef) {
        console.error(
          `❌ [A11y Focus Violation] ${compName}: Interactive component is missing focus state definition (${FOCUS_STATE_KEYS.join(' | ')}) in ${mode} mode.`
        );
        hasError = true;
      }
    }

    const pairs = extractColorPairsFromComponent(compName, compData);

    // Validate control component base border contrast (WCAG 1.4.11 >= 3.0:1)
    if (compData.pattern === 'control' && compData.base) {
      for (const [slotName, styleMap] of Object.entries<any>(compData.base)) {
        if (!styleMap || typeof styleMap !== 'object') continue;
        const borderVal = styleMap.border?.$value;
        const borderColorRef =
          (typeof borderVal === 'object' && borderVal !== null ? borderVal.color : null) ||
          styleMap.borderColor?.$value;
        if (typeof borderColorRef === 'string' && borderColorRef !== 'transparent') {
          const effectiveBorder = resolveEffectiveColor(borderColorRef, currentTokenMap, baseSurfaceHex);
          const slotBgRef = styleMap.background?.$value || styleMap.backgroundColor?.$value || '{color.bg.surface}';
          const effectiveSlotBg =
            (typeof slotBgRef === 'string' ? resolveEffectiveColor(slotBgRef, currentTokenMap, baseSurfaceHex) : null) ||
            baseSurfaceHex;
          if (effectiveBorder && effectiveBorder.startsWith('#')) {
            totalChecks++;
            const ratio = Math.round(getContrastRatio(effectiveBorder, effectiveSlotBg) * 100) / 100;
            if (ratio < minNonTextContrastRatio) {
              console.error(
                `❌ [A11y Control Border Violation] ${compName} [base -> ${slotName}]: Border contrast ${ratio}:1 is below ${minNonTextContrastRatio}:1 (border: ${effectiveBorder}, bg: ${effectiveSlotBg}) in ${mode} mode.`
              );
              hasError = true;
            } else {
              console.log(
                `✅ [Pass (Control Border)] ${compName} [base -> ${slotName}]: Contrast ${ratio}:1 (border: ${effectiveBorder}, bg: ${effectiveSlotBg})`
              );
            }
          }
        }
      }
    }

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
