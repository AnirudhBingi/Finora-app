# 🔍 Error Tracking & Monitoring Setup Guide - P2 Task

**Task:** Add comprehensive error tracking and monitoring  
**Priority:** P2 (Nice-to-have)  
**Estimated Time:** 2-3 days  
**Recommended Service:** Sentry (industry standard)

---

## 🎯 Objective

Implement comprehensive error tracking, performance monitoring, and analytics for production visibility and proactive issue detection.

---

## 📋 Setup Plan

### Phase 1: Sentry Integration (Day 1)

#### Step 1: Install Sentry

```bash
# Install Sentry SDK for React Native
npm install @sentry/react-native

# iOS setup (if applicable)
npx @sentry/wizard -i reactNative -p ios android

# Configure metro bundler
npx @sentry/wizard -i reactNative -p ios android
```

#### Step 2: Configure Sentry

```typescript
// File: src/config/sentry.ts

import * as Sentry from '@sentry/react-native';
import { isProduction } from './env';

/**
 * Initialize Sentry error tracking
 */
export function initializeSentry(): void {
  if (!isProduction()) {
    console.log('Sentry disabled in development');
    return;
  }

  Sentry.init({
    dsn: process.env.EXPO_PUBLIC_SENTRY_DSN,
    
    // Set environment
    environment: isProduction() ? 'production' : 'development',
    
    // Performance monitoring
    tracesSampleRate: 1.0,
    
    // Release tracking
    release: `finora@${require('../../package.json').version}`,
    dist: '1',
    
    // Enable native crashes
    enableNative: true,
    
    // Enable auto session tracking
    enableAutoSessionTracking: true,
    
    // Session timeout
    sessionTrackingIntervalMillis: 30000,
    
    // Attach stack traces
    attachStacktrace: true,
    
    // Before send hook (sanitize sensitive data)
    beforeSend(event, hint) {
      // Remove sensitive data
      if (event.request?.cookies) {
        delete event.request.cookies;
      }
      
      if (event.user) {
        // Remove email, keep user ID for tracking
        delete event.user.email;
        delete event.user.ip_address;
      }
      
      return event;
    },
    
    // Before breadcrumb (filter noise)
    beforeBreadcrumb(breadcrumb) {
      // Filter out noisy breadcrumbs
      if (breadcrumb.category === 'console' && breadcrumb.level === 'debug') {
        return null;
      }
      return breadcrumb;
    },
    
    // Integrations
    integrations: [
      new Sentry.ReactNativeTracing({
        // Track navigation
        routingInstrumentation: new Sentry.ReactNavigationInstrumentation(),
        
        // Track specific operations
        tracingOrigins: ['localhost', 'api.finora.com', /^\//],
        
        // Enable auto instrumentation
        enableAutoPerformanceTracking: true,
      }),
    ],
  });

  console.log('✅ Sentry initialized');
}
```

#### Step 3: Initialize in App

```typescript
// File: App.tsx

import { initializeSentry } from './src/config/sentry';
import * as Sentry from '@sentry/react-native';

// Initialize Sentry before app starts
initializeSentry();

// Wrap app with Sentry profiler
function App() {
  // ... existing code
}

export default Sentry.wrap(App);
```

---

### Phase 2: Error Boundaries (Day 1 continued)

#### Step 1: Create Enhanced Error Boundary

```typescript
// File: src/components/EnhancedErrorBoundary.tsx

import React, { Component, ErrorInfo, ReactNode } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import * as Sentry from '@sentry/react-native';

interface Props {
  children: ReactNode;
  fallback?: (error: Error, resetError: () => void) => ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class EnhancedErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null
    };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      error
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    // Log to Sentry
    Sentry.withScope((scope) => {
      scope.setContext('errorBoundary', {
        componentStack: errorInfo.componentStack
      });
      Sentry.captureException(error);
    });

    console.error('Error caught by boundary:', error, errorInfo);
  }

  resetError = (): void => {
    this.setState({
      hasError: false,
      error: null
    });
  };

  render(): ReactNode {
    if (this.state.hasError && this.state.error) {
      // Custom fallback UI
      if (this.props.fallback) {
        return this.props.fallback(this.state.error, this.resetError);
      }

      // Default fallback UI
      return (
        <View style={styles.container}>
          <Text style={styles.title}>Something went wrong</Text>
          <Text style={styles.message}>
            {this.state.error.message}
          </Text>
          <TouchableOpacity 
            style={styles.button}
            onPress={this.resetError}
          >
            <Text style={styles.buttonText}>Try Again</Text>
          </TouchableOpacity>
        </View>
      );
    }

    return this.props.children;
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#F3F4F6',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#EF4444',
    marginBottom: 12,
  },
  message: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 24,
  },
  button: {
    backgroundColor: '#3B82F6',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});
```

#### Step 2: Wrap Critical Sections

```typescript
// Wrap sensitive sections with error boundaries

// App-level (critical)
<EnhancedErrorBoundary>
  <App />
</EnhancedErrorBoundary>

// Screen-level (isolate errors)
<EnhancedErrorBoundary fallback={(error, reset) => (
  <ScreenErrorFallback error={error} onRetry={reset} />
)}>
  <DashboardScreen />
</EnhancedErrorBoundary>

// Component-level (granular)
<EnhancedErrorBoundary>
  <ExpensiveComponent />
</EnhancedErrorBoundary>
```

---

### Phase 3: Performance Monitoring (Day 2)

#### Step 1: Track Key Operations

```typescript
// File: src/utils/performanceTracking.ts

import * as Sentry from '@sentry/react-native';

export function trackOperation<T>(
  operationName: string,
  operation: () => Promise<T>
): Promise<T> {
  const transaction = Sentry.startTransaction({
    name: operationName,
    op: 'function'
  });

  const startTime = Date.now();

  return operation()
    .then((result) => {
      const duration = Date.now() - startTime;
      
      transaction.setMeasurement('duration', duration, 'millisecond');
      transaction.setStatus('ok');
      transaction.finish();
      
      console.log(`✓ ${operationName}: ${duration}ms`);
      return result;
    })
    .catch((error) => {
      const duration = Date.now() - startTime;
      
      transaction.setMeasurement('duration', duration, 'millisecond');
      transaction.setStatus('internal_error');
      transaction.finish();
      
      Sentry.captureException(error, {
        contexts: {
          operation: {
            name: operationName,
            duration
          }
        }
      });
      
      throw error;
    });
}

// Usage:
await trackOperation('calculate_balance', async () => {
  return calculateBalancesFromExpenses(expenses);
});
```

#### Step 2: Track Screen Performance

```typescript
// File: src/utils/screenTracking.ts

import * as Sentry from '@sentry/react-native';
import { useEffect } from 'react';

export function useScreenTracking(screenName: string) {
  useEffect(() => {
    const transaction = Sentry.startTransaction({
      name: screenName,
      op: 'navigation'
    });

    return () => {
      transaction.finish();
    };
  }, [screenName]);
}

// Usage in screens:
export function DashboardScreen() {
  useScreenTracking('Dashboard');
  
  // ... rest of screen
}
```

---

### Phase 4: Custom Metrics (Day 3)

#### Step 1: Track Business Metrics

```typescript
// File: src/services/metricsService.ts

import * as Sentry from '@sentry/react-native';

class MetricsService {
  /**
   * Track balance calculation performance
   */
  trackBalanceCalculation(duration: number, cacheHit: boolean): void {
    Sentry.addBreadcrumb({
      category: 'performance',
      message: 'Balance calculation',
      level: 'info',
      data: {
        duration,
        cacheHit,
        hitRate: cacheHit ? 100 : 0
      }
    });
  }

  /**
   * Track API failover
   */
  trackCurrencyAPIFailover(
    primaryProvider: string,
    fallbackProvider: string,
    success: boolean
  ): void {
    Sentry.addBreadcrumb({
      category: 'api',
      message: 'Currency API failover',
      level: success ? 'info' : 'warning',
      data: {
        primaryProvider,
        fallbackProvider,
        success
      }
    });

    if (!success) {
      Sentry.captureMessage('Currency API failover failed', 'warning');
    }
  }

  /**
   * Track conflict resolution
   */
  trackConflictResolution(
    conflictType: string,
    resolutionType: 'auto' | 'manual',
    duration: number
  ): void {
    Sentry.addBreadcrumb({
      category: 'conflict',
      message: 'Conflict resolved',
      level: 'info',
      data: {
        conflictType,
        resolutionType,
        duration
      }
    });
  }

  /**
   * Track reconnection
   */
  trackReconnection(
    attempts: number,
    success: boolean,
    totalDowntime: number
  ): void {
    Sentry.addBreadcrumb({
      category: 'connection',
      message: 'Reconnection attempt',
      level: success ? 'info' : 'error',
      data: {
        attempts,
        success,
        totalDowntime
      }
    });

    if (!success) {
      Sentry.captureMessage(
        `Reconnection failed after ${attempts} attempts`,
        'error'
      );
    }
  }
}

export const metricsService = new MetricsService();
```

#### Step 2: Add Metrics to Services

```typescript
// Integrate metrics into services

// In balanceCacheService.ts
get(userId: string): Balance[] | null {
  const cached = this.cache.get(userId);
  
  if (cached) {
    metricsService.trackBalanceCalculation(0, true); // Cache hit
    return cached.balance;
  }
  
  metricsService.trackBalanceCalculation(0, false); // Cache miss
  return null;
}

// In multiProviderCurrencyService.ts
async fetchRate(from: string, to: string): Promise<number> {
  for (const provider of sortedProviders) {
    try {
      const rate = await provider.fetchRate(from, to);
      // Success with primary
      return rate;
    } catch (error) {
      // Try next provider
      if (isLastProvider) {
        metricsService.trackCurrencyAPIFailover(
          primaryProvider,
          fallbackProvider,
          false
        );
      }
    }
  }
}
```

---

## 📊 Monitoring Dashboard Setup

### Sentry Dashboard Metrics

#### 1. Error Tracking
- Error rate by screen
- Error rate by user
- Error trends over time
- Stack traces with source maps

#### 2. Performance Monitoring
- Screen load times
- API response times
- Balance calculation duration
- Cache hit rate

#### 3. Release Health
- Crash-free sessions
- Crash-free users
- Session duration
- User adoption rate

---

## 🚨 Alert Configuration

### Critical Alerts

```javascript
// Sentry Alert Rules

// 1. High error rate
if (errorRate > 5%) {
  sendAlert('Critical: High error rate detected');
}

// 2. Performance degradation
if (balanceCalculationTime > 200ms) {
  sendAlert('Warning: Balance calculation slow');
}

// 3. API failures
if (currencyAPIFailureRate > 10%) {
  sendAlert('Warning: Currency API failing');
}

// 4. Reconnection failures
if (reconnectionFailureRate > 20%) {
  sendAlert('Critical: Reconnection issues');
}

// 5. Cache performance
if (cacheHitRate < 70%) {
  sendAlert('Warning: Low cache hit rate');
}
```

---

## 🔧 Alternative: Custom Error Tracking

### If not using Sentry

#### Create Error Logging Service

```typescript
// File: src/services/customErrorTracking.ts

import AsyncStorage from '@react-native-async-storage/async-storage';
import { firestore as db } from '../lib/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';

interface ErrorLog {
  id: string;
  userId: string;
  error: {
    message: string;
    stack?: string;
    name: string;
  };
  context: {
    screen?: string;
    action?: string;
    metadata?: any;
  };
  device: {
    platform: string;
    version: string;
  };
  timestamp: Date;
}

class CustomErrorTracking {
  private errorQueue: ErrorLog[] = [];
  private readonly MAX_QUEUE_SIZE = 50;

  async logError(
    error: Error,
    context?: any
  ): Promise<void> {
    try {
      const errorLog: ErrorLog = {
        id: `error_${Date.now()}`,
        userId: getCurrentUserId(),
        error: {
          message: error.message,
          stack: error.stack,
          name: error.name
        },
        context: context || {},
        device: {
          platform: Platform.OS,
          version: Platform.Version.toString()
        },
        timestamp: new Date()
      };

      // Add to queue
      this.errorQueue.push(errorLog);

      // Trim queue if too large
      if (this.errorQueue.length > this.MAX_QUEUE_SIZE) {
        this.errorQueue.shift();
      }

      // Try to send to Firebase
      if (await this.isOnline()) {
        await this.sendToFirebase(errorLog);
      } else {
        // Queue for later
        await this.saveQueue();
      }

    } catch (logError) {
      console.error('Failed to log error:', logError);
    }
  }

  private async sendToFirebase(errorLog: ErrorLog): Promise<void> {
    try {
      await addDoc(collection(db, 'error_logs'), {
        ...errorLog,
        timestamp: serverTimestamp()
      });
    } catch (error) {
      console.error('Failed to send error to Firebase:', error);
    }
  }

  private async saveQueue(): Promise<void> {
    try {
      await AsyncStorage.setItem(
        'error_queue',
        JSON.stringify(this.errorQueue)
      );
    } catch (error) {
      console.error('Failed to save error queue:', error);
    }
  }

  private async isOnline(): Promise<boolean> {
    // Check network status
    return true; // Simplified
  }
}

export const customErrorTracking = new CustomErrorTracking();
```

---

## 📈 Analytics Integration (Optional)

### Add Mixpanel or Firebase Analytics

```bash
# Install Firebase Analytics
npm install @react-native-firebase/analytics

# Or install Mixpanel
npm install mixpanel-react-native
```

### Track Key Events

```typescript
// File: src/services/analyticsService.ts

import analytics from '@react-native-firebase/analytics';

class AnalyticsService {
  async trackEvent(eventName: string, params?: any): Promise<void> {
    try {
      await analytics().logEvent(eventName, params);
    } catch (error) {
      console.error('Failed to track event:', error);
    }
  }

  // Track business events
  async trackExpenseCreated(expense: Expense): Promise<void> {
    await this.trackEvent('expense_created', {
      amount: expense.amount,
      currency: expense.currency,
      category: expense.category,
      splitMethod: expense.splitMethod,
      participants: expense.splitBetween.length
    });
  }

  async trackSettlement(settlement: SettlementHistory): Promise<void> {
    await this.trackEvent('settlement_completed', {
      amount: settlement.amount,
      currency: settlement.currency,
      method: settlement.method,
      timeTakenDays: 0 // Calculate from related expenses
    });
  }

  async trackConflictResolution(
    resolutionType: 'auto' | 'manual'
  ): Promise<void> {
    await this.trackEvent('conflict_resolved', {
      resolutionType
    });
  }
}

export const analyticsService = new AnalyticsService();
```

---

## 🎯 Metrics to Track

### Performance Metrics

```
✅ Screen load times
✅ Balance calculation duration
✅ Cache hit rate
✅ API response times
✅ Database query times
✅ Image load times
```

### Business Metrics

```
✅ Daily active users (DAU)
✅ Monthly active users (MAU)
✅ Expenses created per user
✅ Settlements completed
✅ Average settlement time
✅ Group creation rate
✅ Chore completion rate
```

### Technical Metrics

```
✅ Error rate
✅ Crash rate
✅ API failure rate
✅ Reconnection success rate
✅ Conflict resolution rate
✅ Offline queue size
```

---

## 📋 Implementation Checklist

### Setup
- [ ] Install Sentry SDK
- [ ] Configure Sentry in app
- [ ] Set up Sentry project on sentry.io
- [ ] Configure source maps
- [ ] Add environment variables

### Error Boundaries
- [ ] Create EnhancedErrorBoundary component
- [ ] Wrap App with error boundary
- [ ] Wrap critical screens
- [ ] Test error boundary behavior

### Performance Tracking
- [ ] Add performance tracking utility
- [ ] Track balance calculations
- [ ] Track screen navigation
- [ ] Track API calls

### Custom Metrics
- [ ] Create metrics service
- [ ] Track cache hit rate
- [ ] Track API failovers
- [ ] Track conflict resolutions
- [ ] Track reconnections

### Analytics (Optional)
- [ ] Install analytics SDK
- [ ] Track key business events
- [ ] Set up conversion funnels
- [ ] Configure user properties

---

## 💰 Cost Consideration

### Sentry Pricing (as of 2025)

- **Free Tier:** 5,000 events/month
- **Team Plan:** $26/month (50,000 events)
- **Business Plan:** $80/month (100,000 events)

### Recommendations

- Start with free tier
- Monitor usage
- Upgrade if needed
- Filter noisy errors to stay under limit

---

## ✅ Success Criteria

### After Implementation

- ✅ Error tracking covers 100% of user flows
- ✅ Performance monitoring active
- ✅ Alerts configured for critical issues
- ✅ Dashboard shows real-time metrics
- ✅ Source maps working (readable stack traces)
- ✅ Error rate < 0.1%
- ✅ No PII (Personally Identifiable Information) in logs

---

## 🚀 Quick Start

```bash
# 1. Install Sentry
npm install @sentry/react-native

# 2. Run setup wizard
npx @sentry/wizard -i reactNative -p ios android

# 3. Add DSN to .env
EXPO_PUBLIC_SENTRY_DSN=your_sentry_dsn_here

# 4. Initialize in App.tsx
# (See configuration above)

# 5. Test error tracking
# Throw test error and verify in Sentry dashboard
```

---

**Status:** 📋 Documented, ready for implementation  
**Priority:** P2 (can be done anytime)  
**Blockers:** None  
**Cost:** Free tier available, paid tiers start at $26/month


