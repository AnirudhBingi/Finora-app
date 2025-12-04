# 🔄 RENAME: Split → Billchop - Execution Plan

**Date:** October 17, 2025  
**Purpose:** Rebrand "Split" to "Billchop" throughout codebase for clarity  
**Risk Level:** 🔴 HIGH (Many import/export changes)  
**Approach:** Systematic, tested, incremental

---

## 📋 AUDIT RESULTS

### Files to Rename

#### Screens
1. `SplitBillScreen.tsx` → `BillchopCreateScreen.tsx`
   - Main screen for creating/editing bill splits
   - 1,795 lines
   - Imported by: Multiple navigation files

#### Components  
2. `ItemBasedSplitSelector.tsx` → `ItemBasedBillchopSelector.tsx`
3. `AISplitBillModal.tsx` → `AIBillchopModal.tsx`

#### Services
4. `splitTemplateService.ts` → `billchopTemplateService.ts`

#### Types & Interfaces
- `SplitBillScreenNavigationProp` → `BillchopCreateScreenNavigationProp`
- `SplitTemplate` → `BillchopTemplate`

### Navigation Changes

#### Bottom Tab Navigator
```typescript
// Current
case "Split":
  iconName = focused ? "git-branch" : "git-branch-outline";

// After
case "Billchop":
  iconName = focused ? "git-branch" : "git-branch-outline";
```

#### Route Names
```typescript
// src/types/navigation.ts
Split: undefined;
SplitBill: { editExpense?: Expense };

// After
Billchop: undefined;
BillchopCreate: { editExpense?: Expense };
```

### Import Statement Updates

**Files importing SplitBillScreen:**
- `src/navigation/AppNavigator.tsx`
- `src/screens/ExpensesScreen.tsx`
- `src/screens/DashboardScreen.tsx`
- Plus 10+ other files

---

## 🎯 EXECUTION STRATEGY

### Phase 1: Create New Files (Parallel Existence)
✅ **Why:** Allows testing without breaking existing code

1. Create `BillchopCreateScreen.tsx` (copy of SplitBillScreen)
2. Create `AIBillchopModal.tsx` (copy of AISplitBillModal)
3. Create `ItemBasedBillchopSelector.tsx` (copy of ItemBasedSplitSelector)
4. Create `billchopTemplateService.ts` (copy of splitTemplateService)

**Safety:** Old files still work during transition

### Phase 2: Update Navigation
✅ **Why:** Central point, easy to verify

1. Update `src/types/navigation.ts`
   - Add new routes
   - Keep old routes temporarily
2. Update `src/navigation/AppNavigator.tsx`
   - Add new screen registrations
   - Update tab names
   - Update imports
3. Test navigation thoroughly

### Phase 3: Update All Imports
✅ **Why:** Systematic update of all references

1. Update all screens importing SplitBillScreen
2. Update all components using split services
3. Update all type references
4. Test each file after update

### Phase 4: Remove Old Files
✅ **Why:** Clean up only after everything works

1. Verify all imports updated
2. Search for any remaining "Split" references
3. Delete old files
4. Remove old routes from navigation

---

## 📝 DETAILED RENAMING MAP

### File Names

| Current File | New File | Location |
|-------------|----------|----------|
| `SplitBillScreen.tsx` | `BillchopCreateScreen.tsx` | `src/screens/` |
| `AISplitBillModal.tsx` | `AIBillchopModal.tsx` | `src/components/` |
| `ItemBasedSplitSelector.tsx` | `ItemBasedBillchopSelector.tsx` | `src/components/` |
| `splitTemplateService.ts` | `billchopTemplateService.ts` | `src/services/` |

### Component/Function Names

| Current Name | New Name | File |
|-------------|----------|------|
| `SplitBillScreen` | `BillchopCreateScreen` | Screen component |
| `SplitBillScreenNavigationProp` | `BillchopCreateScreenNavigationProp` | Type |
| `AISplitBillModal` | `AIBillchopModal` | Component |
| `ItemBasedSplitSelector` | `ItemBasedBillchopSelector` | Component |
| `splitTemplateService` | `billchopTemplateService` | Service |
| `SplitTemplate` | `BillchopTemplate` | Interface |

### Route Names

| Current Route | New Route | Usage |
|--------------|-----------|-------|
| `Split` | `Billchop` | Bottom tab navigation |
| `SplitBill` | `BillchopCreate` | Screen route |
| `split` (strings) | `billchop` | UI text |

### Navigation Properties

```typescript
// Before
navigation.navigate('Split')
navigation.navigate('SplitBill', { editExpense })

// After
navigation.navigate('Billchop')
navigation.navigate('BillchopCreate', { editExpense })
```

---

## 🔍 FILES REQUIRING UPDATES

### High Priority (Navigation)
1. ✅ `src/types/navigation.ts` - Route definitions
2. ✅ `src/navigation/AppNavigator.tsx` - Route registrations
3. ✅ `src/navigation/AuthNavigator.tsx` - If applicable

### Medium Priority (Screens using navigation)
4. ✅ `src/screens/ExpensesScreen.tsx` - Multiple navigate calls
5. ✅ `src/screens/DashboardScreen.tsx` - Navigate to split
6. ✅ `src/screens/SettleUpScreen.tsx` - May reference split
7. ✅ `src/screens/GroupDetailScreen.tsx` - Add expense navigation
8. ✅ `src/screens/FriendDetailScreen.tsx` - Split bill action

### Lower Priority (Components)
9. ✅ `src/components/TemplateQuickAccess.tsx` - Uses split templates
10. ✅ `src/components/CompactPeoplePicker.tsx` - Context prop

### Services & State
11. ✅ `src/state/useExpenseStore.ts` - May have split-related state
12. ✅ `src/services/splitTemplateService.ts` - Full service rename

---

## ✅ VALIDATION CHECKLIST

### Before Starting
- [ ] Commit all current changes
- [ ] Create branch: `refactor/rename-split-to-billchop`
- [ ] Backup important files

### During Execution
- [ ] Each file rename: Check all imports
- [ ] Each navigation change: Test route
- [ ] Each type change: Check TypeScript errors
- [ ] After each phase: Run TypeScript compiler

### After Completion
- [ ] No TypeScript errors
- [ ] No broken imports
- [ ] Navigation works (all tabs)
- [ ] All screens load correctly
- [ ] Bottom tab shows "Billchop"
- [ ] Create expense flow works
- [ ] Edit expense flow works
- [ ] Templates still work
- [ ] No console errors

---

## 🚨 RISK MITIGATION

### Risk 1: Broken Imports
**Mitigation:** Update imports immediately after renaming file  
**Detection:** TypeScript compiler will show errors  
**Recovery:** Revert file rename if issues

### Risk 2: Navigation Breaks
**Mitigation:** Keep both old and new routes temporarily  
**Detection:** Navigation errors in console  
**Recovery:** Fallback to old route names

### Risk 3: State Management Issues
**Mitigation:** Update state keys carefully  
**Detection:** Data not loading  
**Recovery:** Restore old state keys

### Risk 4: Firebase/Storage Keys
**Mitigation:** Keep storage keys unchanged (only UI names)  
**Detection:** Data not persisting  
**Recovery:** Revert storage key changes

---

## 🎯 EXECUTION ORDER

### Step 1: Prepare
```bash
# Create backup branch
git checkout -b refactor/rename-split-to-billchop
git commit -am "Backup before rename"
```

### Step 2: Rename Files (in order)
1. Services first (least dependencies)
2. Components next
3. Screens last
4. Update imports after each rename

### Step 3: Update Navigation
1. Update route types
2. Update route registrations
3. Update tab navigator
4. Test navigation

### Step 4: Update All Navigation Calls
1. Search for `navigate('Split')`
2. Search for `navigate('SplitBill')`
3. Replace with new route names
4. Test each screen

### Step 5: Update UI Text
1. Search for "Split" in UI strings
2. Replace with "Billchop" where appropriate
3. Keep "split" in lowercase contexts (e.g., "split a bill")

### Step 6: Clean Up
1. Remove old files
2. Remove old routes (if kept for safety)
3. Final TypeScript check
4. Final test

---

## 📋 SEARCH PATTERNS

### Find All References
```bash
# Files with "Split" in name
find src -name "*Split*"

# Code with navigate('Split')
grep -r "navigate('Split" src/

# Code with navigate('SplitBill')
grep -r "navigate('SplitBill" src/

# Type references
grep -r "SplitBillScreen" src/

# Component imports
grep -r "from.*SplitBill" src/

# Service imports
grep -r "splitTemplateService" src/
```

---

## 🎨 UI TEXT CHANGES

### Keep as "split" (lowercase, action)
- "Split a bill"
- "split this expense"
- "split equally"
- "split between"
- "split method"

### Change to "Billchop" (brand/feature name)
- Tab label: "Split" → "Billchop"
- Screen title: "Split a Bill" → "Create Billchop"
- Feature references: "Split Bills" → "Billchop"
- Settings: "Split Settings" → "Billchop Settings"

---

## 📊 PROGRESS TRACKER

### Phase 1: Create New Files
- [ ] Create `BillchopCreateScreen.tsx`
- [ ] Create `AIBillchopModal.tsx`
- [ ] Create `ItemBasedBillchopSelector.tsx`
- [ ] Create `billchopTemplateService.ts`

### Phase 2: Update Navigation
- [ ] Update `navigation.ts` types
- [ ] Update `AppNavigator.tsx`
- [ ] Update bottom tab label
- [ ] Test navigation

### Phase 3: Update Imports (20+ files)
- [ ] `ExpensesScreen.tsx`
- [ ] `DashboardScreen.tsx`
- [ ] `SettleUpScreen.tsx`
- [ ] `GroupDetailScreen.tsx`
- [ ] `FriendDetailScreen.tsx`
- [ ] [List continues...]

### Phase 4: Clean Up
- [ ] Delete old files
- [ ] Remove old routes
- [ ] Final TypeScript check
- [ ] Full app test

---

## 🧪 TESTING PLAN

### Manual Testing
1. **Bottom Navigation**
   - [ ] "Billchop" tab visible
   - [ ] Tab icon correct
   - [ ] Tap navigates to correct screen

2. **Create Billchop**
   - [ ] "Add Expense" button works
   - [ ] Screen loads correctly
   - [ ] Form submission works
   - [ ] Success animation shows
   - [ ] Navigation back works

3. **Edit Billchop**
   - [ ] Edit from expense list
   - [ ] Pre-filled data correct
   - [ ] Update works
   - [ ] Navigation back works

4. **Templates**
   - [ ] Templates load
   - [ ] Apply template works
   - [ ] Save template works

5. **Quick Actions**
   - [ ] All navigation to billchop works
   - [ ] Context-aware actions work

### Automated Testing
```bash
# TypeScript compilation
npm run tsc

# Lint check
npm run lint

# Run tests (if any)
npm test
```

---

## 📄 COMMIT STRATEGY

### Commit 1: Create New Files
```
feat: create renamed billchop files

- Create BillchopCreateScreen.tsx (from SplitBillScreen)
- Create AIBillchopModal.tsx (from AISplitBillModal)
- Create ItemBasedBillchopSelector.tsx
- Create billchopTemplateService.ts

Files kept parallel for safe transition
```

### Commit 2: Update Navigation
```
refactor: update navigation to use billchop routes

- Update route types in navigation.ts
- Update AppNavigator with new routes
- Change bottom tab label to "Billchop"
- Keep old routes for compatibility
```

### Commit 3: Update All Imports
```
refactor: update all imports to billchop files

- Update 20+ files with new import paths
- Update navigation calls
- Update type references
- All navigation tested and working
```

### Commit 4: Clean Up
```
refactor: remove old split files and routes

- Delete SplitBillScreen.tsx
- Delete AISplitBillModal.tsx
- Delete splitTemplateService.ts
- Remove old routes from navigation
- Rename complete, all tests passing
```

---

**Status:** 📝 Plan Ready  
**Next:** Execute Phase 1 (Create new files)  
**Estimated Time:** 2-3 hours total

---

*This is a critical refactoring. Follow the plan carefully to avoid breaking the app.*

