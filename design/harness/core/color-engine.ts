/**
 * Core Color Engine (OKLCH Perceptual Color Space, High-Precision sRGB Gamut Mapping, WCAG 2.1 Contrast & Alpha Blending)
 *
 * Single source of truth for all color math across brand-validator, generator, and a11y-validator.
 */

export const TARGET_LIGHTNESS: Record<string, number> = {
  '50': 0.97,
  '100': 0.93,
  '200': 0.86,
  '300': 0.77,
  '400': 0.66,
  '500': 0.55,
  '600': 0.45,
  '700': 0.36,
  '800': 0.27,
  '900': 0.18,
  '950': 0.11
};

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
 * ベース HEX カラーから 11 段階 (50〜950) の OKLCH 知覚均等カラースケールを合成する
 */
export function generateOklchScale(baseHex: string): Record<string, { $value: string; $type: string }> {
  const [seedL, seedC, seedH] = hexToOklch(baseHex);
  const isPureNeutral = seedC < 0.01;

  let closestStep = '500';
  let minDiff = 999;
  for (const [step, targetL] of Object.entries(TARGET_LIGHTNESS)) {
    const diff = Math.abs(targetL - seedL);
    if (diff < minDiff) {
      minDiff = diff;
      closestStep = step;
    }
  }

  const result: Record<string, { $value: string; $type: string }> = {};

  for (const [step, targetL] of Object.entries(TARGET_LIGHTNESS)) {
    if (minDiff < 0.03 && step === closestStep && !isPureNeutral) {
      result[step] = { $value: baseHex.toLowerCase(), $type: 'color' };
      continue;
    }

    if (isPureNeutral) {
      result[step] = { $value: oklchToHex(targetL, 0, 0), $type: 'color' };
    } else {
      const chromaEnvelope = Math.sin(targetL * Math.PI);
      const targetC = seedC * (0.4 + 0.6 * chromaEnvelope);
      result[step] = { $value: oklchToHex(targetL, targetC, seedH), $type: 'color' };
    }
  }

  return result;
}

/**
 * primary カラーシード (Hex) を基準に、OKLCH 知覚色空間で他すべてのカラーシードを動的調和合成する
 */
export function deriveHarmonizedSeeds(primaryHex: string): DerivedColorSeeds {
  const [L, C, H] = hexToOklch(primaryHex);

  const secondaryHue = (H + 45) % 360;
  const secondary = oklchToHex(L, C, secondaryHue);

  const tertiaryHue = (H + 180) % 360;
  const tertiary = oklchToHex(L, C * 0.85, tertiaryHue);

  const neutralChroma = Math.min(C * 0.12, 0.025);
  const neutral = oklchToHex(0.55, neutralChroma, H);

  const targetL = Math.max(0.45, Math.min(0.65, L));
  const targetC = Math.max(0.08, Math.min(0.20, C));

  const success = oklchToHex(targetL, targetC, 145);
  const warning = oklchToHex(targetL, targetC, 75);
  const danger = oklchToHex(targetL, targetC, 25);

  return { neutral, secondary, tertiary, success, warning, danger };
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
