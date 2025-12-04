---
summary: |
  Production deployment guide for Finora. Covers environment setup,
  Firebase configuration, build process, and deployment to app stores.
audience: [Developers, DevOps]
status: authoritative
last_updated: 2025-10-13
related_docs:
  - /docs/guides/setup.md
  - /docs/planning/pending-config-changes.md
  - /firebase.json
---

# 🚀 Deployment Guide

**Production deployment for Finora (VibeCode Expense Tracker)**

---

## 📋 Pre-Deployment Checklist

### Code Quality
- [ ] All tests passing (`npm test`)
- [ ] No TypeScript errors (`npm run type-check`)
- [ ] No ESLint errors (`npm run lint`)
- [ ] Code reviewed and approved
- [ ] Changelog updated

### Configuration
- [ ] Environment variables set
- [ ] Firebase project configured (production)
- [ ] API keys secured
- [ ] App config updated (`app.config.js`)
- [ ] Version number incremented

### Firebase
- [ ] Firestore security rules deployed
- [ ] Firestore indexes created
- [ ] Storage rules deployed
- [ ] Firebase Functions built and tested
- [ ] Authentication providers enabled

### Assets
- [ ] App icon finalized (`assets/icon.png`)
- [ ] Splash screen finalized (`assets/splash.png`)
- [ ] Adaptive icon for Android (`assets/adaptive-icon.png`)

---

## ⚙️ Environment Setup

### Production Environment Variables

**Create `.env.production`:**
```env
# Firebase Production Config
EXPO_PUBLIC_FIREBASE_API_KEY=your_production_api_key
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=your_production_auth_domain
EXPO_PUBLIC_FIREBASE_PROJECT_ID=your_production_project_id
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=your_production_storage_bucket
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_production_sender_id
EXPO_PUBLIC_FIREBASE_APP_ID=your_production_app_id
EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID=your_production_measurement_id

# App Configuration
EXPO_PUBLIC_ENV=production
EXPO_PUBLIC_API_URL=https://api.finora.app
```

**Load in `app.config.production.js`:**
```javascript
module.exports = {
  expo: {
    name: "Finora - Expense Tracker",
    slug: "finora-expense-tracker",
    version: "1.0.0",
    // ... production config
  }
};
```

---

## 🏗️ Build Process

### Option 1: EAS Build (Recommended)

**Setup EAS:**
```bash
# Install EAS CLI
npm install -g eas-cli

# Login
eas login

# Configure project
eas build:configure
```

**Build for iOS:**
```bash
# Development build
eas build --platform ios --profile development

# Production build
eas build --platform ios --profile production
```

**Build for Android:**
```bash
# Development build
eas build --platform android --profile development

# Production build (AAB for Play Store)
eas build --platform android --profile production
```

**Build for Both:**
```bash
eas build --platform all --profile production
```

### Option 2: Local Build

**iOS (macOS only):**
```bash
# Build for iOS
expo build:ios

# Or native build
cd ios
xcodebuild ...
```

**Android:**
```bash
# Build for Android
expo build:android

# Or native build
cd android
./gradlew assembleRelease
```

---

## 🔥 Firebase Deployment

### 1. Deploy Firestore Rules

```bash
# Test rules locally first
firebase emulators:start

# Deploy to production
firebase deploy --only firestore:rules
```

**Verify rules:**
```javascript
// firestore.rules
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Ensure all collections have proper rules
    match /users/{userId} {
      allow read, write: if request.auth.uid == userId;
    }
    // ... etc
  }
}
```

### 2. Create Firestore Indexes

```bash
# Deploy indexes
firebase deploy --only firestore:indexes
```

**Check `firestore.indexes.json`:**
```json
{
  "indexes": [
    {
      "collectionGroup": "expenses",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "paidBy", "order": "ASCENDING" },
        { "fieldPath": "createdAt", "order": "DESCENDING" }
      ]
    }
  ]
}
```

### 3. Deploy Storage Rules

```bash
firebase deploy --only storage
```

### 4. Deploy Firebase Functions

**Build functions first:**
```bash
scripts\utilities\build-functions.bat

# Or manually:
cd functions
npm install
npm run build
cd ..
```

**Deploy:**
```bash
# Deploy all functions
firebase deploy --only functions

# Deploy specific function
firebase deploy --only functions:functionName
```

**Verify deployment:**
```bash
firebase functions:log
```

---

## 📱 App Store Deployment

### iOS App Store

**Prerequisites:**
- Apple Developer Account ($99/year)
- App Store Connect account
- Certificates and provisioning profiles

**Steps:**
1. **Build production IPA:**
   ```bash
   eas build --platform ios --profile production
   ```

2. **Download IPA** from EAS dashboard

3. **Upload to App Store Connect:**
   ```bash
   # Using Transporter app (macOS)
   # Or use EAS Submit:
   eas submit --platform ios
   ```

4. **Complete App Store listing:**
   - Screenshots
   - Description
   - Keywords
   - Privacy policy URL
   - Support URL

5. **Submit for review**

6. **Wait for approval** (1-3 days typically)

### Android Play Store

**Prerequisites:**
- Google Play Developer Account ($25 one-time)
- Play Console access
- Signing key generated

**Steps:**
1. **Build production AAB:**
   ```bash
   eas build --platform android --profile production
   ```

2. **Download AAB** from EAS dashboard

3. **Upload to Play Console:**
   ```bash
   # Or use EAS Submit:
   eas submit --platform android
   ```

4. **Complete Play Store listing:**
   - Screenshots (phone + tablet)
   - Feature graphic
   - Description
   - Privacy policy URL
   - Content rating questionnaire

5. **Create release:**
   - Production track
   - Staged rollout (recommended: 20% → 50% → 100%)

6. **Submit for review**

7. **Wait for approval** (1-3 days typically)

---

## 🔐 Security Checklist

### Pre-Production
- [ ] Remove all console.log in production build
- [ ] Environment variables not in code
- [ ] API keys secured (not in git)
- [ ] Firebase security rules hardened
- [ ] No test/mock data in production
- [ ] Authentication required for all operations
- [ ] Input validation on all forms
- [ ] SQL injection prevention (if applicable)
- [ ] XSS prevention

### Code Review
- [ ] No sensitive data hardcoded
- [ ] No debug flags left enabled
- [ ] Proper error handling everywhere
- [ ] No excessive permissions requested

---

## 📊 Monitoring & Analytics

### Firebase Analytics

**Verify enabled in `app.config.js`:**
```javascript
expo: {
  plugins: [
    // ... other plugins
    '@react-native-firebase/analytics' // If using
  ]
}
```

**Track key events:**
```typescript
import { AnalyticsService } from '../services/AnalyticsService';

// Screen views (automatic)
// Custom events
AnalyticsService.trackEvent('expense_created', {
  amount: expense.amount,
  category: expense.category
});
```

### Error Tracking

**Recommended:** Sentry (see `/docs/planning/pending-config-changes.md`)

**Future setup:**
```typescript
import * as Sentry from '@sentry/react-native';

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment: 'production',
  enableAutoSessionTracking: true,
  tracesSampleRate: 1.0,
});
```

### Performance Monitoring

**Firebase Performance:**
```bash
# Enable in Firebase Console
# Add to app.config.js plugins
```

---

## 🎯 Release Process

### Version Management

**Update version:**
```json
// package.json
{
  "version": "1.0.0" // Increment per semver
}

// app.config.js
{
  expo: {
    version: "1.0.0",
    ios: {
      buildNumber: "1" // Increment each build
    },
    android: {
      versionCode: 1 // Increment each build
    }
  }
}
```

**Versioning Scheme:**
- **Major:** Breaking changes (1.0.0 → 2.0.0)
- **Minor:** New features (1.0.0 → 1.1.0)
- **Patch:** Bug fixes (1.0.0 → 1.0.1)

### Release Checklist

1. [ ] Code freeze
2. [ ] Final testing
3. [ ] Build production binaries
4. [ ] Test production build
5. [ ] Deploy Firebase (rules, functions, indexes)
6. [ ] Submit to app stores
7. [ ] Monitor for crashes
8. [ ] Prepare hotfix process

---

## 🚨 Rollback Plan

### If Critical Bug Found

**Immediate:**
1. Pull app from store (if critical security issue)
2. Prepare hotfix
3. Fast-track review

**For Server-Side:**
```bash
# Rollback Firestore rules
firebase deploy --only firestore:rules --rollback

# Rollback functions
firebase functions:delete functionName
firebase deploy --only functions
```

**For Client App:**
- Can't force update (users must update)
- Prepare and release hotfix ASAP
- Use in-app messaging to warn users

---

## 📖 Related Documentation

- **Setup Guide:** [/docs/guides/setup.md](setup.md)
- **Pending Config Changes:** [/docs/planning/pending-config-changes.md](../planning/pending-config-changes.md)
- **Firebase Config:** [/firebase.json](../../firebase.json)

---

**Last Updated:** October 13, 2025  
**Maintainer:** Development Team  
**Status:** Ready for production deployment


