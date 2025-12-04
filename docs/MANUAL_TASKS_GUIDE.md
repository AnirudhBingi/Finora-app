# Manual Tasks Guide - Phase 0, Week 3

This guide provides step-by-step instructions for completing the remaining manual tasks from Week 3.

## Prerequisites

- Node.js and npm installed
- Expo CLI installed (`npm install -g expo-cli`)
- React DevTools installed (optional, for memory profiling)
- Terminal/Command Prompt access

---

## Task 1: Bundle Size Analysis

### Step 1: Run Bundle Size Check
```bash
npm run check:bundle
```

### Step 2: Review Results
- Check the output for bundle size warnings
- Note any files or dependencies that are too large
- Target: Initial bundle <10MB, Total app <50MB (iOS) / <100MB (Android)

**Note:** If you see "Large service file" errors, these are **code quality warnings**, not bundle size issues. See `docs/BUNDLE_CHECK_RESULTS.md` for analysis and action plan.

### Step 3: Analyze Bundle Contents (Optional)
```bash
# Build for iOS
npx expo export --platform ios

# Build for Android
npx expo export --platform android

# Check output sizes in:
# - dist/ios/
# - dist/android/
```

### Step 4: Take Action
- If bundle is too large, review `docs/BUNDLE_OPTIMIZATION_GUIDE.md`
- Remove unused dependencies (see Task 2)
- Consider code splitting for large features

**Expected Output:**
- Bundle size report
- Warnings if size exceeds limits
- Recommendations for optimization

---

## Task 2: Unused Dependency Detection and Removal

### Step 1: Run Unused Dependency Analysis
```bash
npm run unused:knip
```

### Step 2: Review Results
- Check `tools/knip.json` for unused dependencies
- Review the JSON output to identify:
  - Unused dependencies
  - Unused exports
  - Unused files
- **See `docs/UNUSED_DEPENDENCIES_ANALYSIS.md` for detailed analysis**
- **See `docs/UNUSED_DEPS_QUICK_REFERENCE.md` for quick commands**

### Step 3: Run TypeScript Unused Exports Check (Optional)
```bash
npm run unused:tsprune
```
- Check `tools/tsprune.txt` for unused TypeScript exports

### Step 4: Verify Before Removing
**IMPORTANT:** Some dependencies may be used indirectly or are required by Expo/Firebase. Verify each one:

1. Search for the package name in the codebase:
   ```bash
   # Example: Check if a package is used
   grep -r "package-name" src/
   ```

2. Check if it's a peer dependency of another package
3. Check Expo/Firebase documentation if it's part of their SDK

### Step 5: Remove Unused Dependencies
```bash
# Remove one at a time and test
npm uninstall <package-name>

# Test the app after each removal
npm start
```

### Step 6: Common Suspects to Check First
Based on `docs/BUNDLE_OPTIMIZATION_GUIDE.md`, check these:
- `@babel/traverse` (likely dev dependency)
- `@react-native-community/cli-server-api` (may be dev-only)
- `install` (verify usage)
- `to` (verify usage)
- `firebase-functions` (only if not using Cloud Functions from client)

**Expected Output:**
- List of unused dependencies
- Reduced bundle size after removal
- No broken functionality

---

## Task 3: Memory Profiling

### Option A: React DevTools Profiler (Recommended)

#### Step 1: Install React DevTools
```bash
npm install -g react-devtools
```

#### Step 2: Start React DevTools
```bash
react-devtools
```
This opens a standalone DevTools window.

#### Step 3: Start Your App
```bash
npm start
```

#### Step 4: Connect DevTools
- Open app in Expo Go or development build
- DevTools should auto-connect (check for connection message)

#### Step 5: Profile the App
1. Click the **"Profiler"** tab in DevTools
2. Click the **record button** (circle icon)
3. Interact with your app:
   - Navigate between screens
   - Scroll through lists
   - Perform common actions
4. Click **stop** to end recording
5. Analyze the flamegraph:
   - Look for components with long render times
   - Identify components that re-render frequently
   - Check for memory leaks (components that don't unmount)

#### Step 6: Take Action
- Optimize slow components (use `React.memo`, `useMemo`, `useCallback`)
- Fix memory leaks (cleanup useEffect, unsubscribe listeners)
- Optimize list rendering (already using OptimizedFlatList)

### Option B: React Native Performance Monitor

#### Step 1: Enable Performance Monitor
The monitor is already available in development builds.

#### Step 2: Open Performance Monitor
- **iOS Simulator:** Press `Cmd + D`, select "Show Performance Monitor"
- **Android Emulator:** Press `Cmd + M` (Mac) or `Ctrl + M` (Windows/Linux), select "Show Performance Monitor"
- **Physical Device:** Shake device, select "Show Performance Monitor"

#### Step 3: Monitor Metrics
Watch for:
- **FPS:** Should be 60fps (target), minimum 30fps
- **Memory:** Should stay under 200MB average, <300MB peak
- **UI Thread vs JS Thread:** Both should be responsive

#### Step 4: Test Scenarios
- Scroll through long lists
- Navigate between screens
- Load images
- Perform complex operations

#### Step 5: Take Action
- If FPS drops: Optimize animations, reduce re-renders
- If memory grows: Check for leaks, optimize images
- If threads lag: Optimize heavy computations

**Expected Output:**
- Performance metrics
- Identification of bottlenecks
- List of optimizations needed

---

## Task 4: Startup Time Measurement

### Step 1: Add Timing Code (Temporary)
Add to `App.tsx` in the `AppContent` component:

```typescript
// At the top of AppContent function
const appStartTime = Date.now();

// In initializeApp, after setStartupStatus("ready")
const startupTime = Date.now() - appStartTime;
const devConsole = await getDevConsole();
devConsole.log(`⏱️ App startup time: ${startupTime}ms`);
```

### Step 2: Measure Startup Time
1. Close the app completely
2. Start the app fresh
3. Check console logs for startup time
4. Target: <3 seconds

### Step 3: Measure Different Scenarios
- Cold start (app closed, device restarted)
- Warm start (app closed, device running)
- Hot reload (development)

### Step 4: Optimize if Needed
If startup time >3s:
- Review lazy loading (already implemented)
- Check Firebase initialization (already optimized)
- Reduce initial bundle size
- Defer non-critical initialization

**Expected Output:**
- Startup time measurements
- Comparison across scenarios
- Optimization recommendations

---

## Task 5: Complete FlatList Migration

### Step 1: Find Remaining FlatList Usages
```bash
# Search for FlatList imports
grep -r "import.*FlatList" src/

# Search for <FlatList usage
grep -r "<FlatList" src/
```

### Step 2: Check Each File
Review each file to see if it actually uses FlatList:
- `src/screens/PersonalScreen.tsx`
- `src/screens/EnhancedCommunityScreen.tsx` (uses AnimatedFlatList - may need special handling)
- `src/screens/CreateGroupScreen.tsx`
- Any others found

### Step 3: Migrate Each File
For each file that uses FlatList:

1. **Replace import:**
   ```typescript
   // Before
   import { FlatList } from 'react-native';
   
   // After
   import OptimizedFlatList from '../components/OptimizedFlatList';
   // or
   import OptimizedFlatList from '../../components/OptimizedFlatList';
   // (adjust path as needed)
   ```

2. **Replace component:**
   ```typescript
   // Before
   <FlatList
     data={items}
     renderItem={renderItem}
     keyExtractor={keyExtractor}
   />
   
   // After
   <OptimizedFlatList
     data={items}
     renderItem={renderItem}
     keyExtractor={keyExtractor}
   />
   ```

3. **Test the screen** to ensure it works correctly

### Step 4: Special Case - AnimatedFlatList
For `EnhancedCommunityScreen.tsx` which uses `AnimatedFlatList`:
- It already has optimizations applied manually
- Consider creating `OptimizedAnimatedFlatList` if needed
- Or leave as-is if performance is acceptable

**Expected Output:**
- All FlatList usages migrated to OptimizedFlatList
- Improved list performance
- No broken functionality

---

## Task 6: Animation Performance Check

### Step 1: Enable Performance Monitor
(Use React Native Performance Monitor from Task 3)

### Step 2: Test Animations
Navigate through the app and test:
- Screen transitions
- List scrolling
- Button presses
- Modal animations
- Loading indicators

### Step 3: Check FPS
- FPS should stay at 60fps during animations
- No frame drops or jank

### Step 4: Optimize if Needed
If FPS drops:
- Use `useNativeDriver: true` for animations
- Reduce animation complexity
- Use `InteractionManager` for heavy operations
- Optimize re-renders during animations

**Expected Output:**
- Smooth 60fps animations
- No jank or stuttering
- List of optimizations if needed

---

## Task 7: Run Automated Performance Analysis

### Step 1: Make Script Executable (Linux/Mac)
```bash
chmod +x scripts/analyze-performance.sh
```

### Step 2: Run Analysis Script
```bash
# Linux/Mac
./scripts/analyze-performance.sh

# Windows (PowerShell)
powershell -ExecutionPolicy Bypass -File scripts/analyze-performance.sh

# Or run commands manually:
npm run check:bundle
npm run unused:knip
npm run dup:jscpd
npm run sloc
```

### Step 3: Review Report
- Check `tools/reports/performance-analysis-*.txt`
- Address any issues found
- Track improvements over time

**Expected Output:**
- Comprehensive performance report
- Bundle size analysis
- Unused dependency list
- Duplicate code detection
- Source lines of code count

---

## Quick Reference: All Commands

```bash
# Bundle Analysis
npm run check:bundle
npm run check:bundle:strict

# Unused Dependencies
npm run unused:knip
npm run unused:tsprune

# Code Analysis
npm run dup:jscpd
npm run sloc
npm run deps:graph

# Build for Analysis
npx expo export --platform ios
npx expo export --platform android

# Performance Monitoring
react-devtools  # Start React DevTools
npm start        # Start app with performance monitor

# Automated Analysis
./scripts/analyze-performance.sh  # Linux/Mac
```

---

## Checklist

Use this checklist to track your progress:

### Bundle & Dependencies
- [ ] Run `npm run check:bundle` and review results
- [ ] Run `npm run unused:knip` and review `tools/knip.json`
- [ ] Verify and remove unused dependencies
- [ ] Re-run bundle check to confirm size reduction

### Performance Profiling
- [ ] Install and run React DevTools
- [ ] Profile app with React DevTools Profiler
- [ ] Enable Performance Monitor in app
- [ ] Monitor FPS, memory, and thread performance
- [ ] Document findings and optimizations needed

### Startup Time
- [ ] Add startup time measurement code
- [ ] Measure cold start time
- [ ] Measure warm start time
- [ ] Optimize if >3 seconds

### FlatList Migration
- [ ] Find remaining FlatList usages
- [ ] Migrate each file to OptimizedFlatList
- [ ] Test each migrated screen
- [ ] Handle AnimatedFlatList special case

### Animation Performance
- [ ] Test all animations in app
- [ ] Verify 60fps during animations
- [ ] Optimize any janky animations

### Automated Analysis
- [ ] Run `scripts/analyze-performance.sh`
- [ ] Review generated report
- [ ] Address issues found

---

## Expected Timeline

- **Bundle Analysis:** 15-30 minutes
- **Unused Dependencies:** 30-60 minutes
- **Memory Profiling:** 1-2 hours
- **Startup Time:** 15-30 minutes
- **FlatList Migration:** 30-60 minutes
- **Animation Check:** 30 minutes
- **Automated Analysis:** 10 minutes

**Total:** ~3-5 hours

---

## Next Steps After Completion

1. Update `docs/PRODUCTION_ROADMAP.md` with completion status
2. Document findings in `docs/PHASE0_WEEK3_FINAL_SUMMARY.md`
3. Create issues/tasks for any optimizations needed
4. Move to next phase/week in roadmap

---

## Troubleshooting

### Bundle Check Fails
- Check Metro bundler configuration
- Clear cache: `npx expo start -c`
- Check for circular dependencies

### DevTools Won't Connect
- Ensure app is running in development mode
- Check network connectivity
- Try restarting both DevTools and app

### Performance Monitor Not Showing
- Ensure you're in development build (not production)
- Try shaking device or using keyboard shortcut
- Check React Native version compatibility

### FlatList Migration Breaks Something
- Revert the change
- Check import paths
- Verify OptimizedFlatList props match FlatList props
- Test on both iOS and Android

---

## Support

If you encounter issues:
1. Check `docs/PERFORMANCE_ANALYSIS_GUIDE.md` for detailed instructions
2. Review `docs/BUNDLE_OPTIMIZATION_GUIDE.md` for bundle-specific help
3. Check React Native and Expo documentation
4. Review error messages carefully

---

**Good luck! 🚀**

