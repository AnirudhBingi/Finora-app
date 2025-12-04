# Architecture Quick Reference

## 🏗️ High-Level Architecture

```
┌─────────────────────────────────────────────────────────┐
│                     React Native App                     │
│                    (Expo Framework)                      │
└─────────────────────────────────────────────────────────┘
                            │
        ┌───────────────────┼───────────────────┐
        │                   │                   │
        ▼                   ▼                   ▼
┌──────────────┐   ┌──────────────┐   ┌──────────────┐
│ Presentation │   │  State Mgmt  │   │   Services   │
│   Layer      │◄──┤   (Zustand)  │◄──┤    Layer     │
│              │   │              │   │              │
│ 60+ Screens  │   │  8 Stores    │   │ 60+ Services │
│ 60+ Comps    │   │              │   │              │
└──────────────┘   └──────────────┘   └──────────────┘
                            │                   │
                            └─────────┬─────────┘
                                      │
                                      ▼
                            ┌──────────────────┐
                            │    Firebase      │
                            │   (Backend)      │
                            ├──────────────────┤
                            │ • Firestore DB   │
                            │ • Authentication │
                            │ • Storage        │
                            │ • Functions      │
                            └──────────────────┘
```

## 📊 Data Flow

```
User Action
    │
    ├──► Component (Screen/UI)
    │         │
    │         ▼
    │    Zustand Store
    │         │
    │         ├──► Optimistic Update (immediate UI feedback)
    │         │
    │         ▼
    │    Service Layer
    │         │
    │         ▼
    │    Firebase API
    │         │
    │         ▼
    │    Firestore
    │
    └──────────┐
               ▼
    Real-time Listener
               │
               ├──► Zustand Store Update
               │
               ▼
          UI Re-render
```

## 🗂️ State Management (Zustand Stores)

```
┌────────────────────────────────────────────────────────────┐
│                      Zustand Stores                        │
├────────────────────────────────────────────────────────────┤
│                                                            │
│  useAuthStore          ► Authentication & User Session    │
│  └─ isAuthenticated, currentUser, signIn, signOut         │
│                                                            │
│  useExpenseStore       ► Expenses, Budgets, Goals         │
│  └─ expenses, groups, balances, personalExpenses          │
│  └─ Most complex store (1000+ lines)                      │
│                                                            │
│  useUserStore          ► Users, Friends, Requests         │
│  └─ friends, friendRequests, sendRequest                  │
│                                                            │
│  useChoreStore         ► Chore Management                 │
│  └─ chores, leaderboard, assignChore                      │
│                                                            │
│  useRideLoggerStore    ► Rideshare Tracking               │
│  └─ rides, passengers, favoriteRiders                     │
│                                                            │
│  useUIStore            ► UI State (modals, banners)       │
│  └─ showModal, showBanner, activeScreen                   │
│                                                            │
│  useNotificationStore  ► Push Notifications               │
│  └─ notifications, markAsRead, schedule                   │
│                                                            │
│  useUserGuideStore     ► Onboarding & Guides              │
│  └─ completedSteps, showGuide, markComplete               │
│                                                            │
└────────────────────────────────────────────────────────────┘
```

## 🧭 Navigation Hierarchy

```
SimpleRootNavigator
│
├─ NOT AUTHENTICATED
│  └─ AuthNavigator
│     ├─ UnifiedLoginScreen
│     └─ WelcomeOnboardingScreen
│
└─ AUTHENTICATED
   └─ AppWithFloatingAI
      ├─ ThemeProvider
      │  └─ AppNavigator
      │     ├─ MainTabNavigator (Bottom Tabs)
      │     │  ├─ Dashboard (Home)
      │     │  ├─ Split (Expenses)
      │     │  ├─ Community (Finora) ⭐
      │     │  ├─ Chores
      │     │  └─ PersonalFinance
      │     │
      │     └─ Stack Screens (60+)
      │        ├─ SplitBill
      │        ├─ SettleUp
      │        ├─ GroupDetail
      │        ├─ ExpenseDetail
      │        ├─ Settings
      │        ├─ Community Details
      │        └─ ... more
      │
      └─ FloatingAIChatButton
```

## 🔥 Firebase Collections

```
Firestore Database
│
├─ users/
│  └─ {userId}/
│     ├─ name, email, profilePicture
│     ├─ preferences
│     ├─ communityStats
│     └─ privacySettings
│
├─ expenses/
│  └─ {expenseId}/
│     ├─ paidBy, splitBetween[]
│     ├─ amount, currency
│     ├─ splitMethod, splitAmounts
│     └─ groupId, date
│
├─ personalExpenses/
│  └─ {userId}/
│     └─ expenses/
│        └─ {expenseId}/
│           ├─ type (income/expense)
│           ├─ amount, category
│           └─ isHomeCountry
│
├─ groups/
│  └─ {groupId}/
│     ├─ name, members[]
│     ├─ createdBy
│     └─ settings
│
├─ budgets/
│  └─ {userId}/
│     └─ budgets/
│        └─ {budgetId}/
│           ├─ category, limit
│           └─ period, alertThreshold
│
├─ financialGoals/
│  └─ {userId}/
│     └─ goals/
│        └─ {goalId}/
│           ├─ title, targetAmount
│           └─ currentAmount, targetDate
│
├─ chores/
│  └─ {groupId}/
│     └─ chores/
│        └─ {choreId}/
│           ├─ title, assignedTo
│           ├─ points, status
│           └─ choreType (individual/group/grab)
│
├─ friendRequests/
│  └─ {requestId}/
│     ├─ fromUserId, toUserId
│     └─ status (pending/accepted/declined)
│
├─ communityPosts/
│  └─ {postId}/
│     ├─ type, content
│     ├─ userId, userName
│     ├─ likes, comments
│     └─ status (active/sold/rented)
│
├─ roomListings/
│  └─ {listingId}/
│     ├─ rent, deposit, utilities
│     ├─ roomType, furnished
│     └─ photos[], location
│
├─ marketplaceItems/
│  └─ {itemId}/
│     ├─ title, price, category
│     ├─ condition, isNegotiable
│     └─ photos[], pickupLocation
│
└─ reliabilityScores/
   └─ {userId}/
      ├─ score (0-100)
      ├─ splitBillScore, choreScore
      └─ metrics (settlement, completion)
```

## 🔄 Real-time Subscription Flow

```
User Authenticates
      │
      ▼
subscribeCoreData(userId)
      │
      ├──► onExpensesChange(userId)
      │    └─► Update expenses[], balances[]
      │
      ├──► onPersonalExpensesChange(userId)
      │    └─► Update personalExpenses[]
      │
      ├──► onBudgetsChange(userId)
      │    └─► Update budgets[]
      │
      ├──► onFinancialGoalsChange(userId)
      │    └─► Update financialGoals[]
      │
      └──► onSettlementsChange(userId)
           └─► Update transactions[]

All listeners are active simultaneously
UI updates in real-time as Firebase data changes
```

## 🎯 Feature Modules

```
┌─────────────────────────────────────────────────────┐
│              Feature Modules                        │
├─────────────────────────────────────────────────────┤
│                                                     │
│  EXPENSE SPLITTING                                  │
│  ├─ SplitBillScreen                                 │
│  ├─ SettleUpScreen                                  │
│  ├─ ExpensesScreen                                  │
│  └─ Balance Calculation Engine                      │
│                                                     │
│  PERSONAL FINANCE                                   │
│  ├─ PersonalScreen                                  │
│  ├─ BudgetManagerModal                              │
│  ├─ GoalManagerModal                                │
│  └─ Cash Flow Analytics                             │
│                                                     │
│  CHORE MANAGEMENT                                   │
│  ├─ ChoresScreen                                    │
│  ├─ LeaderboardScreen                               │
│  ├─ AddChoreModal                                   │
│  └─ Point System                                    │
│                                                     │
│  COMMUNITY PLATFORM (Finora)                        │
│  ├─ EnhancedCommunityScreen                         │
│  ├─ Room Listings                                   │
│  ├─ Marketplace                                     │
│  ├─ Roommate Search                                 │
│  ├─ Events                                          │
│  └─ Trust & Reliability System                      │
│                                                     │
│  USER MANAGEMENT                                    │
│  ├─ Authentication (email, biometric, 2FA)          │
│  ├─ Friend System                                   │
│  ├─ User Profiles                                   │
│  └─ Privacy Settings                                │
│                                                     │
│  RIDESHARE TRACKING                                 │
│  ├─ RideLoggerScreen                                │
│  ├─ RideshareHistoryScreen                          │
│  └─ Favorite Riders                                 │
│                                                     │
└─────────────────────────────────────────────────────┘
```

## 🛡️ Trust & Reliability System

```
ReliabilityScore Calculation
      │
      ├──► Split Bill Metrics (40%)
      │    ├─ Settlement timeliness
      │    ├─ Payment consistency
      │    └─ Dispute resolution
      │
      ├──► Chore Metrics (40%)
      │    ├─ Completion rate
      │    ├─ Punctuality
      │    └─ Quality (verification)
      │
      └──► Verification Status (20%)
           ├─ Account age
           ├─ Verification level
           └─ Platform trust
                │
                ▼
        Overall Score (0-100)
                │
                ├─ 80-100: Excellent ⭐⭐⭐⭐⭐
                ├─ 60-79:  Good ⭐⭐⭐⭐
                ├─ 40-59:  Fair ⭐⭐⭐
                └─ 0-39:   Poor ⭐⭐
```

## 💾 Data Persistence Layers

```
┌─────────────────────────────────────────────┐
│         Data Persistence Stack              │
├─────────────────────────────────────────────┤
│                                             │
│  1. Zustand (In-Memory)                     │
│     ├─ Active state during app session     │
│     └─ Optimistic updates                  │
│                                             │
│  2. AsyncStorage (Local Device)            │
│     ├─ Auth credentials (encrypted)        │
│     ├─ User preferences                    │
│     └─ Offline cache                       │
│                                             │
│  3. Firestore (Cloud Database)             │
│     ├─ Source of truth                     │
│     ├─ Real-time sync                      │
│     └─ Cross-device consistency            │
│                                             │
└─────────────────────────────────────────────┘

Data flows: Firestore → Zustand ⇄ UI
Writes: UI → Zustand → Firestore → Realtime Update
```

## 🎨 UI Component Hierarchy

```
Screen (e.g., DashboardScreen)
  │
  ├─ TopBar Component
  │  ├─ Title
  │  ├─ Navigation Icons
  │  └─ Action Buttons
  │
  ├─ ScrollView / FlatList
  │  │
  │  ├─ Card Components
  │  │  ├─ BalanceCard
  │  │  ├─ ExpenseCard
  │  │  ├─ BudgetCard
  │  │  └─ GoalCard
  │  │
  │  └─ Empty State Component
  │     (when no data)
  │
  └─ Modal Components
     ├─ BoldModal (modern UI)
     ├─ ConfirmModal
     └─ Action Modals
```

## 🔐 Authentication Flow

```
App Launch
    │
    ├─ Check AsyncStorage
    │  └─ Auto-login enabled?
    │     ├─ Yes → attemptAutoLogin()
    │     │       ├─ Success → MainApp
    │     │       └─ Fail → LoginScreen
    │     └─ No → LoginScreen
    │
LoginScreen
    │
    ├─ Email/Password
    ├─ Biometric (if supported)
    └─ 2FA (if enabled)
         │
         ▼
    Firebase Auth
         │
         ├─ Success
         │  ├─ Create/Update User in Firestore
         │  ├─ Set Zustand auth state
         │  ├─ Subscribe to data
         │  └─ Navigate to MainApp
         │
         └─ Failure
            └─ Show error message

Onboarding Flow (new users)
    │
    ├─ WelcomeOnboardingScreen
    ├─ Set preferences (currency, use case)
    ├─ Complete profile
    └─ Mark onboarding complete
         │
         ▼
    Navigate to MainApp
```

## 🚀 App Startup Sequence

```
1. App.tsx loads
   │
   ├─ Initialize Firebase
   │  ├─ Check for existing instance
   │  ├─ Initialize Auth with persistence
   │  ├─ Initialize Firestore
   │  └─ Initialize Storage & Functions
   │
   ├─ Setup Notification Service
   │  ├─ Create notification channels
   │  └─ Register handlers
   │
   └─ Render SimpleRootNavigator
      │
      ├─ Loading State (1 second)
      │  └─ Show FinoraLoadingCharacter
      │
      ├─ Check Auth State
      │  ├─ Authenticated + Onboarded → AppWithFloatingAI
      │  ├─ Authenticated + Not Onboarded → AuthNavigator (Onboarding)
      │  └─ Not Authenticated → AuthNavigator (Login)
      │
      └─ Subscribe to Core Data
         ├─ Expenses
         ├─ Personal Expenses
         ├─ Budgets
         ├─ Goals
         └─ Settlements

Total startup time: ~1-2 seconds
```

## 📱 Screen Categories

```
MAIN SCREENS (Bottom Tabs)
├─ DashboardScreen         → Overview of everything
├─ ExpensesScreen          → Split bills & groups
├─ EnhancedCommunityScreen → Social feed & marketplace
├─ ChoresScreen            → Task management
└─ PersonalScreen          → Personal finance

DETAIL SCREENS
├─ ExpenseDetailScreen
├─ GroupDetailScreen
├─ FriendDetailScreen
├─ PostDetailScreen
├─ RoomListingDetailScreen
├─ MarketplaceItemDetailScreen
└─ EventDetailScreen

ACTION SCREENS (Modals)
├─ SplitBillScreen
├─ SettleUpScreen
├─ BudgetManagerModal
├─ GoalManagerModal
├─ AddChoreModal
└─ CreateListingScreen

SETTINGS SCREENS
├─ SettingsScreen
├─ UserAccountScreen
├─ SecuritySettingsScreen
├─ AccessibilitySettingsScreen
└─ CommunityPreferencesScreen

UTILITY SCREENS
├─ SearchScreen
├─ NotificationCenterScreen
├─ LeaderboardScreen
├─ AnalyticsScreen
├─ SmartInsightsScreen
└─ UserGuideScreen
```

## 🔧 Service Layer Structure

```
CORE SERVICES
├─ authService.ts              → Authentication logic
├─ dataSyncService.ts          → Firestore CRUD & sync
├─ notificationService.ts      → Push notifications
└─ themeService.ts             → Theme management

FINANCIAL SERVICES
├─ EnhancedCurrencyService.ts  → Currency conversion
├─ BudgetOptimizationService.ts → Budget suggestions
├─ SpendingPatternAnalyzer.ts  → Financial insights
└─ AIFinancialCoach.ts         → AI-powered advice

COMMUNITY SERVICES
├─ UnifiedCommunityService.ts  → Community CRUD
├─ reliabilityScoreService.ts  → Trust metrics
├─ communityModerationService.ts → Content moderation
└─ feedAlgorithmService.ts     → Feed ranking

UTILITY SERVICES
├─ ErrorLoggingService.ts      → Error tracking
├─ PerformanceService.ts       → Performance monitoring
├─ OfflineService.ts           → Offline support
├─ ShareService.ts             → Native sharing
└─ AnalyticsService.ts         → Usage analytics
```

## 🎯 Key Calculation Engines

```
BALANCE CALCULATOR
Input: expenses[]
Process:
  1. Initialize balance objects for all users
  2. Calculate individual amounts (equal/percentage/custom)
  3. Apply amounts to balances (owes/owedBy)
  4. Net mutual debts
Output: balances[] (who owes whom)

RELIABILITY SCORE
Input: user activity data
Process:
  1. Calculate split bill metrics (40%)
     - Settlement timeliness
     - Payment consistency
  2. Calculate chore metrics (40%)
     - Completion rate
     - Punctuality
  3. Calculate verification score (20%)
     - Account age
     - Verification level
Output: score (0-100)

CASH FLOW ANALYTICS
Input: personalExpenses[]
Process:
  1. Group by time period
  2. Calculate income vs expenses
  3. Identify trends
  4. Generate insights
Output: analytics data + recommendations
```

## 🔐 Security & Privacy

```
DATA PROTECTION
├─ Firebase Security Rules
│  ├─ User data: only owner can read/write
│  ├─ Expenses: only participants can access
│  ├─ Groups: only members can access
│  └─ Community: public with moderation
│
├─ Authentication
│  ├─ Firebase Auth (email/password)
│  ├─ Biometric (optional)
│  ├─ 2FA (optional)
│  └─ Session management
│
└─ Privacy Settings
   ├─ Profile visibility
   ├─ Expense visibility
   ├─ Activity visibility
   └─ Data sharing preferences
```

## 📊 Performance Optimization

```
OPTIMIZATION STRATEGIES
├─ Optimistic Updates
│  └─ Immediate UI feedback
│
├─ Real-time Subscriptions
│  ├─ Only subscribe to user's data
│  └─ Unsubscribe on cleanup
│
├─ Component Memoization
│  ├─ React.memo for expensive components
│  └─ useMemo for calculations
│
├─ Lazy Loading
│  ├─ Paginated feeds
│  └─ On-demand image loading
│
└─ Caching
   ├─ AsyncStorage for offline
   └─ Firestore cache
```

---

## 🎓 Quick Lookup Table

| Need to...                    | Go to...                              |
|-------------------------------|---------------------------------------|
| Add a new screen              | `src/screens/` + `AppNavigator.tsx`   |
| Add a new feature             | Create service in `src/services/`     |
| Change data structure         | Update types in `src/types/index.ts` |
| Modify balance logic          | `src/utils/balanceCalculator.ts`      |
| Update Firebase operations    | `src/services/dataSyncService.ts`     |
| Add authentication method     | `src/services/authService.ts`         |
| Create reusable UI component  | `src/components/`                     |
| Add new state management      | Create store in `src/state/`          |
| Modify theme/colors           | `src/context/ThemeContext.tsx`        |
| Update Firebase schema        | Firebase console + Security Rules     |

---

**This quick reference complements the full Familiarization Guide.**  
**For detailed explanations, see `CODEBASE_FAMILIARIZATION_GUIDE.md`**

