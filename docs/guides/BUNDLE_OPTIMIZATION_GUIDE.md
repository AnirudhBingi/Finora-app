# Bundle Size Optimization Guide

## Overview
This guide outlines strategies and tools for reducing the app bundle size to meet targets:
- iOS: <50MB
- Android: <100MB

## Current Status
- Bundle size analysis: Pending
- Unused dependencies: To be identified
- Code splitting: ✅ Implemented (lazy screen loading)
- Tree shaking: Enabled by default in Metro bundler

## Tools Available

### 1. Bundle Analysis
```bash
npm run check:bundle          # Check bundle limits
npm run check:bundle:strict   # Strict mode (fails on warnings)
```

### 2. Unused Dependency Detection
```bash
npm run unused:knip          # Knip analysis (comprehensive)
npm run unused:tsprune       # TypeScript unused exports
```

### 3. Dead Code Detection
```bash
npm run dup:jscpd           # Duplicate code detection
npm run sloc                 # Source lines of code
```

## Potential Unused Dependencies

### Suspicious Dependencies (Review Needed)
1. **`@babel/traverse`** - Typically a dev dependency, not runtime
2. **`@react-native-community/cli-server-api`** - May be dev-only
3. **`install`** - Unclear purpose, verify usage
4. **`to`** - Unclear purpose, verify usage
5. **`firebase-functions`** - Only needed if calling Cloud Functions from client (verify)

### Expo Modules (Review Usage)
- `expo-av` - Video/audio playback (verify if used)
- `expo-background-fetch` - Background tasks (verify if used)
- `expo-calendar` - Calendar access (verify if used)
- `expo-contacts` - Contacts access (verify if used)
- `expo-document-picker` - Document picking (verify if used)
- `expo-mail-composer` - Email composition (verify if used)
- `expo-print` - Printing (verify if used)
- `expo-sms` - SMS sending (verify if used)
- `expo-speech` - Text-to-speech (verify if used)
- `expo-task-manager` - Background tasks (verify if used)

## Optimization Strategies

### 1. Remove Unused Dependencies
```bash
# After running unused:knip, review and remove:
npm uninstall <package-name>
```

### 2. Move Dev Dependencies
Some packages should be in `devDependencies`:
- `@babel/traverse` (if used at all)
- Build-time only packages

### 3. Use Dynamic Imports
Already implemented:
- ✅ Screen lazy loading
- ✅ Service lazy loading

Consider for:
- Heavy libraries (e.g., `victory-native` for charts)
- Optional features (e.g., AI features)

### 4. Tree Shaking
Metro bundler enables tree shaking by default. Ensure:
- Use named imports: `import { func } from 'lib'` not `import * from 'lib'`
- Avoid default exports for large modules

### 5. Image Optimization
- Use WebP format where possible
- Compress images before bundling
- Use `expo-image` for lazy loading and caching

### 6. Code Splitting
- ✅ Screens: Lazy loaded
- ✅ Services: Lazy loaded
- Consider: Feature-based code splitting

## Action Items

### Immediate (High Impact)
1. [ ] Run `npm run unused:knip` and review results
2. [ ] Run `npm run check:bundle` to get current size
3. [ ] Remove confirmed unused dependencies
4. [ ] Move dev-only packages to `devDependencies`

### Short-term
1. [ ] Review Expo module usage (expo-av, expo-calendar, etc.)
2. [ ] Implement image optimization
3. [ ] Consider lazy loading heavy libraries (victory-native)

### Long-term
1. [ ] Set up bundle size monitoring in CI/CD
2. [ ] Regular dependency audits
3. [ ] Feature flags for optional features

## Monitoring

### Bundle Size Tracking
- Add to CI/CD pipeline
- Alert on size increases >5%
- Track per-platform (iOS vs Android)

### Performance Budgets
- Initial bundle: <10MB
- Total app size: iOS <50MB, Android <100MB
- First screen render: <3s

## Notes

- Some Expo modules are required by Expo SDK even if not directly used
- Firebase SDK is large but necessary for core functionality
- React Native core is ~20MB baseline
- Native modules add to app size but are necessary for features

## References

- [Expo Bundle Size Guide](https://docs.expo.dev/guides/reduce-app-size/)
- [React Native Performance](https://reactnative.dev/docs/performance)
- [Metro Bundler Configuration](https://metrobundler.dev/docs/configuration)

