# Manual Testing Checklist

## Overview

This checklist ensures all features work correctly on real devices before production release. Test on **iOS 15+** and **Android 8+**.

**Testing Frequency:** Before each release, after major feature additions, and monthly regression testing.

---

## Pre-Testing Setup

- [ ] Clear app data (fresh install)
- [ ] Test on clean device (no previous app data)
- [ ] Test on both iOS and Android
- [ ] Test on different screen sizes (iPhone SE, iPhone 15 Pro Max, Pixel 7)
- [ ] Test in both light and dark themes
- [ ] Test with network enabled and disabled (offline mode)

---

## 1. Authentication & Onboarding

### Signup Flow
- [ ] Email signup works
- [ ] Phone signup works
- [ ] Password validation (min 8 chars, special chars)
- [ ] Email verification sent
- [ ] Phone verification code received
- [ ] Can skip verification (if allowed)
- [ ] Error messages display correctly
- [ ] Rate limiting works (too many attempts)

### Login Flow
- [ ] Email login works
- [ ] Phone login works
- [ ] Biometric login (Face ID/Touch ID/Fingerprint) works
- [ ] "Remember me" persists session
- [ ] Logout works
- [ ] Session expires correctly after inactivity

### Password Recovery
- [ ] "Forgot password" sends email
- [ ] Password reset link works
- [ ] Can reset password
- [ ] Can reset via phone (SMS)
- [ ] Error handling for invalid tokens

---

## 2. BillChop (Expense Splitting)

### Create Expense
- [ ] Create expense with equal split
- [ ] Create expense with percentage split
- [ ] Create expense with custom amounts
- [ ] Add receipt image
- [ ] Add description
- [ ] Select multiple friends
- [ ] Select group
- [ ] Change currency
- [ ] Save as draft
- [ ] Edit draft expense
- [ ] Delete expense

### Balance Calculations
- [ ] Equal split calculates correctly (e.g., $100 / 3 = $33.33)
- [ ] Percentage split calculates correctly
- [ ] Custom amounts sum to total
- [ ] Balances update in real-time
- [ ] Negative balances display correctly
- [ ] Large groups (10+ people) work correctly
- [ ] Decimal precision correct (no rounding errors)

### Settlement
- [ ] Can settle full balance
- [ ] Can settle partial balance
- [ ] Settlement updates balances correctly
- [ ] Can mark as "paid" or "received"
- [ ] Settlement history displays correctly
- [ ] Over-settlement handled gracefully

### Rideshare Expenses
- [ ] Create rideshare expense (give_ride)
- [ ] Create rideshare expense (split_ride)
- [ ] Create rideshare expense (community_post)
- [ ] Distance calculation works
- [ ] Rate calculation works (fixed vs per-mile)
- [ ] Each passenger charged correctly

---

## 3. Chores

### Create Chore
- [ ] Create chore with single assignment
- [ ] Create chore with rotation (fixed)
- [ ] Create chore with rotation (rotate)
- [ ] Create chore with grab assignment
- [ ] Set points value
- [ ] Set difficulty
- [ ] Set category
- [ ] Set due date
- [ ] Set recurring pattern (daily, weekly, monthly)

### Complete Chore
- [ ] Complete chore awards points
- [ ] Points update in leaderboard
- [ ] Rotation assigns next person correctly
- [ ] Recurring chore creates next instance
- [ ] Can skip recurring instance
- [ ] Can pause recurring chore

### Leaderboard
- [ ] Points display correctly
- [ ] Rankings update correctly
- [ ] Filter by time period works
- [ ] Filter by group works

### Grab Tasks
- [ ] Can claim grab task
- [ ] Notification sent to others
- [ ] Can accept/reject grab request
- [ ] Points awarded after completion

---

## 4. Personal Finance

### Add Expense/Income
- [ ] Add personal expense
- [ ] Add personal income
- [ ] Select category
- [ ] Set date
- [ ] Set currency (home vs local)
- [ ] Add description
- [ ] Set as recurring
- [ ] Edit expense/income
- [ ] Delete expense/income

### Budgets
- [ ] Create budget
- [ ] Set budget limit
- [ ] Budget tracks spending correctly
- [ ] Budget alerts at threshold
- [ ] Edit budget
- [ ] Delete budget

### Financial Goals
- [ ] Create goal
- [ ] Set target amount
- [ ] Add progress
- [ ] Goal completion tracked
- [ ] Edit goal
- [ ] Delete goal

---

## 5. Groups

### Group Management
- [ ] Create group
- [ ] Add members
- [ ] Remove members
- [ ] Edit group name
- [ ] Delete group
- [ ] Leave group

### Group Expenses
- [ ] Create expense in group
- [ ] Group expenses filter correctly
- [ ] Balances calculated per group
- [ ] Settlement works in group context

### Group Chores
- [ ] Create chore in group
- [ ] Group chores filter correctly
- [ ] Leaderboard shows group members only

---

## 6. Friends

### Friend Management
- [ ] Send friend request
- [ ] Accept friend request
- [ ] Reject friend request
- [ ] Remove friend
- [ ] Block user
- [ ] Search for friends
- [ ] Friend list displays correctly

### Friend Balances
- [ ] Friend balance displays correctly
- [ ] Can settle with friend
- [ ] Friend balance history shows

---

## 7. Rideshare

### Create Ride
- [ ] Create ride post
- [ ] Set start/end location
- [ ] Set date/time
- [ ] Set price (fixed or per-mile)
- [ ] Add passengers
- [ ] Create expense from ride

### Ride History
- [ ] Ride history displays correctly
- [ ] Can filter by date
- [ ] Can filter by type (given/received)

---

## 8. Community

### Community Posts
- [ ] Create post
- [ ] Add image
- [ ] Add location
- [ ] Like post
- [ ] Comment on post
- [ ] Share post
- [ ] Delete own post

### Community Feed
- [ ] Feed loads correctly
- [ ] Infinite scroll works
- [ ] Pull to refresh works
- [ ] Filter by category works
- [ ] Search works

---

## 9. Data Sync & Offline

### Online Mode
- [ ] Data syncs in real-time
- [ ] Changes appear on other devices
- [ ] No duplicate data
- [ ] Conflict resolution works

### Offline Mode
- [ ] Can create expense offline
- [ ] Can create chore offline
- [ ] Offline indicator shows
- [ ] Data syncs when back online
- [ ] No data loss after offline period

### Network Errors
- [ ] Handles network timeout gracefully
- [ ] Shows retry option
- [ ] Queues operations for retry
- [ ] Error messages user-friendly

---

## 10. Performance

### App Startup
- [ ] App starts in <3 seconds
- [ ] No blank screen delay
- [ ] Loading indicators show

### Scrolling & Navigation
- [ ] Lists scroll smoothly (60fps)
- [ ] No lag when scrolling
- [ ] Navigation transitions smooth
- [ ] No janky animations

### Memory
- [ ] No memory leaks (test for 30+ minutes)
- [ ] App doesn't crash on low memory
- [ ] Images load efficiently
- [ ] Large lists don't freeze

---

## 11. Edge Cases

### Large Data
- [ ] 100+ expenses load correctly
- [ ] 50+ chores load correctly
- [ ] 20+ friends load correctly
- [ ] Large groups (20+ members) work

### Concurrent Users
- [ ] Multiple users can edit same expense
- [ ] Conflict resolution works
- [ ] Real-time updates don't conflict

### Special Characters
- [ ] Emojis in expense titles work
- [ ] Special chars in names work
- [ ] Currency symbols display correctly

### Date/Time
- [ ] Timezone handling correct
- [ ] Date picker works
- [ ] Recurring tasks respect timezone

---

## 12. Accessibility

### iOS (VoiceOver)
- [ ] All buttons have labels
- [ ] Navigation works with VoiceOver
- [ ] Forms are accessible
- [ ] Images have alt text

### Android (TalkBack)
- [ ] All buttons have content descriptions
- [ ] Navigation works with TalkBack
- [ ] Forms are accessible
- [ ] Images have content descriptions

### Visual
- [ ] Text is readable (size, contrast)
- [ ] Colors distinguishable (colorblind-friendly)
- [ ] Touch targets large enough (44x44pt minimum)

---

## 13. Security & Privacy

### Data Privacy
- [ ] Personal expenses not visible to others
- [ ] Only shared expenses visible
- [ ] Can delete account
- [ ] Data deleted on account deletion

### Authentication Security
- [ ] Session expires after inactivity
- [ ] Biometric auth required on app open
- [ ] Can't access without auth
- [ ] Rate limiting prevents brute force

---

## 14. Error Handling

### Network Errors
- [ ] Shows "No internet" message
- [ ] Retry button works
- [ ] Queues operations for retry

### Validation Errors
- [ ] Form validation messages clear
- [ ] Can't submit invalid data
- [ ] Error messages user-friendly

### Server Errors
- [ ] 500 errors handled gracefully
- [ ] Shows "Something went wrong" message
- [ ] Can retry operation

---

## 15. Theme & Localization

### Themes
- [ ] Light theme displays correctly
- [ ] Dark theme displays correctly
- [ ] Theme toggle works
- [ ] Theme persists after app restart

### Localization (if applicable)
- [ ] Currency symbols correct
- [ ] Date formats correct
- [ ] Number formats correct

---

## Test Results Template

**Date:** _______________
**Tester:** _______________
**Device:** _______________
**OS Version:** _______________
**App Version:** _______________

**Passed:** ___ / ___
**Failed:** ___ / ___
**Skipped:** ___ / ___

**Critical Issues Found:**
1. 
2. 
3. 

**Notes:**
- 

---

**Last Updated:** 2025-01-24
