import * as fs from 'fs';
import * as path from 'path';

export const ROOT_DIR = path.resolve(__dirname, '../../../');
export const CONTRACTS_DIR = path.resolve(ROOT_DIR, 'design/contracts');
export const GUIDELINE_DIR = path.resolve(ROOT_DIR, 'design/guideline');
export const PRIMITIVES_DIR = path.join(CONTRACTS_DIR, 'primitives');
export const FOUNDATIONS_DIR = path.join(CONTRACTS_DIR, 'foundations');
export const LAYOUTS_DIR = path.join(CONTRACTS_DIR, 'layouts');
export const COMPONENTS_DIR = path.join(CONTRACTS_DIR, 'components');
export const LEGACY_TOKENS_DIR = path.join(CONTRACTS_DIR, 'tokens');

export interface LoadedContracts {
  rules: Record<string, any>;
  primitive: Record<string, any>;
  semanticLight: Record<string, any>;
  semanticDark: Record<string, any>;
  semanticTypography: Record<string, any>;
  semanticMaterial: Record<string, any>;
  semanticLayout: Record<string, any>;
  foundations: {
    colorLight: Record<string, any>;
    colorDark: Record<string, any>;
    typography: Record<string, any>;
    shape: Record<string, any>;
    elevation: Record<string, any>;
    zIndex: Record<string, any>;
    material: Record<string, any>;
    interaction: {
      opacity: Record<string, any>;
      focusRing: Record<string, any>;
    };
    motion: Record<string, any>;
  };
  layoutPrimitives: Record<string, any>;
  layoutComponents: Record<string, any>;
  uiComponents: Record<string, any>;
  allComponents: Record<string, any>;
}

export function loadJsonSafe<T = Record<string, any>>(filePath: string, fallback: T = {} as T): T {
  if (!fs.existsSync(filePath)) return fallback;
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8')) as T;
  } catch {
    return fallback;
  }
}

export function loadTokensFromDir(dir: string): Record<string, any> {
  const result: Record<string, any> = {};
  if (!fs.existsSync(dir)) return result;
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.json')).sort()) {
    const data = loadJsonSafe<Record<string, any>>(path.join(dir, f), {});
    for (const k of Object.keys(data)) {
      if (k.startsWith('$')) continue;
      result[k] = { ...result[k], ...data[k] };
    }
  }
  return result;
}

export function loadContractsFromDir(dir: string): Record<string, any> {
  const result: Record<string, any> = {};
  if (!fs.existsSync(dir)) return result;
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.json')).sort()) {
    result[path.basename(f, '.json')] = loadJsonSafe(path.join(dir, f), {});
  }
  return result;
}

export function listContractDirs(): string[] {
  return [
    COMPONENTS_DIR,
    path.join(LAYOUTS_DIR, 'primitives'),
    path.join(LAYOUTS_DIR, 'macro'),
    path.join(LAYOUTS_DIR, 'micro')
  ].filter((d) => fs.existsSync(d));
}

export function loadAllContracts(): LoadedContracts {
  const rules = loadJsonSafe(path.join(CONTRACTS_DIR, 'rules.json'), {});

  let primitive: Record<string, any> = {};
  if (fs.existsSync(PRIMITIVES_DIR) && fs.readdirSync(PRIMITIVES_DIR).some((f) => f.endsWith('.json'))) {
    primitive = loadTokensFromDir(PRIMITIVES_DIR);
  } else {
    primitive = loadJsonSafe(path.join(LEGACY_TOKENS_DIR, 'primitive.json'), {});
  }

  let semanticLight: Record<string, any> = {};
  let semanticDark: Record<string, any> = {};
  let semanticTypography: Record<string, any> = {};
  let semanticMaterial: Record<string, any> = {};
  let foundationShape: Record<string, any> = {};
  let foundationElevation: Record<string, any> = {};
  let foundationInteraction: Record<string, any> = {};
  let foundationMotion: Record<string, any> = {};

  if (fs.existsSync(FOUNDATIONS_DIR)) {
    const lightColor = loadJsonSafe<Record<string, any>>(path.join(FOUNDATIONS_DIR, 'color-light.json'), {});
    const darkColor = loadJsonSafe<Record<string, any>>(path.join(FOUNDATIONS_DIR, 'color-dark.json'), {});
    foundationShape = loadJsonSafe(path.join(FOUNDATIONS_DIR, 'shape.json'), {});
    foundationElevation = loadJsonSafe(path.join(FOUNDATIONS_DIR, 'elevation.json'), {});
    foundationInteraction = loadJsonSafe(path.join(FOUNDATIONS_DIR, 'interaction.json'), {});
    foundationMotion = loadJsonSafe(path.join(FOUNDATIONS_DIR, 'motion.json'), {});
    semanticTypography = loadJsonSafe(path.join(FOUNDATIONS_DIR, 'typography.json'), {});
    semanticMaterial = loadJsonSafe(path.join(FOUNDATIONS_DIR, 'material.json'), {});

    const sharedFoundations = {
      radius: foundationShape.radius || {},
      elevation: foundationElevation.elevation || {},
      zIndex: foundationElevation.zIndex || {},
      opacity: foundationInteraction.opacity || {},
      focusRing: foundationInteraction.focusRing || foundationElevation.focusRing || {},
      transition: foundationMotion.transition || {}
    };

    semanticLight = { color: lightColor.color || {}, ...sharedFoundations };
    semanticDark = { color: darkColor.color || {}, ...sharedFoundations };
  } else {
    semanticLight = loadJsonSafe(path.join(LEGACY_TOKENS_DIR, 'semantic-light.json'), {});
    semanticDark = loadJsonSafe(path.join(LEGACY_TOKENS_DIR, 'semantic-dark.json'), {});
    semanticTypography = loadJsonSafe(path.join(LEGACY_TOKENS_DIR, 'semantic-typography.json'), {});
    semanticMaterial = loadJsonSafe(path.join(LEGACY_TOKENS_DIR, 'semantic-material.json'), {});
  }

  const semanticLayout = fs.existsSync(path.join(LAYOUTS_DIR, 'tokens.json'))
    ? loadJsonSafe(path.join(LAYOUTS_DIR, 'tokens.json'), {})
    : loadJsonSafe(path.join(LEGACY_TOKENS_DIR, 'semantic-layout.json'), {});

  const uiComponents = loadContractsFromDir(COMPONENTS_DIR);
  const layoutPrimitives = loadContractsFromDir(path.join(LAYOUTS_DIR, 'primitives'));
  const macroLayouts = loadContractsFromDir(path.join(LAYOUTS_DIR, 'macro'));
  const microLayouts = loadContractsFromDir(path.join(LAYOUTS_DIR, 'micro'));

  const layoutComponents = { ...layoutPrimitives, ...macroLayouts, ...microLayouts };
  const allComponents = { ...layoutComponents, ...uiComponents };

  return {
    rules,
    primitive,
    semanticLight,
    semanticDark,
    semanticTypography,
    semanticMaterial,
    semanticLayout,
    foundations: {
      colorLight: semanticLight.color || {},
      colorDark: semanticDark.color || {},
      typography: semanticTypography.typography || {},
      shape: foundationShape.radius || semanticLight.radius || {},
      elevation: foundationElevation.elevation || semanticLight.elevation || {},
      zIndex: foundationElevation.zIndex || semanticLight.zIndex || {},
      material: semanticMaterial.material || {},
      interaction: {
        opacity: foundationInteraction.opacity || semanticLight.opacity || {},
        focusRing: foundationInteraction.focusRing || semanticLight.focusRing || {}
      },
      motion: foundationMotion.transition || semanticLight.transition || {}
    },
    layoutPrimitives,
    layoutComponents,
    uiComponents,
    allComponents
  };
}

export function resolveAlphaValue(alphaVal: any, primitiveAlpha?: Record<string, any>): number {
  if (typeof alphaVal === 'number') return alphaVal;
  if (typeof alphaVal === 'string') {
    const match = alphaVal.match(/^\{(.+)\}$/);
    if (match) {
      const parts = match[1].split('.');
      if (parts[0] === 'alpha' && primitiveAlpha && primitiveAlpha[parts[1]]) {
        return primitiveAlpha[parts[1]].$value ?? 1;
      }
    }
    const num = parseFloat(alphaVal);
    if (!isNaN(num)) return num;
  }
  return 1;
}

export function getAlphaPercent(alphaVal: any, primitiveAlpha?: Record<string, any>): string {
  if (typeof alphaVal === 'number') return `${Math.round(alphaVal * 100)}%`;
  if (typeof alphaVal === 'string') {
    const match = alphaVal.match(/^\{(.+)\}$/);
    if (match) {
      const parts = match[1].split('.');
      if (parts[0] === 'alpha' && primitiveAlpha && primitiveAlpha[parts[1]]) {
        const num = primitiveAlpha[parts[1]].$value;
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

export function formatFluidValue(val: any): string {
  if (typeof val === 'object' && val !== null && val.min && val.max && val.rate) {
    if (val.base) {
      return `clamp(${val.min}, calc(${val.base} + ${val.rate}), ${val.max})`;
    }
    return `clamp(${val.min}, ${val.rate}, ${val.max})`;
  }
  return '';
}

export function flattenTokens(
  obj: any,
  primitiveAlpha?: Record<string, any>,
  prefix = ''
): Record<string, string> {
  const result: Record<string, string> = {};
  if (!obj || typeof obj !== 'object') return result;

  for (const key in obj) {
    if (Object.prototype.hasOwnProperty.call(obj, key) && !key.startsWith('$')) {
      const val = obj[key];
      const newKey = prefix ? `${prefix}-${key}` : key;
      if (val && typeof val === 'object' && '$value' in val) {
        let finalValue = val.$value;
        if (val.$type === 'shadow' && typeof finalValue === 'object') {
          let shadowColor = finalValue.color;
          if (typeof shadowColor === 'object' && shadowColor !== null && 'color' in shadowColor && 'alpha' in shadowColor) {
            shadowColor = `color-mix(in srgb, ${shadowColor.color} ${getAlphaPercent(shadowColor.alpha, primitiveAlpha)}, transparent)`;
          }
          finalValue = `${finalValue.offsetX} ${finalValue.offsetY} ${finalValue.blur} ${finalValue.spread} ${shadowColor}`;
        } else if (val.$type === 'color' && typeof finalValue === 'object' && 'color' in finalValue && 'alpha' in finalValue) {
          finalValue = `color-mix(in srgb, ${finalValue.color} ${getAlphaPercent(finalValue.alpha, primitiveAlpha)}, transparent)`;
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
        Object.assign(result, flattenTokens(val, primitiveAlpha, newKey));
      }
    }
  }
  return result;
}

export function flattenMixins(obj: any, prefix = ''): Record<string, any> {
  const result: Record<string, any> = {};
  if (!obj || typeof obj !== 'object') return result;

  for (const key in obj) {
    if (Object.prototype.hasOwnProperty.call(obj, key) && !key.startsWith('$')) {
      const val = obj[key];
      const newKey = prefix ? `${prefix}-${key}` : key;
      const isTypographyOld = val && typeof val === 'object' && ('fontSize' in val || 'fontWeight' in val || 'lineHeight' in val);
      const isMixin = val && typeof val === 'object' && val.$type === 'mixin';

      if (isMixin || isTypographyOld) {
        const mixinStyleMap: Record<string, any> = {};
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

export function collectTokenKeys(node: any, definedKeys: Set<string>, prefix = ''): void {
  if (typeof node !== 'object' || node === null) return;

  const isTypographyComposite = 'fontSize' in node || 'fontWeight' in node || 'lineHeight' in node;
  const isExplicitMixin = node.$type === 'mixin';
  if ((isTypographyComposite || isExplicitMixin) && prefix) {
    definedKeys.add(prefix);
    definedKeys.add(prefix.replace(/\./g, '-'));
  }

  for (const key in node) {
    if (key.startsWith('$')) continue;
    const fullKey = prefix ? `${prefix}.${key}` : key;
    const child = node[key];
    if (child && typeof child === 'object') {
      if ('$value' in child || '$type' in child) {
        definedKeys.add(fullKey);
        definedKeys.add(fullKey.replace(/\./g, '-'));
      }
      collectTokenKeys(child, definedKeys, fullKey);
    }
  }
}

export function buildDefinedTokenKeySet(): Set<string> {
  const keys = new Set<string>();
  const scanDir = (dir: string) => {
    if (!fs.existsSync(dir)) return;
    for (const file of fs.readdirSync(dir, { withFileTypes: true })) {
      const fullPath = path.join(dir, file.name);
      if (file.isDirectory()) {
        scanDir(fullPath);
      } else if (file.name.endsWith('.json')) {
        collectTokenKeys(loadJsonSafe(fullPath, {}), keys);
      }
    }
  };
  scanDir(LEGACY_TOKENS_DIR);
  scanDir(PRIMITIVES_DIR);
  scanDir(FOUNDATIONS_DIR);
  const layoutTokensPath = path.join(LAYOUTS_DIR, 'tokens.json');
  if (fs.existsSync(layoutTokensPath)) {
    collectTokenKeys(loadJsonSafe(layoutTokensPath, {}), keys);
  }
  return keys;
}
