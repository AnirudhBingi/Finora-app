---
summary: |
  API contracts and data shapes for Finora. Documents TypeScript interfaces,
  Firestore collections, and data structures used throughout the app.
audience: [Developers, QA]
status: authoritative
last_updated: 2025-10-13
related_docs:
  - /docs/reference/SERVICE_USAGE.md
  - /src/types/index.ts
  - /docs/architecture/COMPLETE_CODEBASE_ANALYSIS.md
---

# 📋 API Contracts & Data Shapes

**TypeScript interfaces and Firestore document structures**

---

## 🗄️ Firestore Collections

### Collection Overview

| Collection | Document ID | Purpose | Security |
|------------|-------------|---------|----------|
| `users` | userId (Firebase UID) | User profiles | Owner only |
| `personalExpenses` | Auto-generated | Personal finance | Owner only |
| `expenses` | Auto-generated | Shared expenses | Participants only |
| `budgets` | Auto-generated | User budgets | Owner only |
| `financialGoals` | Auto-generated | Savings goals | Owner only |
| `groups` | Auto-generated | Expense groups | Members only |
| `chores` | Auto-generated | Task assignments | Group members |
| `friendships` | Auto-generated | Friend relationships | Participants only |
| `friendRequests` | Auto-generated | Pending friend requests | Sender/receiver |
| `notifications` | Auto-generated | User notifications | Owner only |
| `community_posts` | Auto-generated | Community feed posts | Public/friends |
| `marketplace_items` | Auto-generated | Marketplace listings | Public/friends |
| `room_listings` | Auto-generated | Room rentals | Public/friends |
| `roommate_searches` | Auto-generated | Roommate wanted ads | Public/friends |
| `community_events` | Auto-generated | Community events | Public |
| `reliability_scores` | userId | User reliability metrics | Public read |
| `user_achievements` | Auto-generated | Unlocked achievements | Owner only |
| `activity_events` | Auto-generated | Activity feed events | Public read |

**Total:** 18+ collections

---

## 👤 User

**Collection:** `users`  
**Source:** `src/types/index.ts` (lines 1-65)

```typescript
interface User {
  id: string;                    // Firebase UID
  name: string;                  // Display name
  email: string;                 // Email address
  profilePicture?: string;       // Profile image URL
  phoneNumber?: string;          // Phone number
  
  // Profile fields
  preferredCurrency?: string;    // Primary currency (USD, EUR, etc.)
  location?: string;             // City/location string
  useCase?: 'personal' | 'roommate' | 'group' | 'business';
  
  // Preferences object
  preferences?: {
    currency: string;            // Same as preferredCurrency
    language: string;            // en, es, fr, etc.
    notifications: {
      email: boolean;
      sms: boolean;
      push: boolean;
    };
    privacySettings?: {
      showInCommunity: boolean;
      profileVisibility: 'public' | 'friends' | 'private';
      expenseVisibility: 'public' | 'friends' | 'private';
    };
  };
  
  createdAt: Date;              // Account creation date
  isActive?: boolean;           // Account active status
  
  // Community stats (optional)
  communityStats?: {
    totalExpenses: number;
    totalChores: number;
    totalPoints: number;
    dependencyScore: number;    // 0.0 to 1.0
    reliabilityScore: number;   // 0.0 to 1.0
    activityLevel: 'low' | 'medium' | 'high';
  };
}
```

**Firestore Document:**
```javascript
// users/{userId}
{
  name: "John Doe",
  email: "john@example.com",
  preferredCurrency: "USD",
  location: "New York",
  useCase: "roommate",
  preferences: {
    currency: "USD",
    language: "en",
    notifications: { email: true, sms: false, push: true }
  },
  createdAt: Timestamp,
  isActive: true
}
```

---

## 💰 Expense (Shared)

**Collection:** `expenses`  
**Source:** `src/types/index.ts` (lines 110-140)

```typescript
interface Expense {
  id: string;                    // Document ID
  createdBy: string;             // Creator user ID
  title: string;                 // Expense title
  description?: string;          // Optional details
  amount: number;                // Total amount
  currency: string;              // Currency code (USD, EUR, etc.)
  category: string;              // food, transportation, etc.
  paidBy: string;                // Who paid (user ID)
  splitBetween: string[];        // Participants (user IDs)
  groupId?: string;              // Optional group ID
  date: Date;                    // Expense date
  createdAt: Date;               // Creation timestamp
  isDraft: boolean;              // Draft status
  receipt?: string;              // Receipt image URL
  
  // Split method
  splitMethod?: 'equal' | 'percentage' | 'custom';
  splitPercentages?: { [userId: string]: number };
  splitAmounts?: { [userId: string]: number };
}
```

**Firestore Document:**
```javascript
// expenses/{expenseId}
{
  createdBy: "user1",
  title: "Dinner at Restaurant",
  amount: 120.00,
  currency: "USD",
  category: "food",
  paidBy: "user1",
  splitBetween: ["user1", "user2", "user3", "user4"],
  splitMethod: "equal",
  date: Timestamp,
  createdAt: Timestamp,
  isDraft: false
}
```

**Query Patterns:**
```typescript
// Get expenses where user paid
where("paidBy", "==", userId)

// Get expenses where user is participant
where("splitBetween", "array-contains", userId)

// Note: Use DUAL QUERY for complete results!
// See: /docs/patterns/SYNC_PATTERNS.md#dual-query-pattern
```

---

## 💵 PersonalExpense

**Collection:** `personalExpenses`  
**Source:** `src/types/index.ts` (lines 264-277)

```typescript
interface PersonalExpense {
  id: string;
  title: string;
  amount: number;
  currency: string;
  category: ExpenseCategory | IncomeCategory;
  type: 'expense' | 'income';  // Income or expense
  date: Date;
  description?: string;
  isHomeCountry: boolean;       // True if in home country
  userId: string;               // Owner
  createdAt: Date;
  lockedExchangeRate?: number;  // Exchange rate at time of entry
}
```

**Firestore Document:**
```javascript
// personalExpenses/{expenseId}
{
  title: "Grocery Shopping",
  amount: 85.50,
  currency: "USD",
  category: "groceries",
  type: "expense",
  date: Timestamp,
  isHomeCountry: true,
  userId: "user1",
  createdAt: Timestamp
}
```

---

## 📊 Budget

**Collection:** `budgets`

```typescript
interface Budget {
  id: string;
  category: string;             // Category to budget
  limit: number;                // Budget limit
  spent: number;                // Amount spent
  currency: string;
  period: 'daily' | 'weekly' | 'monthly';
  isHomeCountry: boolean;
  userId: string;
  createdAt: Date;
  alertThreshold: number;       // Percentage (0-100)
  isActive: boolean;
}
```

---

## 🎯 FinancialGoal

**Collection:** `financialGoals`

```typescript
interface FinancialGoal {
  id: string;
  title: string;
  description?: string;
  targetAmount: number;
  currentAmount: number;
  currency: string;
  category: string;
  targetDate: Date;
  userId: string;
  createdAt: Date;
  updatedAt: Date;
  isActive: boolean;
  priority: 'low' | 'medium' | 'high';
  progress: number;             // 0-100
  status: 'active' | 'completed' | 'paused' | 'cancelled';
}
```

---

## 👥 Group

**Collection:** `groups`

```typescript
interface Group {
  id: string;
  name: string;
  description?: string;
  members: string[];            // User IDs
  createdBy: string;
  createdAt: Date;
  isActive?: boolean;
  type?: 'apartment' | 'trip' | 'event' | 'other';
  currency?: string;
  settings?: {
    allowMemberExpenses: boolean;
    requireApproval: boolean;
    splitMethod: 'equal' | 'percentage' | 'amount';
  };
}
```

---

## ⚖️ Balance

**Not stored in Firestore - Calculated on the fly**

```typescript
interface Balance {
  userId: string;
  owes: { [userId: string]: number };      // Money user owes to others
  owedBy: { [userId: string]: number };    // Money others owe to user
}
```

**Calculation:** See `/src/utils/balanceCalculator.ts`

**Usage:**
```typescript
// Calculated from expenses
const balances = calculateBalancesFromExpenses(expenses);

// Get user's balance
const myBalance = balances.find(b => b.userId === currentUser.id);

// Total I owe
const totalOwing = Object.values(myBalance.owes).reduce((sum, amt) => sum + amt, 0);

// Total owed to me
const totalOwed = Object.values(myBalance.owedBy).reduce((sum, amt) => sum + amt, 0);
```

---

## 🏠 Chore

**Collection:** `chores`

```typescript
interface Chore {
  id: string;
  title: string;
  description?: string;
  category: string;
  assignedTo?: string;          // User ID or comma-separated IDs
  groupId: string;
  points: number;
  dueDate?: Date;
  completedAt?: Date;
  completedBy?: string;
  isRecurring: boolean;
  recurringPattern?: 'daily' | 'weekly' | 'monthly';
  rotationType?: 'fixed' | 'rotate' | 'random';
  priorityLevel?: 'low' | 'medium' | 'high' | 'urgent';
  status: 'pending' | 'in_progress' | 'completed' | 'overdue';
  createdBy: string;
  createdAt: Date;
  
  // Grab task system
  choreType: 'individual' | 'group' | 'grab';
  grabStatus?: 'available' | 'claimed' | 'accepted' | 'rejected';
  claimedBy?: string;
}
```

---

## 🌐 CommunityPost

**Collection:** `community_posts`

```typescript
interface CommunityPost {
  id: string;
  userId: string;               // Post creator
  userName: string;
  userReliabilityScore: number;
  
  type: 'accommodation' | 'marketplace' | 'general' | 
        'roommate_search' | 'event' | 'question' | 'announcement';
  title: string;
  content: string;
  images?: string[];
  
  location?: {
    city: string;
    country: string;
  };
  
  isPublic: boolean;
  groupId?: string;             // If shared in group
  
  // Engagement metrics
  likes: number;
  comments: number;
  shares: number;
  views: number;
  
  createdAt: Date;
  updatedAt: Date;
  status: 'active' | 'pending' | 'flagged' | 'removed';
}
```

---

## 🏆 ReliabilityScore

**Collection:** `reliability_scores`  
**Document ID:** userId

```typescript
interface ReliabilityScore {
  id: string;                   // Same as userId
  userId: string;
  userName: string;
  
  score: number;                // Overall score (0-100)
  
  // Component scores
  splitBillScore: number;       // 0-100
  choreScore: number;           // 0-100
  verificationScore: number;    // 0-100
  
  // Detailed metrics
  splitBillMetrics: {
    settlementTimeliness: number;       // % settled within 7 days
    paymentConsistency: number;         // % on-time settlements
    disputeResolutionRate: number;
    averageSettlementDays: number;
    totalSplitExpenses: number;
  };
  
  choreMetrics: {
    completionRate: number;     // % completed
    punctualityScore: number;   // % on-time
    qualityScore: number;
    totalGroupChores: number;
  };
  
  verificationStatus: {
    accountAge: string;
    verificationLevel: 'basic' | 'verified' | 'premium';
    securityBadges: string[];
  };
  
  lastUpdated: Date;
  nextUpdate: Date;
}
```

---

## 📊 Response Formats

### Success Response

```typescript
interface AuthResult {
  success: true;
  user: User;
  message?: string;
}
```

### Error Response

```typescript
interface AuthResult {
  success: false;
  error: string;
  user?: never;
}
```

**Usage:**
```typescript
const result = await authService.signIn(email, password);

if (result.success) {
  const user = result.user; // TypeScript knows user exists
  console.log('Signed in:', user.name);
} else {
  console.error('Error:', result.error); // TypeScript knows error exists
}
```

---

## 🔄 Common Type Patterns

### Optional vs Required

```typescript
// ✅ GOOD - Clear optionality
interface MyData {
  id: string;           // Required
  title: string;        // Required
  description?: string; // Optional
  amount: number;       // Required
  tags?: string[];      // Optional
}

// ❌ AVOID - Everything optional
interface MyData {
  id?: string;
  title?: string;
  // ... harder to work with
}
```

### Union Types

```typescript
// Expense categories
type ExpenseCategory = 
  | 'food' 
  | 'transportation' 
  | 'utilities' 
  | 'entertainment' 
  | 'shopping' 
  | 'other';

// Status fields
type Status = 'active' | 'pending' | 'completed' | 'cancelled';

// Usage
const category: ExpenseCategory = 'food'; // TypeScript validates
```

### Nested Objects

```typescript
interface User {
  id: string;
  preferences: {                // Nested object
    currency: string;
    notifications: {            // Double nested
      email: boolean;
      push: boolean;
    };
  };
}

// Access
const currency = user.preferences.currency;
const emailEnabled = user.preferences.notifications.email;

// Safe access
const currency = user?.preferences?.currency ?? 'USD';
```

---

## 🎯 Data Validation

### Runtime Validation

```typescript
// Validate before Firestore write
import { validateExpenseData } from '../utils/balanceCalculator';

if (!validateExpenseData(expense)) {
  throw new Error('Invalid expense data');
}

await dataSyncService.createExpense(expense);
```

### Type Guards

```typescript
// Check if value is valid type
function isExpense(value: any): value is Expense {
  return (
    typeof value === 'object' &&
    typeof value.id === 'string' &&
    typeof value.amount === 'number' &&
    typeof value.currency === 'string'
  );
}

// Usage
if (isExpense(data)) {
  // TypeScript knows data is Expense
  console.log(data.amount);
}
```

---

## 📖 Full Type Reference

**Complete type definitions:**

**Source File:** `/src/types/index.ts` (1054 lines)

**Major Interfaces:**
- `User` - User profile
- `Expense` - Shared expense
- `PersonalExpense` - Personal finance transaction
- `Budget` - Budget tracking
- `FinancialGoal` - Savings goal
- `Group` - Expense group
- `Balance` - Calculated balance
- `Transaction` - Settlement transaction
- `Chore` - Task assignment
- `CommunityPost` - Community feed post
- `MarketplaceItem` - Marketplace listing
- `RoomListing` - Room rental listing
- `RoommateSearch` - Roommate wanted ad
- `CommunityEvent` - Community event
- `ReliabilityScore` - User reliability metrics
- `FriendRequest` - Friend request
- `Friendship` - Friend relationship

**Navigation Types:**
- `RootStackParamList` - Navigation parameters

**See:** `/src/types/index.ts` for complete definitions

---

## 🔗 Related Documentation

- **Service Usage:** [/docs/reference/SERVICE_USAGE.md](SERVICE_USAGE.md)
- **Type Definitions:** [/src/types/index.ts](../../src/types/index.ts)
- **Architecture:** [/docs/architecture/COMPLETE_CODEBASE_ANALYSIS.md](../architecture/COMPLETE_CODEBASE_ANALYSIS.md)
- **Firestore Schema:** [/docs/reference/FEED_DATABASE_SCHEMA.md](FEED_DATABASE_SCHEMA.md)

---

**Last Updated:** October 13, 2025  
**Maintainer:** Development Team  
**Source of Truth:** `/src/types/index.ts`


