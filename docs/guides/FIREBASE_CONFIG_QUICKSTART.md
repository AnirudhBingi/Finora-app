# Firebase Configuration - Quick Start Guide

## ⚡ Quick Setup (5 minutes)

### Step 1: Create .env file
```bash
cp env.example .env
```

### Step 2: Get your Firebase config
1. Go to https://console.firebase.google.com
2. Select your project
3. Click ⚙️ (Settings) → Project Settings
4. Scroll to "Your apps" → Select/Create Web App
5. Copy the configuration values

### Step 3: Fill in .env
```bash
EXPO_PUBLIC_FIREBASE_API_KEY=AIzaSyA...
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
EXPO_PUBLIC_FIREBASE_PROJECT_ID=your-project-id
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=123456789
EXPO_PUBLIC_FIREBASE_APP_ID=1:123456789:web:abc123
```

### Step 4: Restart Metro
```bash
npm start -- --reset-cache
```

## ✅ What Changed

### Before (Hardcoded Values ❌)
```typescript
const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY || 'AIzaSyA...',
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID || 'billchop-f89a5',
  // ... hardcoded fallbacks everywhere
};
```

### After (Environment Variables ✅)
```typescript
import { getFirebaseConfig } from '../config/env';

// Validates and throws helpful error if missing
const config = getFirebaseConfig();
```

## 🔍 How It Works

1. **Lazy Initialization**: Firebase only initializes when first accessed
2. **Runtime Validation**: Checks all required env vars on startup
3. **Helpful Errors**: Clear messages when config is missing
4. **Type Safety**: Full TypeScript support

## ❗ Common Errors

### Error: "Missing required environment variable: EXPO_PUBLIC_FIREBASE_API_KEY"
**Fix:** Create `.env` file with Firebase config (see Step 1-3 above)

### Error: Variables not loading
**Fix:** 
```bash
# Stop Metro (Ctrl+C)
npm start -- --reset-cache
```

### Error: "Firebase initialization failed"
**Fix:** Double-check your Firebase config values are correct

## 📝 Required Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `EXPO_PUBLIC_FIREBASE_API_KEY` | ✅ Yes | Firebase API Key |
| `EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN` | ✅ Yes | Auth domain |
| `EXPO_PUBLIC_FIREBASE_PROJECT_ID` | ✅ Yes | Project ID |
| `EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET` | ✅ Yes | Storage bucket |
| `EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | ✅ Yes | Messaging sender ID |
| `EXPO_PUBLIC_FIREBASE_APP_ID` | ✅ Yes | App ID |
| `EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID` | ⚪ Optional | Analytics ID |

## 🔒 Security Notes

- `.env` is in `.gitignore` - never commit it!
- These are **public** keys (safe for client-side)
- Data security = Firestore security rules (not hiding config)
- Secret keys belong in Firebase Console, not `.env`

## 🧪 Testing

### Test Missing Config
```bash
# Temporarily rename .env
mv .env .env.backup
npm start

# Expected: Clear error about missing variables
# Restore: mv .env.backup .env
```

### Test Valid Config
```bash
npm start
# Expected: "✅ Firebase app initialized successfully"
```

## 📚 More Details

- Full migration guide: [`FIREBASE_ENV_MIGRATION.md`](./FIREBASE_ENV_MIGRATION.md)
- Environment template: [`env.example`](./env.example)
- Validation code: [`src/config/env.ts`](./src/config/env.ts)

## 🆘 Need Help?

1. Check `env.example` for variable format
2. Verify Firebase Console settings match your `.env`
3. Restart Metro with `--reset-cache`
4. Review error message (they're designed to be helpful!)

---

**Last Updated:** October 13, 2025  
**Status:** ✅ Production Ready

