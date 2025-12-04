# Pagination Implementation Guide

**Date:** 2025-01-24  
**Status:** Utilities Created, Pattern Documented  
**Next:** Integration into stores

---

## ✅ What's Complete

### **1. Pagination Utilities** ✅
**File:** `src/utils/paginationHelper.ts`

**Features:**
- `loadPaginatedData()` - Load paginated data from Firestore
- `createPaginationState()` - Create pagination state
- `resetPaginationState()` - Reset pagination
- `updatePaginationState()` - Update after load

### **2. Reference Implementation** ✅
**File:** `src/state/stores/useCommunityPostsStore.ts`

**Pattern:**
- Pagination state with `lastDoc` and `hasMore`
- `loadPosts({ loadMore })` method
- Cursor-based pagination using Firestore `lastDocSnapshot`
- Page size: 10 items per page

---

## ⚠️ What Needs Integration

### **Stores Using Real-Time Listeners:**
These stores currently load all data via real-time listeners. They need pagination for initial load:

1. **`useSharedExpenseStore`** - Expenses list
2. **`usePersonalFinanceStore`** - Personal expenses list
3. **`useGroupStore`** - Groups list
4. **`useChoreStore`** - Chores list
5. **`useFriendsStore`** - Friends list

---

## 📋 Implementation Pattern

### **Hybrid Approach: Paginated Initial Load + Real-Time Updates**

**Strategy:**
1. **Initial Load:** Use pagination (load first 20 items)
2. **Real-Time Updates:** Keep listeners for new/changed items
3. **Load More:** Add `loadMore()` method for infinite scroll

### **Step-by-Step Implementation:**

#### **1. Add Pagination State to Store**

```typescript
interface StoreState {
  items: Item[];
  pagination: {
    lastDoc: QueryDocumentSnapshot<DocumentData> | null;
    hasMore: boolean;
    isLoading: boolean;
  };
  // ... other state
}
```

#### **2. Add Load Method with Pagination**

```typescript
loadItems: async (options?: { loadMore?: boolean }) => {
  const { loadMore = false } = options || {};
  const { pagination, items } = get();
  
  set({ pagination: { ...pagination, isLoading: true } });
  
  try {
    const lastDoc = loadMore ? pagination.lastDoc : null;
    const result = await loadPaginatedData(
      (opts) => query(
        collection(firestore, 'items'),
        where('userId', '==', userId),
        orderBy('createdAt', 'desc')
      ),
      (doc) => mapItem(doc),
      { pageSize: 20, lastDoc }
    );
    
    const nextItems = loadMore 
      ? dedupeById([...items, ...result.items])
      : result.items;
    
    set({
      items: nextItems,
      pagination: {
        lastDoc: result.lastDoc,
        hasMore: result.hasMore,
        isLoading: false,
      },
    });
  } catch (error) {
    set({ pagination: { ...pagination, isLoading: false } });
    throw error;
  }
},
```

#### **3. Keep Real-Time Listener for Updates**

```typescript
subscribeToItems: (userId: string) => {
  // Real-time listener for new/changed items
  // These will be added to the paginated list
  return listenerManager.subscribe('items', (incomingItems) => {
    // Merge with existing items
    const merged = mergeItems(get().items, incomingItems);
    set({ items: merged });
  });
},
```

#### **4. Add Helper to Merge Items**

```typescript
function mergeItems(existing: Item[], incoming: Item[]): Item[] {
  const map = new Map(existing.map(item => [item.id, item]));
  incoming.forEach(item => {
    map.set(item.id, item);
  });
  return Array.from(map.values());
}
```

---

## 🎯 Priority Order for Implementation

1. **Expenses** (`useSharedExpenseStore`) - High priority (most data)
2. **Personal Expenses** (`usePersonalFinanceStore`) - High priority
3. **Groups** (`useGroupStore`) - Medium priority
4. **Chores** (`useChoreStore`) - Medium priority
5. **Friends** (`useFriendsStore`) - Low priority (usually small lists)

---

## 📝 Notes

- **Real-time listeners are still needed** for instant updates
- **Pagination prevents loading all data** on initial load
- **Hybrid approach** gives best of both worlds
- **Page size:** 20 items per page (adjustable per store)

---

## ✅ Completion Criteria

- [ ] Expenses store has pagination
- [ ] Personal expenses store has pagination
- [ ] Groups store has pagination
- [ ] Chores store has pagination
- [ ] Friends store has pagination
- [ ] All stores support infinite scroll
- [ ] All stores show loading indicators
- [ ] All stores handle end of list

---

**Status:** Utilities and pattern ready. Needs integration into stores.

