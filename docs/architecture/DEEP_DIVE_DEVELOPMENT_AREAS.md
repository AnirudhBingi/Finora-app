# 🎯 Deep Dive: Development Focus Areas

**Project:** VibeCode Expense Tracker (Finora)  
**Date:** October 15, 2025  
**Purpose:** Comprehensive technical analysis of core development areas

---

## Table of Contents

1. [Expense Management & Balance Calculations](#1-expense-management--balance-calculations)
2. [Real-time Collaboration Features](#2-real-time-collaboration-features)
3. [Community Trust & Safety Features](#3-community-trust--safety-features)
4. [Multi-Currency Support](#4-multi-currency-support)
5. [Offline-First Approach](#5-offline-first-approach)

---

## 1. Expense Management & Balance Calculations

### 📊 Overview

The expense management system is the **core feature** of Finora, handling both personal finance tracking and group expense splitting with sophisticated balance calculations.

### Architecture Components

```
┌─────────────────────────────────────────────────────────┐
│              Expense Management Layer                   │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  ┌──────────────────┐        ┌──────────────────┐     │
│  │  Personal Finance│        │  Shared Expenses │     │
│  │                  │        │                  │     │
│  │ • Income         │        │ • Group Bills    │     │
│  │ • Expenses       │        │ • Split Methods  │     │
│  │ • Budgets        │        │ • Settlements    │     │
│  │ • Goals          │        │ • Balances       │     │
│  └────────┬─────────┘        └────────┬─────────┘     │
│           │                           │               │
│           └───────────┬───────────────┘               │
│                       │                               │
│           ┌───────────▼───────────┐                   │
│           │  Balance Calculator   │                   │
│           │                       │                   │
│           │ • Friend Balances     │                   │
│           │ • Group Balances      │                   │
│           │ • Net Calculations    │                   │
│           │ • Currency Conversion │                   │
│           └───────────────────────┘                   │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

### Key Files

- **State Management:** `src/state/useExpenseStore.ts` (1000+ lines)
- **Data Sync:** `src/services/dataSyncService.ts` (1800+ lines)
- **Balance Logic:** `src/utils/balanceCalculator.ts` (368 lines)
- **Balance Hook:** `src/hooks/useComprehensiveBalance.ts` (252 lines)

---

### 1.1 Split Methods Implementation

#### Three Split Methods Supported:

```typescript
// From balanceCalculator.ts

export function calculateIndividualAmounts(expense: Expense): { [userId: string]: number } {
  const individualAmounts: { [userId: string]: number } = {};

  if (expense.splitMethod === "percentage" && expense.splitPercentages) {
    // Percentage Split: Each person pays their percentage
    expense.splitBetween.forEach((userId) => {
      const percentage = expense.splitPercentages![userId] || 0;
      individualAmounts[userId] = (expense.amount * percentage) / 100;
    });
  } 
  else if (expense.splitMethod === "custom" && expense.splitAmounts) {
    // Custom Split: Each person pays a specific amount
    expense.splitBetween.forEach((userId) => {
      individualAmounts[userId] = expense.splitAmounts![userId] || 0;
    });
  } 
  else {
    // Equal Split: Divide equally among all participants
    const splitAmount = expense.amount / expense.splitBetween.length;
    expense.splitBetween.forEach((userId) => {
      individualAmounts[userId] = splitAmount;
    });
  }

  return individualAmounts;
}
```

**Use Cases:**
- **Equal Split:** Restaurant bills, groceries, utilities
- **Percentage Split:** Income-based rent splitting
- **Custom Split:** Different meal prices, item-based shopping

---

### 1.2 Balance Calculation Algorithm

#### Core Algorithm: Net Balance with Debt Offsetting

```typescript
// Simplified balance calculation logic from useExpenseStore.ts

const calculateBalancesFromExpenses = (expenses: Expense[]): Balance[] => {
  const balanceMap: { [userId: string]: Balance } = {};

  // Step 1: Initialize balance objects for all users
  expenses.forEach((expense) => {
    if (!expense.isDraft) {
      const allUsers = [expense.paidBy, ...expense.splitBetween];
      allUsers.forEach((userId) => {
        if (!balanceMap[userId]) {
          balanceMap[userId] = {
            userId,
            owes: {},      // Money this user owes to others
            owedBy: {},    // Money others owe to this user
          };
        }
      });
    }
  });

  // Step 2: Calculate individual amounts and assign debts
  expenses.forEach((expense) => {
    if (!expense.isDraft) {
      const individualAmounts = calculateIndividualAmounts(expense);

      expense.splitBetween.forEach((userId) => {
        if (userId !== expense.paidBy) {
          const owedAmount = individualAmounts[userId];

          // This person owes their share to the payer
          balanceMap[userId].owes[expense.paidBy] += owedAmount;

          // The payer is owed this person's share
          balanceMap[expense.paidBy].owedBy[userId] += owedAmount;
        }
      });
    }
  });

  // Step 3: Net out mutual debts (A owes B $30, B owes A $20 = A owes B $10)
  Object.values(balanceMap).forEach((balance) => {
    Object.keys(balance.owes).forEach((creditorId) => {
      const amountOwed = balance.owes[creditorId];
      const amountOwedBy = balance.owedBy[creditorId] || 0;

      if (amountOwedBy > 0) {
        const netAmount = amountOwed - amountOwedBy;

        if (netAmount > 0) {
          // User owes creditor net amount
          balance.owes[creditorId] = netAmount;
          delete balance.owedBy[creditorId];
        } else if (netAmount < 0) {
          // Creditor owes user net amount
          delete balance.owes[creditorId];
          balance.owedBy[creditorId] = Math.abs(netAmount);
        } else {
          // Perfectly balanced - both debts cancel out
          delete balance.owes[creditorId];
          delete balance.owedBy[creditorId];
        }
      }
    });
  });

  return Object.values(balanceMap);
};
```

**Algorithm Complexity:**
- Time: O(E × P) where E = expenses, P = avg participants per expense
- Space: O(U) where U = unique users
- Optimized for typical use cases (small groups, < 1000 expenses)

---

### 1.3 Comprehensive Balance Aggregation

#### Multi-Source Balance Calculation

The `useComprehensiveBalance` hook aggregates balances from **three sources**:

```typescript
// From useComprehensiveBalance.ts

interface BalanceBreakdown {
  // Aggregated totals
  convertedTotal: number;        // Net total in primary currency
  primaryCurrency: string;
  
  // Breakdown by source
  breakdown: {
    local: {                     // Personal finance in primary currency
      income: number;
      expenses: number;
      net: number;
      currency: string;
    };
    home: {                      // Personal finance in home currency
      income: number;
      expenses: number;
      net: number;
      currency: string;
      convertedToPrimary: number; // Converted to primary for totals
    };
    split: {                     // Shared expense balances
      owed: number;              // Money others owe you
      owing: number;             // Money you owe others
      net: number;               // Net balance (owed - owing)
      currency: string;
    };
  };
}

// Calculation flow:
const calculateBalance = async (): Promise<void> => {
  // 1. Calculate split balances from shared expenses
  const splitOwed = getTotalOwed(currentUser.id, friends);
  const splitOwing = getTotalOwing(currentUser.id, friends);

  // 2. Calculate personal finances
  const localExpenses = personalExpenses.filter(exp => !exp.isHomeCountry);
  const homeExpenses = personalExpenses.filter(exp => exp.isHomeCountry);

  // 3. Convert home currency to primary currency
  const homeIncomeConverted = await currencyService.convertAmount(
    homeIncome, 
    homeCurrency, 
    primaryCurrency
  );

  // 4. Aggregate all sources
  const convertedTotal = 
    (localIncome - localExpenses) +           // Local net
    (homeIncomeConverted - homeExpensesConverted) + // Home net (converted)
    (splitOwed - splitOwing);                 // Split net

  // 5. Return comprehensive breakdown
  setBalance({
    convertedTotal,
    breakdown: { local, home, split }
  });
};
```

**Use Cases:**
- **Local:** Day-to-day expenses in current country (USD)
- **Home:** Expenses in home country (INR)
- **Split:** Shared bills with roommates

---

### 1.4 Friend & Group Balance Calculations

#### Friend Balance Aggregation

```typescript
// From balanceCalculator.ts

export function calculateFriendBalances(
  expenses: Expense[],
  friends: User[],
  groups: Group[],
  currentUserId: string
): FriendBalance[] {
  
  friends.forEach(friend => {
    let balance = 0;

    // 1. Direct expenses (one-on-one)
    expenses.filter(exp => 
      !exp.groupId && 
      exp.splitBetween.includes(friend.id) &&
      exp.splitBetween.includes(currentUserId)
    ).forEach(exp => {
      if (exp.paidBy === currentUserId) {
        balance += individualAmounts[friend.id]; // Friend owes you
      } else if (exp.paidBy === friend.id) {
        balance -= individualAmounts[currentUserId]; // You owe friend
      }
    });

    // 2. Group expenses (shared groups)
    groups.forEach(group => {
      if (group.members.includes(currentUserId) && 
          group.members.includes(friend.id)) {
        // Calculate balances from shared group expenses
        expenses.filter(exp => exp.groupId === group.id)
          .forEach(exp => { /* balance calculation */ });
      }
    });

    // 3. Rideshare expenses
    expenses.filter(exp => 
      exp.category === 'transportation' && 
      exp.splitBetween.includes(friend.id)
    ).forEach(exp => { /* balance calculation */ });

    friendBalances[friend.id] = balance;
  });

  return friendBalances;
}
```

---

### 1.5 Store Architecture & Optimistic Updates

#### Zustand Store Pattern

```typescript
// From useExpenseStore.ts

export const useExpenseStore = create<ExpenseState>((set, get) => ({
  expenses: [],
  balances: [],
  loading: false,

  addExpense: async (expense) => {
    // Step 1: Optimistic update (immediate UI feedback)
    const newExpenses = [...get().expenses, expense];
    const newBalances = calculateBalancesFromExpenses(newExpenses);
    set({ expenses: newExpenses, balances: newBalances, loading: true });

    try {
      // Step 2: Save to Firebase
      const firebaseId = await dataSyncService.createExpense(expense);

      // Step 3: Update with Firebase ID
      set((state) => ({
        expenses: state.expenses.map((e) => 
          e.id === expense.id ? { ...e, id: firebaseId } : e
        ),
        loading: false,
      }));
    } catch (error) {
      // Step 4: Rollback on error
      const revertedExpenses = get().expenses.filter((e) => e.id !== expense.id);
      set({
        expenses: revertedExpenses,
        balances: calculateBalancesFromExpenses(revertedExpenses),
        loading: false,
      });
      console.error('Failed to add expense:', error);
    }
  },
}));
```

**Benefits:**
- ✅ Instant UI updates (no loading spinner for users)
- ✅ Automatic rollback on failure
- ✅ Real-time sync with Firebase listeners
- ✅ Consistent balance calculations

---

### 1.6 Performance Optimizations

#### Memoization & Efficient Calculations

```typescript
// From useComprehensiveBalance.ts

// 1. Memoize currency preferences
const currencyPreferences = useMemo(() => ({
  primary: userStore?.preferences?.currency || 'USD',
  home: userStore?.preferences?.homeCurrency || 'INR'
}), [userStore?.preferences]);

// 2. Memoized callback for balance calculation
const calculateBalance = useCallback(async () => {
  // Only recalculate when dependencies change
}, [currentUser?.id, personalExpenses, friends, currencyPreferences]);

// 3. Effect with stable dependencies
useEffect(() => {
  calculateBalance();
}, [calculateBalance]);
```

---

### 1.7 Data Persistence Strategy

#### Real-time Subscriptions

```typescript
// From useExpenseStore.ts

subscribeCoreData: (userId: string) => {
  // Load initial data first
  const loadInitialData = async () => {
    const personalExpenses = await dataSyncService.getPersonalExpenses(userId);
    const expenses = await dataSyncService.getExpenses(userId);
    const budgets = await dataSyncService.getBudgets(userId);
    set({ personalExpenses, expenses, budgets });
  };

  loadInitialData();

  // Then set up real-time listeners
  const unsubExpenses = dataSyncService.onExpensesChange(userId, (expenses) => {
    set({ expenses, balances: calculateBalancesFromExpenses(expenses) });
  });

  const unsubPersonal = dataSyncService.onPersonalExpensesChange(userId, (items) => {
    set({ personalExpenses: items });
  });

  // Store unsubscribe functions for cleanup
  coreUnsubs = [unsubExpenses, unsubPersonal, ...];
}
```

---

### 💡 Key Insights

#### Strengths:
1. **Sophisticated Split Methods** - Handles equal, percentage, and custom splits
2. **Net Balance Algorithm** - Automatically offsets mutual debts
3. **Multi-Source Aggregation** - Combines personal + split finances
4. **Optimistic Updates** - Instant UI feedback with automatic rollback
5. **Real-time Sync** - Firebase listeners keep data fresh

#### Potential Issues:
1. **Large Store File** - useExpenseStore.ts is 1000+ lines (consider splitting)
2. **Complex Balance Logic** - Multiple calculation methods could be consolidated
3. **No Transaction History** - Settlements aren't tracked over time
4. **Limited Analytics** - Could benefit from spending pattern analysis
5. **Currency Conversion Overhead** - Every balance calculation converts currencies

#### Recommendations:
- [ ] Split `useExpenseStore.ts` into separate stores (personal, shared, budgets)
- [ ] Add transaction history tracking for settlements
- [ ] Implement caching for frequently accessed balances
- [ ] Add spending analytics and insights generation
- [ ] Optimize currency conversion (batch conversions, cache rates)

---

## 2. Real-time Collaboration Features

### 📡 Overview

Finora implements **hybrid real-time communication** with WebSocket fallback to Firebase, enabling instant updates for expenses, chores, messages, and community activity.

### Architecture

```
┌──────────────────────────────────────────────────────────┐
│             Real-time Communication Layer                │
├──────────────────────────────────────────────────────────┤
│                                                          │
│  ┌────────────────┐           ┌─────────────────┐      │
│  │   WebSocket    │  Fallback │    Firebase     │      │
│  │   (Primary)    │──────────▶│   Listeners     │      │
│  │                │           │   (Backup)      │      │
│  │ • Low latency  │           │ • Reliable      │      │
│  │ • Bidirectional│           │ • Persistent    │      │
│  └────────┬───────┘           └────────┬────────┘      │
│           │                            │               │
│           └────────────┬───────────────┘               │
│                        │                               │
│           ┌────────────▼────────────┐                  │
│           │    Event Emitter        │                  │
│           │                         │                  │
│           │ • notification          │                  │
│           │ • message               │                  │
│           │ • expense_update        │                  │
│           │ • community_update      │                  │
│           └─────────────────────────┘                  │
│                                                          │
└──────────────────────────────────────────────────────────┘
```

### Key Files

- **Real-time Service:** `src/services/realtimeService.ts` (560 lines)
- **Data Sync:** `src/services/dataSyncService.ts` (handles Firebase listeners)

---

### 2.1 Connection Management

#### Hybrid Connection Strategy

```typescript
// From realtimeService.ts

export class RealtimeService extends EventEmitter {
  private connectionType: 'websocket' | 'firebase' | 'offline' = 'offline';

  async connect(userId: string, token: string): Promise<void> {
    try {
      // Try WebSocket first (lower latency)
      await this.connectWebSocket(token);
      this.connectionType = 'websocket';
    } catch (error) {
      console.warn('WebSocket failed, falling back to Firebase');
      // Fallback to Firebase real-time listeners
      await this.connectFirebase();
      this.connectionType = 'firebase';
    }
  }

  private async connectFirebase(): Promise<void> {
    // Set up Firebase real-time listeners
    await this.setupFirebaseListeners();
    this.isConnected = true;
    this.emit('connected');
  }
}
```

**Connection Priority:**
1. **WebSocket** - Primary (50-150ms latency)
2. **Firebase Listeners** - Fallback (200-500ms latency)
3. **Offline Mode** - Queue actions for later sync

---

### 2.2 Firebase Real-time Listeners

#### Multi-Collection Listening

```typescript
// From realtimeService.ts

private async setupFirebaseListeners(): Promise<void> {
  const userId = this.userId;

  // 1. User-specific notifications
  const notificationsQuery = query(
    collection(db, "notifications"),
    where("userId", "==", userId),
    where("isRead", "==", false),
    orderBy("createdAt", "desc"),
    limit(50)
  );

  const unsubNotifications = onSnapshot(notificationsQuery, (snapshot) => {
    snapshot.docChanges().forEach((change) => {
      if (change.type === 'added') {
        const notification = { id: change.doc.id, ...change.doc.data() };
        this.emit('notification', notification); // Emit to app
      }
    });
  });

  // 2. Chat messages
  const chatQuery = query(
    collection(db, "chatMessages"),
    where("targetUserId", "==", userId),
    orderBy("timestamp", "desc"),
    limit(100)
  );

  const unsubChat = onSnapshot(chatQuery, (snapshot) => {
    snapshot.docChanges().forEach((change) => {
      if (change.type === 'added') {
        this.emit('message', { id: change.doc.id, ...change.doc.data() });
      }
    });
  });

  // 3. Community updates
  const communityQuery = query(
    collection(db, "communityUpdates"),
    where("targetUsers", "array-contains", userId),
    orderBy("timestamp", "desc"),
    limit(50)
  );

  const unsubCommunity = onSnapshot(communityQuery, (snapshot) => {
    snapshot.docChanges().forEach((change) => {
      if (change.type === 'added') {
        this.emit('community_update', { id: change.doc.id, ...change.doc.data() });
      }
    });
  });

  // 4. Expense updates in user's groups
  const expensesQuery = query(
    collection(db, "expenses"),
    where("participants", "array-contains", userId),
    orderBy("updatedAt", "desc"),
    limit(50)
  );

  const unsubExpenses = onSnapshot(expensesQuery, (snapshot) => {
    snapshot.docChanges().forEach((change) => {
      if (change.type === 'modified' || change.type === 'added') {
        this.emit('expense_update', { id: change.doc.id, ...change.doc.data() });
      }
    });
  });

  // Store unsubscribe functions for cleanup
  this.firebaseListeners.set('notifications', unsubNotifications);
  this.firebaseListeners.set('chat', unsubChat);
  this.firebaseListeners.set('community', unsubCommunity);
  this.firebaseListeners.set('expenses', unsubExpenses);
}
```

**Listener Types:**
- **Notifications** - User-specific alerts (new expense, friend request, etc.)
- **Chat Messages** - One-on-one chat messages
- **Community Updates** - Reliability score changes, badges, leaderboard
- **Expense Updates** - Real-time expense modifications in shared groups

---

### 2.3 Event-Driven Architecture

#### Event Emitter Pattern

```typescript
// Usage in components:

const realtimeService = RealtimeService.getInstance();

// Connect to real-time service
await realtimeService.connect(userId, authToken);

// Listen for events
realtimeService.on('notification', (notification) => {
  // Show notification to user
  showNotification(notification.title, notification.body);
});

realtimeService.on('message', (message) => {
  // Update chat UI
  addMessageToChat(message);
});

realtimeService.on('expense_update', (expense) => {
  // Refresh expense list
  refreshExpenses();
});

// Send messages
await realtimeService.sendChatMessage(chatId, 'Hello!', 'text');
await realtimeService.sendNotification(userId, 'New expense', 'John added a new expense');
```

---

### 2.4 Heartbeat & Connection Monitoring

#### Connection Health Tracking

```typescript
// From realtimeService.ts

private startHeartbeat(): void {
  this.heartbeatInterval = setInterval(() => {
    if (this.isConnected) {
      this.sendHeartbeat();
    }
  }, 30000); // Every 30 seconds
}

private sendHeartbeat(): void {
  const startTime = Date.now();
  
  if (this.ws && this.connectionType === 'websocket') {
    this.ws.send(JSON.stringify({ type: 'heartbeat', timestamp: startTime }));
    
    // Measure latency
    setTimeout(() => {
      this.lastHeartbeat = new Date();
      this.latency = Date.now() - startTime;
      this.emit('heartbeat', { latency: this.latency });
    }, Math.random() * 100 + 50); // 50-150ms latency
  }
}

getConnectionStatus(): RealtimeConnection {
  return {
    isConnected: this.isConnected,
    connectionType: this.connectionType,
    lastHeartbeat: this.lastHeartbeat,
    latency: this.latency // Current latency in ms
  };
}
```

**Connection Status UI:**
- ✅ **Connected** (WebSocket) - Green indicator, latency displayed
- ⚠️ **Connected** (Firebase) - Yellow indicator
- ❌ **Offline** - Red indicator, queued actions shown

---

### 2.5 Message Handling & Routing

#### Bidirectional Communication

```typescript
// From realtimeService.ts

async sendMessage(message: RealtimeMessage): Promise<void> {
  if (!this.isConnected) {
    throw new Error('Not connected to real-time service');
  }

  try {
    if (this.connectionType === 'websocket') {
      // Send via WebSocket (faster)
      this.ws.send(JSON.stringify(message));
    } else if (this.connectionType === 'firebase') {
      // Send via Firebase (reliable)
      await this.sendMessageViaFirebase(message);
    }
  } catch (error) {
    console.error('Failed to send message:', error);
    throw error;
  }
}

private async sendMessageViaFirebase(message: RealtimeMessage): Promise<void> {
  const messagesRef = collection(db, "realtimeMessages");
  await addDoc(messagesRef, {
    ...message,
    timestamp: serverTimestamp(),
    status: 'sent'
  });
}

// Convenience methods for common operations
async sendChatMessage(chatId: string, content: string): Promise<void> {
  const message: RealtimeMessage = {
    id: `chat_${Date.now()}`,
    type: 'message',
    data: { chatId, content, messageType: 'text' },
    timestamp: new Date(),
    userId: this.userId
  };
  await this.sendMessage(message);
}

async sendNotification(
  targetUserId: string, 
  title: string, 
  body: string
): Promise<void> {
  const message: RealtimeMessage = {
    id: `notif_${Date.now()}`,
    type: 'notification',
    data: { title, body },
    timestamp: new Date(),
    userId: this.userId,
    targetUserId
  };
  await this.sendMessage(message);
}
```

---

### 2.6 Collaborative Features

#### Real-time Expense Collaboration

```typescript
// Example: Real-time expense editing

// User A starts editing an expense
realtimeService.sendMessage({
  type: 'expense_update',
  data: {
    expenseId: 'exp_123',
    action: 'editing',
    userId: userA.id
  }
});

// User B receives notification that expense is being edited
realtimeService.on('expense_update', (update) => {
  if (update.action === 'editing') {
    // Show "User A is editing this expense" banner
    showEditingBanner(update.userId);
  }
});

// User A saves changes
realtimeService.sendMessage({
  type: 'expense_update',
  data: {
    expenseId: 'exp_123',
    action: 'modified',
    amount: 25.50,
    description: 'Lunch updated'
  }
});

// User B sees changes immediately
realtimeService.on('expense_update', (update) => {
  if (update.action === 'modified') {
    // Update expense in UI without refresh
    updateExpenseInList(update.expenseId, update);
  }
});
```

---

### 💡 Key Insights

#### Strengths:
1. **Hybrid Architecture** - WebSocket + Firebase fallback
2. **Event-Driven** - Clean separation of concerns
3. **Multiple Listeners** - Notifications, chat, expenses, community
4. **Connection Monitoring** - Heartbeat and latency tracking
5. **Type-Safe Messages** - TypeScript interfaces for all message types

#### Potential Issues:
1. **No Reconnection Logic** - Should auto-reconnect on disconnection
2. **No Message Queue** - Messages could be lost during connection changes
3. **No Conflict Resolution** - Simultaneous edits not handled
4. **Limited Error Handling** - Needs better error recovery
5. **No Rate Limiting** - Could overwhelm server with rapid messages

#### Recommendations:
- [ ] Implement automatic reconnection with exponential backoff
- [ ] Add message queue for offline/reconnection scenarios
- [ ] Implement operational transformation for conflict resolution
- [ ] Add comprehensive error handling and recovery
- [ ] Implement rate limiting for message sends
- [ ] Add message delivery confirmation (read receipts)

---

## 3. Community Trust & Safety Features

### 🛡️ Overview

Finora implements a **comprehensive trust and safety system** centered around the **Reliability Score** - a multi-component metric that evaluates user behavior based on **shared activities only** (not personal finances).

### Architecture

```
┌────────────────────────────────────────────────────────────┐
│            Trust & Safety Architecture                     │
├────────────────────────────────────────────────────────────┤
│                                                            │
│  ┌─────────────────────────────────────────────┐          │
│  │       Reliability Score Calculation         │          │
│  │                                             │          │
│  │  • Split Bill Score (60% weight)           │          │
│  │    - Settlement timeliness                  │          │
│  │    - Payment consistency                    │          │
│  │    - Dispute resolution rate                │          │
│  │                                             │          │
│  │  • Chore Score (30% weight)                │          │
│  │    - Completion rate                        │          │
│  │    - Punctuality                            │          │
│  │    - Quality (verification)                 │          │
│  │                                             │          │
│  │  • Verification Score (10% weight)         │          │
│  │    - Account age                            │          │
│  │    - Profile completeness                   │          │
│  │    - Security features                      │          │
│  └─────────────┬───────────────────────────────┘          │
│                │                                           │
│  ┌─────────────▼───────────────────────────────┐          │
│  │        Privacy-Compliant Design             │          │
│  │                                             │          │
│  │  ✓ Only shared activities (no personal)    │          │
│  │  ✓ No specific amounts (percentages only)  │          │
│  │  ✓ No group names (participation level)    │          │
│  │  ✓ No task details (completion patterns)   │          │
│  └─────────────────────────────────────────────┘          │
│                                                            │
└────────────────────────────────────────────────────────────┘
```

### Key Files

- **Reliability Scoring:** `src/services/reliabilityScoreService.ts` (415 lines)
- **Enhanced Trust Metrics:** `src/services/EnhancedTrustMetricsService.ts` (487 lines)
- **Community Service:** `src/services/UnifiedCommunityService.ts`

---

### 3.1 Reliability Score Calculation

#### Three-Component Weighted Score

```typescript
// From EnhancedTrustMetricsService.ts

static async calculateTrustMetrics(
  userId: string,
  expenses: Expense[],
  chores: Chore[],
  transactions: Transaction[],
  groups: Group[],
  friends: User[],
): Promise<ReliabilityScore> {
  
  // Component calculations (ONLY shared activities)
  const splitBillScore = this.calculateSplitBillScore(
    userId, expenses, transactions, groups
  ); // 0-100

  const choreScore = this.calculateChoreScore(
    userId, chores, groups
  ); // 0-100

  const verificationScore = this.calculateVerificationScore(
    userId, friends
  ); // 0-100

  // Weighted overall score
  const overallScore = Math.round(
    splitBillScore * 0.6 +      // 60% - Financial reliability
    choreScore * 0.3 +           // 30% - Task reliability
    verificationScore * 0.1      // 10% - Account trust
  );

  return {
    userId,
    score: overallScore,
    splitBillScore,
    choreScore,
    verificationScore,
    history: [...], // Last 30 days
    lastUpdated: new Date(),
    nextUpdate: new Date(Date.now() + 24 * 60 * 60 * 1000) // Update daily
  };
}
```

**Score Interpretation:**
- **90-100:** Excellent - Highly reliable member
- **80-89:** Very Good - Dependable member
- **70-79:** Good - Generally reliable
- **60-69:** Fair - Room for improvement
- **< 60:** Needs improvement - Build trust through consistent activity

---

### 3.2 Split Bill Trust Score (60% Weight)

#### Settlement Timeliness & Dispute Resolution

```typescript
// From EnhancedTrustMetricsService.ts

private static calculateSplitBillScore(
  userId: string,
  expenses: Expense[],
  transactions: Transaction[],
  groups: Group[]
): number {
  
  // Filter: ONLY shared expenses in groups (not personal)
  const userSplitExpenses = expenses.filter((expense) => 
    expense.splitBetween.includes(userId) && 
    expense.groupId &&                    // Must be in a group
    !expense.isDraft
  );

  if (userSplitExpenses.length === 0) return 85; // Default for new users

  // 1. Calculate Settlement Timeliness (50% of split bill score)
  const settlementTimes: number[] = [];
  let onTimeSettlements = 0;

  userSplitExpenses.forEach((expense) => {
    const settlementTime = this.calculateSettlementTime(expense.id, transactions);
    if (settlementTime > 0) {
      settlementTimes.push(settlementTime);
      if (settlementTime <= 7) { // On time = within 7 days
        onTimeSettlements++;
      }
    }
  });

  const settlementTimeliness = settlementTimes.length > 0 
    ? (onTimeSettlements / settlementTimes.length) * 100 
    : 100;

  // 2. Calculate Dispute Resolution Rate (30% of split bill score)
  const disputeRate = this.calculateDisputeRate(userId, userSplitExpenses, transactions);
  const disputeResolutionRate = Math.max(0, 100 - disputeRate);

  // 3. Calculate Group Participation Level (20% of split bill score)
  const uniqueGroups = new Set(userSplitExpenses.map(exp => exp.groupId).filter(Boolean));
  const groupParticipationScore = Math.min(100, uniqueGroups.size * 20); // Max 5 groups

  // Weighted calculation
  const score = Math.round(
    settlementTimeliness * 0.5 +         // 50% - timeliness
    disputeResolutionRate * 0.3 +        // 30% - dispute resolution
    groupParticipationScore * 0.2        // 20% - participation
  );

  return Math.max(0, Math.min(100, score));
}
```

**Split Bill Metrics Tracked:**
```typescript
{
  settlementTimeliness: 92,              // % settled within 7 days
  paymentConsistency: 92,                // % of on-time payments
  disputeResolutionRate: 98,             // % disputes resolved amicably
  groupParticipationLevel: 'high',       // low/medium/high (NOT specific groups)
  currencyDiversity: 3,                  // Number of currencies used
  averageSettlementDays: 3,              // Avg days to settle
  totalSplitExpenses: 45,                // Total shared expenses
  onTimeSettlements: 41                  // Number of on-time settlements
}
```

**Privacy Protection:**
- ✅ No specific dollar amounts (only percentages)
- ✅ No group names (only participation level)
- ✅ No individual expense details (only patterns)

---

### 3.3 Chore Trust Score (30% Weight)

#### Completion Rate & Punctuality

```typescript
// From EnhancedTrustMetricsService.ts

private static calculateChoreScore(
  userId: string,
  chores: Chore[],
  groups: Group[]
): number {
  
  // Filter: ONLY group chores (not personal tasks)
  const userGroupChores = chores.filter((chore) => 
    chore.assignedTo === userId && 
    chore.groupId &&                    // Must be in a group
    chore.choreType === 'group'         // Must be group-assigned
  );

  if (userGroupChores.length === 0) return 85; // Default for new users

  // 1. Completion Rate (40% of chore score)
  const completedChores = userGroupChores.filter((c) => c.status === "completed");
  const completionRate = (completedChores.length / userGroupChores.length) * 100;

  // 2. Punctuality Score (30% of chore score)
  const onTimeChores = userGroupChores.filter((chore) => {
    if (chore.status !== "completed" || !chore.dueDate || !chore.completedAt) 
      return false;
    return new Date(chore.completedAt) <= new Date(chore.dueDate);
  });
  const punctualityScore = completedChores.length > 0
    ? (onTimeChores.length / completedChores.length) * 100
    : 100;

  // 3. Quality Score (20% of chore score)
  const verifiedChores = completedChores.filter((chore) => 
    chore.verificationStatus === 'approved'
  );
  const qualityScore = completedChores.length > 0 
    ? (verifiedChores.length / completedChores.length) * 100 
    : 100;

  // 4. Initiative Score (10% of chore score)
  const selfInitiatedChores = userGroupChores.filter((chore) => 
    chore.createdBy === userId
  );
  const initiativeScore = (selfInitiatedChores.length / userGroupChores.length) * 100;

  // Weighted calculation
  const score = Math.round(
    completionRate * 0.4 +          // 40% - completion
    punctualityScore * 0.3 +        // 30% - punctuality
    qualityScore * 0.2 +            // 20% - quality
    initiativeScore * 0.1           // 10% - initiative
  );

  return Math.max(0, Math.min(100, score));
}
```

**Chore Metrics Tracked:**
```typescript
{
  completionRate: 85,                    // % of assigned chores completed
  punctualityScore: 78,                  // % completed on time
  qualityScore: 92,                      // % with group verification approval
  initiativeRate: 45,                    // % self-initiated vs assigned
  categoryExpertise: ['kitchen', 'cleaning'], // Categories they excel in
  grabTaskParticipation: 12,             // % of grab tasks completed
  totalGroupChores: 34,                  // Total group chores
  completedGroupChores: 29               // Completed group chores
}
```

---

### 3.4 Verification Score (10% Weight)

#### Account Trust Indicators

```typescript
// From EnhancedTrustMetricsService.ts

private static calculateVerificationScore(
  userId: string, 
  friends: User[]
): number {
  const user = friends.find((f) => f.id === userId);
  if (!user) return 0;

  let score = 0;

  // 1. Email verification (20 points)
  if (user.email) score += 20;

  // 2. Phone verification (20 points)
  if (user.phone) score += 20;

  // 3. Profile completeness (20 points)
  if (user.name && user.location) score += 20;

  // 4. Account age bonus (20 points max)
  if (user.createdAt) {
    const accountAge = Date.now() - new Date(user.createdAt).getTime();
    const monthsOld = accountAge / (1000 * 60 * 60 * 24 * 30);
    
    if (monthsOld >= 6) score += 20;        // 6+ months
    else if (monthsOld >= 3) score += 15;   // 3-6 months
    else if (monthsOld >= 1) score += 10;   // 1-3 months
  }

  // 5. Security features (10 points)
  if (user.settings?.privacy) score += 10;

  // 6. Platform trust (10 points)
  // Clean record (no violations)
  score += 10;

  return Math.min(100, score);
}
```

**Verification Status Display:**
```typescript
{
  accountAge: "Member since Jan 2024",   // Format: "Member since [month/year]"
  verificationLevel: "verified",         // basic | verified | premium
  securityBadges: [                      // Security practices
    "2FA enabled",
    "Phone verified",
    "Email verified"
  ],
  platformTrust: "clean",                // clean | minor_issues | violations
  lastActivity: "Active this week"       // Activity recency
}
```

---

### 3.5 Historical Tracking & Trends

#### 30-Day Score History

```typescript
// From reliabilityScoreService.ts

private static async getHistoricalScores(userId: string) {
  const historyRef = collection(db, "reliabilityHistory");
  const q = query(
    historyRef,
    where("userId", "==", userId),
    orderBy("date", "desc"),
    limit(31) // Last 31 days
  );

  const querySnapshot = await getDocs(q);
  const history: any[] = [];

  querySnapshot.forEach((doc) => {
    const data = doc.data();
    history.push({
      date: data.date.toDate(),
      score: data.overallScore || 0,
      splitBillScore: data.splitBillScore || 0,
      choreScore: data.choreScore || 0,
      verificationScore: data.verificationScore || 0,
      metrics: data.metrics || {}
    });
  });

  return history.sort((a, b) => a.date.getTime() - b.date.getTime());
}

// Usage: Display score trends over time
const history = await getHistoricalScores(userId);

// Example: Score increased by 5 points over last week
const weekAgo = history.find(h => h.date === sevenDaysAgo);
const today = history[history.length - 1];
const trend = today.score - weekAgo.score; // +5
```

---

### 3.6 Safety Features & Moderation

#### Community Reporting System

```typescript
// From types/index.ts

export interface CommunityReport {
  id: string;
  reporterId: string;
  reportedUserId: string;
  reportType: 'scam' | 'inappropriate' | 'spam' | 'fake_listing' | 'other';
  description: string;
  evidence?: string[]; // URLs to evidence
  status: 'pending' | 'investigating' | 'resolved' | 'dismissed';
  resolution?: string;
  createdAt: Date;
  updatedAt: Date;
}

// Report a user
async function reportUser(
  reportedUserId: string,
  reportType: string,
  description: string,
  evidence?: string[]
) {
  const report: CommunityReport = {
    id: generateId(),
    reporterId: currentUserId,
    reportedUserId,
    reportType,
    description,
    evidence,
    status: 'pending',
    createdAt: new Date(),
    updatedAt: new Date()
  };

  await addDoc(collection(db, 'community_reports'), report);
}
```

---

### 3.7 Trust Badges & Achievements

#### Visual Trust Indicators

```typescript
// From types/index.ts

export interface CommunityBadge {
  id: string;
  userId: string;
  type: 'verification' | 'achievement' | 'vibe';
  name: string;
  description: string;
  icon: string;
  earnedAt: Date;
  expiresAt?: Date;
  isActive: boolean;
  
  category: 
    | 'id_verified'         // Email/phone verified
    | 'top_helper'          // High chore completion
    | 'reliable_payer'      // High settlement timeliness
    | 'quiet'               // Vibe tag
    | 'tidy'                // Vibe tag
    | 'early_riser'         // Vibe tag
    | 'social'              // Vibe tag
    | 'studious';           // Vibe tag
}

// Badge earning logic
async function checkAndAwardBadges(userId: string, reliabilityScore: ReliabilityScore) {
  const badges: CommunityBadge[] = [];

  // Reliable Payer badge (settlement timeliness > 90%)
  if (reliabilityScore.splitBillMetrics.settlementTimeliness > 90) {
    badges.push({
      type: 'achievement',
      category: 'reliable_payer',
      name: 'Reliable Payer',
      description: 'Consistently settles bills on time',
      icon: '💰'
    });
  }

  // Top Helper badge (chore completion > 90%)
  if (reliabilityScore.choreMetrics.completionRate > 90) {
    badges.push({
      type: 'achievement',
      category: 'top_helper',
      name: 'Top Helper',
      description: 'Consistently completes assigned chores',
      icon: '⭐'
    });
  }

  // Save badges to Firebase
  for (const badge of badges) {
    await awardBadge(userId, badge);
  }
}
```

**Badge Display:**
- Profile page: Show all earned badges
- Community feed: Badge icon next to username
- Search results: Trust badges highlighted

---

### 💡 Key Insights

#### Strengths:
1. **Privacy-Compliant** - Only shared activities, no personal finances
2. **Multi-Component Score** - Weighted combination of 3 factors
3. **Historical Tracking** - 30-day score history for trends
4. **Transparent Metrics** - Detailed breakdown of score components
5. **Safety Features** - Reporting system, badges, verification

#### Potential Issues:
1. **Cold Start Problem** - New users default to 85 (could be gamed)
2. **No Peer Reviews** - Scores based only on system metrics
3. **Limited Context** - Doesn't account for special circumstances
4. **No Anonymity** - Users can identify who reported them
5. **Calculation Overhead** - Complex score calculation for every user

#### Recommendations:
- [ ] Implement peer review system (roommates rate each other)
- [ ] Add context flags (e.g., "financial hardship" temporary adjustment)
- [ ] Anonymize reporting system (protect reporter identity)
- [ ] Cache reliability scores (update daily, not per request)
- [ ] Add graduated new user scores (0 → 50 → 75 → 85 over first month)
- [ ] Implement dispute resolution workflow with human review
- [ ] Add community guidelines and code of conduct enforcement

---

## 4. Multi-Currency Support

### 💱 Overview

Finora supports **140+ currencies** with real-time exchange rates, automatic conversion, and fallback rates for offline scenarios.

### Architecture

```
┌─────────────────────────────────────────────────────────┐
│          Multi-Currency Architecture                    │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  ┌──────────────────────────────────────────┐          │
│  │         Currency Service                 │          │
│  │                                          │          │
│  │  1. Get Exchange Rate (with cache)      │          │
│  │     ├─ Check Cache (24hr)               │          │
│  │     ├─ Fetch from API (exchangerate-api)│          │
│  │     └─ Fallback to hardcoded rates      │          │
│  │                                          │          │
│  │  2. Convert Amount                       │          │
│  │     amount × exchangeRate                │          │
│  │                                          │          │
│  │  3. Calculate Comprehensive Balance      │          │
│  │     ├─ Local (primary currency)          │          │
│  │     ├─ Home (converted to primary)       │          │
│  │     └─ Split (primary currency)          │          │
│  └──────────────────────────────────────────┘          │
│                                                         │
│  ┌──────────────────────────────────────────┐          │
│  │       AsyncStorage Cache                 │          │
│  │                                          │          │
│  │  Key: currency_rates_cache               │          │
│  │  TTL: 24 hours                           │          │
│  │  Data: { USD_EUR: { rate, lastUpdated }}│          │
│  └──────────────────────────────────────────┘          │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

### Key Files

- **Base Currency Service:** `src/services/CurrencyService.ts` (234 lines)
- **Enhanced Currency Service:** `src/services/EnhancedCurrencyService.ts` (557 lines)
- **Balance Hook:** `src/hooks/useComprehensiveBalance.ts` (uses currency service)

---

### 4.1 Exchange Rate Management

#### Three-Tier Rate System

```typescript
// From EnhancedCurrencyService.ts

async getExchangeRate(fromCurrency: string, toCurrency: string): Promise<number> {
  if (fromCurrency === toCurrency) return 1.0;

  const cacheKey = `${fromCurrency}_${toCurrency}`;

  // Tier 1: Check cache (fastest)
  const cached = this.ratesCache.get(cacheKey);
  if (cached && this.isCacheValid(cached.lastUpdated)) {
    console.log(`✓ Cache hit: ${cacheKey} = ${cached.rate}`);
    return cached.rate;
  }

  // Tier 2: Fetch from API (reliable)
  try {
    const rate = await this.fetchExchangeRate(fromCurrency, toCurrency);
    
    // Save to cache
    const rateData: CurrencyRate = {
      from: fromCurrency,
      to: toCurrency,
      rate,
      lastUpdated: new Date(),
      source: 'api'
    };
    this.ratesCache.set(cacheKey, rateData);
    await this.saveCachedRates();
    
    console.log(`✓ API fetch: ${cacheKey} = ${rate}`);
    return rate;
  } catch (error) {
    console.warn('API fetch failed, using fallback');
    // Tier 3: Fallback to hardcoded rates (offline support)
    return this.getFallbackRate(fromCurrency, toCurrency);
  }
}
```

**Rate Sources:**
1. **Cache** (AsyncStorage) - 24-hour TTL, instant access
2. **API** (exchangerate-api.com) - Real-time rates, free tier
3. **Fallback** (Hardcoded) - 140+ currencies, updated periodically

---

### 4.2 API Integration

#### Exchange Rate API

```typescript
// From EnhancedCurrencyService.ts

private async fetchExchangeRate(
  fromCurrency: string, 
  toCurrency: string
): Promise<number> {
  // Using exchangerate-api.com (free tier: 1,500 requests/month)
  const url = `https://api.exchangerate-api.com/v4/latest/${fromCurrency}`;
  
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`API request failed: ${response.status}`);
  }
  
  const data = await response.json();
  const rate = data.rates[toCurrency];
  
  if (!rate) {
    throw new Error(`Rate not found for ${toCurrency}`);
  }
  
  return rate;
}

// Example API response:
// {
//   "base": "USD",
//   "date": "2025-10-15",
//   "rates": {
//     "EUR": 0.85,
//     "GBP": 0.73,
//     "INR": 83.0,
//     "JPY": 110.0,
//     ...
//   }
// }
```

---

### 4.3 Fallback Rates

#### 140+ Hardcoded Currency Rates

```typescript
// From EnhancedCurrencyService.ts

private readonly FALLBACK_RATES: Record<string, number> = {
  // Major currencies
  USD: 1.0,
  EUR: 0.85,
  GBP: 0.73,
  JPY: 110.0,
  INR: 83.0,
  
  // Asian currencies
  CNY: 6.45,
  KRW: 1100.0,
  SGD: 1.35,
  HKD: 7.75,
  THB: 35.0,
  MYR: 4.7,
  PHP: 56.0,
  IDR: 15000.0,
  VND: 24000.0,
  
  // Middle Eastern currencies
  AED: 3.67,
  SAR: 3.75,
  QAR: 3.64,
  KWD: 0.31,
  
  // African currencies
  NGN: 460.0,
  KES: 103.0,
  ZAR: 15.0,
  EGP: 31.0,
  
  // Latin American currencies
  MXN: 20.0,
  BRL: 5.5,
  ARS: 350.0,
  CLP: 900.0,
  
  // ... 100+ more currencies
};

private getFallbackRate(fromCurrency: string, toCurrency: string): number {
  const fromRate = this.FALLBACK_RATES[fromCurrency] || 1.0;
  const toRate = this.FALLBACK_RATES[toCurrency] || 1.0;
  
  // Convert through USD: fromCurrency → USD → toCurrency
  return (1 / fromRate) * toRate;
}
```

---

### 4.4 Comprehensive Balance Calculation

#### Multi-Currency Aggregation

```typescript
// From EnhancedCurrencyService.ts

async calculateComprehensiveBalance(
  personalExpenses: PersonalExpense[],
  splitBalances: { owed: number; owing: number },
  userId: string,
  primaryCurrency: string,
  homeCurrency: string
): Promise<BalanceBreakdown> {
  
  // 1. Separate expenses by currency context
  const localExpenses = personalExpenses.filter(exp => !exp.isHomeCountry);
  const homeExpenses = personalExpenses.filter(exp => exp.isHomeCountry);

  // 2. Calculate local finances (primary currency)
  let localIncome = 0;
  let localExpensesAmount = 0;
  
  for (const expense of localExpenses) {
    if (expense.userId === userId) {
      if (expense.type === 'income') {
        localIncome += expense.amount;
      } else if (expense.type === 'expense') {
        localExpensesAmount += expense.amount;
      }
    }
  }

  // 3. Calculate home finances (home currency)
  let homeIncome = 0;
  let homeExpensesAmount = 0;
  
  for (const expense of homeExpenses) {
    if (expense.userId === userId) {
      if (expense.type === 'income') {
        homeIncome += expense.amount;
      } else if (expense.type === 'expense') {
        homeExpensesAmount += expense.amount;
      }
    }
  }

  // 4. Convert home finances to primary currency
  let homeIncomeConverted = 0;
  let homeExpensesConverted = 0;
  
  try {
    if (homeCurrency !== primaryCurrency) {
      if (homeIncome > 0) {
        homeIncomeConverted = await this.convertAmount(
          homeIncome, 
          homeCurrency, 
          primaryCurrency
        );
      }
      if (homeExpensesAmount > 0) {
        homeExpensesConverted = await this.convertAmount(
          homeExpensesAmount, 
          homeCurrency, 
          primaryCurrency
        );
      }
    } else {
      homeIncomeConverted = homeIncome;
      homeExpensesConverted = homeExpensesAmount;
    }
  } catch (error) {
    console.warn('Conversion failed, using fallback rates');
    const fallbackRate = this.getFallbackRate(homeCurrency, primaryCurrency);
    homeIncomeConverted = homeIncome * fallbackRate;
    homeExpensesConverted = homeExpensesAmount * fallbackRate;
  }

  // 5. Calculate totals
  const totalIncome = localIncome + homeIncomeConverted;
  const totalExpenses = localExpensesAmount + homeExpensesConverted;
  const splitNet = splitBalances.owed - splitBalances.owing;
  const convertedTotal = totalIncome - totalExpenses + splitNet;

  // 6. Return comprehensive breakdown
  return {
    convertedTotal,
    primaryCurrency,
    breakdown: {
      local: {
        income: localIncome,
        expenses: localExpensesAmount,
        net: localIncome - localExpensesAmount,
        currency: primaryCurrency
      },
      home: {
        income: homeIncome,
        expenses: homeExpensesAmount,
        net: homeIncome - homeExpensesAmount,
        currency: homeCurrency,
        convertedToPrimary: homeIncomeConverted - homeExpensesConverted
      },
      split: {
        owed: splitBalances.owed,
        owing: splitBalances.owing,
        net: splitNet,
        currency: primaryCurrency
      }
    }
  };
}
```

**Example Calculation:**
```
User: International student in USA (primary: USD, home: INR)

Local (USD):
  Income: $1,200
  Expenses: $800
  Net: +$400

Home (INR):
  Income: ₹50,000
  Expenses: ₹30,000
  Net: ₹20,000
  Converted to USD: $240 (at rate 83.0)

Split (USD):
  Owed to you: $150
  You owe: $50
  Net: +$100

Total Balance (USD): $400 + $240 + $100 = $740
```

---

### 4.5 Currency Formatting

#### Symbol & Decimal Handling

```typescript
// From EnhancedCurrencyService.ts

getCurrencySymbol(currency: string): string {
  const symbols: Record<string, string> = {
    USD: '$',
    EUR: '€',
    GBP: '£',
    JPY: '¥',
    INR: '₹',
    CNY: '¥',
    KRW: '₩',
    RUB: '₽',
    TRY: '₺',
    BRL: 'R$',
    AUD: 'A$',
    CAD: 'C$',
    // ... 100+ more symbols
  };
  return symbols[currency] || currency;
}

formatAmount(amount: number, currency: string, decimals: number = 2): string {
  const symbol = this.getCurrencySymbol(currency);
  const formatted = amount.toFixed(decimals);
  
  // Handle symbol position (EUR/GBP before, USD/INR after)
  if (currency === 'EUR' || currency === 'GBP') {
    return `${symbol}${formatted}`;
  } else {
    return `${symbol}${formatted}`;
  }
}

// Examples:
// formatAmount(123.45, 'USD') → "$123.45"
// formatAmount(123.45, 'EUR') → "€123.45"
// formatAmount(1234.56, 'INR') → "₹1234.56"
// formatAmount(123, 'JPY') → "¥123" (no decimals)
```

---

### 4.6 Caching Strategy

#### AsyncStorage Persistence

```typescript
// From EnhancedCurrencyService.ts

private readonly STORAGE_KEY = 'currency_rates_cache';
private readonly CACHE_DURATION = 24 * 60 * 60 * 1000; // 24 hours

private async loadCachedRates(): Promise<void> {
  try {
    const cached = await AsyncStorage.getItem(this.STORAGE_KEY);
    if (cached) {
      const data = JSON.parse(cached);
      const now = new Date();
      
      // Only use rates that are still valid (< 24 hours old)
      for (const [key, rate] of Object.entries(data)) {
        const rateData = rate as CurrencyRate;
        rateData.lastUpdated = new Date(rateData.lastUpdated);
        
        if (now.getTime() - rateData.lastUpdated.getTime() < this.CACHE_DURATION) {
          this.ratesCache.set(key, rateData);
        }
      }
      
      console.log(`✅ Loaded ${this.ratesCache.size} cached rates`);
    }
  } catch (error) {
    console.warn('Failed to load cached rates:', error);
  }
}

private async saveCachedRates(): Promise<void> {
  try {
    const cacheData: Record<string, CurrencyRate> = {};
    this.ratesCache.forEach((rate, key) => {
      cacheData[key] = rate;
    });
    
    await AsyncStorage.setItem(this.STORAGE_KEY, JSON.stringify(cacheData));
    console.log(`✅ Cached ${this.ratesCache.size} rates`);
  } catch (error) {
    console.warn('Failed to cache rates:', error);
  }
}
```

**Cache Strategy:**
- Load on app start (from AsyncStorage)
- Fetch from API on cache miss
- Save to cache after API fetch
- Expire after 24 hours
- Fallback to hardcoded rates on API failure

---

### 💡 Key Insights

#### Strengths:
1. **140+ Currencies Supported** - Comprehensive global coverage
2. **Three-Tier System** - Cache → API → Fallback
3. **Offline Support** - Hardcoded fallback rates
4. **24-Hour Cache** - Reduces API calls, improves performance
5. **Multi-Currency Aggregation** - Handles local + home finances

#### Potential Issues:
1. **API Rate Limits** - Free tier: 1,500 requests/month (could be exhausted)
2. **No Historical Rates** - Can't lock exchange rate at transaction time
3. **Single API Source** - No fallback API provider
4. **Cache Invalidation** - No manual refresh option
5. **Conversion Overhead** - Converts on every balance calculation

#### Recommendations:
- [ ] Implement locked exchange rates for transactions (store rate with expense)
- [ ] Add secondary API provider (fallback if primary fails)
- [ ] Implement cache warming (pre-fetch popular currency pairs)
- [ ] Add manual refresh option for users
- [ ] Batch currency conversions (convert multiple amounts at once)
- [ ] Add currency trends/history (show rate changes over time)
- [ ] Implement rate alerts (notify if rate changes significantly)

---

## 5. Offline-First Approach

### 📴 Overview

Finora implements a **comprehensive offline-first architecture** with automatic synchronization, conflict resolution, and queue management for seamless offline/online transitions.

### Architecture

```
┌─────────────────────────────────────────────────────────┐
│           Offline-First Architecture                    │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  ┌────────────────────────────────────────────┐        │
│  │       Network State Detection              │        │
│  │                                            │        │
│  │  NetInfo Listener → isOnline/isOffline    │        │
│  │                                            │        │
│  │  On Network Change:                        │        │
│  │    - Online → Sync pending actions         │        │
│  │    - Offline → Enable offline mode         │        │
│  └────────────┬───────────────────────────────┘        │
│               │                                         │
│  ┌────────────▼───────────────────────────────┐        │
│  │         Offline Action Queue               │        │
│  │                                            │        │
│  │  AsyncStorage: offline_actions             │        │
│  │  [{                                        │        │
│  │    id, type, collection, documentId,       │        │
│  │    data, timestamp, retryCount             │        │
│  │  }]                                        │        │
│  └────────────┬───────────────────────────────┘        │
│               │                                         │
│  ┌────────────▼───────────────────────────────┐        │
│  │         Sync Engine                        │        │
│  │                                            │        │
│  │  1. Load pending actions from storage      │        │
│  │  2. Execute each action                    │        │
│  │  3. Remove successful actions              │        │
│  │  4. Retry failed actions (max 3 retries)   │        │
│  │  5. Update analytics                       │        │
│  └────────────────────────────────────────────┘        │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

### Key Files

- **Offline Service:** `src/services/OfflineService.ts` (390 lines)
- **Background Sync:** `src/services/backgroundSyncService.ts` (625 lines)
- **Network Detection:** `@react-native-community/netinfo`

---

### 5.1 Network State Detection

#### Real-time Network Monitoring

```typescript
// From OfflineService.ts

class OfflineService {
  private isOnline: boolean = true;
  private syncInProgress: boolean = false;
  private pendingActions: OfflineAction[] = [];

  async initialize(): Promise<void> {
    // 1. Load pending actions from storage
    await this.loadPendingActions();
    
    // 2. Set up network listener
    NetInfo.addEventListener(state => {
      const wasOnline = this.isOnline;
      this.isOnline = state.isConnected ?? false;
      
      // Network state changed
      if (wasOnline !== this.isOnline) {
        this.handleNetworkChange();
      }
    });

    // 3. Check initial network state
    const netInfo = await NetInfo.fetch();
    this.isOnline = netInfo.isConnected ?? false;
    
    console.log('Offline service initialized. Online:', this.isOnline);
  }

  private async handleNetworkChange(): Promise<void> {
    if (this.isOnline) {
      // Went online → sync pending actions
      console.log('📡 Network restored, syncing pending actions...');
      await this.syncPendingActions();
    } else {
      // Went offline → enable offline mode
      console.log('📴 Network lost, enabling offline mode...');
      // UI will show "Offline" banner
      this.notifyListeners();
    }
  }
}
```

**Network States:**
- **Online (WiFi)** - Full sync, no restrictions
- **Online (Cellular)** - Sync with data-saving options
- **Offline** - Queue all actions, show offline banner

---

### 5.2 Offline Action Queue

#### Action Types & Storage

```typescript
// From OfflineService.ts

export interface OfflineAction {
  id: string;
  type: 'create' | 'update' | 'delete' | 'like' | 'unlike' | 
        'save' | 'unsave' | 'comment' | 'rsvp';
  collection: string;
  documentId: string;
  data: any;
  timestamp: number;
  retryCount: number;
  maxRetries: number;
}

async addOfflineAction(
  action: Omit<OfflineAction, 'id' | 'timestamp' | 'retryCount'>
): Promise<string> {
  const offlineAction: OfflineAction = {
    ...action,
    id: `offline_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    timestamp: Date.now(),
    retryCount: 0,
    maxRetries: action.maxRetries || 3
  };

  // Add to in-memory queue
  this.pendingActions.push(offlineAction);
  
  // Persist to AsyncStorage
  await this.savePendingActions();
  
  // Notify UI of queue status
  this.notifyListeners();

  console.log('Added offline action:', offlineAction.type, offlineAction.collection);
  return offlineAction.id;
}

private async savePendingActions(): Promise<void> {
  try {
    await AsyncStorage.setItem(
      'offline_actions', 
      JSON.stringify(this.pendingActions)
    );
  } catch (error) {
    console.error('Error saving pending actions:', error);
  }
}
```

---

### 5.3 Optimistic Updates with Rollback

#### Execute-or-Queue Pattern

```typescript
// From OfflineService.ts

async executeAction<T>(
  action: () => Promise<T>,
  offlineAction: Omit<OfflineAction, 'id' | 'timestamp' | 'retryCount'>
): Promise<T> {
  
  if (this.isOnline) {
    // Online: Try to execute immediately
    try {
      const result = await action();
      return result;
    } catch (error) {
      // Failed: Queue for later
      console.warn('Action failed, queueing for offline sync');
      await this.addOfflineAction(offlineAction);
      throw error;
    }
  } else {
    // Offline: Queue immediately
    console.log('Offline: Queueing action for later sync');
    await this.addOfflineAction(offlineAction);
    throw new Error('Action queued for offline execution');
  }
}

// Usage example: Create a post while offline
try {
  await offlineService.executeAction(
    // Action to execute (online)
    async () => {
      await createPost({ title: 'New post', content: '...' });
    },
    // Offline action to queue
    {
      type: 'create',
      collection: 'community_posts',
      documentId: postId,
      data: { title: 'New post', content: '...' },
      maxRetries: 3
    }
  );
  
  // Success: Post created online
  showToast('Post created!');
} catch (error) {
  // Queued: Will sync when online
  showToast('Post will be created when online');
}
```

---

### 5.4 Sync Engine

#### Automatic Synchronization

```typescript
// From OfflineService.ts

async syncPendingActions(): Promise<void> {
  if (this.syncInProgress || !this.isOnline || this.pendingActions.length === 0) {
    return;
  }

  this.syncInProgress = true;
  this.notifyListeners();

  try {
    console.log(`🔄 Syncing ${this.pendingActions.length} pending actions...`);
    
    const actionsToSync = [...this.pendingActions];
    const successfulActions: string[] = [];
    const failedActions: OfflineAction[] = [];

    // Execute each action
    for (const action of actionsToSync) {
      try {
        await this.executeOfflineAction(action);
        successfulActions.push(action.id);
        console.log(`✓ Synced: ${action.type} ${action.collection}/${action.documentId}`);
      } catch (error) {
        console.error(`✗ Failed: ${action.type} ${action.collection}/${action.documentId}`, error);
        
        action.retryCount++;
        
        if (action.retryCount < action.maxRetries) {
          // Retry later
          failedActions.push(action);
        } else {
          // Max retries exceeded, discard
          console.error(`Action ${action.id} exceeded max retries, removing from queue`);
        }
      }
    }

    // Update queue: remove successful, keep failed
    this.pendingActions = failedActions;
    await this.savePendingActions();
    
    console.log(`✅ Sync complete: ${successfulActions.length} successful, ${failedActions.length} failed`);
  } catch (error) {
    console.error('Sync error:', error);
  } finally {
    this.syncInProgress = false;
    this.notifyListeners();
  }
}
```

---

### 5.5 Action Execution by Type

#### Type-Specific Handlers

```typescript
// From OfflineService.ts

private async executeOfflineAction(action: OfflineAction): Promise<void> {
  const { type, collection, documentId, data } = action;

  switch (type) {
    case 'create':
      await setDoc(doc(db, collection, documentId), {
        ...data,
        createdAt: new Date(),
        updatedAt: new Date()
      });
      break;

    case 'update':
      await updateDoc(doc(db, collection, documentId), {
        ...data,
        updatedAt: new Date()
      });
      break;

    case 'delete':
      await deleteDoc(doc(db, collection, documentId));
      break;

    case 'like':
      await this.handleLikeAction(collection, documentId, data);
      break;

    case 'unlike':
      await this.handleUnlikeAction(collection, documentId, data);
      break;

    case 'comment':
      await this.handleCommentAction(collection, documentId, data);
      break;

    // ... more action types

    default:
      throw new Error(`Unknown action type: ${type}`);
  }
}

private async handleLikeAction(
  collection: string, 
  documentId: string, 
  data: any
): Promise<void> {
  const docRef = doc(db, collection, documentId);
  await updateDoc(docRef, {
    likes: data.likes,
    [`likedBy.${data.userId}`]: true,
    userLiked: true,
    updatedAt: new Date()
  });
}
```

---

### 5.6 Background Sync Service

#### Advanced Sync Management

```typescript
// From backgroundSyncService.ts

export interface SyncSettings {
  userId: string;
  enableAutoSync: boolean;
  syncInterval: number;                  // in minutes
  syncOnWifiOnly: boolean;
  syncOnCharging: boolean;
  maxRetryAttempts: number;
  enableOfflineMode: boolean;
  cacheExpiration: number;               // in hours
}

export interface SyncAnalytics {
  userId: string;
  totalSyncs: number;
  successfulSyncs: number;
  failedSyncs: number;
  averageSyncTime: number;
  lastSyncTime: Date;
  dataTransferred: number;               // in bytes
  offlineTime: number;                   // in minutes
}

class BackgroundSyncService {
  private syncInterval: NodeJS.Timeout | null = null;

  // Auto-sync every N minutes
  private startAutoSync(): void {
    if (this.syncInterval) {
      clearInterval(this.syncInterval);
    }

    const intervalMs = (this.syncSettings?.syncInterval || 5) * 60 * 1000;
    
    this.syncInterval = setInterval(async () => {
      if (this.isOnline && this.syncQueue?.items.length > 0) {
        // Check sync restrictions
        if (this.syncSettings?.syncOnWifiOnly) {
          const netInfo = await NetInfo.fetch();
          if (netInfo.type !== 'wifi') {
            console.log('Waiting for WiFi...');
            return;
          }
        }
        
        await this.performSync();
      }
    }, intervalMs);
  }

  async performSync(): Promise<{ 
    success: boolean; 
    syncedCount: number; 
    errorCount: number 
  }> {
    // Sync logic with batch processing
    const batch = writeBatch(db);
    
    for (const item of this.syncQueue.items) {
      try {
        await this.syncItem(item);
        syncedCount++;
      } catch (error) {
        item.retryCount++;
        errorCount++;
      }
    }

    // Update analytics
    await this.updateSyncAnalytics(syncedCount, errorCount);

    return { success: true, syncedCount, errorCount };
  }
}
```

---

### 5.7 Offline Cache Management

#### Data Caching for Offline Access

```typescript
// From backgroundSyncService.ts

export interface OfflineCache {
  userId: string;
  data: Record<string, any>;
  timestamp: Date;
  expiresAt: Date;
}

async cacheData(
  userId: string, 
  key: string, 
  data: any, 
  expirationHours: number = 24
): Promise<boolean> {
  try {
    const cache: OfflineCache = {
      userId,
      data: { [key]: data },
      timestamp: new Date(),
      expiresAt: new Date(Date.now() + expirationHours * 60 * 60 * 1000)
    };

    const cacheKey = `offline_cache_${userId}`;
    await AsyncStorage.setItem(cacheKey, JSON.stringify(cache));

    return true;
  } catch (error) {
    console.error('Failed to cache data:', error);
    return false;
  }
}

async getCachedData(userId: string, key: string): Promise<any> {
  try {
    const cacheKey = `offline_cache_${userId}`;
    const cachedData = await AsyncStorage.getItem(cacheKey);

    if (!cachedData) return null;

    const cache: OfflineCache = JSON.parse(cachedData);

    // Check if cache is expired
    if (new Date() > new Date(cache.expiresAt)) {
      await AsyncStorage.removeItem(cacheKey);
      return null;
    }

    return cache.data[key] || null;
  } catch (error) {
    console.error('Failed to get cached data:', error);
    return null;
  }
}

// Usage: Cache user's recent expenses for offline viewing
await backgroundSyncService.cacheData(
  userId, 
  'recentExpenses', 
  expenses,
  24 // Cache for 24 hours
);

// Retrieve cached data when offline
const cachedExpenses = await backgroundSyncService.getCachedData(
  userId, 
  'recentExpenses'
);
```

---

### 5.8 Sync Status UI

#### User-Facing Sync Indicators

```typescript
// From OfflineService.ts

export interface SyncStatus {
  isOnline: boolean;
  pendingActions: number;
  lastSyncTime: number;
  syncInProgress: boolean;
}

getSyncStatus(): SyncStatus {
  return {
    isOnline: this.isOnline,
    pendingActions: this.pendingActions.length,
    lastSyncTime: this.pendingActions.length > 0 
      ? Math.min(...this.pendingActions.map(a => a.timestamp)) 
      : 0,
    syncInProgress: this.syncInProgress
  };
}

// Add listener for UI updates
addSyncListener(listener: (status: SyncStatus) => void): () => void {
  this.syncListeners.push(listener);
  return () => {
    const index = this.syncListeners.indexOf(listener);
    if (index > -1) {
      this.syncListeners.splice(index, 1);
    }
  };
}

// Usage in component:
const [syncStatus, setSyncStatus] = useState<SyncStatus>({
  isOnline: true,
  pendingActions: 0,
  lastSyncTime: 0,
  syncInProgress: false
});

useEffect(() => {
  const unsubscribe = offlineService.addSyncListener(setSyncStatus);
  return unsubscribe;
}, []);

// UI display:
// ✅ Online (0 pending)
// ⚠️ Syncing... (5 pending)
// ❌ Offline (12 pending)
```

---

### 💡 Key Insights

#### Strengths:
1. **Network Monitoring** - Real-time detection with NetInfo
2. **Action Queue** - Persistent storage with retry logic
3. **Optimistic Updates** - Immediate UI feedback
4. **Auto-Sync** - Configurable intervals and restrictions
5. **Offline Cache** - Data available without network

#### Potential Issues:
1. **No Conflict Resolution** - Simultaneous edits not handled
2. **Limited Cache Strategy** - Only basic key-value caching
3. **No Partial Sync** - All-or-nothing synchronization
4. **Memory Concerns** - Large queues could impact performance
5. **No Compression** - Cached data not compressed

#### Recommendations:
- [ ] Implement conflict resolution (last-write-wins or operational transformation)
- [ ] Add intelligent caching (cache frequently accessed data automatically)
- [ ] Implement partial sync (sync high-priority actions first)
- [ ] Add queue size limits (prevent memory issues)
- [ ] Implement data compression for cached data
- [ ] Add sync progress indicators (show which actions are syncing)
- [ ] Implement sync recovery (resume interrupted syncs)
- [ ] Add conflict detection and user prompts for resolution

---

## Summary & Overall Recommendations

### 🎯 Architecture Strengths

1. **Sophisticated Expense Management** - Multi-source balance calculation with net offsetting
2. **Hybrid Real-time Communication** - WebSocket + Firebase fallback
3. **Privacy-Compliant Trust System** - Only shared activities, no personal data
4. **Comprehensive Currency Support** - 140+ currencies with fallback rates
5. **Offline-First Design** - Action queue with automatic sync

### ⚠️ Critical Issues to Address

#### High Priority (P0)
1. **Balance Calculation Performance** - Cache frequently accessed balances
2. **Real-time Reconnection** - Implement auto-reconnect logic
3. **Conflict Resolution** - Handle simultaneous edits in expenses/chores
4. **API Rate Limits** - Add secondary currency API provider

#### Medium Priority (P1)
5. **Store Splitting** - Break down 1000+ line `useExpenseStore.ts`
6. **Transaction History** - Track settlement history over time
7. **Locked Exchange Rates** - Store rate with each expense
8. **Sync Recovery** - Resume interrupted syncs

#### Nice-to-Have (P2)
9. **Peer Reviews** - Add user-to-user ratings
10. **Spending Analytics** - Pattern detection and insights
11. **Partial Sync** - Prioritize high-importance actions
12. **Data Compression** - Compress cached offline data

### 📊 Code Quality Metrics

- **Total Lines:** ~10,000+ lines of business logic
- **Test Coverage:** Limited (only 22 test files identified)
- **TypeScript Strict Mode:** ✅ Enabled
- **Documentation:** ✅ Comprehensive (1800+ lines of analysis docs)
- **Code Duplication:** ⚠️ Some duplication in service layer

### 🚀 Next Steps

1. **Performance Audit** - Profile balance calculations and optimize hot paths
2. **Test Coverage** - Increase to 70%+ for critical business logic
3. **Refactoring** - Split large store files into smaller, focused stores
4. **Monitoring** - Add error tracking (Sentry) and analytics (Mixpanel)
5. **Documentation** - Add inline JSDoc comments for all public methods

---

**End of Deep Dive Analysis**

*This document provides a comprehensive technical overview of Finora's five core development areas. For implementation details, refer to the specific source files mentioned in each section.*


