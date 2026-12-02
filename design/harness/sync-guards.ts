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

// Helper to sync directories recursively (including pruning removed files/dirs)
function syncDirectory(activeDir: string, templateDir: string, label: string) {
  if (!fs.existsSync(activeDir)) {
    if (fs.existsSync(templateDir)) {
      fs.rmSync(templateDir, { recursive: true, force: true });
      console.log(`  🗑️  Removed obsolete template directory: ${path.relative(TEMPLATES_DIR, templateDir)}`);
      syncCount++;
    }
    return;
  }
  if (!fs.existsSync(templateDir)) fs.mkdirSync(templateDir, { recursive: true });

  const activeEntries = fs.readdirSync(activeDir, { withFileTypes: true });
  const activeNames = new Set(activeEntries.map(e => e.name));

  // Prune removed files/directories from templates
  for (const tEntry of fs.readdirSync(templateDir, { withFileTypes: true })) {
    if (!activeNames.has(tEntry.name)) {
      const stalePath = path.join(templateDir, tEntry.name);
      fs.rmSync(stalePath, { recursive: true, force: true });
      console.log(`  🗑️  Pruned removed ${label} template: ${path.relative(TEMPLATES_DIR, stalePath)}`);
      syncCount++;
    }
  }

  for (const entry of activeEntries) {
    const activePath = path.join(activeDir, entry.name);
    const templatePath = path.join(templateDir, entry.name);

    if (entry.isDirectory()) {
      syncDirectory(activePath, templatePath, label);
    } else if (entry.name.endsWith('.json')) {
      if (!fs.existsSync(templatePath)) {
        fs.copyFileSync(activePath, templatePath);
        console.log(`  ✅ Added new ${label} contract to templates: ${path.relative(CONTRACTS_DIR, activePath)}`);
        syncCount++;
      } else {
        const activeContent = fs.readFileSync(activePath, 'utf8');
        const templateContent = fs.readFileSync(templatePath, 'utf8');
        if (activeContent !== templateContent) {
          fs.copyFileSync(activePath, templatePath);
          console.log(`  ✅ Synchronized ${label} contract -> templates: ${path.relative(CONTRACTS_DIR, activePath)}`);
          syncCount++;
        }
      }
    }
  }
}

// 2. Synchronize Schema files & Active Contracts with Templates
for (const schemaFile of ['components.schema.json', 'tokens.schema.json']) {
  const activeSchema = path.join(CONTRACTS_DIR, schemaFile);
  const templateSchema = path.join(TEMPLATES_DIR, schemaFile);
  if (fs.existsSync(activeSchema)) {
    const activeContent = fs.readFileSync(activeSchema, 'utf8');
    const templateContent = fs.existsSync(templateSchema) ? fs.readFileSync(templateSchema, 'utf8') : '';
    if (activeContent !== templateContent) {
      fs.copyFileSync(activeSchema, templateSchema);
      console.log(`  ✅ Synchronized schema -> templates: ${schemaFile}`);
      syncCount++;
    }
  }
}

syncDirectory(path.join(CONTRACTS_DIR, 'primitives'), path.join(TEMPLATES_DIR, 'primitives'), 'primitives');
syncDirectory(path.join(CONTRACTS_DIR, 'foundations'), path.join(TEMPLATES_DIR, 'foundations'), 'foundations');
syncDirectory(path.join(CONTRACTS_DIR, 'layouts'), path.join(TEMPLATES_DIR, 'layouts'), 'layouts');
syncDirectory(path.join(CONTRACTS_DIR, 'components'), path.join(TEMPLATES_DIR, 'components'), 'components');
syncDirectory(path.join(CONTRACTS_DIR, 'tokens'), path.join(TEMPLATES_DIR, 'tokens'), 'tokens');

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
