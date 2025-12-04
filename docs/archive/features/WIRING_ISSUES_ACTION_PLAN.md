# 🔧 WIRING ISSUES - ACTION PLAN
## **Quick Reference Guide for Fixing Navigation Issues**

**Date:** October 11, 2025  
**Priority:** Medium  
**Estimated Time:** 2-3 hours  
**Status:** Ready for Implementation

---

## 📋 ISSUES FOUND

### Issue #1: Unused Screens Not in Navigation

**8 screens exist but are NOT accessible via navigation:**

| # | Screen File | Purpose | Impact | Priority |
|---|------------|---------|--------|----------|
| 1 | `EditChoreScreen.tsx` | Edit existing chores | Medium | High |
| 2 | `ChatScreen.tsx` | One-on-one messaging | High | High |
| 3 | `OnboardingChecklistScreen.tsx` | Post-signup checklist | Medium | Medium |
| 4 | `TermsOfServiceScreen.tsx` | Legal terms & privacy | Low | Medium |
| 5 | `CreateListingScreen.tsx` | Create listings | Medium | Medium |
| 6 | `ExpenseHistoryScreen.tsx` | Historical expenses | Low | Low |
| 7 | `PaymentMethodsScreen.tsx` | Payment management | Low | Low |
| 8 | `ListingDetailScreen.tsx` | Generic listing view | Low | Low |

---

## 🔧 STEP-BY-STEP FIX

### Step 1: Update Navigation Types

**File:** `src/types/navigation.ts`

**Action:** Add missing route definitions

```typescript
export type RootStackParamList = {
  // ... existing routes ...
  
  // MISSING ROUTES - ADD THESE:
  EditChore: { choreId: string };
  Chat: { otherUserId: string; chatId?: string }; // Already defined but not wired!
  OnboardingChecklist: undefined;
  TermsOfService: undefined;
  CreateListing: { type: 'marketplace' | 'room' };
  ExpenseHistory: undefined;
  PaymentMethods: undefined;
  ListingDetail: { itemType: 'marketplace' | 'room'; itemId: string };
};
```

**Note:** `Chat` is already defined on line 64, but `ChatScreen` is not in the navigator!

### Step 2: Import Missing Screens

**File:** `src/navigation/AppNavigator.tsx`

**Action:** Add imports at the top

```typescript
// Add these imports with the other screen imports
import EditChoreScreen from "../screens/EditChoreScreen";
import ChatScreen from "../screens/ChatScreen";
import OnboardingChecklistScreen from "../screens/OnboardingChecklistScreen";
import TermsOfServiceScreen from "../screens/TermsOfServiceScreen";
import CreateListingScreen from "../screens/CreateListingScreen";
import ExpenseHistoryScreen from "../screens/ExpenseHistoryScreen";
import PaymentMethodsScreen from "../screens/PaymentMethodsScreen";
import ListingDetailScreen from "../screens/ListingDetailScreen";
```

### Step 3: Add Screen Routes

**File:** `src/navigation/AppNavigator.tsx`

**Action:** Add Screen components in the Stack.Navigator

```typescript
export default function AppNavigator() {
  // ... existing code ...
  
  return (
    <Stack.Navigator
      initialRouteName={isAuthenticated ? "MainTabs" : "UnifiedLogin"}
      screenOptions={{
        headerShown: false,
        presentation: "modal",
      }}
    >
      {/* ... existing screens ... */}
      
      {/* ADD THESE SCREENS: */}
      
      {/* Chore Management */}
      <Stack.Screen
        name="EditChore"
        component={EditChoreScreen}
        options={{
          headerShown: true,
          title: "Edit Chore",
          presentation: "modal",
        }}
      />
      
      {/* Communication */}
      <Stack.Screen
        name="Chat"
        component={ChatScreen}
        options={{
          headerShown: true,
          title: "Chat",
        }}
      />
      
      {/* Onboarding */}
      <Stack.Screen
        name="OnboardingChecklist"
        component={OnboardingChecklistScreen}
        options={{
          headerShown: false,
          presentation: "modal",
        }}
      />
      
      {/* Legal */}
      <Stack.Screen
        name="TermsOfService"
        component={TermsOfServiceScreen}
        options={{
          headerShown: true,
          title: "Terms of Service",
        }}
      />
      
      {/* Community */}
      <Stack.Screen
        name="CreateListing"
        component={CreateListingScreen}
        options={{
          headerShown: true,
          title: "Create Listing",
          presentation: "modal",
        }}
      />
      
      {/* Financial */}
      <Stack.Screen
        name="ExpenseHistory"
        component={ExpenseHistoryScreen}
        options={{
          headerShown: true,
          title: "Expense History",
        }}
      />
      
      {/* Settings */}
      <Stack.Screen
        name="PaymentMethods"
        component={PaymentMethodsScreen}
        options={{
          headerShown: true,
          title: "Payment Methods",
        }}
      />
      
      {/* Generic Detail View */}
      <Stack.Screen
        name="ListingDetail"
        component={ListingDetailScreen}
        options={{
          headerShown: true,
          title: "Listing Details",
        }}
      />
      
      {/* ... rest of existing screens ... */}
    </Stack.Navigator>
  );
}
```

### Step 4: Add Navigation Props Types (Optional)

**File:** `src/types/navigation.ts`

**Action:** Add typed navigation props for new screens

```typescript
// Add these screen-specific navigation props
export type EditChoreScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'EditChore'>;
export type ChatScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Chat'>;
export type OnboardingChecklistScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'OnboardingChecklist'>;
export type TermsOfServiceScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'TermsOfService'>;
export type CreateListingScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'CreateListing'>;
export type ExpenseHistoryScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'ExpenseHistory'>;
export type PaymentMethodsScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'PaymentMethods'>;
export type ListingDetailScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'ListingDetail'>;

// Add route prop types
export type EditChoreRouteProp = RouteProp<RootStackParamList, 'EditChore'>;
export type ChatRouteProp = RouteProp<RootStackParamList, 'Chat'>;
export type CreateListingRouteProp = RouteProp<RootStackParamList, 'CreateListing'>;
export type ListingDetailRouteProp = RouteProp<RootStackParamList, 'ListingDetail'>;
```

---

## 📍 WHERE TO NAVIGATE TO THESE SCREENS

### EditChore Screen

**Navigate From:**
- `ChoresScreen.tsx` - When user taps "Edit" on a chore
- `ChoreDetailView` - Edit button

**Example:**
```typescript
navigation.navigate('EditChore', { choreId: chore.id });
```

### Chat Screen

**Navigate From:**
- `FriendDetailScreen.tsx` - Message button
- `GroupDetailScreen.tsx` - Direct message to member
- `NotificationCenterScreen.tsx` - Chat notification
- `EnhancedCommunityScreen.tsx` - Message user

**Example:**
```typescript
navigation.navigate('Chat', { 
  otherUserId: friend.id, 
  chatId: existingChatId // optional
});
```

### OnboardingChecklist Screen

**Navigate From:**
- `WelcomeOnboardingScreen.tsx` - After initial onboarding
- `UnifiedLoginScreen.tsx` - After first signup
- `DashboardScreen.tsx` - "Complete Setup" banner

**Example:**
```typescript
navigation.navigate('OnboardingChecklist');
```

### TermsOfService Screen

**Navigate From:**
- `SettingsScreen.tsx` - Legal section
- `UnifiedLoginScreen.tsx` - Signup flow
- `HelpCenterScreen.tsx` - Help section

**Example:**
```typescript
navigation.navigate('TermsOfService');
```

### CreateListing Screen

**Navigate From:**
- `EnhancedCommunityScreen.tsx` - "Create Listing" button
- `MyListingsScreen.tsx` - Add new listing
- `DashboardScreen.tsx` - Quick action

**Example:**
```typescript
navigation.navigate('CreateListing', { 
  type: 'marketplace' // or 'room'
});
```

### ExpenseHistory Screen

**Navigate From:**
- `DashboardScreen.tsx` - "View History" link
- `AnalyticsScreen.tsx` - Drill-down to history
- `PersonalScreen.tsx` - History tab

**Example:**
```typescript
navigation.navigate('ExpenseHistory');
```

### PaymentMethods Screen

**Navigate From:**
- `SettingsScreen.tsx` - Payment settings
- `UserAccountScreen.tsx` - Account settings
- `SettleUpScreen.tsx` - Manage payment methods

**Example:**
```typescript
navigation.navigate('PaymentMethods');
```

### ListingDetail Screen

**Navigate From:**
- `SearchScreen.tsx` - Generic listing result
- `EnhancedCommunityScreen.tsx` - Listing tap (if not using specific detail screens)

**Example:**
```typescript
navigation.navigate('ListingDetail', { 
  itemType: 'marketplace', // or 'room'
  itemId: item.id
});
```

---

## ✅ VERIFICATION CHECKLIST

After implementing the changes, verify:

- [ ] TypeScript compilation succeeds (no type errors)
- [ ] All 8 screens are importable
- [ ] Navigation to each screen works
- [ ] Route parameters are correctly typed
- [ ] Back navigation works properly
- [ ] Modals dismiss correctly
- [ ] No console warnings about navigation
- [ ] Deep linking still works (if implemented)

---

## 🧪 TESTING SCRIPT

Run this test to verify all screens are accessible:

```typescript
// Add to src/__tests__/navigation.test.ts

describe('Navigation Wiring', () => {
  it('should have all screen routes defined', () => {
    const requiredRoutes = [
      'EditChore',
      'Chat',
      'OnboardingChecklist',
      'TermsOfService',
      'CreateListing',
      'ExpenseHistory',
      'PaymentMethods',
      'ListingDetail',
    ];
    
    // Test that each route is in RootStackParamList
    requiredRoutes.forEach(route => {
      expect(typeof RootStackParamList[route]).toBeDefined();
    });
  });
  
  it('should be able to navigate to all new screens', () => {
    // Integration test with React Navigation testing library
    // ... implementation ...
  });
});
```

---

## 🚀 IMPLEMENTATION TIMELINE

**Phase 1: Type Definitions (15 min)**
- Update `src/types/navigation.ts`
- Add RootStackParamList entries
- Commit: "Add missing navigation types"

**Phase 2: Import Screens (10 min)**
- Update `src/navigation/AppNavigator.tsx`
- Add screen imports
- Commit: "Import missing screens"

**Phase 3: Wire Routes (30 min)**
- Update `src/navigation/AppNavigator.tsx`
- Add Stack.Screen components
- Configure header options
- Commit: "Wire missing screens to navigation"

**Phase 4: Add Navigation Calls (45 min)**
- Update screens that should navigate to new routes
- Add navigation buttons/links
- Test navigation flow
- Commit: "Add navigation to missing screens"

**Phase 5: Testing (30 min)**
- Manual testing of each route
- Verify parameters pass correctly
- Test back navigation
- Fix any issues
- Commit: "Test and fix navigation issues"

**Total Time:** ~2 hours

---

## 📝 NOTES

### Important Considerations

1. **EditChoreScreen** - Currently chores are edited inline in `ChoresScreen.tsx`. Consider if a separate edit screen is needed or if the file can be removed.

2. **ChatScreen** - This is a major feature. If implementing, ensure Firebase Firestore is set up for real-time chat with:
   - `/chats/{chatId}` collection
   - `/chats/{chatId}/messages` subcollection
   - Proper security rules

3. **ListingDetailScreen** vs Specific Detail Screens - You already have:
   - `MarketplaceItemDetailScreen.tsx`
   - `RoomListingDetailScreen.tsx`
   
   Consider if `ListingDetailScreen.tsx` is redundant or serves a different purpose.

4. **ExpenseHistoryScreen** vs `AnalyticsScreen` - Check if functionality overlaps. May be able to remove one.

### Optional: Deprecate Unused Screens

If any of these screens are not needed, consider:

1. Move to `src/screens/_deprecated/` folder
2. Add comment: `// DEPRECATED: Not used, scheduled for removal`
3. Document in `CHANGELOG.md`
4. Remove in next major version

---

## 🎯 SUCCESS CRITERIA

Implementation is successful when:

1. ✅ All 8 screens are accessible via navigation
2. ✅ TypeScript shows no errors
3. ✅ Navigation parameters work correctly
4. ✅ User can navigate to and from each screen
5. ✅ No console warnings about navigation
6. ✅ Header configurations are appropriate
7. ✅ Modal presentations work correctly
8. ✅ Deep linking still functional (if applicable)

---

## 🔗 RELATED ISSUES

- [x] Firebase Integration ✅ Working
- [x] State Management ✅ Working
- [ ] Navigation Wiring ⚠️ This issue
- [x] Type Safety ✅ Working
- [ ] Testing Coverage 🔄 Needs improvement

---

**Action Required By:** Development Team  
**Estimated Completion:** 2-3 hours  
**Impact:** Medium (improves feature accessibility)  
**Dependencies:** None  
**Risk Level:** Low (straightforward implementation)

---

*Last Updated: October 11, 2025*  
*Status: Ready for Implementation*


