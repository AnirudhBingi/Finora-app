/**
 * Analytics Service Module
 * Handles financial health, insights, budget/goal calculations, and caching
 */

import type { FinancialOverview, GoalProgress, BudgetUsage } from '../types';
import type { Budget, FinancialGoal } from '../../../../types';
import { createTelemetry } from '../utils';

const insightsCache = new Map<string, unknown>();
const cashFlowCache = new Map<string, unknown>();
const financialHealthCache = new Map<string, unknown>();

export const analyticsService = {
  telemetry: createTelemetry(),
  async getFinancialHealth(userId: string, signature?: string) {
    return financialHealthCache.get(`${userId}:${signature ?? 'default'}`) ?? null;
  },
  async setFinancialHealth(userId: string, signature: string, data: unknown) {
    financialHealthCache.set(`${userId}:${signature}`, data);
  },
  async clearFinancialHealth(userId: string) {
    for (const key of financialHealthCache.keys()) {
      if (key.startsWith(`${userId}:`)) {
        financialHealthCache.delete(key);
      }
    }
  },
  insights: {
    async generateOverview(
      expenses: Array<{ amount?: number; category?: string }> = [],
      budgets: Array<{ limit?: number; amount?: number; category?: string }> = [],
      goals: Array<{ targetAmount?: number; currentAmount?: number; title?: string }> = [],
      reminders: unknown[] = [],
      mode: 'local' | 'home' = 'local',
      currentUser?: { name?: string }
    ): Promise<FinancialOverview> {
      const totalExpenses = expenses.reduce((sum, expense) => sum + Number(expense.amount ?? 0), 0);
      const totalIncome = budgets.reduce((sum, budget) => sum + Number(budget.limit ?? budget.amount ?? 0), 0);
      const previousExpenses = totalExpenses * 0.9;
      const previousIncome = totalIncome * 0.95;

      const categoryTotals = new Map<string, { amount: number; transactions: number }>();
      expenses.forEach((expense) => {
        const category = expense.category ?? 'uncategorized';
        const existing = categoryTotals.get(category) ?? { amount: 0, transactions: 0 };
        categoryTotals.set(category, {
          amount: existing.amount + Number(expense.amount ?? 0),
          transactions: existing.transactions + 1
        });
      });

      const topCategories = Array.from(categoryTotals.entries())
        .sort(([, a], [, b]) => b.amount - a.amount)
        .slice(0, 5)
        .map(([category, stats]) => ({
          category,
          amount: stats.amount,
          percentage: totalExpenses > 0 ? (stats.amount / totalExpenses) * 100 : 0,
          transactions: stats.transactions
        }));

      const insights: FinancialOverview['insights'] = [];
      if (totalIncome > 0 && totalExpenses > totalIncome) {
        insights.push({
          id: 'spend_warning',
          type: 'warning',
          title: 'Spending exceeds income',
          description: 'Your expenses are outpacing inflows this period. Review budgets to stay on track.',
          actionable: true,
          recommendation: 'Adjust budgets or reduce discretionary categories for the next week.'
        });
      }

      if (goals.length > 0) {
        const progressingGoal = goals.find((goal) => (goal.currentAmount ?? 0) / (goal.targetAmount ?? 1) >= 0.5);
        if (progressingGoal) {
          insights.push({
            id: `goal_${progressingGoal.title ?? 'goal'}`,
            type: 'achievement',
            title: 'Goal momentum detected',
            description: `You have passed the halfway mark on "${progressingGoal.title ?? 'a goal'}".`,
            actionable: true,
            recommendation: 'Consider increasing your contribution slightly to finish ahead of schedule.'
          });
        }
      }

      if (insights.length === 0) {
        insights.push({
          id: 'baseline_tip',
          type: 'tip',
          title: 'Keep tracking progress',
          description: `Nice work${currentUser?.name ? `, ${currentUser.name}` : ''}! Staying consistent unlocks better insights.`,
          actionable: false
        });
      }

      const overallScore = Math.max(
        40,
        Math.min(95, Math.round(80 - Math.max(0, totalExpenses - totalIncome) * 0.01)),
      );

      const spendingScore = Math.max(0, Math.min(100, 100 - (totalExpenses / Math.max(totalIncome || 1, 1)) * 30));
      const savingsScore = Math.max(0, Math.min(100, (totalIncome - totalExpenses > 0 ? 70 : 40)));
      const budgetingScore = Math.max(0, Math.min(100, 60 + (goals.length > 0 ? 10 : 0)));

      return {
        mode,
        healthScore: {
          overall: overallScore,
          spending: spendingScore,
          savings: savingsScore,
          budgeting: budgetingScore,
          trends: {
            spendingTrend:
              totalExpenses <= previousExpenses
                ? 'improving'
                : totalExpenses - previousExpenses < totalExpenses * 0.05
                ? 'stable'
                : 'declining',
            savingsTrend:
              totalIncome - totalExpenses >= previousIncome - previousExpenses
                ? 'improving'
                : 'declining',
            budgetAdherence:
              budgets.length === 0
                ? 'needs_work'
                : totalExpenses <= totalIncome
                ? 'excellent'
                : 'good',
          },
        },
        insights,
        monthlyComparison: {
          current: {
            income: totalIncome,
            expenses: totalExpenses
          },
          previous: {
            income: previousIncome,
            expenses: previousExpenses
          },
          changes: {
            income: totalIncome - previousIncome,
            expenses: totalExpenses - previousExpenses
          }
        },
        topCategories,
        cashFlow: {
          inflow: totalIncome,
          outflow: totalExpenses,
          net: totalIncome - totalExpenses,
          trend: totalIncome >= totalExpenses ? 'positive' : 'negative'
        }
      };
    },
    calculateGoalProgress(
      goal: FinancialGoal,
      personalExpenses: Array<{ amount?: number; goalId?: string }> = [],
      _sharedExpenses: unknown[] = [],
      _transactions: unknown[] = [],
      _userId?: string
    ): GoalProgress {
      const totalSaved = Number(goal.currentAmount ?? 0);
      const targetAmount = Number(goal.targetAmount ?? 0);
      const remainingAmount = Math.max(targetAmount - totalSaved, 0);
      const progressPercentage = targetAmount > 0 ? Math.min((totalSaved / targetAmount) * 100, 100) : 0;
      const recentContribution =
        personalExpenses.find((expense) => expense.goalId === goal.id)?.amount ??
        (totalSaved > 0 ? totalSaved * 0.05 : 0);

      return {
        goalId: goal.id ?? `goal_${Date.now()}`,
        goal,
        totalSaved,
        remainingAmount,
        progressPercentage,
        monthlyContribution: recentContribution ?? 0,
        nextContributionDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        isCompleted: remainingAmount <= 0,
        monthsToCompletion: remainingAmount > 0 && recentContribution ? Math.ceil(remainingAmount / recentContribution) : undefined,
        personalContributions: totalSaved,
        splitRefunds: 0,
        settlementReceived: 0,
      };
    },
    generateGoalProgressAlerts(progresses: GoalProgress[] = []) {
      const alerts: Array<{ type: 'success' | 'warning'; message: string }> = [];

      progresses.forEach((progress) => {
        if (progress.isCompleted) {
          alerts.push({
            type: 'success',
            message: `🎉 "${(progress.goal as { title?: string }).title ?? 'A goal'}" has been completed!`,
          });
        } else if (progress.progressPercentage >= 90) {
          alerts.push({
            type: 'warning',
            message: `"${(progress.goal as { title?: string }).title ?? 'A goal'}" is close to completion. Keep it up!`,
          });
        }
      });

      return alerts;
    },
    calculateBudgetUsage(
      budget: Budget,
      personalExpenses: Array<{ amount?: number; category?: string }> = [],
      sharedExpenses: Array<{ amount?: number; category?: string }> = [],
      settlements: Array<{ amount?: number; category?: string }> = [],
      _userId?: string
    ): BudgetUsage {
      const limit = Number(budget.limit ?? 0);
      const personalSpent = personalExpenses
        .filter((expense) => expense.category === budget.category)
        .reduce((sum, expense) => sum + Number(expense.amount ?? 0), 0);
      const splitExpenseSpent = sharedExpenses
        .filter((expense) => expense.category === budget.category)
        .reduce((sum, expense) => sum + Number(expense.amount ?? 0), 0);
      const settlementSpent = settlements
        .filter((expense) => expense.category === budget.category)
        .reduce((sum, expense) => sum + Number(expense.amount ?? 0), 0);

      const totalSpent =
        Number(budget.spent ?? 0) || personalSpent + splitExpenseSpent + settlementSpent;

      const remainingAmount = Math.max(limit - totalSpent, 0);
      const usagePercentage = limit > 0 ? Math.min((totalSpent / limit) * 100, 150) : 0;
      const exceedAmount = totalSpent > limit ? totalSpent - limit : 0;

      return {
        budgetId: budget.id ?? `budget_${budget.category ?? 'general'}`,
        budget: {
          ...budget,
          limit,
        } as Budget,
        totalSpent,
        personalSpent,
        splitExpenseSpent,
        settlementSpent,
        remainingAmount,
        usagePercentage,
        isExceeded: exceedAmount > 0,
        exceedAmount,
        daysRemaining: 0,
        dailyBudgetRemaining: 0,
        sources: {
          personalExpenses,
          splitExpenses: sharedExpenses,
          settlements,
        },
      };
    },
    generateBudgetAlerts(usages: BudgetUsage[] = []) {
      return usages
        .filter((usage) => usage.isExceeded || usage.usagePercentage >= 80)
        .map((usage) => ({
          type: usage.isExceeded ? 'warning' : 'tip',
          message: usage.isExceeded
            ? `Budget "${(usage.budget as any)?.title ?? usage.budget?.category ?? usage.budgetId}" has been exceeded.`
            : `Budget "${(usage.budget as any)?.title ?? usage.budget?.category ?? usage.budgetId}" reached ${usage.usagePercentage.toFixed(0)}%.`,
        }));
    },
    async generateSmartInsights() {
      return [];
    }
  },
  cache: {
    insights: {
      async getFromCache(...parts: unknown[]) {
        const key = parts.length ? JSON.stringify(parts) : 'default';
        return insightsCache.get(key) ?? null;
      },
      async setCache(...parts: unknown[]) {
        if (parts.length === 0) {
          return;
        }
        const value = parts.pop();
        const key = parts.length ? JSON.stringify(parts) : 'default';
        insightsCache.set(key, value);
      },
      async invalidateUser(userId: string) {
        for (const key of insightsCache.keys()) {
          if (key.includes(userId)) {
            insightsCache.delete(key);
          }
        }
      }
    },
    cashFlow: {
      generateSignature(data: unknown) {
        return JSON.stringify(data ?? null);
      },
      generateKey(userId: string, scope: string) {
        return `${userId}:${scope}`;
      },
      async getOrCreate(key: string, factory: () => Promise<unknown>) {
        if (!cashFlowCache.has(key)) {
          cashFlowCache.set(key, await factory());
        }
        return cashFlowCache.get(key);
      }
    }
  }
};

