# Production Configuration Guide

This guide covers all production configuration steps for Finora before building and submitting to app stores.

## Table of Contents

1. [Environment Variables](#environment-variables)
2. [Firebase Production Setup](#firebase-production-setup)
3. [App Configuration](#app-configuration)
4. [Code Signing](#code-signing)
5. [Build Configuration](#build-configuration)

## Environment Variables

### Required Environment Variables

Create a `.env.production` file (DO NOT commit this to git):

```bash
# Firebase Configuration
EXPO_PUBLIC_FIREBASE_API_KEY=your-production-api-key
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
EXPO_PUBLIC_FIREBASE_PROJECT_ID=your-production-project-id
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your-sender-id
EXPO_PUBLIC_FIREBASE_APP_ID=your-app-id
EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID=your-measurement-id

# Note: Firebase App Check with reCAPTCHA is not supported on iOS/Android
# App Check can be enabled later using DeviceCheckProvider (iOS) or PlayIntegrityProvider (Android)
# if additional security is needed

# Environment
EXPO_PUBLIC_ENVIRONMENT=production

# Sentry (if using)
EXPO_PUBLIC_SENTRY_DSN=your-production-sentry-dsn

# API Endpoints (if using custom backend)
EXPO_PUBLIC_API_URL=https://api.finora.app

# Feature Flags (optional)
EXPO_PUBLIC_ENABLE_ANALYTICS=true
EXPO_PUBLIC_ENABLE_CRASH_REPORTING=true
```

### Environment Variable Setup Steps

1. **Create Production Environment File**
   ```bash
   cp env.example .env.production
   ```

2. **Fill in Production Values**
   - Use production Firebase project credentials
   - Use production reCAPTCHA site key
   - Use production API endpoints

3. **Secure Storage**
   - Store `.env.production` securely (password manager, secure vault)
   - Never commit to git (already in `.gitignore`)
   - Share with team members securely

4. **EAS Secrets (Recommended)**
   ```bash
   # Set secrets for EAS builds
   eas secret:create --scope project --name EXPO_PUBLIC_FIREBASE_API_KEY --value your-value
   eas secret:create --scope project --name EXPO_PUBLIC_FIREBASE_PROJECT_ID --value your-value
   # ... repeat for all secrets
   ```

## Firebase Production Setup

### 1. Create Production Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Create a new project: "Finora Production"
3. Enable Google Analytics (recommended)
4. Note the project ID

### 2. Configure iOS App

1. In Firebase Console → Project Settings → Your apps
2. Add iOS app:
   - Bundle ID: `com.finora.app`
   - App nickname: "Finora iOS"
3. Download `GoogleService-Info.plist`
4. Place in `ios/` directory (if using bare workflow)

### 3. Configure Android App

1. In Firebase Console → Project Settings → Your apps
2. Add Android app:
   - Package name: `com.finora.app`
   - App nickname: "Finora Android"
3. Download `google-services.json`
4. Place in `android/app/` directory (if using bare workflow)

### 4. Enable Firebase Services

Enable the following in Firebase Console:

- ✅ **Authentication**
  - Email/Password
  - Google Sign-In
  - Apple Sign-In (iOS)
  
- ✅ **Firestore Database**
  - Create production database
  - Set up security rules (review `firestore.rules`)
  - Enable indexes
  
- ✅ **Storage**
  - Set up storage bucket
  - Review security rules (review `storage.rules`)
  
- ✅ **Cloud Functions**
  - Deploy production functions
  - Set up environment variables
  
- ⚠️ **App Check** (Optional - Not Currently Configured)
  - Note: reCAPTCHA v3 only works on web, not iOS/Android
  - Can be enabled later with DeviceCheckProvider (iOS) or PlayIntegrityProvider (Android)
  - Not required for initial production release

### 5. Security Rules Review

Before going to production:

1. **Firestore Rules** (`firestore.rules`)
   - Review all rules
   - Test with Rules Playground
   - Ensure user data isolation
   - Test edge cases

2. **Storage Rules** (`storage.rules`)
   - Review file size limits
   - Review allowed file types
   - Ensure user data isolation

3. **Deploy Rules**
   ```bash
   firebase deploy --only firestore:rules
   firebase deploy --only storage
   ```

### 6. Firebase Functions Deployment

```bash
cd functions
npm install
firebase use production  # Switch to production project
firebase deploy --only functions
```

## App Configuration

### Update app.config.js

The production configuration should include:

```javascript
module.exports = {
  expo: {
    name: "Finora",
    slug: "finora",
    version: "1.0.0",  // Update for each release
    orientation: "portrait",
    // ... other config
    extra: {
      eas: {
        projectId: "88fea681-6449-43c7-a64c-8749b26990d4"
      },
      environment: "production"
    }
  }
};
```

### Version Management

- **Version Format**: `MAJOR.MINOR.PATCH` (e.g., `1.0.0`)
- **iOS Build Number**: Increment for each App Store submission
- **Android Version Code**: Auto-incremented by EAS Build

Update version in:
- `app.config.js` → `version`
- `package.json` → `version` (keep in sync)

## Code Signing

### iOS Code Signing

#### Option 1: Automatic (EAS Build - Recommended)

EAS Build handles code signing automatically:

1. **Setup Apple Developer Account**
   - Enroll in [Apple Developer Program](https://developer.apple.com/programs/)
   - Cost: $99/year

2. **Configure EAS**
   ```bash
   eas build:configure
   ```
   - Select iOS
   - EAS will handle certificates and provisioning profiles

3. **Build**
   ```bash
   eas build --platform ios --profile production
   ```

#### Option 2: Manual (Xcode)

1. **Create Certificates**
   - App Store Distribution Certificate
   - Development Certificate (for testing)

2. **Create Provisioning Profiles**
   - App Store Provisioning Profile
   - Development Provisioning Profile

3. **Configure in Xcode**
   - Open `ios/Finora.xcworkspace`
   - Signing & Capabilities → Select team
   - Select provisioning profile

### Android Code Signing

#### Option 1: Automatic (EAS Build - Recommended)

1. **Generate Keystore** (first time only)
   ```bash
   eas credentials
   ```
   - Select Android
   - Select "Set up a new keystore"
   - EAS will generate and store securely

2. **Build**
   ```bash
   eas build --platform android --profile production
   ```

#### Option 2: Manual

1. **Generate Keystore**
   ```bash
   keytool -genkeypair -v -storetype PKCS12 -keystore finora-release.keystore -alias finora -keyalg RSA -keysize 2048 -validity 10000
   ```

2. **Store Securely**
   - Never commit keystore to git
   - Store in secure location
   - Backup securely

3. **Configure in `app.config.js`**
   ```javascript
   android: {
     // ... other config
     // For bare workflow only
   }
   ```

## Build Configuration

### EAS Build Configuration

The `eas.json` file is already configured with production profile:

```json
{
  "build": {
    "production": {
      "distribution": "store",
      "channel": "production",
      "env": {
        "EXPO_PUBLIC_ENVIRONMENT": "production"
      }
    }
  }
}
```

### Build Commands

#### iOS Production Build
```bash
eas build --platform ios --profile production
```

#### Android Production Build
```bash
eas build --platform android --profile production
```

#### Both Platforms
```bash
eas build --platform all --profile production
```

### Build Optimization

#### Android Optimization

1. **ProGuard/R8** (Automatic with EAS Build)
   - Enabled by default
   - Minifies and obfuscates code
   - Reduces bundle size

2. **Bundle Optimization**
   - Already configured in `app.config.js`
   - Uses Hermes engine (default)

#### iOS Optimization

1. **Bitcode** (Deprecated in Xcode 14+)
   - Not required for modern builds

2. **App Thinning**
   - Automatic with App Store distribution
   - Device-specific variants

### Build Artifacts

After successful build:

- **iOS**: `.ipa` file (uploaded to App Store Connect)
- **Android**: `.aab` file (uploaded to Play Console)

Download links available in EAS Build dashboard.

## Pre-Build Checklist

Before building for production:

- [ ] All environment variables set
- [ ] Firebase production project configured
- [ ] Security rules reviewed and deployed
- [ ] Cloud Functions deployed
- [ ] App Check configured (optional - not required for initial release)
- [ ] Version number updated
- [ ] Code signing configured
- [ ] All tests passing
- [ ] No console.log statements (use devConsole)
- [ ] Error tracking configured (Sentry)
- [ ] Analytics configured
- [ ] Legal documents reviewed
- [ ] App Store assets ready

## Next Steps

After configuration is complete:

1. **Build**: Create production builds
2. **Test**: Install on physical devices
3. **Submit**: Upload to app stores
4. **Monitor**: Track crashes and analytics

See [PRODUCTION_BUILD_CHECKLIST.md](./PRODUCTION_BUILD_CHECKLIST.md) for detailed build steps.

