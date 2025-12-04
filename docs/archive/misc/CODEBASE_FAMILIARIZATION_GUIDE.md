# Codebase Familiarization Guide

## 📋 Project Overview

**Project Name:** VibeCode Expense Tracker / BillChop / Finora  
**Type:** React Native Mobile Application (Expo)  
**Purpose:** Personal finance and expense splitting app with community features  
**Version:** 1.0.0

---

## 🏗️ Technology Stack

### Frontend
- **Framework:** React Native 0.81.4 with Expo SDK 54
- **Language:** TypeScript 5.9.2
- **State Management:** Zustand 5.0.8 with persistence
- **Navigation:** React Navigation v6 (Native Stack & Bottom Tabs)
- **Styling:** Tailwind CSS utilities (via NativeWind concepts)
- **UI Components:** Custom components with Expo Vector Icons
- **Animations:** React Native Reanimated 4.1.0

### Backend & Services
- **Backend:** Firebase (Firestore, Auth, Storage, Functions)
- **Authentication:** Firebase Auth with React Native persistence
- **Database:** Firestore with real-time subscriptions
- **Storage:** Firebase Storage for images/receipts
- **Notifications:** Expo Notifications
- **Async Storage:** @react-native-async-storage/async-storage

### Key Dependencies
```json
{
  "date-fns": "3.6.0",           // Date manipulation
  "zustand": "5.0.8",             // State management
  "clsx": "2.1.1",                // Conditional classnames
  "expo-linear-gradient": "15.0.7", // Gradients
  "expo-image-picker": "17.0.8",  // Image selection
  "react-native-svg": "15.12.1"   // SVG support
}
```

---

## 📁 Project Structure

```
src/
├── components/          # Reusable UI components (60+ components)
│   ├── TopBar components (ModalTopBar, CommunityTopBar, etc.)
│   ├── Form components (CreatePostForm, CreateRoomForm, etc.)
│   ├── Modal components (BoldModal, ConfirmModal, etc.)
│   ├── UI components (UIComponents, DesignSystem, etc.)
│   └── Feature components (FloatingAIChatButton, etc.)
├── screens/            # Screen components (60+ screens)
│   ├── Main screens (DashboardScreen, ExpensesScreen, etc.)
│   ├── Community screens (EnhancedCommunityScreen, etc.)
│   ├── Personal finance (PersonalScreen, BudgetManagerModal, etc.)
│   ├── Settings screens (SettingsScreen, SecuritySettingsScreen, etc.)
│   └── details/        # Detail view screens
├── navigation/         # Navigation configuration
│   ├── AppNavigator.tsx         # Main tab & stack navigation
│   ├── AuthNavigator.tsx        # Auth flow navigation
│   └── SimpleRootNavigator.tsx  # Root navigation wrapper
├── state/              # Zustand stores (8 stores)
│   ├── useAuthStore.ts          # Authentication state
│   ├── useExpenseStore.ts       # Expenses & financial data
│   ├── useChoreStore.ts         # Chore management
│   ├── useUserStore.ts          # User data & friends
│   ├── useUIStore.ts            # UI state
│   └── ...
├── services/           # Business logic & Firebase integration (60+ services)
│   ├── authService.ts           # Authentication logic
│   ├── dataSyncService.ts       # Firestore sync
│   ├── notificationService.ts   # Push notifications
│   ├── reliabilityScoreService.ts # Trust metrics
│   ├── UnifiedCommunityService.ts # Community features
│   └── ...
├── utils/              # Utility functions (29 files)
│   ├── balanceCalculator.ts    # Balance calculations
│   ├── authUtils.ts             # Auth helpers
│   ├── loadingUtils.ts          # Optimistic updates
│   └── ...
├── types/              # TypeScript definitions
│   ├── index.ts                 # Core types (User, Expense, etc.)
│   ├── navigation.ts            # Navigation types
│   └── ai.ts                    # AI-related types
├── context/            # React contexts
│   └── ThemeContext.tsx         # Dark/Light theme
├── hooks/              # Custom React hooks
│   ├── useComprehensiveBalance.ts
│   ├── useCashFlowAnalytics.ts
│   └── ...
├── constants/          # App constants
│   └── TopBarMeasurements.ts
└── lib/                # Third-party library configs
    └── firebase.ts              # Firebase initialization
```

---

## 🎯 Core Features

### 1. Authentication & User Management
- **Firebase Authentication** with email/password
- **Biometric authentication** support (fingerprint/face ID)
- **Two-factor authentication** (2FA) support
- **Auto-login** with saved credentials
- **Onboarding flow** for new users
- **User profiles** with privacy settings

**Key Files:**
- `src/state/useAuthStore.ts` - Auth state management
- `src/services/authService.ts` - Auth business logic
- `src/screens/UnifiedLoginScreen.tsx` - Login UI
- `src/screens/WelcomeOnboardingScreen.tsx` - Onboarding

### 2. Expense Splitting & Management
- **Split bills** with equal, percentage, or custom splits
- **Group expenses** with multiple participants
- **Balance tracking** with automatic calculations
- **Settlement** functionality to record payments
- **Receipt scanning** (framework ready)
- **Multi-currency support** with exchange rates
- **Expense history** with search and filters

**Key Files:**
- `src/state/useExpenseStore.ts` - Expense state (1000+ lines)
- `src/screens/ExpensesScreen.tsx` - Main expenses UI
- `src/screens/SplitBillScreen.tsx` - Bill splitting
- `src/screens/SettleUpScreen.tsx` - Settle balances
- `src/utils/balanceCalculator.ts` - Balance math

**Balance Calculation:**
```typescript
// Unified balance calculation from expenses
// - Supports equal, percentage, and custom splits
// - Nets mutual debts automatically
// - Handles multiple currencies
const balances = calculateBalancesFromExpenses(expenses);
```

### 3. Personal Finance Tracking
- **Personal expenses** (income & expenses)
- **Budget management** with alerts
- **Financial goals** tracking
- **Spending insights** with AI analysis
- **Cash flow analytics**
- **Home vs. foreign country** tracking

**Key Files:**
- `src/screens/PersonalScreen.tsx` - Personal finance dashboard
- `src/screens/BudgetManagerModal.tsx` - Budget CRUD
- `src/screens/GoalManagerModal.tsx` - Goal CRUD
- `src/hooks/useComprehensiveBalance.ts` - Balance analytics

### 4. Chore Management
- **Assign chores** to group members
- **Recurring chores** with rotation
- **Point system** for gamification
- **Leaderboard** for chore completion
- **Grab tasks** for voluntary chores
- **Photo verification** for completed chores

**Key Files:**
- `src/state/useChoreStore.ts` - Chore state
- `src/screens/ChoresScreen.tsx` - Chore list
- `src/screens/EditChoreScreen.tsx` - Chore CRUD
- `src/screens/LeaderboardScreen.tsx` - Chore leaderboard

### 5. Community Platform (Finora)
- **Social feed** with posts, marketplace, housing, events
- **Room listings** for accommodation
- **Roommate search** functionality
- **Marketplace** for buying/selling items
- **Community events** organization
- **Trust & reliability scores** for users
- **Content management** (CRUD operations)
- **Comment system** with likes, replies, edit/delete
- **Filter system** (leaderboard, top users, marketplace, etc.)
- **Report & block** functionality

**Key Files:**
- `src/screens/EnhancedCommunityScreen.tsx` - Main community feed
- `src/services/UnifiedCommunityService.ts` - Community backend
- `src/services/reliabilityScoreService.ts` - Trust metrics
- `src/screens/details/*` - Detail views for posts, rooms, etc.

### 6. Rideshare Tracking
- **Log rideshare expenses** with passengers
- **Fixed or per-mile** cost splitting
- **Favorite riders** tracking
- **Rideshare history** with analytics

**Key Files:**
- `src/screens/RideLoggerScreen.tsx` - Log rides
- `src/screens/RideshareHistoryScreen.tsx` - View history
- `src/state/useRideLoggerStore.ts` - Rideshare state

---

## 🔥 Firebase Architecture

### Collections Structure
```
users/
├── {userId}/
│   ├── profile data
│   ├── preferences
│   └── privacy settings

expenses/
├── {expenseId}/
│   ├── paidBy, splitBetween
│   ├── amount, currency
│   └── splitMethod, splitAmounts

personalExpenses/
├── {userId}/
│   └── expenses/
│       └── {expenseId}/

groups/
├── {groupId}/
│   ├── members[]
│   └── settings

budgets/
├── {userId}/
│   └── budgets/
│       └── {budgetId}/

chores/
├── {groupId}/
│   └── chores/
│       └── {choreId}/

communityPosts/
├── {postId}/
│   ├── type, content
│   └── likes, comments

friendRequests/
├── {requestId}/
│   ├── fromUserId, toUserId
│   └── status
```

### Real-time Subscriptions
The app uses real-time Firestore listeners for immediate updates:

```typescript
// Example: Subscribe to expense changes
dataSyncService.onExpensesChange(userId, (expenses) => {
  set({ expenses, balances: calculateBalancesFromExpenses(expenses) });
});
```

**Subscribed Data:**
- Expenses (shared)
- Personal expenses
- Budgets
- Financial goals
- Settlements
- Chores
- Friend requests
- Notifications

---

## 🎨 UI/UX Architecture

### Navigation Structure
```
RootNavigator (SimpleRootNavigator)
├── Auth Flow (not authenticated)
│   ├── UnifiedLoginScreen
│   └── WelcomeOnboardingScreen
│
└── Main App (authenticated)
    ├── MainTabNavigator (Bottom Tabs)
    │   ├── Dashboard (Home)
    │   ├── Split (Expenses)
    │   ├── Community (Finora) ⭐ Custom button
    │   ├── Chores
    │   └── PersonalFinance
    │
    └── Stack Navigator (Modals & Details)
        ├── SplitBill
        ├── SettleUp
        ├── ExpenseDetail
        ├── GroupDetail
        ├── FriendDetail
        ├── Community detail screens
        ├── Settings
        └── ...60+ screens
```

### Theme System
- **ThemeContext** provides dark/light mode
- **System-based theme** detection
- **Consistent color palette** across app
- **Custom gradients** for premium feel

```typescript
const { isDark, theme } = useTheme();
// theme.background, theme.text, theme.primary, etc.
```

### Component Patterns
1. **TopBar Components** - Consistent headers across screens
2. **Modal Components** - BoldModal for modern UI
3. **Form Components** - Reusable form patterns
4. **Empty State Components** - User-friendly empty states
5. **Loading States** - FinoraLoadingCharacter

---

## 🔐 State Management

### Zustand Stores

#### 1. useAuthStore
```typescript
{
  isAuthenticated: boolean;
  currentUser: User | null;
  isLoading: boolean;
  onboardingCompleted: boolean;
  
  // Actions
  signIn, signUp, signOut, resetPassword
  completeOnboarding()
  updateUserProfile()
  
  // Enhanced auth
  enableBiometric, authenticateWithBiometric
  enableTwoFactor, verifyTwoFactorCode
}
```

#### 2. useExpenseStore (Most Complex)
```typescript
{
  expenses: Expense[];
  groups: Group[];
  balances: Balance[];
  transactions: Transaction[];
  personalExpenses: PersonalExpense[];
  budgets: Budget[];
  financialGoals: FinancialGoal[];
  
  // Actions (20+ methods)
  addExpense, updateExpense, deleteExpense
  addGroup, updateGroup, deleteGroup
  settleBalance
  addPersonalExpense, addBudget, addGoal
  
  // Real-time
  subscribeCoreData, unsubscribeCoreData
  
  // Calculations
  getDetailedUserBalance()
  getTotalOwed, getTotalOwing
  getPersonalBalance()
}
```

#### 3. useUserStore
```typescript
{
  users: User[];
  friends: User[];
  friendRequests: FriendRequest[];
  
  // Actions
  loadFriends, addFriend, removeFriend
  sendFriendRequest, acceptFriendRequest
  blockUser, unblockUser
}
```

### Data Flow Pattern
```
User Action → Component
    ↓
Store Action (Zustand)
    ↓
Optimistic Update (UI responds immediately)
    ↓
Service Layer (Firebase operation)
    ↓
Real-time Listener Update (confirm/revert)
    ↓
UI reflects final state
```

---

## 🛠️ Key Services

### 1. dataSyncService
Central service for all Firebase operations:
- CRUD for expenses, groups, budgets, goals
- Real-time subscriptions
- Error handling with user feedback

### 2. reliabilityScoreService
Calculates trust metrics for users:
- Split bill reliability
- Chore completion rate
- Settlement timeliness
- Overall trust score (0-100)

### 3. UnifiedCommunityService
Manages community platform:
- Posts, marketplace, housing, events
- Like/unlike, save/bookmark
- Comments (CRUD)
- Report content, block users
- Status management (sold/rented)

### 4. notificationService
Push notification handling:
- Setup notification channels
- Schedule notifications
- Handle notification actions
- Integration with Expo Notifications

### 5. EnhancedCurrencyService
Multi-currency support:
- Exchange rate fetching
- Currency conversion
- User preferred currency
- Transaction rate locking

---

## 🧩 Type System

### Core Types (1000+ lines of TypeScript)

**User Type:**
```typescript
interface User {
  id: string;
  name: string;
  email: string;
  preferences?: {
    currency: string;
    language: string;
    notifications: { email, sms, push };
    privacySettings: { ... };
  };
  communityStats?: {
    dependencyScore: number;
    reliabilityScore: number;
    activityLevel: 'low' | 'medium' | 'high';
  };
}
```

**Expense Type:**
```typescript
interface Expense {
  id: string;
  createdBy: string;
  paidBy: string;
  splitBetween: string[];
  amount: number;
  currency: string;
  splitMethod?: 'equal' | 'percentage' | 'custom';
  splitPercentages?: { [userId: string]: number };
  splitAmounts?: { [userId: string]: number };
  groupId?: string;
  isDraft: boolean;
}
```

**Community Types:**
- `CommunityPost` - Generic post type
- `RoomListing` - Accommodation listings
- `RoommateSearch` - Roommate finder
- `MarketplaceItem` - Buy/sell items
- `CommunityEvent` - Community events
- `ReliabilityScore` - Trust metrics

---

## 🚀 App Initialization Flow

```
1. App.tsx
   ↓
2. SimpleRootNavigator
   ↓ (checks auth state)
3a. AuthNavigator (not authenticated)
    ↓
    UnifiedLoginScreen
    ↓
    WelcomeOnboardingScreen
    
3b. AppWithFloatingAI (authenticated)
    ↓
    ThemeProvider
    ↓
    AppNavigator
    ↓
    MainTabNavigator + Stack Screens
    +
    FloatingAIChatButton
```

**Key Initialization Steps:**
1. Firebase initialization (singleton pattern)
2. Notification service setup
3. Auth state listener
4. Auto-login attempt (if enabled)
5. Subscribe to core data (expenses, budgets, etc.)
6. Reconcile local data with Firebase

---

## 🔍 Common Development Patterns

### 1. Optimistic Updates
```typescript
// Add item optimistically
set({ items: [...items, newItem], loading: true });

try {
  const firebaseId = await service.create(newItem);
  // Update with real ID
  set({ items: items.map(i => i.id === newItem.id ? {...i, id: firebaseId} : i) });
} catch (error) {
  // Revert on failure
  set({ items: items.filter(i => i.id !== newItem.id) });
}
```

### 2. Real-time Subscriptions
```typescript
// Subscribe on mount
React.useEffect(() => {
  if (userId) {
    const unsubscribe = dataSyncService.onExpensesChange(userId, setExpenses);
    return () => unsubscribe(); // Cleanup
  }
}, [userId]);
```

### 3. Form Validation
Most forms use controlled components with validation:
```typescript
const [formData, setFormData] = useState({ ... });
const [errors, setErrors] = useState({});

const validate = () => {
  const newErrors = {};
  if (!formData.title) newErrors.title = 'Required';
  return newErrors;
};

const handleSubmit = () => {
  const validationErrors = validate();
  if (Object.keys(validationErrors).length > 0) {
    setErrors(validationErrors);
    return;
  }
  // Submit
};
```

### 4. Loading States
```typescript
const [isLoading, setIsLoading] = useState(false);

const handleAction = async () => {
  setIsLoading(true);
  try {
    await service.doSomething();
  } finally {
    setIsLoading(false);
  }
};
```

---

## 📊 Key Metrics & Analytics

### Tracked Metrics
- User engagement (DAU/MAU)
- Expense creation rate
- Settlement frequency
- Chore completion rate
- Community post engagement
- Trust score distribution
- Feature usage analytics

### Performance Monitoring
- Firebase Performance Monitoring
- Custom logging service
- Error tracking with ErrorLoggingService
- Performance metrics for critical flows

---

## 🧪 Testing & Quality

### Test Infrastructure
- Jest for unit tests
- React Native Testing Library for components
- Test files: `__tests__` directories
- Configuration: `jest.config.js`, `jest.setup.js`

### Quality Gates
- TypeScript strict mode
- ESLint configuration
- Prettier formatting
- Pre-commit hooks (likely)

---

## 🔧 Development Scripts

```json
{
  "start": "expo start",
  "ios": "expo start --ios",
  "android": "expo start --android"
}
```

### Environment Configuration
- `app.config.js` - Main Expo config
- `app.config.development.js` - Dev config
- `app.config.production.js` - Prod config
- Firebase config in `src/lib/firebase.ts`

---

## 📝 Important Conventions

### Naming
- **Components**: PascalCase (`DashboardScreen.tsx`)
- **Services**: camelCase (`dataSyncService.ts`)
- **Stores**: `use*Store.ts` (`useAuthStore.ts`)
- **Types**: PascalCase interfaces (`User`, `Expense`)
- **Utils**: camelCase (`balanceCalculator.ts`)

### File Organization
- One component per file
- Collocate related files (forms, modals)
- Detail screens in `screens/details/`
- Tests in `__tests__` directories

### Code Style
- Functional components with hooks
- TypeScript strict mode
- Zustand for state (not Redux)
- Async/await for promises
- Early returns for clarity
- Comprehensive error handling

---

## 🚨 Critical Areas to Know

### 1. Balance Calculation
The balance calculator (`src/utils/balanceCalculator.ts`) is crucial:
- Handles all split methods (equal, percentage, custom)
- Nets mutual debts
- Used throughout the app
- Any bugs here affect core functionality

### 2. Data Synchronization
`src/services/dataSyncService.ts` is the gateway to Firebase:
- All CRUD operations go through here
- Real-time listeners managed here
- Error handling critical for UX
- User ID consistency is vital

### 3. Auth Flow
Authentication is complex with multiple modes:
- Standard email/password
- Biometric authentication
- Two-factor authentication
- Auto-login with remember me
- Session management

### 4. Expense Store
`useExpenseStore.ts` is the largest and most complex store:
- 1000+ lines of code
- Manages 7+ data types
- Real-time subscriptions
- Balance calculations
- Critical for app functionality

### 5. Community Platform
Recent major feature addition:
- Instagram-inspired design
- Complete CRUD for all content types
- Trust & reliability scoring
- Advanced filtering system
- Report/moderation system

---

## 🎯 Current State & Completeness

### Production-Ready Features ✅
- ✅ Authentication & user management
- ✅ Expense splitting & tracking
- ✅ Personal finance management
- ✅ Chore management with gamification
- ✅ Community platform (social, marketplace, housing)
- ✅ Trust & reliability system
- ✅ Real-time updates
- ✅ Multi-currency support
- ✅ Dark/light themes

### Framework Ready 🔄
- 🔄 Receipt scanning (UI ready, needs ML integration)
- 🔄 AI Financial Coach (service ready, needs integration)
- 🔄 Advanced analytics (basic analytics working)

### Documentation
- Extensive markdown documentation (50+ .md files)
- Implementation guides
- Design system documentation
- Migration notes
- Feature roadmaps

---

## 🔗 Key Integration Points

### External Services
- **Firebase**: Backend-as-a-Service
- **Expo**: Development platform
- **Exchange Rate API**: Currency conversion (via EnhancedCurrencyService)

### Native Features
- Camera (expo-image-picker)
- Contacts (expo-contacts)
- Calendar (expo-calendar)
- Location (expo-location)
- Notifications (expo-notifications)
- Biometric (expo-local-authentication)

---

## 📖 Learning Path for New Developers

### Week 1: Core Understanding
1. Read this document
2. Explore `src/types/index.ts` for data models
3. Understand `useAuthStore` and `useExpenseStore`
4. Review `dataSyncService.ts`
5. Run the app and explore main flows

### Week 2: Feature Deep Dive
1. Pick a feature (e.g., expense splitting)
2. Trace from UI → Store → Service → Firebase
3. Read related documentation
4. Make a small enhancement
5. Review balance calculation logic

### Week 3: Advanced Topics
1. Understand real-time subscriptions
2. Study reliability score calculation
3. Explore community platform architecture
4. Review authentication flow
5. Understand optimistic updates

---

## 🎉 Summary

This is a **production-ready, feature-rich expense tracking and community platform** built with modern React Native and Firebase. The codebase is:

- **Well-structured** with clear separation of concerns
- **Type-safe** with comprehensive TypeScript definitions
- **Real-time** with Firebase subscriptions
- **Modern UI** with Instagram/Facebook-inspired design
- **Scalable** with proper state management and service layer
- **Documented** with extensive markdown files

The app successfully combines:
1. Personal finance tracking
2. Group expense splitting
3. Chore management
4. Community platform (social + marketplace)
5. Trust & verification system

**Total Codebase Size:**
- 60+ screens
- 60+ components
- 60+ services
- 8 Zustand stores
- 1000+ TypeScript type definitions
- Comprehensive Firebase integration

---

## 📞 Getting Help

When working on this codebase:
1. Check the documentation files (50+ .md files)
2. Review type definitions for data structures
3. Look for similar implementations in existing code
4. Test changes thoroughly with real Firebase data
5. Follow existing patterns and conventions

**Key Documentation Files:**
- `IMPLEMENTATION_GUIDE.md`
- `DESIGN_SYSTEM_GUIDE.md`
- `COMMUNITY_ENHANCEMENT_COMPLETE.md`
- `FIREBASE_SETUP.md`
- Various feature-specific docs

---

**Last Updated:** October 11, 2025  
**Status:** Production Ready ✅

