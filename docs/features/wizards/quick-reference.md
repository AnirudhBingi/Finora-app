# Wizard Systems - Quick Reference Guide

## 🎯 All Active Wizard Systems

### 1. Budget Wizard
**File**: `src/screens/BudgetWizardModal.tsx`  
**Hook**: `src/hooks/useBudgetWizard.ts`  
**Steps**: 3 (Amount → Category → Review)  
**Animation**: BudgetCreatedSuccess (Purple, Shield)  

**Usage**:
```typescript
<BudgetWizardModal
  visible={showModal}
  onClose={() => setShowModal(false)}
  selectedMode="local" // or "home"
/>
```

---

### 2. Goal Wizard
**File**: `src/screens/GoalWizardModal.tsx`  
**Hook**: `src/hooks/useGoalWizard.ts`  
**Steps**: 3 (Amount → Details → Review)  
**Animation**: GoalCreatedSuccess (Green, Flag)  

**Usage**:
```typescript
<GoalWizardModal
  visible={showModal}
  onClose={() => setShowModal(false)}
  selectedMode="local" // or "home"
/>
```

---

### 3. Personal Finance Wizard
**File**: `src/screens/PersonalFinanceWizardModal.tsx`  
**Hook**: `src/hooks/usePersonalFinanceWizard.ts`  
**Steps**: 3 (Amount → Category → Review)  
**Animation**: PersonalFinanceSuccess (Dynamic colors)  

**Usage**:
```typescript
<PersonalFinanceWizardModal
  visible={showModal}
  onClose={() => setShowModal(false)}
  selectedMode="local" // or "home"
  initialType="income" // or "expense"
  editExpense={expense} // optional, for editing
/>
```

---

### 4. BillChop Wizard
**File**: `src/screens/BillchopCreateScreen_Wizard.tsx`  
**Hook**: `src/hooks/useBillchopWizard.ts`  
**Steps**: 3 (Amount → People → Review)  
**Animation**: SplitCreatedSuccess (Confetti)  

**Usage**:
```typescript
// Navigation-based (not modal)
navigation.navigate('BillchopCreate', { 
  editExpense: expense // optional 
})
```

---

## 📁 File Structure

```
src/
├── hooks/
│   ├── useBudgetWizard.ts
│   ├── useGoalWizard.ts
│   ├── usePersonalFinanceWizard.ts
│   └── useBillchopWizard.ts
│
├── components/
│   ├── budget/
│   │   ├── BudgetStep1_AmountAndPeriod.tsx
│   │   ├── BudgetStep2_CategoryAndDetails.tsx
│   │   └── BudgetStep3_ReviewAndConfirm.tsx
│   │
│   ├── goal/
│   │   ├── GoalStep1_AmountAndTimeline.tsx
│   │   ├── GoalStep2_CategoryAndPriority.tsx
│   │   └── GoalStep3_ReviewAndConfirm.tsx
│   │
│   ├── personalfinance/
│   │   ├── PFStep1_AmountAndBasicInfo.tsx
│   │   ├── PFStep2_CategoryAndDetails.tsx
│   │   └── PFStep3_ReviewAndConfirm.tsx
│   │
│   ├── billchop/
│   │   ├── Step1_AmountAndTitle.tsx
│   │   ├── Step2_People.tsx
│   │   ├── Step3_Review.tsx
│   │   └── ProgressIndicator.tsx
│   │
│   └── SuccessAnimation.tsx (All success animations)
│
└── screens/
    ├── BudgetWizardModal.tsx
    ├── GoalWizardModal.tsx
    ├── PersonalFinanceWizardModal.tsx
    └── BillchopCreateScreen_Wizard.tsx
```

---

## 🎨 Success Animations Reference

### Full-Screen Animations (with Confetti)
```typescript
// Budget
<BudgetCreatedSuccess
  amount={500}
  period="monthly"
  category="food"
  onComplete={() => {}}
/>

// Goal
<GoalCreatedSuccess
  title="Emergency Fund"
  targetAmount={5000}
  months={12}
  onComplete={() => {}}
/>

// Personal Finance
<PersonalFinanceSuccess
  type="income" // or "expense"
  amount={1000}
  onComplete={() => {}}
/>

// BillChop
<SplitCreatedSuccess
  onComplete={() => {}}
/>
```

### Toast Animations (Quick Updates)
```typescript
<BudgetUpdatedSuccess onComplete={() => {}} />
<GoalUpdatedSuccess onComplete={() => {}} />
<PersonalFinanceUpdatedSuccess onComplete={() => {}} />
<QuickSettleSuccess onComplete={() => {}} />
```

---

## 🔧 Common Patterns

### Wizard State Pattern
```typescript
const [wizardState, wizardActions] = useWizardHook(1, selectedMode);

// Navigation
wizardActions.nextStep()
wizardActions.previousStep()
wizardActions.goToStep(2)

// Updates
wizardActions.updateField('amount', '100')
wizardActions.updateMultiple({ amount: '100', title: 'Test' })

// Validation
const { isValid, errors } = wizardActions.validateStep(1)

// Reset
wizardActions.reset()
```

### Success Animation Pattern
```typescript
const [showSuccess, setShowSuccess] = useState(false);
const [successData, setSuccessData] = useState(null);

// After save
setSuccessData({ type: 'income', amount: 100 });
setShowSuccess(true);

// Render
{showSuccess && successData && (
  <SuccessAnimation
    {...successData}
    onComplete={() => {
      setShowSuccess(false);
      setSuccessData(null);
      wizardActions.reset();
      onClose();
    }}
  />
)}
```

### Error Handling Pattern
```typescript
const { showBanner } = useUIStore();

// Show errors
showBanner({ type: 'error', message: 'Error message' });

// Show warnings
showBanner({ type: 'warning', message: 'Warning message' });

// NO Alert.alert usage ✅
```

---

## 🚀 Quick Start

### Creating a New Wizard

1. **Create Hook** (`useYourWizard.ts`)
   - Define state interface
   - Define actions interface
   - Implement validation
   - Implement navigation

2. **Create Step Components** (YourStep1.tsx, YourStep2.tsx, YourStep3.tsx)
   - Import wizard state
   - Implement UI
   - Handle field updates
   - Add validation

3. **Create Modal** (`YourWizardModal.tsx`)
   - Import hook and steps
   - Add ProgressIndicator
   - Render step components
   - Handle creation/update
   - Add success animation

4. **Create Success Animation**
   - Add to SuccessAnimation.tsx
   - Configure icon, colors, message
   - Add confetti if full-screen

5. **Integrate**
   - Import in parent screen
   - Add modal visibility state
   - Pass proper props
   - Remove old implementation

---

## ⚠️ Important Notes

### DO:
- ✅ Use `showBanner` for errors/warnings
- ✅ Use success animations for success feedback
- ✅ Follow 3-step pattern
- ✅ Add progress indicator
- ✅ Validate per step
- ✅ Support currency modes
- ✅ Use proper file naming (Feature + Step/Modal)
- ✅ Remove redundant files after implementation

### DON'T:
- ❌ Use `Alert.alert` (app-wide pattern)
- ❌ Use `customContent` prop (doesn't exist)
- ❌ Skip validation
- ❌ Keep old modal files after wizard implementation
- ❌ Use generic file names
- ❌ Mix success animation types

---

## 📊 Current Status

| System | Status | Location |
|--------|--------|----------|
| Budget Wizard | ✅ LIVE | EnhancedBudgetTab |
| Goal Wizard | ✅ LIVE | EnhancedGoalsTab |
| Personal Finance | ✅ LIVE | PersonalScreen |
| BillChop | ✅ LIVE | BillchopCreate (navigation) |

**All systems operational and production-ready!** 🎉

---

## 🎯 Quick Troubleshooting

**Issue**: Validation not working  
**Fix**: Check `validateStep` function in hook

**Issue**: Success animation not showing  
**Fix**: Verify `showSuccessAnimation` state is set to true

**Issue**: Currency symbol wrong  
**Fix**: Check `selectedMode` prop ('local' = USD, 'home' = INR)

**Issue**: Steps not advancing  
**Fix**: Check validation in current step

**Issue**: Modal not closing  
**Fix**: Verify onComplete callback in success animation

---

**Quick Reference Created**: Current Session  
**Last Updated**: Current Session  
**Status**: ✅ COMPLETE AND CURRENT

