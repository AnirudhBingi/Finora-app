/**
 * Unified Financial Health Score Hook
 * Combines personal finance, billchop, goals, and savings into one health score
 */

import { useMemo } from 'react';
import type { UnifiedHealthScore } from '../types/analytics';
import type { PersonalExpense, Budget, FinancialGoal } from '../types/expense';
import type { Expense } from '../types/expense';

interface HealthScoreInputs {
  personalExpenses: PersonalExpense[];
  budgets: Budget[];
  goals: FinancialGoal[];
  sharedExpenses: Expense[];
  userId: string;
  owesYou: number;
  youOwe: number;
}

/**
 * Calculate personal finance health (0-100)
 */
function calculatePersonalFinanceHealth(
  expenses: PersonalExpense[],
  budgets: Budget[],
  userId: string
): number {
  const userExpenses = expenses.filter(e => e.userId === userId);
  const income = userExpenses
    .filter(e => e.type === 'income')
    .reduce((sum, e) => sum + e.amount, 0);
  const expensesTotal = userExpenses
    .filter(e => e.type === 'expense')
    .reduce((sum, e) => sum + e.amount, 0);
  
  // Savings rate component (0-40 points)
  const savingsRate = income > 0 ? ((income - expensesTotal) / income) * 100 : 0;
  const savingsScore = Math.max(0, Math.min(40, savingsRate * 0.4));
  
  // Budget compliance component (0-30 points)
  const userBudgets = budgets.filter(b => b.userId === userId && b.isActive);
  let budgetScore = 30; // Default if no budgets
  if (userBudgets.length > 0) {
    const complianceScores = userBudgets.map(budget => {
      const usage = budget.spent / Math.max(budget.limit, 1);
      if (usage <= 1) return 100 - (usage * 100); // Under budget = good
      return Math.max(0, 100 - ((usage - 1) * 200)); // Over budget = penalty
    });
    budgetScore = complianceScores.reduce((sum, score) => sum + score, 0) / complianceScores.length * 0.3;
  }
  
  // Income stability component (0-30 points)
  // Simple check: if income > expenses, give points
  const incomeStabilityScore = income > expensesTotal ? 30 : Math.max(0, (income / Math.max(expensesTotal, 1)) * 30);
  
  return Math.round(savingsScore + budgetScore + incomeStabilityScore);
}

/**
 * Calculate billchop health (0-100)
 */
function calculateBillchopHealth(
  owesYou: number,
  youOwe: number,
  sharedExpenses: Expense[],
  userId: string
): number {
  // Net balance component (0-50 points)
  const netBalance = owesYou - youOwe;
  const netBalanceScore = netBalance >= 0 
    ? 50 // Positive or zero = full points
    : Math.max(0, 50 + (netBalance / Math.max(Math.abs(youOwe), 1)) * 50);
  
  // Settlement status component (0-30 points)
  // Check how many expenses are settled
  const userExpenses = sharedExpenses.filter(e => 
    e.splitBetween?.includes(userId) && !e.isDraft
  );
  const settledCount = userExpenses.filter(e => e.status === 'settled').length;
  const settlementScore = userExpenses.length > 0
    ? (settledCount / userExpenses.length) * 30
    : 30; // No expenses = assume good
  
  // Debt ratio component (0-20 points)
  const totalOwed = owesYou + youOwe;
  const debtRatioScore = totalOwed === 0
    ? 20 // No debts = full points
    : Math.max(0, 20 - (youOwe / Math.max(totalOwed, 1)) * 20);
  
  return Math.round(netBalanceScore + settlementScore + debtRatioScore);
}

/**
 * Calculate goals health (0-100)
 * Now considers time period - checks if goals are on track based on time elapsed vs time remaining
 */
function calculateGoalsHealth(goals: FinancialGoal[], userId: string): number {
  const userGoals = goals.filter(g => g.userId === userId && g.isActive && g.status === 'active');
  
  if (userGoals.length === 0) return 50; // No goals = neutral
  
  const now = new Date();
  
  // Calculate on-track score for each goal considering time period
  const goalScores = userGoals.map(goal => {
    const targetDate = new Date(goal.targetDate);
    const createdAt = new Date(goal.createdAt);
    
    // Calculate time metrics
    const totalTimeMs = targetDate.getTime() - createdAt.getTime();
    const elapsedTimeMs = now.getTime() - createdAt.getTime();
    const remainingTimeMs = targetDate.getTime() - now.getTime();
    
    // If goal is past due date, check if completed
    if (remainingTimeMs < 0) {
      if (goal.isCompleted || (goal.currentAmount || 0) >= goal.targetAmount) {
        return 100; // Completed (even if late)
      }
      return 0; // Past due and not completed
    }
    
    // Calculate expected progress based on time elapsed
    const timeProgress = totalTimeMs > 0 ? (elapsedTimeMs / totalTimeMs) * 100 : 0;
    const timeProgressClamped = Math.max(0, Math.min(100, timeProgress));
    
    // Calculate actual progress based on amount
    const amountProgress = goal.targetAmount > 0 
      ? ((goal.currentAmount || 0) / goal.targetAmount) * 100 
      : 0;
    const amountProgressClamped = Math.max(0, Math.min(100, amountProgress));
    
    // Calculate on-track score: compare actual progress to expected progress
    // If actual >= expected, goal is on track
    const progressDiff = amountProgressClamped - timeProgressClamped;
    
    // Score based on how on-track the goal is
    // If ahead of schedule (progressDiff > 0), give full points
    // If behind schedule, penalize proportionally
    let onTrackScore = 0;
    if (progressDiff >= 0) {
      // On track or ahead - full points
      onTrackScore = 100;
    } else {
      // Behind schedule - penalize based on how far behind
      // If 20% behind, lose 20 points, etc.
      onTrackScore = Math.max(0, 100 + (progressDiff * 2)); // 2x penalty for being behind
    }
    
    return onTrackScore;
  });
  
  // Average on-track score across all goals (0-60 points)
  const avgOnTrackScore = goalScores.reduce((sum, score) => sum + score, 0) / goalScores.length;
  const onTrackComponent = (avgOnTrackScore / 100) * 60;
  
  // Completion rate component (0-40 points)
  const completedGoals = userGoals.filter(g => g.isCompleted || g.status === 'completed').length;
  const completionRate = (completedGoals / userGoals.length) * 100;
  const completionScore = completionRate * 0.4;
  
  return Math.round(onTrackComponent + completionScore);
}

/**
 * Calculate savings health (0-100)
 */
function calculateSavingsHealth(
  expenses: PersonalExpense[],
  goals: FinancialGoal[],
  userId: string
): number {
  const userExpenses = expenses.filter(e => e.userId === userId);
  const income = userExpenses
    .filter(e => e.type === 'income')
    .reduce((sum, e) => sum + e.amount, 0);
  const expensesTotal = userExpenses
    .filter(e => e.type === 'expense')
    .reduce((sum, e) => sum + e.amount, 0);
  
  const savings = income - expensesTotal;
  const savingsRate = income > 0 ? (savings / income) * 100 : 0;
  
  // Savings rate component (0-60 points)
  // 20% savings rate = excellent (60 points)
  const savingsRateScore = Math.min(60, (savingsRate / 20) * 60);
  
  // Goal contributions component (0-40 points)
  const userGoals = goals.filter(g => g.userId === userId && g.isActive);
  const totalGoalTarget = userGoals.reduce((sum, g) => sum + g.targetAmount, 0);
  const totalGoalCurrent = userGoals.reduce((sum, g) => sum + g.currentAmount, 0);
  const goalProgress = totalGoalTarget > 0 ? (totalGoalCurrent / totalGoalTarget) * 100 : 0;
  const goalScore = goalProgress * 0.4;
  
  return Math.round(savingsRateScore + goalScore);
}

/**
 * Calculate unified health score
 */
export function useUnifiedHealthScore(inputs: HealthScoreInputs): {
  healthScore: UnifiedHealthScore | null;
  isLoading: boolean;
} {
  const { personalExpenses, budgets, goals, sharedExpenses, userId, owesYou, youOwe } = inputs;
  
  const healthScore = useMemo(() => {
    if (!userId) return null;
    
    // Calculate component scores
    const personalFinanceScore = calculatePersonalFinanceHealth(personalExpenses, budgets, userId);
    const billchopScore = calculateBillchopHealth(owesYou, youOwe, sharedExpenses, userId);
    const goalsScore = calculateGoalsHealth(goals, userId);
    const savingsScore = calculateSavingsHealth(personalExpenses, goals, userId);
    
    // Weighted overall score
    const overall = Math.round(
      personalFinanceScore * 0.40 +
      billchopScore * 0.30 +
      goalsScore * 0.20 +
      savingsScore * 0.10
    );
    
    // Determine rating
    let rating: 'Poor' | 'Fair' | 'Good' | 'Excellent';
    if (overall >= 80) rating = 'Excellent';
    else if (overall >= 65) rating = 'Good';
    else if (overall >= 50) rating = 'Fair';
    else rating = 'Poor';
    
    // Calculate trend (simplified - would need historical data for real trend)
    const avgComponent = (personalFinanceScore + billchopScore + goalsScore + savingsScore) / 4;
    const trend: 'improving' | 'declining' | 'stable' = 
      overall > avgComponent ? 'improving' :
      overall < avgComponent ? 'declining' : 'stable';
    
    // Identify factors
    const strengths: string[] = [];
    const risks: string[] = [];
    const opportunities: string[] = [];
    
    if (personalFinanceScore >= 70) strengths.push('Strong personal finance management');
    else if (personalFinanceScore < 50) risks.push('Personal finances need attention');
    else opportunities.push('Improve budget compliance');
    
    if (billchopScore >= 70) strengths.push('Healthy billchop balance');
    else if (billchopScore < 50) risks.push('Outstanding billchop debts');
    else opportunities.push('Settle up with friends');
    
    if (goalsScore >= 70) strengths.push('Making progress on goals');
    else if (goalsScore < 50) {
      // More specific message based on why goals are behind
      const userGoals = goals.filter(g => g.userId === userId && g.isActive && g.status === 'active');
      const now = new Date();
      const behindGoals = userGoals.filter(goal => {
        const targetDate = new Date(goal.targetDate);
        const createdAt = new Date(goal.createdAt);
        const totalTimeMs = targetDate.getTime() - createdAt.getTime();
        const elapsedTimeMs = now.getTime() - createdAt.getTime();
        const timeProgress = totalTimeMs > 0 ? (elapsedTimeMs / totalTimeMs) * 100 : 0;
        const amountProgress = goal.targetAmount > 0 ? ((goal.currentAmount || 0) / goal.targetAmount) * 100 : 0;
        return amountProgress < timeProgress - 10; // 10% tolerance
      });
      
      if (behindGoals.length > 0) {
        risks.push('Some goals are behind schedule');
      } else {
        risks.push('Goals need more attention');
      }
    }
    else opportunities.push('Increase goal contributions');
    
    if (savingsScore >= 70) strengths.push('Good savings rate');
    else if (savingsScore < 50) risks.push('Low savings rate');
    else opportunities.push('Increase savings');
    
    return {
      overall,
      rating,
      components: {
        personalFinance: personalFinanceScore,
        billchop: billchopScore,
        goals: goalsScore,
        savings: savingsScore,
      },
      trend,
      trendPercentage: Math.abs(overall - avgComponent),
      factors: {
        strengths,
        risks,
        opportunities,
      },
      lastUpdated: new Date(),
    };
  }, [personalExpenses, budgets, goals, sharedExpenses, userId, owesYou, youOwe]);
  
  return {
    healthScore,
    isLoading: false,
  };
}

