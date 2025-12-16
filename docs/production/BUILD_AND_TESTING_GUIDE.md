# Build and Testing Guide

Quick reference guide for building and testing Finora production builds.

## Prerequisites

### Accounts Required
- **Apple Developer Account** ($99/year) - For iOS builds
- **Google Play Console Account** ($25 one-time) - For Android builds
- **EAS Build Account** (free tier available) - For cloud builds
- **Firebase Project** - Production project configured

### Setup Checklist
- [ ] Apple Developer account active
- [ ] Google Play Console account created
- [ ] EAS CLI installed: `npm install -g eas-cli`
- [ ] EAS account logged in: `eas login`
- [ ] Production Firebase project configured
- [ ] Environment variables set (or EAS secrets configured)

## Quick Start

### 1. Configure EAS Build

```bash
# Configure for iOS
eas build:configure

# Configure credentials for Android
eas credentials
```

### 2. Create Production Builds

#### iOS Build
```bash
eas build --platform ios --profile production
```

#### Android Build
```bash
eas build --platform android --profile production
```

#### Both Platforms
```bash
eas build --platform all --profile production
```

### 3. Monitor Builds

```bash
# View build status
eas build:list

# View specific build logs
eas build:view [BUILD_ID]
```

Builds typically take 15-30 minutes. You'll receive an email when complete.

## Testing Production Builds

### Internal Testing (iOS - TestFlight)

1. **Upload Build**
   ```bash
   eas submit --platform ios --profile production
   ```
   Or manually upload `.ipa` to App Store Connect

2. **Add Testers**
   - App Store Connect → TestFlight → Internal Testing
   - Add email addresses
   - Testers receive invitation email

3. **Test Checklist**
   - [ ] App installs successfully
   - [ ] App launches without crashes
   - [ ] Authentication works
   - [ ] Core features functional
   - [ ] Offline mode works
   - [ ] Push notifications work

### Internal Testing (Android - Play Console)

1. **Upload Build**
   ```bash
   eas submit --platform android --profile production
   ```
   Or manually upload `.aab` to Play Console

2. **Create Internal Test Track**
   - Play Console → Testing → Internal testing
   - Upload build
   - Add testers (email addresses)

3. **Test Checklist**
   - [ ] App installs successfully
   - [ ] App launches without crashes
   - [ ] Authentication works
   - [ ] Core features functional
   - [ ] Offline mode works
   - [ ] Push notifications work

## Device Testing Matrix

### iOS Devices
- [ ] iPhone 12/13/14 (iOS 15+)
- [ ] iPhone SE (small screen)
- [ ] iPad (tablet layout)
- [ ] Latest iOS version

### Android Devices
- [ ] Pixel 6/7 (Android 12+)
- [ ] Samsung Galaxy (Android 11+)
- [ ] Small screen device (< 5")
- [ ] Large screen device (> 6.5")
- [ ] Latest Android version

## Feature Testing Checklist

### Critical Features
- [ ] **Authentication**
  - [ ] Email/password signup
  - [ ] Email/password login
  - [ ] Google Sign-In
  - [ ] Apple Sign-In (iOS)
  - [ ] Password reset

- [ ] **BillChop (Expense Splitting)**
  - [ ] Create expense
  - [ ] Split with friends
  - [ ] View balances
  - [ ] Settle up
  - [ ] Export data

- [ ] **Personal Finance**
  - [ ] Add income/expense
  - [ ] View budget
  - [ ] Set goals
  - [ ] View analytics

- [ ] **Chores**
  - [ ] Create chore
  - [ ] Assign to user
  - [ ] Complete chore
  - [ ] View points

- [ ] **Rideshare**
  - [ ] Start ride
  - [ ] GPS tracking
  - [ ] Stop ride
  - [ ] Calculate distance

- [ ] **Groups**
  - [ ] Create group
  - [ ] Add members
  - [ ] View group expenses

- [ ] **Offline Mode**
  - [ ] Create data offline
  - [ ] Sync when online
  - [ ] Handle conflicts

## Performance Testing

### Target Metrics
- **Startup Time**: < 3 seconds (cold start)
- **Memory Usage**: < 200MB peak
- **Battery Impact**: Minimal
- **Crash Rate**: < 0.1%

### Testing Tools
- Firebase Performance Monitoring
- Sentry Performance
- Xcode Instruments (iOS)
- Android Profiler (Android)

## Common Issues & Solutions

### Build Failures

**iOS: Code Signing Error**
- Solution: Run `eas build:configure` again
- Or: Check Apple Developer account status

**Android: Keystore Error**
- Solution: Run `eas credentials` to regenerate
- Or: Verify package name matches

**Environment Variables Missing**
- Solution: Set EAS secrets: `eas secret:create`
- Or: Check `.env.production` file

### Testing Issues

**App Crashes on Launch**
- Check Firebase configuration
- Verify environment variables
- Check error logs in Sentry

**Authentication Not Working**
- Verify Firebase Auth is enabled
- Check network connectivity
- Verify API keys are correct

**Offline Mode Not Working**
- Check Firestore persistence enabled
- Verify AsyncStorage permissions
- Check device storage space

## Pre-Submission Checklist

Before submitting to app stores:

- [ ] All critical bugs fixed
- [ ] All features tested and working
- [ ] Performance benchmarks met
- [ ] Security audit passed
- [ ] Legal documents reviewed
- [ ] App Store assets uploaded
- [ ] Screenshots ready
- [ ] Description and keywords ready
- [ ] Support URL accessible
- [ ] Privacy Policy URL accessible
- [ ] Version number correct
- [ ] Build numbers incremented
- [ ] Release notes prepared

## Next Steps

After builds and testing are complete:

1. **Fix Critical Issues** - Must fix before release
2. **Document Known Issues** - For release notes
3. **Submit to App Stores** - Week 14
4. **Monitor** - Track crashes and analytics

## Additional Resources

- [PRODUCTION_BUILD_CHECKLIST.md](./PRODUCTION_BUILD_CHECKLIST.md) - Detailed build steps
- [TESTING_PROCEDURES.md](./TESTING_PROCEDURES.md) - Comprehensive testing guide
- [PRODUCTION_CONFIGURATION.md](./PRODUCTION_CONFIGURATION.md) - Configuration setup
- [CODE_SIGNING.md](./CODE_SIGNING.md) - Code signing guide

## Support

For build or testing issues:
1. Check EAS Build logs: `eas build:view [BUILD_ID]`
2. Review Firebase console for errors
3. Check Sentry for crash reports
4. Review documentation in `docs/production/`

