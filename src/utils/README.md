# Utils Directory

This directory contains utility functions and helper modules that provide common functionality across the application.

## 📁 Files

### Core Utilities

#### `cn.ts`
**Class Name Utility**
- **Purpose**: Combines and merges CSS class names with conditional logic
- **Usage**: `cn('base-class', condition && 'conditional-class', 'another-class')`
- **Features**: Handles undefined/null values, conditional classes, and string concatenation

#### `balanceCalculator.ts`
**Financial Balance Calculations**
- **Purpose**: Calculate balances, debts, and financial relationships
- **Functions**:
  - `calculateGroupBalances()` - Calculate balances within expense groups
  - `calculateFriendBalances()` - Calculate balances between friends
  - `calculateTotalBalances()` - Aggregate balance calculations
  - `validateExpenseData()` - Validate expense data integrity
  - `getAllUsersInExpenses()` - Extract unique users from expenses

#### `authUtils.ts`
**Authentication Utilities**
- **Purpose**: Centralized Firebase authentication checks and UID retrieval
- **Functions**:
  - `getCurrentFirebaseUser()` - Get current Firebase user object
  - `getCurrentFirebaseUID()` - Get current Firebase UID (throws if not authenticated)
  - `isUserAuthenticated()` - Check authentication status
  - `getCurrentFirebaseUserSafe()` - Safe user retrieval without throwing

#### `loadingUtils.ts`
**Loading State Management**
- **Purpose**: Manage loading states and optimistic updates
- **Functions**:
  - `withLoadingState()` - Wrap async operations with loading state
  - `withOptimisticUpdate()` - Optimistic updates with rollback on failure
  - `handleFirebaseError()` - Centralized Firebase error handling

#### `firebaseUtils.ts`
**Firebase-Specific Utilities**
- **Purpose**: Firebase authentication validation and utilities
- **Functions**:
  - `validateFirebaseAuth()` - Ensure user is authenticated for operations
  - `getFirebaseUIDSafe()` - Safe UID retrieval
  - `isFirebaseAuthenticated()` - Check Firebase auth status

#### `firestoreSanitizer.ts`
**Firestore Data Sanitization**
- **Purpose**: Clean and validate data before Firestore operations
- **Functions**:
  - `sanitizeForFirestore()` - Remove undefined values and validate data

## 🚀 Usage Examples

### Class Names
```typescript
import { cn } from './cn';

// Basic usage
const className = cn('base', 'additional');

// Conditional classes
const buttonClass = cn(
  'btn',
  isPrimary && 'btn-primary',
  isDisabled && 'btn-disabled'
);
```

### Authentication
```typescript
import { getCurrentFirebaseUID, validateFirebaseAuth } from './authUtils';

// Safe UID retrieval
const uid = getCurrentFirebaseUID();

// Validate before operation
const uid = validateFirebaseAuth('create expense');
```

### Loading States
```typescript
import { withLoadingState, withOptimisticUpdate } from './loadingUtils';

// With loading state
const result = await withLoadingState(
  setLoading,
  async () => await createExpense(data),
  handleError
);

// With optimistic update
const result = await withOptimisticUpdate(
  setLoading,
  () => setExpenses(prev => [...prev, newExpense]),
  async () => await createExpense(data),
  () => setExpenses(prev => prev.filter(e => e.id !== newExpense.id)),
  handleError
);
```

### Balance Calculations
```typescript
import { calculateGroupBalances } from './balanceCalculator';

const balances = calculateGroupBalances(expenses);
// Returns: Array of balance objects with owes/owedBy relationships
```

## 🔧 Best Practices

### Error Handling
- Always use the provided error handling utilities
- Handle authentication errors gracefully
- Provide user-friendly error messages

### Performance
- Use memoization for expensive calculations
- Avoid unnecessary re-renders with stable references
- Implement proper cleanup for subscriptions

### Type Safety
- All utilities are fully typed with TypeScript
- Use proper error types and return types
- Validate input parameters

### Testing
- All utilities have corresponding test files
- Test edge cases and error conditions
- Maintain high test coverage

## 📝 Adding New Utilities

When adding new utilities:

1. **Create the utility file** with proper TypeScript types
2. **Add JSDoc documentation** for all functions
3. **Create corresponding test file** with comprehensive coverage
4. **Update this README** with usage examples
5. **Follow naming conventions** and error handling patterns

### Template
```typescript
/**
 * Brief description of what the utility does
 * @param param1 Description of first parameter
 * @param param2 Description of second parameter
 * @returns Description of return value
 * @throws Description of when errors are thrown
 */
export const utilityFunction = (param1: Type1, param2: Type2): ReturnType => {
  // Implementation
};
```

## 🧪 Testing

Run tests for utilities:
```bash
# Run all utility tests
npm test src/utils

# Run specific utility test
npm test src/utils/cn.test.ts

# Run with coverage
npm run test:coverage
```

## 🔍 Troubleshooting

### Common Issues
- **Authentication errors**: Ensure user is properly authenticated
- **Type errors**: Check parameter types and return types
- **Performance issues**: Use memoization and avoid unnecessary calculations

### Debug Mode
Utilities include detailed logging in development mode:
- Check console for operation details
- Verify authentication state
- Monitor performance metrics

---

**Note**: These utilities are designed to be lightweight, performant, and easy to use. Always check the TypeScript types and JSDoc documentation for the most up-to-date usage information.
