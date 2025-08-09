# 🔥 FIRESTORE COMMUNITY STRUCTURE

## **📊 COLLECTIONS OVERVIEW**

### **1. USERS COLLECTION** (`users`)
```javascript
{
  id: "user_id",
  name: "John Doe",
  email: "john@example.com",
  profilePicture: "url",
  phoneNumber: "+1234567890",
  avatar: "url",
  isActive: true,
  joinedAt: timestamp,
  preferences: {
    currency: "USD",
    language: "en",
    notifications: true,
    privacySettings: {
      showInCommunity: true,
      showDependencyScore: true,
      showActivityLevel: true
    }
  },
  createdAt: timestamp,
  
  // Community-specific fields
  communityStats: {
    totalExpenses: 0,
    totalChores: 0,
    totalPoints: 0,
    dependencyScore: 0.0, // 0.0 to 1.0
    reliabilityScore: 0.0, // 0.0 to 1.0
    activityLevel: "high", // low, medium, high
    lastActiveAt: timestamp,
    groupsJoined: 0,
    friendsCount: 0,
    averageResponseTime: 0, // in hours
    completionRate: 0.0 // 0.0 to 1.0
  },
  
  // Location for community matching
  location: {
    city: "New York",
    country: "USA",
    coordinates: { latitude: 40.7128, longitude: -74.0060 },
    timezone: "America/New_York"
  },
  
  // Verification status
  verificationStatus: "verified", // pending, verified, unverified
  verificationMethod: "email", // email, phone, social
  isPremium: false
}
```

### **2. FRIEND_REQUESTS COLLECTION** (`friend_requests`)
```javascript
{
  id: "request_id",
  fromUserId: "user_id",
  fromUserName: "John Doe",
  fromUserEmail: "john@example.com",
  toUserId: "target_user_id",
  toUserName: "Jane Smith",
  toUserEmail: "jane@example.com",
  status: "pending", // pending, accepted, declined, cancelled
  message: "Hi! I'd like to add you as a friend.",
  createdAt: timestamp,
  respondedAt: timestamp,
  
  // Enhanced fields
  context: "shared_accommodation", // shared_accommodation, travel, work, other
  mutualFriends: ["friend1_id", "friend2_id"],
  commonGroups: ["group1_id", "group2_id"],
  suggestedBy: "system" // system, mutual_friend, group_member
}
```

### **3. FRIENDSHIPS COLLECTION** (`friendships`)
```javascript
{
  id: "friendship_id",
  user1Id: "user_id",
  user2Id: "friend_id",
  status: "active", // active, blocked, pending
  createdAt: timestamp,
  lastInteractionAt: timestamp,
  
  // Activity tracking
  sharedExpenses: 0,
  sharedChores: 0,
  totalTransactions: 0,
  averageSettlementTime: 0, // in hours
  trustScore: 0.0, // 0.0 to 1.0
  
  // Communication preferences
  notificationPreferences: {
    expenses: true,
    chores: true,
    settlements: true,
    community: true
  }
}
```

### **4. COMMUNITY_MEMBERS COLLECTION** (`community_members`)
```javascript
{
  id: "member_id",
  userId: "user_id",
  userName: "John Doe",
  userEmail: "john@example.com",
  profilePicture: "url",
  
  // Community visibility
  isVisible: true,
  showInDirectory: true,
  showDependencyScore: true,
  
  // Activity metrics
  lastActiveAt: timestamp,
  totalExpenses: 0,
  totalChores: 0,
  totalPoints: 0,
  
  // Dependency and reliability scores
  dependencyScore: 0.0, // Calculated based on activity
  reliabilityScore: 0.0, // Based on completion rates
  responseTime: 0, // Average response time in hours
  completionRate: 0.0, // Task completion rate
  
  // Community engagement
  groupsJoined: 0,
  friendsCount: 0,
  reputation: 0, // Community reputation score
  
  // Location for matching
  location: {
    city: "New York",
    country: "USA",
    coordinates: { latitude: 40.7128, longitude: -74.0060 }
  },
  
  // Preferences for matching
  preferences: {
    lookingFor: ["shared_accommodation", "travel_buddies"],
    maxDistance: 50, // in km
    activityLevel: "high", // low, medium, high
    budgetRange: "medium" // low, medium, high
  }
}
```

### **5. GROUPS COLLECTION** (`groups`)
```javascript
{
  id: "group_id",
  name: "Apartment 3B",
  description: "Shared apartment in downtown",
  members: ["user1_id", "user2_id", "user3_id"],
  createdBy: "user_id",
  createdAt: timestamp,
  isActive: true,
  type: "apartment", // apartment, trip, event, other
  currency: "USD",
  
  // Enhanced settings
  settings: {
    allowMemberExpenses: true,
    requireApproval: false,
    splitMethod: "equal", // equal, percentage, amount
    privacyLevel: "members_only", // public, members_only, private
    allowGuestExpenses: false,
    autoSettlement: false,
    choreRotation: true,
    dependencyTracking: true
  },
  
  // Community integration
  communityVisibility: "public", // public, members_only, private
  dependencyTracking: true,
  leaderboardEnabled: true,
  
  // Activity metrics
  totalExpenses: 0,
  totalChores: 0,
  averageDependencyScore: 0.0,
  lastActivityAt: timestamp
}
```

### **6. EXPENSES COLLECTION** (`expenses`)
```javascript
{
  id: "expense_id",
  title: "Grocery shopping",
  description: "Weekly groceries",
  amount: 150.00,
  currency: "USD",
  category: "groceries",
  paidBy: "user_id",
  splitBetween: ["user1_id", "user2_id", "user3_id"],
  groupId: "group_id",
  date: timestamp,
  createdAt: timestamp,
  isDraft: false,
  receipt: "url",
  
  // Split method properties
  splitMethod: "equal", // equal, percentage, custom
  splitPercentages: { "user1_id": 33.33, "user2_id": 33.33, "user3_id": 33.34 },
  splitAmounts: { "user1_id": 50.00, "user2_id": 50.00, "user3_id": 50.00 },
  
  // Community tracking
  isCommunityVisible: false, // For community insights
  dependencyImpact: 0.0, // Impact on dependency scores
  settlementStatus: "pending", // pending, partial, completed
  
  // Rideshare specific
  isRideShare: false,
  rideDetails: {
    type: "fixed", // fixed, per_mile
    distance: 0,
    duration: 0,
    rate: 0,
    startLocation: { latitude: 0, longitude: 0 },
    endLocation: { latitude: 0, longitude: 0 }
  }
}
```

### **7. CHORES COLLECTION** (`chores`)
```javascript
{
  id: "chore_id",
  title: "Clean kitchen",
  description: "Weekly kitchen cleaning",
  category: "kitchen",
  assignedTo: "user_id",
  groupId: "group_id",
  points: 50,
  dueDate: timestamp,
  completedAt: timestamp,
  completedBy: "user_id",
  isRecurring: true,
  recurringPattern: "weekly",
  rotationType: "rotate", // fixed, rotate, random
  priorityLevel: "medium", // low, medium, high, urgent
  status: "completed", // pending, in_progress, completed, overdue
  createdBy: "user_id",
  createdAt: timestamp,
  photo: "url",
  verificationType: "auto", // auto, group_approval, time_based
  verificationStatus: "approved", // pending, approved, rejected
  verificationComments: "Looks great!",
  estimatedDuration: 30, // in minutes
  actualDuration: 25, // in minutes
  tags: ["cleaning", "weekly"],
  
  // Grab task system
  choreType: "individual", // individual, group, grab
  grabStatus: "available", // available, claimed, accepted, rejected
  claimedBy: "user_id",
  claimedAt: timestamp,
  acceptedAt: timestamp,
  rejectedAt: timestamp,
  rejectionReason: "Too busy",
  groupMembersNotified: ["user1_id", "user2_id"],
  
  // Community tracking
  dependencyImpact: 0.0, // Impact on dependency scores
  reliabilityImpact: 0.0, // Impact on reliability scores
  isCommunityVisible: false
}
```

### **8. PERSONAL_EXPENSES COLLECTION** (`personal_expenses`)
```javascript
{
  id: "expense_id",
  title: "Coffee",
  amount: 5.50,
  currency: "USD",
  category: "food",
  type: "expense", // expense, income
  date: timestamp,
  description: "Morning coffee",
  isHomeCountry: false,
  userId: "user_id",
  createdAt: timestamp,
  lockedExchangeRate: 1.0,
  
  // Community insights (anonymized)
  isCommunityInsight: false, // For community spending patterns
  categoryInsight: false, // For category-based insights
  budgetInsight: false // For budget-related insights
}
```

### **9. DEPENDENCY_SCORES COLLECTION** (`dependency_scores`)
```javascript
{
  id: "score_id",
  userId: "user_id",
  userName: "John Doe",
  
  // Calculated scores
  dependencyScore: 0.75, // 0.0 to 1.0 (higher = more dependent)
  reliabilityScore: 0.85, // 0.0 to 1.0 (higher = more reliable)
  activityScore: 0.90, // 0.0 to 1.0 (higher = more active)
  responseScore: 0.80, // 0.0 to 1.0 (higher = faster response)
  
  // Detailed metrics
  metrics: {
    totalExpenses: 45,
    totalChores: 23,
    completedChores: 20,
    pendingChores: 3,
    averageResponseTime: 2.5, // in hours
    completionRate: 0.87, // 0.0 to 1.0
    settlementRate: 0.92, // 0.0 to 1.0
    groupParticipation: 0.95, // 0.0 to 1.0
    friendInteractions: 15,
    lastActivityDays: 1
  },
  
  // Context-specific scores
  contextScores: {
    shared_accommodation: 0.75,
    travel: 0.60,
    work: 0.80,
    social: 0.85
  },
  
  // Historical tracking
  history: [
    {
      date: timestamp,
      dependencyScore: 0.70,
      reliabilityScore: 0.80,
      activityScore: 0.85
    }
  ],
  
  lastUpdated: timestamp,
  nextUpdate: timestamp
}
```

### **10. COMMUNITY_INSIGHTS COLLECTION** (`community_insights`)
```javascript
{
  id: "insight_id",
  type: "spending_pattern", // spending_pattern, dependency_trend, reliability_analysis
  title: "Monthly Spending Analysis",
  description: "Community spending patterns for March 2024",
  data: {
    averageExpense: 45.50,
    topCategories: ["food", "transportation", "utilities"],
    dependencyTrend: "decreasing",
    reliabilityTrend: "increasing"
  },
  createdAt: timestamp,
  expiresAt: timestamp,
  
  // Visibility settings
  isPublic: true,
  targetAudience: "all", // all, shared_accommodation, travelers
  location: "global" // global, city, country
}
```

### **11. NOTIFICATIONS COLLECTION** (`notifications`)
```javascript
{
  id: "notification_id",
  userId: "user_id",
  type: "friend_request", // friend_request, expense, chore, settlement, community
  title: "New Friend Request",
  message: "John Doe wants to add you as a friend",
  data: {
    requestId: "request_id",
    fromUserId: "user_id",
    fromUserName: "John Doe"
  },
  isRead: false,
  createdAt: timestamp,
  expiresAt: timestamp,
  
  // Action tracking
  actions: [
    {
      type: "accept",
      label: "Accept",
      action: "accept_friend_request"
    },
    {
      type: "decline",
      label: "Decline",
      action: "decline_friend_request"
    }
  ]
}
```

### **12. SETTLEMENTS COLLECTION** (`settlements`)
```javascript
{
  id: "settlement_id",
  fromUserId: "user_id",
  toUserId: "friend_id",
  amount: 25.00,
  currency: "USD",
  description: "Settlement for grocery expenses",
  date: timestamp,
  type: "settlement", // settlement, expense, ride, chore_reward
  status: "completed", // pending, completed, cancelled
  groupId: "group_id", // Optional
  expenseId: "expense_id", // Optional
  
  // Community tracking
  isCommunityVisible: false,
  dependencyImpact: 0.0,
  reliabilityImpact: 0.0
}
```

---

## **🔧 IMPLEMENTATION PRIORITIES**

### **Phase 1: Core Community Infrastructure**
1. ✅ **Enhanced User Management** - Add community fields
2. ✅ **Improved Friend System** - Better request handling
3. ✅ **Dependency Score Calculation** - Core algorithm
4. ✅ **Community Member Directory** - Public profiles

### **Phase 2: Advanced Features**
1. ✅ **Dependency Score Tracking** - Real-time updates
2. ✅ **Community Insights** - Analytics and trends
3. ✅ **Enhanced Notifications** - Community alerts
4. ✅ **Location-based Matching** - Find nearby members

### **Phase 3: Community Engagement**
1. ✅ **Community Leaderboards** - Cross-group rankings
2. ✅ **Reliability Scores** - Trust metrics
3. ✅ **Activity Tracking** - Engagement metrics
4. ✅ **Community Recommendations** - Smart suggestions

---

## **🎯 DEPENDENCY SCORE ALGORITHM**

### **Formula:**
```
DependencyScore = (
  (ExpenseDependency * 0.4) +
  (ChoreDependency * 0.3) +
  (SettlementDependency * 0.2) +
  (ResponseDependency * 0.1)
) * 100
```

### **Components:**
- **ExpenseDependency**: How often others pay for you vs. you paying
- **ChoreDependency**: How often others do your chores vs. you doing chores
- **SettlementDependency**: How often you owe vs. being owed
- **ResponseDependency**: How quickly you respond to requests

### **Score Interpretation:**
- **0.0-0.3**: Highly Independent
- **0.3-0.6**: Moderately Independent
- **0.6-0.8**: Somewhat Dependent
- **0.8-1.0**: Highly Dependent

---

## **🚀 NEXT STEPS**

1. **Update Firestore Security Rules** for new collections
2. **Enhance User Store** with community features
3. **Create Dependency Score Service** for calculations
4. **Build Community Screen** for member discovery
5. **Implement Enhanced Friend System** with better UX
6. **Add Community Notifications** for engagement
7. **Create Community Analytics** for insights

This structure provides a solid foundation for your community vision while maintaining the existing functionality! 🎉 