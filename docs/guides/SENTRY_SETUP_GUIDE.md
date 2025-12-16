# Sentry Setup Guide

**Purpose:** Set up Sentry for error tracking, crash reporting, and performance monitoring  
**Last Updated:** 2025-01-24

---

## Overview

Sentry provides:
- **Crash Reporting:** Automatic crash reports with stack traces
- **Error Tracking:** Track all errors with full context
- **Release Tracking:** Link errors to code versions
- **Performance Monitoring:** Track app performance metrics
- **Alerts:** Email/Slack notifications on critical errors

---

## Installation

### 1. Install Sentry Packages

```bash
npm install @sentry/react-native
npm install --save-dev @sentry/wizard
```

### 2. Run Sentry Wizard

```bash
npx @sentry/wizard -i reactNative -p ios android
```

The wizard will:
- Configure Sentry for React Native
- Set up iOS and Android native configurations
- Create `sentry.properties` files
- Update `app.json`/`app.config.js`

---

## Configuration

### 1. Create Sentry Configuration File

Create `src/config/sentry.ts`:

```typescript
import * as Sentry from '@sentry/react-native';
import { isDevelopment } from './env';

/**
 * Initialize Sentry for error tracking and crash reporting
 */
export function initializeSentry() {
  const dsn = process.env.EXPO_PUBLIC_SENTRY_DSN;
  
  if (!dsn) {
    console.warn('⚠️ Sentry DSN not configured. Error tracking disabled.');
    return;
  }

  Sentry.init({
    dsn,
    debug: isDevelopment(),
    environment: process.env.EXPO_PUBLIC_ENV || 'development',
    tracesSampleRate: isDevelopment() ? 1.0 : 0.1, // 100% in dev, 10% in prod
    enableAutoSessionTracking: true,
    sessionTrackingIntervalMillis: 30000,
    attachStacktrace: true,
    enableNativeCrashHandling: true,
    enableAutoPerformanceInstrumentation: true,
    beforeSend(event, hint) {
      // Filter out development errors if needed
      if (isDevelopment() && event.exception) {
        const error = hint.originalException;
        if (error instanceof Error && error.message.includes('Warning:')) {
          return null; // Don't send warnings in development
        }
      }
      return event;
    },
  });

  console.log('✅ Sentry initialized');
}

/**
 * Set user context for error tracking
 */
export function setSentryUser(userId: string, email?: string, username?: string) {
  Sentry.setUser({
    id: userId,
    email,
    username,
  });
}

/**
 * Clear user context (on logout)
 */
export function clearSentryUser() {
  Sentry.setUser(null);
}

/**
 * Add breadcrumb for debugging
 */
export function addSentryBreadcrumb(message: string, category?: string, level?: Sentry.Severity) {
  Sentry.addBreadcrumb({
    message,
    category: category || 'default',
    level: level || Sentry.Severity.Info,
    timestamp: Date.now() / 1000,
  });
}

/**
 * Capture exception manually
 */
export function captureException(error: Error, context?: Record<string, any>) {
  Sentry.withScope((scope) => {
    if (context) {
      scope.setContext('custom', context);
    }
    Sentry.captureException(error);
  });
}

/**
 * Capture message manually
 */
export function captureMessage(message: string, level: Sentry.Severity = Sentry.Severity.Info) {
  Sentry.captureMessage(message, level);
}

/**
 * Start a transaction for performance monitoring
 */
export function startTransaction(name: string, op: string) {
  return Sentry.startTransaction({
    name,
    op,
  });
}
```

### 2. Update Environment Variables

Add to `.env`:

```bash
EXPO_PUBLIC_SENTRY_DSN=https://your-sentry-dsn@sentry.io/project-id
EXPO_PUBLIC_ENV=development
```

Add to `env.example`:

```bash
EXPO_PUBLIC_SENTRY_DSN=
EXPO_PUBLIC_ENV=development
```

### 3. Initialize Sentry in App Entry Point

Update `App.tsx` or your root component:

```typescript
import { initializeSentry } from './src/config/sentry';

// Initialize Sentry before anything else
initializeSentry();

// Rest of your app initialization
```

### 4. Integrate with Error Boundary

Update `src/components/ErrorBoundary.tsx`:

```typescript
import { captureException } from '../config/sentry';

componentDidCatch(error: Error, errorInfo: ErrorInfo) {
  // ... existing code ...
  
  // Send to Sentry
  captureException(error, {
    errorId: this.state.errorId,
    componentStack: errorInfo.componentStack,
    retryCount: this.state.retryCount,
  });
}
```

### 5. Set User Context on Login

Update your auth flow:

```typescript
import { setSentryUser } from '../config/sentry';

// After successful login
setSentryUser(user.id, user.email, user.name);
```

### 6. Clear User Context on Logout

```typescript
import { clearSentryUser } from '../config/sentry';

// On logout
clearSentryUser();
```

---

## Usage

### Capture Errors Manually

```typescript
import { captureException } from '../config/sentry';

try {
  // Your code
} catch (error) {
  captureException(error as Error, {
    feature: 'expense-creation',
    action: 'create-expense',
  });
}
```

### Add Breadcrumbs

```typescript
import { addSentryBreadcrumb } from '../config/sentry';

addSentryBreadcrumb('User clicked create expense button', 'user-action');
addSentryBreadcrumb('Expense form validation passed', 'validation');
```

### Track Performance

```typescript
import { startTransaction } from '../config/sentry';

const transaction = startTransaction('expense-creation', 'user-action');

// Your code

transaction.finish();
```

---

## Release Tracking

### 1. Configure Release in `app.config.js`

```javascript
export default {
  // ... other config
  extra: {
    sentryRelease: `${process.env.EXPO_PUBLIC_APP_VERSION || '1.0.0'}-${Date.now()}`,
  },
};
```

### 2. Upload Source Maps (for production)

Add to your build script:

```bash
sentry-cli releases files <release> upload-sourcemaps --dist <dist-path>
```

---

## Alerts Configuration

### 1. Set Up Alerts in Sentry Dashboard

1. Go to Sentry Dashboard → Alerts
2. Create alert rules:
   - **Critical Errors:** Errors with level "fatal" or "error"
   - **High Error Rate:** >10 errors in 5 minutes
   - **New Issues:** New error types
   - **Performance Issues:** Transactions >3s

### 2. Configure Notifications

- Email notifications (default)
- Slack integration (optional)
- PagerDuty integration (optional)

---

## Testing

### Test Error Reporting

```typescript
import { captureException } from '../config/sentry';

// Test error capture
captureException(new Error('Test error'), {
  test: true,
});
```

### Test Crash Reporting

Add a test button (development only):

```typescript
if (__DEV__) {
  <Button
    title="Test Crash"
    onPress={() => {
      throw new Error('Test crash');
    }}
  />
}
```

---

## Best Practices

1. **Don't Over-Log:** Only capture meaningful errors
2. **Add Context:** Include relevant user actions and state
3. **Filter Sensitive Data:** Don't log passwords, tokens, or PII
4. **Use Breadcrumbs:** Add breadcrumbs for debugging context
5. **Set User Context:** Always set user context after login
6. **Release Tracking:** Tag releases for easier debugging
7. **Monitor Performance:** Use transactions for critical flows

---

## Troubleshooting

### Sentry Not Initializing

- Check `EXPO_PUBLIC_SENTRY_DSN` is set
- Verify DSN format is correct
- Check console for initialization errors

### Errors Not Appearing in Sentry

- Verify network connectivity
- Check Sentry dashboard for rate limiting
- Verify release configuration
- Check `beforeSend` filter isn't blocking events

### Source Maps Not Working

- Verify source maps are uploaded
- Check release version matches
- Verify source map paths are correct

---

## Resources

- [Sentry React Native Docs](https://docs.sentry.io/platforms/react-native/)
- [Sentry Best Practices](https://docs.sentry.io/product/best-practices/)
- [Sentry Performance Monitoring](https://docs.sentry.io/product/performance/)

---

**Next Steps:**
1. Install Sentry packages
2. Run Sentry wizard
3. Configure DSN
4. Integrate with ErrorBoundary
5. Set up user context
6. Configure alerts

---

**Last Updated:** 2025-01-24

