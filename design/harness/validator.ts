import * as fs from 'fs';
import * as path from 'path';
import Ajv from 'ajv';
import {
  CONTRACTS_DIR,
  LEGACY_TOKENS_DIR,
  PRIMITIVES_DIR,
  FOUNDATIONS_DIR,
  LAYOUTS_DIR,
  buildDefinedTokenKeySet,
  listContractDirs,
  loadJsonSafe
} from './core/contract-loader';

console.log('🔍 Starting Strict JSON Schema Validation (DTCG Tokens & Component Contracts)...');

const ajv = new Ajv({ allErrors: true, strictTypes: false });
const layoutsTokensPath = path.join(LAYOUTS_DIR, 'tokens.json');

// 1. Load Schemas
const tokenSchemaPath = path.join(CONTRACTS_DIR, 'tokens.schema.json');
const componentSchemaPath = path.join(CONTRACTS_DIR, 'components.schema.json');

let tokenSchema: any;
let componentSchema: any;
try {
  tokenSchema = JSON.parse(fs.readFileSync(tokenSchemaPath, 'utf8'));
  componentSchema = JSON.parse(fs.readFileSync(componentSchemaPath, 'utf8'));
} catch {
  console.error(`❌ Failed to load schemas in: ${CONTRACTS_DIR}`);
  process.exit(1);
}

const validateTokens = ajv.compile(tokenSchema);
const validateComponents = ajv.compile(componentSchema);
let hasError = false;

// 1.5 Load Rules & Token Dictionary
const rules = loadJsonSafe<Record<string, any>>(path.join(CONTRACTS_DIR, 'rules.json'), {});
const forbiddenKeys: string[] = rules.namingRules?.forbiddenKeys || [];
const forbiddenStyles: string[] = rules.forbiddenStyles || [];
const gridBasePx: number = rules.spacingRules?.gridBasePx || 4;
const allowedMicroOffsets: number[] = rules.spacingRules?.allowedMicroOffsets || [];

const definedTokenKeys = buildDefinedTokenKeySet();

function validateReferences(node: any, pathStr: string, filePath: string): boolean {
  if (typeof node !== 'object' || node === null) return true;
  let valid = true;

  for (const key in node) {
    const fullPath = pathStr ? `${pathStr}.${key}` : key;
    const child = node[key];

    if (key === '$mixin' && typeof child === 'string') {
      const match = child.match(/^\{(.+)\}$/);
      if (match) {
        const ref = match[1];
        if (!definedTokenKeys.has(ref) && !definedTokenKeys.has(ref.replace(/\./g, '-'))) {
          console.error(`❌ [Reference Error] ${filePath} at "${fullPath}": Undefined mixin reference "${child}". Target "${ref}" does not exist in design tokens.`);
          hasError = true;
          valid = false;
        }
      }
    } else if (typeof child === 'string') {
      const regex = /\{([^}]+)\}/g;
      let m: RegExpExecArray | null;
      while ((m = regex.exec(child)) !== null) {
        const ref = m[1];
        if (!definedTokenKeys.has(ref) && !definedTokenKeys.has(ref.replace(/\./g, '-'))) {
          console.error(`❌ [Reference Error] ${filePath} at "${fullPath}": Undefined token reference "{${ref}}". Target does not exist in design tokens.`);
          hasError = true;
          valid = false;
        }
      }
    } else if (typeof child === 'object' && child !== null) {
      if (!validateReferences(child, fullPath, filePath)) valid = false;
    }
  }
  return valid;
}

function semanticLint(node: any, pathStr: string, filePath: string): void {
  if (typeof node !== 'object' || node === null) return;

  for (const key in node) {
    const fullPath = pathStr ? `${pathStr}.${key}` : key;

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

        const isExcludedPath =
          fullPath.includes('borderRadius') ||
          fullPath.includes('font') ||
          fullPath.includes('lineHeight') ||
          fullPath.includes('blur');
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

function validateTokenFile(fullPath: string): void {
  if (!fs.existsSync(fullPath)) return;
  try {
    const content = fs.readFileSync(fullPath, 'utf8');
    const data = JSON.parse(content);
    const relPath = path.relative(CONTRACTS_DIR, fullPath);

    const valid = validateTokens(data);
    if (!valid) {
      console.error(`❌ [Schema Violation] ${relPath}`);
      console.error(ajv.errorsText(validateTokens.errors, { separator: '\n' }));
      hasError = true;
    } else {
      semanticLint(data, '', relPath);
      const refsOk = validateReferences(data, '', relPath);
      if (refsOk) {
        console.log(`✅ [Pass] ${relPath} complies with schema and semantic rules.`);
      }
    }
  } catch (err: any) {
    console.error(`❌ [Parse Error] ${path.relative(CONTRACTS_DIR, fullPath)}: ${err.message}`);
    hasError = true;
  }
}

function validateJsonFilesInDir(dir: string): void {
  if (!fs.existsSync(dir)) return;
  for (const file of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, file.name);
    if (file.isDirectory()) {
      validateJsonFilesInDir(fullPath);
    } else if (file.name.endsWith('.json')) {
      validateTokenFile(fullPath);
    }
  }
}

function validateComponentFilesInDir(dir: string): void {
  if (!fs.existsSync(dir)) return;

  for (const file of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, file.name);

    if (file.isDirectory()) {
      validateComponentFilesInDir(fullPath);
    } else if (file.name.endsWith('.json')) {
      try {
        const content = fs.readFileSync(fullPath, 'utf8');
        const data = JSON.parse(content);
        const relPath = path.relative(CONTRACTS_DIR, fullPath);
        let isValid = true;

        // 1. Strict AJV Component Schema Validation
        const schemaValid = validateComponents(data);
        if (!schemaValid) {
          console.error(`❌ [Component AJV Schema Violation] ${relPath}`);
          console.error(ajv.errorsText(validateComponents.errors, { separator: '\n' }));
          isValid = false;
          hasError = true;
        }

        // 2. Slot Integrity Validation
        if (!data.slots || !Array.isArray(data.slots) || data.slots.length === 0) {
          console.error(`❌ [Component Schema Violation] ${relPath}: Missing or empty "slots" array.`);
          isValid = false;
          hasError = true;
        } else {
          const validSlots: string[] = data.slots;

          const validateSlotsInBlock = (blockName: string, block: any) => {
            if (!block) return;
            for (const key in block) {
              if (blockName === 'variants' || blockName === 'modifiers' || blockName === 'contexts' || blockName === 'states') {
                for (const innerKey in block[key]) {
                  if (blockName === 'states' && /[:[\]]/.test(key)) {
                    console.error(`❌ [Cross-Platform Violation] ${relPath} at "${blockName}.${key}": State key "${key}" contains DOM-specific selectors.`);
                    isValid = false;
                    hasError = true;
                  }
                  if (!validSlots.includes(innerKey)) {
                    console.error(`❌ [Component Schema Violation] ${relPath} at "${blockName}.${key}.${innerKey}": Invalid slot name "${innerKey}". Declared slots: [${validSlots.join(', ')}].`);
                    isValid = false;
                    hasError = true;
                  }
                }
              } else {
                if (!validSlots.includes(key)) {
                  console.error(`❌ [Component Schema Violation] ${relPath} at "${blockName}.${key}": Invalid slot name "${key}". Declared slots: [${validSlots.join(', ')}].`);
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

          const validateHardcodedValues = (node: any, pathStr: string) => {
            if (typeof node !== 'object' || node === null) return;
            for (const key in node) {
              const fullPathKey = pathStr ? `${pathStr}.${key}` : key;
              const child = node[key];

              if (typeof child === 'object' && child !== null) {
                if (forbiddenStyles.includes(key)) {
                  console.error(`❌ [Cross-Platform Violation] ${relPath} at "${fullPathKey}": Property "${key}" is a Web/CSS specific style.`);
                  isValid = false;
                  hasError = true;
                }

                if ('$value' in child && typeof child.$value === 'string') {
                  const val = child.$value;
                  const rawVal = val.replace(/\{[^}]+\}/g, '');
                  if (child.$type !== 'fontFamily' && child.$type !== 'string' && child.$type !== 'transition' && rawVal.includes(' ')) {
                    console.error(`❌ [Cross-Platform Violation] ${relPath} at "${fullPathKey}": Value "${val}" contains space-separated shorthands.`);
                    isValid = false;
                    hasError = true;
                  }
                  if (/(^|\s|:)(#[0-9a-fA-F]{3,8}|rgba?\(|hsla?\()/.test(rawVal)) {
                    console.error(`❌ [Design Rule Violation] ${relPath} at "${fullPathKey}": Hardcoded color "${val}" found.`);
                    isValid = false;
                    hasError = true;
                  }
                  if (/\b\d+(\.\d+)?(px|em|rem|vh|vw)\b/.test(rawVal)) {
                    console.error(`❌ [Design Rule Violation] ${relPath} at "${fullPathKey}": Hardcoded dimension "${val}" found.`);
                    isValid = false;
                    hasError = true;
                  }
                  if (/\b(repeat|minmax|calc)\(/.test(rawVal)) {
                    console.error(`❌ [Design Rule Violation] ${relPath} at "${fullPathKey}": Platform-specific CSS function "${val}" found.`);
                    isValid = false;
                    hasError = true;
                  }
                }
                validateHardcodedValues(child, fullPathKey);
              }
            }
          };

          validateHardcodedValues(data.base, 'base');
          validateHardcodedValues(data.variants, 'variants');
          validateHardcodedValues(data.modifiers, 'modifiers');
          validateHardcodedValues(data.contexts, 'contexts');
          validateHardcodedValues(data.states, 'states');

          if (!validateReferences(data, '', relPath)) {
            isValid = false;
          }
        }

        if (isValid) {
          console.log(`✅ [Pass] ${relPath} complies with Strict AJV & Component Schema rules.`);
        }
      } catch (err: any) {
        console.error(`❌ [Parse Error] ${path.relative(CONTRACTS_DIR, fullPath)}: ${err.message}`);
        hasError = true;
      }
    }
  }
}

try {
  if (fs.existsSync(LEGACY_TOKENS_DIR)) validateJsonFilesInDir(LEGACY_TOKENS_DIR);
  if (fs.existsSync(PRIMITIVES_DIR)) validateJsonFilesInDir(PRIMITIVES_DIR);
  if (fs.existsSync(FOUNDATIONS_DIR)) validateJsonFilesInDir(FOUNDATIONS_DIR);
  if (fs.existsSync(layoutsTokensPath)) validateTokenFile(layoutsTokensPath);

  for (const dir of listContractDirs()) {
    validateComponentFilesInDir(dir);
  }

  if (hasError) {
    console.error('🚨 Validation Failed! Harness blocked the build.');
    process.exit(1);
  } else {
    console.log('🎉 All design tokens and component contracts are strictly valid against DTCG & AJV schemas!');
  }
} catch (error) {
  console.error('Validation engine crashed:', error);
  process.exit(1);
}
