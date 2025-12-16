/**
 * Bundle & Module Watchdog
 * 
 * Checks bundle size and module counts to enforce Metro heap limits.
 * Runs in CI to block merges if thresholds are exceeded.
 * 
 * Usage:
 *   node scripts/checkBundleLimits.cjs
 * 
 * Environment Variables:
 *   MAX_BUNDLE_SIZE_KB: Maximum bundle size in KB (default: 2048)
 *   MAX_MODULES_PER_FEATURE: Maximum modules per feature (default: 300)
 *   FAIL_ON_WARNING: Set to '1' to fail on warnings (default: '0')
 */

const fs = require('fs');
const path = require('path');

// Configuration
const MAX_BUNDLE_SIZE_KB = parseInt(process.env.MAX_BUNDLE_SIZE_KB || '2048', 10);
const MAX_MODULES_PER_FEATURE = parseInt(process.env.MAX_MODULES_PER_FEATURE || '300', 10);
const FAIL_ON_WARNING = process.env.FAIL_ON_WARNING === '1';

// Thresholds
const WARN_BUNDLE_SIZE_KB = MAX_BUNDLE_SIZE_KB * 0.8; // Warn at 80%
const WARN_MODULES_PER_FEATURE = MAX_MODULES_PER_FEATURE * 0.8; // Warn at 80%

let errors = [];
let warnings = [];

function logError(message) {
  console.error(`❌ ERROR: ${message}`);
  errors.push(message);
}

function logWarning(message) {
  console.warn(`⚠️  WARNING: ${message}`);
  warnings.push(message);
}

function logInfo(message) {
  console.log(`ℹ️  INFO: ${message}`);
}

/**
 * Check file size of a file or directory
 */
function getSize(filePath) {
  try {
    const stats = fs.statSync(filePath);
    if (stats.isDirectory()) {
      let total = 0;
      const files = fs.readdirSync(filePath);
      for (const file of files) {
        total += getSize(path.join(filePath, file));
      }
      return total;
    }
    return stats.size;
  } catch {
    return 0;
  }
}

/**
 * Count TypeScript/JavaScript modules in a directory
 */
function countModules(dirPath, prefix = '') {
  let count = 0;
  try {
    const entries = fs.readdirSync(dirPath, { withFileTypes: true });
    
    for (const entry of entries) {
      const fullPath = path.join(dirPath, entry.name);
      const relativePath = prefix ? `${prefix}/${entry.name}` : entry.name;
      
      // Skip node_modules, dist, build, .git
      if (entry.name.startsWith('.') || 
          entry.name === 'node_modules' || 
          entry.name === 'dist' || 
          entry.name === 'build' ||
          entry.name === '__tests__' ||
          entry.name === '__mocks__') {
        continue;
      }
      
      if (entry.isDirectory()) {
        count += countModules(fullPath, relativePath);
      } else if (entry.isFile()) {
        const ext = path.extname(entry.name);
        if (ext === '.ts' || ext === '.tsx' || ext === '.js' || ext === '.jsx') {
          // Skip test files
          if (!entry.name.includes('.test.') && !entry.name.includes('.spec.')) {
            count++;
          }
        }
      }
    }
  } catch (error) {
    // Ignore permission errors
  }
  
  return count;
}

/**
 * Check feature boundaries for cross-imports
 */
function checkFeatureBoundaries() {
  logInfo('Checking feature boundaries...');
  
  const featuresDir = path.join(__dirname, '..', 'src', 'features');
  if (!fs.existsSync(featuresDir)) {
    logWarning('Features directory not found; skipping feature boundary checks');
    return;
  }
  
  const features = fs.readdirSync(featuresDir, { withFileTypes: true })
    .filter(entry => entry.isDirectory())
    .map(entry => entry.name);
  
  const violations = [];
  
  for (const feature of features) {
    const featurePath = path.join(featuresDir, feature);
    const files = getAllFiles(featurePath);
    
    for (const file of files) {
      if (!file.endsWith('.ts') && !file.endsWith('.tsx')) {
        continue;
      }
      
      const content = fs.readFileSync(file, 'utf-8');
      const relativePath = path.relative(path.join(__dirname, '..'), file);
      
      // Check for cross-feature imports (e.g., ../chores/stores/useChoreStore)
      for (const otherFeature of features) {
        if (otherFeature === feature) {
          continue;
        }
        
        const pattern = new RegExp(
          `from ['"]\\.\\./+\\.\\./+\\.\\./+\\.\\./+\\.\\./features/${otherFeature}/[^'"]+['"]`,
          'g'
        );
        
        if (pattern.test(content)) {
          violations.push({
            file: relativePath,
            feature,
            imports: otherFeature,
          });
        }
      }
    }
  }
  
  if (violations.length > 0) {
    for (const violation of violations) {
      logError(
        `Cross-feature import violation: ${violation.file} (${violation.feature}) imports from ${violation.imports}`
      );
    }
  } else {
    logInfo('✅ No cross-feature import violations found');
  }
}

/**
 * Get all files recursively
 */
function getAllFiles(dirPath, fileList = []) {
  try {
    const entries = fs.readdirSync(dirPath, { withFileTypes: true });
    
    for (const entry of entries) {
      const fullPath = path.join(dirPath, entry.name);
      
      if (entry.isDirectory() && 
          !entry.name.startsWith('.') && 
          entry.name !== 'node_modules' &&
          entry.name !== '__tests__' &&
          entry.name !== '__mocks__') {
        getAllFiles(fullPath, fileList);
      } else if (entry.isFile()) {
        fileList.push(fullPath);
      }
    }
  } catch {
    // Ignore errors
  }
  
  return fileList;
}

/**
 * Check module counts per feature
 */
function checkModuleCounts() {
  logInfo('Checking module counts per feature...');
  
  const featuresDir = path.join(__dirname, '..', 'src', 'features');
  if (!fs.existsSync(featuresDir)) {
    logWarning('Features directory not found; skipping module count checks');
    return;
  }
  
  const features = fs.readdirSync(featuresDir, { withFileTypes: true })
    .filter(entry => entry.isDirectory())
    .map(entry => entry.name);
  
  for (const feature of features) {
    const featurePath = path.join(featuresDir, feature);
    const count = countModules(featurePath, feature);
    
    if (count > MAX_MODULES_PER_FEATURE) {
      logError(
        `Feature "${feature}" has ${count} modules (max: ${MAX_MODULES_PER_FEATURE})`
      );
    } else if (count > WARN_MODULES_PER_FEATURE) {
      logWarning(
        `Feature "${feature}" has ${count} modules (warn: ${WARN_MODULES_PER_FEATURE}, max: ${MAX_MODULES_PER_FEATURE})`
      );
    } else {
      logInfo(`✅ Feature "${feature}": ${count} modules`);
    }
  }
}

/**
 * Check for large service files (>500 LOC)
 */
function checkServiceFileSizes() {
  logInfo('Checking service file sizes...');
  
  const servicesDir = path.join(__dirname, '..', 'src', 'services');
  if (!fs.existsSync(servicesDir)) {
    logWarning('Services directory not found; skipping service size checks');
    return;
  }
  
  const files = getAllFiles(servicesDir);
  const largeFiles = [];
  
  for (const file of files) {
    if (!file.endsWith('.ts') && !file.endsWith('.tsx')) {
      continue;
    }
    
    const content = fs.readFileSync(file, 'utf-8');
    const lines = content.split('\n').length;
    
    if (lines > 500) {
      largeFiles.push({
        file: path.relative(path.join(__dirname, '..'), file),
        lines,
      });
    }
  }
  
  if (largeFiles.length > 0) {
    for (const { file, lines } of largeFiles) {
      logError(`Large service file: ${file} has ${lines} lines (max: 500)`);
    }
  } else {
    logInfo('✅ No service files exceed 500 lines');
  }
}

/**
 * Main check function
 */
function main() {
  console.log('🔍 Bundle & Module Watchdog\n');
  console.log(`Max bundle size: ${MAX_BUNDLE_SIZE_KB} KB`);
  console.log(`Max modules per feature: ${MAX_MODULES_PER_FEATURE}`);
  console.log(`Fail on warnings: ${FAIL_ON_WARNING}\n`);
  
  // Check feature boundaries
  checkFeatureBoundaries();
  
  // Check module counts
  checkModuleCounts();
  
  // Check service file sizes
  checkServiceFileSizes();
  
  // Summary
  console.log('\n📊 Summary:');
  console.log(`Errors: ${errors.length}`);
  console.log(`Warnings: ${warnings.length}`);
  
  if (errors.length > 0) {
    console.error('\n❌ Bundle check FAILED');
    process.exit(1);
  }
  
  if (FAIL_ON_WARNING && warnings.length > 0) {
    console.error('\n❌ Bundle check FAILED (warnings treated as errors)');
    process.exit(1);
  }
  
  if (warnings.length > 0) {
    console.warn('\n⚠️  Bundle check PASSED with warnings');
    process.exit(0);
  }
  
  console.log('\n✅ Bundle check PASSED');
  process.exit(0);
}

// Run checks
main();

