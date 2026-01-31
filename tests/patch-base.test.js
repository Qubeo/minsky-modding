/**
 * Smoke tests for patch-base.js
 */

const assert = require('assert');
const fs = require('fs');
const path = require('path');

const { findGuiJsRoot } = require('../tools/patch-base');

function run() {
  const tests = [];
  let passed = 0;
  let failed = 0;

  // Test: findGuiJsRoot should locate gui-js directory
  try {
    const guiJsRoot = findGuiJsRoot();
    assert(guiJsRoot, 'findGuiJsRoot should return a path');
    assert(fs.existsSync(guiJsRoot), 'gui-js path should exist');

    const packageJson = path.join(guiJsRoot, 'package.json');
    assert(fs.existsSync(packageJson), 'gui-js should have package.json');

    console.log('  ✅ findGuiJsRoot locates gui-js correctly');
    console.log(`     Found: ${guiJsRoot}`);
    passed++;
  } catch (error) {
    console.log('  ❌ findGuiJsRoot test failed:', error.message);
    failed++;
  }

  // Test: findGuiJsRoot should check expected candidate locations
  try {
    const moddingRoot = path.resolve(__dirname, '../..');
    const expectedPath = path.join(moddingRoot, 'minsky', 'gui-js');
    const guiJsRoot = findGuiJsRoot();

    assert.strictEqual(guiJsRoot, expectedPath,
      'Should find gui-js in minsky-dev/minsky/gui-js structure');

    console.log('  ✅ findGuiJsRoot checks correct structure');
    passed++;
  } catch (error) {
    console.log('  ❌ Structure validation failed:', error.message);
    failed++;
  }

  return {
    total: passed + failed,
    passed,
    failed
  };
}

module.exports = { run };
