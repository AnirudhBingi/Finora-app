# 🧙 Wizard Systems Documentation

**Multi-step wizard system** for guided user flows throughout the app.

---

## 📚 Documentation

### Core Documents
- **[Implementation Plan](implementation-plan.md)** - Wizard architecture and implementation guide
- **[Quick Reference](quick-reference.md)** - Quick guide to all wizards

---

## 🎯 Overview

The wizard system provides:
- **Consistent UX** - Unified multi-step flow pattern
- **Progress Indicators** - Visual step tracking
- **Validation** - Step-by-step error checking
- **Draft Support** - Save and resume later
- **Accessibility** - Keyboard navigation and screen reader support

---

## 🧙 Available Wizards

### 1. Budget Wizard
**File:** `src/screens/BudgetWizardModal.tsx`

**3-Step Flow:**
1. Category & Amount - Select category and set limit
2. Period & Alerts - Choose period (daily/weekly/monthly) and alert threshold
3. Review & Create - Confirm and create budget

### 2. Goal Wizard
**File:** `src/screens/GoalWizardModal.tsx`

**3-Step Flow:**
1. Goal Details - Title, target amount, category
2. Timeline & Priority - Target date and priority level
3. Auto-allocation - Configure auto-savings rules

### 3. Billchop Wizard
**File:** `src/screens/BillchopCreateScreen.tsx`

**3-Step Flow:**
1. Amount & Title - Basic expense details
2. People & Split - Select participants and split method
3. Review & Create - Confirm and create expense

### 4. Personal Finance Onboarding Wizard
**File:** `src/screens/PersonalFinanceWizardModal.tsx`

**Multi-Step Flow:**
- Welcome & Setup
- Currency selection
- Budget creation
- Goal setting
- Success celebration

---

## 🎨 Design Pattern

### Common Structure
```typescript
interface WizardStep {
  id: number;
  title: string;
  component: React.ComponentType;
  validation: () => boolean;
}

const wizard = {
  steps: [step1, step2, step3],
  currentStep: 0,
  data: {},
  
  next: () => { /* validate & move forward */ },
  back: () => { /* move backward */ },
  submit: () => { /* final submission */ }
};
```

### Progress Indicator
```tsx
<ProgressIndicator 
  currentStep={currentStep} 
  totalSteps={3}
  steps={['Details', 'Settings', 'Review']}
/>
```

---

## 📖 Quick Links

**For Product Managers:**
- [Wizard Audit](quick-reference.md#audit-summary)
- [User Flows](implementation-plan.md#user-flows)

**For Designers:**
- [Design Patterns](implementation-plan.md#design-patterns)
- Progress indicators: `src/components/billchop/ProgressIndicator.tsx`

**For Developers:**
- [Implementation Guide](implementation-plan.md)
- [Code Examples](implementation-plan.md#code-examples)

**For QA:**
- [Testing Guidelines](quick-reference.md#testing-guidelines)

---

## 🔧 Creating a New Wizard

### 1. Define Steps
```typescript
const steps = [
  { id: 1, title: 'Step 1', component: Step1Component },
  { id: 2, title: 'Step 2', component: Step2Component },
  { id: 3, title: 'Step 3', component: Step3Component },
];
```

### 2. Implement Navigation
```typescript
const [currentStep, setCurrentStep] = useState(0);
const [data, setData] = useState({});

const handleNext = () => {
  if (validateCurrentStep()) {
    setCurrentStep(prev => prev + 1);
  }
};

const handleBack = () => {
  setCurrentStep(prev => prev - 1);
};
```

### 3. Add Progress Indicator
```tsx
<ProgressIndicator 
  currentStep={currentStep} 
  totalSteps={steps.length}
  steps={steps.map(s => s.title)}
/>
```

---

## ✅ Best Practices

1. **Validate each step** before allowing progression
2. **Save draft data** to allow resuming later
3. **Show progress** with visual indicators
4. **Allow back navigation** to edit previous steps
5. **Provide clear CTAs** (Next, Back, Submit)
6. **Handle errors gracefully** with inline validation
7. **Celebrate success** after completion

---

## 🔗 Related Documentation

- [Personal Finance](../personal-finance/) - Budget and goal wizards
- [Billchop](../billchop/) - Expense creation wizard
- [Components](../../reference/) - Shared wizard components

---

**Last Updated:** October 19, 2025  
**Status:** Active Development

