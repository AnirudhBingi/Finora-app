import { PersonalExpense, Expense } from "../types";
// Optimized imports to avoid Metro resolver warnings
import { format } from 'date-fns/format';
import { subDays } from 'date-fns/subDays';
import { startOfMonth } from 'date-fns/startOfMonth';
import { endOfMonth } from 'date-fns/endOfMonth';
import { eachDayOfInterval } from 'date-fns/eachDayOfInterval';
import { isWithinInterval } from 'date-fns/isWithinInterval';

export interface SpendingPattern {
  id: string;
  userId: string;
  type: "daily" | "weekly" | "monthly" | "seasonal";
  period: string;
  totalSpent: number;
  totalIncome: number;
  netChange: number;
  topCategories: Array<{
    category: string;
    amount: number;
    percentage: number;
    trend: "increasing" | "decreasing" | "stable";
  }>;
  spendingTrends: Array<{
    date: string;
    amount: number;
    category: string;
    isAnomaly: boolean;
  }>;
  insights: Array<{
    type: "warning" | "tip" | "achievement" | "trend";
    title: string;
    description: string;
    impact: "high" | "medium" | "low";
    actionable: boolean;
    action?: string;
  }>;
  predictions: Array<{
    category: string;
    predictedAmount: number;
    confidence: number;
    reasoning: string;
  }>;
  anomalies: Array<{
    date: string;
    amount: number;
    category: string;
    deviation: number;
    description: string;
  }>;
  createdAt: Date;
}

export interface SpendingInsight {
  id: string;
  userId: string;
  type: "pattern" | "anomaly" | "prediction" | "optimization";
  title: string;
  description: string;
  data: any;
  impact: "high" | "medium" | "low";
  actionable: boolean;
  action?: string;
  createdAt: Date;
  isRead: boolean;
}

export class SpendingPatternAnalyzer {
  private static instance: SpendingPatternAnalyzer;

  static getInstance(): SpendingPatternAnalyzer {
    if (!SpendingPatternAnalyzer.instance) {
      SpendingPatternAnalyzer.instance = new SpendingPatternAnalyzer();
    }
    return SpendingPatternAnalyzer.instance;
  }

  // Analyze daily spending patterns
  analyzeDailyPatterns(userId: string, expenses: PersonalExpense[], days: number = 30): SpendingPattern {
    const endDate = new Date();
    const startDate = subDays(endDate, days);

    const periodExpenses = expenses.filter(
      (exp) =>
        exp.userId === userId &&
        exp.type === "expense" &&
        new Date(exp.date) >= startDate &&
        new Date(exp.date) <= endDate,
    );

    const periodIncome = expenses.filter(
      (exp) =>
        exp.userId === userId &&
        exp.type === "income" &&
        new Date(exp.date) >= startDate &&
        new Date(exp.date) <= endDate,
    );

    const totalSpent = periodExpenses.reduce((sum, exp) => sum + exp.amount, 0);
    const totalIncome = periodIncome.reduce((sum, exp) => sum + exp.amount, 0);
    const netChange = totalIncome - totalSpent;

    // Analyze category spending
    const categorySpending = this.analyzeCategorySpending(periodExpenses);
    const topCategories = this.getTopCategories(categorySpending, totalSpent);

    // Analyze daily trends
    const dailyTrends = this.analyzeDailyTrends(periodExpenses, startDate, endDate);

    // Detect anomalies
    const anomalies = this.detectAnomalies(periodExpenses, categorySpending);

    // Generate insights
    const insights = this.generateDailyInsights(periodExpenses, totalSpent, totalIncome, categorySpending);

    // Make predictions
    const predictions = this.predictFutureSpending(periodExpenses, categorySpending);

    return {
      id: `daily-${userId}-${Date.now()}`,
      userId,
      type: "daily",
      period: `${days} days`,
      totalSpent,
      totalIncome,
      netChange,
      topCategories,
      spendingTrends: dailyTrends,
      insights,
      predictions,
      anomalies,
      createdAt: new Date(),
    };
  }

  // Analyze weekly spending patterns
  analyzeWeeklyPatterns(userId: string, expenses: PersonalExpense[], weeks: number = 12): SpendingPattern {
    const endDate = new Date();
    const startDate = subDays(endDate, weeks * 7);

    const periodExpenses = expenses.filter(
      (exp) =>
        exp.userId === userId &&
        exp.type === "expense" &&
        new Date(exp.date) >= startDate &&
        new Date(exp.date) <= endDate,
    );

    const periodIncome = expenses.filter(
      (exp) =>
        exp.userId === userId &&
        exp.type === "income" &&
        new Date(exp.date) >= startDate &&
        new Date(exp.date) <= endDate,
    );

    const totalSpent = periodExpenses.reduce((sum, exp) => sum + exp.amount, 0);
    const totalIncome = periodIncome.reduce((sum, exp) => sum + exp.amount, 0);
    const netChange = totalIncome - totalSpent;

    const categorySpending = this.analyzeCategorySpending(periodExpenses);
    const topCategories = this.getTopCategories(categorySpending, totalSpent);

    const weeklyTrends = this.analyzeWeeklyTrends(periodExpenses, startDate, endDate);
    const anomalies = this.detectAnomalies(periodExpenses, categorySpending);
    const insights = this.generateWeeklyInsights(periodExpenses, totalSpent, totalIncome, categorySpending);
    const predictions = this.predictFutureSpending(periodExpenses, categorySpending);

    return {
      id: `weekly-${userId}-${Date.now()}`,
      userId,
      type: "weekly",
      period: `${weeks} weeks`,
      totalSpent,
      totalIncome,
      netChange,
      topCategories,
      spendingTrends: weeklyTrends,
      insights,
      predictions,
      anomalies,
      createdAt: new Date(),
    };
  }

  // Analyze monthly spending patterns
  analyzeMonthlyPatterns(userId: string, expenses: PersonalExpense[], months: number = 6): SpendingPattern {
    const endDate = new Date();
    const startDate = new Date(endDate.getFullYear(), endDate.getMonth() - months, 1);

    const periodExpenses = expenses.filter(
      (exp) =>
        exp.userId === userId &&
        exp.type === "expense" &&
        new Date(exp.date) >= startDate &&
        new Date(exp.date) <= endDate,
    );

    const periodIncome = expenses.filter(
      (exp) =>
        exp.userId === userId &&
        exp.type === "income" &&
        new Date(exp.date) >= startDate &&
        new Date(exp.date) <= endDate,
    );

    const totalSpent = periodExpenses.reduce((sum, exp) => sum + exp.amount, 0);
    const totalIncome = periodIncome.reduce((sum, exp) => sum + exp.amount, 0);
    const netChange = totalIncome - totalSpent;

    const categorySpending = this.analyzeCategorySpending(periodExpenses);
    const topCategories = this.getTopCategories(categorySpending, totalSpent);

    const monthlyTrends = this.analyzeMonthlyTrends(periodExpenses, startDate, endDate);
    const anomalies = this.detectAnomalies(periodExpenses, categorySpending);
    const insights = this.generateMonthlyInsights(periodExpenses, totalSpent, totalIncome, categorySpending);
    const predictions = this.predictFutureSpending(periodExpenses, categorySpending);

    return {
      id: `monthly-${userId}-${Date.now()}`,
      userId,
      type: "monthly",
      period: `${months} months`,
      totalSpent,
      totalIncome,
      netChange,
      topCategories,
      spendingTrends: monthlyTrends,
      insights,
      predictions,
      anomalies,
      createdAt: new Date(),
    };
  }

  // Analyze seasonal spending patterns
  analyzeSeasonalPatterns(userId: string, expenses: PersonalExpense[]): SpendingPattern {
    const currentYear = new Date().getFullYear();
    const startDate = new Date(currentYear, 0, 1); // January 1st
    const endDate = new Date(currentYear, 11, 31); // December 31st

    const yearExpenses = expenses.filter(
      (exp) =>
        exp.userId === userId &&
        exp.type === "expense" &&
        new Date(exp.date) >= startDate &&
        new Date(exp.date) <= endDate,
    );

    const yearIncome = expenses.filter(
      (exp) =>
        exp.userId === userId &&
        exp.type === "income" &&
        new Date(exp.date) >= startDate &&
        new Date(exp.date) <= endDate,
    );

    const totalSpent = yearExpenses.reduce((sum, exp) => sum + exp.amount, 0);
    const totalIncome = yearIncome.reduce((sum, exp) => sum + exp.amount, 0);
    const netChange = totalIncome - totalSpent;

    const categorySpending = this.analyzeCategorySpending(yearExpenses);
    const topCategories = this.getTopCategories(categorySpending, totalSpent);

    const seasonalTrends = this.analyzeSeasonalTrends(yearExpenses);
    const anomalies = this.detectAnomalies(yearExpenses, categorySpending);
    const insights = this.generateSeasonalInsights(yearExpenses, totalSpent, totalIncome, categorySpending);
    const predictions = this.predictFutureSpending(yearExpenses, categorySpending);

    return {
      id: `seasonal-${userId}-${Date.now()}`,
      userId,
      type: "seasonal",
      period: `${currentYear}`,
      totalSpent,
      totalIncome,
      netChange,
      topCategories,
      spendingTrends: seasonalTrends,
      insights,
      predictions,
      anomalies,
      createdAt: new Date(),
    };
  }

  // Analyze category spending distribution
  private analyzeCategorySpending(expenses: PersonalExpense[]): Record<string, number> {
    const categorySpending: Record<string, number> = {};

    expenses.forEach((expense) => {
      if (categorySpending[expense.category]) {
        categorySpending[expense.category] += expense.amount;
      } else {
        categorySpending[expense.category] = expense.amount;
      }
    });

    return categorySpending;
  }

  // Get top spending categories
  private getTopCategories(
    categorySpending: Record<string, number>,
    totalSpent: number,
  ): Array<{
    category: string;
    amount: number;
    percentage: number;
    trend: "increasing" | "decreasing" | "stable";
  }> {
    const categories = Object.entries(categorySpending)
      .map(([category, amount]) => ({
        category,
        amount,
        percentage: (amount / totalSpent) * 100,
        trend: this.determineCategoryTrend(category, amount) as "increasing" | "decreasing" | "stable",
      }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 5); // Top 5 categories

    return categories;
  }

  // Determine category spending trend
  private determineCategoryTrend(category: string, currentAmount: number): string {
    // This would ideally compare with historical data
    // For now, we'll use a simple heuristic
    if (currentAmount > 1000) return "increasing";
    if (currentAmount < 100) return "decreasing";
    return "stable";
  }

  // Analyze daily spending trends
  private analyzeDailyTrends(
    expenses: PersonalExpense[],
    startDate: Date,
    endDate: Date,
  ): Array<{
    date: string;
    amount: number;
    category: string;
    isAnomaly: boolean;
  }> {
    const dailySpending: Record<string, number> = {};

    // Initialize all days with 0
    const days = eachDayOfInterval({ start: startDate, end: endDate });
    days.forEach((day) => {
      dailySpending[format(day, "yyyy-MM-dd")] = 0;
    });

    // Add actual spending
    expenses.forEach((expense) => {
      const dateKey = format(new Date(expense.date), "yyyy-MM-dd");
      if (dailySpending[dateKey] !== undefined) {
        dailySpending[dateKey] += expense.amount;
      }
    });

    // Convert to array and detect anomalies
    const averageSpending =
      Object.values(dailySpending).reduce((sum, amount) => sum + amount, 0) / Object.keys(dailySpending).length;
    const threshold = averageSpending * 2; // 2x average is considered anomaly

    return Object.entries(dailySpending).map(([date, amount]) => ({
      date,
      amount,
      category: this.getMostFrequentCategory(expenses, date),
      isAnomaly: amount > threshold,
    }));
  }

  // Analyze weekly spending trends
  private analyzeWeeklyTrends(
    expenses: PersonalExpense[],
    startDate: Date,
    endDate: Date,
  ): Array<{
    date: string;
    amount: number;
    category: string;
    isAnomaly: boolean;
  }> {
    // Group expenses by week
    const weeklySpending: Record<string, number> = {};

    expenses.forEach((expense) => {
      const weekStart = this.getWeekStart(new Date(expense.date));
      const weekKey = format(weekStart, "yyyy-MM-dd");

      if (weeklySpending[weekKey]) {
        weeklySpending[weekKey] += expense.amount;
      } else {
        weeklySpending[weekKey] = expense.amount;
      }
    });

    const averageSpending =
      Object.values(weeklySpending).reduce((sum, amount) => sum + amount, 0) / Object.keys(weeklySpending).length;
    const threshold = averageSpending * 1.5;

    return Object.entries(weeklySpending).map(([date, amount]) => ({
      date,
      amount,
      category: this.getMostFrequentCategory(expenses, date),
      isAnomaly: amount > threshold,
    }));
  }

  // Analyze monthly spending trends
  private analyzeMonthlyTrends(
    expenses: PersonalExpense[],
    startDate: Date,
    endDate: Date,
  ): Array<{
    date: string;
    amount: number;
    category: string;
    isAnomaly: boolean;
  }> {
    const monthlySpending: Record<string, number> = {};

    expenses.forEach((expense) => {
      const monthKey = format(new Date(expense.date), "yyyy-MM");

      if (monthlySpending[monthKey]) {
        monthlySpending[monthKey] += expense.amount;
      } else {
        monthlySpending[monthKey] = expense.amount;
      }
    });

    const averageSpending =
      Object.values(monthlySpending).reduce((sum, amount) => sum + amount, 0) / Object.keys(monthlySpending).length;
    const threshold = averageSpending * 1.3;

    return Object.entries(monthlySpending).map(([date, amount]) => ({
      date,
      amount,
      category: this.getMostFrequentCategory(expenses, date),
      isAnomaly: amount > threshold,
    }));
  }

  // Analyze seasonal spending trends
  private analyzeSeasonalTrends(expenses: PersonalExpense[]): Array<{
    date: string;
    amount: number;
    category: string;
    isAnomaly: boolean;
  }> {
    const seasonalSpending: Record<string, number> = {
      Spring: 0, // Mar-May
      Summer: 0, // Jun-Aug
      Fall: 0, // Sep-Nov
      Winter: 0, // Dec-Feb
    };

    expenses.forEach((expense) => {
      const month = new Date(expense.date).getMonth();
      if (month >= 2 && month <= 4) seasonalSpending["Spring"] += expense.amount;
      else if (month >= 5 && month <= 7) seasonalSpending["Summer"] += expense.amount;
      else if (month >= 8 && month <= 10) seasonalSpending["Fall"] += expense.amount;
      else seasonalSpending["Winter"] += expense.amount;
    });

    const averageSpending =
      Object.values(seasonalSpending).reduce((sum, amount) => sum + amount, 0) / Object.keys(seasonalSpending).length;
    const threshold = averageSpending * 1.2;

    return Object.entries(seasonalSpending).map(([season, amount]) => ({
      date: season,
      amount,
      category: this.getMostFrequentCategory(expenses, season),
      isAnomaly: amount > threshold,
    }));
  }

  // Detect spending anomalies
  private detectAnomalies(
    expenses: PersonalExpense[],
    categorySpending: Record<string, number>,
  ): Array<{
    date: string;
    amount: number;
    category: string;
    deviation: number;
    description: string;
  }> {
    const anomalies: Array<{
      date: string;
      amount: number;
      category: string;
      deviation: number;
      description: string;
    }> = [];

    // Find unusually large expenses
    const averageExpense = expenses.reduce((sum, exp) => sum + exp.amount, 0) / expenses.length;
    const largeExpenseThreshold = averageExpense * 3;

    expenses.forEach((expense) => {
      if (expense.amount > largeExpenseThreshold) {
        anomalies.push({
          date: format(new Date(expense.date), "yyyy-MM-dd"),
          amount: expense.amount,
          category: expense.category,
          deviation: ((expense.amount - averageExpense) / averageExpense) * 100,
          description: `Unusually large ${expense.category} expense`,
        });
      }
    });

    // Find category spending anomalies
    const totalSpent = expenses.reduce((sum, exp) => sum + exp.amount, 0);
    Object.entries(categorySpending).forEach(([category, amount]) => {
      const percentage = (amount / totalSpent) * 100;
      if (percentage > 50) {
        // More than 50% of spending in one category
        anomalies.push({
          date: "N/A",
          amount,
          category,
          deviation: percentage - 20, // Assuming 20% is normal
          description: `High concentration of spending in ${category}`,
        });
      }
    });

    return anomalies;
  }

  // Generate daily insights
  private generateDailyInsights(
    expenses: PersonalExpense[],
    totalSpent: number,
    totalIncome: number,
    categorySpending: Record<string, number>,
  ): Array<{
    type: "warning" | "tip" | "achievement" | "trend";
    title: string;
    description: string;
    impact: "high" | "medium" | "low";
    actionable: boolean;
    action?: string;
  }> {
    const insights: Array<{
      type: "warning" | "tip" | "achievement" | "trend";
      title: string;
      description: string;
      impact: "high" | "medium" | "low";
      actionable: boolean;
      action?: string;
    }> = [];

    // Spending vs Income analysis
    if (totalSpent > totalIncome * 0.8) {
      insights.push({
        type: "warning",
        title: "High Spending Alert",
        description: `You're spending ${((totalSpent / totalIncome) * 100).toFixed(1)}% of your income. Consider reducing expenses.`,
        impact: "high",
        actionable: true,
        action: "Review your budget and identify areas to cut back",
      });
    }

    // Category insights
    const topCategory = Object.entries(categorySpending).sort(([, a], [, b]) => b - a)[0];

    if (topCategory) {
      const [category, amount] = topCategory;
      const percentage = (amount / totalSpent) * 100;

      if (percentage > 40) {
        insights.push({
          type: "tip",
          title: "Category Concentration",
          description: `${category} accounts for ${percentage.toFixed(1)}% of your spending. Consider diversifying.`,
          impact: "medium",
          actionable: true,
          action: "Look for ways to reduce spending in this category",
        });
      }
    }

    // Positive insights
    if (totalSpent < totalIncome * 0.5) {
      insights.push({
        type: "achievement",
        title: "Great Savings Rate!",
        description: "You're saving more than 50% of your income. Keep it up!",
        impact: "low",
        actionable: false,
      });
    }

    return insights;
  }

  // Generate weekly insights
  private generateWeeklyInsights(
    expenses: PersonalExpense[],
    totalSpent: number,
    totalIncome: number,
    categorySpending: Record<string, number>,
  ): Array<{
    type: "warning" | "tip" | "achievement" | "trend";
    title: string;
    description: string;
    impact: "high" | "medium" | "low";
    actionable: boolean;
    action?: string;
  }> {
    const insights = this.generateDailyInsights(expenses, totalSpent, totalIncome, categorySpending);

    // Add weekly-specific insights
    const dailyAverage = totalSpent / 7;
    if (dailyAverage > 100) {
      insights.push({
        type: "tip",
        title: "Daily Spending Pattern",
        description: `Your average daily spending is $${dailyAverage.toFixed(2)}. Consider setting daily spending limits.`,
        impact: "medium",
        actionable: true,
        action: "Set a daily spending budget",
      });
    }

    return insights;
  }

  // Generate monthly insights
  private generateMonthlyInsights(
    expenses: PersonalExpense[],
    totalSpent: number,
    totalIncome: number,
    categorySpending: Record<string, number>,
  ): Array<{
    type: "warning" | "tip" | "achievement" | "trend";
    title: string;
    description: string;
    impact: "high" | "medium" | "low";
    actionable: boolean;
    action?: string;
  }> {
    const insights = this.generateDailyInsights(expenses, totalSpent, totalIncome, categorySpending);

    // Add monthly-specific insights
    const monthlyAverage = totalSpent / 30;
    if (monthlyAverage > 2000) {
      insights.push({
        type: "warning",
        title: "High Monthly Spending",
        description: `Your monthly spending is $${monthlyAverage.toFixed(2)}. This might impact your long-term financial goals.`,
        impact: "high",
        actionable: true,
        action: "Review your monthly budget and identify savings opportunities",
      });
    }

    return insights;
  }

  // Generate seasonal insights
  private generateSeasonalInsights(
    expenses: PersonalExpense[],
    totalSpent: number,
    totalIncome: number,
    categorySpending: Record<string, number>,
  ): Array<{
    type: "warning" | "tip" | "achievement" | "trend";
    title: string;
    description: string;
    impact: "high" | "medium" | "low";
    actionable: boolean;
    action?: string;
  }> {
    const insights = this.generateDailyInsights(expenses, totalSpent, totalIncome, categorySpending);

    // Add seasonal-specific insights
    const yearlyAverage = totalSpent / 12;
    if (yearlyAverage > 24000) {
      insights.push({
        type: "tip",
        title: "Annual Spending Review",
        description: `Your annual spending is $${(yearlyAverage * 12).toFixed(2)}. Consider annual budgeting strategies.`,
        impact: "medium",
        actionable: true,
        action: "Create an annual budget plan",
      });
    }

    return insights;
  }

  // Predict future spending
  private predictFutureSpending(
    expenses: PersonalExpense[],
    categorySpending: Record<string, number>,
  ): Array<{
    category: string;
    predictedAmount: number;
    confidence: number;
    reasoning: string;
  }> {
    const predictions: Array<{
      category: string;
      predictedAmount: number;
      confidence: number;
      reasoning: string;
    }> = [];

    // Simple prediction based on historical averages
    Object.entries(categorySpending).forEach(([category, totalAmount]) => {
      const categoryExpenses = expenses.filter((exp) => exp.category === category);
      const averageAmount = totalAmount / categoryExpenses.length;

      // Predict next month
      const predictedAmount = averageAmount * 4; // Assuming 4 expenses per month
      const confidence = Math.min(85, 100 - categoryExpenses.length * 5); // More data = higher confidence

      predictions.push({
        category,
        predictedAmount,
        confidence,
        reasoning: `Based on ${categoryExpenses.length} historical transactions averaging $${averageAmount.toFixed(2)}`,
      });
    });

    return predictions;
  }

  // Helper methods
  private getMostFrequentCategory(expenses: PersonalExpense[], date: string): string {
    const dayExpenses = expenses.filter((exp) => format(new Date(exp.date), "yyyy-MM-dd") === date);

    if (dayExpenses.length === 0) return "none";

    const categoryCount: Record<string, number> = {};
    dayExpenses.forEach((exp) => {
      categoryCount[exp.category] = (categoryCount[exp.category] || 0) + 1;
    });

    return Object.entries(categoryCount).sort(([, a], [, b]) => b - a)[0][0];
  }

  private getWeekStart(date: Date): Date {
    const day = date.getDay();
    const diff = date.getDate() - day + (day === 0 ? -6 : 1); // Adjust when day is Sunday
    return new Date(date.setDate(diff));
  }
}
