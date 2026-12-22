import * as fs from 'fs';
import * as path from 'path';
import {
  generateUniversalPalette,
  deriveHarmonizedFocusColors,
  DADS_FOCUS_COLORS,
  type SemanticRoleMapping
} from './core/color-engine';

const rootDir = path.resolve(__dirname, '../../');
export function getBrandMdPath(root = rootDir): string {
  const upper = path.join(root, 'BRAND.md');
  if (fs.existsSync(upper)) return upper;
  const lower = path.join(root, 'brand.md');
  if (fs.existsSync(lower)) return lower;
  return upper;
}
const brandMdPath = getBrandMdPath();

export interface BrandSeeds {
  colors: {
    primary: string;
    neutral?: string;
    secondary?: string;
    tertiary?: string;
    success?: string;
    warning?: string;
    danger?: string;
    [key: string]: string | undefined;
  };
  typography?: {
    language?: 'ja' | 'en';
    sans?: string;
    mono?: string;
    base_size_px?: number;
    scale_ratio?: number;
    google_fonts_url?: string;
  };
  shape?: {
    style?: string;
    base_radius_px?: number;
    container_radius_px?: number;
    capsule_radius_px?: number;
  };
  spacing?: {
    grid_px?: number;
    micro_offsets?: number[];
  };
  focus?: {
    mode?: 'dads' | 'brand';
    outer_color?: string;
    inner_color?: string;
  };
}

export interface BrandMetadata {
  name: string;
  title: string;
  version: string;
  description?: string;
  seeds: BrandSeeds;
  roleMapping?: SemanticRoleMapping;
  explicitColorKeys?: string[];
  body: string;
}

// YAML風 Frontmatter の簡易パーサー（ネスト対応）
export function parseBrandMd(filePath: string = getBrandMdPath()): BrandMetadata {
  if (!fs.existsSync(filePath)) {
    throw new Error(`Critical: BRAND.md not found at ${filePath}`);
  }

  const content = fs.readFileSync(filePath, 'utf8');
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);

  if (!match) {
    throw new Error('Critical: BRAND.md missing YAML frontmatter enclosed in ---');
  }

  const frontmatterStr = match[1];
  const body = match[2];

  const lines = frontmatterStr.split(/\r?\n/);
  const result: any = {};
  const stack: { indent: number; obj: any }[] = [{ indent: -1, obj: result }];

  for (const line of lines) {
    if (!line.trim() || line.trim().startsWith('#')) continue;

    const indent = line.search(/\S/);
    const trimmed = line.trim();

    while (stack.length > 1 && stack[stack.length - 1].indent >= indent) {
      stack.pop();
    }

    const currentObj = stack[stack.length - 1].obj;

    const colonIdx = trimmed.indexOf(':');
    if (colonIdx !== -1) {
      const key = trimmed.slice(0, colonIdx).trim();
      let valStr = trimmed.slice(colonIdx + 1).trim();

      if (valStr === '') {
        currentObj[key] = {};
        stack.push({ indent, obj: currentObj[key] });
      } else {
        // Parse primitive values
        let val: any = valStr;
        if (valStr.startsWith('"') && valStr.endsWith('"')) {
          val = valStr.slice(1, -1);
        } else if (valStr.startsWith("'") && valStr.endsWith("'")) {
          val = valStr.slice(1, -1);
        } else if (!isNaN(Number(valStr))) {
          val = Number(valStr);
        } else if (valStr.startsWith('[') && valStr.endsWith(']')) {
          try {
            val = JSON.parse(valStr);
          } catch {
            val = valStr.slice(1, -1).split(',').map((s: string) => Number(s.trim()) || s.trim());
          }
        }
        currentObj[key] = val;
      }
    }
  }

  // Resolve alias references inside seeds (e.g. "{seeds.colors.sky}")
  function resolveSeedsAliases(obj: any, root: any) {
    for (const k in obj) {
      if (typeof obj[k] === 'string') {
        const aliasMatch = obj[k].match(/^\{seeds\.colors\.([a-zA-Z0-9_-]+)\}$/);
        if (aliasMatch) {
          const targetKey = aliasMatch[1];
          if (root.colors && root.colors[targetKey]) {
            obj[k] = root.colors[targetKey];
          }
        }
      } else if (typeof obj[k] === 'object' && obj[k] !== null) {
        resolveSeedsAliases(obj[k], root);
      }
    }
  }

  if (result.seeds) {
    resolveSeedsAliases(result.seeds, result.seeds);
  }

  return {
    name: result.name || '',
    title: result.title || result.name || 'Untitled Brand',
    version: result.version || '1.0.0',
    description: result.description,
    seeds: result.seeds || { colors: { primary: '' } },
    body
  };
}

export function validateAndEnrichBrand(brand: BrandMetadata): { valid: boolean; errors: string[]; warnings: string[]; brand: BrandMetadata } {
  const errors: string[] = [];
  const warnings: string[] = [];

  // 1. Critical Validations
  if (!brand.name || typeof brand.name !== 'string' || !/^[a-z0-9_-]+$/.test(brand.name)) {
    errors.push('❌ [Critical] "name" is missing or invalid. Must be lowercase alphanumeric with hyphens/underscores (e.g. "milklab").');
  }

  if (!brand.seeds?.colors?.primary) {
    errors.push('❌ [Critical] "seeds.colors.primary" is required. Specify a valid hex/color code.');
  }

  // 2. Semi-Critical (12-Hue Universal Palette + Semantic Role Mapping)
  const colors = brand.seeds.colors || (brand.seeds.colors = { primary: '#3b74bc' });

  const explicitColorKeys = Object.entries(colors)
    .filter(([, val]) => typeof val === 'string' && val.trim().startsWith('#'))
    .map(([key]) => key);
  brand.explicitColorKeys = explicitColorKeys;
  const explicitKeySet = new Set(explicitColorKeys);

  if (colors.primary) {
    const hasExplicitNeutral = explicitKeySet.has('neutral');
    const palette = generateUniversalPalette(
      colors.primary,
      hasExplicitNeutral ? colors.neutral : undefined
    );

    const roleMapping: SemanticRoleMapping = {
      default: 'neutral',
      primary: palette.primaryAnchorHue,
      secondary: explicitKeySet.has('secondary') ? 'secondary' : palette.roleMapping.secondary,
      tertiary: explicitKeySet.has('tertiary') ? 'tertiary' : palette.roleMapping.tertiary,
      success: explicitKeySet.has('success') ? 'success' : palette.roleMapping.success,
      warning: explicitKeySet.has('warning') ? 'warning' : palette.roleMapping.warning,
      danger: explicitKeySet.has('danger') ? 'danger' : palette.roleMapping.danger
    };
    brand.roleMapping = roleMapping;

    warnings.push(
      `ℹ️ [Mapped] "default" -> neutral (${hasExplicitNeutral ? colors.neutral : 'achromatic slate'}).`
    );
    warnings.push(
      `ℹ️ [Mapped] "primary" -> ${roleMapping.primary} (anchor from ${colors.primary}).`
    );
    for (const role of ['secondary', 'tertiary', 'success', 'warning', 'danger'] as const) {
      if (explicitKeySet.has(role)) {
        warnings.push(
          `ℹ️ [Mapped] "${role}" -> ${role} (explicit seed ${colors[role]}).`
        );
      } else {
        warnings.push(
          `ℹ️ [Mapped] "${role}" -> ${roleMapping[role]} (universal palette auto-mapping).`
        );
      }
    }
  }

  // 3. Optional (Fallbacks)
  const DEFAULT_SANS_JA = '"Helvetica Neue", Arial, "Hiragino Kaku Gothic ProN", "Hiragino Sans", "Noto Sans JP", sans-serif';
  const DEFAULT_SANS_EN = "system-ui, -apple-system, 'Hiragino Sans', 'Hiragino Kaku Gothic ProN', 'Noto Sans JP', sans-serif";
  const DEFAULT_MONO = "'Fira Code', 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace";

  const typography = brand.seeds.typography || (brand.seeds.typography = {});
  typography.language = typography.language || 'ja';
  typography.sans = typography.sans || (typography.language === 'en' ? DEFAULT_SANS_EN : DEFAULT_SANS_JA);
  typography.mono = typography.mono || DEFAULT_MONO;
  typography.base_size_px = typography.base_size_px || 16;
  typography.scale_ratio = typography.scale_ratio || 1.25;

  const shape = brand.seeds.shape || (brand.seeds.shape = {});
  shape.base_radius_px = shape.base_radius_px ?? 8;
  shape.container_radius_px = shape.container_radius_px ?? 12;
  shape.capsule_radius_px = shape.capsule_radius_px ?? 9999;

  const spacing = brand.seeds.spacing || (brand.seeds.spacing = {});
  spacing.grid_px = spacing.grid_px ?? 4;
  spacing.micro_offsets = spacing.micro_offsets || [1, 2, 3];

  // Focus Ring Seeds: 未指定時は DADS 忠実、明記時 (mode: "brand" や色指定) はブランド調和
  const rawFocus = brand.seeds.focus;
  const focus = rawFocus || (brand.seeds.focus = {});
  const hasExplicitFocusColors = Boolean(focus.outer_color || focus.inner_color);

  if (!rawFocus || (focus.mode !== 'brand' && !hasExplicitFocusColors)) {
    focus.mode = 'dads';
    focus.outer_color = DADS_FOCUS_COLORS.outer;
    focus.inner_color = DADS_FOCUS_COLORS.inner;
  } else if (focus.mode === 'brand') {
    const harmonizedFocus = deriveHarmonizedFocusColors(colors.primary);
    focus.outer_color = focus.outer_color || harmonizedFocus.outer;
    focus.inner_color = focus.inner_color || harmonizedFocus.inner;
    warnings.push(
      `ℹ️ [Focus] Brand-harmonized focus ring applied (outer: ${focus.outer_color}, inner: ${focus.inner_color}).`
    );
  } else {
    focus.mode = focus.mode || 'brand';
    const harmonizedFocus = deriveHarmonizedFocusColors(colors.primary);
    focus.outer_color = focus.outer_color || harmonizedFocus.outer;
    focus.inner_color = focus.inner_color || harmonizedFocus.inner;
    warnings.push(
      `ℹ️ [Focus] Custom focus ring colors applied (outer: ${focus.outer_color}, inner: ${focus.inner_color}).`
    );
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    brand
  };
}

// Standalone CLI execution (guarded against side-effects on import)
if (require.main === module) {
  console.log('🔍 Starting Brand Specification (Layer 1) Validation...');
  try {
    const parsed = parseBrandMd(brandMdPath);
    const result = validateAndEnrichBrand(parsed);

    for (const w of result.warnings) {
      console.log(w);
    }

    if (!result.valid) {
      for (const e of result.errors) {
        console.error(e);
      }
      console.error('🚨 Brand Validation Failed! Please resolve required fields in BRAND.md.');
      process.exit(1);
    }

    console.log(`✅ [Pass] BRAND.md is valid. Brand: "${result.brand.title}" (${result.brand.name} v${result.brand.version})`);
  } catch (err: any) {
    console.error(`❌ [Parse Error] ${err.message}`);
    process.exit(1);
  }
}
