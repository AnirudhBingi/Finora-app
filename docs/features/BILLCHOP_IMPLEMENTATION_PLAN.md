# BillChop Feature Implementation Plan

**Date:** 2025-01-24  
**Feature:** BillChop (Split Expenses)  
**Current Completeness:** 80%  
**Target Completeness:** 95%  
**Status:** ✅ Phase 1 Progress: Templates Complete (9/19 hours) | Reminders Verified | Settlement History Complete (13/19 hours) - 68% Done

---

## 📋 Overview

This document provides a detailed implementation plan for completing the BillChop feature. Based on codebase analysis, templates and reminders have UI but need integration.

---

## 🎯 Implementation Phases

### **Phase 1: Critical Missing Features (Must Have)**

#### **1.1 Templates System Integration**

**Current State:**
- ✅ Template UI exists in `Step1_AmountAndTitle.tsx`
- ✅ "Save as Template" UI exists in `Step3_Review.tsx`
- ✅ Wizard state has `saveAsTemplate` and `templateName`
- ❌ Uses `billchopService.templates` (in-memory Map, not persistent)
- ❌ Not using `templatesService` (Firestore-backed)
- ❌ Template saving not implemented
- ❌ No pre-made templates

**Tasks:**
1. **Replace billchopService.templates with templatesService (2 hours)** ✅ **COMPLETED**
   - [x] Updated `Step1_AmountAndTitle.tsx` to use `templatesService.getSuggestedTemplates()`
   - [x] Removed dependency on `billchopService.templates`
   - [x] Added loading/error states
   - [x] Added `getDefaultTemplates()` method to templatesService

2. **Implement Template Saving (2 hours)** ✅ **COMPLETED**
   - [x] In `BillchopCreateScreen`, after expense creation
   - [x] If `saveAsTemplate` is true, calls `templatesService.createTemplate()`
   - [x] Uses expense data to populate template fields
   - [x] Error handling added

3. **Create Pre-made Templates (2 hours)** ✅ **COMPLETED**
   - [x] Created seed script `functions/src/seedExpenseTemplates.ts`
   - [x] Added 15 common expense templates:
     - Dinner with friends
     - Uber/Lyft ride
     - Grocery shopping
     - Rent split
     - Utilities split
     - Restaurant bill
     - Coffee run
     - Gas money
     - Concert tickets
     - Vacation expenses
     - Movie Tickets
     - Bar Tab
     - Pizza Order
     - Group Gift
     - Weekend Trip
   - [x] Marked as `isDefault: true` for community templates
   - [x] Created Cloud Function `seedExpenseTemplatesFunction` to run seeding

4. **Template Management Screen (3 hours)** ✅ **COMPLETED**
   - [x] Created `ExpenseTemplatesScreen.tsx`
   - [x] Lists user templates + default templates
   - [x] Delete user templates (defaults cannot be deleted)
   - [x] Added "Manage Templates" button in BillchopScreen (in "More" menu)
   - [x] Added to navigation stack
   - [x] Added route to `RootStackParamList`

**Total Effort:** 9 hours  
**Priority:** High  
**Dependencies:** templatesService (already exists)

---

#### **1.2 Reminder Integration Verification**

**Current State:**
- ✅ Reminder UI exists in `Step3_Review.tsx`
- ✅ Uses `ReminderConfig` component
- ✅ Wizard state has `enableReminder` and `reminderDate`
- ⚠️ Reminder creation on save needs verification

**Tasks:**
1. **Verify Reminder Creation (1 hour)** ✅ **COMPLETED**
   - [x] Check `BillchopCreateScreen` after expense creation
   - [x] Verified reminders are created when `enableReminder` is true (lines 222-242)
   - [x] Reminder creation logic is implemented using `billchopService.reminders.schedule()`

2. **Reminder Preferences (1 hour)**
   - [ ] Add to Settings screen
   - [ ] Default reminder preferences per user
   - [ ] Store in user profile

3. **Snooze Functionality (2 hours)**
   - [ ] Add "Snooze" button to reminder notifications
   - [ ] Update reminder date when snoozed
   - [ ] Show snooze options (1 hour, 1 day, custom)

**Total Effort:** 4 hours  
**Priority:** High  
**Dependencies:** Reminder service (already exists)

---

#### **1.3 Settlement History**

**Current State:**
- ✅ Transactions array exists in `useSharedExpenseStore`
- ✅ Settlement data tracked in Firestore
- ❌ No settlement history screen

**Tasks:**
1. **Create SettlementHistoryScreen (4 hours)** ✅ **COMPLETED**
   - [x] Filter transactions by type: 'settlement'
   - [x] Show settlement details: amount, date, payment method
   - [x] Filter by date range, friend, group
   - [x] Sort by date (newest, oldest, amount high/low)

2. **Add Navigation (1 hour)** ✅ **COMPLETED**
   - [x] Added "Settlement History" button in SettleUpScreen (line 516)
   - [x] Screen properly registered in navigation

3. **Export Functionality (1 hour)** ✅ **COMPLETED**
   - [x] Export settlements as CSV/PDF (lines 141-249)
   - [x] Export button in SettlementHistoryScreen
   - [x] Uses FileSystem and Sharing APIs

**Total Effort:** 6 hours  
**Priority:** High  
**Dependencies:** exportService (already exists)

---

### **Phase 2: High-Value Enhancements**

#### **2.1 Expense Analytics**

**Tasks:**
1. **Spending Trends (4 hours)**
   - [ ] Monthly/yearly spending charts
   - [ ] Category breakdown (pie chart)
   - [ ] Friend/group spending stats

2. **Analytics Screen (3 hours)**
   - [ ] Create `BillChopAnalyticsScreen.tsx`
   - [ ] Show trends, breakdowns, stats
   - [ ] Add navigation from BillchopScreen

**Total Effort:** 7 hours  
**Priority:** Medium

---

#### **2.2 Expense Export**

**Tasks:**
1. **Export Integration (2 hours)**
   - [ ] Use existing `exportService`
   - [ ] Add export button in ExpenseHistoryScreen
   - [ ] Export as CSV/PDF/JSON

**Total Effort:** 2 hours  
**Priority:** Medium  
**Dependencies:** exportService (already exists)

---

## 📊 Implementation Timeline

### **Week 1: Phase 1 Critical Features**

**Day 1-2: Templates System (9 hours)**
- Replace billchopService with templatesService
- Implement template saving
- Create pre-made templates

**Day 3: Reminder Verification (4 hours)**
- Verify reminder creation
- Add preferences
- Snooze functionality

**Day 4: Settlement History (6 hours)**
- Create settlement history screen
- Add navigation
- Export functionality

**Total Week 1:** 19 hours

### **Week 2: Phase 2 Enhancements (Optional)**

- Expense Analytics (7 hours)
- Expense Export (2 hours)

**Total Week 2:** 9 hours

---

## ✅ Acceptance Criteria

### **Templates System**
- [ ] User can see pre-made templates in Step 1
- [ ] User can tap template to auto-fill fields
- [ ] User can save expense as template
- [ ] User can manage templates (view/edit/delete)
- [ ] 15+ pre-made templates available
- [ ] Templates persist in Firestore

### **Reminders**
- [ ] Reminder UI visible in Step 3
- [ ] Reminders created when expense saved with reminder enabled
- [ ] User can set reminder preferences
- [ ] User can snooze reminders
- [ ] Notifications sent at reminder time

### **Settlement History**
- [ ] Settlement history screen shows all settlements
- [ ] User can filter by date range, friend, group
- [ ] User can export settlements as CSV/PDF
- [ ] Settlement details show payment method, proof photo

---

## 🔗 Dependencies

- `templatesService` - Already exists, needs integration
- `reminderService` - Already exists, needs verification
- `exportService` - Already exists (Week 10), ready to use
- `ReminderConfig` component - Already exists, working

---

## 📝 Notes

- Most infrastructure exists, mainly needs integration
- UI components already built for templates and reminders
- Can reuse existing services and components
- Follow existing patterns in codebase

---

**This plan will be updated as implementation progresses.**

