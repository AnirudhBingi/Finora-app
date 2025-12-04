import { PersonalExpense, Budget, FinancialGoal, User } from "../types";
import { AIFinancialCoach } from "./AIFinancialCoach";
import { SpendingPatternAnalyzer } from "./SpendingPatternAnalyzer";

export interface FinancialHealthScore {
  overall: number; // 0-100
  spending: number; // 0-100
  savings: number; // 0-100
  budgeting: number; // 0-100
  trends: {
    spendingTrend: 'improving' | 'stable' | 'declining';
    savingsTrend: 'improving' | 'stable' | 'declining';
    budgetAdherence: 'excellent' | 'good' | 'needs_work';
  };
}

export interface SpendingInsight {
  id: string;
  type: 'warning' | 'tip' | 'achievement' | 'trend';
  title: string;
  description: string;
  priority: number;
  actionable: boolean;
  action?: {
    label: string;
    type: 'navigate' | 'create' | 'review';
    destination?: string;
  };
}

export interface CategorySpending {
  category: string;
  amount: number;
  percentage: number;
  trend: 'increasing' | 'decreasing' | 'stable';
  budgetStatus?: 'under' | 'over' | 'near_limit';
}

export interface MonthlyComparison {
  current: {
    income: number;
    expenses: number;
    savings: number;
  };
  previous: {
    income: number;
    expenses: number;
    savings: number;
  };
  changes: {
    income: number; // percentage change
    expenses: number; // percentage change
    savings: number; // percentage change
  };
}

export interface FinancialOverview {
  mode: 'local' | 'home';
  healthScore: FinancialHealthScore;
  insights: SpendingInsight[];
  topCategories: CategorySpending[];
  monthlyComparison: MonthlyComparison;
  upcomingBills: {
    count: number;
    totalAmount: number;
    nextDue: Date | null;
  };
  quickStats: {
    savingsRate: number; // percentage
    averageDailySpending: number;
    daysUntilNextIncome: number | null;
  };
}

export class EnhancedFinancialInsightsService {
  private static instance: EnhancedFinancialInsightsService;
  private aiCoach: AIFinancialCoach;
  private patternAnalyzer: SpendingPatternAnalyzer;

  constructor() {
    this.aiCoach = new AIFinancialCoach();
    this.patternAnalyzer = new SpendingPatternAnalyzer();
  }

  static getInstance(): EnhancedFinancialInsightsService {
    if (!EnhancedFinancialInsightsService.instance) {
      EnhancedFinancialInsightsService.instance = new EnhancedFinancialInsightsService();
    }
    return EnhancedFinancialInsightsService.instance;
  }

  // Filter expenses by mode (local vs home)
  private filterExpensesByMode(expenses: PersonalExpense[] | undefined, mode: 'local' | 'home'): PersonalExpense[] {
    if (!expenses || !Array.isArray(expenses)) return [];
    const isHome = mode === 'home';
    return expenses.filter(expense => expense && expense.isHomeCountry === isHome);
  }

  // Filter budgets by mode
  private filterBudgetsByMode(budgets: Budget[] | undefined, mode: 'local' | 'home'): Budget[] {
    if (!budgets || !Array.isArray(budgets)) return [];
    const isHome = mode === 'home';
    return budgets.filter(budget => budget && budget.isHomeCountry === isHome);
  }

  // Filter goals by mode
  private filterGoalsByMode(goals: FinancialGoal[] | undefined, mode: 'local' | 'home'): FinancialGoal[] {
    if (!goals || !Array.isArray(goals)) return [];
    const isHome = mode === 'home';
    return goals.filter(goal => goal && goal.isHomeCountry === isHome);
  }

  // Calculate financial health score
  private calculateHealthScore(
    expenses: PersonalExpense[],
    budgets: Budget[],
    mode: 'local' | 'home'
  ): FinancialHealthScore {
    const income = expenses.filter(e => e.type === 'income').reduce((sum, e) => sum + e.amount, 0);
    const totalExpenses = expenses.filter(e => e.type === 'expense').reduce((sum, e) => sum + e.amount, 0);
    
    // Savings rate score (0-100)
    const savingsRate = income > 0 ? ((income - totalExpenses) / income) * 100 : 0;
    const savingsScore = Math.min(100, Math.max(0, savingsRate * 2)); // 50% savings = 100 points
    
    // Spending control score (based on budget adherence)
    const budgetExpenses = expenses.filter(e => e.type === 'expense');
    const budgetScore = this.calculateBudgetAdherenceScore(budgetExpenses, budgets);
    
    // Overall spending score (based on spending vs income ratio)
    const spendingRatio = income > 0 ? (totalExpenses / income) * 100 : 100;
    const spendingScore = Math.max(0, 100 - spendingRatio); // Lower spending = higher score
    
    // Calculate overall score
    const overall = Math.round((savingsScore * 0.4) + (budgetScore * 0.3) + (spendingScore * 0.3));
    
    return {
      overall: Math.min(100, Math.max(0, overall)),
      spending: Math.min(100, Math.max(0, spendingScore)),
      savings: Math.min(100, Math.max(0, savingsScore)),
      budgeting: Math.min(100, Math.max(0, budgetScore)),
      trends: {
        spendingTrend: spendingRatio < 70 ? 'improving' : spendingRatio < 90 ? 'stable' : 'declining',
        savingsTrend: savingsRate > 20 ? 'improving' : savingsRate > 10 ? 'stable' : 'declining',
        budgetAdherence: budgetScore > 80 ? 'excellent' : budgetScore > 60 ? 'good' : 'needs_work'
      }
    };
  }

  // Calculate budget adherence score
  private calculateBudgetAdherenceScore(expenses: PersonalExpense[], budgets: Budget[]): number {
    if (budgets.length === 0) return 50; // Neutral score if no budgets
    
    let totalScore = 0;
    let budgetCount = 0;
    
    budgets.forEach(budget => {
      const categoryExpenses = expenses.filter(e => e.category === budget.category);
      const spent = categoryExpenses.reduce((sum, e) => sum + e.amount, 0);
      const percentage = budget.limit > 0 ? (spent / budget.limit) * 100 : 0;
      
      // Score based on how close to budget limit (90-110% is ideal)
      let score = 100;
      if (percentage > 110) score = Math.max(0, 100 - (percentage - 110) * 2);
      else if (percentage < 90) score = Math.max(60, 100 - (90 - percentage));
      
      totalScore += score;
      budgetCount++;
    });
    
    return budgetCount > 0 ? totalScore / budgetCount : 50;
  }

  // Get top spending categories
  private getTopCategories(expenses: PersonalExpense[], mode: 'local' | 'home'): CategorySpending[] {
    const expenseMap = new Map<string, number>();
    const totalExpenses = expenses.filter(e => e.type === 'expense').reduce((sum, e) => sum + e.amount, 0);
    
    expenses.filter(e => e.type === 'expense').forEach(expense => {
      const current = expenseMap.get(expense.category) || 0;
      expenseMap.set(expense.category, current + expense.amount);
    });
    
    const categories: CategorySpending[] = Array.from(expenseMap.entries())
      .map(([category, amount]) => ({
        category,
        amount,
        percentage: totalExpenses > 0 ? (amount / totalExpenses) * 100 : 0,
        trend: 'stable' as const, // Simplified - would need historical data for real trends
        budgetStatus: undefined
      }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 3);
    
    return categories;
  }

  // Calculate monthly comparison
  private calculateMonthlyComparison(expenses: PersonalExpense[], mode: 'local' | 'home'): MonthlyComparison {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    const lastMonth = currentMonth === 0 ? 11 : currentMonth - 1;
    const lastYear = currentMonth === 0 ? currentYear - 1 : currentYear;
    
    // Current month expenses
    const currentMonthExpenses = expenses.filter(e => {
      const expenseDate = new Date(e.date);
      return expenseDate.getMonth() === currentMonth && expenseDate.getFullYear() === currentYear;
    });
    
    // Previous month expenses
    const previousMonthExpenses = expenses.filter(e => {
      const expenseDate = new Date(e.date);
      return expenseDate.getMonth() === lastMonth && expenseDate.getFullYear() === lastYear;
    });
    
    const currentIncome = currentMonthExpenses.filter(e => e.type === 'income').reduce((sum, e) => sum + e.amount, 0);
    const currentExpenses = currentMonthExpenses.filter(e => e.type === 'expense').reduce((sum, e) => sum + e.amount, 0);
    const currentSavings = currentIncome - currentExpenses;
    
    const previousIncome = previousMonthExpenses.filter(e => e.type === 'income').reduce((sum, e) => sum + e.amount, 0);
    const previousExpenses = previousMonthExpenses.filter(e => e.type === 'expense').reduce((sum, e) => sum + e.amount, 0);
    const previousSavings = previousIncome - previousExpenses;
    
    return {
      current: {
        income: currentIncome,
        expenses: currentExpenses,
        savings: currentSavings
      },
      previous: {
        income: previousIncome,
        expenses: previousExpenses,
        savings: previousSavings
      },
      changes: {
        income: previousIncome > 0 ? ((currentIncome - previousIncome) / previousIncome) * 100 : 0,
        expenses: previousExpenses > 0 ? ((currentExpenses - previousExpenses) / previousExpenses) * 100 : 0,
        savings: previousSavings !== 0 ? ((currentSavings - previousSavings) / Math.abs(previousSavings)) * 100 : 0
      }
    };
  }

  // Generate comprehensive financial overview
  async generateOverview(
    personalExpenses: PersonalExpense[] | undefined,
    budgets: Budget[] | undefined,
    goals: FinancialGoal[] | undefined,
    billReminders: any[] | undefined,
    mode: 'local' | 'home',
    currentUser: User | null
  ): Promise<FinancialOverview> {
    // Filter data by mode
    const modeExpenses = this.filterExpensesByMode(personalExpenses, mode);
    const modeBudgets = this.filterBudgetsByMode(budgets, mode);
    const modeGoals = this.filterGoalsByMode(goals, mode);
    
    // Calculate components
    const healthScore = this.calculateHealthScore(modeExpenses, modeBudgets, mode);
    const topCategories = this.getTopCategories(modeExpenses, mode);
    const monthlyComparison = this.calculateMonthlyComparison(modeExpenses, mode);
    
    // Generate AI insights
    const aiInsights = this.aiCoach.generateCoachingInsights(
      modeExpenses,
      modeBudgets,
      modeGoals,
      null, // userBalance - would need to be passed
      currentUser
    );
    
    // Convert AI insights to our format
    const insights: SpendingInsight[] = aiInsights.slice(0, 3).map(insight => ({
      id: insight.id,
      type: insight.type as any,
      title: insight.title,
      description: insight.message,
      priority: insight.priority,
      actionable: !!insight.action,
      action: insight.action ? {
        label: insight.action.label,
        type: insight.action.type as any,
        destination: insight.action.destination
      } : undefined
    }));
    
    // Calculate quick stats
    const totalIncome = modeExpenses.filter(e => e.type === 'income').reduce((sum, e) => sum + e.amount, 0);
    const totalExpenses = modeExpenses.filter(e => e.type === 'expense').reduce((sum, e) => sum + e.amount, 0);
    const savingsRate = totalIncome > 0 ? ((totalIncome - totalExpenses) / totalIncome) * 100 : 0;
    
    // Calculate average daily spending (last 30 days)
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const recentExpenses = modeExpenses.filter(e => 
      e.type === 'expense' && new Date(e.date) >= thirtyDaysAgo
    );
    const averageDailySpending = recentExpenses.length > 0 
      ? recentExpenses.reduce((sum, e) => sum + e.amount, 0) / 30 
      : 0;
    
    // Upcoming bills (simplified - would need bill reminder service)
    const safeBillReminders = billReminders || [];
    const upcomingBills = {
      count: safeBillReminders.length,
      totalAmount: safeBillReminders.reduce((sum, bill) => sum + (bill.amount || 0), 0),
      nextDue: safeBillReminders.length > 0 ? new Date(Math.min(...safeBillReminders.map(b => new Date(b.dueDate).getTime()))) : null
    };
    
    return {
      mode,
      healthScore,
      insights,
      topCategories,
      monthlyComparison,
      upcomingBills,
      quickStats: {
        savingsRate,
        averageDailySpending,
        daysUntilNextIncome: null // Would need income schedule data
      }
    };
  }
}

export const enhancedFinancialInsightsService = EnhancedFinancialInsightsService.getInstance();
