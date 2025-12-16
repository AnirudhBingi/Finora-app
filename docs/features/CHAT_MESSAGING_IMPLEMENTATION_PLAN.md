# Chat/Messaging Feature Implementation Plan

**Date:** 2025-01-24  
**Feature:** Chat/Messaging  
**Current Completeness:** 60%  
**Target Completeness:** 85%  
**Status:** Planning Phase

---

## 📋 Overview

This document provides a detailed implementation plan for completing the Chat/Messaging feature. Focus is on group chat, typing indicators, and message notifications.

---

## 🎯 Implementation Phases

### **Phase 1: Critical Missing Features (Must Have)**

#### **1.1 Group Chat**

**Current State:**
- ✅ One-on-one chat exists
- ✅ Chat rooms exist
- ❌ No group chat support
- ❌ No group chat creation
- ❌ No group chat management

**Tasks:**
1. **Group Chat Data Structure (2 hours)**
   - [ ] Add `isGroupChat` field to chat room
   - [ ] Add `groupName` field
   - [ ] Add `groupMembers` array
   - [ ] Add `groupAdmin` field
   - [ ] Update chat room type definition

2. **Create Group Chat UI (4 hours)**
   - [ ] Add "Create Group Chat" button in InboxScreen
   - [ ] Create `CreateGroupChatScreen.tsx`
   - [ ] Select multiple friends/contacts
   - [ ] Set group name
   - [ ] Create group chat room
   - [ ] Navigate to group chat

3. **Group Chat Management (4 hours)**
   - [ ] Add group info header in chat screen
   - [ ] Show group members list
   - [ ] Add "Add Members" button (admin only)
   - [ ] Add "Remove Members" button (admin only)
   - [ ] Add "Leave Group" button
   - [ ] Add "Delete Group" button (admin only)

4. **Group Chat Messages (2 hours)**
   - [ ] Show sender name in group messages
   - [ ] Show sender avatar
   - [ ] Update message display for groups
   - [ ] Handle member join/leave messages

**Total Effort:** 12 hours  
**Priority:** High  
**Dependencies:** Chat service (already exists)

---

#### **1.2 Typing Indicators**

**Current State:**
- ✅ Messages can be sent
- ❌ No typing indicators
- ❌ No real-time typing status

**Tasks:**
1. **Typing Status Tracking (2 hours)**
   - [ ] Add `typingUsers` field to chat room
   - [ ] Update typing status when user types
   - [ ] Clear typing status after 3 seconds of inactivity
   - [ ] Use Firestore real-time listeners

2. **Typing Indicator UI (2 hours)**
   - [ ] Show "User is typing..." message
   - [ ] Show multiple users typing
   - [ ] Add typing indicator component
   - [ ] Update in real-time

**Total Effort:** 4 hours  
**Priority:** Medium  
**Dependencies:** Firestore real-time listeners

---

#### **1.3 Message Notifications**

**Current State:**
- ✅ Push notifications exist
- ❌ No chat-specific notifications
- ❌ No message notifications

**Tasks:**
1. **Message Notification Service (2 hours)**
   - [ ] Create Cloud Function to send notifications on new message
   - [ ] Check if user is not in chat screen
   - [ ] Send push notification
   - [ ] Include message preview
   - [ ] Include sender name

2. **Notification Settings (1 hour)**
   - [ ] Add chat notification toggle
   - [ ] Add "Do Not Disturb" mode
   - [ ] Add quiet hours for chat

**Total Effort:** 3 hours  
**Priority:** Medium  
**Dependencies:** Push notification service (already exists), Cloud Functions

---

#### **1.4 Message Enhancements**

**Current State:**
- ✅ Messages can be sent
- ❌ No message editing
- ❌ No message deletion
- ❌ No message reactions

**Tasks:**
1. **Message Editing (3 hours)**
   - [ ] Add "Edit" button to messages (sender only, within 15 minutes)
   - [ ] Edit message in place
   - [ ] Show "Edited" indicator
   - [ ] Update message in Firestore
   - [ ] Update UI

2. **Message Deletion (2 hours)**
   - [ ] Add "Delete" button to messages (sender only)
   - [ ] Show confirmation dialog
   - [ ] Delete message from Firestore
   - [ ] Update UI
   - [ ] Option: Delete for everyone (group chats)

3. **Message Reactions (3 hours)**
   - [ ] Add reaction buttons (like, etc.)
   - [ ] Store reactions in message document
   - [ ] Show reaction count
   - [ ] Show who reacted
   - [ ] Allow multiple reactions per user

**Total Effort:** 8 hours  
**Priority:** Low  
**Dependencies:** None

---

### **Phase 2: High-Value Enhancements**

#### **2.1 Online Status**

**Tasks:**
1. **Online Status Tracking (2 hours)**
   - [ ] Track user online status
   - [ ] Update `lastSeen` timestamp
   - [ ] Use Firestore presence

2. **Online Status UI (2 hours)**
   - [ ] Show online/offline indicator
   - [ ] Show "last seen" time
   - [ ] Update in real-time

**Total Effort:** 4 hours  
**Priority:** Low

---

#### **2.2 Message Search**

**Tasks:**
1. **Message Search (3 hours)**
   - [ ] Add search bar in chat screen
   - [ ] Search messages in current chat
   - [ ] Highlight search results
   - [ ] Navigate to message

**Total Effort:** 3 hours  
**Priority:** Low

---

## 📊 Implementation Timeline

### **Week 1: Phase 1 Critical Features**

**Day 1-2: Group Chat (12 hours)**
- Group chat data structure
- Create group chat UI
- Group chat management
- Group chat messages

**Day 3: Typing Indicators & Notifications (7 hours)**
- Typing status tracking
- Typing indicator UI
- Message notification service
- Notification settings

**Day 4: Message Enhancements (8 hours)**
- Message editing
- Message deletion
- Message reactions

**Total Week 1:** 27 hours

### **Week 2: Phase 2 Enhancements (Optional)**

- Online status (4 hours)
- Message search (3 hours)

**Total Week 2:** 7 hours

---

## ✅ Acceptance Criteria

### **Group Chat**
- [ ] User can create group chat
- [ ] Multiple members can be added
- [ ] Group chat messages show sender name
- [ ] Group admin can manage members
- [ ] Users can leave group

### **Typing Indicators**
- [ ] Typing status updates in real-time
- [ ] "User is typing..." message shown
- [ ] Multiple users typing shown

### **Message Notifications**
- [ ] Push notification sent on new message
- [ ] Notification includes message preview
- [ ] Notification settings work

### **Message Enhancements**
- [ ] User can edit own messages
- [ ] User can delete own messages
- [ ] Users can react to messages

---

## 🔗 Dependencies

- Chat service - Already exists
- Push notification service - Already exists
- Firestore real-time listeners - Already in use

---

## 📝 Notes

- Core one-on-one chat is complete
- Group chat is high priority
- Typing indicators improve UX
- Message enhancements are nice-to-have

---

**This plan will be updated as implementation progresses.**

