/**
 * Spending Habits Analysis Hook
 * Analyzes spending habits: day-of-week, time-of-day, category, amount habits
 * User-friendly name: "Spending Habits" or "Your Spending Style"
 */

import { useMemo } from 'react';
import type { SpendingHabit, PatternInsight } from '../types/analytics';
import type { PersonalExpense } from '../types/expense';
import type { Expense } from '../types/expense';

interface ExpenseData {
  amount: number;
  date: Date;
  category?: string;
  userId: string;
}

/**
 * Analyze day-of-week habits
 */
function analyzeDayOfWeek(expenses: ExpenseData[]): SpendingHabit | null {
  if (expenses.length === 0) return null;
  
  const dayTotals: Record<string, number> = {
    'Sunday': 0,
    'Monday': 0,
    'Tuesday': 0,
    'Wednesday': 0,
    'Thursday': 0,
    'Friday': 0,
    'Saturday': 0,
  };
  
  const dayCounts: Record<string, number> = {
    'Sunday': 0,
    'Monday': 0,
    'Tuesday': 0,
    'Wednesday': 0,
    'Thursday': 0,
    'Friday': 0,
    'Saturday': 0,
  };
  
  expenses.forEach(exp => {
    const dayName = exp.date.toLocaleDateString('en-US', { weekday: 'long' });
    dayTotals[dayName] += exp.amount;
    dayCounts[dayName]++;
  });
  
  // Calculate averages
  const dayAverages: Record<string, number> = {};
  Object.keys(dayTotals).forEach(day => {
    dayAverages[day] = dayCounts[day] > 0 ? dayTotals[day] / dayCounts[day] : 0;
  });
  
  // Find highest and lowest
  const sorted = Object.entries(dayAverages).sort(([,a], [,b]) => b - a);
  const highest = sorted[0];
  const lowest = sorted[sorted.length - 1];
  const overallAvg = expenses.reduce((sum, e) => sum + e.amount, 0) / expenses.length;
  
  if (highest[1] === 0) return null;
  
  const ratio = highest[1] / (lowest[1] || 1);
  const highestPercentage = ((highest[1] - overallAvg) / overallAvg) * 100;
  
  let insight = '';
  let recommendation: string | undefined;
  
  if (ratio > 2) {
    insight = `You spend ${ratio.toFixed(1)}x more on ${highest[0]}s than on ${lowest[0]}s. Average spending on ${highest[0]}s is ${highestPercentage.toFixed(0)}% above your overall average.`;
    recommendation = `Consider planning meals or activities in advance for ${highest[0]}s to reduce impulse spending.`;
  } else if (ratio > 1.5) {
    insight = `You tend to spend more on ${highest[0]}s (${highestPercentage.toFixed(0)}% above average).`;
    recommendation = `Monitor your ${highest[0]} spending to stay within budget.`;
  } else {
    insight = `Your spending is relatively consistent across days of the week.`;
  }
  
  return {
    id: 'day-of-week-habit',
    type: 'day-of-week',
    pattern: dayAverages,
    insight,
    confidence: expenses.length > 20 ? 0.8 : expenses.length > 10 ? 0.6 : 0.4,
    trend: highestPercentage > 20 ? 'increasing' : 'stable',
    actionable: ratio > 1.5,
    recommendation,
    displayTitle: 'Weekend vs Weekday Spending',
    displayType: 'Habit',
  };
}

/**
 * Analyze category habits
 */
function analyzeCategoryPatterns(expenses: ExpenseData[]): SpendingHabit | null {
  if (expenses.length === 0) return null;
  
  const categoryTotals: Record<string, number> = {};
  const categoryCounts: Record<string, number> = {};
  
  expenses.forEach(exp => {
    const category = exp.category || 'uncategorized';
    categoryTotals[category] = (categoryTotals[category] || 0) + exp.amount;
    categoryCounts[category] = (categoryCounts[category] || 0) + 1;
  });
  
  const total = expenses.reduce((sum, e) => sum + e.amount, 0);
  const categoryPercentages: Record<string, number> = {};
  
  Object.keys(categoryTotals).forEach(cat => {
    categoryPercentages[cat] = (categoryTotals[cat] / total) * 100;
  });
  
  const sorted = Object.entries(categoryPercentages).sort(([,a], [,b]) => b - a);
  const topCategory = sorted[0];
  const top3Total = sorted.slice(0, 3).reduce((sum, [,pct]) => sum + pct, 0);
  
  let insight = '';
  let recommendation: string | undefined;
  
  if (topCategory[1] > 40) {
    insight = `${topCategory[0]} represents ${topCategory[1].toFixed(0)}% of your total spending.`;
    recommendation = `Consider if this high percentage aligns with your financial goals. You might want to diversify your spending or set a budget for this category.`;
  } else if (top3Total > 70) {
    insight = `Your top 3 categories (${sorted.slice(0, 3).map(([cat]) => cat).join(', ')}) account for ${top3Total.toFixed(0)}% of your spending.`;
    recommendation = `These categories dominate your expenses. Review if this distribution matches your priorities.`;
  } else {
    insight = `Your spending is well-distributed across categories.`;
  }
  
  return {
    id: 'category-habit',
    type: 'category',
    pattern: categoryPercentages,
    insight,
    confidence: expenses.length > 15 ? 0.85 : expenses.length > 8 ? 0.65 : 0.45,
    trend: 'stable',
    actionable: topCategory[1] > 40 || top3Total > 70,
    recommendation,
    displayTitle: 'Where Your Money Goes',
    displayType: 'Category Breakdown',
  };
}

/**
 * Analyze spending frequency habits
 */
function analyzeFrequencyPatterns(expenses: ExpenseData[]): SpendingHabit | null {
  if (expenses.length < 7) return null; // Need at least a week of data
  
  // Group by date
  const dateGroups: Record<string, ExpenseData[]> = {};
  expenses.forEach(exp => {
    const dateKey = exp.date.toISOString().split('T')[0];
    if (!dateGroups[dateKey]) dateGroups[dateKey] = [];
    dateGroups[dateKey].push(exp);
  });
  
  const daysWithSpending = Object.keys(dateGroups).length;
  const totalDays = Math.ceil(
    (Math.max(...expenses.map(e => e.date.getTime())) - 
     Math.min(...expenses.map(e => e.date.getTime()))) / (1000 * 60 * 60 * 24)
  ) || 1;
  
  const spendingFrequency = (daysWithSpending / totalDays) * 100;
  const avgTransactionsPerDay = expenses.length / totalDays;
  
  let insight = '';
  let recommendation: string | undefined;
  
  if (spendingFrequency > 80) {
    insight = `You make purchases on ${spendingFrequency.toFixed(0)}% of days, averaging ${avgTransactionsPerDay.toFixed(1)} transactions per day.`;
    recommendation = spendingFrequency > 90 
      ? `You're spending almost every day. Consider consolidating purchases to reduce transaction frequency and better track expenses.`
      : `Your spending frequency is high. Review if all purchases are necessary.`;
  } else if (spendingFrequency < 30) {
    insight = `You make purchases on ${spendingFrequency.toFixed(0)}% of days, showing disciplined spending habits.`;
  } else {
    insight = `You make purchases on ${spendingFrequency.toFixed(0)}% of days.`;
  }
  
  return {
    id: 'frequency-habit',
    type: 'frequency',
    pattern: {
      spendingFrequency,
      avgTransactionsPerDay,
      daysWithSpending,
      totalDays,
    },
    insight,
    confidence: expenses.length > 20 ? 0.75 : 0.5,
    trend: 'stable',
    actionable: spendingFrequency > 80,
    recommendation,
    displayTitle: 'How Often You Spend',
    displayType: 'Frequency',
  };
}

/**
 * Analyze spending habits
 * Returns easy-to-understand insights about spending behavior
 */
export function useSpendingHabits(
  personalExpenses: PersonalExpense[],
  sharedExpenses: Expense[],
  userId: string
): {
  habits: SpendingHabit[];
  insights: PatternInsight[];
  isLoading: boolean;
} {
  const { habits, insights } = useMemo(() => {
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
    
    if (allExpenses.length === 0) {
      return { habits: [], insights: [] };
    }
    
    const habitResults: SpendingHabit[] = [];
    const insightResults: PatternInsight[] = [];
    
    // Analyze day-of-week
    const dayHabit = analyzeDayOfWeek(allExpenses);
    if (dayHabit) {
      habitResults.push(dayHabit);
      insightResults.push({
        id: 'day-of-week-insight',
        title: dayHabit.displayTitle || 'Weekend vs Weekday Spending',
        description: dayHabit.insight,
        type: 'day-of-week',
        data: dayHabit.pattern,
        visualization: 'bar',
        actionable: dayHabit.actionable,
        recommendation: dayHabit.recommendation,
        priority: dayHabit.actionable ? 'high' : 'medium',
      });
    }
    
    // Analyze categories
    const categoryHabit = analyzeCategoryPatterns(allExpenses);
    if (categoryHabit) {
      habitResults.push(categoryHabit);
      insightResults.push({
        id: 'category-insight',
        title: categoryHabit.displayTitle || 'Where Your Money Goes',
        description: categoryHabit.insight,
        type: 'category',
        data: categoryHabit.pattern,
        visualization: 'pie',
        actionable: categoryHabit.actionable,
        recommendation: categoryHabit.recommendation,
        priority: categoryHabit.actionable ? 'high' : 'medium',
      });
    }
    
    // Analyze frequency
    const frequencyHabit = analyzeFrequencyPatterns(allExpenses);
    if (frequencyHabit) {
      habitResults.push(frequencyHabit);
      insightResults.push({
        id: 'frequency-insight',
        title: frequencyHabit.displayTitle || 'How Often You Spend',
        description: frequencyHabit.insight,
        type: 'frequency',
        data: frequencyHabit.pattern,
        visualization: 'bar',
        actionable: frequencyHabit.actionable,
        recommendation: frequencyHabit.recommendation,
        priority: frequencyHabit.actionable ? 'high' : 'low',
      });
    }
    
    return { habits: habitResults, insights: insightResults };
  }, [personalExpenses, sharedExpenses, userId]);
  
  return {
    habits,
    insights,
    isLoading: false,
  };
}

// Export with both names for backward compatibility
export const useSpendingPatterns = useSpendingHabits;

