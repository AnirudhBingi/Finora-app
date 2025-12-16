# EAS Build Configuration Guide

## Overview

This guide explains how to use different app configurations for staging and production builds with EAS.

---

## The Issue

EAS doesn't allow `bundleIdentifier` and `package` in `eas.json` build profiles. These must be in `app.config.js` files.

---

## Solution: Use `--config` Flag

When building with EAS, use the `--config` flag to specify which config file to use:

### Staging Build

```bash
# iOS
eas build --platform ios --profile staging --config app.config.staging.js

# Android
eas build --platform android --profile staging --config app.config.staging.js
```

### Production Build

```bash
# iOS
eas build --platform ios --profile production --config app.config.production.js

# Android
eas build --platform android --profile production --config app.config.production.js
```

### Development Build

```bash
# Uses default app.config.js or app.config.development.js
eas build --platform ios --profile development
```

---

## Alternative: Single Config with Environment Variables

Instead of separate config files, you can use a single `app.config.js` that switches based on environment variables:

```javascript
// app.config.js
const environment = process.env.EXPO_PUBLIC_ENVIRONMENT || 'development';

const configs = {
  development: {
    ios: { bundleIdentifier: "com.expensetracker.app.dev" },
    android: { package: "com.expensetracker.app.dev" }
  },
  staging: {
    ios: { bundleIdentifier: "com.expensetracker.app.staging" },
    android: { package: "com.expensetracker.app.staging" }
  },
  production: {
    ios: { bundleIdentifier: "com.expensetracker.app" },
    android: { package: "com.expensetracker.app" }
  }
};

module.exports = {
  expo: {
    // ... base config
    ...configs[environment]
  }
};
```

Then set the environment variable in `eas.json`:

```json
{
  "build": {
    "staging": {
      "env": {
        "EXPO_PUBLIC_ENVIRONMENT": "staging"
      }
    }
  }
}
```

---

## Current Setup

We're using **separate config files** approach:
- `app.config.js` - Default/development
- `app.config.staging.js` - Staging
- `app.config.production.js` - Production

**To build:**
```bash
# Staging
eas build --platform ios --profile staging --config app.config.staging.js

# Production
eas build --platform ios --profile production --config app.config.production.js
```

---

## CI/CD Integration

Update your GitHub Actions workflows to use the `--config` flag:

```yaml
- name: Build for staging (iOS)
  run: |
    eas build --platform ios --profile staging --config app.config.staging.js --non-interactive --no-wait
```

---

## Next Steps

1. ✅ `eas.json` is now valid (removed bundleIdentifier/package)
2. ✅ Config files have correct bundle identifiers
3. ⏭️ Run `eas build:configure` again
4. ⏭️ Create channels: `eas channel:create staging` and `eas channel:create production`
5. ⏭️ Test a staging build with `--config` flag

---

**Last Updated:** 2025-01-24

