import * as fs from 'fs';
import * as path from 'path';

console.log('⚙️ Starting Pure CSS Transpilation (@layer, Token Inversion & Modern CSS Architecture)...');

const CONTRACTS_DIR = path.resolve(__dirname, '../../contracts');
const GUIDELINE_DIR = path.resolve(__dirname, '../../guideline');

// 0. brand.md からブランドメタデータをパース
function parseBrandMetadata(brandPath: string): { name: string; title: string; version: string } {
  const defaultMeta = { name: 'milklab', title: 'Milk & Coffee', version: '1.0.0' };
  try {
    if (!fs.existsSync(brandPath)) return defaultMeta;
    const content = fs.readFileSync(brandPath, 'utf8');
    const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
    if (!match) return defaultMeta;
    const meta: any = {};
    match[1].split(/\r?\n/).forEach(line => {
      const parts = line.split(':');
      if (parts.length >= 2) {
        const key = parts[0].trim();
        const val = parts.slice(1).join(':').trim();
        meta[key] = val;
      }
    });
    return {
      name: meta.name || defaultMeta.name,
      title: meta.title || defaultMeta.title,
      version: meta.version || defaultMeta.version
    };
  } catch (e) {
    return defaultMeta;
  }
}

const brandMeta = parseBrandMetadata(path.join(CONTRACTS_DIR, 'brand.md'));
const brandSlug = brandMeta.name.toLowerCase().replace(/[^a-z0-9_-]/g, '-');
const OUTPUT_CSS_FILE = path.join(GUIDELINE_DIR, `${brandSlug}.css`);
const CATALOG_JSON_FILE = path.join(GUIDELINE_DIR, 'catalog.json');
const INDEX_HTML_FILE = path.join(GUIDELINE_DIR, 'index.html');

// JSONの読み込み
const primitive = JSON.parse(fs.readFileSync(path.join(CONTRACTS_DIR, 'tokens/primitive.json'), 'utf8'));
const semanticLight = JSON.parse(fs.readFileSync(path.join(CONTRACTS_DIR, 'tokens/semantic-light.json'), 'utf8'));
const semanticDark = JSON.parse(fs.readFileSync(path.join(CONTRACTS_DIR, 'tokens/semantic-dark.json'), 'utf8'));
const semanticTypography = JSON.parse(fs.readFileSync(path.join(CONTRACTS_DIR, 'tokens/semantic-typography.json'), 'utf8'));
let semanticMaterial = {};
try {
  semanticMaterial = JSON.parse(fs.readFileSync(path.join(CONTRACTS_DIR, 'tokens/semantic-material.json'), 'utf8'));
} catch (e) {
  // Ignore if not exists
}
let semanticLayout = {};
try {
  semanticLayout = JSON.parse(fs.readFileSync(path.join(CONTRACTS_DIR, 'tokens/semantic-layout.json'), 'utf8'));
} catch (e) {
  // Ignore if not exists
}

// コンポーネントの動的読み込み
const componentsDir = path.join(CONTRACTS_DIR, 'components');
const componentFiles = fs.readdirSync(componentsDir).filter(file => file.endsWith('.json'));
const components: Record<string, any> = {};
for (const file of componentFiles) {
  const componentKey = path.basename(file, '.json');
  components[componentKey] = JSON.parse(fs.readFileSync(path.join(componentsDir, file), 'utf8'));
}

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

// 1. 各レイヤーのフラット化
function flattenTokens(obj: any, prefix = ''): Record<string, string> {
  const result: Record<string, string> = {};
  for (const key in obj) {
    if (obj.hasOwnProperty(key)) {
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

// Mixin の抽出 (semantic-typography, semantic-material 等の複合トークン)
function flattenMixins(obj: any, prefix = ''): Record<string, any> {
  const result: Record<string, any> = {};
  for (const key in obj) {
    if (obj.hasOwnProperty(key)) {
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

// 2. エイリアスの解決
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

// 辞書の構築
const lightDict = { ...flatPrimitive, ...flatSemanticLight };
const darkDict = { ...flatPrimitive, ...flatSemanticDark };

const resolvedSemanticLight = resolveDictionary(flatSemanticLight, lightDict);
const resolvedSemanticDark = resolveDictionary(flatSemanticDark, darkDict);

// キャメルケースをケバブケースに変換 (例: fontFamily -> font-family)
function toKebabCase(str: string) {
  return str.replace(/([a-z0-9]|(?=[A-Z]))([A-Z])/g, '$1-$2').toLowerCase();
}

// クラス用の解決関数（文字列内の参照をすべて var(...) に変換）
function resolveAliasForClass(value: any): string {
  if (typeof value !== 'string') return String(value);
  return value.replace(/\{([^}]+)\}/g, (match, p1) => {
    const aliasKey = p1.replace(/\./g, '-');
    return `var(--${aliasKey})`;
  });
}

// 3. CSS変数の生成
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

// ==========================================
// CSS 全体構造の構築 (@layer)
// ==========================================
let finalCss = `/* Auto-generated by Design Harness. DO NOT EDIT. */\n\n`;
finalCss += `@layer reset, tokens, base, components, utilities;\n\n`;

// ------------------------------------------
// @layer reset
// ------------------------------------------
finalCss += `@layer reset {\n`;
finalCss += `  *, *::before, *::after {\n`;
finalCss += `    box-sizing: border-box;\n`;
finalCss += `    margin: 0;\n`;
finalCss += `    padding: 0;\n`;
finalCss += `  }\n`;
finalCss += `}\n\n`;

// ------------------------------------------
// @layer tokens
// ------------------------------------------
finalCss += `@layer tokens {\n`;
finalCss += generateCssBlock(':root', [flatPrimitive], '  ');
finalCss += generateCssBlock(':root, [data-theme="light"]', [resolvedSemanticLight], '  ');
finalCss += generateCssBlock('[data-theme="dark"]', [resolvedSemanticDark], '  ');
finalCss += `}\n\n`;

// ==========================================
// 4. コンポーネントクラスの生成 (@layer components)
// ==========================================
const BREAKPOINTS = {
  mobile: '(max-width: 768px)'
};

function processStyleMap(styleMap: any): { default: Record<string, string>; responsive: Record<string, Record<string, string>> } {
  const defaultStyles: Record<string, string> = {};
  const responsiveStyles: Record<string, Record<string, string>> = {};
  
  let targetMap = { ...styleMap };
  // Mixin展開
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
        props['display'] = 'flex';
        props['flex-direction'] = 'row';
      } else if (layoutObj.direction === 'vertical') {
        props['display'] = 'flex';
        props['flex-direction'] = 'column';
      }
      if (layoutObj.wrap) {
        props['flex-wrap'] = 'wrap';
      }
      if (layoutObj.alignment) {
        props['align-items'] = layoutObj.alignment;
      }
      if (layoutObj.justify) {
        props['justify-content'] = layoutObj.justify;
      }
      if (layoutObj.inline && props['display']) {
        props['display'] = props['display'] === 'grid' ? 'inline-grid' : 'inline-flex';
      }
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
      if (typeof token.$value === 'object' && token.$value !== null && (token.$type === 'gradient' || token.$value.gradientType)) {
         const obj = token.$value;
         if (obj.gradientType === 'radial') {
           props[cssProp] = `radial-gradient(${resolveAliasForClass(obj.from)}, ${resolveAliasForClass(obj.to)})`;
         } else if (obj.gradientType === 'linear') {
           props[cssProp] = `linear-gradient(${obj.angle || '135deg'}, ${resolveAliasForClass(obj.from)}, ${resolveAliasForClass(obj.to)})`;
         }
         return props;
      }
      if (typeof token.$value === 'object' && token.$value !== null && (token.$type === 'filter' || token.$value.grayscale !== undefined || token.$value.brightness !== undefined)) {
         const f = token.$value;
         const parts: string[] = [];
         if (f.grayscale !== undefined) parts.push(`grayscale(${f.grayscale})`);
         if (f.brightness !== undefined) parts.push(`brightness(${f.brightness})`);
         if (f.contrast !== undefined) parts.push(`contrast(${f.contrast})`);
         if (f.saturate !== undefined) parts.push(`saturate(${f.saturate})`);
         props[cssProp] = parts.join(' ');
         return props;
      }
      if (typeof token.$value === 'object' && token.$value !== null && token.$value.min && token.$value.max && token.$value.rate) {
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
        // Responsive variants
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

function buildCssRule(selector: string, styles: Record<string, string>, indent = '  '): string {
  const entries = Object.entries(styles);
  if (entries.length === 0) return '';
  let css = `${indent}${selector} {\n`;
  for (const [prop, val] of entries) {
    css += `${indent}  ${prop}: ${val};\n`;
  }
  css += `${indent}}\n`;
  return css;
}

let componentClassesCss = `@layer components {\n`;

// プロパティとローカル変数のマッピング定義（Token Inversion）
const PROPERTY_VAR_MAP: Record<string, string> = {
  'background': 'bg',
  'background-color': 'bg',
  'color': 'color',
  'border-color': 'border-color',
  'border-radius': 'radius',
  'box-shadow': 'shadow',
  'padding-top': 'padding-y',
  'padding-bottom': 'padding-y',
  'padding-left': 'padding-x',
  'padding-right': 'padding-x',
  'font-size': 'font-size',
  'font-weight': 'font-weight',
  'line-height': 'line-height',
  'gap': 'gap',
  'opacity': 'opacity',
  'transition': 'transition'
};

for (const [key, data] of Object.entries(components)) {
  const componentName = (data.className || data.name || key).toLowerCase();
  const rootSlot = data.slots && data.slots.length > 0 ? data.slots[0] : 'container';

  // 1. Root Slot の Base からローカル変数の割り当てを収集
  const rootLocalVars: Record<string, string> = {}; // { 'bg': '--btn-bg', 'color': '--btn-color' }
  const rootBaseValues: Record<string, string> = {}; // { '--btn-bg': 'var(--color-bg-muted)' }

  if (data.base && data.base[rootSlot]) {
    const processedBase = processStyleMap(data.base[rootSlot]);
    for (const [prop, val] of Object.entries(processedBase.default)) {
      const varSuffix = PROPERTY_VAR_MAP[prop];
      if (varSuffix) {
        const varName = `--${componentName}-${varSuffix}`;
        rootLocalVars[varSuffix] = varName;
        if (!rootBaseValues[varName]) {
          rootBaseValues[varName] = val;
        }
      }
    }
  }

  function getSlotSelector(baseClass: string, slot: string, pseudo = '') {
    if (slot === rootSlot) {
      return `${baseClass}${pseudo}`;
    }
    if (baseClass === `.${componentName}`) {
      return `.${componentName}__${slot}${pseudo}`;
    }
    return `${baseClass} .${componentName}__${slot}${pseudo}`;
  }

  function processSlotMapWithInversion(slotMap: any, baseClass: string, isRootBase = false, pseudo = '') {
    let css = '';
    const responsiveMap: Record<string, Record<string, string>> = {};

    for (const [slot, styleMap] of Object.entries(slotMap)) {
      const processed = processStyleMap(styleMap);
      const selector = getSlotSelector(baseClass, slot, pseudo);
      const isRoot = slot === rootSlot;

      const finalStyles: Record<string, string> = {};

      if (isRoot && isRootBase) {
        // Base Root: まずローカル変数宣言を出力
        if (componentName === 'btn') {
          finalStyles['--btn-border-color'] = 'var(--color-border-neutral)';
          finalStyles['--btn-tint-bg'] = 'var(--color-tint-neutral)';
          finalStyles['--btn-accent-bg'] = 'var(--gradient-neutral)';
          finalStyles['--btn-accent-color'] = 'var(--color-text-inverse)';
          finalStyles['--btn-shadow'] = 'none';
          finalStyles['--btn-filled-shadow'] = 'var(--shadow-button-neutral)';
        } else if (componentName === 'badge') {
          finalStyles['--badge-border-color'] = 'var(--color-border-neutral)';
          finalStyles['--badge-tint-bg'] = 'var(--color-tint-neutral)';
          finalStyles['--badge-filled-bg'] = 'var(--color-bg-surface)';
          finalStyles['--badge-filled-color'] = 'var(--color-text-base)';
          finalStyles['--badge-text-color'] = 'var(--color-text-base)';
        } else if (componentName === 'card') {
          finalStyles['--card-border-color'] = 'var(--color-border-base)';
          finalStyles['--card-divider-color'] = 'var(--color-border-muted)';
          finalStyles['--card-filled-bg'] = 'var(--color-bg-surface)';
          finalStyles['--card-filled-color'] = 'var(--color-text-base)';
          finalStyles['--card-shadow'] = 'none';
          finalStyles['--card-bg'] = 'var(--card-filled-bg)';
          finalStyles['--card-color'] = 'var(--card-filled-color)';
        }
        for (const [varName, varVal] of Object.entries(rootBaseValues)) {
          if (componentName === 'card' && (varName === '--card-bg' || varName === '--card-color')) {
            continue; // 上で宣言した var(--card-filled-bg) / var(--card-filled-color) を優先
          }
          finalStyles[varName] = varVal;
        }
        // 次に各プロパティをバインド（または直接出力）
        for (const [prop, val] of Object.entries(processed.default)) {
          const varSuffix = PROPERTY_VAR_MAP[prop];
          if ((componentName === 'btn' || componentName === 'badge' || componentName === 'card') && prop === 'border') {
            finalStyles['border'] = `var(--spacing-base-px) solid transparent`;
          } else if (varSuffix && rootLocalVars[varSuffix]) {
            finalStyles[prop] = `var(${rootLocalVars[varSuffix]})`;
          } else {
            finalStyles[prop] = val;
          }
        }
        if (componentName === 'btn') {
          finalStyles['box-shadow'] = `var(--btn-shadow, none)`;
        }
      } else if (isRoot && !isRootBase) {
        // Modifier / Variant Root: ローカル変数が存在すれば変数のみオーバーライド
        if (componentName === 'btn') {
          if (baseClass.includes('--primary')) {
            finalStyles['--btn-color'] = 'var(--color-text-primary)';
            finalStyles['--btn-border-color'] = 'var(--color-border-primary)';
            finalStyles['--btn-tint-bg'] = 'var(--color-tint-primary)';
            finalStyles['--btn-accent-bg'] = 'var(--gradient-primary)';
            finalStyles['--btn-accent-color'] = 'var(--color-text-on-primary)';
            finalStyles['--btn-filled-shadow'] = 'var(--shadow-button-primary)';
          } else if (baseClass.includes('--accent')) {
            finalStyles['--btn-color'] = 'var(--color-text-accent)';
            finalStyles['--btn-border-color'] = 'var(--color-border-accent)';
            finalStyles['--btn-tint-bg'] = 'var(--color-tint-accent)';
            finalStyles['--btn-accent-bg'] = 'var(--gradient-accent)';
            finalStyles['--btn-accent-color'] = 'var(--color-text-on-accent)';
            finalStyles['--btn-filled-shadow'] = 'var(--shadow-button-accent)';
          } else if (baseClass.includes('--success')) {
            finalStyles['--btn-color'] = 'var(--color-text-success)';
            finalStyles['--btn-border-color'] = 'var(--color-border-success)';
            finalStyles['--btn-tint-bg'] = 'var(--color-tint-success)';
          } else if (baseClass.includes('--warning')) {
            finalStyles['--btn-color'] = 'var(--color-text-warning)';
            finalStyles['--btn-border-color'] = 'var(--color-border-warning)';
            finalStyles['--btn-tint-bg'] = 'var(--color-tint-warning)';
          } else if (baseClass.includes('--danger')) {
            finalStyles['--btn-color'] = 'var(--color-text-danger)';
            finalStyles['--btn-border-color'] = 'var(--color-border-danger)';
            finalStyles['--btn-tint-bg'] = 'var(--color-tint-danger)';
          } else if (baseClass.includes('--filled')) {
            finalStyles['--btn-bg'] = 'var(--btn-accent-bg, var(--gradient-neutral))';
            finalStyles['--btn-color'] = 'var(--btn-accent-color, var(--color-text-inverse))';
            finalStyles['--btn-shadow'] = 'var(--btn-filled-shadow, var(--shadow-button-neutral))';
            finalStyles['border-color'] = 'transparent';
          } else if (baseClass.includes('--outlined')) {
            finalStyles['--btn-bg'] = 'transparent';
            finalStyles['--btn-shadow'] = 'none';
            finalStyles['border-color'] = 'var(--btn-border-color, var(--color-border-neutral))';
          } else if (baseClass.includes('--tinted')) {
            finalStyles['--btn-bg'] = 'var(--btn-tint-bg, var(--color-tint-neutral))';
            finalStyles['--btn-shadow'] = 'none';
            finalStyles['border-color'] = 'transparent';
          }
        } else if (componentName === 'badge') {
          if (baseClass.includes('--primary')) {
            finalStyles['--badge-text-color'] = 'var(--color-text-primary)';
            finalStyles['--badge-border-color'] = 'var(--color-border-primary)';
            finalStyles['--badge-tint-bg'] = 'var(--color-tint-primary)';
            finalStyles['--badge-filled-bg'] = 'var(--color-bg-primary)';
            finalStyles['--badge-filled-color'] = 'var(--color-text-on-primary)';
          } else if (baseClass.includes('--accent')) {
            finalStyles['--badge-text-color'] = 'var(--color-text-accent)';
            finalStyles['--badge-border-color'] = 'var(--color-border-accent)';
            finalStyles['--badge-tint-bg'] = 'var(--color-tint-accent)';
            finalStyles['--badge-filled-bg'] = 'var(--color-bg-accent)';
            finalStyles['--badge-filled-color'] = 'var(--color-text-on-accent)';
          } else if (baseClass.includes('--success')) {
            finalStyles['--badge-text-color'] = 'var(--color-text-success)';
            finalStyles['--badge-border-color'] = 'var(--color-border-success)';
            finalStyles['--badge-tint-bg'] = 'var(--color-tint-success)';
            finalStyles['--badge-filled-bg'] = 'var(--color-bg-success)';
            finalStyles['--badge-filled-color'] = 'var(--color-text-on-success)';
          } else if (baseClass.includes('--warning')) {
            finalStyles['--badge-text-color'] = 'var(--color-text-warning)';
            finalStyles['--badge-border-color'] = 'var(--color-border-warning)';
            finalStyles['--badge-tint-bg'] = 'var(--color-tint-warning)';
            finalStyles['--badge-filled-bg'] = 'var(--color-bg-warning)';
            finalStyles['--badge-filled-color'] = 'var(--color-text-on-warning)';
          } else if (baseClass.includes('--danger')) {
            finalStyles['--badge-text-color'] = 'var(--color-text-danger)';
            finalStyles['--badge-border-color'] = 'var(--color-border-danger)';
            finalStyles['--badge-tint-bg'] = 'var(--color-tint-danger)';
            finalStyles['--badge-filled-bg'] = 'var(--color-bg-danger)';
            finalStyles['--badge-filled-color'] = 'var(--color-text-on-danger)';
          } else if (baseClass.includes('--filled')) {
            finalStyles['--badge-bg'] = 'var(--badge-filled-bg, var(--color-bg-primary))';
            finalStyles['--badge-color'] = 'var(--badge-filled-color, var(--color-text-inverse))';
            finalStyles['border-color'] = 'transparent';
          } else if (baseClass.includes('--outlined')) {
            finalStyles['--badge-bg'] = 'transparent';
            finalStyles['--badge-color'] = 'var(--badge-text-color, var(--color-text-base))';
            finalStyles['border-color'] = 'var(--badge-border-color, var(--color-border-neutral))';
          } else if (baseClass.includes('--tinted')) {
            finalStyles['--badge-bg'] = 'var(--badge-tint-bg, var(--color-tint-neutral))';
            finalStyles['--badge-color'] = 'var(--badge-text-color, var(--color-text-base))';
            finalStyles['border-color'] = 'transparent';
          }
        } else if (componentName === 'card') {
          if (baseClass.includes('--primary')) {
            finalStyles['--card-filled-bg'] = 'var(--color-bg-primary)';
            finalStyles['--card-filled-color'] = 'var(--color-text-on-primary)';
            finalStyles['--card-border-color'] = 'var(--color-base-sky-500)';
            finalStyles['--card-divider-color'] = 'var(--card-border-color)';
          } else if (baseClass.includes('--accent') || baseClass.includes('--lavender')) {
            finalStyles['--card-filled-bg'] = 'var(--color-bg-accent)';
            finalStyles['--card-filled-color'] = 'var(--color-text-on-accent)';
            finalStyles['--card-border-color'] = 'var(--color-base-lavender-400)';
            finalStyles['--card-divider-color'] = 'var(--card-border-color)';
          } else if (baseClass.includes('--inverse') || baseClass.includes('--cafe')) {
            finalStyles['--card-filled-bg'] = 'var(--color-bg-inverse)';
            finalStyles['--card-filled-color'] = 'var(--color-text-inverse)';
            finalStyles['--card-border-color'] = 'transparent';
            finalStyles['--card-divider-color'] = 'var(--color-border-muted)';
          } else if (baseClass.includes('--muted')) {
            finalStyles['--card-filled-bg'] = 'var(--color-bg-muted)';
            finalStyles['--card-filled-color'] = 'var(--color-text-base)';
            finalStyles['--card-border-color'] = 'var(--color-border-base)';
            finalStyles['--card-divider-color'] = 'var(--card-border-color)';
          } else if (baseClass.includes('--shadow-sm')) {
            finalStyles['--card-shadow'] = 'var(--shadow-base-sm)';
          } else if (baseClass.includes('--shadow-md')) {
            finalStyles['--card-shadow'] = 'var(--shadow-base-md)';
          } else if (baseClass.includes('--shadow-lg')) {
            finalStyles['--card-shadow'] = 'var(--shadow-base-lg)';
          } else if (baseClass.includes('--shadow-xl')) {
            finalStyles['--card-shadow'] = 'var(--shadow-base-xl)';
          } else if (baseClass.includes('--shadow-none')) {
            finalStyles['--card-shadow'] = 'none';
          } else if (baseClass.includes('--filled')) {
            finalStyles['--card-bg'] = 'var(--card-filled-bg, var(--color-bg-surface))';
            finalStyles['--card-color'] = 'var(--card-filled-color, var(--color-text-base))';
            finalStyles['border-color'] = 'transparent';
          } else if (baseClass.includes('--bordered')) {
            finalStyles['--card-bg'] = 'var(--color-bg-surface)';
            finalStyles['--card-color'] = 'var(--color-text-base)';
            finalStyles['border-color'] = 'var(--card-border-color)';
            finalStyles['--card-divider-color'] = 'var(--card-border-color)';
          } else if (baseClass.includes('--glass')) {
            finalStyles['--card-bg'] = 'var(--color-bg-glass)';
            finalStyles['--card-color'] = 'var(--color-text-base)';
            finalStyles['backdrop-filter'] = 'blur(var(--blur-base-md))';
            finalStyles['-webkit-backdrop-filter'] = 'blur(var(--blur-base-md))';
            finalStyles['border-color'] = 'var(--color-border-glass)';
            finalStyles['--card-divider-color'] = 'var(--color-border-glass)';
          }
        }
        for (const [prop, val] of Object.entries(processed.default)) {
          if ((componentName === 'btn' || componentName === 'badge' || componentName === 'card') && (baseClass.includes('--filled') || baseClass.includes('--bordered') || baseClass.includes('--outlined') || baseClass.includes('--inverse') || baseClass.includes('--cafe') || baseClass.includes('--glass') || baseClass.includes('--tinted') || baseClass.includes('--primary') || baseClass.includes('--lavender') || baseClass.includes('--muted') || baseClass.includes('--accent') || baseClass.includes('--success') || baseClass.includes('--warning') || baseClass.includes('--danger') || baseClass.includes('--shadow-'))) {
            continue; // 上の宣言を使用
          }
          const varSuffix = PROPERTY_VAR_MAP[prop];
          if (varSuffix && rootLocalVars[varSuffix]) {
            finalStyles[rootLocalVars[varSuffix]] = val;
          } else {
            finalStyles[prop] = val;
          }
        }
      } else {
        // Child Slot: 通常通り出力
        if (componentName === 'card') {
          if (slot === 'header' && processed.default['border-bottom']) {
            processed.default['border-bottom'] = `var(--spacing-base-px) solid var(--card-divider-color, var(--color-border-muted))`;
          } else if (slot === 'footer' && processed.default['border-top']) {
            processed.default['border-top'] = `var(--spacing-base-px) solid var(--card-divider-color, var(--color-border-muted))`;
          }
        }
        Object.assign(finalStyles, processed.default);
      }

      css += buildCssRule(selector, finalStyles, '  ');

      // レスポンシブスタイルの集約
      for (const [bp, styles] of Object.entries(processed.responsive)) {
        if (!responsiveMap[bp]) responsiveMap[bp] = {};
        if (!responsiveMap[bp][selector]) responsiveMap[bp][selector] = '';
        
        const responsiveFinal: Record<string, string> = {};
        if (isRoot) {
          for (const [prop, val] of Object.entries(styles)) {
            const varSuffix = PROPERTY_VAR_MAP[prop];
            if (varSuffix && rootLocalVars[varSuffix]) {
              responsiveFinal[rootLocalVars[varSuffix]] = val;
            } else {
              responsiveFinal[prop] = val;
            }
          }
        } else {
          Object.assign(responsiveFinal, styles);
        }
        
        responsiveMap[bp][selector] += buildCssRule(selector, responsiveFinal, '    ');
      }
    }

    // メディアクエリ出力
    for (const [bp, selectorsObj] of Object.entries(responsiveMap)) {
      if (BREAKPOINTS[bp as keyof typeof BREAKPOINTS]) {
        let bpCss = '';
        for (const [_, ruleStr] of Object.entries(selectorsObj)) {
          bpCss += ruleStr;
        }
        if (bpCss) {
          css += `  @media ${BREAKPOINTS[bp as keyof typeof BREAKPOINTS]} {\n${bpCss}  }\n`;
        }
      }
    }

    return css;
  }

  // --- Base ---
  if (data.base) {
    componentClassesCss += `  /* ${data.name || componentName} Base */\n`;
    componentClassesCss += processSlotMapWithInversion(data.base, `.${componentName}`, true);
  }

  // --- Modifiers ---
  if (data.modifiers) {
    componentClassesCss += `  /* ${data.name || componentName} Modifiers */\n`;
    for (const [modifier, slotMap] of Object.entries(data.modifiers)) {
      componentClassesCss += processSlotMapWithInversion(slotMap, `.${componentName}--${modifier.toLowerCase()}`, false);
    }
  }

  // --- Variants ---
  if (data.variants) {
    componentClassesCss += `  /* ${data.name || componentName} Variants */\n`;
    for (const [variant, slotMap] of Object.entries(data.variants)) {
      componentClassesCss += processSlotMapWithInversion(slotMap, `.${componentName}--${variant.toLowerCase()}`, false);
    }
  }

  // --- Contexts ---
  if (data.contexts) {
    componentClassesCss += `  /* ${data.name || componentName} Contexts */\n`;
    for (const [context, slotMap] of Object.entries(data.contexts)) {
      if (context === 'nested') {
        componentClassesCss += processSlotMapWithInversion(slotMap, `.${componentName} .${componentName}`, false);
      } else if (context.startsWith('&') || context.startsWith('.')) {
        const fullSelector = context.startsWith('&') ? context.replace(/&/g, `.${componentName}`) : context;
        componentClassesCss += processSlotMapWithInversion(slotMap, fullSelector, false);
      } else {
        componentClassesCss += processSlotMapWithInversion(slotMap, `.${context} .${componentName}`, false);
      }
    }
  }

  // --- States (擬似クラス & データ属性) ---
  if (data.states && Array.isArray(data.allowedStates)) {
    componentClassesCss += `  /* ${data.name || componentName} States */\n`;
    for (const [state, slotMap] of Object.entries(data.states)) {
      if (data.allowedStates.includes(state)) {
        if (state === 'hover') {
          const pseudo = `:hover:not(:disabled):not([aria-disabled="true"]):not([data-loading="true"])`;
          componentClassesCss += processSlotMapWithInversion(slotMap, `.${componentName}`, false, pseudo);
        } else if (state === 'active') {
          const pseudo = `:active:not(:disabled):not([aria-disabled="true"]):not([data-loading="true"])`;
          componentClassesCss += processSlotMapWithInversion(slotMap, `.${componentName}`, false, pseudo);
        } else if (state === 'focus' || state === 'focus-visible') {
          componentClassesCss += processSlotMapWithInversion(slotMap, `.${componentName}`, false, ':focus-visible');
        } else if (state === 'disabled') {
          componentClassesCss += processSlotMapWithInversion(slotMap, `.${componentName}`, false, ':disabled');
          componentClassesCss += processSlotMapWithInversion(slotMap, `.${componentName}`, false, '[disabled]');
          componentClassesCss += processSlotMapWithInversion(slotMap, `.${componentName}`, false, '[aria-disabled="true"]');
        } else if (state === 'loading') {
          componentClassesCss += processSlotMapWithInversion(slotMap, `.${componentName}`, false, '[data-loading="true"]');
        } else if (state === 'invalid') {
          componentClassesCss += processSlotMapWithInversion(slotMap, `.${componentName}`, false, '[data-invalid="true"]');
        } else if (state === 'interactive-hover') {
          componentClassesCss += processSlotMapWithInversion(slotMap, `.${componentName}[data-interactive="true"]`, false, ':hover');
        } else {
          componentClassesCss += processSlotMapWithInversion(slotMap, `.${componentName}`, false, `:${state}`);
        }
      }
    }
  }

  if (componentName === 'input') {
    componentClassesCss += `  /* Input Controls & Focus-within */\n`;
    componentClassesCss += `  .input__controls {\n    display: flex;\n    align-items: stretch;\n    width: 100%;\n    border-radius: var(--radius-element);\n    background-color: var(--color-bg-surface);\n    border: var(--spacing-base-px) solid var(--color-border-base);\n    transition: var(--transition-colors);\n    overflow: hidden;\n  }\n`;
    componentClassesCss += `  .input__controls:focus-within {\n    border-color: var(--color-border-focus);\n    outline: var(--spacing-base-2px) solid var(--color-border-focus);\n    outline-offset: var(--spacing-base-px);\n  }\n`;
    componentClassesCss += `  .input__controls:has(.input__field:disabled) {\n    opacity: var(--opacity-disabled);\n    filter: grayscale(0.8);\n    pointer-events: none;\n  }\n`;
    componentClassesCss += `  .input__field {\n    border: none;\n    background: transparent;\n    outline: none;\n    flex: 1 1 auto;\n    min-width: 0;\n    width: 100%;\n    font-family: inherit;\n    color: var(--color-text-base);\n    box-sizing: border-box;\n  }\n`;
    componentClassesCss += `  .input__addon.btn,\n  .input__addon {\n    display: inline-flex;\n    align-items: center;\n    justify-content: center;\n    border: none;\n    background: transparent;\n    box-shadow: none;\n    padding: 0 var(--spacing-base-3);\n    color: var(--color-text-muted);\n    height: auto;\n    min-height: 100%;\n    cursor: pointer;\n    transition: var(--transition-colors);\n    border-radius: 0;\n  }\n`;
    componentClassesCss += `  .input__addon.btn:hover,\n  .input__addon:hover {\n    color: var(--color-text-base);\n    background: transparent;\n  }\n`;
    componentClassesCss += `  .input__addon.btn:focus-visible {\n    outline: none;\n  }\n`;
    componentClassesCss += `  .input[data-invalid="true"] .input__controls {\n    border-color: var(--color-border-danger);\n    outline: var(--spacing-base-2px) solid var(--color-border-danger);\n    outline-offset: var(--spacing-base-px);\n  }\n`;
    componentClassesCss += `  .input:has(input.input__field[readonly], textarea.input__field[readonly]) .input__controls {\n    background-color: var(--color-bg-muted);\n  }\n`;
    componentClassesCss += `  select.input__field {\n    appearance: none;\n    -webkit-appearance: none;\n    -moz-appearance: none;\n    cursor: pointer;\n  }\n`;
    componentClassesCss += `  .input__controls:has(select.input__field) .input__addon {\n    pointer-events: none;\n  }\n`;
    componentClassesCss += `  /* Input Choice (Checkbox & Radio) */\n`;
    componentClassesCss += `  .input__choice-group {\n    display: flex;\n    flex-direction: column;\n    gap: var(--spacing-base-2);\n  }\n`;
    componentClassesCss += `  .input__choice-group--inline {\n    flex-direction: row;\n    flex-wrap: wrap;\n    gap: var(--spacing-base-4);\n  }\n`;
    componentClassesCss += `  .input__choice {\n    display: inline-flex;\n    align-items: center;\n    gap: var(--spacing-base-2);\n    cursor: pointer;\n    font-size: var(--font-size-base);\n    color: var(--color-text-base);\n    user-select: none;\n  }\n`;
    componentClassesCss += `  .input__choice:has(:disabled) {\n    cursor: not-allowed;\n    opacity: var(--opacity-disabled);\n    filter: grayscale(0.8);\n    pointer-events: none;\n  }\n`;
    componentClassesCss += `  .input__choice input[type="checkbox"],\n  .input__choice input[type="radio"] {\n    appearance: none;\n    -webkit-appearance: none;\n    width: 1.25rem;\n    height: 1.25rem;\n    margin: 0;\n    background-color: var(--color-bg-surface);\n    border: var(--spacing-base-px) solid var(--color-border-base);\n    cursor: pointer;\n    display: inline-grid;\n    place-content: center;\n    flex-shrink: 0;\n    transition: background-color var(--duration-fast), border-color var(--duration-fast);\n  }\n`;
    componentClassesCss += `  .input__choice input[type="checkbox"] {\n    border-radius: var(--radius-xs, 4px);\n  }\n`;
    componentClassesCss += `  .input__choice input[type="radio"] {\n    border-radius: 50%;\n  }\n`;
    componentClassesCss += `  .input__choice input[type="checkbox"]:hover:not(:disabled),\n  .input__choice input[type="radio"]:hover:not(:disabled) {\n    border-color: var(--color-border-focus);\n  }\n`;
    componentClassesCss += `  .input__choice input[type="checkbox"]:focus-visible,\n  .input__choice input[type="radio"]:focus-visible {\n    outline: var(--spacing-base-2px) solid var(--color-border-focus);\n    outline-offset: var(--spacing-base-2px);\n  }\n`;
    componentClassesCss += `  .input__choice input[type="checkbox"]:checked {\n    background-color: var(--color-bg-primary);\n    border-color: var(--color-bg-primary);\n    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='white' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='20 6 9 17 4 12'/%3E%3C/svg%3E");\n    background-size: 70% 70%;\n    background-position: center;\n    background-repeat: no-repeat;\n  }\n`;
    componentClassesCss += `  .input__choice input[type="radio"]:checked {\n    background-color: var(--color-bg-primary);\n    border-color: var(--color-bg-primary);\n    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='white'%3E%3Ccircle cx='12' cy='12' r='5'/%3E%3C/svg%3E");\n    background-size: 100% 100%;\n    background-position: center;\n    background-repeat: no-repeat;\n  }\n`;
    componentClassesCss += `  .input__choice input[type="checkbox"]:disabled,\n  .input__choice input[type="radio"]:disabled {\n    opacity: var(--opacity-disabled);\n    filter: grayscale(0.8);\n    cursor: not-allowed;\n    pointer-events: none;\n  }\n`;
  }

  componentClassesCss += `\n`;
}

componentClassesCss += `}\n\n`;
finalCss += componentClassesCss;

// ==========================================
// 5. ユーティリティクラスの生成 (@layer utilities)
// ==========================================
function generateUtilityClasses(primitiveDict: Record<string, string>, semanticDict: Record<string, string>, mixinDict: Record<string, any>) {
  let css = `@layer utilities {\n`;
  const addedClasses = new Set<string>();

  const addClass = (className: string, prop: string, value: string) => {
    if (addedClasses.has(className)) return;
    css += `  .${className} { ${prop}: ${value}; }\n`;
    addedClasses.add(className);
  };

  // Typography Mixins (.typography-display-sm, .typography-body-sm, etc.)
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
    
    // Sizing Utilities
    if (key.startsWith('size-char-')) {
      const charCount = key.replace('size-char-', '');
      addClass(`width-${charCount}ch`, 'width', varValue);
    }
    else if (key.startsWith('size-lines-')) {
      const lineCount = key.replace('size-lines-', '');
      addClass(`height-${lineCount}lh`, 'height', varValue);
    }
    else if (key === 'size-proportion-full') {
      addClass('width-full', 'width', varValue);
    }
    else if (key === 'size-proportion-half') {
      addClass('width-half', 'width', varValue);
    }

    // Semantic Colors (color-bg-base -> .bg-base)
    else if (key.startsWith('color-bg-')) {
      addClass(key.replace('color-', ''), 'background-color', varValue);
    }
    else if (key.startsWith('color-text-')) {
      addClass(key.replace('color-', ''), 'color', varValue);
    }
    else if (key.startsWith('color-border-')) {
      addClass(key.replace('color-', ''), 'border-color', varValue);
    }
    
    // Primitive Colors (color-milk-500 -> .bg-milk-500, .text-milk-500)
    else if (key.startsWith('color-') && !key.startsWith('color-state-')) {
      const colorName = key.replace('color-', '');
      addClass(`bg-${colorName}`, 'background-color', varValue);
      addClass(`text-${colorName}`, 'color', varValue);
    }
    
    // Typography
    else if (key.startsWith('font-size-')) {
      const sizeName = key.replace('font-size-', '');
      addClass(`text-${sizeName}`, 'font-size', varValue);
    }
    else if (key.startsWith('font-weight-')) {
      const weightName = key.replace('font-weight-', '');
      addClass(`font-${weightName}`, 'font-weight', varValue);
    }
    else if (key.startsWith('font-lineHeight-')) {
      const lhName = key.replace('font-lineHeight-', '');
      addClass(`leading-${lhName}`, 'line-height', varValue);
    }
    else if (key.startsWith('font-family-')) {
      const famName = key.replace('font-family-', '');
      addClass(`font-${famName}`, 'font-family', varValue);
    }
    
    // Shape & Elevation
    else if (key.startsWith('borderRadius-base-')) {
      const radiusName = key.replace('borderRadius-base-', '');
      addClass(`rounded-${radiusName}`, 'border-radius', varValue);
    }
    else if (key.startsWith('shadow-base-')) {
      const shadowName = key.replace('shadow-base-', '');
      addClass(`shadow-${shadowName}`, 'box-shadow', varValue);
    }
    else if (key.startsWith('blur-base-')) {
      const blurName = key.replace('blur-base-', '');
      addClass(`blur-${blurName}`, 'backdrop-filter', `blur(${varValue})`);
      addClass(`blur-${blurName}`, '-webkit-backdrop-filter', `blur(${varValue})`);
    }
    
    // Z-index
    else if (key.startsWith('zIndex-base-')) {
      const zName = key.replace('zIndex-base-', '');
      addClass(`z-${zName}`, 'z-index', varValue);
    }
  }

  css += `}\n`;
  return css;
}

finalCss += generateUtilityClasses(flatPrimitive, resolvedSemanticLight, mixins);

// 4.9. アサーションチェック（[object Object] の混入防止）
if (finalCss.includes('[object Object]')) {
  console.error('❌ [Build Error] Generated CSS contains unresolved "[object Object]". Check component tokens and transpile logic.');
  process.exit(1);
}

// 5. CSS出力
fs.writeFileSync(OUTPUT_CSS_FILE, finalCss, 'utf8');
console.log(`✅ CSS generated at: ${OUTPUT_CSS_FILE}`);

// 古い tokens.css が残っていれば削除
const oldTokensCss = path.join(GUIDELINE_DIR, 'tokens.css');
if (oldTokensCss !== OUTPUT_CSS_FILE && fs.existsSync(oldTokensCss)) {
  fs.unlinkSync(oldTokensCss);
}

// 6. カタログデータ (catalog.json) の自動生成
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
  components
};
const catalogJsonStr = JSON.stringify(catalogData, null, 2);
if (catalogJsonStr.includes('[object Object]')) {
  console.error('❌ [Build Error] Generated catalog.json contains unresolved "[object Object]".');
  process.exit(1);
}
fs.writeFileSync(CATALOG_JSON_FILE, catalogJsonStr, 'utf8');
console.log(`✅ Catalog JSON generated at: ${CATALOG_JSON_FILE}`);

// 7. index.html のスタイルシート読み込みリンクを自動同期
try {
  if (fs.existsSync(INDEX_HTML_FILE)) {
    let html = fs.readFileSync(INDEX_HTML_FILE, 'utf8');
    html = html.replace(/<link\s+rel="stylesheet"\s+href="[^"]+\.css">/i, `<link rel="stylesheet" href="${brandSlug}.css">`);
    fs.writeFileSync(INDEX_HTML_FILE, html, 'utf8');
    console.log(`✅ Updated index.html stylesheet link to: ${brandSlug}.css`);
  }
} catch (e) {
  console.warn('⚠️ Could not update index.html link:', e);
}
