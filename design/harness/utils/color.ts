// Re-export from unified core color engine for backward compatibility
export {
  TARGET_LIGHTNESS,
  hexToRgb,
  rgbToHex,
  getLuminance,
  getContrastRatio,
  blendColorOverSurface,
  hexToOklch,
  oklchToHex,
  generateOklchScale,
  deriveHarmonizedSeeds,
  type DerivedColorSeeds
} from '../core/color-engine';
