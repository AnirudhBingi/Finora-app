# Firebase Performance Monitoring Setup Guide

**Purpose:** Set up Firebase Performance Monitoring for app performance tracking  
**Last Updated:** 2025-01-24

---

## Overview

Firebase Performance Monitoring provides:
- **App Startup Time:** Track app launch performance
- **Screen Load Times:** Monitor screen transition performance
- **Network Request Performance:** Track API call durations
- **Custom Traces:** Monitor specific user actions (expense creation, etc.)
- **Performance Dashboards:** Visualize performance metrics

---

## Installation

Firebase Performance Monitoring is included with Firebase SDK. No additional installation needed if Firebase is already set up.

---

## Configuration

### 1. Create Performance Utility

Create `src/utils/performance.ts`:

```typescript
import { getPerformance, trace, Performance, Trace } from 'firebase/performance';
import { getFirebaseApp } from '../lib/firebase';

let performance: Performance | null = null;

/**
 * Initialize Firebase Performance Monitoring
 */
export function initializePerformance(): Performance {
  if (performance) {
    return performance;
  }

  try {
    const app = getFirebaseApp();
    performance = getPerformance(app);
    console.log('✅ Firebase Performance Monitoring initialized');
    return performance;
  } catch (error) {
    console.warn('⚠️ Failed to initialize Firebase Performance Monitoring:', error);
    return null as any;
  }
}

/**
 * Get Performance instance
 */
export function getPerformanceInstance(): Performance | null {
  if (!performance) {
    return initializePerformance();
  }
  return performance;
}

/**
 * Start a custom trace
 */
export function startTrace(traceName: string): Trace | null {
  try {
    const instance = getPerformanceInstance();
    if (!instance) return null;

    return trace(instance, traceName);
  } catch (error) {
    console.warn('Failed to start trace:', error);
    return null;
  }
}

/**
 * Measure screen load time
 */
export function measureScreenLoad(screenName: string): () => void {
  const screenTrace = startTrace(`screen_load_${screenName}`);
  
  return () => {
    if (screenTrace) {
      screenTrace.stop();
    }
  };
}

/**
 * Measure network request
 */
export function measureNetworkRequest(
  requestName: string,
  requestFn: () => Promise<any>
): Promise<any> {
  const networkTrace = startTrace(`network_${requestName}`);
  
  return requestFn()
    .then((result) => {
      if (networkTrace) {
        networkTrace.putAttribute('status', 'success');
        networkTrace.stop();
      }
      return result;
    })
    .catch((error) => {
      if (networkTrace) {
        networkTrace.putAttribute('status', 'error');
        networkTrace.putAttribute('error', error.message);
        networkTrace.stop();
      }
      throw error;
    });
}

// Predefined trace names
export const PerformanceTraces = {
  // App lifecycle
  APP_STARTUP: 'app_startup',
  APP_BACKGROUND: 'app_background',
  
  // Screen loads
  SCREEN_DASHBOARD: 'screen_load_dashboard',
  SCREEN_BILLCHOP: 'screen_load_billchop',
  SCREEN_CHORES: 'screen_load_chores',
  SCREEN_PERSONAL: 'screen_load_personal',
  SCREEN_COMMUNITY: 'screen_load_community',
  
  // User actions
  EXPENSE_CREATION: 'expense_creation',
  EXPENSE_SETTLEMENT: 'expense_settlement',
  CHORE_CREATION: 'chore_creation',
  CHORE_COMPLETION: 'chore_completion',
  GROUP_CREATION: 'group_creation',
  
  // Network requests
  NETWORK_FETCH_EXPENSES: 'network_fetch_expenses',
  NETWORK_FETCH_CHORES: 'network_fetch_chores',
  NETWORK_FETCH_GROUPS: 'network_fetch_groups',
  NETWORK_SYNC_DATA: 'network_sync_data',
} as const;

// Helper functions for common traces
export const PerformanceHelpers = {
  /**
   * Measure expense creation
   */
  measureExpenseCreation(expenseFn: () => Promise<any>): Promise<any> {
    const expenseTrace = startTrace(PerformanceTraces.EXPENSE_CREATION);
    
    return expenseFn()
      .then((result) => {
        if (expenseTrace) {
          expenseTrace.putAttribute('success', 'true');
          expenseTrace.stop();
        }
        return result;
      })
      .catch((error) => {
        if (expenseTrace) {
          expenseTrace.putAttribute('success', 'false');
          expenseTrace.putAttribute('error', error.message);
          expenseTrace.stop();
        }
        throw error;
      });
  },

  /**
   * Measure chore completion
   */
  measureChoreCompletion(choreFn: () => Promise<any>): Promise<any> {
    const choreTrace = startTrace(PerformanceTraces.CHORE_COMPLETION);
    
    return choreFn()
      .then((result) => {
        if (choreTrace) {
          choreTrace.putAttribute('success', 'true');
          choreTrace.stop();
        }
        return result;
      })
      .catch((error) => {
        if (choreTrace) {
          choreTrace.putAttribute('success', 'false');
          choreTrace.putAttribute('error', error.message);
          choreTrace.stop();
        }
        throw error;
      });
  },

  /**
   * Measure data sync
   */
  measureDataSync(syncFn: () => Promise<any>): Promise<any> {
    const syncTrace = startTrace(PerformanceTraces.NETWORK_SYNC_DATA);
    
    return syncFn()
      .then((result) => {
        if (syncTrace) {
          syncTrace.putAttribute('success', 'true');
          syncTrace.stop();
        }
        return result;
      })
      .catch((error) => {
        if (syncTrace) {
          syncTrace.putAttribute('success', 'false');
          syncTrace.putAttribute('error', error.message);
          syncTrace.stop();
        }
        throw error;
      });
  },
};
```

### 2. Initialize Performance in App

Update `App.tsx`:

```typescript
import { initializePerformance, startTrace } from './src/utils/performance';

// Initialize performance monitoring
initializePerformance();

// Measure app startup time
const startupTrace = startTrace('app_startup');
// Stop trace after app is ready
setTimeout(() => {
  if (startupTrace) {
    startupTrace.stop();
  }
}, 1000);
```

### 3. Measure Screen Load Times

Update navigation:

```typescript
import { measureScreenLoad } from './src/utils/performance';

// In your screen component
useEffect(() => {
  const stopTrace = measureScreenLoad('Dashboard');
  
  return () => {
    stopTrace();
  };
}, []);
```

### 4. Measure User Actions

Example: Measure expense creation

```typescript
import { PerformanceHelpers } from './src/utils/performance';

// Wrap expense creation
await PerformanceHelpers.measureExpenseCreation(async () => {
  return await createExpense(expenseData);
});
```

### 5. Measure Network Requests

```typescript
import { measureNetworkRequest } from './src/utils/performance';

// Wrap network calls
const expenses = await measureNetworkRequest('fetch_expenses', async () => {
  return await fetchExpenses();
});
```

---

## Usage Examples

### Measure App Startup

```typescript
// In App.tsx
const startupTrace = startTrace(PerformanceTraces.APP_STARTUP);

// After app is ready
startupTrace?.stop();
```

### Measure Screen Load

```typescript
// In screen component
useEffect(() => {
  const stopTrace = measureScreenLoad('Billchop');
  return stopTrace;
}, []);
```

### Measure Expense Creation

```typescript
await PerformanceHelpers.measureExpenseCreation(async () => {
  return await addExpense(expenseData);
});
```

### Measure Network Request

```typescript
const data = await measureNetworkRequest('sync_data', async () => {
  return await syncAllData();
});
```

---

## Custom Metrics

### Add Custom Metrics to Traces

```typescript
const expenseTrace = startTrace(PerformanceTraces.EXPENSE_CREATION);

// Add custom metric
expenseTrace?.incrementMetric('expense_count', 1);
expenseTrace?.putAttribute('expense_type', 'equal_split');
expenseTrace?.putAttribute('group_size', '4');

// Stop trace
expenseTrace?.stop();
```

---

## Best Practices

1. **Measure Critical Paths:** Focus on user-facing actions
2. **Keep Traces Short:** Don't measure entire app lifecycle
3. **Add Context:** Use attributes to provide context
4. **Monitor Trends:** Watch for performance regressions
5. **Set Thresholds:** Define performance budgets
6. **Test Performance:** Measure in production-like conditions

---

## Performance Budgets

### Recommended Targets

- **App Startup:** <3 seconds
- **Screen Load:** <1 second
- **Expense Creation:** <2 seconds
- **Data Sync:** <5 seconds
- **Network Requests:** <1 second (p95)

### Set Up Alerts

1. Go to Firebase Console → Performance
2. Set up alerts for:
   - App startup >3s
   - Screen load >1s
   - Custom traces exceeding thresholds

---

## Testing

### Verify Traces in Firebase Console

1. Go to Firebase Console → Performance
2. Check traces appear in real-time
3. Verify metrics are correct
4. Check for performance issues

### Test Performance Locally

```typescript
// Add performance logging in development
if (__DEV__) {
  const trace = startTrace('test_trace');
  // ... your code ...
  trace?.stop();
  console.log('Trace completed');
}
```

---

## Resources

- [Firebase Performance Docs](https://firebase.google.com/docs/perf-mon)
- [Performance Monitoring Best Practices](https://firebase.google.com/docs/perf-mon/get-started-web)
- [Custom Traces Guide](https://firebase.google.com/docs/perf-mon/custom-traces)

---

**Next Steps:**
1. Create performance utility file
2. Initialize performance monitoring in app
3. Measure app startup time
4. Measure screen load times
5. Measure critical user actions
6. Set up performance budgets and alerts

---

**Last Updated:** 2025-01-24

