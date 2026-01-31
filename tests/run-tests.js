#!/usr/bin/env node

/**
 * Simple test runner for modding tools
 * Runs all test files in this directory
 */

const fs = require('fs');
const path = require('path');

const testsDir = __dirname;
const testFiles = fs.readdirSync(testsDir)
  .filter(f => f.endsWith('.test.js') && f !== 'run-tests.js');

console.log('Running tests...\n');

let totalTests = 0;
let passedTests = 0;
let failedTests = 0;

for (const testFile of testFiles) {
  console.log(`\n📝 ${testFile}`);
  console.log('─'.repeat(50));

  try {
    const testModule = require(path.join(testsDir, testFile));

    if (typeof testModule.run === 'function') {
      const result = testModule.run();
      totalTests += result.total || 0;
      passedTests += result.passed || 0;
      failedTests += result.failed || 0;
    } else {
      console.warn(`⚠️  ${testFile} does not export a run() function`);
    }
  } catch (error) {
    console.error(`❌ Failed to run ${testFile}:`, error.message);
    failedTests++;
    totalTests++;
  }
}

console.log('\n' + '='.repeat(50));
console.log(`\n📊 Test Results:`);
console.log(`   Total: ${totalTests}`);
console.log(`   ✅ Passed: ${passedTests}`);
console.log(`   ❌ Failed: ${failedTests}`);

if (failedTests === 0 && totalTests > 0) {
  console.log('\n🎉 All tests passed!\n');
  process.exit(0);
} else if (totalTests === 0) {
  console.log('\n⚠️  No tests found.\n');
  process.exit(0);
} else {
  console.log('\n💔 Some tests failed.\n');
  process.exit(1);
}
