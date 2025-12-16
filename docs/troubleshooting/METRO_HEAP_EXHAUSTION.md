# Metro Bundler Heap Exhaustion - Troubleshooting Guide

## Problem

Metro bundler runs out of memory (JavaScript heap out of memory) when bundling large modules, especially community stores that import many dependencies.

## Root Causes

1. **Large Module Graphs**: Community stores import many modules (600+ modules), causing high memory usage
2. **Insufficient Heap Size**: Default Node.js heap (1.5-2GB) is too small for large React Native projects
3. **Parallel Processing**: Metro uses multiple workers which multiply memory usage
4. **Slow Bundling**: Each service takes a long time to bundle due to dependency resolution

## Solutions Implemented

### 1. Increased Node.js Heap Size ✅

**Changed:** `package.json` scripts now use `--max-old-space-size=8192` (8GB instead of 6GB)

```json
"start": "node --max-old-space-size=8192 node_modules/@expo/cli/build/bin/cli start"
```

**Why:** Gives Metro more memory to work with before hitting limits.

### 2. Reduced Worker Count ✅

**Changed:** `metro.config.js` limits workers to 1-2 instead of default (usually 4-8)

```javascript
config.maxWorkers = isWin ? 1 : 2;
config.transformer.workerCount = isWin ? 1 : 2;
```

**Why:** Fewer parallel workers = lower peak memory usage (trades speed for stability).

### 3. Optimized Transformer ✅

**Changed:** Added memory optimizations to Metro transformer

- Enabled `inlineRequires` (already present)
- Limited worker count
- Optimized cache stores

**Why:** Reduces memory spikes during transformation.

### 4. Limited Watch Folders ✅

**Changed:** Only watch `src/` and `node_modules/` instead of entire project

```javascript
config.watchFolders = [
  path.resolve(__dirname, 'src'),
  path.resolve(__dirname, 'node_modules'),
];
```

**Why:** Reduces file system overhead and memory usage.

## Additional Recommendations

### If Still Experiencing Issues:

1. **IMPORTANT: Use npm scripts, not direct commands:**
   ```bash
   # ✅ CORRECT - Uses 8GB heap
   npm start
   
   # ❌ WRONG - Uses default 2GB heap
   npx expo start
   ```

2. **Verify Heap Size is Applied:**
   ```bash
   npm run verify:heap
   ```
   This will show you the actual heap size limit. Should show ~8GB if working correctly.

3. **Completely Stop and Restart Metro:**
   - Kill ALL Metro/Node processes (Task Manager on Windows)
   - Clear cache: `npm start -- --clear` or use `scripts/utilities/clear-cache.bat`
   - Restart: `npm start`

2. **Increase Heap Further (if you have 16GB+ RAM):**
   ```json
   "--max-old-space-size=12288"  // 12GB
   ```

3. **Use Development Build Instead of Expo Go:**
   - Expo Go has limitations with large bundles
   - Development builds handle memory better

4. **Check for Circular Dependencies:**
   ```bash
   npm run deps:cycles
   ```

5. **Optimize Imports:**
   - Use lazy loading for heavy modules
   - Avoid importing entire libraries (use named imports)
   - Check for duplicate imports

6. **Monitor Bundle Size:**
   ```bash
   npm run check:bundle
   ```

## Performance Trade-offs

- **Slower Bundling**: Fewer workers = slower initial bundle
- **More Memory**: Higher heap size = more RAM usage
- **Better Stability**: Less likely to crash during bundling

## Expected Results

- ✅ No more heap exhaustion errors
- ⚠️ Slightly slower initial bundle (acceptable trade-off)
- ✅ More stable development experience
- ✅ Better cache utilization

## Monitoring

Watch for these indicators:
- Bundle times > 60 seconds per module = potential issue
- Memory usage > 6GB during bundling = consider further optimization
- Frequent crashes = may need to increase heap further

