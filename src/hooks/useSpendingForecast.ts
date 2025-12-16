/**
 * Spending Forecast Hook
 * Predicts future spending using exponential smoothing
 * User-friendly name: "Spending Forecast" or "Future Spending Predictions"
 */

import { useMemo } from 'react';
import type { Forecast } from '../types/analytics';
import type { PersonalExpense, FinancialGoal } from '../types/expense';
import type { Expense } from '../types/expense';

interface ExpenseData {
  amount: number;
  date: Date;
  userId: string;
}

/**
 * Simple exponential smoothing for time-series forecasting
 * Alpha (smoothing factor) = 0.3 (good balance between responsiveness and stability)
 */
function exponentialSmoothing(values: number[], alpha: number = 0.3): number {
  if (values.length === 0) return 0;
  if (values.length === 1) return values[0];
  
  let smoothed = values[0];
  for (let i = 1; i < values.length; i++) {
    smoothed = alpha * values[i] + (1 - alpha) * smoothed;
  }
  
  return smoothed;
}

/**
 * Calculate daily averages from expenses
 */
function calculateDailyAverages(expenses: ExpenseData[]): number[] {
  if (expenses.length === 0) return [];
  
  // Group by date
  const dateGroups: Record<string, number> = {};
  expenses.forEach(exp => {
    const dateKey = exp.date.toISOString().split('T')[0];
    dateGroups[dateKey] = (dateGroups[dateKey] || 0) + exp.amount;
  });
  
  // Sort by date and return amounts
  return Object.entries(dateGroups)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([, amount]) => amount);
}

/**
 * Detect seasonal patterns (weekly cycles)
 */
function detectSeasonality(dailyAverages: number[]): boolean {
  if (dailyAverages.length < 14) return false; // Need at least 2 weeks
  
  // Check if there's a weekly pattern
  const weeklyPatterns: number[][] = [];
  for (let i = 0; i < dailyAverages.length; i += 7) {
    weeklyPatterns.push(dailyAverages.slice(i, i + 7));
  }
  
  if (weeklyPatterns.length < 2) return false;
  
  // Calculate variance within weeks vs between weeks
  const avgWeeklyTotal = weeklyPatterns.map(week => 
    week.reduce((sum, val) => sum + val, 0)
  ).reduce((sum, val) => sum + val, 0) / weeklyPatterns.length;
  
  const variance = weeklyPatterns.reduce((sum, week) => {
    const weekTotal = week.reduce((w, val) => w + val, 0);
    return sum + Math.pow(weekTotal - avgWeeklyTotal, 2);
  }, 0) / weeklyPatterns.length;
  
  // If variance is significant, there's a pattern
  return variance > avgWeeklyTotal * 0.1;
}

/**
 * Calculate trend analysis (slope and direction)
 */
function calculateTrend(dailyAverages: number[]): { slope: number; direction: 'increasing' | 'decreasing' | 'stable'; strength: number } {
  if (dailyAverages.length < 2) {
    return { slope: 0, direction: 'stable', strength: 0 };
  }
  
  // Simple linear regression for trend
  const n = dailyAverages.length;
  const sumX = (n * (n + 1)) / 2;
  const sumY = dailyAverages.reduce((sum, val) => sum + val, 0);
  const sumXY = dailyAverages.reduce((sum, val, i) => sum + val * (i + 1), 0);
  const sumX2 = (n * (n + 1) * (2 * n + 1)) / 6;
  
  const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
  const mean = sumY / n;
  const variance = dailyAverages.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / n;
  const stdDev = Math.sqrt(variance);
  
  // Normalize slope by standard deviation to get strength
  const strength = stdDev > 0 ? Math.abs(slope / stdDev) : 0;
  
  let direction: 'increasing' | 'decreasing' | 'stable' = 'stable';
  if (slope > 0.1 * mean) direction = 'increasing';
  else if (slope < -0.1 * mean) direction = 'decreasing';
  
  return { slope, direction, strength: Math.min(1, strength) };
}

/**
 * Generate forecast for a period with trend analysis
 */
function generateForecast(
  dailyAverages: number[],
  days: number,
  method: 'exponential-smoothing' | 'linear' | 'average' = 'exponential-smoothing'
): { predicted: number; confidence: { lower: number; upper: number; level: number }; trend: { slope: number; direction: 'increasing' | 'decreasing' | 'stable'; strength: number } } {
  if (dailyAverages.length === 0) {
    return {
      predicted: 0,
      confidence: { lower: 0, upper: 0, level: 0 },
    };
  }
  
  let predicted: number;
  let confidenceLevel: number;
  
  switch (method) {
    case 'exponential-smoothing':
      predicted = exponentialSmoothing(dailyAverages) * days;
      confidenceLevel = dailyAverages.length > 30 ? 85 : dailyAverages.length > 14 ? 70 : 50;
      break;
    case 'linear': {
      // Simple linear regression
      const n = dailyAverages.length;
      const sumX = (n * (n + 1)) / 2;
      const sumY = dailyAverages.reduce((sum, val) => sum + val, 0);
      const sumXY = dailyAverages.reduce((sum, val, i) => sum + val * (i + 1), 0);
      const sumX2 = (n * (n + 1) * (2 * n + 1)) / 6;
      
      const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
      const intercept = (sumY - slope * sumX) / n;
      
      const lastValue = dailyAverages[dailyAverages.length - 1];
      const trend = slope;
      predicted = (lastValue + trend * days) * days;
      confidenceLevel = dailyAverages.length > 20 ? 75 : 60;
      break;
    }
    case 'average':
    default: {
      const avg = dailyAverages.reduce((sum, val) => sum + val, 0) / dailyAverages.length;
      predicted = avg * days;
      confidenceLevel = dailyAverages.length > 20 ? 70 : 50;
      break;
    }
  }
  
  // Calculate confidence intervals (simplified - using standard deviation)
  const mean = dailyAverages.reduce((sum, val) => sum + val, 0) / dailyAverages.length;
  const variance = dailyAverages.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / dailyAverages.length;
  const stdDev = Math.sqrt(variance);
  
  // 95% confidence interval (approximately 2 standard deviations)
  const margin = stdDev * 2 * days;
  
  // Calculate trend
  const trend = calculateTrend(dailyAverages);
  
  // Adjust confidence based on trend strength (stronger trends = higher confidence)
  const adjustedConfidence = Math.min(95, confidenceLevel + (trend.strength * 10));
  
  return {
    predicted: Math.max(0, predicted),
    confidence: {
      lower: Math.max(0, predicted - margin),
      upper: predicted + margin,
      level: Math.round(adjustedConfidence),
    },
    trend,
  };
}

/**
 * Calculate spending forecast
 * Now includes goal contributions in predictions
 */
export function useSpendingForecast(
  personalExpenses: PersonalExpense[],
  sharedExpenses: Expense[],
  userId: string,
  period: 'week' | 'month' | 'quarter' = 'month',
  goals: FinancialGoal[] = []
): {
  forecasts: Forecast[];
  isLoading: boolean;
} {
  const forecasts = useMemo(() => {
    // Combine and normalize expenses
    const allExpenses: ExpenseData[] = [];
    
    // Add personal expenses
    personalExpenses.forEach(exp => {
      if (exp.userId === userId && exp.type === 'expense') {
        allExpenses.push({
          amount: exp.amount,
          date: new Date(exp.date),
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
          userId: userId,
        });
      }
    });
    
    if (allExpenses.length < 7) {
      // Not enough data
      return [];
    }
    
    // Sort by date
    allExpenses.sort((a, b) => a.date.getTime() - b.date.getTime());
    
    // Get last 30 days of data (or all if less)
    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const recentExpenses = allExpenses.filter(exp => exp.date >= thirtyDaysAgo);
    
    if (recentExpenses.length < 7) {
      return [];
    }
    
    const dailyAverages = calculateDailyAverages(recentExpenses);
    const hasSeasonality = detectSeasonality(dailyAverages);
    
    // Determine best method based on data
    const method: 'exponential-smoothing' | 'linear' | 'average' = 
      dailyAverages.length > 20 ? 'exponential-smoothing' :
      dailyAverages.length > 10 ? 'linear' : 'average';
    
    // Calculate average monthly goal contributions
    const activeGoals = goals.filter(g => g.userId === userId && g.isActive && g.status === 'active' && !g.isCompleted);
    let monthlyGoalContributions = 0;
    
    if (activeGoals.length > 0) {
      // Calculate average monthly contribution needed to reach goals
      const now = new Date();
      monthlyGoalContributions = activeGoals.reduce((sum, goal) => {
        const targetDate = new Date(goal.targetDate);
        const monthsRemaining = Math.max(1, (targetDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24 * 30));
        const remainingAmount = Math.max(0, goal.targetAmount - (goal.currentAmount || 0));
        return sum + (remainingAmount / monthsRemaining);
      }, 0);
    }
    
    const result: Forecast[] = [];
    
    // Forecast for next week (include proportional goal contributions)
    const weekForecast = generateForecast(dailyAverages, 7, method);
    const weekGoalContributions = (monthlyGoalContributions / 30) * 7; // Proportional to week
    result.push({
      id: 'forecast-next-week',
      period: 'next-week',
      predicted: weekForecast.predicted + weekGoalContributions,
      confidence: {
        ...weekForecast.confidence,
        lower: weekForecast.confidence.lower + weekGoalContributions,
        upper: weekForecast.confidence.upper + weekGoalContributions,
      },
      seasonal: hasSeasonality,
      method,
      basedOn: {
        dataPoints: dailyAverages.length,
        period: 'last-30-days',
      },
      trend: weekForecast.trend,
    });
    
    // Forecast for next month (include full monthly goal contributions)
    const monthForecast = generateForecast(dailyAverages, 30, method);
    result.push({
      id: 'forecast-next-month',
      period: 'next-month',
      predicted: monthForecast.predicted + monthlyGoalContributions,
      confidence: {
        ...monthForecast.confidence,
        lower: monthForecast.confidence.lower + monthlyGoalContributions,
        upper: monthForecast.confidence.upper + monthlyGoalContributions,
      },
      seasonal: hasSeasonality,
      method,
      basedOn: {
        dataPoints: dailyAverages.length,
        period: 'last-30-days',
      },
      trend: monthForecast.trend,
    });
    
    // Forecast for next quarter (include 3 months of goal contributions)
    if (dailyAverages.length >= 14) {
      const quarterForecast = generateForecast(dailyAverages, 90, method);
      const quarterGoalContributions = monthlyGoalContributions * 3;
      result.push({
        id: 'forecast-next-quarter',
        period: 'next-quarter',
        predicted: quarterForecast.predicted + quarterGoalContributions,
        confidence: {
          ...quarterForecast.confidence,
          lower: quarterForecast.confidence.lower + quarterGoalContributions,
          upper: quarterForecast.confidence.upper + quarterGoalContributions,
        },
        seasonal: hasSeasonality,
        method,
        basedOn: {
          dataPoints: dailyAverages.length,
          period: 'last-30-days',
        },
        trend: quarterForecast.trend,
      });
    }
    
    return result;
  }, [personalExpenses, sharedExpenses, userId, period, goals]);
  
  return {
    forecasts,
    isLoading: false,
  };
}

