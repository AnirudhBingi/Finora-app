# Expense Architecture: BillChop vs Personal Finance

## Overview

Finora has **two completely separate expense systems** that serve different purposes:

1. **BillChop Expenses** - Shared expenses for splitting bills between people
2. **Personal Finance Expenses/Income** - Individual personal financial tracking

These are **completely separate** and should **never be mixed**.

---

## 1. BillChop Expenses (Shared Expenses)

### Purpose
Track expenses that are **shared between multiple people** and need to be split.

### Store
- **Store**: `useSharedExpenseStore`
- **Location**: `src/state/stores/useSharedExpenseStore.ts`

### Type
- **Type**: `Expense` (from `src/types/expense.ts`)
- **Key Properties**:
  - `splitBetween: string[]` - **REQUIRED** - Array of user IDs sharing the cost
  - `paidBy: string` - **REQUIRED** - User ID who paid
  - `splitMethod: 'equal' | 'percentage' | 'custom'` - How to split
  - `groupId?: string` - Optional group context
  - `isRideShare?: boolean` - For rideshare expenses
  - **NO `type` field** - All BillChop expenses are expenses (no income concept)

### Methods
```typescript
// Add a shared expense
await useSharedExpenseStore.getState().addExpense(expense: Expense);

// Update shared expense
await useSharedExpenseStore.getState().updateExpense(expenseId: string, updates: Partial<Expense>);

// Delete shared expense
await useSharedExpenseStore.getState().deleteExpense(expenseId: string);
```

### Example
```typescript
const sharedExpense: Expense = {
  id: 'exp1',
  title: 'Dinner',
  amount: 100,
  currency: 'USD',
  splitMethod: 'equal',
  splitBetween: ['user1', 'user2', 'user3'], // REQUIRED
  paidBy: 'user1', // REQUIRED
  category: 'food',
  date: new Date(),
  createdBy: 'user1',
  createdAt: new Date(),
  isDraft: false,
};

await useSharedExpenseStore.getState().addExpense(sharedExpense);
```

### Storage
- **Firebase Collection**: `expenses` (shared expenses collection)
- **Sync Service**: `billchopService.sync.expenses`

### Features
- Balance calculations (who owes whom)
- Settlement tracking
- Group expense management
- Rideshare expense handling
- Split methods (equal, percentage, custom)

---

## 2. Personal Finance Expenses/Income

### Purpose
Track **individual personal expenses and income** for personal budgeting and financial tracking.

### Store
- **Store**: `usePersonalFinanceStore`
- **Location**: `src/state/stores/usePersonalFinanceStore.ts`

### Type
- **Type**: `PersonalExpense` (from `src/types/expense.ts`)
- **Key Properties**:
  - `type: 'expense' | 'income'` - **REQUIRED** - Distinguishes expense from income
  - `category: ExpenseCategory | IncomeCategory` - Category based on type
  - `userId: string` - **REQUIRED** - Individual user's expense/income
  - `isHomeCountry: boolean` - For multi-currency tracking
  - **NO `splitBetween`** - Individual only, no splitting
  - **NO `paidBy`** - Individual only

### Methods
```typescript
// Add personal expense OR income (same method, different type)
await usePersonalFinanceStore.getState().addPersonalExpense(expense: PersonalExpense);

// Update personal expense/income
await usePersonalFinanceStore.getState().updatePersonalExpense(expenseId: string, updates: Partial<PersonalExpense>);

// Delete personal expense/income
await usePersonalFinanceStore.getState().deletePersonalExpense(expenseId: string);
```

### Example - Personal Expense
```typescript
const personalExpense: PersonalExpense = {
  id: 'pe1',
  title: 'Groceries',
  amount: 50,
  currency: 'USD',
  type: 'expense', // REQUIRED
  category: 'food', // ExpenseCategory
  date: new Date(),
  userId: 'user1', // REQUIRED
  isHomeCountry: true,
  createdAt: new Date(),
};

await usePersonalFinanceStore.getState().addPersonalExpense(personalExpense);
```

### Example - Personal Income
```typescript
const personalIncome: PersonalExpense = {
  id: 'pi1',
  title: 'Salary',
  amount: 3000,
  currency: 'USD',
  type: 'income', // REQUIRED - This makes it income
  category: 'salary', // IncomeCategory
  date: new Date(),
  userId: 'user1', // REQUIRED
  isHomeCountry: true,
  createdAt: new Date(),
};

await usePersonalFinanceStore.getState().addPersonalExpense(personalIncome);
```

### Storage
- **Firebase Collection**: `personalExpenses` (separate from shared expenses)
- **Sync Service**: `personalFinanceService`

### Features
- Personal budgeting
- Financial goals tracking
- Recurring expenses/income
- Multi-currency support (home country vs local)
- Income vs expense tracking

---

## Key Differences Summary

| Feature | BillChop (`Expense`) | Personal Finance (`PersonalExpense`) |
|---------|---------------------|-------------------------------------|
| **Store** | `useSharedExpenseStore` | `usePersonalFinanceStore` |
| **Method** | `addExpense()` | `addPersonalExpense()` |
| **Purpose** | Split bills between people | Individual financial tracking |
| **Splitting** | ✅ Yes (`splitBetween`, `splitMethod`) | ❌ No (individual only) |
| **Income** | ❌ No (expenses only) | ✅ Yes (`type: 'income'`) |
| **Balance Calculation** | ✅ Yes (who owes whom) | ❌ No (individual tracking) |
| **Group Support** | ✅ Yes (`groupId`) | ❌ No |
| **Rideshare** | ✅ Yes (`isRideShare`) | ❌ No |
| **Firebase Collection** | `expenses` | `personalExpenses` |
| **Sync Service** | `billchopService` | `personalFinanceService` |

---

## Important Notes

### ✅ DO:
- Use `useSharedExpenseStore.addExpense()` for shared expenses
- Use `usePersonalFinanceStore.addPersonalExpense()` for personal expenses/income
- Set `type: 'income'` in `PersonalExpense` for income entries
- Keep these systems completely separate

### ❌ DON'T:
- Mix `Expense` and `PersonalExpense` types
- Use `addExpense()` for personal expenses
- Use `addPersonalExpense()` for shared expenses
- Try to split personal expenses (they're individual only)
- Try to add income to BillChop (it doesn't support income)

---

## Type Safety

The TypeScript types ensure separation:

```typescript
// BillChop Expense - REQUIRES splitBetween and paidBy
interface Expense {
  splitBetween: string[]; // REQUIRED
  paidBy: string; // REQUIRED
  // ... no type field
}

// Personal Finance - REQUIRES type and userId, NO splitBetween
interface PersonalExpense {
  type: 'expense' | 'income'; // REQUIRED
  userId: string; // REQUIRED
  // ... no splitBetween, no paidBy
}
```

---

## Testing

When writing tests:
- **BillChop tests**: Use `Expense` type with `splitBetween` and `paidBy`
- **Personal Finance tests**: Use `PersonalExpense` type with `type` and `userId`
- **Never mix them** in the same test unless testing integration

---

**Last Updated**: 2025-01-24
**Status**: ✅ Architecture is properly separated, no confusion

