# 📦 Store Refactoring Guide - P1 Task

**Task:** Split `useExpenseStore.ts` into smaller focused stores  
**Current Size:** 1,064 lines  
**Target:** 3 stores, each <400 lines  
**Priority:** P1 (High)  
**Estimated Time:** 4-5 days

---

## 🎯 Objective

Break down the monolithic `useExpenseStore.ts` into three focused stores for better maintainability and separation of concerns.

---

## 📋 Proposed Store Structure

### Store 1: Personal Finance Store

**File:** `src/state/usePersonalFinanceStore.ts`  
**Responsibility:** Personal income/expenses, budgets, goals  
**Estimated Lines:** ~350 lines

**State:**
```typescript
interface PersonalFinanceState {
  // Personal expenses
  personalExpenses: PersonalExpense[];
  
  // Budgets
  budgets: Budget[];
  
  // Financial goals
  financialGoals: FinancialGoal[];
  
  // Spending insights
  spendingInsights: SpendingInsight[];
  
  loading: boolean;
}
```

**Actions:**
```typescript
// Personal Expenses
addPersonalExpense(expense: PersonalExpense): Promise<void>
updatePersonalExpense(id: string, updates: Partial<PersonalExpense>): Promise<void>
deletePersonalExpense(id: string): Promise<void>
loadPersonalExpensesFromFirebase(userId: string): Promise<void>

// Budgets
addBudget(budget: Budget): Promise<void>
updateBudget(id: string, updates: Partial<Budget>): Promise<void>
deleteBudget(id: string): Promise<void>
loadBudgetsFromFirebase(userId: string): Promise<void>

// Financial Goals
addGoal(goal: FinancialGoal): void
updateGoal(id: string, updates: Partial<FinancialGoal>): void
deleteGoal(id: string): void
addProgressToGoal(id: string, amount: number): void

// Insights
addInsight(insight: SpendingInsight): void
markInsightAsRead(id: string): void
generateInsights(userId: string, isHomeCountry?: boolean): void

// Utilities
getPersonalBalance(userId: string): number
getPersonalExpensesSummary(userId: string): Summary
```

---

### Store 2: Shared Expense Store

**File:** `src/state/useSharedExpenseStore.ts`  
**Responsibility:** Shared expenses, groups, balance calculations  
**Estimated Lines:** ~400 lines

**State:**
```typescript
interface SharedExpenseState {
  // Shared expenses
  expenses: Expense[];
  
  // Groups
  groups: Group[];
  
  // Calculated balances
  balances: Balance[];
  
  loading: boolean;
}
```

**Actions:**
```typescript
// Expenses
addExpense(expense: Expense): Promise<void>
updateExpense(id: string, updates: Partial<Expense>): Promise<void>
deleteExpense(id: string): Promise<void>
publishDraftExpense(id: string): void

// Groups
addGroup(group: Group): Promise<void>
updateGroup(id: string, updates: Partial<Group>): Promise<void>
deleteGroup(id: string): Promise<void>
loadGroupsFromFirebase(userId: string): Promise<void>

// Balances
updateBalance(userId: string, balance: Partial<Balance>): void
recalculateAllBalances(): void

// Utilities
getGroupExpenses(groupId: string): Expense[]
getUserBalance(userId: string): Balance | null
getTotalOwed(userId: string, friends: User[]): number
getTotalOwing(userId: string, friends: User[]): number
getDetailedUserBalance(userId: string): DetailedBalance
```

---

### Store 3: Settlement Store

**File:** `src/state/useSettlementStore.ts`  
**Responsibility:** Transactions, settlements, payment history  
**Estimated Lines:** ~300 lines

**State:**
```typescript
interface SettlementState {
  // Transactions
  transactions: Transaction[];
  
  // Settlement history
  settlements: SettlementHistory[];
  
  // Reminders
  reminders: SettlementReminder[];
  
  // Analytics
  analytics: SettlementAnalytics | null;
  
  loading: boolean;
}
```

**Actions:**
```typescript
// Settlements
settleBalance(fromUserId: string, toUserId: string, amount: number): Promise<void>
recordSettlement(data: SettlementData): Promise<void>
confirmSettlement(settlementId: string, userId: string): Promise<void>

// History
getSettlementHistory(userId: string): Promise<SettlementHistory[]>
getSettlementSummary(userId: string, otherUserId: string): Promise<SettlementSummary>
getSettlementAnalytics(userId: string): Promise<SettlementAnalytics>

// Reminders
createReminder(data: ReminderData): Promise<void>
dismissReminder(reminderId: string): Promise<void>
getActiveReminders(userId: string): Promise<SettlementReminder[]>

// Plans
createSettlementPlan(userId: string): Promise<SettlementPlan>
```

---

## 🔧 Migration Steps

### Step 1: Create New Store Files

```bash
# Create the three new store files
touch src/state/usePersonalFinanceStore.ts
touch src/state/useSharedExpenseStore.ts
touch src/state/useSettlementStore.ts
```

### Step 2: Extract Personal Finance Store

```typescript
// File: src/state/usePersonalFinanceStore.ts

import { create } from 'zustand';
import { PersonalExpense, Budget, FinancialGoal, SpendingInsight } from '../types';
import dataSyncService from '../services/dataSyncService';

interface PersonalFinanceState {
  personalExpenses: PersonalExpense[];
  budgets: Budget[];
  financialGoals: FinancialGoal[];
  spendingInsights: SpendingInsight[];
  loading: boolean;

  // Actions
  addPersonalExpense: (expense: PersonalExpense) => Promise<void>;
  updatePersonalExpense: (id: string, updates: Partial<PersonalExpense>) => Promise<void>;
  deletePersonalExpense: (id: string) => Promise<void>;
  // ... other actions
}

export const usePersonalFinanceStore = create<PersonalFinanceState>((set, get) => ({
  personalExpenses: [],
  budgets: [],
  financialGoals: [],
  spendingInsights: [],
  loading: false,

  // Copy implementations from useExpenseStore.ts
  addPersonalExpense: async (expense) => {
    // Copy logic from lines 531-583 of useExpenseStore.ts
    // ...
  },

  // ... other implementations
}));
```

### Step 3: Extract Shared Expense Store

```typescript
// File: src/state/useSharedExpenseStore.ts

import { create } from 'zustand';
import { Expense, Group, Balance } from '../types';
import dataSyncService from '../services/dataSyncService';
import { calculateBalancesFromExpenses } from '../utils/balanceCalculator';
import { balanceCacheService } from '../services/balanceCacheService';

interface SharedExpenseState {
  expenses: Expense[];
  groups: Group[];
  balances: Balance[];
  loading: boolean;

  // Actions
  addExpense: (expense: Expense) => Promise<void>;
  updateExpense: (id: string, updates: Partial<Expense>) => Promise<void>;
  deleteExpense: (id: string) => Promise<void>;
  // ... other actions
}

export const useSharedExpenseStore = create<SharedExpenseState>((set, get) => ({
  expenses: [],
  groups: [],
  balances: [],
  loading: false,

  // Copy implementations from useExpenseStore.ts
  addExpense: async (expense) => {
    // Copy logic from lines 262-315 of useExpenseStore.ts
    // IMPORTANT: Add cache invalidation
    // balanceCacheService.invalidate(expense.id);
    // ...
  },

  // ... other implementations
}));
```

### Step 4: Extract Settlement Store

```typescript
// File: src/state/useSettlementStore.ts

import { create } from 'zustand';
import { Transaction, SettlementHistory } from '../types';
import { settlementHistoryService } from '../services/settlementHistoryService';

interface SettlementState {
  transactions: Transaction[];
  settlements: SettlementHistory[];
  loading: boolean;

  // Actions
  settleBalance: (fromUserId: string, toUserId: string, amount: number) => Promise<void>;
  recordSettlement: (data: any) => Promise<void>;
  // ... other actions
}

export const useSettlementStore = create<SettlementState>((set, get) => ({
  transactions: [],
  settlements: [],
  loading: false,

  // Copy implementations from useExpenseStore.ts
  settleBalance: async (fromUserId, toUserId, amount) => {
    // Copy logic from lines 452-529 of useExpenseStore.ts
    // IMPORTANT: Also call settlementHistoryService.recordSettlement
    // ...
  },

  // ... other implementations
}));
```

### Step 5: Update Imports Across Codebase

```bash
# Find all files that import useExpenseStore
grep -r "useExpenseStore" src/

# Update each file to import from correct store:
# - Personal finance screens → usePersonalFinanceStore
# - Shared expense screens → useSharedExpenseStore
# - Settlement screens → useSettlementStore
```

### Step 6: Create Backward Compatibility Layer (Optional)

```typescript
// File: src/state/useExpenseStore.ts (kept for backward compatibility)

import { usePersonalFinanceStore } from './usePersonalFinanceStore';
import { useSharedExpenseStore } from './useSharedExpenseStore';
import { useSettlementStore } from './useSettlementStore';

/**
 * @deprecated Use specific stores instead
 * 
 * This store is kept for backward compatibility during migration.
 * Migrate to:
 * - usePersonalFinanceStore for personal finance
 * - useSharedExpenseStore for shared expenses
 * - useSettlementStore for settlements
 */
export const useExpenseStore = create((set, get) => ({
  // Proxy to new stores
  get personalExpenses() {
    return usePersonalFinanceStore.getState().personalExpenses;
  },
  
  get expenses() {
    return useSharedExpenseStore.getState().expenses;
  },
  
  get transactions() {
    return useSettlementStore.getState().transactions;
  },
  
  // Proxy actions
  addPersonalExpense: (expense) => {
    return usePersonalFinanceStore.getState().addPersonalExpense(expense);
  },
  
  addExpense: (expense) => {
    return useSharedExpenseStore.getState().addExpense(expense);
  },
  
  // ... more proxies
}));
```

---

## 🧪 Testing Strategy

### Create Test Files

```bash
# Create test files for new stores
touch src/state/__tests__/usePersonalFinanceStore.test.ts
touch src/state/__tests__/useSharedExpenseStore.test.ts
touch src/state/__tests__/useSettlementStore.test.ts
```

### Test Coverage

Each store test should cover:
- [ ] State initialization
- [ ] Each action (create, update, delete)
- [ ] Loading states
- [ ] Error handling and rollback
- [ ] Firebase integration
- [ ] Optimistic updates

---

## ⚠️ Migration Risks

### High Risk
- **Breaking Changes:** Imports will break if not updated
- **Mitigation:** Use backward compatibility layer during migration

### Medium Risk
- **State Sync Issues:** Multiple stores need coordination
- **Mitigation:** Keep data subscriptions in place, test thoroughly

### Low Risk
- **Performance:** Multiple stores could be slightly slower
- **Mitigation:** Negligible impact, worth the maintainability gain

---

## 📊 Expected Benefits

### Code Organization
```
Before: 1 file, 1,064 lines
After:  3 files, ~350 + 400 + 300 = 1,050 lines

Benefits:
✅ Easier to navigate
✅ Clearer responsibilities
✅ Easier to test
✅ Better code review experience
✅ Reduced merge conflicts
```

### Maintainability
- ✅ Each store has clear, focused responsibility
- ✅ Easier to understand for new developers
- ✅ Changes isolated to relevant store
- ✅ Testing is more focused

---

## ✅ Completion Checklist

- [ ] Create 3 new store files
- [ ] Extract personal finance logic
- [ ] Extract shared expense logic
- [ ] Extract settlement logic
- [ ] Update all imports in screens
- [ ] Update all imports in components
- [ ] Create test files for each store
- [ ] Run full test suite
- [ ] Remove old useExpenseStore.ts (or keep as proxy)
- [ ] Update documentation

---

## 🚀 Quick Start

```bash
# 1. Create new stores
npm run create-store usePersonalFinanceStore
npm run create-store useSharedExpenseStore
npm run create-store useSettlementStore

# 2. Copy logic from useExpenseStore.ts
#    Follow the extraction guide above

# 3. Update imports
#    Replace useExpenseStore with specific stores

# 4. Test
npm test

# 5. Deploy
npm run build
```

---

**Status:** 📋 Documented, ready for implementation  
**Priority:** P1 (can be done after P0 integration)  
**Blockers:** None  
**Dependencies:** None (independent refactoring)


