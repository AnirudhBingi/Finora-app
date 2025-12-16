# Phase 0, Week 1: Offline Support Implementation

**Date:** 2025-01-24  
**Status:** Core Implementation Complete  
**Next Steps:** Integration with service layer

---

## ✅ What Was Implemented

### **1. Network Detection** ✅
**File:** `src/utils/networkStatus.ts`

**Features:**
- Singleton `NetworkStatusManager` class
- Monitors network connectivity using `@react-native-community/netinfo`
- Tracks `isConnected`, `isInternetReachable`, network type, and details
- Provides listener pattern for network status changes
- React hook `useNetworkStatus()` for components

**Usage:**
```typescript
import { networkStatusManager } from './utils/networkStatus';

// Check if online
const isOnline = await networkStatusManager.isOnline();

// Subscribe to changes
const unsubscribe = networkStatusManager.subscribe((status) => {
  console.log('Network status:', status.isConnected);
});
```

**React Hook:**
```tsx
import { useNetworkStatus } from './utils/networkStatus';

function MyComponent() {
  const { isOnline, status } = useNetworkStatus();
  
  if (!isOnline) {
    return <OfflineMessage />;
  }
  
  return <OnlineContent />;
}
```

---

### **2. Offline Queue** ✅
**File:** `src/utils/offlineQueue.ts`

**Features:**
- Singleton `OfflineQueue` class
- Queues write operations when offline
- Persists queue to AsyncStorage (survives app restarts)
- Automatically processes queue when network comes online
- Max queue size: 100 operations
- Max retries per operation: 3
- Removes operations after max retries exceeded

**Queue Operations:**
- `enqueue(type, collection, data, documentId?)` - Add operation to queue
- `processQueue()` - Process all queued operations
- `getQueue()` - Get current queue
- `getQueueSize()` - Get queue size
- `clearQueue()` - Clear all operations
- `removeOperation(id)` - Remove specific operation
- `onSync(listener)` - Subscribe to sync events

**Limitation:**
- `executeOperation()` is a placeholder - needs integration with service layer
- Currently throws error indicating implementation needed

---

### **3. Offline Queue Helper** ✅
**File:** `src/utils/offlineQueueHelper.ts`

**Purpose:** Provides simplified API for stores to use offline queue

**Functions:**
- `executeWithOfflineQueue(operation)` - Execute operation with offline support
- `isOnline()` - Check if online
- `getQueueSize()` - Get queue size
- `getQueuedOperations()` - Get queued operations
- `onQueueSync(listener)` - Subscribe to sync events

**Usage Example:**
```typescript
import { executeWithOfflineQueue } from './utils/offlineQueueHelper';

await executeWithOfflineQueue({
  type: 'create',
  collection: 'expenses',
  data: expenseData,
  execute: async () => {
    await expenseService.create(expenseData);
  },
});
```

**Note:** Current implementation has a limitation - functions can't be serialized, so the `execute` function can't be stored in the queue. This needs to be refactored to use a service registry pattern.

---

### **4. Offline Indicator Component** ✅
**File:** `src/components/OfflineIndicator.tsx`

**Features:**
- Displays banner when offline
- Uses `useNetworkStatus()` hook
- Shows "No internet connection" message
- Integrated into `App.tsx` (lazy loaded)

**Integration:**
- Added to `App.tsx` after `NavigationContainer`
- Lazy loaded to reduce initial bundle size

---

## ⚠️ What Still Needs Work

### **1. Service Layer Integration** ❌
**Priority:** High

**What's needed:**
- Refactor `offlineQueue.executeOperation()` to work with actual services
- Create service registry to map collections to services
- Update stores to use `executeWithOfflineQueue()` helper

**Current Issue:**
- `executeOperation()` throws error - needs actual implementation
- Functions can't be serialized, so need service registry pattern

**Proposed Solution:**
```typescript
// Service registry
const serviceRegistry = {
  expenses: expenseService,
  groups: groupService,
  // ...
};

// In executeOperation:
const service = serviceRegistry[operation.collection];
switch (operation.type) {
  case 'create':
    await service.create(operation.data);
    break;
  case 'update':
    await service.update(operation.documentId!, operation.data);
    break;
  case 'delete':
    await service.delete(operation.documentId!);
    break;
}
```

---

### **2. Store Integration** ❌
**Priority:** High

**Stores to update:**
- `useSharedExpenseStore` - wrap create/update/delete operations
- `usePersonalFinanceStore` - wrap create/update/delete operations
- `useGroupStore` - wrap create/update/delete operations
- `useChoreStore` - wrap create/update/delete operations
- `useFriendsStore` - wrap create/update/delete operations

**Example Integration:**
```typescript
// In useSharedExpenseStore
addExpense: async (expense) => {
  await executeWithOfflineQueue({
    type: 'create',
    collection: 'expenses',
    data: expense,
    execute: async () => {
      const service = await getBillchopService();
      await service.expenses.create(expense);
    },
  });
},
```

---

### **3. Testing** ❌
**Priority:** Medium

**What's needed:**
- Test network detection (online/offline transitions)
- Test offline queue (queue operations, sync when online)
- Test queue persistence (survive app restarts)
- Test queue size limits
- Test max retries
- Test offline indicator visibility

---

## 📝 Implementation Notes

1. **Network Status Manager:**
   - Initializes automatically on first access
   - Subscribes to NetInfo events
   - Notifies all listeners on status change

2. **Offline Queue:**
   - Initializes automatically on first access
   - Subscribes to network status changes
   - Processes queue automatically when online
   - Persists to AsyncStorage for reliability

3. **Offline Indicator:**
   - Lazy loaded to reduce initial bundle
   - Only renders when offline
   - Uses theme colors for consistency

---

## 🎯 Next Steps

1. **Implement Service Registry:**
   - Create service registry mapping collections to services
   - Update `executeOperation()` to use registry

2. **Integrate with Stores:**
   - Update all store CRUD operations to use `executeWithOfflineQueue()`
   - Test offline/online transitions

3. **Testing:**
   - Manual testing of offline scenarios
   - Test queue persistence
   - Test queue limits and retries

---

**Status:** Core infrastructure complete, needs service layer integration.

