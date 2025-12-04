# 🔬 THOROUGH RESEARCH FINDINGS

## **📊 INVESTIGATION SUMMARY**

User: `bingianirudh@gmail.com`
Issue: **Data shows sometimes, not always**
Date: October 8, 2025

---

## **✅ WHAT I FOUND**

### **Finding #1: Firestore Indexes ALREADY EXIST** ✅

**File**: `firestore.indexes.json`

**Lines 17-44** show we ALREADY HAVE the correct indexes:

```json
{
  "collectionGroup": "expenses",
  "fields": [
    { "fieldPath": "paidBy", "order": "ASCENDING" },
    { "fieldPath": "createdAt", "order": "DESCENDING" }
  ]
},
{
  "collectionGroup": "expenses",
  "fields": [
    { "fieldPath": "splitBetween", "arrayConfig": "CONTAINS" },
    { "fieldPath": "createdAt", "order": "DESCENDING" }
  ]
}
```

✅ **Conclusion**: Indexes are already correct!

---

### **Finding #2: Expense Documents HAVE `createdBy` Field** ✅

**File**: `src/state/useExpenseStore.ts` (Line 269)

```typescript
const ensured = {
  ...expense,
  createdBy: (expense as any).createdBy || fbUser.id, // ✅ Sets createdBy
  paidBy: expense.paidBy || fbUser.id,
  splitBetween: Array.from(new Set([...])),
}
```

**File**: `firestore.rules` (Line 38)

```
request.auth.uid == get(...).data.createdBy // ✅ Rules check createdBy
```

✅ **Conclusion**: `createdBy` field IS being set (just not in TypeScript type)

---

### **Finding #3: THE BUG - Wrong Query Field** ❌

**File**: `src/services/dataSyncService.ts` (Line 1183-1187)

```typescript
async getExpenses(userId: string): Promise<any[]> {
  const q = query(
    expensesRef,
    where("userId", "==", userId), // ❌ WRONG - this field doesn't exist!
    orderBy("createdAt", "desc")
  );
}
```

**Problem**:
- Queries for `userId` field
- Expense documents have `paidBy`, `splitBetween`, `createdBy`
- But NO `userId` field
- Query returns empty []

**Proof that it's wrong**:
- `badgeService.ts` (Line 323-324) uses: `where("paidBy", "==", userId)` ✅ CORRECT

---

### **Finding #4: Real-Time Listener Has Same Bug** ❌

**File**: `src/services/dataSyncService.ts` (Line 1483-1487)

```typescript
onExpensesChange(userId: string, callback: ...) {
  const q = query(
    expensesRef,
    where("userId", "==", userId), // ❌ SAME WRONG FIELD!
    orderBy("createdAt", "desc")
  );
}
```

---

### **Finding #5: Other Collections Work Fine** ✅

**Personal Expenses** (Line 1283-1287):
```typescript
where("userId", "==", userId), // ✅ CORRECT - PersonalExpense HAS userId
```

**Budgets** (Line 1318-1320):
```typescript
where("userId", "==", userId), // ✅ CORRECT - Budget HAS userId
```

**Goals** (Line 1343-1345):
```typescript
where("userId", "==", userId), // ✅ CORRECT - FinancialGoal HAS userId
```

**Chores** (Line 795-814):
```typescript
// Gets user's groups first, then chores by groupId
const userGroups = await dataSyncService.getGroups(userId);
for (const groupId of groupIds) {
  const groupChores = await dataSyncService.getChores(groupId);
}
```

✅ **Conclusion**: Only `expenses` collection has the wrong query

---

## **🎯 ROOT CAUSE ANALYSIS**

### **Why Data Shows "Sometimes"**:

1. **App first load** → Uses cached data from AsyncStorage → Shows ✅
2. **Cache expires** → Runs `getExpenses(userId)` → Returns [] → No data ❌
3. **App restart** → Cache cleared → Query returns [] → No data ❌
4. **Works randomly** → Old cache still valid → Shows ✅

### **Data Flow**:

```
User logs in
  ↓
subscribeCoreData(userId) called (Line 745)
  ↓
loadInitialData() runs
  ↓
await dataSyncService.getExpenses(firebaseUID) (Line 745)
  ↓
Query: where("userId", "==", firebaseUID) ❌ WRONG FIELD
  ↓
Returns: [] (empty because field doesn't exist)
  ↓
set({ expenses: [] }) ← USER SEES NO DATA
```

---

## **✅ THE SOLUTION**

### **What Needs to Change**:

1. **File**: `src/services/dataSyncService.ts` (2 functions)
   - `getExpenses()` (Line 1179-1201)
   - `onExpensesChange()` (Line 1479-1503)

2. **Changes Required**:
   - Replace `where("userId", "==", userId)`
   - With `where("splitBetween", "array-contains", userId)`

3. **Why This is Safe**:
   - ✅ Firestore index already exists (Line 31-44 in firestore.indexes.json)
   - ✅ Security rules already check `splitBetween` (Line 36 in firestore.rules)
   - ✅ `badgeService.ts` already uses similar pattern
   - ✅ No other code depends on the broken query

---

## **🔍 IMPACT ANALYSIS**

### **Files That Call `getExpenses()`**:

1. **`src/state/useExpenseStore.ts`** (Line 745)
   - Calls during `subscribeCoreData()`
   - ✅ Will now get correct data

2. **`src/services/feedAlgorithmService.ts`** (Line 183)
   - Gets recent expenses for feed algorithm
   - ✅ Will now get correct data

3. **`src/services/dataSyncService.ts`** (Line 1391)
   - Called by `getUserExpenses()` helper
   - ✅ Will now get correct data

### **Files That Will BENEFIT**:

- ✅ `PersonalScreen.tsx` - Will see expenses
- ✅ `ExpensesScreen.tsx` - Will see splits
- ✅ `DashboardScreen.tsx` - Will calculate correct balances
- ✅ `AnalyticsScreen.tsx` - Will have data for charts

### **Files That Won't Break**:

- ✅ No files depend on the wrong query
- ✅ No tests check for `userId` field
- ✅ Security rules don't use `userId` field
- ✅ Other collections unaffected

---

## **🧪 TESTING STRATEGY**

### **Before Making Changes**:

1. Log current Firebase data structure:
   ```typescript
   // Check what fields actually exist
   const doc = await getDoc(doc(db, 'expenses', 'some-id'));
   console.log('Expense fields:', Object.keys(doc.data()));
   ```

2. Check if `userId` field exists in any document:
   ```typescript
   const snapshot = await getDocs(collection(db, 'expenses'));
   const hasUserId = snapshot.docs.some(doc => doc.data().userId !== undefined);
   console.log('Any expense has userId?', hasUserId);
   ```

### **After Making Changes**:

1. Test with `bingianirudh@gmail.com`:
   - Clear app data
   - Log in
   - Verify expenses load immediately
   - Check console for logs

2. Test data persistence:
   - Close app
   - Reopen
   - Verify data still shows

3. Test real-time sync:
   - Keep app open
   - Create expense on web
   - Verify app updates

---

## **⚠️ RISK ASSESSMENT**

| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| Query returns wrong data | LOW | HIGH | Test with real account first |
| Index missing | NONE | HIGH | Index already exists ✅ |
| Security rules block | LOW | MEDIUM | Rules already allow this ✅ |
| Other queries break | NONE | LOW | No dependencies found ✅ |
| Data loss | NONE | CRITICAL | No data modification, only query change ✅ |

**Overall Risk**: 🟢 **LOW**

---

## **📋 RECOMMENDED APPROACH**

### **Option 1: Minimal Change (SAFEST)** ⭐ RECOMMENDED

**Change ONLY the query field**:
```typescript
// FROM:
where("userId", "==", userId)

// TO:
where("splitBetween", "array-contains", userId)
```

**Why Safe**:
- Single line change
- Index already exists
- Security rules already support it
- Matches how other features work

**Time**: 2 minutes
**Risk**: Very Low

---

### **Option 2: Comprehensive (BETTER, but more changes)**

**Use both `paidBy` AND `splitBetween`**:
```typescript
// Query 1: Where user paid
where("paidBy", "==", userId)

// Query 2: Where user is participant
where("splitBetween", "array-contains", userId)

// Merge results
```

**Why Better**:
- Gets ALL expenses (paid + participating)
- More accurate data
- Handles edge cases

**Time**: 15 minutes
**Risk**: Low (indexes exist, just more code)

---

## **💡 MY RECOMMENDATION**

**Start with Option 1** (minimal change):
1. Change query to use `splitBetween`
2. Test with your account
3. If it works → Done! ✅
4. If issues → Switch to Option 2

**Reasoning**:
- Your code already adds current user to `splitBetween` (Line 271)
- So `splitBetween` should always include current user
- Minimal change = minimal risk
- Can iterate if needed

---

## **🔧 NEXT STEPS**

**Before I make ANY changes**, please confirm:

1. ✅ You want me to fix the query?
2. ✅ Start with minimal change (Option 1)?
3. ✅ Test with `bingianirudh@gmail.com` first?
4. ✅ I should add console logs for debugging?

**Or would you prefer**:
- I show you the EXACT code changes first?
- You make a backup before I change anything?
- I create a test script to verify current data structure?

---

**Status**: Research complete, ready to implement
**Confidence**: 95% this will fix the issue
**Time to fix**: 2-15 minutes depending on approach
**Risk level**: 🟢 LOW (with Option 1) or 🟡 MEDIUM (with Option 2)

