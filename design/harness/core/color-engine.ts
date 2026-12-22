/**
 * Core Color Engine (OKLCH Perceptual Color Space, High-Precision sRGB Gamut Mapping, WCAG 2.1 Contrast & Alpha Blending)
 *
 * Single source of truth for all color math across brand-validator, generator, and a11y-validator.
 */

export const TARGET_LIGHTNESS: Record<string, number> = {
  '25': 0.985,
  '50': 0.965,
  '100': 0.935,
  '150': 0.9,
  '200': 0.86,
  '300': 0.805,
  '400': 0.74,
  '500': 0.64,
  '600': 0.54,
  '700': 0.44,
  '800': 0.34,
  '850': 0.27,
  '900': 0.2,
  '950': 0.145,
  '975': 0.1
};

export interface UniversalHueDef {
  name: string;
  hue: number;
  baseChroma: number;
  statusMinChroma: number;
}

export const UNIVERSAL_HUES: readonly UniversalHueDef[] = [
  { name: 'red', hue: 25, baseChroma: 0.22, statusMinChroma: 0.18 },
  { name: 'orange', hue: 52, baseChroma: 0.21, statusMinChroma: 0 },
  { name: 'amber', hue: 78, baseChroma: 0.23, statusMinChroma: 0.19 },
  { name: 'yellow', hue: 100, baseChroma: 0.25, statusMinChroma: 0 },
  { name: 'lime', hue: 128, baseChroma: 0.22, statusMinChroma: 0 },
  { name: 'green', hue: 152, baseChroma: 0.2, statusMinChroma: 0.17 },
  { name: 'teal', hue: 185, baseChroma: 0.16, statusMinChroma: 0 },
  { name: 'cyan', hue: 218, baseChroma: 0.17, statusMinChroma: 0 },
  { name: 'blue', hue: 255, baseChroma: 0.21, statusMinChroma: 0 },
  { name: 'indigo', hue: 282, baseChroma: 0.2, statusMinChroma: 0 },
  { name: 'purple', hue: 308, baseChroma: 0.2, statusMinChroma: 0 },
  { name: 'pink', hue: 345, baseChroma: 0.21, statusMinChroma: 0 }
] as const;

export interface SemanticRoleMapping {
  default: string;
  primary: string;
  secondary: string;
  tertiary: string;
  success: string;
  warning: string;
  danger: string;
}

export interface UniversalPaletteResult {
  scales: Record<string, Record<string, { $value: string; $type: string }>>;
  primaryAnchorHue: string;
  secondaryAccentHue: string;
  roleMapping: SemanticRoleMapping;
}

const STATUS_HUE_NAMES = new Set(['red', 'amber', 'green']);
const ACCENT_EXCLUDED_NAMES = new Set(['red', 'amber', 'green', 'yellow', 'lime']);

function hueDistance(a: number, b: number): number {
  const d = Math.abs((((a - b) % 360) + 360) % 360);
  return Math.min(d, 360 - d);
}

function signedHueDiff(target: number, base: number): number {
  return ((target - base + 540) % 360) - 180;
}

function applyHueLightnessLift(targetL: number, seedH: number): number {
  const dist = hueDistance(seedH, 100);
  if (dist >= 42 || targetL <= 0.44 || targetL >= 0.985) return targetL;
  const hueWeight = Math.cos((dist / 42) * (Math.PI / 2));
  const t = (targetL - 0.44) / (0.985 - 0.44);
  const bell = Math.sin(t * Math.PI) * (1 - 0.35 * t);
  const maxHeadroom = 0.985 - targetL;
  const lift = maxHeadroom * 0.52 * hueWeight * bell;
  return targetL + lift;
}

function applyYellowHueShift(seedH: number, targetL: number): number {
  const dist = hueDistance(seedH, 92);
  if (dist >= 34) return seedH;
  const weight = Math.cos((dist / 34) * (Math.PI / 2));
  const shift =
    targetL < 0.78
      ? -18 * weight * Math.min(1, (0.78 - targetL) / 0.35)
      : 0;
  return (seedH + shift + 360) % 360;
}

export interface DerivedColorSeeds {
  neutral: string;
  secondary: string;
  tertiary: string;
  success: string;
  warning: string;
  danger: string;
}

export function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  const expanded = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const bigint = parseInt(expanded, 16);
  return [(bigint >> 16) & 255, (bigint >> 8) & 255, bigint & 255];
}

export function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return '#' + [clamp(r), clamp(g), clamp(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
}

function srgbToLinear(c: number): number {
  const norm = c / 255;
  return norm <= 0.04045 ? norm / 12.92 : Math.pow((norm + 0.055) / 1.055, 2.4);
}

function linearToSrgb(c: number): number {
  return c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(Math.max(0, c), 1 / 2.4) - 0.055;
}

/**
 * WCAG 2.1 相対輝度 (Relative Luminance)
 */
export function getLuminance(hex: string): number {
  const [r8, g8, b8] = hexToRgb(hex);
  const [r, g, b] = [r8, g8, b8].map((val) => {
    const sRGB = val / 255;
    return sRGB <= 0.03928 ? sRGB / 12.92 : Math.pow((sRGB + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * 2つの HEX カラー間の WCAG 2.1 コントラスト比 (1.0 〜 21.0)
 */
export function getContrastRatio(hex1: string, hex2: string): number {
  const lum1 = getLuminance(hex1);
  const lum2 = getLuminance(hex2);
  const lightest = Math.max(lum1, lum2);
  const darkest = Math.min(lum1, lum2);
  return (lightest + 0.05) / (darkest + 0.05);
}

/**
 * 半透明カラーを背景サーフェス色へアルファブレンド合成した実効 HEX を算出
 */
export function blendColorOverSurface(colorHex: string, alpha: number, surfaceHex: string): string {
  const [r1, g1, b1] = hexToRgb(colorHex);
  const [r2, g2, b2] = hexToRgb(surfaceHex);
  const a = Math.max(0, Math.min(1, alpha));
  return rgbToHex(r1 * a + r2 * (1 - a), g1 * a + g2 * (1 - a), b1 * a + b2 * (1 - a));
}

function srgbToOklab(r: number, g: number, b: number): [number, number, number] {
  const lr = srgbToLinear(r);
  const lg = srgbToLinear(g);
  const lb = srgbToLinear(b);

  const l = 0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb;
  const m = 0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb;
  const s = 0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb;

  const l_ = Math.cbrt(l);
  const m_ = Math.cbrt(m);
  const s_ = Math.cbrt(s);

  return [
    0.2104542553 * l_ + 0.7936177850 * m_ - 0.0040720468 * s_,
    1.9779984951 * l_ - 2.4285922050 * m_ + 0.4505937099 * s_,
    0.0259040371 * l_ + 0.7827717662 * m_ - 0.8086757660 * s_
  ];
}

function oklabToLinear(L: number, a: number, b: number): [number, number, number] {
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.2914855480 * b;

  const l = l_ * l_ * l_;
  const m = m_ * m_ * m_;
  const s = s_ * s_ * s_;

  return [
    +4.0767434787 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s
  ];
}

function isInsideSrgb(r: number, g: number, b: number): boolean {
  const eps = 1e-6;
  return r >= -eps && r <= 1 + eps && g >= -eps && g <= 1 + eps && b >= -eps && b <= 1 + eps;
}

export function hexToOklch(hex: string): [number, number, number] {
  const [r, g, b] = hexToRgb(hex);
  const [L, a, b_] = srgbToOklab(r, g, b);
  const C = Math.sqrt(a * a + b_ * b_);
  let H = (Math.atan2(b_, a) * 180) / Math.PI;
  if (H < 0) H += 360;
  return [L, C, H];
}

/**
 * OKLCH (L, C, H) -> sRGB HEX 変換
 * sRGB 色域外の場合は二分探索（精度 < 1e-5）で色相・明度を保ったまま最大有効彩度へマッピングする。
 */
export function oklchToHex(L: number, C: number, H: number): string {
  const clampedL = Math.max(0, Math.min(1, L));
  const clampedC = Math.max(0, C);
  const rad = (H * Math.PI) / 180;
  const cosH = Math.cos(rad);
  const sinH = Math.sin(rad);

  const testChroma = (c: number): [number, number, number] => {
    return oklabToLinear(clampedL, c * cosH, c * sinH);
  };

  let [lr, lg, lb] = testChroma(clampedC);
  if (!isInsideSrgb(lr, lg, lb) && clampedC > 0) {
    let low = 0;
    let high = clampedC;
    for (let i = 0; i < 20; i++) {
      const mid = (low + high) / 2;
      const [tr, tg, tb] = testChroma(mid);
      if (isInsideSrgb(tr, tg, tb)) {
        low = mid;
      } else {
        high = mid;
      }
    }
    [lr, lg, lb] = testChroma(low);
  }

  return rgbToHex(
    linearToSrgb(Math.max(0, Math.min(1, lr))) * 255,
    linearToSrgb(Math.max(0, Math.min(1, lg))) * 255,
    linearToSrgb(Math.max(0, Math.min(1, lb))) * 255
  );
}

/**
 * OKLCH 値から 15 段階 (25〜975) の知覚均等カラースケールを合成する
 */
function generateScaleFromOklch(
  seedL: number,
  seedC: number,
  seedH: number,
  exactHex?: string
): Record<string, { $value: string; $type: string }> {
  const isPureNeutral = seedC < 0.002;

  const entries = Object.entries(TARGET_LIGHTNESS).map(([step, targetL]) => ({
    step,
    targetL,
    effectiveL: isPureNeutral ? targetL : applyHueLightnessLift(targetL, seedH)
  }));

  let closestStep = '500';
  let minDiff = 999;
  for (const { step, effectiveL } of entries) {
    const diff = Math.abs(effectiveL - seedL);
    if (diff < minDiff) {
      minDiff = diff;
      closestStep = step;
    }
  }

  const result: Record<string, { $value: string; $type: string }> = {};

  for (const { step, targetL, effectiveL } of entries) {
    if (exactHex && minDiff < 0.03 && step === closestStep && !isPureNeutral) {
      result[step] = { $value: exactHex.toLowerCase(), $type: 'color' };
      continue;
    }

    if (isPureNeutral) {
      result[step] = { $value: oklchToHex(targetL, 0, 0), $type: 'color' };
    } else {
      const chromaEnvelope = Math.pow(Math.sin(targetL * Math.PI), 0.35);
      const targetC = seedC * (0.06 + 0.94 * chromaEnvelope);
      const shiftedH = applyYellowHueShift(seedH, effectiveL);
      result[step] = { $value: oklchToHex(effectiveL, targetC, shiftedH), $type: 'color' };
    }
  }

  return result;
}

/**
 * ベース HEX カラーから 15 段階 (25〜975) の OKLCH 知覚均等カラースケールを合成する
 */
export function generateOklchScale(baseHex: string): Record<string, { $value: string; $type: string }> {
  const [seedL, seedC, seedH] = hexToOklch(baseHex);
  return generateScaleFromOklch(seedL, seedC, seedH, baseHex);
}

/**
 * primary カラーシードを基準に、12色相の汎用ヒューパレット + neutral + smoke (各15段階) と
 * セマンティック役割マッピングを自動合成する
 */
export function generateUniversalPalette(
  primaryHex: string,
  customNeutralHex?: string
): UniversalPaletteResult {
  const [, pC, pH] = hexToOklch(primaryHex);

  // 1. Find primary anchor hue
  let anchor = UNIVERSAL_HUES[0];
  let bestDist = 999;
  for (const uh of UNIVERSAL_HUES) {
    const d = hueDistance(pH, uh.hue);
    if (d < bestDist) {
      bestDist = d;
      anchor = uh;
    }
  }

  const deltaH = Math.max(-10, Math.min(10, signedHueDiff(pH, anchor.hue) * 0.35));
  const scales: Record<string, Record<string, { $value: string; $type: string }>> = {};

  // 2. Generate all 12 universal hue scales
  for (const uh of UNIVERSAL_HUES) {
    if (uh.name === anchor.name && pC >= 0.02) {
      scales[uh.name] = generateOklchScale(primaryHex);
    } else {
      const isStatus = STATUS_HUE_NAMES.has(uh.name);
      const harmonizedH = (uh.hue + (isStatus ? deltaH * 0.3 : deltaH) + 360) % 360;
      const blendedC = isStatus
        ? Math.max(uh.statusMinChroma, uh.baseChroma * 0.7 + pC * 0.3)
        : Math.max(0.08, Math.min(0.25, uh.baseChroma * 0.6 + pC * 0.4));
      scales[uh.name] = generateScaleFromOklch(0.55, blendedC, harmonizedH);
    }
  }

  // 3. Neutral scale (achromatic slate by default, or custom seed if provided)
  if (customNeutralHex && customNeutralHex.startsWith('#')) {
    scales.neutral = generateOklchScale(customNeutralHex);
  } else {
    scales.neutral = generateScaleFromOklch(0.55, 0.004, 255);
  }

  // 4. Smoke scale (subdued low-chroma palette harmonized with primary hue for default tertiary)
  const smokeC = Math.max(0.035, Math.min(0.06, pC * 0.25));
  scales.smoke = generateScaleFromOklch(0.55, smokeC, pC >= 0.02 ? pH : 255);

  // 5. Select contrasting secondary accent hue (split-complementary, avoiding status/yellow/lime/anchor)
  const accentCandidates = UNIVERSAL_HUES.filter(
    (u) => !ACCENT_EXCLUDED_NAMES.has(u.name) && u.name !== anchor.name
  );
  let secondaryAccent = accentCandidates[0];
  let bestScore = -Infinity;
  for (const candidate of accentCandidates) {
    const dToP = hueDistance(candidate.hue, pH);
    const dToStatus = Math.min(
      hueDistance(candidate.hue, 25),
      hueDistance(candidate.hue, 78),
      hueDistance(candidate.hue, 152)
    );
    const contrastScore = 180 - Math.abs(dToP - 145);
    const score = contrastScore + Math.min(dToStatus, 45) * 1.2;
    if (score > bestScore) {
      bestScore = score;
      secondaryAccent = candidate;
    }
  }

  const secondaryAccentHue = secondaryAccent.name;
  const brandHues = new Set([anchor.name, secondaryAccentHue]);
  const successHue = brandHues.has('green') ? 'lime' : 'green';
  const warningHue = brandHues.has('amber') ? 'orange' : 'amber';
  const dangerHue = brandHues.has('red') ? 'orange' : 'red';

  const roleMapping: SemanticRoleMapping = {
    default: 'neutral',
    primary: anchor.name,
    secondary: secondaryAccentHue,
    tertiary: 'smoke',
    success: successHue,
    warning: warningHue,
    danger: dangerHue
  };

  return {
    scales,
    primaryAnchorHue: anchor.name,
    secondaryAccentHue,
    roleMapping
  };
}

const HIGH_LIGHTNESS_PEAK_HUES = new Set(['amber', 'yellow', 'lime']);

/**
 * 色相スケールと実測 WCAG 2.1 コントラスト比から、最適な背景ステップと前景トークンを決定する
 */
export function resolveAccessibleRolePair(
  hueName: string,
  scales: Record<string, Record<string, { $value: string; $type: string }>>
): { bgStep: string; onToken: string } {
  const isHighPeak = HIGH_LIGHTNESS_PEAK_HUES.has(hueName);
  const bgStep = isHighPeak ? '400' : '600';
  const bgHex = scales[hueName]?.[bgStep]?.$value || '#000000';
  const darkInkHex = scales.neutral?.['950']?.$value || '#09090a';
  const whiteCr = getContrastRatio(bgHex, '#ffffff');
  const darkCr = getContrastRatio(bgHex, darkInkHex);

  if (isHighPeak) {
    return {
      bgStep,
      onToken: whiteCr >= 4.5 && whiteCr >= darkCr ? '{color.base.white}' : '{color.base.neutral.950}'
    };
  }
  return {
    bgStep,
    onToken: whiteCr >= 4.5 ? '{color.base.white}' : '{color.base.neutral.950}'
  };
}

/**
 * primary カラーシード (Hex) を基準に、汎用パレットの代表色 (500) から各役割シードを導出する（後方互換用）
 */
export function deriveHarmonizedSeeds(primaryHex: string): DerivedColorSeeds {
  const { scales, roleMapping } = generateUniversalPalette(primaryHex);
  return {
    neutral: scales[roleMapping.default]['500'].$value,
    secondary: scales[roleMapping.secondary]['500'].$value,
    tertiary: scales[roleMapping.tertiary]['500'].$value,
    success: scales[roleMapping.success]['500'].$value,
    warning: scales[roleMapping.warning]['500'].$value,
    danger: scales[roleMapping.danger]['500'].$value
  };
}

/**
 * デジタル庁デザインシステム (DADS) 準拠のデフォルト2重フォーカスリングカラー
 * 外枠 (#000000) × 内枠 (#ffd43d) により、Light/Dark いずれの背景でも埋もれない視認性を確保
 */
export const DADS_FOCUS_COLORS = {
  outer: '#000000',
  inner: '#ffd43d'
} as const;

/**
 * primary カラーシードからブランド調和型の高コントラスト2重フォーカスリング色を OKLCH 導出する
 */
export function deriveHarmonizedFocusColors(primaryHex: string): { outer: string; inner: string } {
  const [, C, H] = hexToOklch(primaryHex);
  const outerChroma = Math.min(C * 0.35, 0.06);
  const innerChroma = Math.min(Math.max(C * 0.55, 0.08), 0.16);
  const outer = oklchToHex(0.14, outerChroma, H);
  const inner = oklchToHex(0.90, innerChroma, (H + 35) % 360);
  return { outer, inner };
}
