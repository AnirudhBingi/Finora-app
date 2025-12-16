/**
 * Verify Node.js heap size is set correctly
 * Run this to check if --max-old-space-size is being applied
 */

const v8 = require('v8');

const heapSizeLimit = v8.getHeapStatistics().heap_size_limit;
const heapSizeLimitMB = Math.round(heapSizeLimit / 1024 / 1024);
const heapSizeLimitGB = (heapSizeLimitMB / 1024).toFixed(2);

console.log('\n========================================');
console.log('  Node.js Heap Size Verification');
console.log('========================================\n');
console.log(`Heap Size Limit: ${heapSizeLimitMB} MB (${heapSizeLimitGB} GB)`);
console.log('\nExpected values:');
console.log('  - Default: ~1.5-2 GB');
console.log('  - With --max-old-space-size=8192: ~8 GB');
console.log('  - With --max-old-space-size=12288: ~12 GB');
console.log('\nIf the value is still ~2GB, the flag is not being applied.');
console.log('Make sure you are using: npm start (not npx expo start)\n');

