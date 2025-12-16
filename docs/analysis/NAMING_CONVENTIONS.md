# Naming Conventions for Analytics Features

## User-Friendly Names (What Users See)

### ✅ Good Names (Easy to Understand)
- **"Spending Alerts"** instead of "Anomaly Detection"
- **"Unusual Spending"** instead of "Anomaly"
- **"Spending Habits"** instead of "Spending Patterns"
- **"Your Spending Style"** instead of "Pattern Analysis"
- **"Money Flow"** instead of "Cash Flow Analytics"
- **"Financial Health"** instead of "Financial Health Score"
- **"Spending Forecast"** instead of "Time-Series Forecasting"
- **"What If Scenarios"** instead of "Scenario Projections"
- **"Group Spending"** instead of "Billchop Analytics"

### ❌ Avoid (Too Technical)
- Anomaly
- Pattern Analysis
- Time-Series Forecasting
- Statistical Significance
- Regression Analysis
- Clustering
- Z-Score
- IQR

## File Naming Conventions

### Hooks
- ✅ `useUnusualSpendingDetection.ts` - Clear and descriptive
- ✅ `useSpendingHabits.ts` - User-friendly
- ✅ `useUnifiedHealthScore.ts` - Clear purpose
- ✅ `useSpendingForecast.ts` - Easy to understand
- ✅ `useWhatIfScenarios.ts` - User-friendly
- ✅ `useGroupSpendingAnalytics.ts` - Clear purpose

### Components
- ✅ `UnusualSpendingCard.tsx` - Clear purpose
- ✅ `SpendingHabitsCard.tsx` - User-friendly
- ✅ `UnifiedHealthScoreCard.tsx` - Descriptive
- ✅ `SpendingForecastCard.tsx` - Clear
- ✅ `WhatIfScenarioCard.tsx` - User-friendly
- ✅ `GroupSpendingCard.tsx` - Clear

### Types
- ✅ `UnusualSpending` - User-friendly
- ✅ `SpendingHabit` - Easy to understand
- ✅ `UnifiedHealthScore` - Clear
- ✅ `SpendingForecast` - User-friendly
- ✅ `WhatIfScenario` - Clear

## Display Names in UI

### Screen Titles
- ✅ "Spending Insights" instead of "Analytics"
- ✅ "Financial Health" instead of "Financial Health Dashboard"
- ✅ "Spending Habits" instead of "Pattern Analysis"
- ✅ "Spending Alerts" instead of "Anomaly Detection"

### Section Headers
- ✅ "Unusual Spending" instead of "Anomalies"
- ✅ "Your Spending Habits" instead of "Spending Patterns"
- ✅ "Spending Forecast" instead of "Predictions"
- ✅ "What If Scenarios" instead of "Scenario Planning"
- ✅ "Group Spending" instead of "Billchop Analytics"

### Button Labels
- ✅ "View Spending Alerts" instead of "View Anomalies"
- ✅ "See Your Habits" instead of "View Patterns"
- ✅ "Try What If" instead of "Run Scenario"
- ✅ "View Forecast" instead of "View Predictions"

## Internal vs External Names

### Internal (Code)
- Can use technical terms in:
  - Function names (e.g., `calculateZScore`)
  - Internal calculations
  - Comments
  - Type definitions (with aliases)

### External (User-Facing)
- Always use user-friendly terms:
  - UI labels
  - Screen titles
  - Error messages
  - Help text
  - Tooltips

## Examples

### Before (Technical)
```typescript
// ❌ Too technical
interface Anomaly {
  zScore: number;
  // ...
}

function useAnomalyDetection() {
  // ...
}

<AnomalyAlertCard anomaly={anomaly} />
```

### After (User-Friendly)
```typescript
// ✅ User-friendly
interface UnusualSpending {
  zScore?: number; // Internal only
  displayTitle?: string; // "High Spending Alert"
  // ...
}

function useUnusualSpendingDetection() {
  // ...
}

<UnusualSpendingCard unusualSpending={unusualSpending} />
```

## Best Practices

1. **File Names**: Use descriptive, clear names
   - ✅ `useUnusualSpendingDetection.ts`
   - ❌ `useAnomalyDetection.ts`

2. **Component Names**: Match user-facing terminology
   - ✅ `UnusualSpendingCard`
   - ❌ `AnomalyAlertCard`

3. **Type Names**: Use friendly names with technical aliases
   - ✅ `UnusualSpending` (main)
   - ✅ `Anomaly` (alias for backward compatibility)

4. **Display Properties**: Always include user-friendly display names
   - ✅ `displayTitle?: string`
   - ✅ `displayType?: string`

5. **Function Names**: Can be technical internally, but export with friendly names
   - ✅ `useUnusualSpendingDetection()` (export)
   - ✅ `useAnomalyDetection()` (alias for compatibility)

