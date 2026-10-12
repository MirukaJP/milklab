import * as fs from 'fs';
import * as path from 'path';
import Ajv from 'ajv';

console.log('🔍 Starting Strict JSON Schema Validation...');

const ajv = new Ajv({ allErrors: true, strictTypes: false });
const contractsDir = path.resolve(__dirname, '../contracts');
const tokensDir = path.join(contractsDir, 'tokens');
const primitivesDir = path.join(contractsDir, 'primitives');
const foundationsDir = path.join(contractsDir, 'foundations');
const layoutsDir = path.join(contractsDir, 'layouts');
const layoutsTokensPath = path.join(layoutsDir, 'tokens.json');
const componentsDir = path.join(contractsDir, 'components');

// 1. Load schema
const tokenSchemaPath = path.join(contractsDir, 'tokens.schema.json');
let tokenSchema;
try {
  tokenSchema = JSON.parse(fs.readFileSync(tokenSchemaPath, 'utf8'));
} catch (error) {
  console.error(`❌ Failed to load schema: ${tokenSchemaPath}`);
  process.exit(1);
}

const validateTokens = ajv.compile(tokenSchema);
let hasError = false;

// 1.5 Load Rules for Semantic Linting
const rulesPath = path.join(contractsDir, 'rules.json');
let rules: any = {};
try {
  rules = JSON.parse(fs.readFileSync(rulesPath, 'utf8'));
} catch (error) {
  console.log(`⚠️ Warning: rules.json not found or invalid.`);
}

const forbiddenKeys = rules.namingRules?.forbiddenKeys || [];
const forbiddenStyles = rules.forbiddenStyles || [];
const gridBasePx = rules.spacingRules?.gridBasePx || 4;
const allowedMicroOffsets = rules.spacingRules?.allowedMicroOffsets || [];

// 1.6 Collect All Defined Token Keys and Mixins for Reference Integrity Check
const definedTokenKeys = new Set<string>();

function collectTokenKeys(node: any, prefix = '') {
  if (typeof node !== 'object' || node === null) return;
  
  // Composite token / mixin detection
  const isTypographyComposite = 'fontSize' in node || 'fontWeight' in node || 'lineHeight' in node;
  const isExplicitMixin = node.$type === 'mixin';
  if (isTypographyComposite || isExplicitMixin) {
    if (prefix) {
      definedTokenKeys.add(prefix);
      definedTokenKeys.add(prefix.replace(/\./g, '-'));
    }
  }

  for (const key in node) {
    if (key.startsWith('$')) continue;
    const fullKey = prefix ? `${prefix}.${key}` : key;
    const child = node[key];
    if (child && typeof child === 'object') {
      if ('$value' in child || '$type' in child) {
        definedTokenKeys.add(fullKey);
        definedTokenKeys.add(fullKey.replace(/\./g, '-'));
      }
      collectTokenKeys(child, fullKey);
    }
  }
}

function buildTokenDictionary(dir: string) {
  if (!fs.existsSync(dir)) return;
  const files = fs.readdirSync(dir, { withFileTypes: true });
  for (const file of files) {
    const fullPath = path.join(dir, file.name);
    if (file.isDirectory()) {
      buildTokenDictionary(fullPath);
    } else if (file.name.endsWith('.json')) {
      try {
        const content = fs.readFileSync(fullPath, 'utf8');
        const data = JSON.parse(content);
        collectTokenKeys(data);
      } catch (e) {}
    }
  }
}

if (fs.existsSync(tokensDir)) buildTokenDictionary(tokensDir);
if (fs.existsSync(primitivesDir)) buildTokenDictionary(primitivesDir);
if (fs.existsSync(foundationsDir)) buildTokenDictionary(foundationsDir);
if (fs.existsSync(layoutsTokensPath)) {
  try {
    const data = JSON.parse(fs.readFileSync(layoutsTokensPath, 'utf8'));
    collectTokenKeys(data);
  } catch (e) {}
}

function validateReferences(node: any, pathStr: string, filePath: string) {
  if (typeof node !== 'object' || node === null) return;

  for (const key in node) {
    const fullPath = pathStr ? `${pathStr}.${key}` : key;
    const child = node[key];

    if (key === '$mixin' && typeof child === 'string') {
      const match = child.match(/^\{(.+)\}$/);
      if (match) {
        const ref = match[1];
        const normalizedDot = ref;
        const normalizedHyphen = ref.replace(/\./g, '-');
        if (!definedTokenKeys.has(normalizedDot) && !definedTokenKeys.has(normalizedHyphen)) {
          console.error(`❌ [Reference Error] ${filePath} at "${fullPath}": Undefined mixin reference "${child}". Target "${ref}" does not exist in design tokens.`);
          hasError = true;
        }
      }
    } else if (typeof child === 'string') {
      const regex = /\{([^}]+)\}/g;
      let m;
      while ((m = regex.exec(child)) !== null) {
        const ref = m[1];
        const normalizedDot = ref;
        const normalizedHyphen = ref.replace(/\./g, '-');
        if (!definedTokenKeys.has(normalizedDot) && !definedTokenKeys.has(normalizedHyphen)) {
          console.error(`❌ [Reference Error] ${filePath} at "${fullPath}": Undefined token reference "{${ref}}". Target does not exist in design tokens.`);
          hasError = true;
        }
      }
    } else if (typeof child === 'object' && child !== null) {
      validateReferences(child, fullPath, filePath);
    }
  }
}

function semanticLint(node: any, pathStr: string, filePath: string) {
  if (typeof node !== 'object' || node === null) return;
  
  for (const key in node) {
    const fullPath = pathStr ? `${pathStr}.${key}` : key;
    
    // Naming Rule Check
    for (const forbidden of forbiddenKeys) {
      const regex = new RegExp(`(^|[-_])(${forbidden})([-_]|$)`, 'i');
      if (regex.test(key)) {
        console.error(`❌ [Naming Violation] ${filePath} at "${fullPath}": Contains forbidden keyword "${forbidden}". Use explicit naming.`);
        hasError = true;
      }
    }
    
    const child = node[key];
    if (typeof child === 'object' && child !== null) {
      if ('$value' in child && '$type' in child) {
        // Unit check for dimensions
        if (typeof child.$value === 'string' && (child.$type === 'dimension' || child.$type === 'spacing' || child.$type === 'fontSize')) {
          const valStr = child.$value.trim();
          const match = valStr.match(/^([0-9.]+)([a-zA-Z%]+)$/);
          if (match) {
            const unit = match[2];
            const allowedForType = child.$type === 'fontSize' ? rules.allowedUnits?.fontSize : rules.allowedUnits?.spacing;
            if (allowedForType && !allowedForType.includes(unit)) {
              console.error(`❌ [Unit Violation] ${filePath} at "${fullPath}": Unit "${unit}" in "${valStr}" is not allowed. Allowed units: [${allowedForType.join(', ')}].`);
              hasError = true;
            }
          }
        }

        // Spacing Math Check (Exclude borderRadius, font, size, blur related dimension tokens)
        const isExcludedPath = fullPath.includes('borderRadius') || fullPath.includes('font') || fullPath.includes('lineHeight') || fullPath.includes('blur');
        if (!isExcludedPath && (child.$type === 'dimension' || child.$type === 'spacing') && typeof child.$value === 'string') {
          if (child.$value.endsWith('px')) {
            const num = parseFloat(child.$value.replace('px', ''));
            if (!isNaN(num)) {
              const isGrid = num % gridBasePx === 0;
              const isMicro = allowedMicroOffsets.includes(num);
              
              if (!isGrid && !isMicro) {
                 console.error(`❌ [Math Violation] ${filePath} at "${fullPath}": Value "${child.$value}" breaks the ${gridBasePx}px grid and is not an allowed micro offset [${allowedMicroOffsets.join(', ')}].`);
                 hasError = true;
              }
            }
          }
        }
      }
      semanticLint(child, fullPath, filePath);
    }
  }
}

function validateTokenFile(fullPath: string) {
  if (!fs.existsSync(fullPath)) return;
  try {
    const content = fs.readFileSync(fullPath, 'utf8');
    const data = JSON.parse(content);
    const relPath = path.relative(contractsDir, fullPath);
    
    const valid = validateTokens(data);
    if (!valid) {
      console.error(`❌ [Schema Violation] ${relPath}`);
      console.error(ajv.errorsText(validateTokens.errors, { separator: '\n' }));
      hasError = true;
    } else {
      semanticLint(data, '', relPath);
      validateReferences(data, '', relPath);
      console.log(`✅ [Pass] ${relPath} complies with schema and semantic rules.`);
    }
  } catch (err: any) {
    console.error(`❌ [Parse Error] ${path.relative(contractsDir, fullPath)}: ${err.message}`);
    hasError = true;
  }
}

// 2. Validate token JSON files
function validateJsonFilesInDir(dir: string) {
  if (!fs.existsSync(dir)) return;
  
  const files = fs.readdirSync(dir, { withFileTypes: true });

  for (const file of files) {
    const fullPath = path.join(dir, file.name);

    if (file.isDirectory()) {
      validateJsonFilesInDir(fullPath);
    } else if (file.name.endsWith('.json')) {
      validateTokenFile(fullPath);
    }
  }
}

// 3. Validate component JSON files (Advanced Component Schema)
function validateComponentFilesInDir(dir: string) {
  if (!fs.existsSync(dir)) return;
  
  const files = fs.readdirSync(dir, { withFileTypes: true });

  for (const file of files) {
    const fullPath = path.join(dir, file.name);

    if (file.isDirectory()) {
      validateComponentFilesInDir(fullPath);
    } else if (file.name.endsWith('.json')) {
      try {
        const content = fs.readFileSync(fullPath, 'utf8');
        const data = JSON.parse(content);
        const relPath = path.relative(contractsDir, fullPath);
        
        let isValid = true;
        
        // Check slots
        if (!data.slots || !Array.isArray(data.slots) || data.slots.length === 0) {
          console.error(`❌ [Component Schema Violation] ${relPath}: Missing or empty "slots" array. All components must define slots (e.g. ["container"]).`);
          isValid = false;
          hasError = true;
        } else {
          const validSlots = data.slots;
          
          // Helper to check if block keys are valid slots
          const validateSlotsInBlock = (blockName: string, block: any) => {
            if (!block) return;
            for (const key in block) {
              if (blockName === 'variants' || blockName === 'modifiers' || blockName === 'contexts' || blockName === 'states') {
                for (const innerKey in block[key]) {
                  if (blockName === 'states' && /[:\[\]]/.test(key)) {
                    console.error(`❌ [Cross-Platform Violation] ${relPath} at "${blockName}.${key}": State key "${key}" contains DOM-specific selectors (:, [, ]). Use semantic state names (e.g. "focus", "disabled").`);
                    isValid = false;
                    hasError = true;
                  }
                  if (!validSlots.includes(innerKey)) {
                    console.error(`❌ [Component Schema Violation] ${relPath} at "${blockName}.${key}.${innerKey}": Invalid slot name "${innerKey}". Must be one of declared slots: [${validSlots.join(', ')}].`);
                    isValid = false;
                    hasError = true;
                  }
                }
              } else {
                if (!validSlots.includes(key)) {
                  console.error(`❌ [Component Schema Violation] ${relPath} at "${blockName}.${key}": Invalid slot name "${key}". Must be one of declared slots: [${validSlots.join(', ')}].`);
                  isValid = false;
                  hasError = true;
                }
              }
            }
          };

          validateSlotsInBlock('base', data.base);
          validateSlotsInBlock('variants', data.variants);
          validateSlotsInBlock('modifiers', data.modifiers);
          validateSlotsInBlock('contexts', data.contexts);
          validateSlotsInBlock('states', data.states);

          // Helper to check for hardcoded CSS values
          const validateHardcodedValues = (node: any, pathStr: string) => {
            if (typeof node !== 'object' || node === null) return;
            for (const key in node) {
              const fullPath = pathStr ? `${pathStr}.${key}` : key;
              const child = node[key];
              
              if (typeof child === 'object' && child !== null) {
                // Check if key is a forbidden CSS style
                if (forbiddenStyles.includes(key)) {
                  console.error(`❌ [Cross-Platform Violation] ${relPath} at "${fullPath}": Property "${key}" is a Web/CSS specific style. Use abstract semantic structures instead.`);
                  isValid = false;
                  hasError = true;
                }

                if ('$value' in child && typeof child.$value === 'string') {
                  const val = child.$value;
                  const rawVal = val.replace(/\{[^}]+\}/g, '');
                  // Rule 0: No space-separated shorthand values
                  if (child.$type !== 'fontFamily' && child.$type !== 'string' && child.$type !== 'transition' && rawVal.includes(' ')) {
                    console.error(`❌ [Cross-Platform Violation] ${relPath} at "${fullPath}": Value "${val}" contains space-separated shorthands. Deconstruct into object properties or semantic tokens.`);
                    isValid = false;
                    hasError = true;
                  }
                  // Rule 1: No hex colors or color functions
                  if (/(^|\s|:)(#[0-9a-fA-F]{3,8}|rgba?\(|hsla?\()/.test(rawVal)) {
                    console.error(`❌ [Design Rule Violation] ${relPath} at "${fullPath}": Hardcoded color "${val}" found. Use {color...} tokens instead.`);
                    isValid = false;
                    hasError = true;
                  }
                  // Rule 2: No raw units like px, em, rem
                  if (/\b\d+(\.\d+)?(px|em|rem|vh|vw)\b/.test(rawVal)) {
                    console.error(`❌ [Design Rule Violation] ${relPath} at "${fullPath}": Hardcoded dimension "${val}" found. Use {spacing...} or {radius...} tokens instead.`);
                    isValid = false;
                    hasError = true;
                  }
                  // Rule 3: No CSS-specific layout functions
                  if (/\b(repeat|minmax|calc)\(/.test(rawVal)) {
                    console.error(`❌ [Design Rule Violation] ${relPath} at "${fullPath}": Platform-specific CSS function "${val}" found. Abstract layout logic into semantic tokens or object structures.`);
                    isValid = false;
                    hasError = true;
                  }
                }
                validateHardcodedValues(child, fullPath);
              }
            }
          };

          validateHardcodedValues(data.base, 'base');
          validateHardcodedValues(data.variants, 'variants');
          validateHardcodedValues(data.modifiers, 'modifiers');
          validateHardcodedValues(data.contexts, 'contexts');
          validateHardcodedValues(data.states, 'states');

          // Run Reference Integrity Check
          validateReferences(data, '', relPath);
        }
        
        if (isValid) {
          console.log(`✅ [Pass] ${relPath} complies with Advanced Component Schema rules.`);
        }
      } catch (err: any) {
        console.error(`❌ [Parse Error] ${path.relative(contractsDir, fullPath)}: ${err.message}`);
        hasError = true;
      }
    }
  }
}

try {
  if (fs.existsSync(tokensDir)) validateJsonFilesInDir(tokensDir);
  if (fs.existsSync(primitivesDir)) validateJsonFilesInDir(primitivesDir);
  if (fs.existsSync(foundationsDir)) validateJsonFilesInDir(foundationsDir);
  if (fs.existsSync(layoutsTokensPath)) validateTokenFile(layoutsTokensPath);

  if (fs.existsSync(componentsDir)) validateComponentFilesInDir(componentsDir);
  if (fs.existsSync(path.join(layoutsDir, 'macro'))) validateComponentFilesInDir(path.join(layoutsDir, 'macro'));
  if (fs.existsSync(path.join(layoutsDir, 'micro'))) validateComponentFilesInDir(path.join(layoutsDir, 'micro'));

  if (hasError) {
    console.error('🚨 Validation Failed! Harness blocked the build.');
    process.exit(1);
  } else {
    console.log('🎉 All design tokens are strictly valid against DTCG schema!');
  }
} catch (error) {
  console.error('Validation engine crashed:', error);
  process.exit(1);
}
