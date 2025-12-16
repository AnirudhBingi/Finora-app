# Production Build Checklist

Step-by-step checklist for creating production builds of Finora.

## Pre-Build Preparation

### Configuration
- [ ] Environment variables set in `.env.production` or EAS secrets
- [ ] Firebase production project configured and tested
- [ ] `app.config.js` version updated (currently `1.0.0`)
- [ ] `package.json` version matches `app.config.js`
- [ ] All Firebase security rules deployed
- [ ] Cloud Functions deployed to production
- [ ] App Check configured (optional - reCAPTCHA not supported on mobile, can use DeviceCheck/PlayIntegrity later)

### Code Quality
- [ ] All TypeScript errors resolved
- [ ] All linter warnings addressed
- [ ] No `console.log` statements (use `devConsole` instead)
- [ ] Error boundaries in place
- [ ] All tests passing (if applicable)

### Assets
- [ ] App icon (`assets/icon.png`) - 1024x1024px
- [ ] Splash screen (`assets/splash.png`) - proper size
- [ ] Android adaptive icon (`assets/adaptive-icon.png`)
- [ ] All images optimized

### Legal & Compliance
- [ ] Privacy Policy URL set and accessible
- [ ] Terms of Service URL set and accessible
- [ ] EULA reviewed
- [ ] iOS Privacy Manifest (`ios/PrivacyInfo.xcprivacy`) updated
- [ ] Permission descriptions in `app.config.js` reviewed

## iOS Build

### Prerequisites
- [ ] Apple Developer account active ($99/year)
- [ ] App Store Connect app record created
- [ ] Bundle ID registered: `com.finora.app`

### Build Steps

1. **Configure EAS (if not done)**
   ```bash
   eas build:configure
   ```

2. **Create Production Build**
   ```bash
   eas build --platform ios --profile production
   ```

3. **Monitor Build**
   - Check EAS Build dashboard
   - Build typically takes 15-30 minutes
   - You'll receive email notification when complete

4. **Download Build** (optional)
   - Download `.ipa` from EAS dashboard
   - Or use EAS Submit to upload directly

### Post-Build

- [ ] Build successful (no errors)
- [ ] Download and verify `.ipa` file
- [ ] Test on physical iOS device (if downloaded)
- [ ] Verify app name, icon, and version

## Android Build

### Prerequisites
- [ ] Google Play Console account created ($25 one-time)
- [ ] Package name registered: `com.finora.app`
- [ ] Keystore generated (EAS handles automatically)

### Build Steps

1. **Configure EAS (if not done)**
   ```bash
   eas credentials
   ```
   - Select Android
   - Set up keystore (first time only)

2. **Create Production Build**
   ```bash
   eas build --platform android --profile production
   ```

3. **Monitor Build**
   - Check EAS Build dashboard
   - Build typically takes 10-20 minutes
   - You'll receive email notification when complete

4. **Download Build** (optional)
   - Download `.aab` from EAS dashboard
   - Or use EAS Submit to upload directly

### Post-Build

- [ ] Build successful (no errors)
- [ ] Download and verify `.aab` file
- [ ] Test on physical Android device (if downloaded)
- [ ] Verify app name, icon, and version

## Testing Production Builds

### Internal Testing

#### iOS (TestFlight)
1. **Upload to TestFlight**
   ```bash
   eas submit --platform ios --profile production
   ```
   Or manually upload `.ipa` to App Store Connect

2. **Add Internal Testers**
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
   - [ ] All permissions requested correctly

#### Android (Internal Testing)
1. **Upload to Play Console**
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
   - [ ] All permissions requested correctly

### Device Testing Matrix

Test on the following devices:

#### iOS
- [ ] iPhone 12/13/14 (iOS 15+)
- [ ] iPhone SE (small screen)
- [ ] iPad (tablet layout)
- [ ] Latest iOS version
- [ ] Previous iOS version (if supporting)

#### Android
- [ ] Pixel 6/7 (Android 12+)
- [ ] Samsung Galaxy (Android 11+)
- [ ] Small screen device (< 5")
- [ ] Large screen device (> 6.5")
- [ ] Tablet (if supporting)
- [ ] Latest Android version
- [ ] Android 8+ (minimum supported)

### Feature Testing

- [ ] **Authentication**
  - [ ] Email/password signup
  - [ ] Email/password login
  - [ ] Google Sign-In
  - [ ] Apple Sign-In (iOS)
  - [ ] Password reset
  - [ ] Logout

- [ ] **BillChop (Expense Splitting)**
  - [ ] Create expense
  - [ ] Split with friends
  - [ ] View balances
  - [ ] Settle up
  - [ ] Export data

- [ ] **Personal Finance**
  - [ ] Add income
  - [ ] Add expense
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
  - [ ] Leave group

- [ ] **Community**
  - [ ] View posts
  - [ ] Create post
  - [ ] Search
  - [ ] Filter

- [ ] **Offline Mode**
  - [ ] Create data offline
  - [ ] Sync when online
  - [ ] Handle conflicts

- [ ] **Push Notifications**
  - [ ] Receive notifications
  - [ ] Badge counts
  - [ ] Notification center

## Performance Testing

### Startup Time
- [ ] Cold start < 3 seconds
- [ ] Warm start < 1 second
- [ ] Background resume < 500ms

### Memory Usage
- [ ] Peak memory < 200MB
- [ ] No memory leaks
- [ ] Proper cleanup on navigation

### Battery Usage
- [ ] No excessive background activity
- [ ] GPS only when needed
- [ ] Efficient network requests

### Network Performance
- [ ] Offline mode works
- [ ] Sync is efficient
- [ ] No unnecessary requests

## Security Testing

- [ ] Authentication tokens secure
- [ ] No sensitive data in logs
- [ ] API keys not exposed
- [ ] Firestore rules enforced
- [ ] Storage rules enforced
- [ ] Input validation working
- [ ] XSS prevention working
- [ ] Rate limiting active

## Accessibility Testing

### iOS (VoiceOver)
- [ ] All buttons have labels
- [ ] Navigation is logical
- [ ] Forms are accessible
- [ ] Images have alt text

### Android (TalkBack)
- [ ] All buttons have labels
- [ ] Navigation is logical
- [ ] Forms are accessible
- [ ] Images have alt text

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

## Build Commands Reference

```bash
# iOS Production Build
eas build --platform ios --profile production

# Android Production Build
eas build --platform android --profile production

# Both Platforms
eas build --platform all --profile production

# Submit to App Store
eas submit --platform ios --profile production

# Submit to Play Store
eas submit --platform android --profile production

# View build status
eas build:list

# View build logs
eas build:view [BUILD_ID]
```

## Troubleshooting

### Common Build Issues

1. **Code Signing Errors (iOS)**
   - Verify Apple Developer account
   - Check bundle identifier matches
   - Re-run `eas build:configure`

2. **Keystore Errors (Android)**
   - Run `eas credentials` to regenerate
   - Verify package name matches

3. **Environment Variable Issues**
   - Check EAS secrets are set
   - Verify `.env.production` if using local builds

4. **Firebase Configuration Errors**
   - Verify production Firebase project
   - Check environment variables
   - Verify Firebase configuration (App Check optional)

## Next Steps

After successful builds and testing:

1. **Submit to App Stores** (Week 14)
2. **Monitor Builds** in EAS dashboard
3. **Track Issues** in Sentry
4. **Monitor Analytics** in Firebase

See [APP_STORE_SUBMISSION.md](./APP_STORE_SUBMISSION.md) for submission steps.

