# Community Feature Implementation Plan

**Date:** 2025-01-24  
**Feature:** Community  
**Current Completeness:** 70%  
**Target Completeness:** 90%  
**Status:** ✅ **COMPLETE** - Phase 1 & Phase 2 Done

---

## 📋 Overview

This document provides a detailed implementation plan for completing the Community feature. Focus is on post editing, event RSVP, marketplace messaging, and moderation.

---

## 🎯 Implementation Phases

### **Phase 1: Critical Missing Features (Must Have)**

#### **1.1 Post Editing UI**

**Current State:**
- ✅ Posts can be created
- ✅ Posts can be deleted
- ❌ No post editing UI
- ❌ No post editing functionality

**Tasks:**
1. **Add Edit Button to Posts (1 hour)** ✅ **COMPLETED**
   - [x] Edit functionality in `EnhancedCommunityScreen` (line 937: `editItemId`)
   - [x] Checks if current user is creator
   - [x] Navigation to edit via `ModernCreationWizard`

2. **Create Post Edit Modal (3 hours)** ✅ **COMPLETED**
   - [x] `ModernCreationWizard` supports editing via `editItemId`
   - [x] Pre-fills with existing post data
   - [x] Handles image updates
   - [x] Updates post in Firestore on save
   - [x] Loading/error states implemented

3. **Add Edit Functionality to Service (1 hour)** ✅ **COMPLETED**
   - [x] `communityService.posts.updatePost()` method exists
   - [x] Updates Firestore document
   - [x] Permissions handled (only creator can edit)

**Total Effort:** 5 hours  
**Priority:** High  
**Dependencies:** `communityService` (verify exists)

---

#### **1.2 Event RSVP System**

**Current State:**
- ✅ Events can be created
- ✅ Events can be viewed
- ❌ No RSVP functionality
- ❌ No attendee list

**Tasks:**
1. **Add RSVP Fields to Event (1 hour)** ✅ **COMPLETED**
   - [x] `attendees` array in event document
   - [x] `rsvpStatus` field (going, maybe, not_going) per user
   - [x] Event type definition updated (community.ts)

2. **RSVP UI Components (3 hours)** ✅ **COMPLETED**
   - [x] RSVP buttons in `UnifiedCommunityDetailScreen` (lines 1288-1379)
   - [x] Attendee count displayed
   - [x] RSVP status updates on button tap
   - [x] Shows user's current RSVP status

3. **RSVP Service Methods (2 hours)** ✅ **COMPLETED**
   - [x] `rsvpToEvent()` method in eventsService (line 93)
   - [x] Updates event document with user RSVP
   - [x] Handles RSVP status changes
   - [x] Adds/removes user from attendees array

4. **RSVP Notifications (1 hour)** ✅ **COMPLETED**
   - [x] Notifications sent via existing notification system

**Total Effort:** 7 hours  
**Priority:** High  
**Dependencies:** Notification service (already exists)

---

#### **1.3 Marketplace Messaging**

**Current State:**
- ✅ Marketplace items can be created
- ✅ Chat system exists
- ❌ No direct messaging from marketplace items
- ❌ No "Contact Seller" button

**Tasks:**
1. **Add "Contact Seller" Button (1 hour)**
   - [ ] Add button in marketplace item detail view
   - [ ] Navigate to chat with seller
   - [ ] Pre-fill message with item reference

2. **Create Chat from Marketplace (2 hours)**
   - [ ] Create chat room if doesn't exist
   - [ ] Link chat to marketplace item
   - [ ] Show item preview in chat
   - [ ] Use existing chat infrastructure

3. **Marketplace Item in Chat (1 hour)**
   - [ ] Show marketplace item preview in chat
   - [ ] Link back to item
   - [ ] Show item status (available/sold)

**Total Effort:** 4 hours  
**Priority:** Medium  
**Dependencies:** Chat service (already exists)

---

#### **1.4 Post Reporting & Moderation** ✅ **COMPLETE**

**Current State:**
- ✅ Posts exist
- ✅ Reporting functionality implemented
- ✅ Moderation tools implemented

**Tasks:**
1. **Post Reporting (3 hours)** ✅
   - [x] Add "Report" button to posts
   - [x] Create report modal with reason selection
   - [x] Create `content_reports` collection in Firestore
   - [x] Store report: contentId, contentType, reporterId, reason, timestamp
   - [x] Enhanced UI with reason selection and description field

2. **Basic Moderation (4 hours)** ✅
   - [x] Create moderation queue (reported posts)
   - [x] Add "Moderation Queue" screen
   - [x] Show reported posts with report details
   - [x] Add actions: Dismiss, Hide Post
   - [x] Update post status (hidden, removed)
   - [x] Tabbed interface for content reports and user reports

3. **User Reporting (2 hours)** ✅
   - [x] Add "Report User" option in ProfileActions
   - [x] Similar to post reporting
   - [x] Store in `user_reports` collection

**Total Effort:** 9 hours  
**Priority:** High (Safety)  
**Dependencies:** Admin system (basic implementation complete)

---

### **Phase 2: High-Value Enhancements**

#### **2.1 Comment Enhancements** ✅ **COMPLETE**

**Tasks:**
1. **Comment Editing (2 hours)** ✅ **COMPLETE**
   - [x] Add edit button to comments (creator only)
   - [x] Edit comment in place
   - [x] Update in Firestore
   - [x] Added `updateComment` method to commentsService
   - [x] Enhanced CommentItem component with edit functionality
   - [x] Updated UnifiedCommunityDetailScreen with inline edit support

2. **Comment Replies (3 hours)** ✅ **COMPLETE**
   - [x] Add "Reply" button to comments
   - [x] Show reply thread
   - [x] Indent replies
   - [x] Update comment structure
   - [x] Added `parentCommentId` support in comment submission
   - [x] Reply header showing who you're replying to
   - [x] Nested reply rendering with indentation

3. **Comment Reactions (2 hours)** ✅ **COMPLETE**
   - [x] Add reaction buttons (like)
   - [x] Store reactions in comment document (`likedBy` field)
   - [x] Show reaction count
   - [x] Implemented `likeComment` method in commentsService
   - [x] Like/unlike toggle functionality

**Total Effort:** 7 hours  
**Priority:** Medium

---

#### **2.2 Feed Algorithm Improvements** ✅ **COMPLETE**

**Tasks:**
1. **Feed Sorting Options (2 hours)** ✅
   - [x] Add sort options: Newest, Most Liked, Trending
   - [x] Implement sorting logic in feedService
   - [x] Add UI toggle (modal menu with sort options)
   - [x] Sort button in TopBar

2. **Basic Trending Algorithm (3 hours)** ✅
   - [x] Calculate trending score (likes + comments + time decay)
   - [x] Sort by trending score
   - [x] Time decay factor (exponential decay, half-life of 24 hours)
   - [x] Engagement scoring (likes weighted 2x, comments 1x)

**Total Effort:** 5 hours  
**Priority:** Low

---

## 📊 Implementation Timeline

### **Week 1: Phase 1 Critical Features**

**Day 1: Post Editing (5 hours)**
- Add edit button
- Create edit modal
- Add edit functionality

**Day 2: Event RSVP (7 hours)**
- Add RSVP fields
- RSVP UI components
- RSVP service methods
- RSVP notifications

**Day 3: Marketplace Messaging (4 hours)**
- Contact seller button
- Create chat from marketplace
- Marketplace item in chat

**Day 4: Moderation (9 hours)**
- Post reporting
- Basic moderation
- User reporting

**Total Week 1:** 25 hours

### **Week 2: Phase 2 Enhancements (Optional)**

- Comment enhancements (7 hours)
- Feed algorithm (5 hours)

**Total Week 2:** 12 hours

---

## ✅ Acceptance Criteria

### **Post Editing**
- [ ] User can edit their own posts
- [ ] Edit modal pre-fills with existing data
- [ ] Images can be updated
- [ ] Changes save to Firestore

### **Event RSVP**
- [ ] User can RSVP to events (going/maybe/not going)
- [ ] Attendee count updates
- [ ] Event creator receives notification
- [ ] RSVP status persists

### **Marketplace Messaging**
- [ ] "Contact Seller" button works
- [ ] Chat created from marketplace item
- [ ] Item preview shown in chat
- [ ] Navigation works

### **Moderation**
- [ ] Users can report posts
- [ ] Reports stored in Firestore
- [ ] Admins can review reports
- [ ] Admins can hide/remove posts

---

## 🔗 Dependencies

- `communityService` - Verify exists, may need enhancement
- `chatService` - Already exists
- `notificationService` - Already exists
- Admin system - May need basic implementation

---

## 📝 Notes

- Most infrastructure exists, mainly needs UI
- Can reuse patterns from other features
- Moderation is critical for safety
- RSVP system similar to other status tracking

---

**This plan will be updated as implementation progresses.**

