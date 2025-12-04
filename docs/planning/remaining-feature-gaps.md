---
summary: |
  Remaining feature gaps from October 2025 audit that need implementation.
  3 gaps requiring verification and potential fixes.
audience: [Developers, QA]
status: authoritative
last_updated: 2025-10-13
related_docs:
  - /docs/archive/features/feature-audit-oct-2025-resolved.md
  - /docs/reference/SERVICE_USAGE.md
  - /docs/patterns/SYNC_PATTERNS.md
---

# ⚠️ REMAINING FEATURE GAPS

**Source:** October 2025 Comprehensive Feature Audit  
**Status:** 3 gaps remaining from original 10  
**Priority:** MEDIUM (Not blocking, but improves UX)  
**Estimated Effort:** 6-8 hours total

---

## 📊 Quick Summary

| Gap | Area | Priority | Effort | Status |
|-----|------|----------|--------|--------|
| **GAP #4** | Reliability Score Auto-load | Medium | 2h | Needs Verification |
| **GAP #8** | Community Data Auto-load | Medium | 2h | Needs Verification |
| **GAP #9-10** | Activity Events & Swipe Actions | Medium | 3-4h | Needs Implementation |

---

## ⚠️ GAP #4: Reliability Score Auto-Load

### Problem Statement
```
Reliability scores exist and can be loaded manually
But they're not automatically loaded when user logs in
Result: Score header shows "Loading..." until manual refresh
```

### Current State
**What exists:**
- ✅ `UnifiedCommunityService.getReliabilityScore(userId)` - Method exists
- ✅ `UnifiedCommunityService.subscribeToReliabilityScore()` - Real-time listener exists (line 989)
- ✅ `useUserStore.reliabilityScores` - State exists
- ✅ `useUserStore.loadReliabilityScores()` - Method exists

**What's missing:**
- ❓ Auto-call on authentication success
- ❓ Real-time subscription setup
- ❓ Integration in auth flow

### Verification Steps
```typescript
// Check these locations:
1. src/state/useAuthStore.ts - After auth success
2. src/navigation/AppNavigator.tsx - After auto-login
3. src/state/useUserStore.ts - Automatic loading

// Look for:
loadReliabilityScores(currentUser.id);
subscribeToReliabilityScore(currentUser.id);
```

### Proposed Fix
```typescript
// In src/navigation/AppNavigator.tsx (or useAuthStore)
React.useEffect(() => {
  if (isAuthenticated && currentUser?.id) {
    // Load reliability score
    useUserStore.getState().loadReliabilityScores(currentUser.id);
    
    // Subscribe to real-time updates
    UnifiedCommunityService.subscribeToReliabilityScore(
      currentUser.id,
      (score) => {
        useUserStore.getState().updateReliabilityScore(score);
      }
    );
  }
}, [isAuthenticated, currentUser?.id]);
```

### Acceptance Criteria
- [ ] Reliability score loads automatically on login
- [ ] Real-time subscription active
- [ ] Score updates when changes occur
- [ ] No manual refresh needed
- [ ] Works across device switches

### Estimated Effort
**2 hours** - Verification (1h) + Implementation (1h)

---

## ⚠️ GAP #8: Community Data Auto-Load

### Problem Statement
```
Community posts, marketplace items, room listings exist
useUserStore has methods to load them
But they're not called automatically on login
Result: Empty community feed until manual navigation
```

### Current State
**What exists:**
- ✅ `useUserStore.loadCommunityPosts()` - Method exists
- ✅ `useUserStore.loadMarketplaceItems()` - Method exists
- ✅ `useUserStore.loadRoomListings()` - Method exists
- ✅ `useUserStore.loadRoommateSearches()` - Method exists

**What's missing:**
- ❓ Auto-call on authentication success
- ❓ Real-time subscriptions for community data
- ❓ Integration in auth flow

### Verification Steps
```typescript
// Check these locations:
1. src/state/useAuthStore.ts - After login
2. src/navigation/AppNavigator.tsx - After authentication
3. src/screens/EnhancedCommunityScreen.tsx - On mount

// Look for:
loadCommunityPosts();
loadMarketplaceItems();
loadRoomListings();
loadRoommateSearches();
```

### Proposed Fix
```typescript
// In src/navigation/AppNavigator.tsx (similar to expense data)
React.useEffect(() => {
  if (isAuthenticated && currentUser?.id) {
    const userStore = useUserStore.getState();
    
    // Load community data
    userStore.loadCommunityPosts(currentUser.id);
    userStore.loadMarketplaceItems(currentUser.id);
    userStore.loadRoomListings(currentUser.id);
    userStore.loadRoommateSearches(currentUser.id);
    
    // Optional: Set up real-time listeners
    // (if not already in EnhancedCommunityScreen)
  }
}, [isAuthenticated, currentUser?.id]);
```

### Alternative Approach
```typescript
// Or create a consolidated method in useUserStore:
subscribeCommunityData(userId: string) {
  this.loadCommunityPosts(userId);
  this.loadMarketplaceItems(userId);
  this.loadRoomListings(userId);
  this.loadRoommateSearches(userId);
}

// Then call once:
useUserStore.getState().subscribeCommunityData(currentUser.id);
```

### Acceptance Criteria
- [ ] Community data loads on login
- [ ] Feed shows content immediately
- [ ] No empty state on first view
- [ ] Data persists in AsyncStorage
- [ ] Real-time updates work

### Estimated Effort
**2 hours** - Verification (1h) + Implementation (1h)

---

## ⚠️ GAP #9 & #10: Activity Events & Swipe Actions

### Combined Gap: Real-time Activity & User Interactions

#### GAP #9: Missing Activity Events Generation
**Priority:** MEDIUM  
**Status:** ⚠️ PARTIAL - Collection exists, generation missing

**Problem:**
```
RealTimeActivityTicker component expects real activity events
Currently uses generateMockActivityEvents()
No real Firebase-based event generation
```

**Current State:**
- ✅ `activity_events` collection exists (rules line 255)
- ✅ `RealTimeActivityTicker.tsx` component exists
- ❌ No real event generation logic
- ❌ Only mock data shown

**Proposed Solution:**

**Option A: Client-side event creation**
```typescript
// In relevant services (e.g., after creating post):
import { activityEventsService } from '../services/activityEventsService';

// After successful post creation
await activityEventsService.createEvent({
  type: 'new_post',
  userId: currentUser.id,
  userName: currentUser.name,
  content: `Posted: ${post.title}`,
  metadata: { postId: post.id },
  timestamp: new Date()
});
```

**Option B: Firebase Cloud Functions (Recommended)**
```javascript
// functions/src/index.ts
exports.onPostCreated = functions.firestore
  .document('community_posts/{postId}')
  .onCreate(async (snapshot, context) => {
    const post = snapshot.data();
    
    await admin.firestore().collection('activity_events').add({
      type: 'new_post',
      userId: post.userId,
      userName: post.userName,
      content: `Posted: ${post.title}`,
      metadata: { postId: snapshot.id },
      timestamp: admin.firestore.FieldValue.serverTimestamp()
    });
  });
```

**New File Needed:**
- `src/services/activityEventsService.ts` (if Option A)

**Existing File to Modify:**
- `functions/src/index.ts` (if Option B - requires Firebase Functions deployment)

#### GAP #10: Swipe Actions Not Wired
**Priority:** MEDIUM  
**Status:** ❌ NEEDS IMPLEMENTATION

**Problem:**
```
SwipeableFeedCard has swipe callbacks
But actions don't persist to backend
Swipes do nothing but animate
```

**Current State:**
- ✅ `SwipeableFeedCard.tsx` component exists
- ✅ Swipe gestures work
- ❌ No backend integration
- ❌ Actions not persisted

**Proposed Solution:**
```typescript
// In EnhancedCommunityScreen.tsx (or parent)
<SwipeableFeedCard
  post={post}
  onSwipeRight={async (post) => {
    // Like the post
    await communityService.likePost(post.id, currentUser.id);
    // Update local state
    setPostLiked(post.id, true);
  }}
  onSwipeLeft={async (post) => {
    // Pass/hide the post
    await communityService.hidePost(post.id, currentUser.id);
    // Remove from feed
    removePosFromFeed(post.id);
  }}
  onSwipeUp={async (post) => {
    // Save the post
    await communityService.savePost(post.id, currentUser.id);
    // Show confirmation
    showToast('Post saved!');
  }}
/>
```

**Methods Needed in UnifiedCommunityService:**
```typescript
async likePost(postId: string, userId: string): Promise<void> {
  const postRef = doc(db, "community_posts", postId);
  await updateDoc(postRef, {
    likes: arrayUnion(userId)
  });
}

async hidePost(postId: string, userId: string): Promise<void> {
  const userRef = doc(db, "users", userId);
  await updateDoc(userRef, {
    'preferences.hiddenPosts': arrayUnion(postId)
  });
}

async savePost(postId: string, userId: string): Promise<void> {
  await setDoc(doc(db, "user_saved_posts", `${userId}_${postId}`), {
    userId,
    postId,
    savedAt: serverTimestamp()
  });
}
```

### Combined Estimated Effort
**3-4 hours total**
- Activity events: 1-2h (client-side) or 2-3h (Cloud Functions)
- Swipe actions: 2h (wire existing component to backend)

---

## 🎯 Action Plan

### Step 1: Verification (1 hour)
- [ ] Check if reliability scores auto-load
- [ ] Check if community data auto-loads
- [ ] Document current behavior

### Step 2: Auto-Load Implementation (2 hours)
- [ ] Add reliability score load to auth flow
- [ ] Add community data load to auth flow
- [ ] Test cross-device sync

### Step 3: Activity Events (2 hours)
- [ ] Create activityEventsService (if client-side)
- [ ] OR Create Cloud Functions (if server-side)
- [ ] Wire to RealTimeActivityTicker
- [ ] Test event generation

### Step 4: Swipe Actions (2 hours)
- [ ] Add like/hide/save methods to UnifiedCommunityService
- [ ] Wire SwipeableFeedCard callbacks
- [ ] Test persistence
- [ ] Add optimistic updates

### Step 5: Testing & Polish (1 hour)
- [ ] Test all fixes
- [ ] Verify Firebase sync
- [ ] Check error handling
- [ ] Update documentation

**Total Timeline:** 6-8 hours

---

## 🔗 Related Gaps (From Original Audit)

These were mentioned but may also need attention:

### Chores Real-time Sync
**Status:** Needs verification  
**Impact:** Chores may not update in real-time

### Rideshare Real-time Sync
**Status:** Needs verification  
**Impact:** Rides may not update in real-time

### For You Algorithm Integration
**Status:** Algorithm exists but not used  
**Impact:** Feed shows unfiltered data

**Note:** These are lower priority than the 3 main gaps listed above.

---

## 📝 Notes

**Why These Weren't Fixed:**
- Not critical for core functionality
- Require more extensive changes
- Need product decision (client vs server-side events)
- Auto-load vs on-demand loading tradeoffs

**Workarounds Available:**
- Manual refresh works for scores
- Community screen loads on first visit
- Activity ticker shows some mock data
- Swipes provide visual feedback

**Impact if Not Fixed:**
- ⚠️ Slightly worse UX (manual refresh)
- ⚠️ Not truly "real-time" community
- ⚠️ Less engaging activity ticker
- ⚠️ Swipe actions feel incomplete

---

**Status:** 📋 ACTIVE PLANNING  
**Priority:** MEDIUM  
**Next Review:** After implementation verification  
**Owner:** Development Team


