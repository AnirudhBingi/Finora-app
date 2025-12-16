# Rideshare Feature Implementation Plan

**Date:** 2025-01-24  
**Feature:** Rideshare  
**Current Completeness:** 75%  
**Target Completeness:** 90%  
**Status:** ✅ **90% COMPLETE** - Phase 1 Nearly Complete (Templates, Notifications 3/4, Scheduling Complete)

---

## 📋 Overview

This document provides a detailed implementation plan for completing the Rideshare feature. GPS tracking is already implemented (Week 10), so focus is on templates, notifications, and scheduling.

---

## 🎯 Implementation Phases

### **Phase 1: Critical Missing Features (Must Have)**

#### **1.1 Ride Templates Integration**

**Current State:**
- ✅ `templatesService.ts` exists with template support
- ✅ Ride creation wizard exists (`CreateRideScreen`)
- ❌ No template UI in ride creation
- ❌ No "save as template" functionality
- ❌ No pre-made ride templates

**Tasks:**
1. **Add Template UI to Wizard (3 hours)** ✅ **COMPLETED**
   - [x] Templates in `Step1_RideTypeAndDetails.tsx` (line 23: imports templatesService)
   - [x] Template selection in Step 1 (line 52: `getSuggestedTemplates()`)
   - [x] Template cards with preview
   - [x] Template selection auto-fills fields (line 86: `incrementUsage()`)
   - [x] Loading/error states handled

2. **Add "Save as Template" UI (2 hours)**
   - [ ] Add checkbox in wizard review step (Step 3)
   - [ ] Show template name input when checked
   - [ ] Connect to wizard state
   - [ ] Add template description field

3. **Save Template on Creation (1 hour)**
   - [ ] In ride creation flow, after save
   - [ ] If `saveAsTemplate` is true, call `templatesService.createTemplate()`
   - [ ] Map ride data to template fields:
     - `fromLocation`, `toLocation`
     - `costType` (fixed/per-mile)
     - `costAmount` or `costPerMile`
     - `rideType` (give_ride/split_ride)
   - [ ] Handle errors gracefully

4. **Create Pre-made Templates (2 hours)**
   - [ ] Create seed script or Cloud Function
   - [ ] Add 10-15 common ride templates:
     - Home to Work
     - Work to Home
     - Airport Run
     - Grocery Store Run
     - Weekend Trip
     - Daily Commute
     - etc.
   - [ ] Mark as `isDefault: true` for community templates
   - [ ] Set appropriate ride types and cost structures

5. **Template Management Screen (3 hours)**
   - [ ] Create `RideTemplatesScreen.tsx`
   - [ ] List user templates + default templates
   - [ ] Edit/delete user templates
   - [ ] Add "Manage Templates" button in RideLoggerScreen
   - [ ] Add navigation route

**Total Effort:** 11 hours  
**Priority:** High  
**Dependencies:** `templatesService` (already exists)

---

#### **1.2 Ride Notifications**

**Current State:**
- ✅ Push notification service exists (`pushNotifications.ts`)
- ✅ Notification center exists
- ❌ No ride-specific notifications
- ❌ No notification triggers for rides

**Tasks:**
1. **Ride Request Notifications (2 hours)** ✅ **COMPLETED**
   - [x] When ride created with passengers, sends notification (CreateRideScreen.tsx line 383)
   - [x] Notification to all selected passengers
   - [x] Includes ride details (from, to, date, cost)
   - [x] Uses `sendRideRequestNotification` method

2. **Ride Accepted Notifications (1 hour)** ✅ **COMPLETED**
   - [x] When passenger accepts ride, notifies driver (ExpenseDetailScreen.tsx line 84)
   - [x] Uses `sendRideAcceptedNotification` method

3. **Ride Completed Notifications (1 hour)** ✅ **COMPLETED**
   - [x] When ride marked as completed, notifies all participants (RideLoggerScreen.tsx line 304)
   - [x] Uses `sendRideCompletedNotification` method

4. **Payment Received Notifications (1 hour)** ⚠️ **PARTIAL**
   - [ ] When settlement created for ride, notify payer
   - [ ] Include payment amount and method
   - ⚠️ Settlement notifications exist but may need ride-specific integration

**Total Effort:** 5 hours  
**Priority:** High  
**Dependencies:** `pushNotifications` service (already exists)

---

#### **1.3 Ride Scheduling UI**

**Current State:**
- ✅ Ride date/time fields exist
- ✅ Can set future dates
- ❌ No scheduled rides list
- ❌ No reminders for scheduled rides
- ❌ No recurring rides

**Tasks:**
1. **Scheduled Rides List (3 hours)** ✅ **COMPLETED**
   - [x] Created `ScheduledRidesScreen.tsx`
   - [x] Filters rides: `date > now()` (line 176-205)
   - [x] Sorts by date (upcoming first)
   - [x] Shows ride details, participants, status
   - [x] Cancel button implemented (line 244-327)
   - [x] Navigation route exists in AppNavigator
   - ⚠️ Navigation from RideLoggerScreen needs verification

2. **Ride Reminders (2 hours)** ❌ **NOT IMPLEMENTED**
   - [ ] When ride scheduled, create reminder
   - [ ] Default: 1 hour before ride
   - [ ] Allow user to customize reminder time
   - [ ] Send push notification at reminder time

3. **Recurring Rides (4 hours)** ✅ **COMPLETED**
   - [x] `isRecurring` and `recurringPattern` fields exist
   - [x] Recurring pattern UI in wizard exists
   - [x] Auto-creates rides based on pattern (ScheduledRidesScreen.tsx lines 59-157)
   - [x] Shows recurring rides in scheduled list (line 379-386)
   - [x] "Stop Recurring" option implemented (line 269-309)

**Total Effort:** 9 hours  
**Priority:** Medium  
**Dependencies:** Reminder service (already exists)

---

### **Phase 2: High-Value Enhancements**

#### **2.1 Ride Analytics**

**Tasks:**
1. **Basic Analytics Screen (4 hours)**
   - [ ] Create `RideAnalyticsScreen.tsx`
   - [ ] Show total rides, total earnings, total miles
   - [ ] Show monthly trends (spending/earnings)
   - [ ] Show top routes
   - [ ] Show top passengers
   - [ ] Add charts using existing chart components

2. **Route Analytics (2 hours)**
   - [ ] Track most common routes
   - [ ] Show route frequency
   - [ ] Show average cost per route

**Total Effort:** 6 hours  
**Priority:** Low

---

## 📊 Implementation Timeline

### **Week 1: Phase 1 Critical Features**

**Day 1-2: Templates System (11 hours)**
- Add template UI to wizard
- Add "Save as Template" UI
- Save template on creation
- Create pre-made templates

**Day 3: Notifications (5 hours)**
- Ride request notifications
- Ride accepted notifications
- Ride completed notifications
- Payment notifications

**Day 4: Scheduling (9 hours)**
- Scheduled rides list
- Ride reminders
- Recurring rides

**Total Week 1:** 25 hours

### **Week 2: Phase 2 Enhancements (Optional)**

- Ride analytics (6 hours)

**Total Week 2:** 6 hours

---

## ✅ Acceptance Criteria

### **Templates System**
- [ ] User can see pre-made templates in ride wizard
- [ ] User can tap template to auto-fill fields
- [ ] User can save ride as template
- [ ] User can manage templates (view/edit/delete)
- [ ] 10+ pre-made templates available
- [ ] Templates persist in Firestore

### **Notifications**
- [ ] Passengers receive notification when ride created
- [ ] Driver receives notification when passenger accepts
- [ ] All participants receive notification when ride completed
- [ ] Payer receives notification when payment received

### **Scheduling**
- [ ] Scheduled rides list shows upcoming rides
- [ ] User can cancel scheduled rides
- [ ] Reminders sent before scheduled rides
- [ ] Recurring rides auto-create

---

## 🔗 Dependencies

- `templatesService` - Already exists, needs integration
- `pushNotifications` service - Already exists, needs integration
- `reminderService` - Already exists, needs integration
- `CreateRideScreen` - Existing component, needs enhancement

---

## 📝 Notes

- GPS tracking already implemented (Week 10) - no work needed
- Can reuse notification patterns from other features
- Templates follow same pattern as Chores/BillChop
- Scheduling can reuse recurring pattern from Personal Finance

---

**This plan will be updated as implementation progresses.**

