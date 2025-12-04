---
summary: |
  Recipe catalog for common coding patterns in Finora.
  Copy-paste ready examples for initialization, data fetching, mutations,
  sync, error handling, and more.
audience: [Developers]
status: authoritative
last_updated: 2025-10-13
related_docs:
  - /docs/reference/SERVICE_USAGE.md
  - /docs/patterns/STATE_MANAGEMENT.md
  - /docs/patterns/SYNC_PATTERNS.md
---

# 🎯 Common Patterns - Recipe Catalog

**Copy-paste ready code patterns for common operations**

---

## 📋 Pattern Index

1. [App Initialization](#pattern-1-app-initialization)
2. [User Authentication Flow](#pattern-2-user-authentication-flow)
3. [Data Fetching with Loading State](#pattern-3-data-fetching-with-loading-state)
4. [Optimistic Update Pattern](#pattern-4-optimistic-update-pattern)
5. [Real-time Listener Setup](#pattern-5-real-time-listener-setup)
6. [Multi-Currency Conversion](#pattern-6-multi-currency-conversion)
7. [Form with Validation](#pattern-7-form-with-validation)
8. [Error Boundary](#pattern-8-error-boundary)
9. [Theme-Aware Component](#pattern-9-theme-aware-component)
10. [Navigation with Type Safety](#pattern-10-navigation-with-type-safety)

---

## Pattern 1: App Initialization

**Intent:** Initialize Firebase, notifications, and auth state on app start

**Steps:**
1. Initialize Firebase (singleton)
2. Setup notification channels
3. Initialize notification service
4. Check authentication state

**Example:**
```typescript
// App.tsx
import React, { useEffect, useState } from 'react';
import { NotificationService } from './src/services/notificationService';
import { useAuthStore } from './src/state/useAuthStore';

export default function App() {
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const initializeApp = async () => {
      try {
        // 1. Firebase initialized automatically (singleton pattern)
        
        // 2. Setup notifications
        await NotificationService.setupNotificationChannels();
        await NotificationService.initialize();
        
        // 3. Check auth state (handled by authService listener)
        
      } catch (error) {
        console.error('❌ App initialization failed:', error);
      } finally {
        setIsReady(true);
      }
    };

    initializeApp();
  }, []);

  if (!isReady) {
    return <LoadingScreen />;
  }

  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <RootNavigator />
      </NavigationContainer>
    </SafeAreaProvider>
  );
}
```

**Constraints:**
- Firebase must initialize before any Firestore operations
- Notification setup can fail gracefully (app still works)
- Don't block app render on non-critical initialization

---

## Pattern 2: User Authentication Flow

**Intent:** Handle user authentication with proper state management

**Steps:**
1. Get user credentials
2. Call auth service
3. Update auth store
4. Subscribe to core data
5. Navigate to app

**Example:**
```typescript
// In login screen
import { useAuthStore } from '../state/useAuthStore';
import { useExpenseStore } from '../state/useExpenseStore';
import { useNavigation } from '@react-navigation/native';

const LoginScreen = () => {
  const { signIn, isLoading } = useAuthStore();
  const { subscribeCoreData } = useExpenseStore();
  const navigation = useNavigation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleLogin = async () => {
    // 1. Attempt sign in
    const result = await signIn(email, password);
    
    if (result.success && result.user) {
      // 2. Subscribe to user's core data
      subscribeCoreData(result.user.id);
      
      // 3. Navigation handled by SimpleRootNavigator automatically
      // (it listens to auth state changes)
    } else {
      // 4. Show error
      Alert.alert('Login Failed', result.error || 'Please try again');
    }
  };

  return (
    <View>
      <TextInput value={email} onChangeText={setEmail} />
      <TextInput value={password} onChangeText={setPassword} secureTextEntry />
      <Button onPress={handleLogin} disabled={isLoading}>
        {isLoading ? 'Signing in...' : 'Sign In'}
      </Button>
    </View>
  );
};
```

**Tradeoffs:**
- ✅ Clean separation (auth store handles state)
- ✅ Automatic navigation on auth state change
- ⚠️ subscribeCoreData called manually (could be automatic)

---

## Pattern 3: Data Fetching with Loading State

**Intent:** Fetch data with loading indicator and error handling

**Steps:**
1. Set loading true
2. Fetch data
3. Update state
4. Handle errors
5. Set loading false (finally block)

**Example:**
```typescript
import { useState, useEffect } from 'react';
import dataSyncService from '../services/dataSyncService';

const useExpenses = (userId: string) => {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadExpenses = async () => {
      setIsLoading(true);
      setError(null);

      try {
        // Fetch data
        const data = await dataSyncService.getExpenses(userId);
        setExpenses(data);
        
      } catch (err) {
        const errorMessage = err instanceof Error 
          ? err.message 
          : 'Failed to load expenses';
        setError(errorMessage);
        console.error('❌ Load expenses error:', err);
        
      } finally {
        setIsLoading(false);
      }
    };

    if (userId) {
      loadExpenses();
    }
  }, [userId]);

  return { expenses, isLoading, error };
};

// Usage in component
const MyScreen = () => {
  const { expenses, isLoading, error } = useExpenses(currentUser.id);

  if (isLoading) return <Loading />;
  if (error) return <Error message={error} />;
  
  return <ExpenseList expenses={expenses} />;
};
```

**Constraints:**
- Always use finally block to ensure loading stops
- Set error to null before each attempt
- Handle both Error objects and string errors

---

## Pattern 4: Optimistic Update Pattern

**Intent:** Update UI immediately, sync to backend, revert on error

**Steps:**
1. Save previous state
2. Update UI immediately (optimistic)
3. Sync to backend
4. On success: confirm
5. On error: revert and show error

**Example:**
```typescript
// In Zustand store
addExpense: async (expense) => {
  const state = get();
  
  // 1. Save previous state
  const prevExpenses = state.expenses;
  const prevBalances = state.balances;
  
  // 2. Optimistic update (immediate UI change)
  const newExpenses = [...state.expenses, expense];
  const newBalances = calculateBalancesFromExpenses(newExpenses);
  
  set({
    expenses: newExpenses,
    balances: newBalances,
    loading: true
  });

  try {
    // 3. Sync to Firebase
    const firebaseId = await dataSyncService.createExpense(expense);
    
    // 4. Confirm with Firebase ID
    set(state => ({
      expenses: state.expenses.map(e => 
        e.id === expense.id ? { ...e, id: firebaseId } : e
      ),
      loading: false
    }));
    
  } catch (error) {
    // 5. Revert on error
    set({
      expenses: prevExpenses,
      balances: prevBalances,
      loading: false
    });
    
    console.error('❌ Failed to add expense:', error);
    throw error; // Re-throw for UI handling
  }
}
```

**Tradeoffs:**
- ✅ Instant UI feedback (feels faster)
- ✅ Works offline (queues operation)
- ⚠️ Briefly shows unconfirmed data
- ⚠️ Requires careful state management

---

## Pattern 5: Real-time Listener Setup

**Intent:** Subscribe to Firebase real-time updates with proper cleanup

**Steps:**
1. Create listener with callback
2. Store unsubscribe function
3. Return cleanup function
4. Call in useEffect with cleanup

**Example:**
```typescript
import { useEffect } from 'react';
import dataSyncService from '../services/dataSyncService';

const MyComponent = ({ userId }: { userId: string }) => {
  const [expenses, setExpenses] = useState<Expense[]>([]);

  useEffect(() => {
    // 1. Setup listener
    const unsubscribe = dataSyncService.onExpensesChange(
      userId,
      (updatedExpenses) => {
        console.log('🔔 Expenses updated:', updatedExpenses.length);
        setExpenses(updatedExpenses);
      }
    );

    // 2. Return cleanup function
    return () => {
      console.log('🔌 Unsubscribing from expense updates');
      unsubscribe();
    };
  }, [userId]); // Re-subscribe if userId changes

  return <ExpenseList expenses={expenses} />;
};
```

**Multiple Listeners:**
```typescript
useEffect(() => {
  const unsubs: Array<() => void> = [];

  // Setup multiple listeners
  unsubs.push(dataSyncService.onExpensesChange(userId, setExpenses));
  unsubs.push(dataSyncService.onBudgetsChange(userId, setBudgets));
  unsubs.push(dataSyncService.onGoalsChange(userId, setGoals));

  // Cleanup all
  return () => {
    unsubs.forEach(unsub => unsub());
  };
}, [userId]);
```

**Constraints:**
- MUST cleanup on unmount (prevents memory leaks)
- Re-subscribe if dependencies change
- Handle errors in callback

---

## Pattern 6: Multi-Currency Conversion

**Intent:** Convert amounts between currencies and aggregate balances

**Steps:**
1. Get user's preferred currencies
2. Convert each amount
3. Aggregate totals
4. Display with proper symbols

**Example:**
```typescript
import { enhancedCurrencyService } from '../services/EnhancedCurrencyService';
import { useUserStore } from '../state/useUserStore';

const BalanceDisplay = () => {
  const { currentUser } = useUserStore();
  const { personalExpenses } = useExpenseStore();
  
  const [balance, setBalance] = useState<BalanceBreakdown | null>(null);

  useEffect(() => {
    const calculateBalance = async () => {
      // 1. Get currency preferences
      const primaryCurrency = currentUser?.preferredCurrency || 'USD';
      const homeCurrency = currentUser?.preferences?.homeCurrency || 'INR';
      
      // 2. Get split balances
      const splitOwed = getTotalOwed(currentUser.id, friends);
      const splitOwing = getTotalOwing(currentUser.id, friends);
      
      // 3. Calculate comprehensive balance
      const comprehensiveBalance = await enhancedCurrencyService.calculateComprehensiveBalance(
        personalExpenses,
        { owed: splitOwed, owing: splitOwing },
        currentUser.id,
        primaryCurrency,
        homeCurrency
      );
      
      setBalance(comprehensiveBalance);
    };

    calculateBalance();
  }, [personalExpenses, currentUser]);

  // 4. Display with symbol
  const symbol = enhancedCurrencyService.getCurrencySymbol(balance?.primaryCurrency);
  const formatted = `${symbol}${balance?.convertedTotal.toFixed(2)}`;
  
  return <Text>{formatted}</Text>;
};
```

**Constraints:**
- Exchange rates are not real-time
- Locked rates on personal expenses
- Always handle conversion errors

---

## Pattern 7: Form with Validation

**Intent:** Create form with validation, error display, and submission

**Steps:**
1. Setup form state
2. Add validation rules
3. Handle input changes
4. Validate on submit
5. Submit to backend
6. Handle errors
7. Clear form on success

**Example:**
```typescript
import { useState } from 'react';
import { useAuthStore } from '../state/useAuthStore';
import dataSyncService from '../services/dataSyncService';

const CreateExpenseForm = () => {
  // 1. Form state
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('food');
  const [errors, setErrors] = useState<{[key: string]: string}>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const { currentUser } = useAuthStore();

  // 2. Validation rules
  const validate = (): boolean => {
    const newErrors: {[key: string]: string} = {};
    
    if (!title.trim()) {
      newErrors.title = 'Title is required';
    }
    
    const amountNum = parseFloat(amount);
    if (isNaN(amountNum) || amountNum <= 0) {
      newErrors.amount = 'Amount must be positive number';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // 3. Handle submit
  const handleSubmit = async () => {
    // 4. Validate
    if (!validate()) {
      return;
    }

    setIsSubmitting(true);

    try {
      // 5. Submit to backend
      const expenseId = await dataSyncService.createExpense({
        title: title.trim(),
        amount: parseFloat(amount),
        category,
        currency: 'USD',
        paidBy: currentUser!.id,
        splitBetween: [currentUser!.id],
        date: new Date()
      });
      
      // 7. Clear form on success
      setTitle('');
      setAmount('');
      setCategory('food');
      setErrors({});
      
      showSuccess('Expense created!');
      navigation.goBack();
      
    } catch (error) {
      // 6. Handle errors
      console.error('❌ Create expense error:', error);
      setErrors({ submit: 'Failed to create expense' });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View>
      <TextInput
        value={title}
        onChangeText={setTitle}
        placeholder="Expense title"
      />
      {errors.title && <Text style={styles.error}>{errors.title}</Text>}
      
      <TextInput
        value={amount}
        onChangeText={setAmount}
        placeholder="Amount"
        keyboardType="numeric"
      />
      {errors.amount && <Text style={styles.error}>{errors.amount}</Text>}
      
      <Button 
        onPress={handleSubmit} 
        disabled={isSubmitting}
      >
        {isSubmitting ? 'Creating...' : 'Create Expense'}
      </Button>
      
      {errors.submit && <Text style={styles.error}>{errors.submit}</Text>}
    </View>
  );
};
```

**Constraints:**
- Validate before submit
- Show field-specific errors
- Disable button during submission
- Clear errors on re-validation

---

## Pattern 8: Error Boundary

**Intent:** Catch React errors and show fallback UI

**Steps:**
1. Create error boundary component
2. Implement getDerivedStateFromError
3. Implement componentDidCatch
4. Render fallback UI
5. Wrap app/screens

**Example:**
```typescript
// src/components/ErrorBoundary.tsx
import React, { Component, ErrorInfo, ReactNode } from 'react';
import { View, Text, Button } from 'react-native';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('❌ Error boundary caught:', error);
    console.error('❌ Component stack:', errorInfo.componentStack);
    
    // Optional: Log to error tracking service
    ErrorLoggingService.logError({
      error,
      context: 'Error Boundary',
      metadata: errorInfo
    });
  }

  handleReset = () => {
    this.setState({ hasError: false, error: undefined });
  };

  render() {
    if (this.state.hasError) {
      // Custom fallback UI
      if (this.props.fallback) {
        return this.props.fallback;
      }

      // Default fallback
      return (
        <View style={{ flex: 1, justifyContent: 'center', padding: 20 }}>
          <Text style={{ fontSize: 18, fontWeight: 'bold', marginBottom: 10 }}>
            Something went wrong
          </Text>
          <Text style={{ marginBottom: 20 }}>
            {this.state.error?.message || 'An unexpected error occurred'}
          </Text>
          <Button title="Try Again" onPress={this.handleReset} />
        </View>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;

// Usage in App.tsx
<ErrorBoundary>
  <AppNavigator />
</ErrorBoundary>

// Usage for specific screen
<ErrorBoundary fallback={<CustomErrorScreen />}>
  <ComplexScreen />
</ErrorBoundary>
```

**Constraints:**
- Must be class component (React limitation)
- Catches rendering errors only (not async errors)
- Place at appropriate granularity level

---

## Pattern 9: Theme-Aware Component

**Intent:** Create component that adapts to light/dark theme

**Steps:**
1. Import useTheme hook
2. Get colors from theme
3. Apply theme colors
4. Handle theme changes automatically

**Example:**
```typescript
import { View, Text } from 'react-native';
import { useTheme } from '../context/ThemeContext';

const ThemedCard = ({ title, children }) => {
  // 1. Get theme
  const { colors, isDark } = useTheme();

  // 2. Apply theme colors
  return (
    <View style={{
      backgroundColor: colors.card,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 12,
      padding: 16
    }}>
      <Text style={{
        color: colors.textPrimary,
        fontSize: 18,
        fontWeight: '600',
        marginBottom: 8
      }}>
        {title}
      </Text>
      
      <View>
        {children}
      </View>
    </View>
  );
};

// Component automatically updates when theme changes
```

**Available Colors:**
```typescript
colors = {
  background, surface, surfaceVariant,
  textPrimary, textSecondary, textTertiary, textInverse,
  primary, primaryLight, primaryDark,
  secondary, accent,
  success, warning, error, info,
  border, borderLight,
  card, modal, input, placeholder
}
```

**Constraints:**
- Always use theme colors (never hardcode)
- Test in both light and dark modes
- Ensure sufficient contrast

---

## Pattern 10: Navigation with Type Safety

**Intent:** Navigate between screens with proper TypeScript types

**Steps:**
1. Define RootStackParamList types
2. Use typed navigation hook
3. Navigate with params
4. Access params in destination

**Example:**
```typescript
// 1. Types defined in src/types/navigation.ts
export type RootStackParamList = {
  Dashboard: undefined;
  ExpenseDetail: { expenseId: string };
  SplitBill: { preselectedFriends?: string[] };
  GroupDetail: { groupId: string };
};

// 2. In source screen
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

const MyScreen = () => {
  const navigation = useNavigation<NavigationProp>();

  const handleViewExpense = (expenseId: string) => {
    // 3. Navigate with params (TypeScript checks params!)
    navigation.navigate('ExpenseDetail', { expenseId });
  };

  const handleSplitBill = () => {
    navigation.navigate('SplitBill', { 
      preselectedFriends: [friend1.id, friend2.id] 
    });
  };

  return <View>...</View>;
};

// 4. In destination screen
import { RouteProp } from '@react-navigation/native';
import { useRoute } from '@react-navigation/native';

type ExpenseDetailRouteProp = RouteProp<RootStackParamList, 'ExpenseDetail'>;

const ExpenseDetailScreen = () => {
  const route = useRoute<ExpenseDetailRouteProp>();
  
  // TypeScript knows expenseId exists and is string
  const { expenseId } = route.params;
  
  return <ExpenseDetails id={expenseId} />;
};
```

**Constraints:**
- Keep RootStackParamList updated
- Use undefined for screens without params
- Type navigation hooks properly

---

## 🔄 Additional Patterns

### Background Sync Pattern
**See:** [Sync Patterns](SYNC_PATTERNS.md)

### State Management Pattern
**See:** [State Management](STATE_MANAGEMENT.md)

### Zustand Store Creation
**See:** [State Management](STATE_MANAGEMENT.md#creating-a-store)

---

## 🎯 Pattern Selection Guide

**Choose pattern based on need:**

| Need | Pattern |
|------|---------|
| App startup | Pattern 1: App Initialization |
| User login | Pattern 2: Authentication Flow |
| Load data once | Pattern 3: Data Fetching |
| Update data | Pattern 4: Optimistic Update |
| Live updates | Pattern 5: Real-time Listener |
| Multi-currency | Pattern 6: Currency Conversion |
| User input | Pattern 7: Form with Validation |
| Error handling | Pattern 8: Error Boundary |
| Styling | Pattern 9: Theme-Aware |
| Navigation | Pattern 10: Type-Safe Navigation |

---

## 📖 Related Documentation

- **Service API Details:** [Service Usage Guide](../reference/SERVICE_USAGE.md)
- **Zustand Patterns:** [State Management](STATE_MANAGEMENT.md)
- **Sync Strategies:** [Sync Patterns](SYNC_PATTERNS.md)
- **Architecture:** [Complete Analysis](../architecture/COMPLETE_CODEBASE_ANALYSIS.md)

---

**Last Updated:** October 13, 2025  
**Maintainer:** Development Team  
**Status:** Living Document


