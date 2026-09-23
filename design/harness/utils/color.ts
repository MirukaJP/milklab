/**
 * HEXカラー(例: #3b82f6)から相対輝度(Relative Luminance)を計算する (WCAG 2.1準拠)
 */
export function getLuminance(hex: string): number {
  const sanitized = hex.replace('#', '');
  const r8 = parseInt(sanitized.substring(0, 2), 16);
  const g8 = parseInt(sanitized.substring(2, 4), 16);
  const b8 = parseInt(sanitized.substring(4, 6), 16);

  const [r, g, b] = [r8, g8, b8].map((val) => {
    const sRGB = val / 255;
    return sRGB <= 0.03928 ? sRGB / 12.92 : Math.pow((sRGB + 0.055) / 1.055, 2.4);
  });

  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * 2つのHEXカラー間のコントラスト比を計算する
 * 戻り値: 1.0 〜 21.0
 */
export function getContrastRatio(hex1: string, hex2: string): number {
  const lum1 = getLuminance(hex1);
  const lum2 = getLuminance(hex2);

  const lightest = Math.max(lum1, lum2);
  const darkest = Math.min(lum1, lum2);

  return (lightest + 0.05) / (darkest + 0.05);
}

/* ==========================================================================
   OKLCH 知覚色空間 & プライマリ連動型カラーハーモニー自動導出エンジン
   ========================================================================== */

function srgbToLinear(c: number): number {
  const norm = c / 255;
  return norm <= 0.04045 ? norm / 12.92 : Math.pow((norm + 0.055) / 1.055, 2.4);
}

function linearToSrgb(c: number): number {
  return c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(Math.max(0, c), 1 / 2.4) - 0.055;
}

export function hexToOklch(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const bigint = parseInt(clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean, 16);
  const r = (bigint >> 16) & 255;
  const g = (bigint >> 8) & 255;
  const b = bigint & 255;

  const lr = srgbToLinear(r);
  const lg = srgbToLinear(g);
  const lb = srgbToLinear(b);

  const l = 0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb;
  const m = 0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb;
  const s = 0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb;

  const l_ = Math.cbrt(l);
  const m_ = Math.cbrt(m);
  const s_ = Math.cbrt(s);

  const L = 0.2104542553 * l_ + 0.7936177850 * m_ - 0.0040720468 * s_;
  const a = 1.9779984951 * l_ - 2.4285922050 * m_ + 0.4505937099 * s_;
  const b_ = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.8086757660 * s_;

  const C = Math.sqrt(a * a + b_ * b_);
  let H = (Math.atan2(b_, a) * 180) / Math.PI;
  if (H < 0) H += 360;

  return [L, C, H];
}

export function oklchToHex(L: number, C: number, H: number): string {
  const clampedL = Math.max(0, Math.min(1, L));
  let currentC = C;

  for (let step = 0; step < 20; step++) {
    const rad = (H * Math.PI) / 180;
    const a = currentC * Math.cos(rad);
    const b = currentC * Math.sin(rad);

    const l_ = clampedL + 0.3963377774 * a + 0.2158037573 * b;
    const m_ = clampedL - 0.1055613458 * a - 0.0638541728 * b;
    const s_ = clampedL - 0.0894841775 * a - 1.2914855480 * b;

    const l = l_ * l_ * l_;
    const m = m_ * m_ * m_;
    const s = s_ * s_ * s_;

    const lr = +4.0767434787 * l - 3.3077115913 * m + 0.2309699292 * s;
    const lg = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
    const lb = -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s;

    if ((lr >= 0 && lr <= 1 && lg >= 0 && lg <= 1 && lb >= 0 && lb <= 1) || currentC <= 0.0001) {
      const r = Math.round(linearToSrgb(lr) * 255);
      const g = Math.round(linearToSrgb(lg) * 255);
      const b_ = Math.round(linearToSrgb(lb) * 255);
      const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
      return '#' + [clamp(r), clamp(g), clamp(b_)].map((x) => x.toString(16).padStart(2, '0')).join('');
    }
    currentC *= 0.9;
  }

  const l_ = clampedL;
  const l = l_ * l_ * l_;
  const lr = +4.0767434787 * l - 3.3077115913 * l + 0.2309699292 * l;
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  const val = clamp(linearToSrgb(lr) * 255);
  return '#' + [val, val, val].map((x) => x.toString(16).padStart(2, '0')).join('');
}

export interface DerivedColorSeeds {
  neutral: string;
  secondary: string;
  tertiary: string;
  success: string;
  warning: string;
  danger: string;
}

/**
 * primaryカラーシード(Hex)を基準に、OKLCH知覚色空間で他すべてのカラーシードを動的調和合成する
 */
export function deriveHarmonizedSeeds(primaryHex: string): DerivedColorSeeds {
  const [L, C, H] = hexToOklch(primaryHex);

  // 1. Secondary: Analogous hue shift (+45 deg)
  const secondaryHue = (H + 45) % 360;
  const secondary = oklchToHex(L, C, secondaryHue);

  // 2. Tertiary: Complementary hue shift (+180 deg) with relaxed chroma (0.85)
  const tertiaryHue = (H + 180) % 360;
  const tertiary = oklchToHex(L, C * 0.85, tertiaryHue);

  // 3. Neutral: Same hue as primary with subtle chroma (max 0.025) and L=0.55
  const neutralChroma = Math.min(C * 0.12, 0.025);
  const neutral = oklchToHex(0.55, neutralChroma, H);

  // 4. Status colors: Standard functional hues (Green ~145, Amber ~75, Crimson ~25) fitted to primary L & C
  const targetL = Math.max(0.45, Math.min(0.65, L));
  const targetC = Math.max(0.08, Math.min(0.20, C));

  const success = oklchToHex(targetL, targetC, 145);
  const warning = oklchToHex(targetL, targetC, 75);
  const danger = oklchToHex(targetL, targetC, 25);

  return { neutral, secondary, tertiary, success, warning, danger };
}
