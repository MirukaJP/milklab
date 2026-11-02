import * as fs from 'fs';
import * as path from 'path';
import { parseBrandMd, validateAndEnrichBrand, getBrandMdPath } from '../brand-validator';

console.log('⚙️ Starting Pure Generic CSS Transpilation (@layer, Token Inversion & Platform Adapters)...');

const ROOT_DIR = path.resolve(__dirname, '../../../');
const CONTRACTS_DIR = path.resolve(__dirname, '../../contracts');
const GUIDELINE_DIR = path.resolve(__dirname, '../../guideline');

// 0. Parse Brand Metadata from root BRAND.md
const brandMdPath = getBrandMdPath(ROOT_DIR);
const parsedBrand = parseBrandMd(brandMdPath);
const enrichedBrand = validateAndEnrichBrand(parsedBrand);
const brandMeta = enrichedBrand.brand;
const brandSlug = brandMeta.name.toLowerCase().replace(/[^a-z0-9_-]/g, '-');

const OUTPUT_CSS_FILE = path.join(GUIDELINE_DIR, `${brandSlug}.css`);
const CATALOG_JSON_FILE = path.join(GUIDELINE_DIR, 'catalog.json');
const INDEX_HTML_FILE = path.join(GUIDELINE_DIR, 'index.html');

// 1. Load Rules & Tokens
const rulesPath = path.join(CONTRACTS_DIR, 'rules.json');
const rules = JSON.parse(fs.readFileSync(rulesPath, 'utf8'));
const BREAKPOINTS: Record<string, string> = {
  mobile: `(max-width: ${rules.breakpoints?.mobile || '768px'})`
};

// Helper to merge all JSON token files in a directory
function loadTokensFromDir(dir: string): Record<string, any> {
  const result: Record<string, any> = {};
  if (!fs.existsSync(dir)) return result;
  for (const f of fs.readdirSync(dir).filter(x => x.endsWith('.json'))) {
    try {
      const data = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
      for (const k of Object.keys(data)) {
        if (k.startsWith('$')) continue;
        result[k] = { ...result[k], ...data[k] };
      }
    } catch (e) {}
  }
  return result;
}

const primitivesDir = path.join(CONTRACTS_DIR, 'primitives');
const foundationsDir = path.join(CONTRACTS_DIR, 'foundations');
const layoutsDir = path.join(CONTRACTS_DIR, 'layouts');

let primitive: Record<string, any> = {};
if (fs.existsSync(primitivesDir) && fs.readdirSync(primitivesDir).some(f => f.endsWith('.json'))) {
  primitive = loadTokensFromDir(primitivesDir);
} else {
  primitive = JSON.parse(fs.readFileSync(path.join(CONTRACTS_DIR, 'tokens/primitive.json'), 'utf8'));
}

let semanticLight: Record<string, any> = {};
let semanticDark: Record<string, any> = {};
let semanticTypography: Record<string, any> = {};
let semanticMaterial: Record<string, any> = {};
let semanticLayout: Record<string, any> = {};

if (fs.existsSync(foundationsDir)) {
  const lightColor = fs.existsSync(path.join(foundationsDir, 'color-light.json'))
    ? JSON.parse(fs.readFileSync(path.join(foundationsDir, 'color-light.json'), 'utf8')) : {};
  const darkColor = fs.existsSync(path.join(foundationsDir, 'color-dark.json'))
    ? JSON.parse(fs.readFileSync(path.join(foundationsDir, 'color-dark.json'), 'utf8')) : {};
  const shape = fs.existsSync(path.join(foundationsDir, 'shape.json'))
    ? JSON.parse(fs.readFileSync(path.join(foundationsDir, 'shape.json'), 'utf8')) : {};
  const elev = fs.existsSync(path.join(foundationsDir, 'elevation.json'))
    ? JSON.parse(fs.readFileSync(path.join(foundationsDir, 'elevation.json'), 'utf8')) : {};

  semanticLight = {
    color: lightColor.color || {},
    radius: shape.radius || {},
    elevation: elev.elevation || {},
    focusRing: elev.focusRing || {}
  };
  semanticDark = {
    color: darkColor.color || {},
    radius: shape.radius || {},
    elevation: elev.elevation || {},
    focusRing: elev.focusRing || {}
  };

  if (fs.existsSync(path.join(foundationsDir, 'typography.json'))) {
    semanticTypography = JSON.parse(fs.readFileSync(path.join(foundationsDir, 'typography.json'), 'utf8'));
  }
  if (fs.existsSync(path.join(foundationsDir, 'material.json'))) {
    semanticMaterial = JSON.parse(fs.readFileSync(path.join(foundationsDir, 'material.json'), 'utf8'));
  }
} else {
  semanticLight = JSON.parse(fs.readFileSync(path.join(CONTRACTS_DIR, 'tokens/semantic-light.json'), 'utf8'));
  semanticDark = JSON.parse(fs.readFileSync(path.join(CONTRACTS_DIR, 'tokens/semantic-dark.json'), 'utf8'));
  semanticTypography = JSON.parse(fs.readFileSync(path.join(CONTRACTS_DIR, 'tokens/semantic-typography.json'), 'utf8'));
  try {
    semanticMaterial = JSON.parse(fs.readFileSync(path.join(CONTRACTS_DIR, 'tokens/semantic-material.json'), 'utf8'));
  } catch (e) {}
}

const layoutsTokensPath = path.join(layoutsDir, 'tokens.json');
if (fs.existsSync(layoutsTokensPath)) {
  semanticLayout = JSON.parse(fs.readFileSync(layoutsTokensPath, 'utf8'));
} else {
  try {
    semanticLayout = JSON.parse(fs.readFileSync(path.join(CONTRACTS_DIR, 'tokens/semantic-layout.json'), 'utf8'));
  } catch (e) {}
}

// Load Components and Layouts
const uiComponents: Record<string, any> = {};
const macroLayouts: Record<string, any> = {};
const microLayouts: Record<string, any> = {};

const uiDir = path.join(CONTRACTS_DIR, 'components');
if (fs.existsSync(uiDir)) {
  for (const f of fs.readdirSync(uiDir).filter(x => x.endsWith('.json'))) {
    uiComponents[path.basename(f, '.json')] = JSON.parse(fs.readFileSync(path.join(uiDir, f), 'utf8'));
  }
}

const macroDir = path.join(CONTRACTS_DIR, 'layouts/macro');
if (fs.existsSync(macroDir)) {
  for (const f of fs.readdirSync(macroDir).filter(x => x.endsWith('.json'))) {
    macroLayouts[path.basename(f, '.json')] = JSON.parse(fs.readFileSync(path.join(macroDir, f), 'utf8'));
  }
}

const microDir = path.join(CONTRACTS_DIR, 'layouts/micro');
if (fs.existsSync(microDir)) {
  for (const f of fs.readdirSync(microDir).filter(x => x.endsWith('.json'))) {
    microLayouts[path.basename(f, '.json')] = JSON.parse(fs.readFileSync(path.join(microDir, f), 'utf8'));
  }
}

const layoutComponents: Record<string, any> = { ...macroLayouts, ...microLayouts };
const components: Record<string, any> = { ...layoutComponents, ...uiComponents };

function getAlphaPercent(alphaVal: any): string {
  if (typeof alphaVal === 'number') {
    return `${Math.round(alphaVal * 100)}%`;
  }
  if (typeof alphaVal === 'string') {
    const match = alphaVal.match(/^\{(.+)\}$/);
    if (match) {
      const parts = match[1].split('.');
      if (parts[0] === 'alpha' && primitive.alpha && primitive.alpha[parts[1]]) {
        const num = primitive.alpha[parts[1]].$value;
        if (typeof num === 'number') return `${Math.round(num * 100)}%`;
      }
      const aliasKey = match[1].replace(/\./g, '-');
      return `calc(var(--${aliasKey}) * 100%)`;
    }
    const num = parseFloat(alphaVal);
    if (!isNaN(num)) return `${Math.round(num * 100)}%`;
  }
  return '100%';
}

function formatFluidValue(val: any): string {
  if (typeof val === 'object' && val !== null && val.min && val.max && val.rate) {
    if (val.base) {
      return `clamp(${val.min}, calc(${val.base} + ${val.rate}), ${val.max})`;
    }
    return `clamp(${val.min}, ${val.rate}, ${val.max})`;
  }
  return '';
}

// 2. Flatten Tokens into CSS Variable Map
function flattenTokens(obj: any, prefix = ''): Record<string, string> {
  const result: Record<string, string> = {};
  for (const key in obj) {
    if (obj.hasOwnProperty(key) && !key.startsWith('$')) {
      const val = obj[key];
      const newKey = prefix ? `${prefix}-${key}` : key;
      if (val && typeof val === 'object' && '$value' in val) {
        let finalValue = val.$value;
        if (val.$type === 'shadow' && typeof finalValue === 'object') {
          let shadowColor = finalValue.color;
          if (typeof shadowColor === 'object' && shadowColor !== null && 'color' in shadowColor && 'alpha' in shadowColor) {
            shadowColor = `color-mix(in srgb, ${shadowColor.color} ${getAlphaPercent(shadowColor.alpha)}, transparent)`;
          }
          finalValue = `${finalValue.offsetX} ${finalValue.offsetY} ${finalValue.blur} ${finalValue.spread} ${shadowColor}`;
        } else if (val.$type === 'color' && typeof finalValue === 'object' && 'color' in finalValue && 'alpha' in finalValue) {
          finalValue = `color-mix(in srgb, ${finalValue.color} ${getAlphaPercent(finalValue.alpha)}, transparent)`;
        } else if (typeof finalValue === 'object' && finalValue !== null && (val.$type === 'gradient' || finalValue.gradientType)) {
          if (finalValue.gradientType === 'radial') {
            finalValue = `radial-gradient(${finalValue.from}, ${finalValue.to})`;
          } else if (finalValue.gradientType === 'linear') {
            finalValue = `linear-gradient(${finalValue.angle || '135deg'}, ${finalValue.from}, ${finalValue.to})`;
          }
        } else if (typeof finalValue === 'object' && finalValue.min && finalValue.max && finalValue.rate) {
          finalValue = formatFluidValue(finalValue);
        }
        result[newKey] = finalValue;
      } else if (val && typeof val === 'object') {
        Object.assign(result, flattenTokens(val, newKey));
      }
    }
  }
  return result;
}

const flatPrimitive = { ...flattenTokens(primitive), ...flattenTokens(semanticLayout) };
const flatSemanticLight = flattenTokens(semanticLight);
const flatSemanticDark = flattenTokens(semanticDark);

// Mixin Extraction
function flattenMixins(obj: any, prefix = ''): Record<string, any> {
  const result: Record<string, any> = {};
  for (const key in obj) {
    if (obj.hasOwnProperty(key) && !key.startsWith('$')) {
      const val = obj[key];
      const newKey = prefix ? `${prefix}-${key}` : key;
      const isTypographyOld = val && typeof val === 'object' && ('fontSize' in val || 'fontWeight' in val || 'lineHeight' in val);
      const isMixin = val && typeof val === 'object' && val.$type === 'mixin';

      if (isMixin || isTypographyOld) {
        const mixinStyleMap: any = {};
        const content = isMixin ? val.$value : val;
        for (const prop in content) {
          if (content[prop] && typeof content[prop] === 'object' && '$value' in content[prop]) {
            mixinStyleMap[prop] = content[prop];
          } else {
            mixinStyleMap[prop] = { $value: content[prop] };
          }
        }
        result[newKey] = mixinStyleMap;
      } else if (val && typeof val === 'object') {
        Object.assign(result, flattenMixins(val, newKey));
      }
    }
  }
  return result;
}

const mixins = { ...flattenMixins(semanticTypography), ...flattenMixins(semanticMaterial) };

// Alias Resolution
function resolveAlias(value: any, dictionary: Record<string, any>): string {
  if (typeof value !== 'string') return String(value);
  return value.replace(/\{([^}]+)\}/g, (match, p1) => {
    const aliasKey = p1.replace(/\./g, '-');
    if (dictionary[aliasKey] !== undefined) {
      return resolveAlias(dictionary[aliasKey], dictionary);
    }
    return `var(--${aliasKey})`;
  });
}

function resolveDictionary(source: Record<string, string>, contextDict: Record<string, string>): Record<string, string> {
  const resolved: Record<string, string> = {};
  for (const key in source) {
    resolved[key] = resolveAlias(source[key], contextDict);
  }
  return resolved;
}

const lightDict = { ...flatPrimitive, ...flatSemanticLight };
const darkDict = { ...flatPrimitive, ...flatSemanticDark };

const resolvedPrimitive = resolveDictionary(flatPrimitive, lightDict);
const resolvedSemanticLight = resolveDictionary(flatSemanticLight, lightDict);
const resolvedSemanticDark = resolveDictionary(flatSemanticDark, darkDict);

function toKebabCase(str: string) {
  return str.replace(/([a-z0-9]|(?=[A-Z]))([A-Z])/g, '$1-$2').toLowerCase();
}

function resolveAliasForClass(value: any): string {
  if (typeof value !== 'string') return String(value);
  return value.replace(/\{([^}]+)\}/g, (match, p1) => {
    const aliasKey = p1.replace(/\./g, '-');
    return `var(--${aliasKey})`;
  });
}

// 3. Generate CSS Layers
let finalCss = `/* Auto-generated by Generic Design Harness. DO NOT EDIT. */\n\n`;
finalCss += `@layer reset, tokens, base, components, utilities;\n\n`;

// ------------------------------------------
// @layer reset
// ------------------------------------------
finalCss += `@layer reset {\n  *, *::before, *::after {\n    box-sizing: border-box;\n    margin: 0;\n    padding: 0;\n  }\n}\n\n`;

// ------------------------------------------
// @layer tokens
// ------------------------------------------
function generateCssBlock(selector: string, dicts: Record<string, string>[], indent = '  ') {
  let css = `${indent}${selector} {\n`;
  for (const dict of dicts) {
    for (const key in dict) {
      css += `${indent}  --${key}: ${dict[key]};\n`;
    }
  }
  css += `${indent}}\n\n`;
  return css;
}

finalCss += `@layer tokens {\n`;
finalCss += generateCssBlock(':root', [resolvedPrimitive], '  ');
finalCss += generateCssBlock(':root, [data-theme="light"]', [resolvedSemanticLight], '  ');
finalCss += generateCssBlock('[data-theme="dark"]', [resolvedSemanticDark], '  ');
finalCss += `}\n\n`;

// ------------------------------------------
// @layer base (Web Platform Adapters & Form Resets)
// ------------------------------------------
finalCss += `@layer base {\n`;
finalCss += `  input, textarea, select, button {\n    font-family: inherit;\n    font-size: inherit;\n    line-height: inherit;\n    color: inherit;\n  }\n\n`;
finalCss += `  /* Input Controls: Focus-within & State Normalization */\n`;
finalCss += `  .input__controls {\n    display: flex;\n    align-items: stretch;\n    width: 100%;\n    border-radius: var(--radius-element, var(--borderRadius-base-md));\n    background-color: var(--color-bg-surface);\n    border: var(--spacing-base-px) solid var(--color-border-base);\n    transition: var(--transition-colors);\n    overflow: hidden;\n  }\n`;
finalCss += `  .input__controls:focus-within {\n    border-color: var(--color-border-focus);\n    outline: var(--spacing-base-2px) solid var(--color-border-focus);\n    outline-offset: var(--spacing-base-px);\n  }\n`;
finalCss += `  .input__controls:has(.input__field:disabled) {\n    opacity: var(--opacity-disabled);\n    filter: grayscale(0.8);\n    pointer-events: none;\n  }\n`;
finalCss += `  .input[data-invalid="true"] .input__controls {\n    border-color: var(--color-border-danger);\n    outline: var(--spacing-base-2px) solid var(--color-border-danger);\n    outline-offset: var(--spacing-base-px);\n  }\n`;
finalCss += `  .input:has(input.input__field[readonly], textarea.input__field[readonly]) .input__controls {\n    background-color: var(--color-bg-muted);\n  }\n\n`;

finalCss += `  /* Input Field Resets */\n`;
finalCss += `  .input__field,\n  .search-bar__field,\n  .combobox__field {\n    border: none !important;\n    background: transparent !important;\n    outline: none !important;\n    flex: 1 1 auto;\n    min-width: 0;\n    width: 100%;\n    color: var(--color-text-base);\n    box-sizing: border-box;\n  }\n`;
finalCss += `  select.input__field {\n    appearance: none;\n    -webkit-appearance: none;\n    -moz-appearance: none;\n    cursor: pointer;\n  }\n\n`;
finalCss += `  /* SearchBar Web Adapters */\n`;
finalCss += `  .search-bar__field::-webkit-search-cancel-button,\n  .search-bar__field::-webkit-search-decoration,\n  .search-bar__field::-webkit-search-results-button,\n  .search-bar__field::-webkit-search-results-decoration {\n    -webkit-appearance: none;\n    appearance: none;\n    display: none;\n  }\n`;
finalCss += `  .search-bar__field::-ms-clear {\n    display: none;\n  }\n`;
finalCss += `  .search-bar__icon {\n    display: inline-flex;\n    align-items: center;\n    justify-content: center;\n    flex-shrink: 0;\n  }\n`;
finalCss += `  .search-bar__clear-button {\n    display: inline-flex;\n    align-items: center;\n    justify-content: center;\n    border: none;\n    background: transparent;\n    padding: 0;\n    cursor: pointer;\n    flex-shrink: 0;\n    border-radius: var(--radius-pill);\n    transition: var(--transition-colors);\n  }\n`;
finalCss += `  .search-bar__clear-button:hover {\n    color: var(--color-text-base);\n  }\n  .search-bar:has(.search-bar__field:placeholder-shown) .search-bar__clear-button,\n  .search-bar__clear-button[hidden],\n  .search-bar__clear-button[aria-hidden="true"] {\n    display: none !important;\n  }\n\n`;
finalCss += `  /* Combobox Web Adapters */\n`;
finalCss += `  .combobox__clear-button,\n  .combobox__icon {\n    display: inline-flex;\n    align-items: center;\n    justify-content: center;\n    border: none;\n    background: transparent;\n    padding: 0;\n    cursor: pointer;\n    flex-shrink: 0;\n  }\n`;
finalCss += `  .combobox__controls:has(.combobox__field:placeholder-shown) .combobox__clear-button,\n  .combobox__clear-button[hidden],\n  .combobox__clear-button[aria-hidden="true"] {\n    display: none !important;\n  }\n`;
finalCss += `  .combobox:not([data-open="true"]) .combobox__dropdown {\n    display: none !important;\n  }\n`;
finalCss += `  .combobox__option {\n    cursor: pointer;\n    user-select: none;\n  }\n`;
finalCss += `  .combobox__option[aria-selected="true"]::after {\n    content: "✓";\n    font-weight: var(--font-weight-bold);\n  }\n\n`;

finalCss += `  /* Input Addon */\n`;
finalCss += `  .input__addon.btn,\n  .input__addon {\n    display: inline-flex;\n    align-items: center;\n    justify-content: center;\n    border: none;\n    background: transparent;\n    box-shadow: none;\n    padding: 0 var(--spacing-base-3);\n    color: var(--color-text-muted);\n    height: auto;\n    min-height: 100%;\n    cursor: pointer;\n    transition: var(--transition-colors);\n    border-radius: 0;\n  }\n`;
finalCss += `  .input__addon.btn:hover,\n  .input__addon:hover {\n    color: var(--color-text-base);\n    background: transparent;\n  }\n`;
finalCss += `  .input__controls:has(select.input__field) .input__addon {\n    pointer-events: none;\n  }\n\n`;

finalCss += `  /* Choice Controls (Checkbox & Radio Web Adapters) */\n`;
finalCss += `  .input__choice-group {\n    display: flex;\n    flex-direction: column;\n    gap: var(--spacing-base-2);\n  }\n`;
finalCss += `  .input__choice-group--inline {\n    flex-direction: row;\n    flex-wrap: wrap;\n    gap: var(--spacing-base-4);\n  }\n`;
finalCss += `  .input__choice {\n    display: inline-flex;\n    align-items: center;\n    gap: var(--spacing-base-2);\n    cursor: pointer;\n    font-size: var(--font-size-base);\n    color: var(--color-text-base);\n    user-select: none;\n  }\n`;
finalCss += `  .input__choice:has(:disabled) {\n    cursor: not-allowed;\n    opacity: var(--opacity-disabled);\n    filter: grayscale(0.8);\n    pointer-events: none;\n  }\n`;
finalCss += `  .input__choice input[type="checkbox"],\n  .input__choice input[type="radio"] {\n    appearance: none;\n    -webkit-appearance: none;\n    width: var(--spacing-base-5);\n    height: var(--spacing-base-5);\n    margin: 0;\n    background-color: var(--color-bg-surface);\n    border: var(--spacing-base-px) solid var(--color-border-base);\n    cursor: pointer;\n    display: inline-grid;\n    place-content: center;\n    flex-shrink: 0;\n    transition: background-color var(--duration-fast), border-color var(--duration-fast);\n  }\n`;
finalCss += `  .input__choice input[type="checkbox"] {\n    border-radius: var(--borderRadius-base-sm);\n  }\n`;
finalCss += `  .input__choice input[type="radio"] {\n    border-radius: var(--borderRadius-base-full);\n  }\n`;
finalCss += `  .input__choice input[type="checkbox"]:hover:not(:disabled),\n  .input__choice input[type="radio"]:hover:not(:disabled) {\n    border-color: var(--color-border-focus);\n  }\n`;
finalCss += `  .input__choice input[type="checkbox"]:focus-visible,\n  .input__choice input[type="radio"]:focus-visible {\n    outline: var(--spacing-base-2px) solid var(--color-border-focus);\n    outline-offset: var(--spacing-base-2px);\n  }\n`;
finalCss += `  .input__choice input[type="checkbox"]:checked {\n    background-color: var(--color-bg-primary);\n    border-color: var(--color-bg-primary);\n    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23ffffff' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='20 6 9 17 4 12'/%3E%3C/svg%3E");\n    background-size: var(--layout-proportion-half, 50%) var(--layout-proportion-half, 50%);\n    background-position: center;\n    background-repeat: no-repeat;\n  }\n`;
finalCss += `  .input__choice input[type="radio"]:checked {\n    background-color: var(--color-bg-primary);\n    border-color: var(--color-bg-primary);\n    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%23ffffff'%3E%3Ccircle cx='12' cy='12' r='5'/%3E%3C/svg%3E");\n    background-size: var(--layout-proportion-full, 100%) var(--layout-proportion-full, 100%);\n    background-position: center;\n    background-repeat: no-repeat;\n  }\n`;
finalCss += `  .input__choice input[type="checkbox"]:disabled,\n  .input__choice input[type="radio"]:disabled {\n    opacity: var(--opacity-disabled);\n    filter: grayscale(0.8);\n    cursor: not-allowed;\n    pointer-events: none;\n  }\n\n  /* Details & Summary Web Adapters for Accordion */\n  details.accordion__item summary.accordion__header,\n  .accordion__header {\n    cursor: pointer;\n    user-select: none;\n  }\n  details.accordion__item summary.accordion__header {\n    list-style: none;\n  }\n  details.accordion__item summary.accordion__header::-webkit-details-marker,\n  details.accordion__item summary.accordion__header::marker {\n    display: none;\n  }\n  details.accordion__item[open] > .accordion__header {\n    background-color: var(--color-tint-neutral);\n  }\n  details.accordion__item[open] > .accordion__header .accordion__icon {\n    color: var(--color-text-primary);\n    transform: rotate(180deg);\n  }\n\n  /* Menu List Web Adapters (Buttons and Links) */\n  .menu-list__item {\n    cursor: pointer;\n    text-align: left;\n    text-decoration: none;\n    box-sizing: border-box;\n    font-family: inherit;\n    font-size: inherit;\n    color: inherit;\n  }\n  button.menu-list__item {\n    appearance: none;\n    -webkit-appearance: none;\n  }\n\n  /* Tab Web Adapters (Buttons and Links) */\n  button.tab__item,\n  a.tab__item {\n    border: none;\n    background: transparent;\n    cursor: pointer;\n    font-family: inherit;\n    font-size: inherit;\n    line-height: inherit;\n    text-decoration: none;\n    box-sizing: border-box;\n    flex-shrink: 0;\n    white-space: nowrap;\n  }\n  .tab__list {\n    overflow-x: auto;\n    overflow-y: hidden;\n    flex-wrap: nowrap !important;\n    scrollbar-width: none;\n    -webkit-overflow-scrolling: touch;\n  }\n  .tab__list::-webkit-scrollbar {\n    display: none;\n  }\n  .tab:not(.tab--pills) .tab__list {\n    margin-bottom: calc(var(--spacing-base-px) * -1);\n  }\n  .tab--enclosed .tab__item {\n    border-bottom: var(--spacing-base-px) solid var(--color-border-base);\n  }\n  .tab--enclosed .tab__item[aria-selected="true"] {\n    border-bottom-color: var(--color-bg-surface);\n  }\n  .tab__icon,\n  .tab__label {\n    color: inherit;\n  }\n  .tab__icon svg:not([fill]) {\n    fill: currentColor;\n  }\n  .tab__icon svg[fill=""] {\n    fill: currentColor;\n  }\n\n  /* ScrollContainer Web Adapters */\n  .scroll-container {\n    -webkit-overflow-scrolling: touch;\n  }\n\n  /* Table Web Adapters */\n  table.table {\n    border-collapse: collapse;\n    width: 100%;\n    text-align: left;\n  }\n  .table__header-cell {\n    text-align: left;\n    vertical-align: middle;\n  }\n  .table__cell {\n    vertical-align: middle;\n  }\n  .table tbody tr:last-child .table__cell {\n    border-bottom: none;\n  }\n  .table--striped tbody tr:nth-child(even) {\n    background-color: var(--color-bg-muted);\n  }\n  .table--bordered .table__header-cell:last-child,\n  .table--bordered .table__cell:last-child {\n    border-right: none;\n  }\n\n  /* Tooltip Web Adapters */\n  .tooltip-trigger {\n    position: relative;\n    display: inline-flex;\n    align-items: center;\n    justify-content: center;\n    width: fit-content;\n    max-width: fit-content;\n    justify-self: center;\n    align-self: center;\n  }\n  .tooltip {\n    position: absolute;\n    z-index: 100;\n    pointer-events: none;\n    white-space: nowrap;\n    opacity: 0;\n    visibility: hidden;\n    transition: opacity var(--duration-fast) ease, transform var(--duration-fast) ease, visibility var(--duration-fast) ease;\n  }\n  .tooltip-trigger:hover .tooltip,\n  .tooltip-trigger:focus-within .tooltip,\n  .tooltip[data-open="true"] {\n    opacity: 1;\n    visibility: visible;\n  }\n\n  /* Top (Default) */\n  .tooltip,\n  .tooltip--top {\n    bottom: 100%;\n    left: 50%;\n    transform: translateX(-50%) translateY(var(--spacing-base-2px));\n    margin-bottom: var(--spacing-base-1);\n  }\n  .tooltip-trigger:hover .tooltip--top,\n  .tooltip-trigger:focus-within .tooltip--top,\n  .tooltip-trigger:hover .tooltip:not([class*="tooltip--bottom"]):not([class*="tooltip--left"]):not([class*="tooltip--right"]),\n  .tooltip-trigger:focus-within .tooltip:not([class*="tooltip--bottom"]):not([class*="tooltip--left"]):not([class*="tooltip--right"]),\n  .tooltip--top[data-open="true"] {\n    transform: translateX(-50%) translateY(0);\n  }\n\n  /* Bottom */\n  .tooltip--bottom {\n    bottom: auto;\n    top: 100%;\n    left: 50%;\n    transform: translateX(-50%) translateY(calc(var(--spacing-base-2px) * -1));\n    margin-top: var(--spacing-base-1);\n    margin-bottom: 0;\n  }\n  .tooltip-trigger:hover .tooltip--bottom,\n  .tooltip-trigger:focus-within .tooltip--bottom,\n  .tooltip--bottom[data-open="true"] {\n    transform: translateX(-50%) translateY(0);\n  }\n\n  /* Left */\n  .tooltip--left {\n    bottom: auto;\n    left: auto;\n    right: 100%;\n    top: 50%;\n    transform: translateY(-50%) translateX(var(--spacing-base-2px));\n    margin-right: var(--spacing-base-1);\n    margin-bottom: 0;\n  }\n  .tooltip-trigger:hover .tooltip--left,\n  .tooltip-trigger:focus-within .tooltip--left,\n  .tooltip--left[data-open="true"] {\n    transform: translateY(-50%) translateX(0);\n  }\n\n  /* Right */\n  .tooltip--right {\n    bottom: auto;\n    right: auto;\n    left: 100%;\n    top: 50%;\n    transform: translateY(-50%) translateX(calc(var(--spacing-base-2px) * -1));\n    margin-left: var(--spacing-base-1);\n    margin-bottom: 0;\n  }\n  .tooltip-trigger:hover .tooltip--right,\n  .tooltip-trigger:focus-within .tooltip--right,\n  .tooltip--right[data-open="true"] {\n    transform: translateY(-50%) translateX(0);\n  }\n\n  /* Arrow (Optional Slot & Spacing Adjustment) */\n  .tooltip:has(.tooltip__arrow).tooltip--top,\n  .tooltip:has(.tooltip__arrow):not([class*="tooltip--bottom"]):not([class*="tooltip--left"]):not([class*="tooltip--right"]) {\n    margin-bottom: calc(var(--spacing-base-1) + var(--spacing-base-2px));\n  }\n  .tooltip:has(.tooltip__arrow).tooltip--bottom {\n    margin-top: calc(var(--spacing-base-1) + var(--spacing-base-2px));\n  }\n  .tooltip:has(.tooltip__arrow).tooltip--left {\n    margin-right: calc(var(--spacing-base-1) + var(--spacing-base-2px));\n  }\n  .tooltip:has(.tooltip__arrow).tooltip--right {\n    margin-left: calc(var(--spacing-base-1) + var(--spacing-base-2px));\n  }\n\n  .tooltip__arrow {\n    position: absolute;\n    width: var(--spacing-base-2);\n    height: var(--spacing-base-2);\n    background-color: var(--color-bg-inverse);\n    transform: rotate(45deg);\n    pointer-events: none;\n    border-radius: var(--spacing-base-2px);\n  }\n  .tooltip--top .tooltip__arrow,\n  .tooltip:not([class*="tooltip--bottom"]):not([class*="tooltip--left"]):not([class*="tooltip--right"]) .tooltip__arrow {\n    bottom: calc(var(--spacing-base-1) * -1);\n    left: 50%;\n    margin-left: calc(var(--spacing-base-1) * -1);\n  }\n  .tooltip--bottom .tooltip__arrow {\n    top: calc(var(--spacing-base-1) * -1);\n    left: 50%;\n    margin-left: calc(var(--spacing-base-1) * -1);\n  }\n  .tooltip--left .tooltip__arrow {\n    right: calc(var(--spacing-base-1) * -1);\n    top: 50%;\n    margin-top: calc(var(--spacing-base-1) * -1);\n  }\n  .tooltip--right .tooltip__arrow {\n    left: calc(var(--spacing-base-1) * -1);\n    top: 50%;\n    margin-top: calc(var(--spacing-base-1) * -1);\n  }\n}\n\n`;

// ------------------------------------------
// 4. Pure Generic Component Processing with Token Inversion
// ------------------------------------------
function processStyleMap(styleMap: any): { default: Record<string, string>; responsive: Record<string, Record<string, string>> } {
  const defaultStyles: Record<string, string> = {};
  const responsiveStyles: Record<string, Record<string, string>> = {};

  let targetMap = { ...styleMap };
  if (targetMap.$mixin) {
    const mixinName = targetMap.$mixin.replace(/^\{|\}$/g, '').replace(/\./g, '-');
    const mixinStyles = mixins[mixinName] || {};
    delete targetMap.$mixin;
    targetMap = { ...mixinStyles, ...targetMap };
  }

  function resolveTokenProperties(token: any, cssProp: string): Record<string, string> {
    const props: Record<string, string> = {};
    if (token.$type === 'layout' && typeof token.$value === 'object') {
      const layoutObj = token.$value;
      if (layoutObj.strategy === 'auto-fill' && layoutObj.minWidth) {
        props['grid-template-columns'] = `repeat(auto-fill, minmax(min(100%, ${resolveAliasForClass(layoutObj.minWidth)}), 1fr))`;
        if (!props['display']) props['display'] = 'grid';
      }
      if (layoutObj.direction === 'horizontal') {
        props['display'] = layoutObj.inline ? 'inline-flex' : 'flex';
        props['flex-direction'] = 'row';
      } else if (layoutObj.direction === 'vertical') {
        props['display'] = layoutObj.inline ? 'inline-flex' : 'flex';
        props['flex-direction'] = 'column';
      }
      if (layoutObj.wrap) props['flex-wrap'] = 'wrap';
      if (layoutObj.alignment) props['align-items'] = layoutObj.alignment;
      if (layoutObj.justify) props['justify-content'] = layoutObj.justify;
      if (layoutObj.float) props['float'] = layoutObj.float;
      return props;
    }

    if (typeof token.$value === 'object' && token.$value !== null) {
      if (cssProp === 'padding' || cssProp === 'margin') {
        const obj = token.$value;
        if (obj.paddingY || obj.marginY) {
          const val = resolveAliasForClass(obj.paddingY || obj.marginY);
          props[`${cssProp}-top`] = val;
          props[`${cssProp}-bottom`] = val;
        }
        if (obj.paddingX || obj.marginX) {
          const val = resolveAliasForClass(obj.paddingX || obj.marginX);
          props[`${cssProp}-left`] = val;
          props[`${cssProp}-right`] = val;
        }
        for (const dir of ['top', 'bottom', 'left', 'right']) {
          if (obj[dir]) props[`${cssProp}-${dir}`] = resolveAliasForClass(obj[dir]);
        }
        return props;
      }
      if (cssProp === 'border' || cssProp.startsWith('border-') || cssProp === 'outline') {
        const obj = token.$value;
        if (obj.width && obj.style && obj.color) {
          props[cssProp] = `${resolveAliasForClass(obj.width)} ${obj.style} ${resolveAliasForClass(obj.color)}`;
          return props;
        }
      }
      if (token.$type === 'shadow' || cssProp === 'box-shadow' || cssProp === 'shadow') {
        const obj = token.$value;
        if (obj.offsetX !== undefined && obj.offsetY !== undefined) {
          let shadowColor = obj.color;
          if (typeof shadowColor === 'object' && shadowColor !== null && 'color' in shadowColor && 'alpha' in shadowColor) {
            shadowColor = `color-mix(in srgb, ${resolveAliasForClass(shadowColor.color)} ${getAlphaPercent(shadowColor.alpha)}, transparent)`;
          } else {
            shadowColor = resolveAliasForClass(shadowColor);
          }
          props[cssProp] = `${resolveAliasForClass(obj.offsetX)} ${resolveAliasForClass(obj.offsetY)} ${resolveAliasForClass(obj.blur || '0')} ${resolveAliasForClass(obj.spread || '0')} ${shadowColor}`;
          return props;
        }
      }
      if (token.$type === 'color' && 'color' in token.$value && 'alpha' in token.$value) {
        props[cssProp] = `color-mix(in srgb, ${resolveAliasForClass(token.$value.color)} ${getAlphaPercent(token.$value.alpha)}, transparent)`;
        return props;
      }
      if (typeof token.$value === 'object' && (token.$type === 'gradient' || token.$value.gradientType)) {
        const obj = token.$value;
        let gradStr = '';
        if (obj.gradientType === 'radial') {
          gradStr = `radial-gradient(${resolveAliasForClass(obj.from)}, ${resolveAliasForClass(obj.to)})`;
        } else if (obj.gradientType === 'linear') {
          gradStr = `linear-gradient(${obj.angle || '135deg'}, ${resolveAliasForClass(obj.from)}, ${resolveAliasForClass(obj.to)})`;
        }
        if (cssProp === 'background' || cssProp === 'background-image' || cssProp === 'background-color') {
          const fallbackColor = resolveAliasForClass(obj.fallback || obj.from);
          props['background-color'] = fallbackColor;
          props['background-image'] = gradStr;
        } else {
          props[cssProp] = gradStr;
        }
        return props;
      }
      if (typeof token.$value === 'object' && (token.$type === 'filter' || token.$value.grayscale !== undefined || token.$value.brightness !== undefined)) {
        const f = token.$value;
        const parts: string[] = [];
        if (f.grayscale !== undefined) parts.push(`grayscale(${f.grayscale})`);
        if (f.brightness !== undefined) parts.push(`brightness(${f.brightness})`);
        if (f.contrast !== undefined) parts.push(`contrast(${f.contrast})`);
        if (f.saturate !== undefined) parts.push(`saturate(${f.saturate})`);
        props[cssProp] = parts.join(' ');
        return props;
      }
      if (typeof token.$value === 'object' && token.$value.min && token.$value.max && token.$value.rate) {
        props[cssProp] = formatFluidValue(token.$value);
        return props;
      }
    }

    if (cssProp === 'backdrop-filter') {
      const valStr = resolveAliasForClass(token.$value);
      const blurVal = valStr.startsWith('blur(') ? valStr : `blur(${valStr})`;
      props['backdrop-filter'] = blurVal;
      props['-webkit-backdrop-filter'] = blurVal;
      return props;
    }

    props[cssProp] = resolveAliasForClass(token.$value);
    return props;
  }

  for (const [prop, val] of Object.entries(targetMap)) {
    const cssProp = toKebabCase(prop);
    if (val && typeof val === 'object') {
      if ('$value' in val) {
        Object.assign(defaultStyles, resolveTokenProperties(val, cssProp));
      } else {
        for (const [bp, bpVal] of Object.entries(val as any)) {
          if (bp === 'default') {
            if (bpVal && typeof bpVal === 'object' && '$value' in bpVal) {
              Object.assign(defaultStyles, resolveTokenProperties(bpVal, cssProp));
            }
          } else {
            if (!responsiveStyles[bp]) responsiveStyles[bp] = {};
            if (bpVal && typeof bpVal === 'object' && '$value' in bpVal) {
              Object.assign(responsiveStyles[bp], resolveTokenProperties(bpVal, cssProp));
            }
          }
        }
      }
    } else if (typeof val === 'string') {
      defaultStyles[cssProp] = resolveAliasForClass(val);
    }
  }

  return { default: defaultStyles, responsive: responsiveStyles };
}

function isHardcodedValue(prop: string, val: string): boolean {
  if (!val || typeof val !== 'string') return false;
  const trimmed = val.trim();
  // Safe resets / keywords
  if (/^(0|0px|none|transparent|inherit|initial|auto|currentColor|solid|dashed|dotted|inline-block|block|flex|inline-flex|grid|inline-grid|hidden|center|stretch|start|end|baseline|relative|absolute|fixed|sticky)$/i.test(trimmed)) return false;
  // Standard CSS transforms / easings / filters if purely standard functions with vars
  if (/^(ease|linear|cubic-bezier|blur|grayscale|brightness)/.test(trimmed) && trimmed.includes('var(')) return false;

  // Check for raw colors not wrapped in var()
  const hasRawColor = /(#[0-9a-fA-F]{3,8}|rgba?\([^)]+\)|hsla?\([^)]+\))/i.test(trimmed) && !trimmed.includes('var(');
  if (hasRawColor) return true;

  // Check for raw dimensions not inside var()
  const stripped = trimmed.replace(/var\([^)]+\)/g, '');
  const hasRawDim = /\b([1-9]\d*(\.\d+)?|0\.\d+)(px|rem|em|vh|vw)\b/i.test(stripped);
  if (hasRawDim) return true;

  return false;
}

function buildCssRule(selector: string, styles: Record<string, string>, indent = '  '): string {
  const entries = Object.entries(styles);
  if (entries.length === 0) return '';
  let css = `${indent}${selector} {\n`;
  for (const [prop, val] of entries) {
    if (isHardcodedValue(prop, val)) {
      console.warn(`⚠️  [Fail-Local] Omitted hardcoded property in "${selector}":\n    "${prop}: ${val}" was DROPPED. Nothing formed for this property.\n    💡 トークンの追加が必要です: Contracts に対応するトークンを定義し、var(...) で参照してください。`);
      continue; // Drop hardcoded property - nothing formed
    }
    css += `${indent}  ${prop}: ${val};\n`;
  }
  css += `${indent}}\n`;
  return css;
}

let componentClassesCss = `@layer components {\n`;

for (const [key, data] of Object.entries(components)) {
  const componentName = (data.className || data.name || key).toLowerCase();
  const rootSlot = data.slots && data.slots.length > 0 ? data.slots[0] : 'container';

  function getSlotSelector(baseClass: string, slot: string, pseudo = '') {
    if (slot === rootSlot) {
      return `${baseClass}${pseudo}`;
    }
    if (baseClass === `.${componentName}`) {
      if (pseudo && pseudo.startsWith('[')) {
        return `.${componentName}${pseudo} .${componentName}__${slot}, .${componentName}__${slot}${pseudo}`;
      }
      return `.${componentName}__${slot}${pseudo}`;
    }
    return `${baseClass} .${componentName}__${slot}${pseudo}`;
  }

  // Check component categorization
  const isOrthogonalComponent = componentName === 'btn' || componentName === 'badge' || componentName === 'chip';
  const isCardComponent = componentName === 'card';

  function processSlotMap(slotMap: any, baseClass: string, isBaseRoot = false, pseudo = '') {
    let css = '';
    const responsiveMap: Record<string, Record<string, string>> = {};

    for (const [slot, styleMap] of Object.entries(slotMap)) {
      const processed = processStyleMap(styleMap);
      const selector = getSlotSelector(baseClass, slot, pseudo);
      const isRoot = slot === rootSlot;
      const finalStyles: Record<string, string> = {};

      if (isOrthogonalComponent && isRoot && isBaseRoot) {
        // 1. Orthogonal Component (Button, Badge, Chip) Root Base
        const defaultBg = componentName === 'chip' ? `var(--${componentName}-tint-bg)` : 'transparent';
        finalStyles[`--${componentName}-bg`] = defaultBg;
        finalStyles[`--${componentName}-color`] = 'var(--color-text-base)';
        finalStyles[`--${componentName}-border-color`] = 'transparent';
        finalStyles[`--${componentName}-border-width`] = 'var(--spacing-base-px)';
        finalStyles[`--${componentName}-shadow`] = 'none';

        // Modifiers slot variables defaults
        finalStyles[`--${componentName}-accent-bg`] = 'var(--color-bg-inverse, var(--color-bg-primary))';
        finalStyles[`--${componentName}-accent-color`] = 'var(--color-text-inverse, var(--color-text-on-primary))';
        finalStyles[`--${componentName}-accent-border`] = 'var(--color-border-neutral, var(--color-border-base))';
        finalStyles[`--${componentName}-tint-bg`] = 'var(--color-tint-neutral, var(--color-bg-muted))';
        finalStyles[`--${componentName}-accent-text`] = 'var(--color-text-base)';
        finalStyles[`--${componentName}-filled-shadow`] = 'var(--elevation-level-1, none)';

        for (const [prop, val] of Object.entries(processed.default)) {
          if (prop === 'background' || prop === 'background-color') {
            finalStyles['background-color'] = `var(--${componentName}-bg)`;
          } else if (prop === 'color') {
            finalStyles['color'] = `var(--${componentName}-color)`;
          } else if (prop === 'border' || prop === 'border-color') {
            finalStyles['border'] = `var(--${componentName}-border-width) solid var(--${componentName}-border-color)`;
          } else if (prop === 'box-shadow' || prop === 'shadow') {
            finalStyles['box-shadow'] = `var(--${componentName}-shadow, none)`;
          } else {
            finalStyles[prop] = val;
          }
        }
      } else if (isOrthogonalComponent && isRoot && baseClass.startsWith(`.${componentName}--`)) {
        // 2. Orthogonal Component (Button, Badge) Variants & Modifiers
        const classNamePart = baseClass.replace(`.${componentName}--`, '');

        // Standard Variant mapping
        if (classNamePart === 'filled') {
          finalStyles[`--${componentName}-bg`] = `var(--${componentName}-accent-bg)`;
          finalStyles[`--${componentName}-color`] = `var(--${componentName}-accent-color)`;
          finalStyles[`--${componentName}-border-color`] = 'transparent';
          finalStyles[`--${componentName}-shadow`] = `var(--${componentName}-filled-shadow, none)`;
          finalStyles['background-image'] = 'none';
        } else if (classNamePart === 'outlined') {
          finalStyles[`--${componentName}-bg`] = 'transparent';
          finalStyles[`--${componentName}-border-color`] = `var(--${componentName}-accent-border)`;
          finalStyles[`--${componentName}-color`] = `var(--${componentName}-accent-text)`;
          finalStyles[`--${componentName}-shadow`] = 'none';
          finalStyles['background-image'] = 'none';
        } else if (classNamePart === 'tinted') {
          finalStyles[`--${componentName}-bg`] = `var(--${componentName}-tint-bg)`;
          finalStyles[`--${componentName}-border-color`] = 'transparent';
          finalStyles[`--${componentName}-color`] = `var(--${componentName}-accent-text)`;
          finalStyles[`--${componentName}-shadow`] = 'none';
          finalStyles['background-image'] = 'none';
        }

        // Standard Modifier (Color) mappings
        if (classNamePart === 'primary') {
          finalStyles[`--${componentName}-accent-text`] = 'var(--color-text-primary)';
          finalStyles[`--${componentName}-accent-border`] = 'var(--color-border-primary)';
          finalStyles[`--${componentName}-tint-bg`] = 'var(--color-tint-primary)';
          finalStyles[`--${componentName}-accent-bg`] = 'var(--color-bg-primary)';
          finalStyles[`--${componentName}-accent-color`] = 'var(--color-text-on-primary)';
          finalStyles[`--${componentName}-filled-shadow`] = 'var(--elevation-level-1, var(--shadow-base-sm))';
          finalStyles[`--${componentName}-color`] = 'var(--color-text-primary)';
        } else if (classNamePart === 'secondary') {
          finalStyles[`--${componentName}-accent-text`] = 'var(--color-text-secondary)';
          finalStyles[`--${componentName}-accent-border`] = 'var(--color-border-secondary)';
          finalStyles[`--${componentName}-tint-bg`] = 'var(--color-tint-secondary)';
          finalStyles[`--${componentName}-accent-bg`] = 'var(--color-bg-secondary)';
          finalStyles[`--${componentName}-accent-color`] = 'var(--color-text-on-secondary)';
          finalStyles[`--${componentName}-filled-shadow`] = 'var(--elevation-level-1, var(--shadow-base-sm))';
          finalStyles[`--${componentName}-color`] = 'var(--color-text-secondary)';
        } else if (classNamePart === 'tertiary') {
          finalStyles[`--${componentName}-accent-text`] = 'var(--color-text-tertiary)';
          finalStyles[`--${componentName}-accent-border`] = 'var(--color-border-tertiary)';
          finalStyles[`--${componentName}-tint-bg`] = 'var(--color-tint-tertiary)';
          finalStyles[`--${componentName}-accent-bg`] = 'var(--color-bg-tertiary)';
          finalStyles[`--${componentName}-accent-color`] = 'var(--color-text-on-tertiary)';
          finalStyles[`--${componentName}-filled-shadow`] = 'var(--elevation-level-1, var(--shadow-base-sm))';
          finalStyles[`--${componentName}-color`] = 'var(--color-text-tertiary)';
        } else if (classNamePart === 'success') {
          finalStyles[`--${componentName}-accent-text`] = 'var(--color-text-success)';
          finalStyles[`--${componentName}-accent-border`] = 'var(--color-border-success)';
          finalStyles[`--${componentName}-tint-bg`] = 'var(--color-tint-success)';
          finalStyles[`--${componentName}-accent-bg`] = 'var(--color-bg-success)';
          finalStyles[`--${componentName}-accent-color`] = 'var(--color-text-on-success)';
          finalStyles[`--${componentName}-color`] = 'var(--color-text-success)';
        } else if (classNamePart === 'warning') {
          finalStyles[`--${componentName}-accent-text`] = 'var(--color-text-warning)';
          finalStyles[`--${componentName}-accent-border`] = 'var(--color-border-warning)';
          finalStyles[`--${componentName}-tint-bg`] = 'var(--color-tint-warning)';
          finalStyles[`--${componentName}-accent-bg`] = 'var(--color-bg-warning)';
          finalStyles[`--${componentName}-accent-color`] = 'var(--color-text-on-warning)';
          finalStyles[`--${componentName}-color`] = 'var(--color-text-warning)';
        } else if (classNamePart === 'danger') {
          finalStyles[`--${componentName}-accent-text`] = 'var(--color-text-danger)';
          finalStyles[`--${componentName}-accent-border`] = 'var(--color-border-danger)';
          finalStyles[`--${componentName}-tint-bg`] = 'var(--color-tint-danger)';
          finalStyles[`--${componentName}-accent-bg`] = 'var(--color-bg-danger)';
          finalStyles[`--${componentName}-accent-color`] = 'var(--color-text-on-danger)';
          finalStyles[`--${componentName}-color`] = 'var(--color-text-danger)';
        } else if (classNamePart === 'muted') {
          finalStyles[`--${componentName}-accent-text`] = 'var(--color-text-base)';
          finalStyles[`--${componentName}-accent-border`] = 'var(--color-border-base)';
          finalStyles[`--${componentName}-accent-bg`] = 'var(--color-bg-muted)';
          finalStyles[`--${componentName}-accent-color`] = 'var(--color-text-base)';
          finalStyles[`--${componentName}-color`] = 'var(--color-text-base)';
        } else if (classNamePart === 'inverse') {
          finalStyles[`--${componentName}-accent-text`] = 'var(--color-text-inverse)';
          finalStyles[`--${componentName}-accent-border`] = 'transparent';
          finalStyles[`--${componentName}-accent-bg`] = 'var(--color-bg-inverse)';
          finalStyles[`--${componentName}-accent-color`] = 'var(--color-text-inverse)';
          finalStyles[`--${componentName}-color`] = 'var(--color-text-inverse)';
        }

        // Copy non-color properties (like size / padding / fontSize)
        for (const [prop, val] of Object.entries(processed.default)) {
          if (!['background', 'background-color', 'color', 'border', 'border-color', 'box-shadow', 'shadow'].includes(prop)) {
            finalStyles[prop] = val;
          }
        }
      } else if (isCardComponent) {
        // 3. Card Component Dedicated Orchestration
        const classNamePart = baseClass.replace(`.${componentName}--`, '');

        if (isBaseRoot && isRoot) {
          finalStyles['--card-bg'] = 'var(--color-bg-surface)';
          finalStyles['--card-color'] = 'var(--color-text-base)';
          finalStyles['--card-border-color'] = 'transparent';
          finalStyles['--card-divider-color'] = 'var(--color-border-muted)';
          finalStyles['--card-shadow'] = 'none';

          for (const [prop, val] of Object.entries(processed.default)) {
            if (prop === 'background' || prop === 'background-color') {
              finalStyles['background'] = 'var(--card-bg)';
            } else if (prop === 'color') {
              finalStyles['color'] = 'var(--card-color)';
            } else if (prop === 'border' || prop === 'border-color') {
              finalStyles['border'] = 'var(--spacing-base-px) solid var(--card-border-color)';
            } else if (prop === 'box-shadow' || prop === 'shadow') {
              finalStyles['box-shadow'] = 'var(--card-shadow, none)';
            } else {
              finalStyles[prop] = val;
            }
          }
        } else if (isBaseRoot && (slot === 'header' || slot === 'footer')) {
          for (const [prop, val] of Object.entries(processed.default)) {
            if (prop === 'border-bottom' || prop === 'border-top') {
              finalStyles[prop] = `var(--spacing-base-px) solid var(--card-divider-color)`;
            } else {
              finalStyles[prop] = val;
            }
          }
        } else if (baseClass.startsWith(`.${componentName}--`)) {
          if (isRoot) {
            // Card Variants
            if (classNamePart === 'filled') {
              finalStyles['--card-bg'] = 'var(--color-bg-surface)';
              finalStyles['--card-border-color'] = 'transparent';
            } else if (classNamePart === 'bordered') {
              finalStyles['--card-bg'] = 'var(--color-bg-surface)';
              finalStyles['--card-color'] = 'var(--color-text-base)';
              finalStyles['--card-border-color'] = 'var(--card-accent-border, var(--color-border-base))';
              finalStyles['--card-divider-color'] = 'var(--card-accent-border, var(--color-border-base))';
            } else if (classNamePart === 'glass') {
              finalStyles['--card-bg'] = 'var(--color-bg-glass)';
              finalStyles['--card-color'] = 'var(--color-text-base)';
              finalStyles['--card-border-color'] = 'var(--color-border-glass)';
              finalStyles['--card-divider-color'] = 'var(--color-border-glass)';
              finalStyles['backdrop-filter'] = 'blur(var(--blur-base-md))';
              finalStyles['-webkit-backdrop-filter'] = 'blur(var(--blur-base-md))';
            }

            // Card Modifiers
            if (classNamePart === 'primary') {
              finalStyles['--card-bg'] = 'var(--color-bg-primary)';
              finalStyles['--card-color'] = 'var(--color-text-on-primary)';
              finalStyles['--card-accent-border'] = 'var(--color-border-primary)';
              finalStyles['--card-divider-color'] = 'var(--color-border-primary-muted, var(--color-border-primary))';
            } else if (classNamePart === 'secondary') {
              finalStyles['--card-bg'] = 'var(--color-bg-secondary)';
              finalStyles['--card-color'] = 'var(--color-text-on-secondary)';
              finalStyles['--card-accent-border'] = 'var(--color-border-secondary)';
              finalStyles['--card-divider-color'] = 'var(--color-border-secondary-muted, var(--color-border-secondary))';
            } else if (classNamePart === 'tertiary') {
              finalStyles['--card-bg'] = 'var(--color-bg-tertiary)';
              finalStyles['--card-color'] = 'var(--color-text-on-tertiary)';
              finalStyles['--card-accent-border'] = 'var(--color-border-tertiary)';
              finalStyles['--card-divider-color'] = 'var(--color-border-tertiary-muted, var(--color-border-tertiary))';
            } else if (classNamePart === 'muted') {
              finalStyles['--card-bg'] = 'var(--color-bg-muted)';
              finalStyles['--card-color'] = 'var(--color-text-base)';
              finalStyles['--card-accent-border'] = 'var(--color-border-base)';
              finalStyles['--card-divider-color'] = 'var(--color-border-base)';
            } else if (classNamePart === 'inverse') {
              finalStyles['--card-bg'] = 'var(--color-bg-inverse)';
              finalStyles['--card-color'] = 'var(--color-text-inverse)';
              finalStyles['--card-accent-border'] = 'transparent';
              finalStyles['--card-divider-color'] = 'var(--color-border-inverse, var(--color-border-muted))';
            } else if (classNamePart.startsWith('shadow-')) {
              const shadowKey = classNamePart.replace('shadow-', '');
              finalStyles['--card-shadow'] = shadowKey === 'none' ? 'none' : `var(--shadow-base-${shadowKey}, none)`;
            }
          }
        } else {
          Object.assign(finalStyles, processed.default);
        }
      } else {
        Object.assign(finalStyles, processed.default);
      }

      css += buildCssRule(selector, finalStyles, '  ');

      for (const [bp, styles] of Object.entries(processed.responsive)) {
        if (!responsiveMap[bp]) responsiveMap[bp] = {};
        if (!responsiveMap[bp][selector]) responsiveMap[bp][selector] = '';
        responsiveMap[bp][selector] += buildCssRule(selector, styles, '    ');
      }
    }

    for (const [bp, selectorsObj] of Object.entries(responsiveMap)) {
      if (BREAKPOINTS[bp]) {
        let bpCss = '';
        for (const [_, ruleStr] of Object.entries(selectorsObj)) {
          bpCss += ruleStr;
        }
        if (bpCss) {
          css += `  @media ${BREAKPOINTS[bp]} {\n${bpCss}  }\n`;
        }
      }
    }

    return css;
  }

  // --- Base ---
  if (data.base) {
    componentClassesCss += `  /* ${data.name || componentName} Base */\n`;
    componentClassesCss += processSlotMap(data.base, `.${componentName}`, true);
  }

  // --- Modifiers ---
  if (data.modifiers) {
    componentClassesCss += `  /* ${data.name || componentName} Modifiers */\n`;
    for (const [modifier, slotMap] of Object.entries(data.modifiers)) {
      componentClassesCss += processSlotMap(slotMap, `.${componentName}--${modifier.toLowerCase()}`, false);
    }
  }

  // --- Variants ---
  if (data.variants) {
    componentClassesCss += `  /* ${data.name || componentName} Variants */\n`;
    for (const [variant, slotMap] of Object.entries(data.variants)) {
      componentClassesCss += processSlotMap(slotMap, `.${componentName}--${variant.toLowerCase()}`, false);
    }
  }

  // --- Contexts ---
  if (data.contexts) {
    componentClassesCss += `  /* ${data.name || componentName} Contexts */\n`;
    for (const [context, slotMap] of Object.entries(data.contexts)) {
      if (context === 'nested') {
        componentClassesCss += processSlotMap(slotMap, `.${componentName} .${componentName}`, false);
      } else if (context.startsWith('&') || context.startsWith('.')) {
        const fullSelector = context.startsWith('&') ? context.replace(/&/g, `.${componentName}`) : context;
        componentClassesCss += processSlotMap(slotMap, fullSelector, false);
      } else {
        componentClassesCss += processSlotMap(slotMap, `.${context} .${componentName}`, false);
      }
    }
  }

  // --- States ---
  if (data.states && Array.isArray(data.allowedStates)) {
    componentClassesCss += `  /* ${data.name || componentName} States */\n`;
    for (const [state, slotMap] of Object.entries(data.states)) {
      if (data.allowedStates.includes(state)) {
        if (state === 'hover') {
          const pseudo = `:hover:not(:disabled):not([aria-disabled="true"]):not([data-loading="true"])`;
          componentClassesCss += processSlotMap(slotMap, `.${componentName}`, false, pseudo);
        } else if (state === 'active') {
          const pseudo = `:active:not(:disabled):not([aria-disabled="true"]):not([data-loading="true"])`;
          componentClassesCss += processSlotMap(slotMap, `.${componentName}`, false, pseudo);
        } else if (state === 'focus' || state === 'focus-visible') {
          componentClassesCss += processSlotMap(slotMap, `.${componentName}`, false, ':focus-visible');
        } else if (state === 'focus-within') {
          componentClassesCss += processSlotMap(slotMap, `.${componentName}`, false, ':focus-within');
        } else if (state === 'disabled') {
          componentClassesCss += processSlotMap(slotMap, `.${componentName}`, false, ':disabled');
          componentClassesCss += processSlotMap(slotMap, `.${componentName}`, false, '[disabled]');
          componentClassesCss += processSlotMap(slotMap, `.${componentName}`, false, '[aria-disabled="true"]');
        } else if (state === 'loading') {
          componentClassesCss += processSlotMap(slotMap, `.${componentName}`, false, '[data-loading="true"]');
        } else if (state === 'invalid') {
          componentClassesCss += processSlotMap(slotMap, `.${componentName}`, false, '[data-invalid="true"]');
        } else if (state === 'interactive-hover') {
          componentClassesCss += processSlotMap(slotMap, `.${componentName}[data-interactive="true"]`, false, ':hover');
        } else if (state === 'selected') {
          if (componentName === 'chip') {
            const selectedStyles: Record<string, string> = {
              [`--${componentName}-bg`]: `var(--${componentName}-accent-bg)`,
              [`--${componentName}-color`]: `var(--${componentName}-accent-color)`,
              [`--${componentName}-border-color`]: 'transparent'
            };
            const selectors = [
              `[aria-selected="true"]`,
              `[aria-pressed="true"]`,
              `[data-selected="true"]`,
              `.is-selected`
            ];
            for (const sel of selectors) {
              componentClassesCss += buildCssRule(`.${componentName}${sel}`, selectedStyles, '  ');
            }
          } else {
            componentClassesCss += processSlotMap(slotMap, `.${componentName}`, false, '[aria-selected="true"]');
            componentClassesCss += processSlotMap(slotMap, `.${componentName}`, false, '[aria-pressed="true"]');
            componentClassesCss += processSlotMap(slotMap, `.${componentName}`, false, '[data-selected="true"]');
            componentClassesCss += processSlotMap(slotMap, `.${componentName}`, false, '.is-selected');
          }
        } else {
          componentClassesCss += processSlotMap(slotMap, `.${componentName}`, false, `:${state}`);
        }
      }
    }
  }

  componentClassesCss += `\n`;
}

componentClassesCss += `}\n\n`;
finalCss += componentClassesCss;

// 5. Generate Utility Classes
function generateUtilityClasses(primitiveDict: Record<string, string>, semanticDict: Record<string, string>, mixinDict: Record<string, any>) {
  let css = `@layer utilities {\n`;
  const addedClasses = new Set<string>();

  const addClass = (className: string, prop: string, value: string) => {
    if (addedClasses.has(className)) return;
    css += `  .${className} { ${prop}: ${value}; }\n`;
    addedClasses.add(className);
  };

  for (const [mixinName, mixinStyles] of Object.entries(mixinDict)) {
    if (mixinName.startsWith('typography-')) {
      const className = mixinName;
      let ruleBody = '';
      for (const [prop, val] of Object.entries(mixinStyles)) {
        const cssProp = toKebabCase(prop);
        const resolvedVal = resolveAliasForClass((val as any)?.$value || val);
        ruleBody += `    ${cssProp}: ${resolvedVal};\n`;
      }
      if (ruleBody) {
        css += `  .${className} {\n${ruleBody}  }\n`;
      }
    }
  }

  const allKeys = [...Object.keys(primitiveDict), ...Object.keys(semanticDict)];
  for (const key of allKeys) {
    const varValue = `var(--${key})`;
    if (key.startsWith('size-char-')) {
      addClass(`width-${key.replace('size-char-', '')}ch`, 'width', varValue);
    } else if (key.startsWith('size-lines-')) {
      addClass(`height-${key.replace('size-lines-', '')}lh`, 'height', varValue);
    } else if (key === 'size-proportion-full') {
      addClass('width-full', 'width', varValue);
    } else if (key === 'size-proportion-half') {
      addClass('width-half', 'width', varValue);
    } else if (key.startsWith('color-bg-')) {
      addClass(key.replace('color-', ''), 'background-color', varValue);
    } else if (key.startsWith('color-text-')) {
      addClass(key.replace('color-', ''), 'color', varValue);
    } else if (key.startsWith('color-border-')) {
      addClass(key.replace('color-', ''), 'border-color', varValue);
    } else if (key.startsWith('color-') && !key.startsWith('color-state-')) {
      const colorName = key.replace('color-', '');
      addClass(`bg-${colorName}`, 'background-color', varValue);
      addClass(`text-${colorName}`, 'color', varValue);
    } else if (key.startsWith('font-size-')) {
      addClass(`text-${key.replace('font-size-', '')}`, 'font-size', varValue);
    } else if (key.startsWith('font-weight-')) {
      addClass(`font-${key.replace('font-weight-', '')}`, 'font-weight', varValue);
    } else if (key.startsWith('font-lineHeight-')) {
      addClass(`leading-${key.replace('font-lineHeight-', '')}`, 'line-height', varValue);
    } else if (key.startsWith('font-family-')) {
      addClass(`font-${key.replace('font-family-', '')}`, 'font-family', varValue);
    } else if (key.startsWith('borderRadius-base-')) {
      addClass(`rounded-${key.replace('borderRadius-base-', '')}`, 'border-radius', varValue);
    } else if (key.startsWith('shadow-base-')) {
      addClass(`shadow-${key.replace('shadow-base-', '')}`, 'box-shadow', varValue);
    } else if (key.startsWith('blur-base-')) {
      addClass(`blur-${key.replace('blur-base-', '')}`, 'backdrop-filter', `blur(${varValue})`);
      addClass(`blur-${key.replace('blur-base-', '')}`, '-webkit-backdrop-filter', `blur(${varValue})`);
    } else if (key.startsWith('zIndex-base-')) {
      addClass(`z-${key.replace('zIndex-base-', '')}`, 'z-index', varValue);
    }
  }

  css += `}\n`;
  return css;
}

finalCss += generateUtilityClasses(flatPrimitive, resolvedSemanticLight, mixins);

// Assertion Check
if (finalCss.includes('[object Object]')) {
  console.error('❌ [Build Error] Generated CSS contains unresolved "[object Object]". Check component tokens and transpile logic.');
  process.exit(1);
}

// 6. Write Outputs
fs.writeFileSync(OUTPUT_CSS_FILE, finalCss, 'utf8');
console.log(`✅ CSS generated at: ${OUTPUT_CSS_FILE}`);

const catalogData = {
  brand: brandMeta,
  tokens: {
    primitive,
    semanticLight,
    semanticDark,
    semanticTypography,
    semanticMaterial,
    semanticLayout
  },
  layouts: {
    tokens: semanticLayout,
    macro: macroLayouts,
    micro: microLayouts,
    components: layoutComponents
  },
  components: uiComponents,
  allComponents: components
};

const catalogJsonStr = JSON.stringify(catalogData, null, 2);
fs.writeFileSync(CATALOG_JSON_FILE, catalogJsonStr, 'utf8');
console.log(`✅ Catalog JSON generated at: ${CATALOG_JSON_FILE}`);

// Update or Auto-Seed index.html & guideline portal assets
try {
  const HTML_TEMPLATE_FILE = path.resolve(__dirname, '../templates/guideline/index.html');
  const APP_JS_TEMPLATE_FILE = path.resolve(__dirname, '../templates/guideline/app.js');
  const MAIN_CSS_TEMPLATE_FILE = path.resolve(__dirname, '../templates/guideline/main.css');

  const APP_JS_FILE = path.join(GUIDELINE_DIR, 'app.js');
  const MAIN_CSS_FILE = path.join(GUIDELINE_DIR, 'main.css');

  if (!fs.existsSync(GUIDELINE_DIR)) fs.mkdirSync(GUIDELINE_DIR, { recursive: true });

  if (!fs.existsSync(INDEX_HTML_FILE) && fs.existsSync(HTML_TEMPLATE_FILE)) {
    fs.copyFileSync(HTML_TEMPLATE_FILE, INDEX_HTML_FILE);
    console.log(`ℹ️ Auto-seeded index.html from harness templates.`);
  }
  if (!fs.existsSync(APP_JS_FILE) && fs.existsSync(APP_JS_TEMPLATE_FILE)) {
    fs.copyFileSync(APP_JS_TEMPLATE_FILE, APP_JS_FILE);
    console.log(`ℹ️ Auto-seeded app.js from harness templates.`);
  }
  if (!fs.existsSync(MAIN_CSS_FILE) && fs.existsSync(MAIN_CSS_TEMPLATE_FILE)) {
    fs.copyFileSync(MAIN_CSS_TEMPLATE_FILE, MAIN_CSS_FILE);
    console.log(`ℹ️ Auto-seeded main.css from harness templates.`);
  }


  if (fs.existsSync(INDEX_HTML_FILE)) {
    let html = fs.readFileSync(INDEX_HTML_FILE, 'utf8');

    // 1. Stylesheet link
    html = html.replace(/<link\s+rel="stylesheet"\s+href="[^"]*?(?<!main)\.css">/i, `<link rel="stylesheet" href="${brandSlug}.css">`);

    // 2. Title tag
    html = html.replace(/<title>.*?<\/title>/i, `<title>${brandMeta.title || 'Design'} Guidelines</title>`);

    // 3. Mobile Header & Sidebar titles & Overview badge
    html = html.replace(/<h2 id="sidebar-title" class="heading__title">.*?<\/h2>/i, `<h2 id="sidebar-title" class="heading__title">${brandMeta.title || 'Design'} System</h2>`);
    html = html.replace(/(<header class="mobile-header">[\s\S]*?<span class="heading__title">)(.*?)(<\/span>)/i, `$1${brandMeta.title || 'Design System'}$3`);
    html = html.replace(/(<span class="badge badge--soft badge--primary"><span class="badge__label">)(.*?)(<\/span><\/span>)/i, `$1${brandMeta.title || 'Design System'}$3`);


    // 4. Hero Section Heading & Description
    html = html.replace(/<h1 id="brand-heading" class="typography-display-lg">.*?<\/h1>/i, `<h1 id="brand-heading" class="typography-display-lg">${brandMeta.title || 'Design'} Guidelines</h1>`);
    if (brandMeta.description) {
      html = html.replace(/<p id="brand-desc" class="typography-body-base">[\s\S]*?<\/p>/i, `<p id="brand-desc" class="typography-body-base">\n                ${brandMeta.description}\n              </p>`);
    }

    // 5. Version numbers
    html = html.replace(/v\d+\.\d+\.\d+/g, `v${brandMeta.version || '1.0.0'}`);

    // 6. Embed catalog JSON inline for zero-CORS / offline file:// support
    const catalogDataScript = `<script id="catalog-data" type="application/json">\n${catalogJsonStr}\n</script>`;
    if (html.includes('<script id="catalog-data"')) {
      html = html.replace(/<script id="catalog-data"[\s\S]*?<\/script>/i, catalogDataScript);
    } else {
      html = html.replace(/<\/body>/i, `  ${catalogDataScript}\n</body>`);
    }

    fs.writeFileSync(INDEX_HTML_FILE, html, 'utf8');
    console.log(`✅ Updated index.html stylesheet link, titles, metadata & embedded catalog data for: "${brandMeta.title}" (${brandSlug}.css)`);
  }
} catch (e) {
  console.warn('⚠️ Could not update index.html:', e);
}

