import * as fs from 'fs';
import * as path from 'path';

const ROOT_DIR = path.resolve(__dirname, '../../');
const BRANDS_DIR = path.join(ROOT_DIR, 'brands');
const CONTRACTS_DIR = path.join(ROOT_DIR, 'design/contracts');

function copyDirSync(src: string, dest: string) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dest, { recursive: true });
  const entries = fs.readdirSync(src, { withFileTypes: true });
  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDirSync(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

function listBrands() {
  if (!fs.existsSync(BRANDS_DIR)) {
    console.log('ℹ️ No brands directory found.');
    return;
  }
  const entries = fs.readdirSync(BRANDS_DIR, { withFileTypes: true });
  const brands = entries.filter(e => e.isDirectory()).map(e => e.name);
  console.log('📦 Saved Brands:');
  if (brands.length === 0) {
    console.log('  (None)');
  } else {
    for (const b of brands) {
      console.log(`  - ${b}`);
    }
  }
}

function saveBrand(brandName: string) {
  if (!brandName) {
    console.error('🚨 Error: Please specify a brand name to save. Example: npm run brand:save milklab');
    process.exit(1);
  }
  const targetDir = path.join(BRANDS_DIR, brandName);
  const targetContractsDir = path.join(targetDir, 'contracts');

  fs.mkdirSync(targetDir, { recursive: true });

  const rootBrandMd = path.join(ROOT_DIR, 'BRAND.md');
  if (fs.existsSync(rootBrandMd)) {
    fs.copyFileSync(rootBrandMd, path.join(targetDir, 'BRAND.md'));
    console.log(`✅ Copied BRAND.md -> brands/${brandName}/BRAND.md`);
  }

  const tokensSrc = path.join(CONTRACTS_DIR, 'tokens');
  const tokensDest = path.join(targetContractsDir, 'tokens');
  if (fs.existsSync(tokensSrc)) {
    copyDirSync(tokensSrc, tokensDest);
    console.log(`✅ Copied contracts/tokens -> brands/${brandName}/contracts/tokens`);
  }

  const componentsSrc = path.join(CONTRACTS_DIR, 'components');
  const componentsDest = path.join(targetContractsDir, 'components');
  if (fs.existsSync(componentsSrc)) {
    copyDirSync(componentsSrc, componentsDest);
    console.log(`✅ Copied contracts/components -> brands/${brandName}/contracts/components`);
  }

  console.log(`🎉 Successfully saved brand "${brandName}"!`);
}

function loadBrand(brandName: string) {
  if (!brandName) {
    console.error('🚨 Error: Please specify a brand name to load. Example: npm run brand:load milklab');
    process.exit(1);
  }
  const sourceDir = path.join(BRANDS_DIR, brandName);
  if (!fs.existsSync(sourceDir)) {
    console.error(`🚨 Error: Brand "${brandName}" not found at brands/${brandName}`);
    process.exit(1);
  }

  const sourceBrandMd = path.join(sourceDir, 'BRAND.md');
  const rootBrandMd = path.join(ROOT_DIR, 'BRAND.md');
  if (fs.existsSync(sourceBrandMd)) {
    fs.copyFileSync(sourceBrandMd, rootBrandMd);
    console.log(`✅ Loaded brands/${brandName}/BRAND.md -> BRAND.md`);
  }

  const tokensSrc = path.join(sourceDir, 'contracts/tokens');
  const tokensDest = path.join(CONTRACTS_DIR, 'tokens');
  if (fs.existsSync(tokensSrc)) {
    copyDirSync(tokensSrc, tokensDest);
    console.log(`✅ Loaded brands/${brandName}/contracts/tokens -> design/contracts/tokens`);
  }

  const componentsSrc = path.join(sourceDir, 'contracts/components');
  const componentsDest = path.join(CONTRACTS_DIR, 'components');
  if (fs.existsSync(componentsSrc)) {
    copyDirSync(componentsSrc, componentsDest);
    console.log(`✅ Loaded brands/${brandName}/contracts/components -> design/contracts/components`);
  }

  console.log(`🎉 Successfully loaded and activated brand "${brandName}"! Run "npm run start" to build.`);
}

function clearContracts() {
  if (fs.existsSync(CONTRACTS_DIR)) {
    fs.rmSync(CONTRACTS_DIR, { recursive: true, force: true });
    console.log('🗑️ Cleared design/contracts directory.');
  }
}

const args = process.argv.slice(2);
const command = args[0];
const arg1 = args[1];

switch (command) {
  case 'list':
    listBrands();
    break;
  case 'save':
    saveBrand(arg1);
    break;
  case 'load':
    loadBrand(arg1);
    break;
  case 'clear':
    clearContracts();
    break;
  default:
    console.log('Usage:');
    console.log('  tsx brand-manager.ts list');
    console.log('  tsx brand-manager.ts save <brand-name>');
    console.log('  tsx brand-manager.ts load <brand-name>');
    console.log('  tsx brand-manager.ts clear');
    break;
}

