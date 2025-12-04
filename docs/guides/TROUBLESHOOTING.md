---
summary: |
  Troubleshooting guide for common issues in Finora. Solutions extracted
  from 16 archived bug fix reports and development experience.
audience: [Developers, QA]
status: authoritative
last_updated: 2025-10-13
related_docs:
  - /docs/archive/bugs/
  - /docs/guides/setup.md
  - /scripts/README.md
---

# 🔧 Troubleshooting Guide

**Common issues and solutions**

---

## 🚨 Quick Fixes

| Issue | Quick Fix | Details |
|-------|-----------|---------|
| Metro bundler errors | Run `/scripts/utilities/clear-cache.bat` | [See below](#metro-bundler-issues) |
| Module not found | Run `/scripts/utilities/fresh-install.bat` | [See below](#dependency-issues) |
| Text rendering error | Wrap strings in `<Text>` component | [See below](#text-component-errors) |
| Date issues | Use date-fns helpers, avoid new Date() in JSX | [See below](#date-handling-errors) |
| Firebase permission denied | Check firestore.rules and auth state | [See below](#firebase-errors) |
| Balance not updating | Check subscribeCoreData() called | [See below](#data-sync-issues) |
| Dark mode colors undefined | Use getSafeColor() utility | [See below](#theme-errors) |

---

## 🎯 Most Common Issues

### 1. Metro Bundler Issues

**Symptoms:**
```
Error: Unable to resolve module
Metro bundler crashed
Cached errors persisting
```

**Solutions:**

**Quick Fix:**
```bash
# Windows
scripts\utilities\clear-cache.bat

# macOS/Linux
rm -rf .expo
npx expo start --clear
```

**Deep Fix:**
```bash
# Complete cache clear
scripts\utilities\fresh-install.bat

# Or manually:
rm -rf node_modules
rm package-lock.json
npm install
rm -rf .expo
npx expo start --clear
```

**Prevention:**
- Clear cache after package.json changes
- Restart Metro after major code changes
- Don't edit files while Metro is building

---

### 2. Text Component Errors

**Symptom:**
```
Error: Text strings must be rendered within a <Text> component
```

**Cause:**
```tsx
// ❌ WRONG - String not in Text component
<View>
  {isPayer && " (paid)"}
</View>

// ❌ WRONG - Conditional string rendering
<View>
  {amount > 0 && "Positive"}
</View>
```

**Solution:**
```tsx
// ✅ CORRECT - Wrap in Text component
<View>
  {isPayer && <Text> (paid)</Text>}
</View>

// ✅ CORRECT - Conditional Text component
<View>
  {amount > 0 && <Text>Positive</Text>}
</View>

// ✅ CORRECT - Ternary with Text
<View>
  <Text>{isPayer ? " (paid)" : ""}</Text>
</View>
```

**Prevention:**
- Always wrap strings in `<Text>` component
- Use ESLint rule to catch this
- Code review for conditional rendering

**References:**
- Archived: `/docs/archive/bugs/TEXT_ERROR_COMPREHENSIVE_FIX.md`

---

### 3. Date Handling Errors

**Symptoms:**
```
Error: Invalid time value
Error: date.toDate is not a function
Error: Invalid Date
```

**Causes:**
1. Firestore Timestamp vs JavaScript Date mismatch
2. Invalid date strings
3. Timezone issues
4. date-fns version compatibility

**Solutions:**

**Firestore Timestamp Conversion:**
```typescript
// ❌ WRONG
const date = firestoreDoc.data().createdAt;
const formatted = format(date, 'PP'); // Error!

// ✅ CORRECT
const timestamp = firestoreDoc.data().createdAt;
const date = timestamp?.toDate?.() || timestamp || new Date();
const formatted = format(date, 'PP');
```

**Safe Date Utilities:**
```typescript
// Use built-in utilities from timestampUtils.ts
import { getSafeTimestamp, getSafeCreatedAt } from '../utils/timestampUtils';

// For Firestore writes
await setDoc(docRef, {
  createdAt: getSafeCreatedAt(),
  updatedAt: getSafeUpdatedAt()
});

// For reading
const date = getSafeTimestamp(firestoreTimestamp);
```

**date-fns Usage:**
```typescript
// ✅ CORRECT - Import from specific modules
import { format } from 'date-fns';
import { isValid } from 'date-fns';

// Always validate before formatting
if (isValid(date)) {
  const formatted = format(date, 'PP');
}
```

**Prevention:**
- Use `timestampUtils.ts` helpers
- Always validate dates before use
- Handle both Timestamp and Date types
- Test with various date formats

**References:**
- Archived: `/docs/archive/bugs/DATE_FNS_FIX_DOCUMENTATION.md`

---

### 4. Firebase Permission Denied

**Symptoms:**
```
Error: Permission denied (Firestore)
Error: Missing or insufficient permissions
Error: PERMISSION_DENIED
```

**Causes:**
1. User not authenticated
2. Security rules not allowing operation
3. Wrong user ID in query
4. Collection name mismatch

**Solutions:**

**Check Authentication:**
```typescript
import { getCurrentFirebaseUID } from '../utils/authUtils';

try {
  const uid = getCurrentFirebaseUID(); // Throws if not authenticated
  const data = await getData(uid);
} catch (error) {
  if (error.message.includes('not authenticated')) {
    // Redirect to login
    navigation.navigate('Login');
  }
}
```

**Verify Firestore Rules:**
```javascript
// firestore.rules
match /personalExpenses/{expenseId} {
  // ✅ Correct - checks userId
  allow read, write: if request.auth.uid == resource.data.userId;
  
  // ❌ Wrong - everyone can read/write
  allow read, write: if true;
}
```

**Common Rule Issues:**
```typescript
// Problem: Using wrong collection name
await getDoc(doc(db, "reliability_scores", userId)); // ✅ Has rules
await getDoc(doc(db, "reliabilityScores", userId));  // ❌ No rules!

// Solution: Match collection name exactly to firestore.rules
```

**Debug Steps:**
1. Check Firebase Auth: `auth.currentUser`
2. Log the UID being used
3. Check firestore.rules for collection
4. Test with Firebase Emulator
5. Check Firestore console for actual data

**References:**
- Setup: `/docs/guides/setup.md`
- Rules: `/firestore.rules` (root)

---

### 5. Data Sync Issues

**Symptoms:**
```
Data not loading
Balance not updating
Empty state persists
Real-time updates not working
```

**Causes:**
1. subscribeCoreData() not called
2. Listeners not setup
3. Wrong user ID
4. Firestore query errors

**Solutions:**

**Verify Subscription:**
```typescript
// In AppNavigator.tsx (lines 299-313)
React.useEffect(() => {
  if (isAuthenticated && currentUser?.id) {
    // This should be called automatically
    useExpenseStore.getState().subscribeCoreData(currentUser.id);
    useExpenseStore.getState().reconcileLocalData(currentUser.id);
  }
}, [isAuthenticated, currentUser?.id]);
```

**Check Listeners Active:**
```typescript
// Look for console logs:
console.log('✅ [subscribeCoreData] All 5 real-time listeners active');
console.log('🔔 [Expense Listener] Received X expenses');
```

**Manual Trigger (Debug):**
```typescript
// In component, force reload
useEffect(() => {
  if (currentUser?.id) {
    useExpenseStore.getState().subscribeCoreData(currentUser.id);
  }
}, [currentUser?.id]);
```

**Dual Query Verification:**
```typescript
// Expenses use dual query (paidBy + splitBetween)
// Check both queries returning data:
const expenses1 = await getDocs(query(where("paidBy", "==", userId)));
const expenses2 = await getDocs(query(where("splitBetween", "array-contains", userId)));
console.log('Paid by:', expenses1.size, 'Participant:', expenses2.size);
```

**References:**
- Pattern: `/docs/patterns/SYNC_PATTERNS.md#dual-query-pattern`
- Archived: `/docs/archive/bugs/CRITICAL_BUG_FIX_DATA_LOADING.md`

---

### 6. Balance Calculation Issues

**Symptoms:**
```
Balance shows $0 when expenses exist
Balance doesn't update after expense
Negative balance when should be positive
```

**Causes:**
1. Balance calculation not triggered
2. Wrong user ID in calculation
3. Draft expenses included
4. Currency conversion errors

**Solutions:**

**Force Recalculation:**
```typescript
// Manually trigger
useExpenseStore.getState().recalculateAllBalances();
```

**Check Balance Calculation:**
```typescript
// Enable debug logging
console.log('🔍 [getTotalOwed] User:', userId, 'Total:', totalOwed);
console.log('🔍 [getTotalOwing] User:', userId, 'Total:', totalOwing);
```

**Verify Expense Data:**
```typescript
// Check expenses loaded
const expenses = useExpenseStore.getState().expenses;
console.log('Expenses:', expenses.length);
console.log('Sample:', expenses.slice(0, 3));

// Check balances calculated
const balances = useExpenseStore.getState().balances;
console.log('Balances:', balances.length);
console.log('User balance:', balances.find(b => b.userId === currentUser.id));
```

**References:**
- Archived: `/docs/archive/bugs/DASHBOARD_BALANCE_MYSTERY_SOLVED.md`
- Code: `/src/utils/balanceCalculator.ts` (JSDoc documented)

---

### 7. Theme/Dark Mode Errors

**Symptoms:**
```
Error: Cannot read property 'undefined' of undefined
Colors showing as "#undefinedXX"
Dark mode not applying
```

**Causes:**
1. Theme colors accessed before ThemeProvider loaded
2. Hardcoded color strings
3. Color concatenation with undefined

**Solutions:**

**Use Safe Color Utility:**
```typescript
// ❌ WRONG - Can be undefined
backgroundColor: colors.primary

// ✅ CORRECT - Safe with fallback
import { getSafeColor } from '../context/ThemeContext';
backgroundColor: getSafeColor(colors.primary, '#60A5FA')
```

**Use Theme Hook:**
```typescript
import { useTheme } from '../context/ThemeContext';

const MyComponent = () => {
  const { colors, isDark } = useTheme();
  
  // colors is guaranteed to exist (fallback in hook)
  return <View style={{ backgroundColor: colors.card }} />;
};
```

**Check Theme Provider:**
```tsx
// Ensure components wrapped in ThemeProvider
<ThemeProvider>
  <YourApp />
</ThemeProvider>
```

**References:**
- Archived: `/docs/archive/bugs/DARK_MODE_FIXES.md`
- Code: `/src/context/ThemeContext.tsx`

---

### 8. Dependency Issues

**Symptoms:**
```
Module not found
Cannot find module '@react-native-community/slider'
Version conflicts
Peer dependency warnings
```

**Solutions:**

**Check Package Installed:**
```bash
# Verify in package.json
cat package.json | grep slider

# Should see:
"@react-native-community/slider": "^4.5.7"
```

**Fresh Install:**
```bash
scripts\utilities\fresh-install.bat

# Or manually:
rm -rf node_modules package-lock.json
npm install
```

**Specific Package Missing:**
```bash
# If a package is truly missing (rare):
npm install @react-native-community/slider

# Note: Don't do this without approval per project rules!
```

**Prevention:**
- Don't manually edit package.json without `npm install`
- Use npm commands for dependency changes
- Clear cache after dependency changes

---

## 🐛 Development Errors

### TypeScript Errors

**Symptom:** Red squiggly lines, type errors

**Solutions:**
```bash
# Type check without running
npm run type-check

# Or
npx tsc --noEmit
```

**Common TypeScript Issues:**
```typescript
// ❌ Using 'any'
const data: any = getData();

// ✅ Proper typing
const data: Expense = getData();

// ❌ Missing null check
const name = user.name; // Error if user undefined

// ✅ Safe access
const name = user?.name || 'Unknown';
```

### ESLint Errors

**Run linter:**
```bash
npm run lint

# Auto-fix
npm run lint:fix
```

---

## 🔥 Firebase Specific Issues

### Firebase Not Initialized

**Error:**
```
Firebase: No Firebase App '[DEFAULT]' has been created
```

**Solution:**
- Firebase initializes automatically (singleton pattern)
- Check `/src/lib/firebase.ts`
- Ensure import before use:
  ```typescript
  import { firestore, auth } from '../lib/firebase';
  ```

### Emulator Connection Issues

**Error:**
```
Could not reach Firestore emulator
```

**Solution:**
```bash
# Start emulators
firebase emulators:start

# Check emulator ports in firebase.json:
# - Auth: 9099
# - Firestore: 8080
# - Functions: 5001
# - Storage: 9199
```

---

## 📱 React Native Specific

### Expo Go Issues

**Can't scan QR code:**
- Ensure phone and computer on same network
- Try Tunnel mode: `npx expo start --tunnel`
- Use direct IP in Expo Go app

**App crashes on startup:**
- Check for syntax errors
- Clear cache: `scripts\utilities\clear-cache.bat`
- Check console for error details

### Platform-Specific Errors

**iOS Only:**
```bash
# Clear iOS build
rm -rf ios/build

# Reinstall pods (if using bare workflow)
cd ios
pod install
cd ..
```

**Android Only:**
```bash
# Clear Android build
rm -rf android/build
rm -rf android/app/build

# Clean gradle
cd android
./gradlew clean
cd ..
```

---

## 🔍 Debugging Techniques

### Enable Debug Logging

**Already in place:**
```typescript
// Look for console.log with emojis:
console.log('✅ Success:', data);
console.log('🔔 Update received:', items);
console.log('❌ Error:', error);
console.log('⚠️ Warning:', warning);
console.log('🔍 Debug:', debugInfo);
```

### React DevTools
```bash
# Install standalone React DevTools
npm install -g react-devtools

# Run
react-devtools

# Then reload app
```

### Firestore Debug

**Check data in console:**
1. Go to Firebase Console
2. Navigate to Firestore Database
3. Check collection and document structure
4. Verify data matches expected shape

**Test queries:**
```typescript
// Log query results
const snapshot = await getDocs(query);
console.log('Query results:', snapshot.size);
snapshot.forEach(doc => console.log(doc.id, doc.data()));
```

---

## 📚 Error Message Reference

### "Maximum update depth exceeded"

**Cause:** Infinite loop in useEffect or state updates

**Solution:**
```typescript
// ❌ WRONG - Causes infinite loop
useEffect(() => {
  setState(newValue);
}, [newValue]); // Dependency changes on every render!

// ✅ CORRECT - Stable dependency
useEffect(() => {
  setState(calculateValue());
}, [stableValue]);

// ✅ CORRECT - Run once
useEffect(() => {
  initializeApp();
}, []); // Empty deps
```

**References:**
- Archived: `/docs/archive/bugs/fix-maximum-depth-exceeded-error.md`

### "Cannot read property 'X' of undefined"

**Solutions:**
```typescript
// ✅ Optional chaining
const name = user?.profile?.name;

// ✅ Nullish coalescing
const currency = settings?.currency ?? 'USD';

// ✅ Early return
if (!user) return null;
const name = user.name;
```

---

## 🎯 Where to Get Help

### 1. Check Archived Bug Fixes
**Location:** `/docs/archive/bugs/`

**Most Useful:**
- `DASHBOARD_BALANCE_MYSTERY_SOLVED.md` - Balance debugging
- `DATE_FNS_FIX_DOCUMENTATION.md` - Date issues
- `TEXT_ERROR_COMPREHENSIVE_FIX.md` - Text component errors
- `DARK_MODE_FIXES.md` - Theme issues
- `METRO_FIX_REPORT.md` - Metro bundler

### 2. Check Documentation
- **Setup issues:** `/docs/guides/setup.md`
- **Service errors:** `/docs/reference/SERVICE_USAGE.md`
- **Pattern questions:** `/docs/patterns/COMMON_PATTERNS.md`

### 3. Check Source Code
- Well-commented with JSDoc
- Error handling in place
- Debug logging throughout

### 4. Ask the Team
- Create GitHub issue
- Ask in team chat
- Check existing issues first

---

## 🔧 Utility Scripts

**Available in `/scripts/utilities/`:**

| Script | Use Case |
|--------|----------|
| `clear-cache.bat` | Metro bundler issues |
| `fresh-install.bat` | Dependency problems |
| `build-functions.bat` | Before function deployment |

**See:** `/scripts/README.md` for details

---

## 📖 Related Documentation

- **Bug Fix Archive:** [/docs/archive/bugs/](../archive/bugs/)
- **Setup Guide:** [/docs/guides/setup.md](setup.md)
- **Service APIs:** [/docs/reference/SERVICE_USAGE.md](../reference/SERVICE_USAGE.md)
- **Utility Scripts:** [/scripts/README.md](../../scripts/README.md)

---

**Last Updated:** October 13, 2025  
**Maintainer:** Development Team  
**Status:** Living Document - Add issues as encountered


