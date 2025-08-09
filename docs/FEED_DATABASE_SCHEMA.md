# Feed System Database Schema

## Overview
This document outlines the Firestore database collections and indexes needed for the BillChop community feed system.

## Collections

### 1. `community_posts`
Main collection for all community posts.

**Document Structure:**
```typescript
{
  id: string, // Auto-generated
  userId: string, // User who created the post
  userName: string,
  userProfilePicture?: string,
  userReliabilityScore: number,
  
  // Post content
  type: 'accommodation' | 'marketplace' | 'general' | 'roommate_search' | 'event' | 'question' | 'announcement',
  title: string,
  content: string,
  images?: string[],
  
  // Social associations
  groupId?: string, // If shared in a group
  groupName?: string,
  sharedWithFriends?: string[], // Specific friends
  isPublic: boolean,
  
  // Location
  location?: {
    city: string,
    country: string,
    coordinates?: { latitude: number, longitude: number }
  },
  
  // Category-specific details
  accommodationDetails?: {
    rent: number,
    currency: string,
    roomType: 'private' | 'shared',
    availableFrom: Timestamp,
    leaseTerm: 'monthly' | '6_months' | '12_months' | 'flexible',
    utilities: number,
    deposit: number
  },
  
  marketplaceDetails?: {
    price: number,
    currency: string,
    category: 'furniture' | 'electronics' | 'kitchen' | 'bedding' | 'decor' | 'other',
    condition: 'new' | 'like_new' | 'good' | 'fair' | 'poor',
    isNegotiable: boolean
  },
  
  roommateSearchDetails?: {
    budget: {
      min: number,
      max: number,
      currency: string
    },
    roommateCount: number,
    moveInDate: Timestamp,
    lifestyleTags: string[]
  },
  
  // Engagement metrics
  likes: number,
  comments: number,
  shares: number,
  views: number,
  
  // User interactions (for current user)
  userLiked: boolean,
  userCommented: boolean,
  userShared: boolean,
  
  // Metadata
  tags: string[],
  isActive: boolean,
  isVerified: boolean,
  createdAt: Timestamp,
  updatedAt: Timestamp,
  expiresAt?: Timestamp,
  
  // Moderation
  status: 'active' | 'pending' | 'flagged' | 'removed',
  flaggedBy?: string[],
  moderationNotes?: string
}
```

### 2. `feed_comments`
Comments on community posts.

**Document Structure:**
```typescript
{
  id: string, // Auto-generated
  postId: string, // Reference to community_posts
  userId: string,
  userName: string,
  userProfilePicture?: string,
  content: string,
  likes: number,
  userLiked: boolean,
  parentCommentId?: string, // For nested replies
  createdAt: Timestamp,
  updatedAt: Timestamp
}
```

### 3. `community_events`
Community events and meetups.

**Document Structure:**
```typescript
{
  id: string, // Auto-generated
  title: string,
  description: string,
  organizerId: string,
  organizerName: string,
  eventType: 'meetup' | 'workshop' | 'social' | 'study_group' | 'other',
  
  // Event details
  startDate: Timestamp,
  endDate: Timestamp,
  location: {
    address: string,
    city: string,
    coordinates?: { latitude: number, longitude: number }
  },
  
  // Registration
  maxAttendees?: number,
  currentAttendees: number,
  attendees: string[],
  isPublic: boolean,
  
  // Media
  images?: string[],
  coverImage?: string,
  
  // Status
  status: 'upcoming' | 'ongoing' | 'completed' | 'cancelled',
  createdAt: Timestamp,
  updatedAt: Timestamp
}
```

### 4. `community_announcements`
System announcements and notifications.

**Document Structure:**
```typescript
{
  id: string, // Auto-generated
  title: string,
  content: string,
  type: 'info' | 'warning' | 'success' | 'urgent',
  targetAudience: 'all' | 'new_users' | 'verified_users' | 'premium_users',
  
  // Display settings
  isPinned: boolean,
  showUntil: Timestamp,
  priority: 'high' | 'medium' | 'low',
  
  // Engagement
  readBy: string[],
  acknowledgedBy: string[],
  
  createdAt: Timestamp,
  createdBy: string,
  updatedAt: Timestamp
}
```

### 5. `feed_interactions`
Track user interactions with feed items.

**Document Structure:**
```typescript
{
  id: string, // Auto-generated
  userId: string,
  itemId: string, // Reference to post/event/announcement
  itemType: 'post' | 'event' | 'announcement',
  interactionType: 'view' | 'like' | 'comment' | 'share',
  createdAt: Timestamp
}
```

## Required Indexes

### 1. `community_posts` Collection

**Index 1: Active Posts by Creation Date**
- Fields: `isActive` (ascending), `createdAt` (descending)
- Query scope: Collection
- Purpose: Get recent active posts

**Index 2: Posts by User**
- Fields: `userId` (ascending), `createdAt` (descending)
- Query scope: Collection
- Purpose: Get posts by specific user

**Index 3: Posts by Type**
- Fields: `type` (ascending), `createdAt` (descending)
- Query scope: Collection
- Purpose: Filter posts by type

**Index 4: Group Posts**
- Fields: `groupId` (ascending), `createdAt` (descending)
- Query scope: Collection
- Purpose: Get posts from specific groups

**Index 5: Location-based Posts**
- Fields: `location.city` (ascending), `createdAt` (descending)
- Query scope: Collection
- Purpose: Get posts by location

**Index 6: Public Posts**
- Fields: `isPublic` (ascending), `createdAt` (descending)
- Query scope: Collection
- Purpose: Get public posts

### 2. `feed_comments` Collection

**Index 1: Comments by Post**
- Fields: `postId` (ascending), `createdAt` (ascending)
- Query scope: Collection
- Purpose: Get comments for a specific post

**Index 2: Comments by User**
- Fields: `userId` (ascending), `createdAt` (descending)
- Query scope: Collection
- Purpose: Get comments by specific user

### 3. `community_events` Collection

**Index 1: Events by Status**
- Fields: `status` (ascending), `startDate` (ascending)
- Query scope: Collection
- Purpose: Get upcoming events

**Index 2: Events by Location**
- Fields: `location.city` (ascending), `startDate` (ascending)
- Query scope: Collection
- Purpose: Get events by location

**Index 3: Events by Type**
- Fields: `eventType` (ascending), `startDate` (ascending)
- Query scope: Collection
- Purpose: Filter events by type

### 4. `community_announcements` Collection

**Index 1: Announcements by Priority**
- Fields: `priority` (ascending), `createdAt` (descending)
- Query scope: Collection
- Purpose: Get high-priority announcements

**Index 2: Announcements by Target Audience**
- Fields: `targetAudience` (ascending), `createdAt` (descending)
- Query scope: Collection
- Purpose: Filter announcements by audience

### 5. `feed_interactions` Collection

**Index 1: Interactions by User**
- Fields: `userId` (ascending), `createdAt` (descending)
- Query scope: Collection
- Purpose: Get user's interaction history

**Index 2: Interactions by Item**
- Fields: `itemId` (ascending), `interactionType` (ascending)
- Query scope: Collection
- Purpose: Get interactions for specific items

## Security Rules

### `community_posts`
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /community_posts/{postId} {
      allow read: if request.auth != null;
      allow create: if request.auth != null && 
        request.auth.uid == resource.data.userId;
      allow update: if request.auth != null && 
        request.auth.uid == resource.data.userId;
      allow delete: if request.auth != null && 
        request.auth.uid == resource.data.userId;
    }
  }
}
```

### `feed_comments`
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /feed_comments/{commentId} {
      allow read: if request.auth != null;
      allow create: if request.auth != null && 
        request.auth.uid == resource.data.userId;
      allow update: if request.auth != null && 
        request.auth.uid == resource.data.userId;
      allow delete: if request.auth != null && 
        request.auth.uid == resource.data.userId;
    }
  }
}
```

## Feed Algorithm Configuration

The feed algorithm uses the following default configuration:

```typescript
{
  friendPostWeight: 0.8,        // Posts from friends get 80% boost
  groupPostWeight: 0.6,         // Posts from groups get 60% boost
  communityPostWeight: 0.3,     // General community posts get 30% boost
  timeDecayFactor: 0.1,         // Newer posts get higher scores
  likeBoostFactor: 0.05,        // Each like adds 5% to score
  commentBoostFactor: 0.1,      // Each comment adds 10% to score
  shareBoostFactor: 0.15,       // Each share adds 15% to score
  accommodationBoost: 0.2,      // Accommodation posts get 20% boost
  marketplaceBoost: 0.15,       // Marketplace posts get 15% boost
  eventBoost: 0.25,             // Events get 25% boost
  questionBoost: 0.1,           // Questions get 10% boost
  reliabilityScoreWeight: 0.1,  // User reliability affects score
  maxFeedItems: 50,             // Maximum items in feed
  cacheDuration: 5              // Cache for 5 minutes
}
```

## Implementation Steps

1. **Create Collections**: Set up all required collections in Firestore
2. **Create Indexes**: Create all required composite indexes
3. **Set Security Rules**: Implement proper security rules
4. **Test Feed Algorithm**: Verify the algorithm works correctly
5. **Monitor Performance**: Track query performance and optimize

## Performance Considerations

- Use pagination for large feeds
- Implement caching for frequently accessed data
- Monitor index usage and optimize as needed
- Consider using Cloud Functions for complex feed generation
- Implement real-time updates using Firestore listeners 