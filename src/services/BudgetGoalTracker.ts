import { Budget, FinancialGoal, PersonalExpense, Expense, Transaction } from '../types';

export interface BudgetUsage {
  budgetId: string;
  budget: Budget;
  totalSpent: number;
  personalSpent: number;
  splitExpenseSpent: number;
  settlementSpent: number;
  remainingAmount: number;
  usagePercentage: number;
  isExceeded: boolean;
  exceedAmount: number;
  daysRemaining: number;
  dailyBudgetRemaining: number;
  sources: {
    personalExpenses: PersonalExpense[];
    splitExpenses: Expense[];
    settlements: Transaction[];
  };
}

export interface GoalProgress {
  goalId: string;
  goal: FinancialGoal;
  totalSaved: number;
  personalContributions: number;
  splitRefunds: number; // Money received from split expenses
  settlementReceived: number;
  progressPercentage: number;
  isCompleted: boolean;
  remainingAmount: number;
  monthsToCompletion: number;
  sources: {
    personalIncome: PersonalExpense[];
    splitRefunds: Expense[];
    settlements: Transaction[];
  };
}

export class BudgetGoalTracker {
  private FALLBACK_RATES: Record<string, number> = {
    USD: 1.0,
    EUR: 0.92,
    GBP: 0.78,
    INR: 83.0,
    AUD: 1.5,
    CAD: 1.36,
  };

  private convertSync(amount: number, from: string, to: string): number {
    if (!from || !to || from === to) return amount;
    const fromRate = this.FALLBACK_RATES[from] || 1;
    const toRate = this.FALLBACK_RATES[to] || 1;
    return Math.round((amount * (toRate / fromRate)) * 100) / 100; // Round to 2 decimal places
  }

  // Enhanced currency conversion with validation
  private safeConvert(amount: number, from: string, to: string): number {
    try {
      if (typeof amount !== 'number' || isNaN(amount) || amount < 0) {
        console.warn('Invalid amount for conversion:', amount);
        return 0;
      }
      return this.convertSync(amount, from, to);
    } catch (error) {
      console.error('Currency conversion error:', error);
      return amount; // Return original amount as fallback
    }
  }
  
  // Track budget usage across all expense sources
  calculateBudgetUsage(
    budget: Budget,
    personalExpenses: PersonalExpense[],
    splitExpenses: Expense[],
    settlements: Transaction[],
    currentUserId: string
  ): BudgetUsage {
    const currentDate = new Date();
    const budgetStartDate = this.getBudgetPeriodStart(budget, currentDate);
    const budgetEndDate = this.getBudgetPeriodEnd(budget, currentDate);
    
    // Calculate personal expenses for this budget category
    const relevantPersonalExpenses = personalExpenses.filter(expense => 
      expense.type === 'expense' &&
      expense.category === budget.category &&
      expense.userId === currentUserId &&
      expense.isHomeCountry === budget.isHomeCountry &&
      new Date(expense.date) >= budgetStartDate &&
      new Date(expense.date) <= budgetEndDate
    );
    
    const personalSpent = relevantPersonalExpenses.reduce((sum, exp) => sum + this.safeConvert(exp.amount, exp.currency, budget.currency), 0);
    
    // Calculate split expenses where user participated (their share only)
    const relevantSplitExpenses = splitExpenses.filter(expense =>
      expense.category === budget.category &&
      expense.splitBetween.includes(currentUserId) &&
      !expense.isDraft &&
      new Date(expense.date) >= budgetStartDate &&
      new Date(expense.date) <= budgetEndDate
    );
    
    const splitExpenseSpent = relevantSplitExpenses.reduce((sum, expense) => {
      // Calculate user's share of the split expense
      const userShare = this.calculateUserShareOfExpense(expense, currentUserId);
      return sum + this.safeConvert(userShare, expense.currency, budget.currency);
    }, 0);
    
    // Calculate settlements related to this category (money paid out)
    const relevantSettlements = settlements.filter(transaction =>
      transaction.fromUserId === currentUserId &&
      transaction.type === 'settlement' &&
      new Date(transaction.date) >= budgetStartDate &&
      new Date(transaction.date) <= budgetEndDate
    );
    
    const settlementSpent = relevantSettlements.reduce((sum, settlement) => sum + this.convertSync(settlement.amount, settlement.currency, budget.currency), 0);
    
    // Total spending calculation
    const totalSpent = personalSpent + splitExpenseSpent + settlementSpent;
    const remainingAmount = budget.limit - totalSpent;
    const usagePercentage = (totalSpent / budget.limit) * 100;
    const isExceeded = totalSpent > budget.limit;
    const exceedAmount = isExceeded ? totalSpent - budget.limit : 0;
    
    // Calculate days remaining in budget period
    const daysRemaining = Math.ceil((budgetEndDate.getTime() - currentDate.getTime()) / (1000 * 60 * 60 * 24));
    const dailyBudgetRemaining = daysRemaining > 0 ? remainingAmount / daysRemaining : 0;
    
    return {
      budgetId: budget.id,
      budget,
      totalSpent,
      personalSpent,
      splitExpenseSpent,
      settlementSpent,
      remainingAmount,
      usagePercentage,
      isExceeded,
      exceedAmount,
      daysRemaining,
      dailyBudgetRemaining,
      sources: {
        personalExpenses: relevantPersonalExpenses,
        splitExpenses: relevantSplitExpenses,
        settlements: relevantSettlements
      }
    };
  }
  
  // Track goal progress across all income sources
  calculateGoalProgress(
    goal: FinancialGoal,
    personalExpenses: PersonalExpense[],
    splitExpenses: Expense[],
    settlements: Transaction[],
    currentUserId: string
  ): GoalProgress {
    // Personal income contributions to this goal
    const relevantPersonalIncome = personalExpenses.filter(expense =>
      expense.type === 'income' &&
      expense.userId === currentUserId &&
      expense.isHomeCountry === goal.isHomeCountry &&
      new Date(expense.date) >= new Date(goal.createdAt)
    );
    
    const personalContributions = relevantPersonalIncome.reduce((sum, income) => sum + this.convertSync(income.amount, income.currency, goal.currency), 0);
    
    // Money received from split expenses (when user paid and got reimbursed)
    const splitRefunds = splitExpenses.filter(expense =>
      expense.paidBy === currentUserId &&
      !expense.isDraft &&
      new Date(expense.date) >= new Date(goal.createdAt)
    );
    
    const splitRefundsAmount = splitRefunds.reduce((sum, expense) => {
      const userShare = this.calculateUserShareOfExpense(expense, currentUserId);
      const owedBack = expense.amount - userShare;
      return sum + this.convertSync(owedBack, expense.currency, goal.currency);
    }, 0);
    
    // Settlements received (money coming in)
    const relevantSettlements = settlements.filter(transaction =>
      transaction.toUserId === currentUserId &&
      transaction.type === 'settlement' &&
      new Date(transaction.date) >= new Date(goal.createdAt)
    );
    
    const settlementReceived = relevantSettlements.reduce((sum, settlement) => sum + this.convertSync(settlement.amount, settlement.currency, goal.currency), 0);
    
    // Total saved calculation
    const currentAmountConverted = this.convertSync(goal.currentAmount, goal.currency, goal.currency);
    const totalSaved = currentAmountConverted + personalContributions + splitRefundsAmount + settlementReceived;
    const progressPercentage = (totalSaved / goal.targetAmount) * 100;
    const isCompleted = totalSaved >= goal.targetAmount;
    const remainingAmount = goal.targetAmount - totalSaved;
    
    // Calculate months to completion based on current saving rate
    const monthlySavingRate = personalContributions > 0 ? personalContributions / 12 : 0; // Simplified
    const monthsToCompletion = monthlySavingRate > 0 ? Math.ceil(remainingAmount / monthlySavingRate) : 0;
    
    return {
      goalId: goal.id,
      goal,
      totalSaved: Math.max(totalSaved, 0),
      personalContributions,
      splitRefunds: splitRefundsAmount,
      settlementReceived,
      progressPercentage: Math.min(progressPercentage, 100),
      isCompleted,
      remainingAmount: Math.max(remainingAmount, 0),
      monthsToCompletion,
      sources: {
        personalIncome: relevantPersonalIncome,
        splitRefunds,
        settlements: relevantSettlements
      }
    };
  }
  
  // Helper method to calculate user's share of a split expense
  private calculateUserShareOfExpense(expense: Expense, userId: string): number {
    if (expense.splitMethod === 'percentage' && expense.splitPercentages) {
      const percentage = expense.splitPercentages[userId] || 0;
      return (expense.amount * percentage) / 100;
    } else if (expense.splitMethod === 'custom' && expense.splitAmounts) {
      return expense.splitAmounts[userId] || 0;
    } else {
      // Equal split
      return expense.amount / expense.splitBetween.length;
    }
  }
  
  // Helper methods for budget period calculation
  private getBudgetPeriodStart(budget: Budget, currentDate: Date): Date {
    const start = new Date(currentDate);
    
    switch (budget.period) {
      case 'daily':
        start.setHours(0, 0, 0, 0);
        break;
      case 'weekly':
        const dayOfWeek = start.getDay();
        start.setDate(start.getDate() - dayOfWeek);
        start.setHours(0, 0, 0, 0);
        break;
      case 'monthly':
        start.setDate(1);
        start.setHours(0, 0, 0, 0);
        break;
    }
    
    return start;
  }
  
  private getBudgetPeriodEnd(budget: Budget, currentDate: Date): Date {
    const end = new Date(currentDate);
    
    switch (budget.period) {
      case 'daily':
        end.setHours(23, 59, 59, 999);
        break;
      case 'weekly':
        const dayOfWeek = end.getDay();
        end.setDate(end.getDate() + (6 - dayOfWeek));
        end.setHours(23, 59, 59, 999);
        break;
      case 'monthly':
        end.setMonth(end.getMonth() + 1, 0); // Last day of current month
        end.setHours(23, 59, 59, 999);
        break;
    }
    
    return end;
  }
  
  // Generate budget alerts
  generateBudgetAlerts(budgetUsage: BudgetUsage[]): Array<{
    type: 'warning' | 'critical' | 'info';
    title: string;
    message: string;
    budgetId: string;
  }> {
    const alerts: Array<{
      type: 'warning' | 'critical' | 'info';
      title: string;
      message: string;
      budgetId: string;
    }> = [];
    
    budgetUsage.forEach(usage => {
      if (usage.isExceeded) {
        alerts.push({
          type: 'critical',
          title: `${usage.budget.category} Budget Exceeded`,
          message: `You've spent $${usage.totalSpent.toFixed(2)} of $${usage.budget.limit.toFixed(2)} budget. Over by $${usage.exceedAmount.toFixed(2)}.`,
          budgetId: usage.budgetId
        });
      } else if (usage.usagePercentage >= 80) {
        alerts.push({
          type: 'warning',
          title: `${usage.budget.category} Budget Alert`,
          message: `You've used ${usage.usagePercentage.toFixed(0)}% of your budget. $${usage.remainingAmount.toFixed(2)} remaining.`,
          budgetId: usage.budgetId
        });
      }
    });
    
    return alerts;
  }
  
  // Generate goal progress notifications
  generateGoalProgressAlerts(goalProgress: GoalProgress[]): Array<{
    type: 'success' | 'info' | 'milestone';
    title: string;
    message: string;
    goalId: string;
  }> {
    const alerts: Array<{
      type: 'success' | 'info' | 'milestone';
      title: string;
      message: string;
      goalId: string;
    }> = [];
    
    goalProgress.forEach(progress => {
      if (progress.isCompleted) {
        alerts.push({
          type: 'success',
          title: `🎉 Goal Achieved!`,
          message: `You've reached your ${progress.goal.title} goal of $${progress.goal.targetAmount.toFixed(2)}!`,
          goalId: progress.goalId
        });
      } else if (progress.progressPercentage >= 75) {
        alerts.push({
          type: 'milestone',
          title: `${progress.goal.title} Progress`,
          message: `You're ${progress.progressPercentage.toFixed(0)}% towards your goal! Only $${progress.remainingAmount.toFixed(2)} to go.`,
          goalId: progress.goalId
        });
      }
    });
    
    return alerts;
  }
}

export const budgetGoalTracker = new BudgetGoalTracker();