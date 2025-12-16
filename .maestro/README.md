# Maestro E2E Test Flows

This directory contains end-to-end (E2E) test flows for Finora using [Maestro](https://maestro.mobile.dev/).

## Setup

1. **Install Maestro:**
   ```bash
   curl -Ls "https://get.maestro.mobile.dev" | bash
   ```

2. **Set Environment Variables:**
   - `APP_ID`: Your app bundle ID (e.g., `com.finora.app`)
   - `TEST_USER_EMAIL`: Test user email
   - `TEST_USER_PASSWORD`: Test user password
   - `TEST_USER_PHONE`: Test user phone number

3. **Configure App ID:**
   Update `.maestro/config.yaml` with your app bundle ID, or set it per flow.

## Test Flows

### 1. `auth-signup-flow.yaml`
Tests the complete signup flow:
- User signup
- Form validation
- Navigation to main app
- Onboarding completion

### 2. `auth-login-flow.yaml`
Tests login and logout:
- User login
- Navigation to main app
- User logout
- Return to auth screen

### 3. `expense-creation-flow.yaml`
Tests expense creation:
- Navigate to BillChop
- Create new expense
- Fill expense form
- Submit expense
- Verify expense appears in list

### 4. `chore-creation-flow.yaml`
Tests chore creation and completion:
- Navigate to Chores
- Create new chore
- Fill chore form
- Submit chore
- Verify chore appears in list
- Mark chore as complete
- Verify completion

### 5. `data-sync-offline-flow.yaml`
Tests offline functionality:
- Create content while offline
- Verify content is queued
- Sync when connection restored
- Verify content synced

## Running Tests

### Run All Tests
```bash
npm run test:e2e
```

### Run iOS Tests
```bash
npm run test:e2e:ios
```

### Run Android Tests
```bash
npm run test:e2e:android
```

### Run Specific Flow
```bash
maestro test .maestro/flows/auth-login-flow.yaml
```

### Run with App ID
```bash
maestro test .maestro/flows/auth-login-flow.yaml --app-id com.finora.app
```

## Test Environment

### Prerequisites
- iOS Simulator or Android Emulator running
- App installed on device/emulator
- Test user account created (for login tests)

### Test Data
- Test user email: `test@finora.app` (configurable)
- Test user password: `TestPassword123!` (configurable)
- Test user phone: `+1234567890` (configurable)

## Writing New Flows

### Basic Structure
```yaml
appId: ${APP_ID}
---
- launchApp
- assertVisible: "Expected Text"
- tapOn: "Button Text"
- inputText: "Text to input"
```

### Best Practices
1. Use `optional: true` for elements that may not always be visible
2. Use `timeout` for assertions that may take time
3. Use `runFlow` with `when` conditions for conditional logic
4. Use regex patterns for flexible text matching: `".*text.*"`
5. Test on both iOS and Android

### Common Patterns

#### Conditional Navigation
```yaml
- runFlow:
    when:
      visible: ".*condition.*"
    commands:
      - tapOn: "Action"
```

#### Wait for Element
```yaml
- assertVisible:
    - ".*element.*"
    timeout: 10000
```

#### Optional Actions
```yaml
- tapOn:
    text: ".*button.*"
    optional: true
```

## Troubleshooting

### Tests Fail to Find Elements
- Check element text/ID matches exactly
- Use regex patterns for flexible matching: `".*text.*"`
- Add `optional: true` for elements that may not exist
- Increase `timeout` for slow-loading elements

### App Not Launching
- Verify app is installed on device/emulator
- Check `APP_ID` is correct
- Ensure device/emulator is running

### Tests Timing Out
- Increase timeout values
- Check app performance
- Verify network connectivity (for online tests)

### Flaky Tests
- Add explicit waits before assertions
- Use more specific selectors
- Check for race conditions
- Verify test data is clean

## CI/CD Integration

Maestro tests can be integrated into CI/CD pipelines:

```yaml
# Example GitHub Actions workflow
- name: Run E2E Tests
  run: |
    maestro test .maestro/flows/
```

## Notes

- Maestro uses text matching and element IDs for navigation
- Some flows require manual steps (e.g., airplane mode for offline tests)
- Test data should be cleaned up between test runs
- Tests are designed to be idempotent where possible

## Resources

- [Maestro Documentation](https://maestro.mobile.dev/)
- [Maestro Best Practices](https://maestro.mobile.dev/best-practices)
- [Maestro Examples](https://maestro.mobile.dev/examples)

---

**Last Updated:** 2025-01-24

