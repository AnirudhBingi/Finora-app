---
summary: |
  Comprehensive testing guide for Finora. Covers unit tests, integration tests,
  component tests, and testing patterns for React Native with Jest.
audience: [Developers, QA]
status: authoritative
last_updated: 2025-10-13
related_docs:
  - /docs/patterns/COMMON_PATTERNS.md
  - /docs/reference/SERVICE_USAGE.md
---

# 🧪 Testing Guide

**Comprehensive testing guide for Finora**

---

## 📋 Testing Stack

| Tool | Purpose | Status |
|------|---------|--------|
| **Jest** | Test framework | ✅ Configured |
| **React Native Testing Library** | Component testing | ✅ Installed |
| **@testing-library/react-hooks** | Hook testing | ✅ Available |
| **Firebase Test SDK** | Firestore mocking | ⚠️ Can be added |

**Configuration:**
- `jest.config.js` - Jest configuration
- `jest.setup.js` - Test environment setup

---

## 🚀 Quick Start

### Run All Tests
```bash
npm test
```

### Run Specific Test File
```bash
npm test src/utils/balanceCalculator.test.ts
```

### Run Tests in Watch Mode
```bash
npm test -- --watch
```

### Run with Coverage
```bash
npm test -- --coverage
```

---

## 📝 Writing Tests

### Test File Structure

**Location:** Place test files next to source files or in `__tests__` folder

```
src/
├── utils/
│   ├── balanceCalculator.ts
│   ├── balanceCalculator.test.ts  ← Option 1
│   └── __tests__/                 ← Option 2
│       └── balanceCalculator.test.ts
```

### Test File Template

```typescript
// src/utils/__tests__/myUtil.test.ts
import { myFunction } from '../myUtil';

describe('myUtil', () => {
  describe('myFunction', () => {
    it('should handle basic case', () => {
      const result = myFunction('input');
      expect(result).toBe('expected output');
    });

    it('should handle edge case', () => {
      const result = myFunction('');
      expect(result).toBe('');
    });

    it('should throw on invalid input', () => {
      expect(() => myFunction(null)).toThrow('Invalid input');
    });
  });
});
```

---

## 🧩 Unit Testing Utilities

### Example: Balance Calculator Tests

```typescript
// src/utils/__tests__/balanceCalculator.test.ts
import {
  calculateIndividualAmounts,
  calculateGroupBalances,
  validateExpenseData
} from '../balanceCalculator';
import { Expense, Group, User } from '../../types';

describe('balanceCalculator', () => {
  // Test data setup
  const mockExpense: Expense = {
    id: '1',
    title: 'Test Expense',
    amount: 100,
    currency: 'USD',
    paidBy: 'user1',
    splitBetween: ['user1', 'user2', 'user3'],
    splitMethod: 'equal',
    category: 'food',
    date: new Date(),
    createdAt: new Date(),
    isDraft: false,
    createdBy: 'user1'
  };

  describe('calculateIndividualAmounts', () => {
    it('should split equally by default', () => {
      const amounts = calculateIndividualAmounts(mockExpense);
      
      expect(amounts['user1']).toBe(33.33); // 100/3
      expect(amounts['user2']).toBe(33.33);
      expect(amounts['user3']).toBe(33.33);
    });

    it('should handle percentage split', () => {
      const expense = {
        ...mockExpense,
        splitMethod: 'percentage' as const,
        splitPercentages: {
          'user1': 50,
          'user2': 30,
          'user3': 20
        }
      };

      const amounts = calculateIndividualAmounts(expense);
      
      expect(amounts['user1']).toBe(50);
      expect(amounts['user2']).toBe(30);
      expect(amounts['user3']).toBe(20);
    });

    it('should handle custom amounts', () => {
      const expense = {
        ...mockExpense,
        splitMethod: 'custom' as const,
        splitAmounts: {
          'user1': 60,
          'user2': 25,
          'user3': 15
        }
      };

      const amounts = calculateIndividualAmounts(expense);
      
      expect(amounts['user1']).toBe(60);
      expect(amounts['user2']).toBe(25);
      expect(amounts['user3']).toBe(15);
    });
  });

  describe('validateExpenseData', () => {
    it('should validate correct expense', () => {
      expect(validateExpenseData(mockExpense)).toBe(true);
    });

    it('should reject expense without title', () => {
      const invalid = { ...mockExpense, title: '' };
      expect(validateExpenseData(invalid)).toBe(false);
    });

    it('should reject expense with zero amount', () => {
      const invalid = { ...mockExpense, amount: 0 };
      expect(validateExpenseData(invalid)).toBe(false);
    });
  });
});
```

---

## 🎨 Component Testing

### Example: Testing a Screen Component

```typescript
// src/screens/__tests__/DashboardScreen.test.tsx
import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import DashboardScreen from '../DashboardScreen';
import { useAuthStore } from '../../state/useAuthStore';
import { useExpenseStore } from '../../state/useExpenseStore';

// Mock stores
jest.mock('../../state/useAuthStore');
jest.mock('../../state/useExpenseStore');

describe('DashboardScreen', () => {
  beforeEach(() => {
    // Setup mock data
    (useAuthStore as jest.Mock).mockReturnValue({
      currentUser: { id: 'user1', name: 'Test User' },
      isAuthenticated: true
    });

    (useExpenseStore as jest.Mock).mockReturnValue({
      expenses: [],
      personalExpenses: [],
      budgets: [],
      loading: false
    });
  });

  it('should render dashboard', () => {
    const { getByText } = render(<DashboardScreen />);
    expect(getByText('Dashboard')).toBeTruthy();
  });

  it('should show empty state when no expenses', () => {
    const { getByText } = render(<DashboardScreen />);
    expect(getByText(/no expenses yet/i)).toBeTruthy();
  });

  it('should navigate to split bill on button press', () => {
    const mockNavigate = jest.fn();
    const { getByText } = render(
      <DashboardScreen navigation={{ navigate: mockNavigate }} />
    );

    fireEvent.press(getByText('Split Bill'));
    expect(mockNavigate).toHaveBeenCalledWith('SplitBill');
  });
});
```

---

## 🎣 Hook Testing

### Example: Testing Custom Hook

```typescript
// src/hooks/__tests__/useComprehensiveBalance.test.ts
import { renderHook, waitFor } from '@testing-library/react-hooks';
import { useComprehensiveBalance } from '../useComprehensiveBalance';
import { useAuthStore } from '../../state/useAuthStore';
import { useExpenseStore } from '../../state/useExpenseStore';

jest.mock('../../state/useAuthStore');
jest.mock('../../state/useExpenseStore');

describe('useComprehensiveBalance', () => {
  beforeEach(() => {
    (useAuthStore as jest.Mock).mockReturnValue({
      currentUser: { id: 'user1' }
    });

    (useExpenseStore as jest.Mock).mockReturnValue({
      personalExpenses: [],
      getTotalOwed: () => 100,
      getTotalOwing: () => 50
    });
  });

  it('should calculate balance correctly', async () => {
    const { result } = renderHook(() => useComprehensiveBalance());

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.balance).toBeDefined();
    expect(result.current.balance?.convertedTotal).toBeDefined();
  });

  it('should handle errors gracefully', async () => {
    (useExpenseStore as jest.Mock).mockReturnValue({
      personalExpenses: [],
      getTotalOwed: () => { throw new Error('Test error'); },
      getTotalOwing: () => 0
    });

    const { result } = renderHook(() => useComprehensiveBalance());

    await waitFor(() => {
      expect(result.current.error).toBeTruthy();
    });
  });
});
```

---

## 🔥 Firebase/Firestore Testing

### Mocking Firestore

```typescript
// jest.setup.js or test file
jest.mock('../lib/firebase', () => ({
  firestore: {
    collection: jest.fn(),
    doc: jest.fn(),
    getDoc: jest.fn(),
    setDoc: jest.fn(),
    updateDoc: jest.fn(),
    deleteDoc: jest.fn()
  },
  auth: {
    currentUser: { uid: 'test-user-id' }
  }
}));
```

### Testing Service with Firestore

```typescript
// src/services/__tests__/dataSyncService.test.ts
import dataSyncService from '../dataSyncService';
import { firestore } from '../../lib/firebase';

jest.mock('../../lib/firebase');

describe('dataSyncService', () => {
  it('should create expense in Firestore', async () => {
    const mockAddDoc = jest.fn().mockResolvedValue({ id: 'new-id' });
    (firestore.collection as jest.Mock).mockReturnValue({
      add: mockAddDoc
    });

    const expense = {
      title: 'Test',
      amount: 50,
      currency: 'USD',
      paidBy: 'user1',
      splitBetween: ['user1']
    };

    const id = await dataSyncService.createExpense(expense);

    expect(id).toBe('new-id');
    expect(mockAddDoc).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Test',
        amount: 50
      })
    );
  });
});
```

---

## 📊 Test Coverage

### Check Coverage
```bash
npm test -- --coverage
```

### Coverage Report Location
```
/coverage
├── lcov-report/index.html  ← Open in browser
└── coverage-summary.json
```

### Target Coverage (Recommended)
```javascript
// jest.config.js
coverageThreshold: {
  global: {
    branches: 70,
    functions: 70,
    lines: 70,
    statements: 70
  }
}
```

---

## 🎯 Testing Best Practices

### DO:
✅ **Test behavior, not implementation**
✅ **Use descriptive test names**
✅ **Follow AAA pattern** (Arrange, Act, Assert)
✅ **Mock external dependencies**
✅ **Test edge cases and errors**
✅ **Keep tests isolated** (independent)
✅ **Use beforeEach for setup**
✅ **Clean up after tests**

### DON'T:
❌ **Don't test implementation details**
❌ **Don't write brittle tests**
❌ **Don't skip error cases**
❌ **Don't test third-party libraries**
❌ **Don't share state between tests**

---

## 📖 Related Documentation

- **Code Patterns:** [Common Patterns](../patterns/COMMON_PATTERNS.md)
- **Service APIs:** [Service Usage](../reference/SERVICE_USAGE.md)
- **State Management:** [State Management](../patterns/STATE_MANAGEMENT.md)

---

**Last Updated:** October 13, 2025  
**Maintainer:** Development Team


