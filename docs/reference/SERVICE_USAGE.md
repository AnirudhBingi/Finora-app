---
summary: |
  Comprehensive guide for using all 80+ services in the application.
  Includes authentication, data sync, community, analytics, and utility services.
audience: [Developers]
status: authoritative
last_updated: 2025-10-13
related_docs:
  - /docs/patterns/COMMON_PATTERNS.md
  - /docs/patterns/SYNC_PATTERNS.md
  - /docs/architecture/COMPLETE_CODEBASE_ANALYSIS.md
---

# 📚 Service Usage Guide

**Comprehensive reference for all 80+ services in Finora**

---

## 📋 Service Categories

| Category | Count | Location |
|----------|-------|----------|
| **Authentication & User** | 6 | /src/services/*auth*, *user* |
| **Data Synchronization** | 8 | /src/services/data*, realtime* |
| **Financial Services** | 12 | /src/services/*budget*, *currency*, *analytics* |
| **Community Services** | 15 | /src/services/*community*, *marketplace*, *roommate* |
| **Notification Services** | 5 | /src/services/*notification*, *push* |
| **AI & Intelligence** | 8 | /src/services/AI*, *Coach*, *nlp*, *smart* |
| **Integration Services** | 10 | /src/services/*calendar*, *contact*, *location* |
| **Utility Services** | 20+ | /src/services/*Service*.ts |

---

## 🔐 Authentication Services

### authService

**Location:** `src/services/authService.ts`  
**Purpose:** Core authentication and user management  
**Dependencies:** Firebase Auth, AsyncStorage

#### When to Use
- User sign in/sign up
- Password reset
- Session management
- User profile updates

#### Key Methods

**Sign Up:**
```typescript
import { authService } from '../services/authService';

// Create new user account
const result = await authService.signUp(
  email: 'user@example.com',
  password: 'securePassword123',
  name: 'John Doe',
  userData: {
    preferredCurrency: 'USD',
    location: 'New York',
    useCase: 'roommate'
  }
);

if (result.success && result.user) {
  console.log('User created:', result.user.id);
  // User automatically signed in
} else {
  console.error('Signup failed:', result.error);
}
```

**Sign In:**
```typescript
const result = await authService.signIn(
  'user@example.com',
  'password123'
);

if (result.success && result.user) {
  // Navigate to app
  navigation.navigate('Dashboard');
}
```

**Sign Out:**
```typescript
await authService.signOut();
// User state cleared, navigate to login
```

**Update Profile:**
```typescript
await authService.updateUserProfile(userId, {
  name: 'New Name',
  profilePicture: 'https://...',
  location: 'San Francisco'
});
```

#### Error Handling
```typescript
try {
  const result = await authService.signIn(email, password);
  if (!result.success) {
    // Handle specific errors
    if (result.error?.includes('not found')) {
      showError('User not found');
    } else if (result.error?.includes('password')) {
      showError('Incorrect password');
    }
  }
} catch (error) {
  console.error('Auth error:', error);
  showError('Authentication failed');
}
```

#### Common Pitfalls
- ⚠️ Always check `result.success` before accessing `result.user`
- ⚠️ Handle both `result.error` and thrown exceptions
- ⚠️ Don't store passwords - use AsyncStorage only for encrypted tokens
- ⚠️ Call `signOut()` before user re-authentication

---

### biometricService

**Location:** `src/services/biometricService.ts`  
**Purpose:** Fingerprint/Face ID authentication  
**Dependencies:** Expo LocalAuthentication

#### When to Use
- Quick re-authentication
- Secure operations (payments, settings)
- Enhanced security option

#### Usage
```typescript
import { biometricService } from '../services/biometricService';

// Check availability
const isAvailable = await biometricService.isBiometricAvailable();

if (isAvailable) {
  // Enable biometric auth
  const result = await authService.enableBiometricAuthentication(userId);
  
  // Later, authenticate with biometric
  const authResult = await authService.authenticateWithBiometric(
    'Unlock to view sensitive data'
  );
  
  if (authResult.success) {
    // Proceed with operation
  }
}
```

---

## 🔄 Data Synchronization Services

### dataSyncService

**Location:** `src/services/dataSyncService.ts` (1800+ lines!)  
**Purpose:** Central Firebase synchronization service  
**Dependencies:** Firestore, firestoreSanitizer, timestampUtils

#### When to Use
- **All** Firestore operations
- CRUD for expenses, budgets, goals, groups
- Real-time listeners setup
- Data queries

#### Core Methods

**Create Operations:**
```typescript
import dataSyncService from '../services/dataSyncService';

// Create expense
const expenseId = await dataSyncService.createExpense({
  title: 'Dinner',
  amount: 50,
  currency: 'USD',
  paidBy: currentUser.id,
  splitBetween: [user1, user2, user3],
  category: 'food',
  date: new Date()
});

// Create personal expense
const personalId = await dataSyncService.createPersonalExpense({
  title: 'Salary',
  amount: 5000,
  currency: 'USD',
  type: 'income',
  category: 'salary',
  userId: currentUser.id,
  isHomeCountry: true,
  date: new Date()
});

// Create group
const groupId = await dataSyncService.createGroup({
  name: 'Apartment 4B',
  description: 'Roommates at 123 Main St',
  members: [user1, user2, user3],
  createdBy: currentUser.id,
  type: 'apartment'
});
```

**Read Operations:**
```typescript
// Get all expenses for user (dual query)
const expenses = await dataSyncService.getExpenses(userId);
// Returns expenses where user is paidBy OR in splitBetween

// Get personal expenses
const personalExpenses = await dataSyncService.getPersonalExpenses(userId);

// Get budgets
const budgets = await dataSyncService.getBudgets(userId);

// Get groups
const groups = await dataSyncService.getGroups(userId);
```

**Update Operations:**
```typescript
// Update expense
await dataSyncService.updateExpense(expenseId, {
  amount: 60, // Changed from 50
  description: 'Updated amount'
});

// Update budget
await dataSyncService.updateBudget(budgetId, {
  spent: 450,
  alertThreshold: 90
});
```

**Delete Operations:**
```typescript
await dataSyncService.deleteExpense(expenseId);
await dataSyncService.deletePersonalExpense(personalExpenseId);
await dataSyncService.deleteBudget(budgetId);
await dataSyncService.deleteGroup(groupId);
```

**Real-time Listeners:**
```typescript
// Listen to expense changes (DUAL QUERY SYSTEM)
const unsubscribe = dataSyncService.onExpensesChange(
  userId,
  (expenses) => {
    console.log('Expenses updated:', expenses.length);
    // Update your state
    setExpenses(expenses);
  }
);

// Important: Cleanup on unmount!
return () => unsubscribe();
```

**Other Real-time Listeners:**
```typescript
// Personal expenses
const unsub1 = dataSyncService.onPersonalExpensesChange(userId, callback);

// Budgets
const unsub2 = dataSyncService.onBudgetsChange(userId, callback);

// Financial goals
const unsub3 = dataSyncService.onFinancialGoalsChange(userId, callback);

// Settlements
const unsub4 = dataSyncService.onSettlementsChange(userId, callback);

// Always cleanup:
return () => {
  unsub1();
  unsub2();
  unsub3();
  unsub4();
};
```

#### Critical Pattern: Expense Dual Query
```typescript
/**
 * dataSyncService uses TWO queries for expenses:
 * 
 * Query 1: where("paidBy", "==", userId)
 *   - Gets expenses where user paid
 * 
 * Query 2: where("splitBetween", "array-contains", userId)
 *   - Gets expenses where user is participant
 * 
 * Results merged and deduplicated by document ID
 * Ensures user sees ALL relevant expenses
 */
```

#### Common Pitfalls
- ⚠️ **Always sanitize data** before Firestore write (built-in to methods)
- ⚠️ **Always cleanup listeners** on component unmount
- ⚠️ **Use serverTimestamp()** for createdAt/updatedAt (built-in to methods)
- ⚠️ **Handle permission errors** gracefully (try-catch)
- ⚠️ **Dual query for expenses** - Don't create custom single queries

---

### enhancedCurrencyService

**Location:** `src/services/EnhancedCurrencyService.ts`  
**Purpose:** Multi-currency conversion and balance aggregation  
**Dependencies:** None (uses exchange rate data)

#### When to Use
- Converting between currencies
- Calculating comprehensive balances
- Displaying amounts in user's preferred currency
- Aggregating multi-currency transactions

#### Key Methods

**Currency Conversion:**
```typescript
import { enhancedCurrencyService } from '../services/EnhancedCurrencyService';

// Convert amount from one currency to another
const convertedAmount = await enhancedCurrencyService.convert(
  100,           // amount
  'EUR',         // from currency
  'USD'          // to currency
);
// Returns: ~110 (depending on exchange rate)

// Get currency symbol
const symbol = enhancedCurrencyService.getCurrencySymbol('USD');
// Returns: '$'

// Format amount with currency
const formatted = enhancedCurrencyService.formatAmount(1234.56, 'USD');
// Returns: '$1,234.56'
```

**Comprehensive Balance:**
```typescript
// Calculate total balance across currencies
const balance = await enhancedCurrencyService.calculateComprehensiveBalance(
  personalExpenses,     // All personal expenses
  { owed: 150, owing: 80 },  // Split balances
  currentUser.id,
  'USD',               // Primary currency
  'INR'                // Home currency
);

// Returns:
{
  convertedTotal: 1234.56,    // Net balance in primary currency
  primaryCurrency: 'USD',
  breakdown: {
    local: { income: 5000, expenses: 3000, net: 2000 },
    home: { income: 100000, expenses: 50000, net: 50000, convertedToPrimary: 598 },
    split: { owed: 150, owing: 80, net: 70 }
  }
}
```

#### Common Pitfalls
- ⚠️ **Exchange rates** are not real-time (manual refresh)
- ⚠️ **Locked rates** on personal expenses preserve original conversion
- ⚠️ **Always handle errors** - conversion can fail
- ⚠️ **Round appropriately** - Use .toFixed(2) for display

---

## 👥 Community Services

### UnifiedCommunityService

**Location:** `src/services/UnifiedCommunityService.ts`  
**Purpose:** All community features (posts, marketplace, rooms, roommates)  
**Dependencies:** Firestore, Firebase Storage

#### When to Use
- Community posts CRUD
- Marketplace listings
- Room rental listings
- Roommate searches
- Reliability scores
- Leaderboards

#### Community Posts

**Create Post:**
```typescript
import { UnifiedCommunityService } from '../services/UnifiedCommunityService';

const postId = await UnifiedCommunityService.createPost({
  userId: currentUser.id,
  userName: currentUser.name,
  type: 'general',
  title: 'Looking for roommates',
  content: 'Need 2 roommates for apartment near campus',
  images: ['https://...'],
  isPublic: true,
  location: {
    city: 'New York',
    country: 'USA'
  }
});
```

**Get Posts:**
```typescript
// Get all public posts
const posts = await UnifiedCommunityService.getAllPosts(limit: 50);

// Get user's posts
const myPosts = await UnifiedCommunityService.getUserPosts(userId);

// Search posts
const results = await UnifiedCommunityService.searchPosts({
  query: 'roommate',
  type: 'roommate_search',
  location: 'New York'
});
```

**Like/Unlike Post:**
```typescript
await UnifiedCommunityService.likePost(postId, userId);
await UnifiedCommunityService.unlikePost(postId, userId);
```

#### Marketplace

**Create Listing:**
```typescript
const itemId = await UnifiedCommunityService.createMarketplaceItem({
  userId: currentUser.id,
  title: 'Used Desk',
  description: 'Solid wood desk in good condition',
  price: 150,
  currency: 'USD',
  category: 'furniture',
  condition: 'good',
  images: ['https://...'],
  pickupLocation: 'Brooklyn, NY'
});
```

**Search Items:**
```typescript
const items = await UnifiedCommunityService.getMarketplaceItems({
  category: 'furniture',
  maxPrice: 200,
  location: 'New York'
});
```

#### Reliability Scores

**Get Score:**
```typescript
// Get user's reliability score
const score = await UnifiedCommunityService.getReliabilityScore(userId);

// Returns:
{
  userId: string,
  score: 85,  // 0-100
  splitBillScore: 90,
  choreScore: 80,
  verificationScore: 85,
  splitBillMetrics: { ... },
  choreMetrics: { ... }
}
```

**Get Leaderboard:**
```typescript
// Get all reliability scores sorted by score
const allScores = await UnifiedCommunityService.getAllReliabilityScores();
// Returns: ReliabilityScore[] sorted descending

// User's rank
const userRank = allScores.findIndex(s => s.userId === userId) + 1;
```

**Subscribe to Score Updates:**
```typescript
const unsubscribe = UnifiedCommunityService.subscribeToReliabilityScore(
  userId,
  (score) => {
    console.log('Score updated:', score.score);
    updateUIWithNewScore(score);
  }
);

// Cleanup
return () => unsubscribe();
```

---

## 💰 Financial Services

### BudgetGoalTracker

**Location:** `src/services/BudgetGoalTracker.ts`  
**Purpose:** Track budget progress and goal achievement  
**Dependencies:** dataSyncService, useExpenseStore

#### Usage
```typescript
import { BudgetGoalTracker } from '../services/BudgetGoalTracker';

// Check budget status
const status = BudgetGoalTracker.checkBudgetStatus(
  budget,
  personalExpenses
);

// Returns:
{
  spent: 450,
  remaining: 550,
  percentage: 45,
  status: 'on_track' | 'warning' | 'exceeded'
}

// Check goal progress
const progress = BudgetGoalTracker.calculateGoalProgress(goal);
// Returns: { percentage: 65, remaining: 350, onTrack: true }
```

---

### SpendingPatternAnalyzer

**Location:** `src/services/SpendingPatternAnalyzer.ts`  
**Purpose:** Analyze spending habits and generate insights  
**Dependencies:** personalExpenses, date-fns

#### Usage
```typescript
import { SpendingPatternAnalyzer } from '../services/SpendingPatternAnalyzer';

// Analyze spending patterns
const patterns = await SpendingPatternAnalyzer.analyzeSpending(
  personalExpenses,
  userId
);

// Returns:
{
  topCategories: ['food', 'transportation', 'entertainment'],
  averageDaily: 85.50,
  trends: 'increasing' | 'decreasing' | 'stable',
  insights: [
    {
      type: 'warning',
      message: 'Food spending up 25% this month',
      category: 'food',
      amount: 450
    }
  ]
}
```

---

### ReceiptAnalysisService

**Location:** `src/services/ReceiptAnalysisService.ts`  
**Purpose:** OCR receipt scanning and data extraction  
**Dependencies:** expo-image-picker, OCR library

#### Usage
```typescript
import { ReceiptAnalysisService } from '../services/ReceiptAnalysisService';

// Scan receipt from camera/gallery
const receiptData = await ReceiptAnalysisService.scanReceipt(imageUri);

// Returns:
{
  merchantName: 'Restaurant ABC',
  date: new Date('2025-10-13'),
  totalAmount: 85.50,
  items: [
    { name: 'Pizza', price: 18.00, quantity: 1 },
    { name: 'Salad', price: 12.00, quantity: 2 },
    { name: 'Drinks', price: 15.00, quantity: 3 }
  ],
  tax: 8.50,
  tip: 15.00,
  currency: 'USD'
}

// Use to pre-fill expense form
```

---

## 🔔 Notification Services

### notificationService

**Location:** `src/services/notificationService.ts`  
**Purpose:** Push notifications and local notifications  
**Dependencies:** expo-notifications

#### Setup (Call once at app start)
```typescript
import { NotificationService } from '../services/notificationService';

// In App.tsx
useEffect(() => {
  const initNotifications = async () => {
    await NotificationService.setupNotificationChannels();
    await NotificationService.initialize();
  };
  initNotifications();
}, []);
```

#### Send Notification
```typescript
// Schedule local notification
await NotificationService.scheduleNotification({
  title: 'Payment Reminder',
  body: 'You owe $50 to Alice',
  data: { type: 'payment', userId: aliceId, amount: 50 },
  trigger: {
    seconds: 3600  // 1 hour from now
  }
});

// Send push notification (requires proper setup)
await NotificationService.sendPushNotification({
  to: deviceToken,
  title: 'New Expense',
  body: 'Alice added a $30 expense',
  data: { expenseId: '123' }
});
```

#### Handle Notification Tap
```typescript
NotificationService.addNotificationResponseListener((response) => {
  const data = response.notification.request.content.data;
  
  if (data.type === 'payment') {
    navigation.navigate('SettleUp', { userId: data.userId });
  }
});
```

---

## 🎨 UI/UX Services

### smartSuggestionsService

**Location:** `src/services/smartSuggestionsService.ts`  
**Purpose:** Contextual suggestions based on user state  
**Dependencies:** useExpenseStore, useUserStore

#### Usage
```typescript
import { smartSuggestionsService } from '../services/smartSuggestionsService';

// Get onboarding suggestions
const suggestions = await smartSuggestionsService.getOnboardingSuggestions(userId);

// Returns:
[
  {
    id: 'add-first-friend',
    title: 'Add Your First Friend',
    message: 'Start splitting expenses with friends',
    action: 'Add Friend',
    priority: 'high',
    screen: 'AddFriend',
    dismissible: true
  }
]

// Display in UI
{suggestions.map(suggestion => (
  <OnboardingSuggestionBanner
    key={suggestion.id}
    suggestion={suggestion}
    onAction={() => navigation.navigate(suggestion.screen)}
    onDismiss={() => dismissSuggestion(suggestion.id)}
  />
))}
```

---

## 🤖 AI Services

### AIFinancialCoach

**Location:** `src/services/AIFinancialCoach.ts`  
**Purpose:** AI-powered financial advice and insights  
**Dependencies:** personalExpenses, budgets, goals

#### Usage
```typescript
import { AIFinancialCoach } from '../services/AIFinancialCoach';

// Get financial advice
const advice = await AIFinancialCoach.getAdvice(
  personalExpenses,
  budgets,
  goals,
  userId
);

// Returns:
{
  insights: [
    'You're spending 40% of income on food - consider reducing',
    'Great job staying under budget this month!',
    'You're on track to reach your savings goal by December'
  ],
  recommendations: [
    'Set a food budget of $400/month',
    'Increase emergency fund contribution to $200/month'
  ],
  alerts: [
    'Budget alert: Entertainment at 95% of limit'
  ]
}

// Chat with AI
const response = await AIFinancialCoach.chat(
  'How can I save more money?',
  userContext
);
```

---

## 📞 Integration Services

### calendarService

**Location:** `src/services/calendarService.ts`  
**Purpose:** Sync chores and payments to device calendar  
**Dependencies:** expo-calendar

#### Usage
```typescript
import { calendarService } from '../services/calendarService';

// Add chore to calendar
const eventId = await calendarService.addChoreToCalendar({
  title: 'Clean Kitchen',
  dueDate: new Date('2025-10-15T10:00:00'),
  notes: 'Weekly cleaning task',
  alarm: { relativeOffset: -60 } // 1 hour before
});

// Update event
await calendarService.updateCalendarEvent(eventId, {
  title: 'Clean Kitchen (Updated)'
});

// Remove event
await calendarService.removeFromCalendar(eventId);
```

---

### ContactService

**Location:** `src/services/ContactService.ts`  
**Purpose:** Import friends from device contacts  
**Dependencies:** expo-contacts

#### Usage
```typescript
import { ContactService } from '../services/ContactService';

// Request permission
const hasPermission = await ContactService.requestPermission();

if (hasPermission) {
  // Get all contacts
  const contacts = await ContactService.getContacts();
  
  // Find contacts already on platform
  const matches = await ContactService.findExistingUsers(contacts);
  
  // Returns:
  [
    {
      contactId: '123',
      name: 'Alice Smith',
      userId: 'alice-firebase-id',
      email: 'alice@example.com',
      isRegistered: true
    }
  ]
  
  // Show "Add Friend" suggestions
}
```

---

## 📊 Analytics Services

### AnalyticsService

**Location:** `src/services/AnalyticsService.ts`  
**Purpose:** Track user behavior and app usage  
**Dependencies:** Firebase Analytics (optional)

#### Usage
```typescript
import { AnalyticsService } from '../services/AnalyticsService';

// Track screen view
AnalyticsService.trackScreenView('DashboardScreen');

// Track event
AnalyticsService.trackEvent('expense_created', {
  amount: 50,
  currency: 'USD',
  category: 'food',
  splitBetween: 3
});

// Track user properties
AnalyticsService.setUserProperties({
  preferredCurrency: 'USD',
  useCase: 'roommate',
  hasPremium: false
});
```

---

## 🔧 Utility Services

### OfflineService

**Location:** `src/services/OfflineService.ts`  
**Purpose:** Handle offline data caching and queue  
**Dependencies:** @react-native-community/netinfo, AsyncStorage

#### Usage
```typescript
import { OfflineService } from '../services/OfflineService';

// Check online status
const isOnline = await OfflineService.isOnline();

// Queue action for when online
if (!isOnline) {
  await OfflineService.queueAction({
    type: 'create_expense',
    data: expenseData,
    timestamp: new Date()
  });
  
  showMessage('Saved - will sync when online');
}

// Process queue when connection restored
OfflineService.onConnectivityChange((connected) => {
  if (connected) {
    OfflineService.processQueue();
  }
});
```

---

### ErrorLoggingService

**Location:** `src/services/ErrorLoggingService.ts`  
**Purpose:** Centralized error logging and reporting  
**Dependencies:** None (console-based, can integrate Sentry)

#### Usage
```typescript
import { ErrorLoggingService } from '../services/ErrorLoggingService';

try {
  await riskyOperation();
} catch (error) {
  // Log error with context
  ErrorLoggingService.logError({
    error,
    context: 'Creating expense',
    userId: currentUser?.id,
    metadata: { amount: 50, currency: 'USD' }
  });
  
  // Show user-friendly message
  showError('Failed to create expense');
}
```

---

## 🎯 Quick Service Reference

### By Use Case

**Need to:**

| Task | Service | Method |
|------|---------|--------|
| **Authenticate user** | authService | signIn(), signUp() |
| **Create expense** | dataSyncService | createExpense() |
| **Get user's expenses** | dataSyncService | getExpenses(userId) |
| **Convert currency** | enhancedCurrencyService | convert() |
| **Calculate balance** | enhancedCurrencyService | calculateComprehensiveBalance() |
| **Send notification** | NotificationService | scheduleNotification() |
| **Scan receipt** | ReceiptAnalysisService | scanReceipt() |
| **Add to calendar** | calendarService | addChoreToCalendar() |
| **Import contacts** | ContactService | getContacts() |
| **Create community post** | UnifiedCommunityService | createPost() |
| **Get reliability score** | UnifiedCommunityService | getReliabilityScore() |
| **Track analytics** | AnalyticsService | trackEvent() |
| **Queue offline action** | OfflineService | queueAction() |
| **Log error** | ErrorLoggingService | logError() |

---

## 🔗 Service Dependencies

### Dependency Chain
```
App.tsx
  ↓
authService
  ↓
dataSyncService
  ↓
useExpenseStore (subscribeCoreData)
  ↓
[5 real-time listeners active]
```

### Service Initialization Order
1. Firebase (lib/firebase.ts) - Singleton
2. NotificationService - At app start
3. authService - On user interaction
4. dataSyncService - After authentication
5. Real-time listeners - After data load

---

## ⚠️ Common Patterns & Pitfalls

### Always Cleanup Listeners
```typescript
useEffect(() => {
  const unsubscribe = service.onDataChange(callback);
  
  return () => unsubscribe(); // ← CRITICAL!
}, []);
```

### Handle Errors Gracefully
```typescript
try {
  await service.operation();
} catch (error) {
  ErrorLoggingService.logError({ error, context: 'operation' });
  showUserFriendlyError();
  // Don't crash the app!
}
```

### Use Optimistic Updates
```typescript
// 1. Update UI immediately
setData(newData);

try {
  // 2. Sync to backend
  await service.save(newData);
} catch (error) {
  // 3. Revert on error
  setData(oldData);
  showError();
}
```

### Sanitize Before Firebase
```typescript
// dataSyncService does this automatically
// But if using Firestore directly:
import { sanitizeForFirestore } from '../utils/firestoreSanitizer';

const cleanData = sanitizeForFirestore(rawData);
await setDoc(docRef, cleanData);
```

---

## 📚 More Services

**See also:**
- `/src/services/` directory for complete list
- Service-specific JSDoc in source files
- [Common Patterns](../patterns/COMMON_PATTERNS.md) for usage patterns

**Full Service List:**
```
AccessibilityService, achievementSystem, activityEventsService,
advancedSearchService, AIFinancialCoach, AnalyticsService,
authService, backgroundSyncService, badgeService,
biometricService, BudgetGoalTracker, BudgetOptimizationService,
calendarService, CommunityInsightsService, communityModerationService,
ContactService, contactsService, CurrencyService,
dataSyncService, dependencyScoreService, EnhancedCurrencyService,
enhancedReputationService, EnhancedTrustMetricsService,
ErrorLoggingService, feedAlgorithmService, firebase,
forYouFeedAlgorithm, fraudDetectionService, GoalAchievementTracker,
ImageOptimizationService, localizationService, marketplaceService,
naturalLanguageProcessingService, notificationService, OfflineService,
paymentReminderService, paymentService, PerformanceMonitoringService,
PerformanceService, PrivacyControlService, pushNotificationsService,
realtimeService, ReceiptAnalysisService, reliabilityScoreService,
ReportService, RoommateReliabilityScoringService, SafeAIService,
sessionManagementService, SettingsService, ShareService,
shortcutsService, smartSuggestionsService, socialSharingService,
SpendingPatternAnalyzer, splitTemplateService, themeService,
twoFactorAuthService, UnifiedCommunityService, voiceInputService,
widgetService
```

---

**Last Updated:** October 13, 2025  
**Maintainer:** Development Team  
**Status:** Living Document - Updated as services evolve


