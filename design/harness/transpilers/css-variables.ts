import * as fs from 'fs';
import * as path from 'path';

console.log('⚙️ Starting CSS Variables Transpilation (Multi-Mode with Advanced Component Schema)...');

const CONTRACTS_DIR = path.resolve(__dirname, '../../contracts');
const OUTPUT_FILE = path.resolve(__dirname, '../../guideline/tokens.css');

// JSONの読み込み
const primitive = JSON.parse(fs.readFileSync(path.join(CONTRACTS_DIR, 'tokens/primitive.json'), 'utf8'));
const semanticLight = JSON.parse(fs.readFileSync(path.join(CONTRACTS_DIR, 'tokens/semantic-light.json'), 'utf8'));
const semanticDark = JSON.parse(fs.readFileSync(path.join(CONTRACTS_DIR, 'tokens/semantic-dark.json'), 'utf8'));
const semanticTypography = JSON.parse(fs.readFileSync(path.join(CONTRACTS_DIR, 'tokens/semantic-typography.json'), 'utf8'));
let semanticMaterial = {};
try {
  semanticMaterial = JSON.parse(fs.readFileSync(path.join(CONTRACTS_DIR, 'tokens/semantic-material.json'), 'utf8'));
} catch (e) {
  // Ignore if not exists yet
}
let semanticLayout = {};
try {
  semanticLayout = JSON.parse(fs.readFileSync(path.join(CONTRACTS_DIR, 'tokens/semantic-layout.json'), 'utf8'));
} catch (e) {
  // Ignore if not exists yet
}

// コンポーネントの動的読み込み
const componentsDir = path.join(CONTRACTS_DIR, 'components');
const componentFiles = fs.readdirSync(componentsDir).filter(file => file.endsWith('.json'));
const components: Record<string, any> = {};
for (const file of componentFiles) {
  const componentName = path.basename(file, '.json');
  components[componentName] = JSON.parse(fs.readFileSync(path.join(componentsDir, file), 'utf8'));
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
          finalValue = `${finalValue.offsetX} ${finalValue.offsetY} ${finalValue.blur} ${finalValue.spread} ${finalValue.color}`;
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
  const match = value.match(/^\{(.+)\}$/);
  if (match) {
    const aliasKey = match[1].replace(/\./g, '-');
    if (dictionary[aliasKey] !== undefined) {
      return resolveAlias(dictionary[aliasKey], dictionary);
    }
  }
  return value;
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
function generateCssBlock(selector: string, dicts: Record<string, string>[]) {
  let css = `${selector} {\n`;
  for (const dict of dicts) {
    for (const key in dict) {
      css += `  --${key}: ${dict[key]};\n`;
    }
  }
  css += `}\n\n`;
  return css;
}

let finalCss = `/* Auto-generated by Design Harness. DO NOT EDIT. */\n\n`;

// Primitive & Semantic (テーマ共通・個別)
finalCss += generateCssBlock(':root', [flatPrimitive]);
finalCss += generateCssBlock(':root, [data-theme="light"]', [resolvedSemanticLight]);
finalCss += generateCssBlock('[data-theme="dark"]', [resolvedSemanticDark]);

// ==========================================
// 4. 新しいコンポーネントクラスの生成 (Advanced Schema)
// ==========================================

const BREAKPOINTS = {
  mobile: '(max-width: 768px)'
};

function processStyleMap(styleMap: any) {
  const result: Record<string, Record<string, string>> = { default: {} };
  
  let targetMap = { ...styleMap };
  // Mixin展開
  if (targetMap.$mixin) {
    const mixinName = targetMap.$mixin.replace(/^\{|\}$/g, '').replace(/\./g, '-');
    const mixinStyles = mixins[mixinName] || {};
    delete targetMap.$mixin;
    targetMap = { ...mixinStyles, ...targetMap };
  }

  function resolveTokenValue(token: any, cssProp: string) {
    if (token.$type === 'layout' && typeof token.$value === 'object') {
      const layoutObj = token.$value;
      if (cssProp === 'grid-template-columns' && layoutObj.strategy === 'auto-fill') {
        return `repeat(auto-fill, minmax(${resolveAliasForClass(layoutObj.minWidth)}, 1fr))`;
      }
    }
    return resolveAliasForClass(token.$value);
  }

  for (const [prop, val] of Object.entries(targetMap)) {
    const cssProp = toKebabCase(prop);
    if (val && typeof val === 'object') {
      if ('$value' in val) {
        result.default[cssProp] = resolveTokenValue(val, cssProp);
      } else {
        // Responsive variants
        for (const [bp, bpVal] of Object.entries(val as any)) {
          if (!result[bp]) result[bp] = {};
          if (bpVal && typeof bpVal === 'object' && '$value' in bpVal) {
            result[bp][cssProp] = resolveTokenValue(bpVal, cssProp);
          }
        }
      }
    } else if (typeof val === 'string') {
      // { $value } でラップされていないプレーン文字列の場合もフォールバック対応
      result.default[cssProp] = resolveAliasForClass(val);
    }
  }
  return result;
}

function buildCssRule(selector: string, styles: Record<string, string>) {
  if (Object.keys(styles).length === 0) return '';
  let css = `${selector} {\n`;
  for (const [prop, val] of Object.entries(styles)) {
    css += `  ${prop}: ${val};\n`;
  }
  css += `}\n`;
  return css;
}

let componentClassesCss = `/* Component Classes */\n\n`;

for (const [name, data] of Object.entries(components)) {
  const componentName = name.toLowerCase();
  // slots[0] をルート要素とする（定義がない場合は 'container' やコンポーネント名自身）
  const rootSlot = data.slots && data.slots.length > 0 ? data.slots[0] : 'container';
  
  function getSelector(baseClass: string, slot: string, pseudo = '') {
    const slotPart = slot === rootSlot ? '' : `__${slot}`;
    return `${baseClass}${slotPart}${pseudo}`;
  }

  function processSlotMap(slotMap: any, baseClass: string, pseudo = '') {
    let css = '';
    const responsiveStyles: Record<string, string> = {};

    for (const [slot, styleMap] of Object.entries(slotMap)) {
      const processed = processStyleMap(styleMap);
      const selector = getSelector(baseClass, slot, pseudo);
      
      // Default styles
      css += buildCssRule(selector, processed.default);
      
      // Responsive styles collection
      for (const [bp, styles] of Object.entries(processed)) {
        if (bp !== 'default') {
          if (!responsiveStyles[bp]) responsiveStyles[bp] = '';
          responsiveStyles[bp] += buildCssRule(selector, styles);
        }
      }
    }
    
    // Append responsive styles wrapped in media queries
    for (const [bp, stylesStr] of Object.entries(responsiveStyles)) {
      if (stylesStr && BREAKPOINTS[bp as keyof typeof BREAKPOINTS]) {
        css += `@media ${BREAKPOINTS[bp as keyof typeof BREAKPOINTS]} {\n${stylesStr.replace(/^/gm, '  ')}}\n`;
      }
    }
    return css;
  }

  // --- Base ---
  if (data.base) {
    componentClassesCss += `/* ${data.name || name} Base */\n`;
    componentClassesCss += processSlotMap(data.base, `.${componentName}`);
  }

  // --- Variants (1st Level BEM) ---
  if (data.variants) {
    componentClassesCss += `/* ${data.name || name} Variants */\n`;
    for (const [variant, slotMap] of Object.entries(data.variants)) {
      componentClassesCss += processSlotMap(slotMap, `.${componentName}--${variant.toLowerCase()}`);
    }
  }

  // --- Modifiers (._modifier) ---
  if (data.modifiers) {
    componentClassesCss += `/* ${data.name || name} Modifiers */\n`;
    for (const [modifier, slotMap] of Object.entries(data.modifiers)) {
      componentClassesCss += processSlotMap(slotMap, `._${modifier.toLowerCase()}`);
    }
  }
  
  // --- Contexts (Nested etc.) ---
  if (data.contexts) {
    componentClassesCss += `/* ${data.name || name} Contexts */\n`;
    for (const [context, slotMap] of Object.entries(data.contexts)) {
      if (context === 'nested') {
        componentClassesCss += processSlotMap(slotMap, `.${componentName} .${componentName}`);
      } else {
        componentClassesCss += processSlotMap(slotMap, `.${context} .${componentName}`);
      }
    }
  }

  // --- States ---
  if (data.states && Array.isArray(data.allowedStates)) {
    componentClassesCss += `/* ${data.name || name} States */\n`;
    for (const [state, slotMap] of Object.entries(data.states)) {
      if (data.allowedStates.includes(state)) {
        const pseudo = state.startsWith(':') || state.startsWith('[') ? state : `:${state}`;
        componentClassesCss += processSlotMap(slotMap, `.${componentName}`, pseudo);
      }
    }
  }

  componentClassesCss += `\n`;
}

finalCss += componentClassesCss;

// 4.5. ユーティリティクラスの生成 (Foundation Utilities)
function generateUtilityClasses(primitiveDict: Record<string, string>, semanticDict: Record<string, string>) {
  let css = `/* Foundation Utility Classes */\n\n`;
  const addedClasses = new Set<string>();

  const addClass = (className: string, prop: string, value: string) => {
    if (addedClasses.has(className)) return;
    css += `.${className} { ${prop}: ${value}; }\n`;
    addedClasses.add(className);
  };

  const allKeys = [...Object.keys(primitiveDict), ...Object.keys(semanticDict)];

  for (const key of allKeys) {
    const varValue = `var(--${key})`;
    
    // Semantic Colors (color-bg-base -> .bg-base)
    if (key.startsWith('color-bg-')) {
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

  css += `\n`;
  return css;
}

finalCss += generateUtilityClasses(flatPrimitive, resolvedSemanticLight);

// 5. 出力
fs.writeFileSync(OUTPUT_FILE, finalCss, 'utf8');
console.log(`✅ CSS Variables generated at: ${OUTPUT_FILE}`);
