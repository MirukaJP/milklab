import * as fs from 'fs';
import * as path from 'path';

/**
 * sync-guards.ts
 * 
 * 仕様（Contracts）に変更・追加があった際に、
 * 防壁スクリプト（hardcode-sentinel, validator, transpiler）およびテンプレートの同期と整合性検証を自律実行するスクリプト。
 */

const ROOT_DIR = path.resolve(__dirname, '../../');
const CONTRACTS_DIR = path.resolve(ROOT_DIR, 'design/contracts');
const TEMPLATES_DIR = path.resolve(__dirname, 'templates/contracts');
const RULES_FILE = path.join(CONTRACTS_DIR, 'rules.json');
const TEMPLATE_RULES_FILE = path.join(TEMPLATES_DIR, 'rules.json');

console.log('🔄 [Sync-Guards] Starting Contracts & Harness Guard Synchronization...');

let syncCount = 0;
let issueCount = 0;

// 1. Synchronize rules.json with templates/contracts/rules.json
if (fs.existsSync(RULES_FILE)) {
  try {
    const activeRules = JSON.parse(fs.readFileSync(RULES_FILE, 'utf8'));
    
    if (fs.existsSync(TEMPLATES_DIR)) {
      if (fs.existsSync(TEMPLATE_RULES_FILE)) {
        const templateRules = JSON.parse(fs.readFileSync(TEMPLATE_RULES_FILE, 'utf8'));
        const activeStr = JSON.stringify(activeRules, null, 2);
        const templateStr = JSON.stringify(templateRules, null, 2);

        if (activeStr !== templateStr) {
          fs.writeFileSync(TEMPLATE_RULES_FILE, activeStr, 'utf8');
          console.log('  ✅ Synchronized active rules.json -> templates/contracts/rules.json');
          syncCount++;
        }
      }
    }

    // Validate rules.json structure
    if (!activeRules.allowedUnits || !activeRules.allowedUnits.spacing) {
      console.warn('  ⚠️ Warning: rules.json does not contain allowedUnits.spacing definition.');
      issueCount++;
    }
  } catch (e: any) {
    console.error(`  ❌ Error reading rules.json: ${e.message}`);
    issueCount++;
  }
}

// 2. Synchronize Tokens with templates/contracts/tokens/
const activeTokensDir = path.join(CONTRACTS_DIR, 'tokens');
const templateTokensDir = path.join(TEMPLATES_DIR, 'tokens');

if (fs.existsSync(activeTokensDir) && fs.existsSync(templateTokensDir)) {
  const activeTokenFiles = fs.readdirSync(activeTokensDir).filter(f => f.endsWith('.json'));
  for (const file of activeTokenFiles) {
    const activeFilePath = path.join(activeTokensDir, file);
    const templateFilePath = path.join(templateTokensDir, file);

    if (!fs.existsSync(templateFilePath)) {
      fs.copyFileSync(activeFilePath, templateFilePath);
      console.log(`  ✅ Added new token contract to templates: ${file}`);
      syncCount++;
    } else {
      const activeContent = fs.readFileSync(activeFilePath, 'utf8');
      const templateContent = fs.readFileSync(templateFilePath, 'utf8');
      if (activeContent !== templateContent) {
        fs.copyFileSync(activeFilePath, templateFilePath);
        console.log(`  ✅ Synchronized token contract -> templates: ${file}`);
        syncCount++;
      }
    }
  }
}

// 3. Synchronize Components with templates/contracts/components/
const activeComponentsDir = path.join(CONTRACTS_DIR, 'components');
const templateComponentsDir = path.join(TEMPLATES_DIR, 'components');

if (fs.existsSync(activeComponentsDir) && fs.existsSync(templateComponentsDir)) {
  const activeCompFiles = fs.readdirSync(activeComponentsDir).filter(f => f.endsWith('.json'));
  for (const file of activeCompFiles) {
    const activeFilePath = path.join(activeComponentsDir, file);
    const templateFilePath = path.join(templateComponentsDir, file);

    if (!fs.existsSync(templateFilePath)) {
      fs.copyFileSync(activeFilePath, templateFilePath);
      console.log(`  ✅ Added new component contract to templates: ${file}`);
      syncCount++;
    } else {
      const activeContent = fs.readFileSync(activeFilePath, 'utf8');
      const templateContent = fs.readFileSync(templateFilePath, 'utf8');
      if (activeContent !== templateContent) {
        fs.copyFileSync(activeFilePath, templateFilePath);
        console.log(`  ✅ Synchronized component contract -> templates: ${file}`);
        syncCount++;
      }
    }
  }
}

// 4. Verify Sentinel Guard Boundary & Allowed Units Integrity
if (fs.existsSync(RULES_FILE)) {
  const rules = JSON.parse(fs.readFileSync(RULES_FILE, 'utf8'));
  const allowedSpacingUnits: string[] = rules.allowedUnits?.spacing || [];
  
  console.log(`  🛡️  Sentinel Guard Active Units: [${allowedSpacingUnits.join(', ')}]`);
  console.log(`  🛡️  Sentinel Guard Forbidden Styles: [${(rules.forbiddenStyles || []).join(', ')}]`);
}

console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
if (issueCount > 0) {
  console.error(`🚨 [Sync-Guards] Completed with ${issueCount} issues. Please review.`);
  process.exit(1);
} else {
  console.log(`✨ [Sync-Guards] Synchronization complete! ${syncCount} items synchronized. Guards are up to date.`);
}
