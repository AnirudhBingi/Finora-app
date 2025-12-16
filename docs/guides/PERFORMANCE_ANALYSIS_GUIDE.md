# Performance Analysis Guide

## Overview
This guide provides instructions for analyzing and monitoring app performance, including startup time, memory usage, bundle size, and runtime performance.

## Tools and Commands

### 1. Bundle Size Analysis

#### Check Bundle Size
```bash
npm run check:bundle          # Check bundle limits
npm run check:bundle:strict   # Strict mode (fails on warnings)
```

#### Analyze Bundle Contents
```bash
# Build and analyze
npx expo export --platform ios
npx expo export --platform android

# Check output sizes in:
# - dist/ios/
# - dist/android/
```

#### Target Sizes
- iOS: <50MB total app size
- Android: <100MB total app size
- Initial bundle: <10MB

---

### 2. Unused Dependency Detection

#### Run Analysis
```bash
npm run unused:knip          # Comprehensive analysis (recommended)
npm run unused:tsprune       # TypeScript unused exports
```

#### Review Results
- Check `tools/knip.json` for unused dependencies
- Review `tools/tsprune.txt` for unused exports
- Manually verify before removing (some may be used indirectly)

#### Remove Unused Dependencies
```bash
npm uninstall <package-name>
```

---

### 3. Memory Profiling

#### React DevTools Profiler
1. Install React DevTools:
   ```bash
   npm install -g react-devtools
   ```

2. Start DevTools:
   ```bash
   react-devtools
   ```

3. Connect to app:
   - Open app in Expo Go or development build
   - DevTools should auto-connect

4. Profile:
   - Click "Profiler" tab
   - Click record button
   - Interact with app
   - Stop recording
   - Analyze flamegraph

#### React Native Performance Monitor
1. Enable in app:
   ```tsx
   // In App.tsx or root component
   if (__DEV__) {
     require('react-native').unstable_enableLogBox();
   }
   ```

2. Shake device or press `Cmd+D` (iOS) / `Cmd+M` (Android)
3. Select "Show Performance Monitor"
4. Monitor:
   - FPS (target: 60fps)
   - Memory usage
   - UI thread vs JS thread

#### Chrome DevTools (Android)
1. Enable remote debugging
2. Open `chrome://inspect`
3. Click "inspect" on your device
4. Use Memory tab for heap snapshots

---

### 4. Startup Time Measurement

#### Manual Measurement
1. Add timing in `App.tsx`:
   ```tsx
   const startTime = Date.now();
   
   useEffect(() => {
     const endTime = Date.now();
     console.log('App startup time:', endTime - startTime, 'ms');
   }, []);
   ```

2. Target: <3 seconds from app launch to first screen

#### Automated Measurement
1. Use React Native Performance Monitor
2. Measure time to first render
3. Measure time to interactive

---

### 5. Network Performance

#### Monitor Network Requests
1. Use Flipper Network plugin
2. Check request/response times
3. Identify slow endpoints
4. Optimize batch requests

#### Firebase Performance Monitoring
1. Enable in Firebase Console
2. Add custom traces:
   ```tsx
   import perf from '@react-native-firebase/perf';
   
   const trace = await perf().startTrace('screen_load');
   // ... screen loads
   await trace.stop();
   ```

---

### 6. Code Analysis

#### Duplicate Code Detection
```bash
npm run dup:jscpd           # Find duplicate code
# Results in: tools/jscpd-report.json
```

#### Source Lines of Code
```bash
npm run sloc                # Count lines of code
# Results in: tools/sloc.txt
```

#### Dependency Graph
```bash
npm run deps:graph         # Generate dependency graph
# Results in: tools/depcruise.dot
```

---

## Performance Budgets

### Startup Time
- **Target:** <3 seconds
- **Critical:** <5 seconds
- **Measure:** Time from app launch to first interactive screen

### Memory Usage
- **Target:** <200MB on average
- **Critical:** <300MB peak
- **Monitor:** Heap size, native memory

### Bundle Size
- **Initial Bundle:** <10MB
- **Total iOS:** <50MB
- **Total Android:** <100MB

### Runtime Performance
- **FPS:** 60fps (target), 30fps (minimum)
- **Scroll Performance:** Smooth, no jank
- **Animation:** 60fps, use native driver

### Network
- **API Response Time:** <500ms (p95)
- **Image Load Time:** <1s (p95)
- **Offline Support:** All critical features work offline

---

## Monitoring Checklist

### Weekly
- [ ] Check bundle size (`npm run check:bundle`)
- [ ] Review memory usage (React DevTools)
- [ ] Test startup time
- [ ] Check FPS during scrolling

### Monthly
- [ ] Run unused dependency check (`npm run unused:knip`)
- [ ] Analyze duplicate code (`npm run dup:jscpd`)
- [ ] Review dependency graph
- [ ] Performance regression testing

### Before Release
- [ ] Full performance audit
- [ ] Bundle size verification
- [ ] Memory leak testing
- [ ] Startup time measurement
- [ ] Network performance check
- [ ] Animation smoothness test

---

## Common Issues and Solutions

### High Memory Usage
**Symptoms:**
- App crashes on low-end devices
- Slow performance after extended use

**Solutions:**
- Use `OptimizedFlatList` for long lists
- Implement pagination
- Clear unused images from cache
- Use `removeClippedSubviews` on lists
- Profile with React DevTools to find leaks

### Slow Startup
**Symptoms:**
- App takes >5 seconds to start
- Blank screen for extended period

**Solutions:**
- Lazy load screens (✅ implemented)
- Defer non-critical initialization
- Optimize Firebase initialization (✅ implemented)
- Reduce initial bundle size
- Use code splitting

### Large Bundle Size
**Symptoms:**
- App size >50MB (iOS) or >100MB (Android)
- Slow download/install times

**Solutions:**
- Remove unused dependencies
- Use dynamic imports
- Optimize images (compress, use WebP)
- Enable tree shaking
- Code splitting (✅ implemented)

### Poor Scroll Performance
**Symptoms:**
- Janky scrolling
- FPS drops below 30

**Solutions:**
- Use `OptimizedFlatList` (✅ implemented)
- Implement `getItemLayout` for fixed heights
- Reduce render complexity
- Use `React.memo` for list items
- Avoid heavy computations in render

---

## Performance Metrics Dashboard

### Key Metrics to Track
1. **Startup Time:** Time to first render, time to interactive
2. **Memory:** Peak memory, average memory, memory leaks
3. **Bundle Size:** Initial bundle, total app size
4. **FPS:** Average FPS, frame drops
5. **Network:** API response times, image load times
6. **User Metrics:** Screen load times, action response times

### Tools for Tracking
- React DevTools Profiler
- React Native Performance Monitor
- Firebase Performance Monitoring
- Custom analytics events

---

## Best Practices

1. **Profile First:** Always measure before optimizing
2. **Set Budgets:** Define performance budgets and enforce them
3. **Monitor Regularly:** Don't wait for user complaints
4. **Test on Real Devices:** Simulators don't reflect real performance
5. **Test on Low-End Devices:** Ensure app works on older hardware
6. **Use Production Builds:** Development builds are slower
7. **Measure in Production:** Real-world performance differs from dev

---

## References

- [React Native Performance](https://reactnative.dev/docs/performance)
- [Expo Performance](https://docs.expo.dev/guides/performance/)
- [React DevTools](https://react.dev/learn/react-developer-tools)
- [Metro Bundler](https://metrobundler.dev/docs/configuration)

