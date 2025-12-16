# Finora Feature Vision & Workflows

**Purpose:** Clear documentation of how each feature works from start to finish  
**Status:** Complete feature workflow documentation  
**Last Updated:** 2025-01-24

---

## 🎯 Core Vision

**Finora** helps users manage shared expenses, coordinate household tasks, organize rideshares, track personal finances, and connect with communities—all in one unified social finance platform.

Each feature is designed to be:
- **Simple:** Easy to use, minimal friction
- **Social:** Built for groups, friends, roommates
- **Smart:** AI-powered insights and automation
- **Fair:** Transparent tracking, fair distribution

---

## 📋 Chores Feature Workflow

### **Overview**
Chores allows groups (roommates, families, friends) to create, assign, rotate, and complete household tasks with a points-based reward system and automatic rotation.

### **Complete Workflow: Task Creation → Completion**

#### **1. Task Creation**

**Entry Points:**
- Main Chores screen → "Add Chore" button
- Quick Add from dashboard
- Chat quick action (pre-fill assignee)

**Creation Process:**
1. **User opens ChoreCreateScreen** (3-step wizard)
2. **Step 1: Basics**
   - Title (required)
   - Description (optional)
   - Category (Cleaning, Cooking, Shopping, General)
   - Points (reward value, default based on category)
   - Estimated duration (optional)
   - **Quick Templates** (UI exists, needs integration with templatesService)
     - Shows pre-made templates
     - Tap to auto-fill fields
3. **Step 2: People & Schedule**
   - Select group (required)
   - Assignment mode:
     - **Single:** Assign to one person
     - **Rotation:** Auto-rotate among group members
     - **Grab Task:** Anyone can claim it
   - Due date (optional)
   - Recurring pattern (daily, weekly, monthly)
   - Auto-rotation settings (if rotation mode)
   - **Reminders** (state exists, UI missing)
     - Toggle to enable reminders
     - Options: On due date, 1 day before, Custom
4. **Step 3: Review**
   - Review all details
   - Add photo (optional)
   - **Save as Template** (checkbox exists in state, UI missing)
   - Create chore

**Backend Action:**
- `choresService.chores.create()` called
- Chore saved to Firestore `chores` collection
- Real-time listener updates `useChoreStore`
- Optimistic update (UI updates immediately)
- Firebase sync confirms creation

**Data Saved:**
```typescript
{
  id: string,
  title: string,
  description?: string,
  category: 'cleaning' | 'cooking' | 'shopping' | 'general',
  points: number,
  groupId: string,
  assignedTo?: string,  // If single assignment
  participants: string[],  // All involved users
  assignees: string[],  // Same as participants
  status: 'pending',
  choreType: 'individual' | 'rotation' | 'grab',
  dueDate?: Date,
  isRecurring: boolean,
  recurringPattern?: string,
  createdBy: string,
  createdAt: Date,
  // ... other fields
}
```

#### **2. Task Assignment**

**Assignment Types:**

**A. Single Assignment:**
- Assigned directly to one person
- They receive notification
- Task appears in their "My Chores" list

**B. Rotation Assignment:**
- Auto-rotates based on rotation config
- `ChoreAutoRotationManager` handles rotation
- Rotation happens:
  - On completion of previous task
  - On schedule (daily/weekly/monthly)
  - Based on fairness algorithm (points balance, workload)
- Next assignee calculated by `getNextAssignee()`

**C. Grab Task:**
- Created as "grab task" (anyone can claim)
- Appears in "Available Grab Tasks" list
- Group members notified
- First person to claim gets it
- `claimGrabTask()` called → `grabStatus: 'claimed'`
- Claimed by user → `acceptedAt` timestamp
- If rejected → `rejectedAt` + `rejectionReason`

#### **3. Task Management**

**Viewing Tasks:**
- **ChoresScreen** shows all chores
- **Search:** By title, description, category, tags (✅ Implemented)
- **Basic Filters:** All, Pending, In Progress, Completed, Overdue (✅ Implemented)
- **Category Filter:** Filter by Cleaning, Cooking, Shopping, General (✅ Implemented)
- **Advanced Filters:** ⚠️ Missing (Assignee, Date Range, Points Range)
- Grouped by status, category, or assignee
- Real-time updates via Firestore listeners

**Task States:**
- `pending` - Created, not started
- `in_progress` - User started working on it
- `completed` - Finished and verified
- `overdue` - Past due date, not completed

**Task Actions:**
- **Edit:** Update title, description, due date, assignee
- **Delete:** Remove task (only creator or group admin)
- **Reassign:** Change assignee (if single assignment)
- **Mark In Progress:** Change status to `in_progress`

#### **4. Task Completion**

**Completion Process:**

1. **User opens task detail** (ChoreDetailScreen)
2. **User taps "Complete" button**
3. **Completion modal appears:**
   - Optional: Upload completion photo
   - Optional: Add completion notes
   - Optional: Record actual duration
4. **User confirms completion**
5. **Backend action:**
   - `useChoreStore.completeChore(choreId, userId)` called
   - Updates Firestore:
     ```typescript
     {
       status: 'completed',
       completedBy: userId,
       completedAt: serverTimestamp(),
       photo?: string,  // If photo uploaded
       actualDuration?: number,  // If recorded
     }
     ```
   - Points awarded to user (added to leaderboard)
   - If recurring: New task created with next assignee
   - If rotation: Next person auto-assigned
   - Notification sent to group (optional)

**Verification (Optional):**
- If `verificationType` set:
  - Photo required
  - Group member can verify
  - `verificationStatus: 'pending' | 'verified' | 'rejected'`
  - Points only awarded after verification

**Rewards:**
- Points added to user's total
- Leaderboard updated
- Points tracked by type: `individual`, `group`, `grab`
- `getUserPoints(userId)` returns total points

#### **5. Post-Completion**

**If Recurring:**
- New task created automatically
- Next assignee determined (rotation or same person)
- Due date set based on recurring pattern

**If Rotation:**
- Next person in rotation assigned
- `lastRotatedAt` timestamp updated
- `rotationReason` logged

**Notifications:**
- Group members notified of completion
- Next assignee notified (if rotation)
- Leaderboard updated (if points changed)

**Leaderboard:**
- Points aggregated by user
- Rank calculated: `getUserRank(userId)`
- Points by type: `getUserPointsByType(userId, type)`
- Updated in real-time

### **Key Components**

**State Management:**
- `useChoreStore` - Main chore state (Zustand)
- Real-time Firestore listeners
- Cache-first hydration (AsyncStorage → Firestore)

**Services:**
- `choresService` - Firestore operations
- `choresOperations` - Business logic
- `ChoreAutoRotationManager` - Rotation logic
- `templatesService` - Template management (exists, needs integration)

**Screens:**
- `ChoresScreen` - Main list view (with search and filters)
- `ChoreCreateScreen` - Creation wizard (3-step)
- `ChoreDetailScreen` - Task details
- `EditChoreScreen` - Edit task
- `ChoreVerificationScreen` - ⚠️ Missing (for verification queue)

**Components:**
- `ChoreWizardStep1Basics` - Step 1 of creation wizard (has template UI, not connected)
- `ChoreWizardStep2PeopleAndSchedule` - Step 2 (has reminder state, needs UI)
- `ChoreWizardStep3Review` - Step 3 (review and create)
- `ChoreAutoRotationManager` - Handles automatic rotation

**Data Flow:**
```
User Action → Service Facade → Firestore → Real-time Listener → Zustand Store → UI Update
```

---

## 💰 BillChop (Split Expenses) Workflow

### **Overview**
BillChop allows groups to split bills, track who paid, calculate balances, and settle up—with support for multiple currencies, recurring expenses, and smart reminders.

### **Complete Workflow: Expense Creation → Settlement**

#### **1. Expense Creation**

**Entry Points:**
- BillchopScreen → "Add Expense" button
- Quick Add from dashboard
- Receipt scan (UniversalReceiptScanScreen)

**Creation Process:**
1. **User opens BillchopCreateScreen** (3-step wizard)
2. **Step 1: Amount & Title**
   - Amount (with currency)
   - Title/description
   - Category
   - **Quick Templates** (UI exists, needs integration with templatesService)
     - Shows pre-made templates
     - Tap to auto-fill fields
3. **Step 2: People**
   - Split type: Friends or Group
   - Select participants
   - Select payer (who paid)
   - Split method: Equal, Percentage, Custom
   - Configure split amounts/percentages
4. **Step 3: Review & Confirm**
   - Review summary
   - Split breakdown by person
   - **Payment Reminder** (UI exists ✅)
     - Toggle to enable
     - Set reminder date
   - **Save as Template** (UI exists, needs integration)
     - Checkbox to save
     - Template name input
   - Create expense

**Backend Action:**
- `billchopService.expenses.create()` called
- Saved to Firestore `expenses` collection
- Balance calculations triggered
- Real-time sync to all participants

#### **2. Balance Calculation**

**Automatic Calculation:**
- When expense created/updated/deleted
- `useSharedExpenseStore` recalculates balances
- Formula: `balance = (what you paid) - (what you owe)`
- Multi-currency support (conversion via `EnhancedCurrencyService`)

**Balance Display:**
- Per-friend balances
- Per-group balances
- Total balance (all groups)
- Real-time updates

#### **3. Settlement**

**Settlement Flow:**
1. **User opens SettleUpScreen**
2. **View balances:**
   - Who owes you
   - Who you owe
   - Suggested settlements
3. **Initiate settlement:**
   - Select friend/group
   - Enter amount
   - Add note (optional)
   - Confirm
4. **Settlement created:**
   - `transactions` collection updated
   - Balances updated
   - Notification sent
5. **Confirmation:**
   - SettlementConfirmationScreen shows details
   - Can mark as paid (offline tracking)

**Settlement Types:**
- **Full settlement:** Pay entire balance
- **Partial settlement:** Pay portion
- **Group settlement:** Settle with multiple people

#### **4. Reminders** ✅ **UI IMPLEMENTED**

**Reminder Setup:**
- ✅ Reminder UI exists in Step 3 of wizard
- ✅ Uses `ReminderConfig` component
- ✅ User can enable reminder and set date
- ⚠️ Reminder creation on save needs verification

**Automatic Reminders:**
- Scheduled Cloud Function (`sendScheduledPaymentReminders`)
- Runs hourly
- Checks `paymentReminders` collection
- Sends push notifications for:
  - Overdue expenses
  - Upcoming due dates
  - Settlement requests

**Reminder Types:**
- Gentle (3 days before due)
- Normal (1 day before due)
- Urgent (overdue)

---

## 🚗 Rideshare Workflow

### **Overview**
Rideshare allows users to log shared rides, split costs, track GPS routes, and manage riders—perfect for carpooling and shared transportation.

### **Complete Workflow: Ride Creation → Cost Splitting**

#### **1. Ride Creation**

**Entry Points:**
- RideLoggerScreen → "Log Ride" button
- Quick Add from dashboard

**Creation Process:**
1. **User opens CreateRideScreen**
2. **Enter ride details:**
   - Origin & destination
   - Date & time
   - Driver (who drove)
   - Passengers (who rode)
   - Total cost
   - GPS tracking (optional)
3. **Cost splitting:**
   - Equal split (default)
   - Custom amounts
   - Driver pays gas, passengers split
4. **Save ride**

**Backend Action:**
- `rideshareService.rides.create()` called
- Saved to Firestore `rideshares` collection
- GPS route saved (if enabled)
- Balance calculations triggered

#### **2. GPS Tracking (Optional)**

**If GPS enabled:**
- `expo-location` tracks route
- Waypoints saved
- Distance calculated
- Route displayed on map

#### **3. Cost Splitting**

**Automatic Calculation:**
- Cost divided among passengers
- Driver's share calculated
- Balances updated in `useSharedExpenseStore`
- Integrated with BillChop balances

#### **4. Ride History**

**Viewing Rides:**
- RideshareHistoryScreen shows all rides
- Filter by date, driver, route
- View details: RiderManagerScreen
- Edit/delete rides

---

## 💳 Personal Finance Workflow

### **Overview**
Personal Finance allows users to track income/expenses, set budgets, create goals, and get AI-powered insights—all private (not shared with groups).

### **Complete Workflow: Expense Tracking → Budget Alerts**

#### **1. Expense Tracking**

**Entry Points:**
- PersonalScreen → "Add Expense" button
- Quick Add from dashboard
- Receipt scan

**Creation Process:**
1. **User adds personal expense:**
   - Amount
   - Category
   - Date
   - Type (income or expense)
   - Recurring (optional)
2. **Saved to `personalExpenses` collection**
3. **Real-time sync to `usePersonalFinanceStore`**

#### **2. Budget Management**

**Budget Creation:**
1. **User opens BudgetManagerModal**
2. **Create budget:**
   - Category
   - Limit (monthly/weekly)
   - Alert threshold
3. **Budget saved to `budgets` collection**
4. **Automatic tracking:**
   - Spending calculated from `personalExpenses`
   - Alerts when approaching limit
   - Cloud Function checks budgets hourly

**Budget Alerts:**
- 80% of limit: Warning
- 100% of limit: Alert
- 120% of limit: Critical alert

#### **3. Goal Tracking**

**Goal Creation:**
1. **User opens GoalManagerModal**
2. **Create goal:**
   - Target amount
   - Target date
   - Category (save for vacation, emergency fund, etc.)
3. **Goal saved to `financialGoals` collection**
4. **Progress tracking:**
   - Current amount vs target
   - Time remaining
   - Suggested contributions

#### **4. Recurring Transactions**

**Automatic Processing:**
- Background task (`registerFinanceMaintenanceAsync`)
- Runs daily
- Checks `personalExpenses` for recurring patterns
- Creates new expenses automatically
- Notifies user

#### **5. AI Insights**

**Smart Insights:**
- `analyticsService` analyzes spending
- Financial health score calculated
- Category breakdown
- Trends identified
- Recommendations provided

**AI Chat:**
- EnhancedAIChatScreen
- Ask questions about finances
- Get personalized advice
- Receipt parsing with LLM

---

## 🤖 Finora AI Assistant Workflow

### **Overview**
AI Assistant provides financial coaching, receipt parsing, and personalized insights using OpenAI GPT-4.

### **Complete Workflow: User Query → AI Response**

#### **1. AI Chat**

**Entry Points:**
- FloatingAIChatButton (always visible)
- Dashboard AI card
- Receipt scan results

**Chat Process:**
1. **User opens EnhancedAIChatScreen**
2. **User asks question:**
   - "How can I save money?"
   - "Analyze my spending"
   - "What's my financial health?"
3. **AI Service:**
   - `aiService.chat()` called
   - Context: User's expenses, budgets, goals
   - OpenAI API called (GPT-4)
   - Response streamed to UI
4. **User receives answer:**
   - Personalized advice
   - Actionable recommendations
   - Follow-up questions

#### **2. Receipt Parsing**

**Receipt Scan Flow:**
1. **User scans receipt** (UniversalReceiptScanScreen)
2. **OCR Processing:**
   - On-device OCR (ML Kit)
   - Google Vision API (fallback)
   - Image preprocessing
3. **LLM Parsing:**
   - `LLMSemanticParser` extracts data
   - Amount, merchant, date, items
   - Category detection
4. **Validation:**
   - `ValidationEngine` validates data
   - User confirms/corrects
5. **Expense Created:**
   - Auto-filled with parsed data
   - User can edit before saving

---

## 🏘️ Community Workflow

### **Overview**
Community allows users to post, share marketplace listings, create events, find roommates, and connect with others—all with moderation and reliability scoring.

### **Complete Workflow: Post Creation → Engagement**

#### **1. Post Creation**

**Entry Points:**
- EnhancedCommunityScreen → "Create Post" button
- CommunityCreationRouter (wizard)

**Creation Process:**
1. **User selects content type:**
   - Post (text, image, video)
   - Marketplace listing
   - Event
   - Room/roommate listing
2. **Create content:**
   - Title, description
   - Media upload
   - Tags, location
   - Visibility (public, friends, group)
3. **Publish:**
   - Saved to `communityPosts` collection
   - Moderation check (if enabled)
   - Published to feed

#### **2. Engagement**

**User Actions:**
- Like post
- Comment
- Share
- Save

**Real-time Updates:**
- Like count updates
- Comments appear instantly
- Feed refreshes automatically

#### **3. Marketplace**

**Listing Flow:**
1. **Create listing:**
   - Item details
   - Price
   - Photos
   - Location
2. **Listed in marketplace:**
   - Appears in feed
   - Searchable
   - Filterable by category
3. **Buyer contacts seller:**
   - In-app messaging
   - Negotiate price
4. **Transaction:**
   - Mark as sold
   - Update listing status

#### **4. Reliability Scoring**

**Automatic Calculation:**
- Cloud Function (`calculateReliabilityScore`)
- Triggered on expense/chore/ride completion
- Factors:
  - On-time payments
  - Completed chores
  - Successful rides
  - Community engagement
- Score: 0-100
- Displayed on profile

---

## 🔔 Reminders Workflow

### **Overview**
Reminders automatically notify users about upcoming payments, settlements, chores, and goals—with smart scheduling and urgency levels.

### **Complete Workflow: Reminder Creation → Notification**

#### **1. Automatic Reminder Creation**

**When Created:**
- Expense created → Payment reminder
- Settlement requested → Settlement reminder
- Chore assigned → Chore reminder
- Goal created → Goal reminder

**Reminder Data:**
```typescript
{
  id: string,
  userId: string,
  type: 'payment' | 'settlement' | 'chore' | 'goal',
  relatedId: string,  // Expense/chore/goal ID
  reminderDate: Date,
  urgency: 'gentle' | 'normal' | 'urgent',
  status: 'pending' | 'sent' | 'completed',
}
```

#### **2. Reminder Scheduling**

**Scheduled Function:**
- `sendScheduledPaymentReminders` (hourly)
- `sendScheduledSettlementReminders` (hourly)
- Checks `paymentReminders` collection
- Finds reminders due in last hour

#### **3. Notification Delivery**

**Notification Types:**
- Push notification (via `expo-notifications`)
- In-app notification
- Email (optional, via Cloud Function)

**Notification Content:**
- Reminder type
- Amount (if payment)
- Due date
- Action button (pay now, view details)

#### **4. Reminder Management**

**User Actions:**
- View all reminders (RemindersScreen)
- Mark as completed
- Snooze (remind later)
- Dismiss

---

## 📊 Analytics & Insights Workflow

### **Overview**
Analytics provides financial health scores, spending trends, category breakdowns, and predictions—powered by cloud functions and AI.

### **Complete Workflow: Data Collection → Insights**

#### **1. Data Collection**

**Automatic Collection:**
- All expenses tracked
- All transactions logged
- Spending patterns analyzed
- Trends identified

#### **2. Analysis**

**Cloud Function:**
- `generateCommunityInsights` (callable)
- `analyticsFunctions` (scheduled)
- Calculates:
  - Financial health score
  - Category spending
  - Monthly comparisons
  - Savings rate
  - Trends

#### **3. Insights Display**

**AnalyticsScreen:**
- Charts (Victory Native)
- Financial health score
- Top categories
- Monthly comparison
- Quick stats

**SmartInsightsScreen:**
- AI-powered recommendations
- Personalized advice
- Action items
- Predictions

---

## 🔄 Real-time Sync Architecture

### **How It Works**

**All Features Use:**
1. **Firestore Real-time Listeners:**
   - `onSnapshot()` for collections
   - Automatic updates when data changes
   - Works offline (Firestore cache)

2. **Zustand Stores:**
   - Subscribe to Firestore listeners
   - Update state automatically
   - UI re-renders on state change

3. **Cache-First Strategy:**
   - AsyncStorage caches data
   - Firestore syncs in background
   - Offline support built-in

**Example Flow:**
```
User A creates expense → Firestore updated → 
Real-time listener fires → User B's store updates → 
User B's UI updates automatically
```

---

## ✅ Feature Completion Checklist

Each feature should have:
- [ ] Clear entry points
- [ ] Intuitive creation flow
- [ ] Real-time sync
- [ ] Offline support
- [ ] Error handling
- [ ] Loading states
- [ ] Success feedback
- [ ] Edit/delete capabilities
- [ ] Notifications (where applicable)
- [ ] Analytics tracking

---

**This document serves as the single source of truth for understanding how each feature works end-to-end.**

