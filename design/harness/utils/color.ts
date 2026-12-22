// Re-export from unified core color engine for backward compatibility
export {
  TARGET_LIGHTNESS,
  UNIVERSAL_HUES,
  hexToRgb,
  rgbToHex,
  getLuminance,
  getContrastRatio,
  blendColorOverSurface,
  hexToOklch,
  oklchToHex,
  generateOklchScale,
  generateUniversalPalette,
  deriveHarmonizedSeeds,
  type UniversalHueDef,
  type SemanticRoleMapping,
  type UniversalPaletteResult,
  type DerivedColorSeeds
} from '../core/color-engine';
