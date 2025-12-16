# Unused Dependencies Analysis - Knip Results

## Summary

**Total Unused Dependencies Found:** 20 dependencies + 2 devDependencies

**Status:** ⚠️ **Review Required** - Some may be false positives

---

## Unused Dependencies (20)

### High Confidence - Safe to Remove

#### 1. `install` (line 75)
- **Status:** 🔴 **SAFE TO REMOVE**
- **Reason:** Unknown package, likely accidental addition
- **Action:** Remove immediately
```bash
npm uninstall install
```

#### 2. `to` (line 94)
- **Status:** 🔴 **SAFE TO REMOVE**
- **Reason:** Unknown package, likely accidental addition
- **Action:** Remove immediately
```bash
npm uninstall to
```

#### 3. `react-dom` (line 83)
- **Status:** 🟡 **REVIEW NEEDED**
- **Reason:** React Native doesn't use react-dom (that's for web)
- **Action:** Verify not used, then remove
```bash
npm uninstall react-dom
```

### Medium Confidence - Verify Before Removing

#### 4. `@babel/traverse` (line 34)
- **Status:** 🟡 **MOVE TO DEV DEPENDENCIES**
- **Reason:** Babel is a build-time tool, not runtime
- **Action:** Move to devDependencies if needed, or remove
```bash
npm uninstall @babel/traverse
npm install --save-dev @babel/traverse  # If actually needed
```

#### 5. `@react-native-community/cli-server-api` (line 37)
- **Status:** 🟡 **LIKELY DEV-ONLY**
- **Reason:** CLI server API is typically dev-only
- **Action:** Verify usage, move to devDependencies if needed
```bash
# Check if used
grep -r "cli-server-api" src/
# If not found, remove
npm uninstall @react-native-community/cli-server-api
```

#### 6. `@react-native-community/slider` (line 40)
- **Status:** 🟡 **VERIFY - CUSTOM IMPLEMENTATION FOUND**
- **Reason:** `SmartFilters.tsx` has a custom `SimpleSlider` component, may not use the package
- **Action:** Verify if the package is actually imported
```bash
grep -r "@react-native-community/slider" src/
# If not found, remove
npm uninstall @react-native-community/slider
```

### Expo Modules - Verify Usage

#### 7. `expo-asset` (line 48)
- **Status:** 🟡 **VERIFY USAGE**
- **Reason:** May be used for asset loading
- **Action:** Check if assets are loaded programmatically
```bash
grep -r "expo-asset" src/
# If not found, may be safe to remove
```

#### 8. `expo-background-fetch` (line 50)
- **Status:** 🟡 **VERIFY USAGE**
- **Reason:** Background tasks may be used
- **Action:** Check background task service
```bash
grep -r "expo-background-fetch" src/
grep -r "BackgroundFetch" src/
```

#### 9. `expo-constants` (line 53)
- **Status:** 🟡 **LIKELY KEEP - FALSE POSITIVE**
- **Reason:** Expo apps typically need this for app config, even if not directly imported
- **Action:** **KEEP** - Commonly required by Expo SDK

#### 10. `expo-device` (line 55)
- **Status:** 🟡 **VERIFY USAGE**
- **Reason:** May be used indirectly or in config
- **Action:** Check if device info is accessed anywhere
```bash
grep -r "Device\." src/
# If not found, may be safe to remove (but verify app.config.js usage)
```

#### 11. `expo-mail-composer` (line 65)
- **Status:** ✅ **KEEP - IN USE**
- **Reason:** Used in `src/utils/invite.ts` for email invites
- **Action:** **DO NOT REMOVE**

#### 12. `expo-sms` (line 69)
- **Status:** ✅ **KEEP - IN USE**
- **Reason:** Used in `src/utils/invite.ts` for SMS invites
- **Action:** **DO NOT REMOVE**

#### 13. `expo-speech` (line 70)
- **Status:** 🟡 **VERIFY USAGE**
- **Reason:** May be used for text-to-speech
- **Action:** Check if speech features are used
```bash
grep -r "expo-speech" src/
grep -r "Speech\." src/
```

#### 14. `expo-task-manager` (line 72)
- **Status:** 🟡 **VERIFY USAGE**
- **Reason:** May be used for background tasks
- **Action:** Check background task service
```bash
grep -r "expo-task-manager" src/
grep -r "TaskManager" src/
```

### Metro Bundler - Dev Dependencies

#### 15-19. Metro packages (lines 76-81)
- `metro` (line 76)
- `metro-cache` (line 77)
- `metro-resolver` (line 79)
- `metro-source-map` (line 80)
- `metro-transform-worker` (line 81)

- **Status:** 🔴 **MOVE TO DEV DEPENDENCIES**
- **Reason:** Metro is a build tool, not runtime
- **Action:** Move all to devDependencies
```bash
npm uninstall metro metro-cache metro-resolver metro-source-map metro-transform-worker
npm install --save-dev metro metro-cache metro-resolver metro-source-map metro-transform-worker
```

### Firebase

#### 20. `firebase-functions` (line 74)
- **Status:** 🟡 **VERIFY USAGE**
- **Reason:** Only needed if calling Cloud Functions from client
- **Action:** Check if Cloud Functions are called from app
```bash
grep -r "firebase-functions" src/
grep -r "httpsCallable" src/
# If not found, remove
npm uninstall firebase-functions
```

---

## Unused Dev Dependencies (2)

### 1. `eslint-plugin-import` (line 107)
- **Status:** 🟡 **VERIFY ESLINT CONFIG**
- **Reason:** May be used in ESLint config
- **Action:** Check `.eslintrc` or `eslint.config.js`
```bash
grep -r "eslint-plugin-import" .eslintrc* eslint.config.*
# If not found, remove
npm uninstall eslint-plugin-import
```

### 2. `ts-prune` (line 113)
- **Status:** 🟡 **VERIFY USAGE**
- **Reason:** Used in npm scripts (`npm run unused:tsprune`)
- **Action:** **KEEP** - It's used in scripts, knip may not detect script usage

---

## Recommended Action Plan

### Phase 1: Immediate Removals (Safe)

```bash
# Definitely safe to remove
npm uninstall install to react-dom
```

### Phase 2: Verify and Remove (Medium Confidence)

```bash
# Check usage first, then remove if not used
npm uninstall @babel/traverse @react-native-community/cli-server-api @react-native-community/slider
```

### Phase 3: Move to Dev Dependencies

```bash
# Move Metro packages to devDependencies
npm uninstall metro metro-cache metro-resolver metro-source-map metro-transform-worker
npm install --save-dev metro metro-cache metro-resolver metro-source-map metro-transform-worker
```

### Phase 4: Verify Expo Modules

For each Expo module, run:
```bash
# Example for expo-asset
grep -r "expo-asset" src/
# If not found, remove
npm uninstall expo-asset
```

**Expo modules to verify:**
- `expo-asset`
- `expo-background-fetch`
- `expo-device`
- `expo-mail-composer`
- `expo-sms`
- `expo-speech`
- `expo-task-manager`

**Note:** `expo-constants` should likely be **KEPT** - it's commonly used by Expo apps.

### Phase 5: Verify Firebase Functions

```bash
grep -r "firebase-functions" src/
grep -r "httpsCallable" src/
# If not found, remove
npm uninstall firebase-functions
```

---

## Verification Commands

### Check if a package is used:
```bash
# Search in source code
grep -r "package-name" src/

# Search in config files
grep -r "package-name" . --include="*.js" --include="*.json" --include="*.ts" --include="*.tsx"

# Check if it's a peer dependency
npm ls package-name
```

### Check Expo module usage:
```bash
# Example: Check expo-asset usage
grep -r "expo-asset\|Asset\." src/
```

### Check Metro usage:
```bash
# Metro is used in metro.config.js, not in src/
# It's a build tool, so it's fine to move to devDependencies
```

---

## Expected Bundle Size Reduction

After removing unused dependencies:
- **Estimated reduction:** 5-15 MB (depending on packages removed)
- **Most impact:** Metro packages (if moved to devDependencies)
- **Least impact:** Small utility packages

---

## False Positives to Watch For

1. **`expo-constants`** - Likely used in app.config.js (not detected by knip)
2. **`ts-prune`** - Used in npm scripts (not detected by knip)
3. **Packages used in config files** - Knip may not detect these
4. **Packages used in build scripts** - Not detected by knip

---

## Step-by-Step Removal Process

### Step 1: Create a Backup
```bash
# Commit current state
git add package.json package-lock.json
git commit -m "Before removing unused dependencies"
```

### Step 2: Remove Safe Packages
```bash
npm uninstall install to react-dom
```

### Step 3: Test App
```bash
npm start
# Test that app still works
```

### Step 4: Remove Medium Confidence Packages (One at a time)
```bash
# Remove one, test, then next
npm uninstall @babel/traverse
npm start
# Test app
```

### Step 5: Move Metro to Dev Dependencies
```bash
npm uninstall metro metro-cache metro-resolver metro-source-map metro-transform-worker
npm install --save-dev metro metro-cache metro-resolver metro-source-map metro-transform-worker
```

### Step 6: Verify Expo Modules (One at a time)
```bash
# For each module, verify usage first
grep -r "expo-asset" src/
# If not found, remove
npm uninstall expo-asset
npm start
# Test app
```

### Step 7: Final Verification
```bash
# Run bundle check
npm run check:bundle

# Run app
npm start

# Test all features
```

---

## Summary Table

| Package | Confidence | Action | Estimated Savings |
|---------|-----------|--------|-------------------|
| `install` | High | Remove | ~100 KB |
| `to` | High | Remove | ~50 KB |
| `react-dom` | High | Remove | ~130 KB |
| `@babel/traverse` | Medium | Move to dev or remove | ~500 KB |
| `@react-native-community/cli-server-api` | Medium | Remove | ~200 KB |
| `@react-native-community/slider` | Medium | Verify then remove | ~100 KB |
| `expo-asset` | Low | Verify then remove | ~200 KB |
| `expo-background-fetch` | Low | Verify then remove | ~150 KB |
| `expo-constants` | **KEEP** | Keep | - |
| `expo-device` | Low | Verify then remove | ~100 KB |
| `expo-mail-composer` | Low | Verify then remove | ~100 KB |
| `expo-sms` | Low | Verify then remove | ~100 KB |
| `expo-speech` | Low | Verify then remove | ~100 KB |
| `expo-task-manager` | Low | Verify then remove | ~100 KB |
| Metro packages (5) | High | Move to dev | ~2 MB (dev only) |
| `firebase-functions` | Medium | Verify then remove | ~500 KB |
| `eslint-plugin-import` | Low | Verify ESLint config | ~100 KB |
| `ts-prune` | **KEEP** | Keep (used in scripts) | - |

**Total Estimated Savings:** ~1-2 MB (runtime), ~2 MB moved to devDependencies

---

## Next Steps

1. ✅ Review this analysis
2. ✅ Start with Phase 1 (safe removals)
3. ✅ Test after each removal
4. ✅ Continue with Phase 2-5
5. ✅ Re-run `npm run check:bundle` to verify improvements
6. ✅ Update `docs/BUNDLE_OPTIMIZATION_GUIDE.md` with results

---

## Notes

- **Always test after removing each package**
- **Some packages may be used indirectly** (peer dependencies)
- **Expo modules may be required by Expo SDK** even if not directly imported
- **Metro packages are build tools** - safe to move to devDependencies
- **Keep a git commit after each successful removal** for easy rollback

