/**
 * Smoke tests for install-mod.js functionality
 * These are basic validation tests, not full integration tests
 */

const assert = require('assert');
const fs = require('fs');
const path = require('path');

function run() {
  let passed = 0;
  let failed = 0;

  // Test: Verify install-mod.js exists and is valid JavaScript
  try {
    const installModPath = path.join(__dirname, '../tools/install-mod.js');
    assert(fs.existsSync(installModPath), 'install-mod.js should exist');

    // Just check if file exists and is readable (don't require it, as it runs main code)
    const content = fs.readFileSync(installModPath, 'utf8');
    assert(content.length > 0, 'install-mod.js should have content');

    console.log('  ✅ install-mod.js exists and is readable');
    passed++;
  } catch (error) {
    console.log('  ❌ install-mod.js validation failed:', error.message);
    failed++;
  }

  // Test: Verify patch-base.js exports required functions
  try {
    const patchBase = require('../tools/patch-base');
    assert(typeof patchBase.isPatched === 'function', 'isPatched should be a function');
    assert(typeof patchBase.applyPatches === 'function', 'applyPatches should be a function');
    assert(typeof patchBase.findGuiJsRoot === 'function', 'findGuiJsRoot should be a function');

    console.log('  ✅ patch-base.js exports required functions');
    passed++;
  } catch (error) {
    console.log('  ❌ patch-base.js exports validation failed:', error.message);
    failed++;
  }

  // Test: Verify generate-mod-config.js exists and is valid
  try {
    const generateConfigPath = path.join(__dirname, '../tools/generate-mod-config.js');
    assert(fs.existsSync(generateConfigPath), 'generate-mod-config.js should exist');

    console.log('  ✅ generate-mod-config.js exists');
    passed++;
  } catch (error) {
    console.log('  ❌ generate-mod-config.js validation failed:', error.message);
    failed++;
  }

  return {
    total: passed + failed,
    passed,
    failed
  };
}

module.exports = { run };
