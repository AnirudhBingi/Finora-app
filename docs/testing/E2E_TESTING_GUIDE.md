# E2E Testing Guide with Maestro

## Overview

Maestro is a simple, declarative E2E testing framework for mobile apps. It's easier to set up and use than Detox, making it ideal for React Native/Expo apps.

## Installation

### Prerequisites
- Node.js 18+
- Expo CLI
- iOS Simulator (for iOS testing) or Android Emulator (for Android testing)

### Install Maestro CLI

**macOS/Linux:**
```bash
curl -Ls "https://get.maestro.mobile.dev" | bash
```

**Windows (PowerShell):**
```powershell
# Download from: https://maestro.mobile.dev/getting-started/installing-maestro
# Or use Chocolatey:
choco install maestro
```

**Verify installation:**
```bash
maestro --version
```

## Configuration

### 1. Set App ID

Update `.maestro/config.yaml` with your app ID:

```yaml
appId: com.yourcompany.finora
```

Or use environment variable:
```bash
export APP_ID=com.yourcompany.finora
```

### 2. Build Test App

For Expo apps, you need to build a development client:

```bash
# iOS
eas build --profile development --platform ios

# Android
eas build --profile development --platform android
```

Or use Expo Go for development (limited features).

## Running Tests

### Run All Tests
```bash
maestro test .maestro/flows
```

### Run Specific Test
```bash
maestro test .maestro/flows/signup-flow.yaml
```

### Run with App ID
```bash
maestro test .maestro/flows --app-id com.yourcompany.finora
```

### Run on Specific Device
```bash
# iOS
maestro test .maestro/flows --device "iPhone 15 Pro"

# Android
maestro test .maestro/flows --device "Pixel 7"
```

## Test Structure

### Basic Test Flow
```yaml
appId: com.yourcompany.finora
---
- launchApp
- assertVisible: "Welcome"
- tapOn: "Sign Up"
- inputText: "test@example.com"
- tapOn: "Next"
```

### Common Commands

- `launchApp` - Launch the app
- `assertVisible: "Text"` - Assert text is visible
- `tapOn: "Button"` - Tap on element
- `inputText: "text"` - Input text
- `scroll` - Scroll screen
- `swipe` - Swipe gesture
- `waitForAnimationToEnd` - Wait for animations
- `runScript: "script.js"` - Run custom script

### Advanced Features

**Variables:**
```yaml
- runScript: |
    maestro.setVariable("email", "test@example.com")
- inputText: ${email}
```

**Conditions:**
```yaml
- if:
    visible: "Error"
  then:
    - tapOn: "Dismiss"
```

**Loops:**
```yaml
- repeat:
    times: 3
  do:
    - tapOn: "Next"
```

## Test Files

### Current Test Flows

1. **signup-flow.yaml** - User registration flow
2. **expense-flow.yaml** - Expense creation and settlement
3. **chore-flow.yaml** - Chore creation and completion

### Adding New Tests

Create a new `.yaml` file in `.maestro/flows/`:

```yaml
appId: ${APP_ID}
---
- launchApp
- # Your test steps here
```

## CI/CD Integration

### GitHub Actions

Add to `.github/workflows/ci.yml`:

```yaml
- name: Run E2E Tests
  run: |
    maestro test .maestro/flows --app-id ${{ secrets.APP_ID }}
```

### Local Testing

```bash
# Start Expo dev server
npm start

# In another terminal, run Maestro
maestro test .maestro/flows
```

## Best Practices

1. **Use IDs over text** - Prefer `testID` over text for element selection
2. **Wait for animations** - Use `waitForAnimationToEnd` after navigation
3. **Isolate tests** - Each test should be independent
4. **Use variables** - Store test data in variables
5. **Clean up** - Reset app state between tests

## Troubleshooting

### App Not Found
- Ensure app is installed on device/emulator
- Check app ID matches in config

### Element Not Found
- Use Maestro Studio to inspect elements: `maestro studio`
- Add `testID` props to React Native components

### Flaky Tests
- Add `waitForAnimationToEnd` after navigation
- Increase timeout: `- waitForAnimationToEnd: 2000`
- Use `assertVisible` before interactions

## Resources

- [Maestro Documentation](https://maestro.mobile.dev/)
- [Maestro Commands](https://maestro.mobile.dev/reference/commands)
- [Maestro Examples](https://maestro.mobile.dev/examples)

---

**Last Updated:** 2025-01-24

