# 💰 Personal Finance Feature Documentation

**Personal Finance Tracker** for managing individual income, expenses, budgets, and financial goals.

---

## 📚 Documentation

### Core Documents
- **[Overview](overview.md)** - Feature integration and data flow
- **[Quick Reference](quick-reference.md)** - Quick guide and best practices

---

## 🎯 Overview

The personal finance tracker provides:
- **Income/Expense Tracking** - Track personal transactions
- **Budget Management** - Set and monitor spending limits by category
- **Financial Goals** - Track savings goals with progress indicators
- **Smart Insights** - AI-powered spending analysis and recommendations
- **Multi-Currency** - Support for home country + local currency (travelers)
- **Recurring Transactions** - Automatic transaction creation
- **Budget Alerts** - Notifications when approaching limits

---

## 💡 Key Features

### Dual Currency Support
Perfect for travelers and international students:
- **Home Country** - Track in native currency
- **Local Currency** - Track day-to-day expenses abroad
- Automatic currency conversion and locked rates

### Smart Budgeting
- Category-based budgets
- Auto-update spent amounts
- Alert thresholds (e.g., 80% warning)
- Visual progress indicators

### Financial Goals
- Savings goals with target dates
- Auto-allocation from income
- Progress tracking
- Celebration on completion

### Insights Engine
- Spending pattern analysis
- Category breakdown
- Savings rate calculation
- Overspending detection
- Personalized recommendations

---

## 📖 Quick Links

**For Product Managers:**
- [Feature Overview](overview.md#feature-map)
- [User Flow](overview.md#user-flows)

**For Developers:**
- [Integration Map](overview.md#integration-points)
- Code: `src/screens/PersonalScreen.tsx`
- Store: `src/state/useExpenseStore.ts`
- Wizards: `src/screens/BudgetWizardModal.tsx`, `src/screens/GoalWizardModal.tsx`

**For Designers:**
- [UI Components](overview.md#ui-components)
- Design system: `src/constants/designTokens.ts`

---

## 🔧 Quick Start

### Adding a Personal Expense
```typescript
import { useExpenseStore } from './state/useExpenseStore';

const { addPersonalExpense } = useExpenseStore();

await addPersonalExpense({
  title: 'Lunch at cafe',
  amount: 12.50,
  currency: 'USD',
  category: 'food',
  type: 'expense',
  date: new Date(),
  isHomeCountry: false,
  userId: currentUser.id
});
```

### Creating a Budget
```typescript
const { addBudget } = useExpenseStore();

await addBudget({
  category: 'food',
  limit: 500,
  spent: 0,
  currency: 'USD',
  period: 'monthly',
  alertThreshold: 80,
  isHomeCountry: false,
  userId: currentUser.id
});
```

---

## 📊 Integration Points

- **Billchop** - Settlements create personal finance entries
- **Insights** - Cached analysis with 1-hour TTL
- **Budget Alerts** - Real-time notifications
- **Goal Auto-allocation** - Automatic savings from income
- **Recurring Transactions** - Processed on app startup

---

## 🔗 Related Documentation

- [Billchop](../billchop/) - Shared expense integration
- [Wizards](../wizards/) - Budget and goal creation wizards
- [Architecture](../../architecture/) - System design

---

**Last Updated:** October 19, 2025  
**Status:** Active Development

