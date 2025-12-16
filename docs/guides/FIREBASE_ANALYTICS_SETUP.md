# Firebase Analytics Setup Guide

**Purpose:** Set up Firebase Analytics for user behavior tracking and engagement metrics  
**Last Updated:** 2025-01-24

---

## Overview

Firebase Analytics provides:
- **Event Tracking:** Track user actions (signup, expense creation, etc.)
- **User Properties:** Segment users by attributes
- **Funnels:** Track conversion paths (signup → first expense)
- **Dashboards:** Visualize user engagement metrics
- **Audiences:** Create user segments for targeting

---

## Installation

Firebase Analytics is included with Firebase SDK. No additional installation needed if Firebase is already set up.

---

## Configuration

### 1. Create Analytics Utility

Create `src/utils/analytics.ts`:

```typescript
import { getAnalytics, logEvent, setUserProperties, setUserId, Analytics } from 'firebase/analytics';
import { getFirebaseApp } from '../lib/firebase';

let analytics: Analytics | null = null;

/**
 * Initialize Firebase Analytics
 */
export function initializeAnalytics(): Analytics {
  if (analytics) {
    return analytics;
  }

  try {
    const app = getFirebaseApp();
    analytics = getAnalytics(app);
    console.log('✅ Firebase Analytics initialized');
    return analytics;
  } catch (error) {
    console.warn('⚠️ Failed to initialize Firebase Analytics:', error);
    // Return a mock analytics object in development
    return null as any;
  }
}

/**
 * Get Analytics instance
 */
export function getAnalyticsInstance(): Analytics | null {
  if (!analytics) {
    return initializeAnalytics();
  }
  return analytics;
}

/**
 * Log a custom event
 */
export function logAnalyticsEvent(
  eventName: string,
  parameters?: Record<string, any>
) {
  try {
    const instance = getAnalyticsInstance();
    if (!instance) return;

    // Filter out undefined/null values
    const filteredParams = parameters
      ? Object.fromEntries(
          Object.entries(parameters).filter(([_, v]) => v !== undefined && v !== null)
        )
      : undefined;

    logEvent(instance, eventName, filteredParams);
  } catch (error) {
    console.warn('Failed to log analytics event:', error);
  }
}

/**
 * Set user ID for analytics
 */
export function setAnalyticsUserId(userId: string) {
  try {
    const instance = getAnalyticsInstance();
    if (!instance) return;

    setUserId(instance, userId);
  } catch (error) {
    console.warn('Failed to set analytics user ID:', error);
  }
}

/**
 * Set user properties
 */
export function setAnalyticsUserProperties(properties: Record<string, string>) {
  try {
    const instance = getAnalyticsInstance();
    if (!instance) return;

    setUserProperties(instance, properties);
  } catch (error) {
    console.warn('Failed to set analytics user properties:', error);
  }
}

/**
 * Clear user data (on logout)
 */
export function clearAnalyticsUser() {
  try {
    const instance = getAnalyticsInstance();
    if (!instance) return;

    setUserId(instance, null);
    setUserProperties(instance, {});
  } catch (error) {
    console.warn('Failed to clear analytics user:', error);
  }
}

// Predefined event names
export const AnalyticsEvents = {
  // Auth events
  SIGNUP: 'signup',
  LOGIN: 'login',
  LOGOUT: 'logout',
  
  // Expense events
  EXPENSE_CREATED: 'expense_created',
  EXPENSE_UPDATED: 'expense_updated',
  EXPENSE_DELETED: 'expense_deleted',
  EXPENSE_SETTLED: 'expense_settled',
  
  // Chore events
  CHORE_CREATED: 'chore_created',
  CHORE_COMPLETED: 'chore_completed',
  CHORE_DELETED: 'chore_deleted',
  
  // Group events
  GROUP_CREATED: 'group_created',
  GROUP_JOINED: 'group_joined',
  GROUP_LEFT: 'group_left',
  
  // Friend events
  FRIEND_ADDED: 'friend_added',
  FRIEND_REMOVED: 'friend_removed',
  
  // Screen views
  SCREEN_VIEW: 'screen_view',
  
  // User engagement
  APP_OPENED: 'app_opened',
  APP_BACKGROUNDED: 'app_backgrounded',
} as const;

// Helper functions for common events
export const AnalyticsHelpers = {
  /**
   * Track screen view
   */
  trackScreenView(screenName: string, screenClass?: string) {
    logAnalyticsEvent(AnalyticsEvents.SCREEN_VIEW, {
      screen_name: screenName,
      screen_class: screenClass || screenName,
    });
  },

  /**
   * Track expense creation
   */
  trackExpenseCreated(expenseId: string, amount: number, groupId?: string) {
    logAnalyticsEvent(AnalyticsEvents.EXPENSE_CREATED, {
      expense_id: expenseId,
      amount,
      group_id: groupId,
      currency: 'USD', // Get from user settings
    });
  },

  /**
   * Track chore completion
   */
  trackChoreCompleted(choreId: string, points: number, groupId?: string) {
    logAnalyticsEvent(AnalyticsEvents.CHORE_COMPLETED, {
      chore_id: choreId,
      points,
      group_id: groupId,
    });
  },

  /**
   * Track signup
   */
  trackSignup(method: 'email' | 'phone') {
    logAnalyticsEvent(AnalyticsEvents.SIGNUP, {
      method,
    });
  },

  /**
   * Track login
   */
  trackLogin(method: 'email' | 'phone' | 'biometric') {
    logAnalyticsEvent(AnalyticsEvents.LOGIN, {
      method,
    });
  },
};
```

### 2. Initialize Analytics in App

Update `App.tsx`:

```typescript
import { initializeAnalytics } from './src/utils/analytics';

// Initialize analytics
initializeAnalytics();
```

### 3. Set User ID on Login

```typescript
import { setAnalyticsUserId, setAnalyticsUserProperties } from './src/utils/analytics';

// After successful login
setAnalyticsUserId(user.id);
setAnalyticsUserProperties({
  user_type: 'premium', // or 'free'
  signup_date: user.createdAt.toISOString(),
});
```

### 4. Track Screen Views

Update navigation:

```typescript
import { AnalyticsHelpers } from './src/utils/analytics';

// In your navigation component
useEffect(() => {
  const unsubscribe = navigation.addListener('focus', () => {
    AnalyticsHelpers.trackScreenView(route.name);
  });
  return unsubscribe;
}, [navigation, route]);
```

### 5. Track Key Events

Example: Track expense creation

```typescript
import { AnalyticsHelpers } from './src/utils/analytics';

// After creating expense
AnalyticsHelpers.trackExpenseCreated(expense.id, expense.amount, expense.groupId);
```

---

## Event Tracking Examples

### Auth Flow

```typescript
// Signup
AnalyticsHelpers.trackSignup('email');

// Login
AnalyticsHelpers.trackLogin('biometric');

// Logout
logAnalyticsEvent(AnalyticsEvents.LOGOUT);
```

### Expense Flow

```typescript
// Create expense
AnalyticsHelpers.trackExpenseCreated(expense.id, expense.amount, expense.groupId);

// Settle expense
logAnalyticsEvent(AnalyticsEvents.EXPENSE_SETTLED, {
  expense_id: expense.id,
  settlement_amount: amount,
});
```

### Chore Flow

```typescript
// Complete chore
AnalyticsHelpers.trackChoreCompleted(chore.id, chore.points, chore.groupId);
```

---

## Funnel Tracking

### Signup → First Expense Funnel

1. **Create Funnel in Firebase Console:**
   - Step 1: `signup` event
   - Step 2: `expense_created` event

2. **Track in Code:**
   ```typescript
   // Already tracked via AnalyticsHelpers.trackSignup() and trackExpenseCreated()
   ```

---

## User Segmentation

### Set User Properties

```typescript
setAnalyticsUserProperties({
  user_type: 'premium',
  signup_date: '2025-01-24',
  total_expenses: '50',
  favorite_feature: 'billchop',
});
```

### Create Audiences in Firebase Console

1. Go to Firebase Console → Analytics → Audiences
2. Create audience based on user properties
3. Use audiences for targeting and analysis

---

## Best Practices

1. **Don't Track PII:** Never track passwords, credit cards, or sensitive data
2. **Use Consistent Naming:** Use snake_case for event names
3. **Limit Parameters:** Keep parameter count reasonable (<25)
4. **Track Meaningful Events:** Focus on user actions, not every click
5. **Set User Properties:** Help with segmentation
6. **Test Events:** Verify events appear in Firebase Console

---

## Testing

### Debug View (Development)

1. Enable debug mode in Firebase Console
2. Use `adb shell setprop debug.firebase.analytics.app <package_name>` (Android)
3. Use `-FIRDebugEnabled` launch argument (iOS)

### Verify Events

1. Go to Firebase Console → Analytics → Events
2. Check events appear in real-time
3. Verify parameters are correct

---

## Resources

- [Firebase Analytics Docs](https://firebase.google.com/docs/analytics)
- [Analytics Events Reference](https://firebase.google.com/docs/reference/android/com/google/firebase/analytics/FirebaseAnalytics.Event)
- [User Properties Guide](https://firebase.google.com/docs/analytics/user-properties)

---

**Next Steps:**
1. Create analytics utility file
2. Initialize analytics in app
3. Track key events (signup, expense creation, etc.)
4. Set user properties
5. Create funnels in Firebase Console
6. Set up dashboards

---

**Last Updated:** 2025-01-24

