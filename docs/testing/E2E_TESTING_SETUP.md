# E2E Testing Setup with Maestro

## Overview

Maestro is a simple, declarative E2E testing framework for mobile apps. It works with Expo apps without requiring native builds, making it ideal for React Native development.

**Why Maestro over Detox?**
- ✅ No native build required (works with Expo)
- ✅ Simpler syntax (YAML-based)
- ✅ Faster setup
- ✅ Works with both iOS and Android
- ✅ Active development and good documentation

---

## Installation

### 1. Install Maestro CLI

**macOS/Linux:**
```bash
curl -Ls "https://get.maestro.mobile.dev" | bash
```

**Windows:**
```bash
# Using Scoop
scoop bucket add maestro https://github.com/mobile-dev-inc/scoop-bucket.git
scoop install maestro
```

**Or download from:** https://maestro.mobile.dev/getting-started/installing-maestro

### 2. Verify Installation

```bash
maestro --version
```

---

## Running Tests

### Run All Tests

```bash
maestro test .maestro/
```

### Run Specific Test

```bash
maestro test .maestro/signup-flow.yaml
maestro test .maestro/login-flow.yaml
maestro test .maestro/create-expense-flow.yaml
```

### Run on Specific Platform

```bash
# iOS
maestro test .maestro/ --platform ios

# Android
maestro test .maestro/ --platform android
```

### Run on Device/Emulator

```bash
# iOS Simulator
maestro test .maestro/ --device "iPhone 14"

# Android Emulator
maestro test .maestro/ --device "Pixel_5_API_33"
```

---

## Test Structure

Tests are written in YAML format:

```yaml
appId: com.expensetracker.app
---
- launchApp
- assertVisible: "Login"
- tapOn: "Sign In"
- assertVisible: "Dashboard"
```

### Common Commands

- `launchApp` - Launch the app
- `assertVisible: "Text"` - Assert text is visible
- `tapOn: "Text"` - Tap on element with text
- `inputText: "text"` - Input text into focused field
- `scroll` - Scroll the screen
- `swipe` - Swipe gesture
- `waitForAnimationToEnd` - Wait for animations

### Full Documentation

See: https://maestro.mobile.dev/

---

## CI/CD Integration

### GitHub Actions Example

```yaml
name: E2E Tests

on:
  pull_request:
    branches: [ main, develop ]

jobs:
  e2e-ios:
    runs-on: macos-latest
    steps:
      - uses: actions/checkout@v4
      - name: Install Maestro
        run: curl -Ls "https://get.maestro.mobile.dev" | bash
      - name: Build iOS app
        run: eas build --platform ios --profile development
      - name: Run E2E tests
        run: maestro test .maestro/ --platform ios

  e2e-android:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Install Maestro
        run: curl -Ls "https://get.maestro.mobile.dev" | bash
      - name: Build Android app
        run: eas build --platform android --profile development
      - name: Run E2E tests
        run: maestro test .maestro/ --platform android
```

---

## Writing Tests

### Best Practices

1. **Use Test IDs** (recommended for stability)
   ```yaml
   - tapOn:
       id: "sign-in-button"
   ```

2. **Add Test IDs to Components**
   ```tsx
   <Button testID="sign-in-button">Sign In</Button>
   ```

3. **Use Assertions**
   ```yaml
   - assertVisible: "Dashboard"
   - assertNotVisible: "Loading"
   ```

4. **Handle Async Operations**
   ```yaml
   - waitForAnimationToEnd
   - assertVisible: "Content Loaded"
   ```

5. **Organize Tests by Feature**
   - `signup-flow.yaml`
   - `login-flow.yaml`
   - `create-expense-flow.yaml`
   - `settlement-flow.yaml`

---

## Current Test Files

- `.maestro/signup-flow.yaml` - Signup → Onboarding → Dashboard
- `.maestro/login-flow.yaml` - Login → Dashboard
- `.maestro/create-expense-flow.yaml` - Create expense flow

---

## Next Steps

1. ✅ Maestro installed
2. ✅ Sample tests created
3. ⏭️ Add test IDs to critical UI components
4. ⏭️ Create more comprehensive test flows
5. ⏭️ Integrate into CI/CD pipeline

---

## Troubleshooting

### Test Fails: Element Not Found
- Check if text matches exactly (case-sensitive)
- Add test IDs to components
- Use `maestro studio` to inspect UI

### Test Fails: App Not Launching
- Ensure app is built and installed
- Check `appId` in test file matches actual app ID
- Verify device/emulator is running

### Test Fails: Timing Issues
- Add `waitForAnimationToEnd`
- Increase wait times if needed
- Use `assertVisible` to wait for elements

---

**Last Updated:** 2025-01-24

