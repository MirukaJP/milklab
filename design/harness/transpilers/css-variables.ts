import * as fs from 'fs';
import * as path from 'path';

console.log('⚙️ Starting CSS Variables Transpilation (Multi-Mode with Advanced Component Schema)...');

const CONTRACTS_DIR = path.resolve(__dirname, '../../contracts');
const GUIDELINE_DIR = path.resolve(__dirname, '../../guideline');

// 0. brand.md からブランドメタデータをパース
function parseBrandMetadata(brandPath: string): { name: string; title: string; version: string } {
  const defaultMeta = { name: 'milklab', title: 'Milky Glass', version: '1.0.0' };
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
        } else if (val.$type === 'color' && typeof finalValue === 'object' && 'color' in finalValue && 'alpha' in finalValue) {
          finalValue = `color-mix(in srgb, ${finalValue.color} ${getAlphaPercent(finalValue.alpha)}, transparent)`;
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

  function resolveTokenProperties(token: any, cssProp: string): Record<string, string> {
    const props: Record<string, string> = {};
    if (token.$type === 'layout' && typeof token.$value === 'object') {
      const layoutObj = token.$value;
      // Grid auto-fill strategy
      if (layoutObj.strategy === 'auto-fill' && layoutObj.minWidth) {
        props['grid-template-columns'] = `repeat(auto-fill, minmax(${resolveAliasForClass(layoutObj.minWidth)}, 1fr))`;
        if (!props['display']) props['display'] = 'grid';
      }
      // Stack / Flex layout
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
            props[cssProp] = `${resolveAliasForClass(obj.offsetX)} ${resolveAliasForClass(obj.offsetY)} ${resolveAliasForClass(obj.blur || '0')} ${resolveAliasForClass(obj.spread || '0')} ${resolveAliasForClass(obj.color)}`;
            return props;
         }
      }
      if (token.$type === 'color' && 'color' in token.$value && 'alpha' in token.$value) {
         props[cssProp] = `color-mix(in srgb, ${resolveAliasForClass(token.$value.color)} ${getAlphaPercent(token.$value.alpha)}, transparent)`;
         return props;
      }
    }

    props[cssProp] = resolveAliasForClass(token.$value);
    return props;
  }

  for (const [prop, val] of Object.entries(targetMap)) {
    const cssProp = toKebabCase(prop);
    if (val && typeof val === 'object') {
      if ('$value' in val) {
        Object.assign(result.default, resolveTokenProperties(val, cssProp));
      } else {
        // Responsive variants
        for (const [bp, bpVal] of Object.entries(val as any)) {
          if (!result[bp]) result[bp] = {};
          if (bpVal && typeof bpVal === 'object' && '$value' in bpVal) {
            Object.assign(result[bp], resolveTokenProperties(bpVal, cssProp));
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

  // --- Modifiers (BEM & Utility) ---
  if (data.modifiers) {
    componentClassesCss += `/* ${data.name || name} Modifiers */\n`;
    for (const [modifier, slotMap] of Object.entries(data.modifiers)) {
      componentClassesCss += processSlotMap(slotMap, `.${componentName}--${modifier.toLowerCase()}`);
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
        let pseudo = `:${state}`;
        if (state === 'focus') pseudo = ':focus-within';
        else if (state === 'disabled') pseudo = '[disabled]';
        else if (state === 'invalid') pseudo = '[data-invalid="true"]';
        
        componentClassesCss += processSlotMap(slotMap, `.${componentName}`, pseudo);
      }
    }
  }

  componentClassesCss += `\n`;
}

finalCss += componentClassesCss;

// 4.5. ユーティリティクラスの生成 (Foundation & Sizing & Typography Utilities)
function generateUtilityClasses(primitiveDict: Record<string, string>, semanticDict: Record<string, string>, mixinDict: Record<string, any>) {
  let css = `/* Foundation Utility Classes */\n\n`;
  const addedClasses = new Set<string>();

  const addClass = (className: string, prop: string, value: string) => {
    if (addedClasses.has(className)) return;
    css += `.${className} { ${prop}: ${value}; }\n`;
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
        ruleBody += `  ${cssProp}: ${resolvedVal};\n`;
      }
      if (ruleBody) {
        css += `.${className} {\n${ruleBody}}\n`;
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

  css += `\n`;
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
