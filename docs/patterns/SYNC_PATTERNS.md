---
summary: |
  Real-time synchronization patterns for Firebase integration.
  Covers optimistic updates, dual queries, listener management, and background sync.
audience: [Developers]
status: authoritative
last_updated: 2025-10-13
related_docs:
  - /docs/patterns/COMMON_PATTERNS.md
  - /docs/patterns/STATE_MANAGEMENT.md
  - /docs/reference/SERVICE_USAGE.md
---

# 🔄 Sync Patterns

**Real-time synchronization patterns for Firebase**

---

## 📋 Pattern Index

1. [Dual Query Pattern](#dual-query-pattern-expenses)
2. [Optimistic Update with Revert](#optimistic-update-with-revert)
3. [Real-time Listener Lifecycle](#real-time-listener-lifecycle)
4. [Multi-Listener Management](#multi-listener-management)
5. [Background Sync Queue](#background-sync-queue)
6. [Conflict Resolution](#conflict-resolution)

---

## 🔀 Dual Query Pattern (Expenses)

**Intent:** Fetch all expenses where user is involved (as payer OR participant)

**Problem:**
- Firestore can't query both `where("paidBy")` and `where("splitBetween", "array-contains")` in one query
- Need to get expenses where user paid OR where user is participant

**Solution: Run two queries and merge results**

**Implementation:**
```typescript
// src/services/dataSyncService.ts (lines 1187-1256)
async getExpenses(userId: string): Promise<Expense[]> {
  const expensesRef = collection(db, "expenses");
  
  // Query 1: Where user is payer
  const paidByQuery = query(
    expensesRef,
    where("paidBy", "==", userId),
    orderBy("createdAt", "desc")
  );
  
  // Query 2: Where user is participant
  const participantQuery = query(
    expensesRef,
    where("splitBetween", "array-contains", userId),
    orderBy("createdAt", "desc")
  );
  
  // Execute both in parallel
  const [paidBySnapshot, participantSnapshot] = await Promise.all([
    getDocs(paidByQuery),
    getDocs(participantQuery)
  ]);
  
  // Merge and deduplicate by document ID
  const expenseMap = new Map<string, Expense>();
  
  paidBySnapshot.forEach((doc) => {
    expenseMap.set(doc.id, { id: doc.id, ...doc.data() });
  });
  
  participantSnapshot.forEach((doc) => {
    if (!expenseMap.has(doc.id)) {
      expenseMap.set(doc.id, { id: doc.id, ...doc.data() });
    }
  });
  
  // Convert to array and sort
  const expenses = Array.from(expenseMap.values());
  expenses.sort((a, b) => b.createdAt - a.createdAt);
  
  return expenses;
}
```

**Real-time Version:**
```typescript
// src/services/dataSyncService.ts (lines 1540-1640)
onExpensesChange(userId: string, callback: (expenses: Expense[]) => void): () => void {
  const expenseMap = new Map<string, Expense>();
  
  const sendUpdates = () => {
    const expenses = Array.from(expenseMap.values());
    expenses.sort((a, b) => b.createdAt - a.createdAt);
    callback(expenses);
  };
  
  // Listener 1: paidBy
  const unsub1 = onSnapshot(paidByQuery, (snapshot) => {
    snapshot.docChanges().forEach((change) => {
      if (change.type === 'added' || change.type === 'modified') {
        expenseMap.set(change.doc.id, { id: change.doc.id, ...change.doc.data() });
      } else if (change.type === 'removed') {
        expenseMap.delete(change.doc.id);
      }
    });
    sendUpdates();
  });
  
  // Listener 2: splitBetween
  const unsub2 = onSnapshot(participantQuery, (snapshot) => {
    snapshot.docChanges().forEach((change) => {
      if (change.type === 'added' || change.type === 'modified') {
        if (!expenseMap.has(change.doc.id)) {
          expenseMap.set(change.doc.id, { id: change.doc.id, ...change.doc.data() });
        }
      } else if (change.type === 'removed') {
        expenseMap.delete(change.doc.id);
      }
    });
    sendUpdates();
  });
  
  // Return combined unsubscribe
  return () => {
    unsub1();
    unsub2();
  };
}
```

**When to Use:**
- Any query where user appears in different fields
- Need complete dataset across multiple conditions

**Constraints:**
- Both queries must use same orderBy for consistency
- Deduplication is critical
- Slightly higher Firestore read costs (2 queries)

---

## ⚡ Optimistic Update with Revert

**Intent:** Update UI immediately, sync to backend, revert if fails

**Pattern:**
```typescript
updateItem: async (itemId: string, updates: Partial<Item>) => {
  // STEP 1: Save previous state for rollback
  const prevItems = get().items;
  const prevRelatedData = get().relatedData; // If needed
  
  // STEP 2: Optimistic update (UI updates immediately)
  set(state => ({
    items: state.items.map(item => 
      item.id === itemId ? { ...item, ...updates } : item
    ),
    loading: true
  }));
  
  try {
    // STEP 3: Sync to backend
    await dataSyncService.updateItem(itemId, updates);
    
    // STEP 4: Success - just clear loading
    set({ loading: false });
    
  } catch (error) {
    // STEP 5: Revert to previous state
    set({
      items: prevItems,
      relatedData: prevRelatedData,
      loading: false
    });
    
    console.error('❌ Update failed:', error);
    throw error; // Let UI handle
  }
}
```

**Checklist:**
- [ ] Save ALL affected state before update
- [ ] Update UI optimistically
- [ ] Try backend sync
- [ ] Revert EVERYTHING on error
- [ ] Re-throw error for UI handling

---

## 🎧 Real-time Listener Lifecycle

**Intent:** Setup Firebase listener with proper cleanup

**Full Pattern:**
```typescript
// In Zustand store or component
import { useEffect } from 'react';
import dataSyncService from '../services/dataSyncService';

// In component
useEffect(() => {
  if (!userId) return;
  
  console.log('📡 Setting up listener for:', userId);
  
  // Setup listener
  const unsubscribe = dataSyncService.onExpensesChange(
    userId,
    (expenses) => {
      console.log('🔔 Received update:', expenses.length);
      setExpenses(expenses);
    }
  );
  
  // Cleanup on unmount or dependency change
  return () => {
    console.log('🔌 Cleaning up listener');
    unsubscribe();
  };
}, [userId]);
```

**In Zustand Store:**
```typescript
export const useMyStore = create<MyState>((set, get) => ({
  data: [],
  activeListeners: [] as Array<() => void>,

  subscribeToData: (userId: string) => {
    // Clear existing listeners first
    get().unsubscribe();
    
    const newListeners: Array<() => void> = [];
    
    // Setup listener
    const unsub = service.onDataChange(userId, (data) => {
      set({ data });
    });
    
    newListeners.push(unsub);
    set({ activeListeners: newListeners });
  },
  
  unsubscribe: () => {
    get().activeListeners.forEach(unsub => unsub());
    set({ activeListeners: [] });
  }
}));

// Usage in app
useEffect(() => {
  if (userId) {
    useMyStore.getState().subscribeToData(userId);
  }
  
  return () => {
    useMyStore.getState().unsubscribe();
  };
}, [userId]);
```

---

## 📦 Multi-Listener Management

**Intent:** Manage multiple Firebase listeners as a group

**Pattern from useExpenseStore:**
```typescript
// Global array to store unsubscribe functions
let coreUnsubs: Array<() => void> = [];

subscribeCoreData: (userId: string) => {
  // 1. Clear existing subscriptions
  coreUnsubs.forEach(unsub => unsub());
  coreUnsubs = [];
  
  // 2. Setup multiple listeners
  const unsub1 = dataSyncService.onExpensesChange(userId, setExpenses);
  const unsub2 = dataSyncService.onPersonalExpensesChange(userId, setPersonal);
  const unsub3 = dataSyncService.onBudgetsChange(userId, setBudgets);
  const unsub4 = dataSyncService.onGoalsChange(userId, setGoals);
  const unsub5 = dataSyncService.onSettlementsChange(userId, setSettlements);
  
  // 3. Store all unsubscribe functions
  coreUnsubs = [unsub1, unsub2, unsub3, unsub4, unsub5];
  
  console.log('✅ All 5 listeners active');
},

unsubscribeCoreData: () => {
  // 4. Cleanup all listeners
  coreUnsubs.forEach(unsub => unsub());
  coreUnsubs = [];
  console.log('🔌 All listeners cleaned up');
}
```

**Usage:**
```typescript
// Setup on login
useEffect(() => {
  if (userId) {
    useExpenseStore.getState().subscribeCoreData(userId);
  }
  
  return () => {
    useExpenseStore.getState().unsubscribeCoreData();
  };
}, [userId]);
```

---

## 🌐 Background Sync Queue

**Intent:** Queue operations when offline, sync when connection restored

**Pattern:**
```typescript
import { OfflineService } from '../services/OfflineService';
import { useNetInfo } from '@react-native-community/netinfo';

const createExpenseWithOfflineSupport = async (expense: Expense) => {
  const isOnline = await OfflineService.isOnline();
  
  if (isOnline) {
    // Direct sync
    await dataSyncService.createExpense(expense);
  } else {
    // Queue for later
    await OfflineService.queueAction({
      type: 'create_expense',
      data: expense,
      timestamp: new Date()
    });
    
    // Still update local state
    useExpenseStore.getState().addExpense(expense);
    
    showMessage('Saved locally - will sync when online');
  }
};

// Process queue when online
useEffect(() => {
  const unsubscribe = NetInfo.addEventListener(state => {
    if (state.isConnected) {
      OfflineService.processQueue().then(() => {
        console.log('✅ Offline queue processed');
      });
    }
  });
  
  return unsubscribe;
}, []);
```

---

## ⚔️ Conflict Resolution

**Intent:** Handle conflicts when multiple clients update same data

**Pattern:**
```typescript
updateExpense: async (expenseId: string, updates: Partial<Expense>) => {
  try {
    // 1. Get latest version from server
    const latest = await dataSyncService.getExpenseById(expenseId);
    
    if (!latest) {
      throw new Error('Expense not found');
    }
    
    // 2. Check if local version is outdated
    if (latest.updatedAt > localExpense.updatedAt) {
      // Conflict detected!
      const shouldOverwrite = await Alert.confirm(
        'This expense was updated by someone else. Overwrite their changes?'
      );
      
      if (!shouldOverwrite) {
        // Merge changes instead
        const merged = mergeUpdates(latest, updates);
        await dataSyncService.updateExpense(expenseId, merged);
      }
    }
    
    // 3. Proceed with update
    await dataSyncService.updateExpense(expenseId, {
      ...updates,
      updatedAt: new Date()
    });
    
  } catch (error) {
    console.error('❌ Update conflict:', error);
    throw error;
  }
}
```

**Simpler Approach (Last Write Wins):**
```typescript
// Just always update (Firestore serverTimestamp wins)
await updateDoc(docRef, {
  ...updates,
  updatedAt: serverTimestamp() // Server decides timestamp
});
```

---

## 🎯 Best Practices

### Listener Management
✅ Always cleanup listeners on unmount  
✅ Use dependency arrays to re-subscribe when needed  
✅ Batch listener setups together  
✅ Log listener lifecycle for debugging

### Optimistic Updates
✅ Save previous state before updating  
✅ Update UI immediately  
✅ Revert on error  
✅ Re-throw errors for UI handling

### Data Freshness
✅ Use real-time listeners for live data  
✅ Load initial data before setting up listeners  
✅ Handle listener errors gracefully  
✅ Implement pull-to-refresh for manual updates

### Performance
✅ Limit query results (use limit clause)  
✅ Use orderBy for consistent sorting  
✅ Deduplicate merged query results  
✅ Debounce rapid updates if needed

---

## 📖 Related Documentation

- **Service APIs:** [Service Usage](../reference/SERVICE_USAGE.md#dataSyncService)
- **State Management:** [State Patterns](STATE_MANAGEMENT.md)
- **Common Patterns:** [Common Patterns](COMMON_PATTERNS.md)

---

**Last Updated:** October 13, 2025  
**Maintainer:** Development Team


