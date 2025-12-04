# Staging Environment Setup Guide

## Overview

This guide walks you through setting up a staging environment for Finora, allowing you to test changes safely before deploying to production.

---

## Prerequisites

- Firebase account with access to create projects
- Expo account (for EAS Build)
- GitHub repository access

---

## Step 1: Create Staging Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com)
2. Click "Add project" or "Create a project"
3. Name it: `finora-staging` (or similar)
4. Follow the setup wizard:
   - Enable Google Analytics (optional, recommended)
   - Choose Analytics account
5. Wait for project creation

### Configure Firebase Services

1. **Firestore Database:**
   - Go to Firestore Database
   - Click "Create database"
   - Start in **test mode** (we'll add rules later)
   - Choose a location (same as production for consistency)

2. **Authentication:**
   - Go to Authentication
   - Click "Get started"
   - Enable Email/Password provider
   - Enable Phone provider (if using)

3. **Storage:**
   - Go to Storage
   - Click "Get started"
   - Start in **test mode**
   - Choose a location

4. **Cloud Functions:**
   - Go to Functions
   - Note: Functions will be deployed separately

---

## Step 2: Configure Environment Variables

1. **Get Staging Firebase Config:**
   - In Firebase Console, go to Project Settings (gear icon)
   - Scroll to "Your apps"
   - Click "Web app" or create one
   - Copy the config values

2. **Create `.env.staging` file:**
   ```bash
   cp env.example.staging .env.staging
   ```

3. **Fill in staging values:**
   ```env
   EXPO_PUBLIC_FIREBASE_API_KEY=your_staging_api_key
   EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=your-staging-project.firebaseapp.com
   EXPO_PUBLIC_FIREBASE_PROJECT_ID=your-staging-project-id
   EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=your-staging-project.appspot.com
   EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=123456789012
   EXPO_PUBLIC_FIREBASE_APP_ID=1:123456789012:web:abc123
   EXPO_PUBLIC_ENVIRONMENT=staging
   ```

4. **Verify `.env.staging` is in `.gitignore`** (should already be there)

---

## Step 3: Configure Expo Channels

Expo channels allow you to deploy different versions to different environments.

### Development Channel
- Used for local development
- Points to development Firebase project
- Config: `app.config.development.js`

### Staging Channel
- Used for testing before production
- Points to staging Firebase project
- Config: `app.config.staging.js`

### Production Channel
- Used for production releases
- Points to production Firebase project
- Config: `app.config.production.js`

### Setup Commands

```bash
# Install EAS CLI (if not already installed)
npm install -g eas-cli

# Login to Expo
eas login

# Configure EAS
eas build:configure

# Create channels (if not exists)
eas channel:create staging
eas channel:create production
```

---

## Step 4: Update App Configuration

The app config files are already created:
- `app.config.development.js` - Development
- `app.config.staging.js` - Staging
- `app.config.production.js` - Production

### Environment Detection

The app should detect which environment it's running in:

```typescript
// In your app code
import Constants from 'expo-constants';

const environment = Constants.expoConfig?.extra?.environment || 
                    process.env.EXPO_PUBLIC_ENVIRONMENT || 
                    'development';
```

---

## Step 5: Update CI/CD Pipeline

The CI/CD pipeline (`.github/workflows/ci.yml`) should be enhanced to:

1. **Run tests on PRs** (already done ✅)
2. **Deploy to staging on merge to `develop` branch**
3. **Deploy to production on merge to `main` branch**

### Example Workflow Enhancement

```yaml
# Add to .github/workflows/ci.yml

deploy-staging:
  needs: quality-checks
  runs-on: ubuntu-latest
  if: github.ref == 'refs/heads/develop'
  steps:
    - uses: actions/checkout@v4
    - uses: actions/setup-node@v4
    - run: npm ci
    - run: eas build --platform all --profile staging --non-interactive
    - run: eas update --channel staging --non-interactive
```

---

## Step 6: Test Staging Deployment

1. **Switch to staging environment:**
   ```bash
   # Load staging environment variables
   export $(cat .env.staging | xargs)
   
   # Or use a tool like dotenv-cli
   npx dotenv -e .env.staging -- npm start
   ```

2. **Build staging app:**
   ```bash
   eas build --platform ios --profile staging
   eas build --platform android --profile staging
   ```

3. **Update staging channel:**
   ```bash
   eas update --channel staging --message "Staging update"
   ```

4. **Test the staging app:**
   - Install on test device
   - Verify it connects to staging Firebase
   - Test all critical flows

---

## Step 7: Firestore Security Rules (Staging)

Copy production rules to staging, but make them more permissive for testing:

```javascript
// firestore.rules.staging
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // More permissive rules for staging testing
    match /{document=**} {
      allow read, write: if request.auth != null;
    }
  }
}
```

Deploy staging rules:
```bash
firebase deploy --only firestore:rules --project your-staging-project-id
```

---

## Step 8: Storage Rules (Staging)

Similar to Firestore, use more permissive rules for staging:

```javascript
// storage.rules.staging
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /{allPaths=**} {
      allow read, write: if request.auth != null;
    }
  }
}
```

Deploy staging rules:
```bash
firebase deploy --only storage:rules --project your-staging-project-id
```

---

## Step 9: Document Deployment Process

Create a deployment checklist:

### Staging Deployment Checklist
- [ ] All tests passing
- [ ] Code reviewed and approved
- [ ] Staging environment variables configured
- [ ] Staging Firebase project ready
- [ ] Build successful
- [ ] Update deployed to staging channel
- [ ] Manual testing completed
- [ ] No critical bugs found

### Production Deployment Checklist
- [ ] Staging testing completed successfully
- [ ] All production environment variables configured
- [ ] Production Firebase project ready
- [ ] Security rules reviewed
- [ ] Build successful
- [ ] Update deployed to production channel
- [ ] App Store/Play Store submission ready (if applicable)

---

## Troubleshooting

### Issue: Environment variables not loading
**Solution:** 
- Ensure `.env.staging` exists and is in the project root
- Restart Metro bundler: `npm start -- --reset-cache`
- Verify variables use `EXPO_PUBLIC_` prefix

### Issue: Wrong Firebase project connected
**Solution:**
- Check `.env.staging` has correct project ID
- Verify `app.config.staging.js` is being used
- Clear app data and restart

### Issue: Build fails
**Solution:**
- Check EAS credentials: `eas whoami`
- Verify environment variables are set in EAS secrets
- Check build logs for specific errors

---

## Next Steps

1. ✅ Create staging Firebase project
2. ✅ Configure environment variables
3. ✅ Set up Expo channels
4. ✅ Enhance CI/CD pipeline
5. ✅ Test staging deployment
6. ✅ Document rollback procedure
7. ✅ Set up feature flags (optional)

---

**Last Updated:** 2025-01-24

