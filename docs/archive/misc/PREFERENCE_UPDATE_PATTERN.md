# 📚 STANDARD PREFERENCE UPDATE PATTERN

**Purpose:** Ensure ALL preference changes propagate correctly
**Audience:** Developers working on settings and preferences
**Last Updated:** 2025-10-10

---

## 🎯 THE PROBLEM WE SOLVED

### What Was Broken:
```typescript
// OLD PATTERN (BROKEN) ❌
onPreferenceUpdated={(value) => {
  setSettings({ field: value });  // Only local state
}}
```

**Result:**
- ✅ Firebase updated (by the modal/service)
- ❌ `currentUser.preferences` NOT updated
- ❌ Components reading from `currentUser` see stale data
- ❌ Requires app restart to see changes

---

## ✅ THE CORRECT PATTERN

### Step 1: Create Dedicated Update Method in useUserStore

```typescript
// src/state/useUserStore.ts

// 1. Add to interface:
updateUserPreferenceName: (value: ValueType) => void;

// 2. Implement in store:
updateUserPreferenceName: (value: ValueType) => {
  const currentUser = get().currentUser;
  if (!currentUser) return;
  
  console.log('🔄 Updating preference to:', value);
  
  // Update currentUser.preferences
  const updatedPreferences = { 
    ...(currentUser.preferences || {}), 
    preferenceName: value,
  };
  
  // ✅ ATOMIC UPDATE: Update ALL relevant places
  set((state) => ({
    // 1. Update currentUser
    currentUser: { 
      ...state.currentUser!, 
      preferences: updatedPreferences,
      topLevelField: value  // If preference also stored at top level
    },
    // 2. Update settings
    settings: {
      ...state.settings,
      preferenceName: value
    },
    // 3. Update users array
    users: state.users.map((user) =>
      user.id === currentUser.id ? { 
        ...user, 
        preferences: updatedPreferences,
        topLevelField: value
      } : user
    ),
  }));
  
  console.log('✅ Preference updated - all fields synchronized');
  
  // ✅ SYNC TO FIREBASE
  dataSyncService.updateUserPreferenceName(currentUser.id, value).catch((error) => {
    console.error('Failed to sync to Firebase:', error);
  });
},
```

### Step 2: Use Update Method in UI Component

```typescript
// src/screens/SettingsScreen.tsx

// 1. Import from useUserStore
const { updateUserPreferenceName } = useUserStore();

// 2. Use in callback
<PreferenceModal
  onPreferenceUpdated={(value) => {
    updateUserPreferenceName(value);  // ✅ One call does everything
    setShowModal(false);
  }}
/>
```

### Step 3: Ensure dataSyncService Updates All Fields

```typescript
// src/services/dataSyncService.ts

async updateUserPreferenceName(userId: string, value: ValueType): Promise<void> {
  try {
    console.log('🔄 Updating preference in Firebase:', userId, value);
    
    const userRef = doc(db, "users", userId);
    await updateDoc(userRef, {
      'preferences.preferenceName': value,  // ✅ Nested path
      'topLevelField': value,               // ✅ Top-level if needed
      updatedAt: serverTimestamp(),
    });
    
    console.log('✅ Preference updated in Firebase');
  } catch (error) {
    console.error('❌ Failed to update preference:', error);
    throw error;
  }
}
```

---

## 📋 IMPLEMENTED EXAMPLES

### ✅ Example 1: Currency (FIXED)

**useUserStore.ts:**
```typescript
updateUserCurrency: (currency: string) => {
  const currentUser = get().currentUser;
  if (currentUser) {
    set((state) => ({
      currentUser: { 
        ...state.currentUser!, 
        preferences: { ...state.currentUser!.preferences, currency },
        preferredCurrency: currency
      },
      settings: {
        ...state.settings,
        currency: currency,
        primaryCurrency: currency
      }
    }));
    
    dataSyncService.updateUserCurrency(currentUser.id, currency);
  }
}
```

**SettingsScreen.tsx:**
```typescript
const { updateUserCurrency } = useUserStore();

onCurrencyUpdated={(currency) => {
  updateUserCurrency(currency);  // ✅
}}
```

---

### ✅ Example 2: Language (FIXED)

**useUserStore.ts:**
```typescript
updateUserLanguage: (language: string) => {
  const currentUser = get().currentUser;
  if (currentUser) {
    set((state) => ({
      currentUser: { 
        ...state.currentUser!, 
        preferences: { ...state.currentUser!.preferences, language }
      },
      settings: {
        ...state.settings,
        language: language
      }
    }));
    
    dataSyncService.updateUserPreferences(currentUser.id, { language });
  }
}
```

**SettingsScreen.tsx:**
```typescript
const { updateUserLanguage } = useUserStore();

onLanguageUpdated={(language) => {
  updateUserLanguage(language);  // ✅
}}
```

---

## ✅ VERIFICATION CHECKLIST

For EVERY preference update, verify:

- [ ] **Local State** - settings.field updated
- [ ] **User Object** - currentUser.preferences.field updated
- [ ] **Top-level** - currentUser.field updated (if applicable)
- [ ] **Users Array** - users array synchronized
- [ ] **Firebase** - Firestore document updated
- [ ] **AsyncStorage** - Cached if needed
- [ ] **Re-renders** - Components using the preference re-render
- [ ] **Persistence** - Survives app restart
- [ ] **Cross-device** - Syncs to other devices

---

## 🧪 TESTING PATTERN

```typescript
// Test script for any preference:

1. Open Settings
2. Change preference
3. Check: Immediate UI update (should see change)
4. Navigate to another screen using that preference
5. Check: New screen shows updated value
6. Close app completely
7. Reopen app
8. Check: Preference persisted
9. Login on different device
10. Check: Preference synced
```

---

## 📊 ALL PREFERENCES STATUS

| Preference | Update Method | Local | currentUser | Firebase | Status |
|------------|--------------|-------|-------------|----------|--------|
| **Currency** | `updateUserCurrency()` | ✅ | ✅ | ✅ | **FIXED** |
| **Language** | `updateUserLanguage()` | ✅ | ✅ | ✅ | **FIXED** |
| **Theme** | `updateTheme()` | ✅ | ⚠️ | ✅ | **WORKS** (verify) |
| **Notifications** | `updateNotificationSettings()` | ✅ | ⚠️ | ✅ | **VERIFY** |
| **Privacy** | `updatePrivacySettings()` | ✅ | ⚠️ | ✅ | **VERIFY** |
| **Accessibility** | `updateAccessibilitySettings()` | ✅ | ⚠️ | ✅ | **VERIFY** |

---

## 🎓 BEST PRACTICES

### DO ✅
1. Create dedicated `updateUserX()` method for each preference
2. Update ALL relevant state fields atomically
3. Sync to Firebase in the same method
4. Add console logging for debugging
5. Handle errors gracefully
6. Use the update method in UI callbacks

### DON'T ❌
1. Only update `setSettings()` and assume it propagates
2. Update Firebase but forget local state
3. Update local state but forget Firebase
4. Create multiple update paths for same preference
5. Assume state will "just work" - always verify

---

## 🔍 HOW TO ADD NEW PREFERENCE

### Checklist:
1. [ ] Add field to User type (if in preferences)
2. [ ] Add field to UserState.settings type (if in settings)
3. [ ] Create `updateUserX()` method in useUserStore
4. [ ] Add corresponding dataSyncService method (if needed)
5. [ ] Update UI component to use update method
6. [ ] Test complete flow (UI → State → Firebase → Restart)
7. [ ] Document in this file

### Template:
```typescript
// 1. Add to useUserStore interface:
updateUserNewPref: (value: Type) => void;

// 2. Implement:
updateUserNewPref: (value: Type) => {
  const currentUser = get().currentUser;
  if (!currentUser) return;
  
  set((state) => ({
    currentUser: { 
      ...state.currentUser!, 
      preferences: { ...state.currentUser!.preferences, newPref: value }
    },
    settings: {
      ...state.settings,
      newPref: value
    }
  }));
  
  dataSyncService.updateUserPreferences(currentUser.id, { newPref: value });
}

// 3. Use in UI:
const { updateUserNewPref } = useUserStore();
onNewPrefUpdated={(value) => updateUserNewPref(value)}
```

---

## 🚀 BENEFITS OF THIS PATTERN

### For Users:
- ✅ **Instant Updates** - See changes immediately
- ✅ **Reliable** - Changes always persist
- ✅ **Consistent** - Works the same everywhere
- ✅ **No Confusion** - Preference change = Visible change

### For Developers:
- ✅ **Clear Pattern** - Easy to follow
- ✅ **Single Source** - One place to update
- ✅ **Testable** - Easy to verify
- ✅ **Maintainable** - Consistent across codebase

### For Business:
- ✅ **Fewer Bugs** - Standardized approach
- ✅ **Faster Development** - Copy/paste pattern
- ✅ **Better UX** - Settings that actually work
- ✅ **Higher Retention** - Frustrated users = Lost users

---

## 📝 QUICK REFERENCE

### Updating Preference Checklist:
```
✅ Import update method from useUserStore
✅ Call update method (not just setSettings)
✅ Method updates currentUser
✅ Method updates settings
✅ Method syncs to Firebase
✅ Test that change is visible immediately
✅ Test that change persists after restart
```

### Common Pitfalls:
```
❌ setSettings({ field: value })        // Only local, doesn't propagate
❌ settingsService.update()             // Only Firebase, doesn't update state
❌ Updating one but not the other       // Causes inconsistency
✅ updateUserField(value)               // ✅ CORRECT - Updates everything
```

---

**REMEMBER:** When in doubt, use the dedicated `updateUserX()` method!

---

*Last Updated: 2025-10-10*
*Maintained by: Development Team*
*Pattern Author: PhD-level App Developer*

