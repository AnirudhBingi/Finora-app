# Multi-User Architecture Analysis & Implementation Guide

## 🎯 **Current Issues Fixed**

### ✅ **Issue 1: Tutorial/Guide Shows Every Time**
- **Problem**: Onboarding was triggered on every app reload
- **Solution**: Added `onboarding_completed` flag persistence using AsyncStorage
- **Result**: Onboarding only shows for new users

### ✅ **Issue 2: Authentication State Not Persisted**
- **Problem**: Users had to sign in every time they reloaded the app
- **Solution**: Implemented proper AsyncStorage persistence for user data and auth tokens
- **Result**: Users stay logged in between app sessions

### ✅ **Issue 3: Missing Onboarding Completion Tracking**
- **Problem**: No way to track if a user had completed onboarding
- **Solution**: Added onboarding status checking in AuthNavigator
- **Result**: Proper flow control between onboarding and main app

---

## 🏗️ **Multi-User Architecture Analysis**

### **1. User Management & Authentication**

#### **Splitwise Approach**
```
Users Collection:
- userId: string (Firebase Auth UID)
- email: string
- name: string
- profilePicture: string
- preferences: {
  currency: string
  language: string
  notifications: boolean
}
- createdAt: timestamp
- lastActiveAt: timestamp
- isActive: boolean
```

#### **Facebook Approach**
```
Users Collection:
- userId: string
- email: string
- name: string
- profilePicture: string
- privacySettings: {
  showInDirectory: boolean
  allowSearchByEmail: boolean
  showActivityLevel: boolean
}
- verificationStatus: 'verified' | 'unverified'
- reputation: number
- createdAt: timestamp
```

#### **Our Implementation**
```typescript
interface User {
  id: string;
  email: string;
  name: string;
  profilePicture?: string;
  preferences: {
    currency: string;
    language: string;
    notifications: boolean;
    privacySettings: {
      showInCommunity: boolean;
      showDependencyScore: boolean;
      showActivityLevel: boolean;
    };
  };
  createdAt: Date;
  lastActiveAt: Date;
  isActive: boolean;
}
```

### **2. Personal Finance Data Structure**

#### **Multi-Currency Support**
```typescript
interface PersonalExpense {
  id: string;
  userId: string;
  type: 'income' | 'expense';
  amount: number;
  currency: string; // Local or Home currency
  category: string;
  description: string;
  date: Date;
  tags: string[];
  receiptImage?: string;
  location?: {
    latitude: number;
    longitude: number;
    address: string;
  };
}

interface Budget {
  id: string;
  userId: string;
  name: string;
  amount: number;
  currency: string;
  period: 'weekly' | 'monthly' | 'yearly';
  categories: {
    [category: string]: number;
  };
  startDate: Date;
  endDate: Date;
}
```

#### **Data Storage Strategy**
- **Local Storage**: User's current location currency
- **Home Storage**: User's home country currency
- **Exchange Rates**: Real-time conversion using external APIs
- **Dual Tracking**: Maintain balances in both currencies

### **3. Shared Expenses (Split) Architecture**

#### **Splitwise-Style Implementation**
```typescript
interface Expense {
  id: string;
  groupId: string;
  paidBy: string; // userId
  amount: number;
  currency: string;
  description: string;
  date: Date;
  category: string;
  receiptImage?: string;
  splits: {
    userId: string;
    amount: number;
    percentage: number;
    status: 'pending' | 'accepted' | 'declined';
  }[];
  status: 'active' | 'settled' | 'cancelled';
  createdAt: Date;
  updatedAt: Date;
}

interface Group {
  id: string;
  name: string;
  description: string;
  members: {
    userId: string;
    role: 'admin' | 'member';
    joinedAt: Date;
    isActive: boolean;
  }[];
  currency: string;
  createdAt: Date;
  updatedAt: Date;
}

interface Settlement {
  id: string;
  groupId: string;
  fromUserId: string;
  toUserId: string;
  amount: number;
  currency: string;
  status: 'pending' | 'completed' | 'cancelled';
  method: 'cash' | 'bank_transfer' | 'digital_wallet';
  completedAt?: Date;
  notes?: string;
}
```

#### **Balance Calculation Algorithm**
```typescript
function calculateBalances(groupId: string): UserBalance[] {
  const expenses = getGroupExpenses(groupId);
  const balances: { [userId: string]: number } = {};
  
  // Initialize balances
  expenses.forEach(expense => {
    if (!balances[expense.paidBy]) balances[expense.paidBy] = 0;
    balances[expense.paidBy] += expense.amount;
    
    expense.splits.forEach(split => {
      if (!balances[split.userId]) balances[split.userId] = 0;
      balances[split.userId] -= split.amount;
    });
  });
  
  return Object.entries(balances).map(([userId, balance]) => ({
    userId,
    balance,
    isPositive: balance > 0,
    isNegative: balance < 0
  }));
}
```

### **4. Chores & Task Management**

#### **Gamified System (ChoreQuest)**
```typescript
interface Chore {
  id: string;
  groupId: string;
  title: string;
  description: string;
  assignedTo: string; // userId
  createdBy: string; // userId
  difficulty: 'easy' | 'medium' | 'hard';
  points: number;
  dueDate: Date;
  status: 'pending' | 'in_progress' | 'completed' | 'overdue';
  completedAt?: Date;
  completedBy?: string;
  verificationRequired: boolean;
  verifiedBy?: string;
  verifiedAt?: Date;
  category: 'cleaning' | 'maintenance' | 'shopping' | 'cooking';
  estimatedDuration: number; // minutes
  tags: string[];
}

interface ChoreLeaderboard {
  id: string;
  groupId: string;
  period: 'weekly' | 'monthly' | 'all_time';
  entries: {
    userId: string;
    userName: string;
    points: number;
    rank: number;
    choresCompleted: number;
    streak: number;
  }[];
  lastUpdated: Date;
}

interface Achievement {
  id: string;
  userId: string;
  type: 'chore_completion' | 'streak' | 'points_milestone';
  title: string;
  description: string;
  icon: string;
  unlockedAt: Date;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
}
```

### **5. Rideshare System**

#### **Uber-Style Implementation**
```typescript
interface RideShare {
  id: string;
  driverId: string;
  passengers: {
    userId: string;
    pickupLocation: string;
    dropoffLocation: string;
    status: 'confirmed' | 'cancelled' | 'completed';
    fare: number;
    currency: string;
  }[];
  vehicle: {
    make: string;
    model: string;
    year: number;
    color: string;
    licensePlate: string;
  };
  route: {
    startLocation: {
      latitude: number;
      longitude: number;
      address: string;
    };
    endLocation: {
      latitude: number;
      longitude: number;
      address: string;
    };
    distance: number; // km
    estimatedDuration: number; // minutes
  };
  schedule: {
    departureTime: Date;
    estimatedArrival: Date;
    isRecurring: boolean;
    recurringDays?: number[]; // 0-6 for Sunday-Saturday
  };
  cost: {
    baseFare: number;
    perKmRate: number;
    totalFare: number;
    currency: string;
    splitEqually: boolean;
  };
  status: 'scheduled' | 'in_progress' | 'completed' | 'cancelled';
  createdAt: Date;
  updatedAt: Date;
}
```

### **6. Community & Marketplace**

#### **Facebook-Style Community Features**
```typescript
interface CommunityPost {
  id: string;
  authorId: string;
  authorName: string;
  authorProfilePicture: string;
  content: string;
  images: string[];
  tags: string[];
  category: 'general' | 'housing' | 'transportation' | 'social' | 'marketplace';
  likes: string[]; // userIds
  comments: Comment[];
  shares: number;
  isPublic: boolean;
  visibility: 'public' | 'friends' | 'community' | 'private';
  createdAt: Date;
  updatedAt: Date;
}

interface RoomListing {
  id: string;
  userId: string;
  userName: string;
  title: string;
  description: string;
  address: string;
  coordinates: {
    latitude: number;
    longitude: number;
  };
  price: {
    amount: number;
    currency: string;
    period: 'monthly' | 'weekly' | 'daily';
  };
  details: {
    bedrooms: number;
    bathrooms: number;
    squareFootage: number;
    furnished: boolean;
    parking: boolean;
    petsAllowed: boolean;
  };
  amenities: string[];
  images: string[];
  availability: {
    startDate: Date;
    endDate?: Date;
    immediate: boolean;
  };
  requirements: {
    minAge?: number;
    maxAge?: number;
    gender?: 'male' | 'female' | 'any';
    studentOnly?: boolean;
    nonSmoker?: boolean;
    references?: boolean;
  };
  status: 'active' | 'rented' | 'inactive';
  views: number;
  inquiries: number;
  createdAt: Date;
  updatedAt: Date;
}

interface MarketplaceItem {
  id: string;
  userId: string;
  userName: string;
  title: string;
  description: string;
  category: 'furniture' | 'electronics' | 'books' | 'clothing' | 'other';
  condition: 'new' | 'like_new' | 'good' | 'fair' | 'poor';
  price: {
    amount: number;
    currency: string;
    negotiable: boolean;
  };
  images: string[];
  location: {
    address: string;
    coordinates: {
      latitude: number;
      longitude: number;
    };
  };
  tags: string[];
  status: 'available' | 'sold' | 'reserved';
  views: number;
  inquiries: number;
  createdAt: Date;
  updatedAt: Date;
}
```

### **7. Data Access Control & Security**

#### **Firebase Security Rules**
```javascript
// Firestore Security Rules
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Users can only access their own data
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
    
    // Groups: members can read, admins can write
    match /groups/{groupId} {
      allow read: if request.auth != null && 
        resource.data.members[request.auth.uid] != null;
      allow write: if request.auth != null && 
        resource.data.members[request.auth.uid].role == 'admin';
    }
    
    // Expenses: group members can read, group admins can write
    match /expenses/{expenseId} {
      allow read: if request.auth != null && 
        exists(/databases/$(database)/documents/groups/$(resource.data.groupId)) &&
        get(/databases/$(database)/documents/groups/$(resource.data.groupId)).data.members[request.auth.uid] != null;
      allow write: if request.auth != null && 
        exists(/databases/$(database)/documents/groups/$(resource.data.groupId)) &&
        get(/databases/$(database)/documents/groups/$(resource.data.groupId)).data.members[request.auth.uid].role == 'admin';
    }
    
    // Community posts: public posts readable by all, private posts by friends only
    match /communityPosts/{postId} {
      allow read: if resource.data.isPublic || 
        (request.auth != null && 
         (resource.data.authorId == request.auth.uid || 
          resource.data.visibility == 'public' ||
          resource.data.visibility == 'community'));
      allow write: if request.auth != null && 
        resource.data.authorId == request.auth.uid;
    }
  }
}
```

### **8. Real-Time Updates & Notifications**

#### **Firebase Cloud Functions**
```typescript
// Expense Split Notification
export const onExpenseCreated = functions.firestore
  .document('expenses/{expenseId}')
  .onCreate(async (snap, context) => {
    const expense = snap.data();
    const group = await getGroup(expense.groupId);
    
    // Notify all group members
    for (const member of group.members) {
      if (member.userId !== expense.paidBy) {
        await sendNotification(member.userId, {
          title: 'New Expense Split',
          body: `${expense.description} - $${expense.amount}`,
          data: {
            type: 'expense_split',
            expenseId: expense.id,
            groupId: expense.groupId
          }
        });
      }
    }
  });

// Chore Completion Points Update
export const onChoreCompleted = functions.firestore
  .document('chores/{choreId}')
  .onUpdate(async (change, context) => {
    const before = change.before.data();
    const after = change.after.data();
    
    if (before.status !== 'completed' && after.status === 'completed') {
      // Update user points
      await updateUserPoints(after.completedBy, after.points);
      
      // Check for achievements
      await checkAchievements(after.completedBy);
      
      // Update leaderboard
      await updateLeaderboard(after.groupId);
    }
  });
```

### **9. Performance Optimization**

#### **Data Fetching Strategies**
```typescript
// Lazy Loading with Pagination
async function loadExpenses(groupId: string, page: number = 1, limit: number = 20) {
  const offset = (page - 1) * limit;
  
  const query = query(
    collection(db, 'expenses'),
    where('groupId', '==', groupId),
    orderBy('createdAt', 'desc'),
    limit(limit),
    startAfter(offset)
  );
  
  return getDocs(query);
}

// Real-Time Subscriptions with Cleanup
function subscribeToGroupUpdates(groupId: string, callback: (updates: any) => void) {
  const unsubscribe = onSnapshot(
    doc(db, 'groups', groupId),
    (doc) => {
      if (doc.exists()) {
        callback(doc.data());
      }
    },
    (error) => {
      console.error('Group subscription error:', error);
    }
  );
  
  return unsubscribe;
}

// Offline Support with Local Caching
const expenseCache = new Map();

async function getExpense(expenseId: string) {
  // Check cache first
  if (expenseCache.has(expenseId)) {
    return expenseCache.get(expenseId);
  }
  
  // Fetch from Firestore
  const doc = await getDoc(doc(db, 'expenses', expenseId));
  if (doc.exists()) {
    const data = doc.data();
    expenseCache.set(expenseId, data);
    return data;
  }
  
  return null;
}
```

### **10. Scalability Considerations**

#### **Database Indexing**
```javascript
// Composite indexes for complex queries
{
  "indexes": [
    {
      "collectionGroup": "expenses",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "groupId", "order": "ASCENDING" },
        { "fieldPath": "createdAt", "order": "DESCENDING" }
      ]
    },
    {
      "collectionGroup": "chores",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "groupId", "order": "ASCENDING" },
        { "fieldPath": "status", "order": "ASCENDING" },
        { "fieldPath": "dueDate", "order": "ASCENDING" }
      ]
    }
  ]
}
```

#### **Data Sharding Strategy**
```typescript
// Shard by user ID for personal data
function getPersonalDataCollection(userId: string) {
  const shardId = userId.slice(-2); // Last 2 characters
  return `personalData_${shardId}`;
}

// Shard by group ID for shared data
function getGroupDataCollection(groupId: string) {
  const shardId = groupId.slice(-2);
  return `groupData_${shardId}`;
}
```

---

## 🚀 **Implementation Roadmap**

### **Phase 1: Core Authentication & Persistence** ✅
- [x] Fix onboarding persistence
- [x] Implement authentication state persistence
- [x] Add proper user flow control

### **Phase 2: Multi-User Data Structure**
- [ ] Implement user profiles and preferences
- [ ] Add group management system
- [ ] Create expense sharing infrastructure

### **Phase 3: Real-Time Features**
- [ ] Add Firebase real-time subscriptions
- [ ] Implement push notifications
- [ ] Add offline support

### **Phase 4: Community Features**
- [ ] Build marketplace system
- [ ] Add social features
- [ ] Implement reputation system

### **Phase 5: Performance & Scale**
- [ ] Add data caching
- [ ] Implement pagination
- [ ] Optimize database queries

---

## 💡 **Key Takeaways from Industry Analysis**

1. **Splitwise**: Focus on simple, clear balance calculations and settlement tracking
2. **Facebook**: Emphasize privacy controls and community engagement
3. **Uber**: Prioritize real-time location updates and payment processing
4. **Airbnb**: Build trust through verification systems and reviews

This architecture provides a solid foundation for building a scalable, multi-user application that can handle complex social interactions, financial calculations, and real-time updates while maintaining security and performance.
