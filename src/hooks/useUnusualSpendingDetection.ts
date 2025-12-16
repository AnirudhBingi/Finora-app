/**
 * Unusual Spending Detection Hook
 * Detects unusual spending patterns using statistical methods
 * User-friendly name: "Spending Alerts" or "Unusual Spending Detection"
 */

import { useMemo } from 'react';
import type { UnusualSpending } from '../types/analytics';
import type { PersonalExpense, Budget } from '../types/expense';
import type { Expense } from '../types/expense';

interface AnomalyDetectionOptions {
  zScoreThreshold?: number; // Default: 3
  iqrMultiplier?: number; // Default: 1.5
  minDataPoints?: number; // Default: 10
  considerCategory?: boolean; // Default: true
  considerTime?: boolean; // Default: true
}

interface ExpenseData {
  amount: number;
  date: Date;
  category?: string;
  userId: string;
}

/**
 * Calculate Z-score for a value
 */
function calculateZScore(value: number, mean: number, stdDev: number): number {
  if (stdDev === 0) return 0;
  return (value - mean) / stdDev;
}

/**
 * Calculate IQR (Interquartile Range) bounds
 */
function calculateIQRBounds(values: number[]): { lower: number; upper: number } {
  if (values.length === 0) return { lower: 0, upper: 0 };
  
  const sorted = [...values].sort((a, b) => a - b);
  const q1Index = Math.floor(sorted.length * 0.25);
  const q3Index = Math.floor(sorted.length * 0.75);
  const q1 = sorted[q1Index];
  const q3 = sorted[q3Index];
  const iqr = q3 - q1;
  
  return {
    lower: q1 - (iqr * 1.5),
    upper: q3 + (iqr * 1.5),
  };
}

/**
 * Calculate mean and standard deviation
 */
function calculateStats(values: number[]): { mean: number; stdDev: number } {
  if (values.length === 0) return { mean: 0, stdDev: 0 };
  
  const mean = values.reduce((sum, val) => sum + val, 0) / values.length;
  const variance = values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / values.length;
  const stdDev = Math.sqrt(variance);
  
  return { mean, stdDev };
}

/**
 * Generate explanation for anomaly
 */
function generateExplanation(
  anomaly: ExpenseData,
  expected: number,
  method: 'z-score' | 'iqr',
  category?: string
): string {
  const deviation = Math.abs(anomaly.amount - expected);
  const percentage = expected > 0 ? (deviation / expected) * 100 : 0;
  
  if (method === 'z-score') {
    if (anomaly.amount > expected) {
      return `Spent ${percentage.toFixed(0)}% more than usual${category ? ` on ${category}` : ''}. This is significantly higher than your average spending.`;
    } else {
      return `Spent ${percentage.toFixed(0)}% less than usual${category ? ` on ${category}` : ''}. This is significantly lower than your average spending.`;
    }
  } else {
    if (anomaly.amount > expected) {
      return `Unusually high spending${category ? ` in ${category}` : ''} - ${percentage.toFixed(0)}% above normal range.`;
    } else {
      return `Unusually low spending${category ? ` in ${category}` : ''} - ${percentage.toFixed(0)}% below normal range.`;
    }
  }
}

/**
 * Detect unusual spending in expenses
 * Now considers budgets - won't flag spending as unusual if it's within budget
 * Returns spending alerts that are easy to understand
 */
export function useUnusualSpendingDetection(
  personalExpenses: PersonalExpense[],
  sharedExpenses: Expense[],
  userId: string,
  budgets: Budget[] = [],
  options: AnomalyDetectionOptions = {}
): {
  unusualSpending: UnusualSpending[];
  spendingAlerts: UnusualSpending[]; // Alias for user-friendly name
  isLoading: boolean;
} {
  const {
    zScoreThreshold = 3,
    iqrMultiplier = 1.5,
    minDataPoints = 10,
    considerCategory = true,
    considerTime = true,
  } = options;

  const unusualSpending = useMemo(() => {
    const result: UnusualSpending[] = [];
    
    // Combine and normalize expenses
    const allExpenses: ExpenseData[] = [];
    
    // Add personal expenses
    personalExpenses.forEach(exp => {
      if (exp.userId === userId && exp.type === 'expense') {
        allExpenses.push({
          amount: exp.amount,
          date: new Date(exp.date),
          category: exp.category,
          userId: exp.userId,
        });
      }
    });
    
    // Add shared expenses (user's share)
    sharedExpenses.forEach(exp => {
      if (exp.splitBetween?.includes(userId) && !exp.isDraft) {
        const userShare = exp.amount / (exp.splitBetween.length || 1);
        allExpenses.push({
          amount: userShare,
          date: new Date(exp.date),
          category: exp.category,
          userId: userId,
        });
      }
    });
    
    if (allExpenses.length < minDataPoints) {
      return result; // Not enough data
    }
    
    // Group by category if considering category
    const expenseGroups = considerCategory
      ? allExpenses.reduce((acc, exp) => {
          const key = exp.category || 'uncategorized';
          if (!acc[key]) acc[key] = [];
          acc[key].push(exp);
          return acc;
        }, {} as Record<string, ExpenseData[]>)
      : { all: allExpenses };
    
    // Get budgets for this user (filter by category if available)
    const userBudgets = budgets.filter(b => b.userId === userId);
    
    // Detect anomalies per group
    Object.entries(expenseGroups).forEach(([category, expenses]) => {
      if (expenses.length < minDataPoints) return;
      
      // Check if there's a budget for this category
      const categoryBudgets = userBudgets.filter(b => {
        if (b.categories && b.categories.length > 0) {
          return b.categories.includes(category);
        }
        return b.category === category;
      });
      
      const amounts = expenses.map(e => e.amount);
      const { mean, stdDev } = calculateStats(amounts);
      const { lower, upper } = calculateIQRBounds(amounts);
      
      expenses.forEach((expense, index) => {
        // Check if expense is within budget
        let isWithinBudget = false;
        if (categoryBudgets.length > 0) {
          // Check if this expense amount is within any budget limit
          isWithinBudget = categoryBudgets.some(budget => {
            // Calculate budget usage for this category
            const categoryExpenses = expenses.filter(e => 
              new Date(e.date).getMonth() === expense.date.getMonth() &&
              new Date(e.date).getFullYear() === expense.date.getFullYear()
            );
            const monthlySpent = categoryExpenses.reduce((sum, e) => sum + e.amount, 0);
            return monthlySpent <= budget.limit;
          });
        }
        
        const zScore = Math.abs(calculateZScore(expense.amount, mean, stdDev));
        const isIQRAnomaly = expense.amount < lower || expense.amount > upper;
        const isZScoreAnomaly = zScore > zScoreThreshold;
        
        // Only flag as unusual if:
        // 1. It's statistically unusual (z-score or IQR)
        // 2. AND it's NOT within budget (if budget exists)
        // OR if no budget exists, use statistical method only
        const isUnusual = (isZScoreAnomaly || isIQRAnomaly) && !isWithinBudget;
        
        if (isUnusual) {
          const method = isZScoreAnomaly ? 'z-score' : 'iqr';
          const expected = mean;
          const deviation = expense.amount - expected;
          
          // Determine severity
          const deviationPercentage = Math.abs(deviation / expected) * 100;
          let severity: 'low' | 'medium' | 'high' = 'low';
          if (deviationPercentage > 100) severity = 'high';
          else if (deviationPercentage > 50) severity = 'medium';
          
          // Enhanced explanation considering budget
          let explanation = generateExplanation(expense, expected, method, category !== 'all' ? category : undefined);
          if (categoryBudgets.length > 0 && !isWithinBudget) {
            const budgetLimit = categoryBudgets[0].limit;
            explanation += ` This exceeds your budget limit of ${budgetLimit.toFixed(2)} for this category.`;
          }
          
          // User-friendly display names
          const displayTitle = severity === 'high' 
            ? 'High Spending Alert'
            : severity === 'medium'
            ? 'Unusual Spending'
            : 'Spending Notice';
          
          const displayType = severity === 'high'
            ? 'High Spending'
            : severity === 'medium'
            ? 'Unusual Amount'
            : 'Slightly Unusual';
          
          result.push({
            id: `unusual-spending-${category}-${index}-${expense.date.getTime()}`,
            type: 'spending',
            amount: expense.amount,
            expected,
            deviation,
            zScore: isZScoreAnomaly ? zScore : undefined,
            explanation,
            date: expense.date,
            category: category !== 'all' ? category : undefined,
            severity,
            actionable: severity !== 'low',
            recommendation: severity === 'high' 
              ? 'Review this expense and consider if it was necessary or if there was an error.'
              : severity === 'medium'
              ? 'Monitor this category for unusual patterns.'
              : undefined,
            displayTitle,
            displayType,
          });
        }
      });
    });
    
    // Sort by severity and date (most recent first)
    result.sort((a, b) => {
      const severityOrder = { high: 3, medium: 2, low: 1 };
      if (severityOrder[a.severity] !== severityOrder[b.severity]) {
        return severityOrder[b.severity] - severityOrder[a.severity];
      }
      return b.date.getTime() - a.date.getTime();
    });
    
    return result;
  }, [personalExpenses, sharedExpenses, userId, budgets, zScoreThreshold, iqrMultiplier, minDataPoints, considerCategory, considerTime]);
  
  return {
    unusualSpending,
    spendingAlerts: unusualSpending, // Alias for easier use
    isLoading: false,
  };
}

// Export with both names for backward compatibility
export const useAnomalyDetection = useUnusualSpendingDetection;

