---
summary: |
  Zustand state management patterns and best practices for Finora.
  How to create stores, update state, and integrate with Firebase.
audience: [Developers]
status: authoritative
last_updated: 2025-10-13
related_docs:
  - /docs/patterns/COMMON_PATTERNS.md
  - /docs/patterns/SYNC_PATTERNS.md
  - /docs/reference/SERVICE_USAGE.md
---

# 🔄 State Management Patterns

**Zustand state management guide for Finora**

---

## 📚 Table of Contents

1. [Why Zustand](#why-zustand)
2. [Store Architecture](#store-architecture)
3. [Creating a Store](#creating-a-store)
4. [Updating State](#updating-state)
5. [Async Actions](#async-actions)
6. [Persistence](#persistence)
7. [Store Integration](#store-integration)
8. [Best Practices](#best-practices)

---

## ❓ Why Zustand

**Chosen over Redux because:**
- ✅ Simpler API (less boilerplate)
- ✅ Better TypeScript support
- ✅ Smaller bundle size
- ✅ No context providers needed
- ✅ Built-in persistence
- ✅ Easier to test

**Trade-offs:**
- ⚠️ Less middleware ecosystem
- ⚠️ No time-travel debugging (like Redux DevTools)
- ✅ But much easier to learn and use

---

## 🏗️ Store Architecture

**6 Zustand Stores in Finora:**

```
/src/state/
├── useAuthStore.ts          # Authentication & user session
├── useExpenseStore.ts       # Expenses, budgets, goals, balances
├── useUserStore.ts          # Friends, settings, community
├── useChoreStore.ts         # Chore management
├── useRideLoggerStore.ts    # Rideshare logging
├── useUIStore.ts            # UI state (banners, modals)
└── useNotificationStore.ts  # Notifications
```

**Store Responsibilities:**

| Store | Purpose | Size | Complexity |
|-------|---------|------|------------|
| **useAuthStore** | Auth state, user session | Medium | Medium |
| **useExpenseStore** | Financial data, balances | Large (1000+ lines) | High |
| **useUserStore** | Social, settings, community | Large | High |
| **useChoreStore** | Chore assignments, leaderboard | Medium | Medium |
| **useRideLoggerStore** | Rideshare logs, favorites | Small | Low |
| **useUIStore** | Banners, modals, UI state | Small | Low |
| **useNotificationStore** | Notification management | Small | Low |

---

## 📝 Creating a Store

**Basic Pattern:**

```typescript
// src/state/useMyStore.ts
import { create } from 'zustand';
import { MyDataType } from '../types';

// 1. Define state interface
interface MyStoreState {
  // State
  data: MyDataType[];
  isLoading: boolean;
  error: string | null;
  
  // Actions
  loadData: (userId: string) => Promise<void>;
  addItem: (item: MyDataType) => Promise<void>;
  updateItem: (id: string, updates: Partial<MyDataType>) => Promise<void>;
  deleteItem: (id: string) => Promise<void>;
  
  // Getters
  getItemById: (id: string) => MyDataType | null;
}

// 2. Create store
export const useMyStore = create<MyStoreState>((set, get) => ({
  // 3. Initial state
  data: [],
  isLoading: false,
  error: null,

  // 4. Actions
  loadData: async (userId: string) => {
    set({ isLoading: true, error: null });
    
    try {
      const data = await myService.getData(userId);
      set({ data, isLoading: false });
    } catch (error) {
      set({ 
        error: error instanceof Error ? error.message : 'Load failed',
        isLoading: false 
      });
    }
  },

  addItem: async (item: MyDataType) => {
    // Optimistic update
    set(state => ({ data: [...state.data, item] }));
    
    try {
      const id = await myService.create(item);
      set(state => ({
        data: state.data.map(i => i.id === item.id ? { ...i, id } : i)
      }));
    } catch (error) {
      // Revert on error
      set(state => ({
        data: state.data.filter(i => i.id !== item.id)
      }));
      throw error;
    }
  },

  updateItem: async (id: string, updates: Partial<MyDataType>) => {
    const prevData = get().data;
    
    set(state => ({
      data: state.data.map(i => i.id === id ? { ...i, ...updates } : i)
    }));
    
    try {
      await myService.update(id, updates);
    } catch (error) {
      set({ data: prevData });
      throw error;
    }
  },

  deleteItem: async (id: string) => {
    const prevData = get().data;
    
    set(state => ({
      data: state.data.filter(i => i.id !== id)
    }));
    
    try {
      await myService.delete(id);
    } catch (error) {
      set({ data: prevData });
      throw error;
    }
  },

  // 5. Getters (computed values)
  getItemById: (id: string) => {
    return get().data.find(i => i.id === id) || null;
  }
}));
```

---

## 🔄 Updating State

### Immutable Updates (Correct Way)

```typescript
// ✅ ADD to array
set(state => ({ data: [...state.data, newItem] }));

// ✅ UPDATE in array
set(state => ({
  data: state.data.map(item => 
    item.id === targetId ? { ...item, ...updates } : item
  )
}));

// ✅ DELETE from array
set(state => ({
  data: state.data.filter(item => item.id !== targetId)
}));

// ✅ UPDATE nested object
set(state => ({
  user: {
    ...state.user,
    preferences: {
      ...state.user.preferences,
      currency: 'EUR'
    }
  }
}));

// ✅ Multiple fields
set({ 
  isLoading: false, 
  data: newData, 
  error: null 
});
```

### Mutable Updates (AVOID!)

```typescript
// ❌ DON'T mutate directly
set(state => {
  state.data.push(newItem);  // WRONG!
  return state;
});

// ❌ DON'T modify without spreading
set(state => {
  state.user.name = 'New Name';  // WRONG!
  return state;
});
```

---

## ⚡ Async Actions

### Pattern with Loading State

```typescript
myAction: async (param: string) => {
  // 1. Set loading
  set({ isLoading: true, error: null });

  try {
    // 2. Perform async operation
    const result = await service.operation(param);
    
    // 3. Update state with result
    set({ 
      data: result,
      isLoading: false 
    });
    
  } catch (error) {
    // 4. Handle error
    set({ 
      error: error instanceof Error ? error.message : 'Operation failed',
      isLoading: false 
    });
  }
}
```

### Pattern with Optimistic Update

```typescript
addItem: async (item: MyType) => {
  // 1. Save previous state
  const prevData = get().data;
  
  // 2. Optimistic update
  set(state => ({ 
    data: [...state.data, item],
    isLoading: true 
  }));

  try {
    // 3. Backend sync
    const id = await service.create(item);
    
    // 4. Confirm with server ID
    set(state => ({
      data: state.data.map(i => i.id === item.id ? { ...i, id } : i),
      isLoading: false
    }));
    
  } catch (error) {
    // 5. Revert on error
    set({ 
      data: prevData,
      isLoading: false 
    });
    throw error;
  }
}
```

---

## 💾 Persistence

**Zustand stores persist to AsyncStorage automatically**

### Configuration
```typescript
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const useMyStore = create(
  persist<MyStoreState>(
    (set, get) => ({
      // Store implementation
    }),
    {
      name: 'my-storage-key',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
```

### What Gets Persisted
```typescript
// In useExpenseStore (example)
{
  expenses: [...],           // ✅ Persisted
  personalExpenses: [...],   // ✅ Persisted
  budgets: [...],           // ✅ Persisted
  financialGoals: [...],    // ✅ Persisted
  loading: false            // ❌ Not useful to persist
}
```

### Selective Persistence
```typescript
persist<MyStoreState>(
  (set, get) => ({ ... }),
  {
    name: 'my-storage',
    storage: createJSONStorage(() => AsyncStorage),
    partialize: (state) => ({
      // Only persist these fields
      data: state.data,
      settings: state.settings
      // loading, error not persisted
    })
  }
)
```

---

## 🔗 Store Integration

### Using Store in Component

```typescript
import { useExpenseStore } from '../state/useExpenseStore';

const MyComponent = () => {
  // 1. Select only needed state (for performance)
  const expenses = useExpenseStore(state => state.expenses);
  const addExpense = useExpenseStore(state => state.addExpense);
  const isLoading = useExpenseStore(state => state.loading);

  // Or destructure (re-renders on any state change)
  const { expenses, addExpense, loading } = useExpenseStore();

  // 2. Use in component
  return (
    <View>
      {isLoading && <Loading />}
      {expenses.map(expense => (
        <ExpenseCard key={expense.id} expense={expense} />
      ))}
      <Button onPress={() => addExpense(newExpense)}>
        Add Expense
      </Button>
    </View>
  );
};
```

### Accessing Store Outside Components

```typescript
// In service or utility function
import { useExpenseStore } from '../state/useExpenseStore';

export const myUtilFunction = () => {
  // Get current state
  const expenses = useExpenseStore.getState().expenses;
  
  // Call action
  useExpenseStore.getState().addExpense(newExpense);
  
  // Subscribe to changes
  const unsubscribe = useExpenseStore.subscribe(
    state => state.expenses,
    (expenses) => {
      console.log('Expenses changed:', expenses.length);
    }
  );
};
```

---

## ✅ Best Practices

### DO:

✅ **Use selector functions** for performance
```typescript
const expenses = useExpenseStore(state => state.expenses);
const addExpense = useExpenseStore(state => state.addExpense);
```

✅ **Use get() for accessing current state in actions**
```typescript
myAction: () => {
  const currentData = get().data;
  // Use currentData
}
```

✅ **Keep stores focused** (single responsibility)

✅ **Use TypeScript interfaces** for type safety

✅ **Handle errors in actions**

✅ **Cleanup subscriptions**

### DON'T:

❌ **Don't mutate state directly**
```typescript
// WRONG!
set(state => {
  state.data.push(newItem);
  return state;
});

// RIGHT!
set(state => ({ data: [...state.data, newItem] }));
```

❌ **Don't select entire store unnecessarily**
```typescript
// WRONG (re-renders on ANY state change)
const store = useExpenseStore();

// RIGHT (re-renders only when expenses change)
const expenses = useExpenseStore(state => state.expenses);
```

❌ **Don't forget error handling in async actions**

❌ **Don't store derived state** (compute on the fly)
```typescript
// WRONG
totalExpenses: number // Stored

// RIGHT
getTotalExpenses: () => number // Computed
```

---

## 🎯 Real-World Examples

### Example: useExpenseStore Pattern

**See:** `src/state/useExpenseStore.ts`

**Key Patterns Used:**
1. **subscribeCoreData** - Setup 5 real-time listeners at once
2. **Optimistic updates** - All CRUD operations
3. **Balance recalculation** - After every expense change
4. **Firebase integration** - Through dataSyncService
5. **Error handling** - Revert on failure

**Signature Pattern:**
```typescript
export const useExpenseStore = create<ExpenseState>((set, get) => ({
  // State
  expenses: [],
  balances: [],
  loading: false,

  // Action with optimistic update
  addExpense: async (expense) => {
    const prevExpenses = get().expenses;
    
    // Optimistic
    set(state => ({
      expenses: [...state.expenses, expense],
      balances: calculateBalances([...state.expenses, expense])
    }));
    
    try {
      const id = await dataSyncService.createExpense(expense);
      set(state => ({
        expenses: state.expenses.map(e => e.id === expense.id ? { ...e, id } : e)
      }));
    } catch (error) {
      // Revert
      set({ expenses: prevExpenses });
      throw error;
    }
  },

  // Real-time subscription
  subscribeCoreData: (userId) => {
    const unsubs = [];
    
    unsubs.push(dataSyncService.onExpensesChange(userId, (data) => {
      set({ expenses: data });
    }));
    
    // ... more listeners
    
    return () => unsubs.forEach(u => u());
  }
}));
```

---

## 📖 Related Patterns

- **Real-time Sync:** [Sync Patterns](SYNC_PATTERNS.md)
- **Common Operations:** [Common Patterns](COMMON_PATTERNS.md)
- **Service Integration:** [Service Usage](../reference/SERVICE_USAGE.md)

---

**Last Updated:** October 13, 2025  
**Maintainer:** Development Team


