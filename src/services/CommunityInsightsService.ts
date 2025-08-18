import { User, Expense, Budget, FinancialGoal, CommunityPost, RoomListing, MarketplaceItem } from "../types";
import { SpendingPatternAnalyzer, SpendingPattern } from "./SpendingPatternAnalyzer";

export interface CommunityInsights {
  id: string;
  userId: string;
  communityId: string;
  peerBenchmarks: PeerBenchmarks;
  communityTrends: CommunityTrends;
  socialInsights: SocialInsight[];
  recommendations: CommunityRecommendation[];
  createdAt: Date;
}

export interface PeerBenchmarks {
  spendingComparison: SpendingComparison;
  savingsComparison: SavingsComparison;
  budgetComparison: BudgetComparison;
  goalComparison: GoalComparison;
}

export interface SpendingComparison {
  userSpending: number;
  peerAverage: number;
  peerPercentile: number;
  topSpenders: Array<{ userId: string; name: string; amount: number }>;
  lowSpenders: Array<{ userId: string; name: string; amount: number }>;
  categoryBreakdown: Array<{ category: string; userAmount: number; peerAverage: number; difference: number }>;
}

export interface SavingsComparison {
  userSavings: number;
  peerAverage: number;
  peerPercentile: number;
  topSavers: Array<{ userId: string; name: string; amount: number }>;
  savingsRate: number;
  peerSavingsRate: number;
}

export interface BudgetComparison {
  userBudgets: Array<{ category: string; limit: number; utilization: number }>;
  peerBudgets: Array<{ category: string; averageLimit: number; averageUtilization: number }>;
  budgetEfficiency: number;
  peerBudgetEfficiency: number;
}

export interface GoalComparison {
  userGoals: Array<{ title: string; progress: number; targetDate: string }>;
  peerGoals: Array<{ title: string; averageProgress: number; averageTargetDate: string }>;
  goalAchievementRate: number;
  peerGoalAchievementRate: number;
}

export interface CommunityTrends {
  spendingTrends: SpendingTrend[];
  savingTrends: SavingTrend[];
  budgetTrends: BudgetTrend[];
  goalTrends: GoalTrend[];
  seasonalPatterns: SeasonalPattern[];
}

export interface SpendingTrend {
  period: string;
  averageSpending: number;
  trend: "increasing" | "decreasing" | "stable";
  percentageChange: number;
  topCategories: string[];
}

export interface SavingTrend {
  period: string;
  averageSavings: number;
  trend: "increasing" | "decreasing" | "stable";
  percentageChange: number;
  savingsRate: number;
}

export interface BudgetTrend {
  period: string;
  averageBudgetUtilization: number;
  trend: "increasing" | "decreasing" | "stable";
  mostEfficientCategories: string[];
  leastEfficientCategories: string[];
}

export interface GoalTrend {
  period: string;
  averageGoalProgress: number;
  completionRate: number;
  mostPopularGoals: string[];
  averageTimeline: number;
}

export interface SeasonalPattern {
  season: string;
  averageSpending: number;
  topCategories: string[];
  savingsRate: number;
  recommendations: string[];
}

export interface SocialInsight {
  id: string;
  type: "benchmark" | "trend" | "achievement" | "opportunity";
  title: string;
  description: string;
  data: any;
  impact: "high" | "medium" | "low";
  actionable: boolean;
  action?: string;
}

export interface CommunityRecommendation {
  id: string;
  type: "spending" | "saving" | "budgeting" | "goal-setting" | "social";
  title: string;
  description: string;
  reasoning: string;
  expectedOutcome: string;
  implementationSteps: string[];
  difficulty: "easy" | "medium" | "hard";
  communitySupport: boolean;
}

export class CommunityInsightsService {
  private static instance: CommunityInsightsService;
  private spendingAnalyzer: SpendingPatternAnalyzer;

  private constructor() {
    this.spendingAnalyzer = SpendingPatternAnalyzer.getInstance();
  }

  static getInstance(): CommunityInsightsService {
    if (!CommunityInsightsService.instance) {
      CommunityInsightsService.instance = new CommunityInsightsService();
    }
    return CommunityInsightsService.instance;
  }

  // Generate comprehensive community insights
  async generateCommunityInsights(
    userId: string,
    communityId: string,
    users: User[],
    expenses: Expense[],
    budgets: Budget[],
    goals: FinancialGoal[],
    communityPosts: CommunityPost[],
    roomListings: RoomListing[],
    marketplaceItems: MarketplaceItem[],
  ): Promise<CommunityInsights> {
    try {
      console.log("🔄 Generating community insights for user:", userId);

      // Generate peer benchmarks
      const peerBenchmarks = await this.generatePeerBenchmarks(userId, users, expenses, budgets, goals);

      // Generate community trends
      const communityTrends = await this.generateCommunityTrends(users, expenses, budgets, goals);

      // Generate social insights
      const socialInsights = await this.generateSocialInsights(userId, peerBenchmarks, communityTrends, communityPosts);

      // Generate recommendations
      const recommendations = await this.generateCommunityRecommendations(
        userId,
        peerBenchmarks,
        communityTrends,
        communityPosts,
      );

      const insights: CommunityInsights = {
        id: `insights-${userId}-${Date.now()}`,
        userId,
        communityId,
        peerBenchmarks,
        communityTrends,
        socialInsights,
        recommendations,
        createdAt: new Date(),
      };

      console.log("✅ Community insights generated successfully");
      return insights;
    } catch (error) {
      console.error("❌ Error generating community insights:", error);
      throw error;
    }
  }

  // Generate peer benchmarks
  private async generatePeerBenchmarks(
    userId: string,
    users: User[],
    expenses: Expense[],
    budgets: Budget[],
    goals: FinancialGoal[],
  ): Promise<PeerBenchmarks> {
    // Filter community members (excluding current user)
    const communityMembers = users.filter((user) => user.id !== userId);

    // Calculate user's spending patterns
    const userExpenses = expenses.filter((exp) => exp.userId === userId);
    const userSpendingPattern = this.spendingAnalyzer.analyzeMonthlyPatterns(userId, userExpenses, 6);

    // Calculate peer spending patterns
    const peerSpendingPatterns = communityMembers.map((member) => {
      const memberExpenses = expenses.filter((exp) => exp.userId === member.id);
      return {
        userId: member.id,
        name: member.name || "Anonymous",
        pattern: this.spendingAnalyzer.analyzeMonthlyPatterns(member.id, memberExpenses, 6),
      };
    });

    // Spending comparison
    const spendingComparison = this.calculateSpendingComparison(userSpendingPattern, peerSpendingPatterns);

    // Savings comparison
    const savingsComparison = this.calculateSavingsComparison(userSpendingPattern, peerSpendingPatterns);

    // Budget comparison
    const budgetComparison = this.calculateBudgetComparison(userId, communityMembers, budgets);

    // Goal comparison
    const goalComparison = this.calculateGoalComparison(userId, communityMembers, goals);

    return {
      spendingComparison,
      savingsComparison,
      budgetComparison,
      goalComparison,
    };
  }

  // Calculate spending comparison
  private calculateSpendingComparison(
    userPattern: SpendingPattern,
    peerPatterns: Array<{ userId: string; name: string; pattern: SpendingPattern }>,
  ): SpendingComparison {
    const userSpending = userPattern.totalSpent;
    const peerSpendings = peerPatterns.map((p) => p.pattern.totalSpent);
    const peerAverage = peerSpendings.reduce((sum, amount) => sum + amount, 0) / peerSpendings.length;

    // Calculate percentile
    const sortedSpendings = [...peerSpendings, userSpending].sort((a, b) => a - b);
    const userIndex = sortedSpendings.indexOf(userSpending);
    const peerPercentile = ((userIndex + 1) / sortedSpendings.length) * 100;

    // Top and low spenders
    const topSpenders = peerPatterns
      .sort((a, b) => b.pattern.totalSpent - a.pattern.totalSpent)
      .slice(0, 3)
      .map((p) => ({ userId: p.userId, name: p.name, amount: p.pattern.totalSpent }));

    const lowSpenders = peerPatterns
      .sort((a, b) => a.pattern.totalSpent - b.pattern.totalSpent)
      .slice(0, 3)
      .map((p) => ({ userId: p.userId, name: p.name, amount: p.pattern.totalSpent }));

    // Category breakdown
    const categoryBreakdown = userPattern.topCategories.map((userCategory) => {
      const peerCategoryAmounts = peerPatterns.map((p) => {
        const peerCategory = p.pattern.topCategories.find((c) => c.category === userCategory.category);
        return peerCategory ? peerCategory.amount : 0;
      });
      const peerAverage = peerCategoryAmounts.reduce((sum, amount) => sum + amount, 0) / peerCategoryAmounts.length;

      return {
        category: userCategory.category,
        userAmount: userCategory.amount,
        peerAverage,
        difference: userCategory.amount - peerAverage,
      };
    });

    return {
      userSpending,
      peerAverage,
      peerPercentile,
      topSpenders,
      lowSpenders,
      categoryBreakdown,
    };
  }

  // Calculate savings comparison
  private calculateSavingsComparison(
    userPattern: SpendingPattern,
    peerPatterns: Array<{ userId: string; name: string; pattern: SpendingPattern }>,
  ): SavingsComparison {
    const userSavings = userPattern.netChange;
    const peerSavings = peerPatterns.map((p) => p.pattern.netChange);
    const peerAverage = peerSavings.reduce((sum, amount) => sum + amount, 0) / peerSavings.length;

    // Calculate percentile
    const sortedSavings = [...peerSavings, userSavings].sort((a, b) => a - b);
    const userIndex = sortedSavings.indexOf(userSavings);
    const peerPercentile = ((userIndex + 1) / sortedSavings.length) * 100;

    // Top savers
    const topSavers = peerPatterns
      .sort((a, b) => b.pattern.netChange - a.pattern.netChange)
      .slice(0, 3)
      .map((p) => ({ userId: p.userId, name: p.name, amount: p.pattern.netChange }));

    // Savings rates
    const userSavingsRate = userPattern.totalIncome > 0 ? (userSavings / userPattern.totalIncome) * 100 : 0;
    const peerSavingsRates = peerPatterns.map((p) =>
      p.pattern.totalIncome > 0 ? (p.pattern.netChange / p.pattern.totalIncome) * 100 : 0,
    );
    const peerSavingsRate = peerSavingsRates.reduce((sum, rate) => sum + rate, 0) / peerSavingsRates.length;

    return {
      userSavings,
      peerAverage,
      peerPercentile,
      topSavers,
      savingsRate: userSavingsRate,
      peerSavingsRate,
    };
  }

  // Calculate budget comparison
  private calculateBudgetComparison(userId: string, communityMembers: User[], budgets: Budget[]): BudgetComparison {
    const userBudgets = budgets.filter((b) => b.userId === userId);
    const peerBudgets = budgets.filter((b) => b.userId !== userId);

    // User budget utilization
    const userBudgetUtilization = userBudgets.map((budget) => ({
      category: budget.category,
      limit: budget.limit,
      utilization: (budget.spent / budget.limit) * 100,
    }));

    // Peer budget utilization
    const peerBudgetUtilization = peerBudgets.reduce(
      (acc, budget) => {
        if (!acc[budget.category]) {
          acc[budget.category] = { totalLimit: 0, totalSpent: 0, count: 0 };
        }
        acc[budget.category].totalLimit += budget.limit;
        acc[budget.category].totalSpent += budget.spent;
        acc[budget.category].count += 1;
        return acc;
      },
      {} as Record<string, { totalLimit: number; totalSpent: number; count: number }>,
    );

    const peerBudgetsAvg = Object.entries(peerBudgetUtilization).map(([category, data]) => ({
      category,
      averageLimit: data.totalLimit / data.count,
      averageUtilization: (data.totalSpent / data.totalLimit) * 100,
    }));

    // Budget efficiency (lower utilization = more efficient)
    const userBudgetEfficiency =
      userBudgetUtilization.reduce((sum, budget) => sum + (100 - budget.utilization), 0) / userBudgetUtilization.length;
    const peerBudgetEfficiency =
      peerBudgetsAvg.reduce((sum, budget) => sum + (100 - budget.averageUtilization), 0) / peerBudgetsAvg.length;

    return {
      userBudgets: userBudgetUtilization,
      peerBudgets: peerBudgetsAvg,
      budgetEfficiency: userBudgetEfficiency,
      peerBudgetEfficiency,
    };
  }

  // Calculate goal comparison
  private calculateGoalComparison(userId: string, communityMembers: User[], goals: FinancialGoal[]): GoalComparison {
    const userGoals = goals.filter((g) => g.userId === userId);
    const peerGoals = goals.filter((g) => g.userId !== userId);

    // User goal progress
    const userGoalProgress = userGoals.map((goal) => ({
      title: goal.title,
      progress: (goal.currentAmount / goal.targetAmount) * 100,
      targetDate: goal.targetDate,
    }));

    // Peer goal progress
    const peerGoalProgress = peerGoals.map((goal) => ({
      title: goal.title,
      progress: (goal.currentAmount / goal.targetAmount) * 100,
      targetDate: goal.targetDate,
    }));

    // Goal achievement rate
    const userGoalAchievementRate = userGoals.filter((g) => g.isCompleted).length / userGoals.length;
    const peerGoalAchievementRate = peerGoals.filter((g) => g.isCompleted).length / peerGoals.length;

    // Most popular goals
    const goalTitles = peerGoals.map((g) => g.title);
    const goalFrequency: Record<string, number> = {};
    goalTitles.forEach((title) => {
      goalFrequency[title] = (goalFrequency[title] || 0) + 1;
    });
    const mostPopularGoals = Object.entries(goalFrequency)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5)
      .map(([title]) => title);

    // Average timeline
    const peerTimelines = peerGoals.map((goal) => {
      const targetDate = new Date(goal.targetDate);
      const now = new Date();
      return Math.ceil((targetDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    });
    const averageTimeline = peerTimelines.reduce((sum, days) => sum + days, 0) / peerTimelines.length;

    return {
      userGoals: userGoalProgress,
      peerGoals: peerGoalProgress,
      goalAchievementRate: userGoalAchievementRate,
      peerGoalAchievementRate,
      mostPopularGoals,
      averageTimeline,
    };
  }

  // Generate community trends
  private async generateCommunityTrends(
    users: User[],
    expenses: Expense[],
    budgets: Budget[],
    goals: FinancialGoal[],
  ): Promise<CommunityTrends> {
    // Spending trends
    const spendingTrends = this.calculateSpendingTrends(expenses);

    // Saving trends
    const savingTrends = this.calculateSavingTrends(expenses);

    // Budget trends
    const budgetTrends = this.calculateBudgetTrends(budgets);

    // Goal trends
    const goalTrends = this.calculateGoalTrends(goals);

    // Seasonal patterns
    const seasonalPatterns = this.calculateSeasonalPatterns(expenses);

    return {
      spendingTrends,
      savingTrends,
      budgetTrends,
      goalTrends,
      seasonalPatterns,
    };
  }

  // Calculate spending trends
  private calculateSpendingTrends(expenses: Expense[]): SpendingTrend[] {
    const trends: SpendingTrend[] = [];
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"];

    months.forEach((month, index) => {
      const monthExpenses = expenses.filter((exp) => {
        const expDate = new Date(exp.date);
        return expDate.getMonth() === index && exp.type === "expense";
      });

      const totalSpending = monthExpenses.reduce((sum, exp) => sum + exp.amount, 0);
      const averageSpending = totalSpending / monthExpenses.length || 0;

      // Calculate trend
      let trend: "increasing" | "decreasing" | "stable" = "stable";
      let percentageChange = 0;

      if (index > 0) {
        const prevMonthExpenses = expenses.filter((exp) => {
          const expDate = new Date(exp.date);
          return expDate.getMonth() === index - 1 && exp.type === "expense";
        });
        const prevMonthSpending = prevMonthExpenses.reduce((sum, exp) => sum + exp.amount, 0);
        const prevMonthAverage = prevMonthExpenses.length > 0 ? prevMonthSpending / prevMonthExpenses.length : 0;

        if (prevMonthAverage > 0) {
          percentageChange = ((averageSpending - prevMonthAverage) / prevMonthAverage) * 100;
          if (percentageChange > 5) trend = "increasing";
          else if (percentageChange < -5) trend = "decreasing";
        }
      }

      // Top categories
      const categorySpending: Record<string, number> = {};
      monthExpenses.forEach((exp) => {
        categorySpending[exp.category] = (categorySpending[exp.category] || 0) + exp.amount;
      });
      const topCategories = Object.entries(categorySpending)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 3)
        .map(([category]) => category);

      trends.push({
        period: month,
        averageSpending,
        trend,
        percentageChange,
        topCategories,
      });
    });

    return trends;
  }

  // Calculate saving trends
  private calculateSavingTrends(expenses: Expense[]): SavingTrend[] {
    const trends: SavingTrend[] = [];
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"];

    months.forEach((month, index) => {
      const monthExpenses = expenses.filter((exp) => {
        const expDate = new Date(exp.date);
        return expDate.getMonth() === index;
      });

      const monthIncome = monthExpenses
        .filter((exp) => exp.type === "income")
        .reduce((sum, exp) => sum + exp.amount, 0);

      const monthExpense = monthExpenses
        .filter((exp) => exp.type === "expense")
        .reduce((sum, exp) => sum + exp.amount, 0);

      const monthSavings = monthIncome - monthExpense;
      const savingsRate = monthIncome > 0 ? (monthSavings / monthIncome) * 100 : 0;

      // Calculate trend
      let trend: "increasing" | "decreasing" | "stable" = "stable";
      let percentageChange = 0;

      if (index > 0) {
        const prevMonthExpenses = expenses.filter((exp) => {
          const expDate = new Date(exp.date);
          return expDate.getMonth() === index - 1;
        });
        const prevMonthIncome = prevMonthExpenses
          .filter((exp) => exp.type === "income")
          .reduce((sum, exp) => sum + exp.amount, 0);
        const prevMonthExpense = prevMonthExpenses
          .filter((exp) => exp.type === "expense")
          .reduce((sum, exp) => sum + exp.amount, 0);
        const prevMonthSavings = prevMonthIncome - prevMonthExpense;

        if (prevMonthSavings !== 0) {
          percentageChange = ((monthSavings - prevMonthSavings) / Math.abs(prevMonthSavings)) * 100;
          if (percentageChange > 5) trend = "increasing";
          else if (percentageChange < -5) trend = "decreasing";
        }
      }

      trends.push({
        period: month,
        averageSavings: monthSavings,
        trend,
        percentageChange,
        savingsRate,
      });
    });

    return trends;
  }

  // Calculate budget trends
  private calculateBudgetTrends(budgets: Budget[]): BudgetTrend[] {
    const trends: BudgetTrend[] = [];
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"];

    months.forEach((month, index) => {
      const monthBudgets = budgets.filter((budget) => {
        const budgetDate = new Date(budget.createdAt);
        return budgetDate.getMonth() === index;
      });

      if (monthBudgets.length > 0) {
        const totalUtilization = monthBudgets.reduce((sum, budget) => {
          return sum + (budget.spent / budget.limit) * 100;
        }, 0);
        const averageUtilization = totalUtilization / monthBudgets.length;

        // Calculate trend
        let trend: "increasing" | "decreasing" | "stable" = "stable";

        if (index > 0) {
          const prevMonthBudgets = budgets.filter((budget) => {
            const budgetDate = new Date(budget.createdAt);
            return budgetDate.getMonth() === index - 1;
          });

          if (prevMonthBudgets.length > 0) {
            const prevMonthUtilization =
              prevMonthBudgets.reduce((sum, budget) => {
                return sum + (budget.spent / budget.limit) * 100;
              }, 0) / prevMonthBudgets.length;

            if (averageUtilization > prevMonthUtilization + 5) trend = "increasing";
            else if (averageUtilization < prevMonthUtilization - 5) trend = "decreasing";
          }
        }

        // Most and least efficient categories
        const categoryUtilization: Record<string, number> = {};
        monthBudgets.forEach((budget) => {
          categoryUtilization[budget.category] = (budget.spent / budget.limit) * 100;
        });

        const sortedCategories = Object.entries(categoryUtilization).sort(([, a], [, b]) => a - b);

        const mostEfficientCategories = sortedCategories.slice(0, 3).map(([category]) => category);
        const leastEfficientCategories = sortedCategories.slice(-3).map(([category]) => category);

        trends.push({
          period: month,
          averageBudgetUtilization: averageUtilization,
          trend,
          mostEfficientCategories,
          leastEfficientCategories,
        });
      }
    });

    return trends;
  }

  // Calculate goal trends
  private calculateGoalTrends(goals: FinancialGoal[]): GoalTrend[] {
    const trends: GoalTrend[] = [];
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"];

    months.forEach((month, index) => {
      const monthGoals = goals.filter((goal) => {
        const goalDate = new Date(goal.createdAt);
        return goalDate.getMonth() === index;
      });

      if (monthGoals.length > 0) {
        const totalProgress = monthGoals.reduce((sum, goal) => {
          return sum + (goal.currentAmount / goal.targetAmount) * 100;
        }, 0);
        const averageProgress = totalProgress / monthGoals.length;

        const completedGoals = monthGoals.filter((goal) => goal.isCompleted);
        const completionRate = (completedGoals.length / monthGoals.length) * 100;

        // Most popular goals
        const goalTitles = monthGoals.map((g) => g.title);
        const goalFrequency: Record<string, number> = {};
        goalTitles.forEach((title) => {
          goalFrequency[title] = (goalFrequency[title] || 0) + 1;
        });
        const mostPopularGoals = Object.entries(goalFrequency)
          .sort(([, a], [, b]) => b - a)
          .slice(0, 3)
          .map(([title]) => title);

        // Average timeline
        const timelines = monthGoals.map((goal) => {
          const targetDate = new Date(goal.targetDate);
          const now = new Date();
          return Math.ceil((targetDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
        });
        const averageTimeline = timelines.reduce((sum, days) => sum + days, 0) / timelines.length;

        trends.push({
          period: month,
          averageGoalProgress: averageProgress,
          completionRate,
          mostPopularGoals,
          averageTimeline,
        });
      }
    });

    return trends;
  }

  // Calculate seasonal patterns
  private calculateSeasonalPatterns(expenses: Expense[]): SeasonalPattern[] {
    const patterns: SeasonalPattern[] = [];
    const seasons = [
      { name: "Spring", months: [2, 3, 4] },
      { name: "Summer", months: [5, 6, 7] },
      { name: "Fall", months: [8, 9, 10] },
      { name: "Winter", months: [11, 0, 1] },
    ];

    seasons.forEach((season) => {
      const seasonExpenses = expenses.filter((exp) => {
        const expDate = new Date(exp.date);
        return season.months.includes(expDate.getMonth()) && exp.type === "expense";
      });

      const seasonIncome = expenses.filter((exp) => {
        const expDate = new Date(exp.date);
        return season.months.includes(expDate.getMonth()) && exp.type === "income";
      });

      const totalSpending = seasonExpenses.reduce((sum, exp) => sum + exp.amount, 0);
      const totalIncome = seasonIncome.reduce((sum, exp) => sum + exp.amount, 0);
      const savingsRate = totalIncome > 0 ? ((totalIncome - totalSpending) / totalIncome) * 100 : 0;

      // Top categories
      const categorySpending: Record<string, number> = {};
      seasonExpenses.forEach((exp) => {
        categorySpending[exp.category] = (categorySpending[exp.category] || 0) + exp.amount;
      });
      const topCategories = Object.entries(categorySpending)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 3)
        .map(([category]) => category);

      // Generate seasonal recommendations
      const recommendations = this.generateSeasonalRecommendations(season.name, totalSpending, topCategories);

      patterns.push({
        season: season.name,
        averageSpending: totalSpending / 3, // Average per month
        topCategories,
        savingsRate,
        recommendations,
      });
    });

    return patterns;
  }

  // Generate seasonal recommendations
  private generateSeasonalRecommendations(season: string, spending: number, topCategories: string[]): string[] {
    const recommendations: string[] = [];

    switch (season) {
      case "Spring":
        recommendations.push(
          "Spring cleaning: Sell unused items to boost income",
          "Tax season: Plan for tax refunds and deductions",
          "Renewal season: Review and renegotiate service contracts",
        );
        break;
      case "Summer":
        recommendations.push(
          "Vacation planning: Set aside funds for summer trips",
          "Energy efficiency: Reduce utility costs with smart cooling",
          "Outdoor activities: Look for free community events",
        );
        break;
      case "Fall":
        recommendations.push(
          "Back-to-school: Take advantage of sales and discounts",
          "Holiday preparation: Start saving for holiday expenses",
          "Home maintenance: Prepare for winter to avoid costly repairs",
        );
        break;
      case "Winter":
        recommendations.push(
          "Holiday budgeting: Track all holiday-related expenses",
          "Energy costs: Implement energy-saving measures",
          "Year-end planning: Review financial goals and set new ones",
        );
        break;
    }

    return recommendations;
  }

  // Generate social insights
  private async generateSocialInsights(
    userId: string,
    peerBenchmarks: PeerBenchmarks,
    communityTrends: CommunityTrends,
    communityPosts: CommunityPost[],
  ): Promise<SocialInsight[]> {
    const insights: SocialInsight[] = [];

    // Benchmark insights
    if (peerBenchmarks.spendingComparison.peerPercentile > 80) {
      insights.push({
        id: `insight-${userId}-spending-high`,
        type: "benchmark",
        title: "High Spending Alert",
        description: `You're spending more than 80% of your community. Consider reviewing your expenses.`,
        data: peerBenchmarks.spendingComparison,
        impact: "high",
        actionable: true,
        action: "Review spending patterns and identify areas to reduce",
      });
    }

    if (peerBenchmarks.savingsComparison.peerPercentile < 20) {
      insights.push({
        id: `insight-${userId}-savings-low`,
        type: "benchmark",
        title: "Low Savings Rate",
        description: "Your savings rate is below 80% of your community. Focus on building savings.",
        data: peerBenchmarks.savingsComparison,
        impact: "high",
        actionable: true,
        action: "Increase monthly savings and reduce non-essential expenses",
      });
    }

    // Trend insights
    const recentSpendingTrend = communityTrends.spendingTrends[communityTrends.spendingTrends.length - 1];
    if (recentSpendingTrend.trend === "increasing") {
      insights.push({
        id: `insight-${userId}-trend-increasing`,
        type: "trend",
        title: "Community Spending Trend",
        description: "Community spending is increasing. This might affect your relative position.",
        data: recentSpendingTrend,
        impact: "medium",
        actionable: false,
      });
    }

    return insights;
  }

  // Generate community recommendations
  private async generateCommunityRecommendations(
    userId: string,
    peerBenchmarks: PeerBenchmarks,
    communityTrends: CommunityTrends,
    communityPosts: CommunityPost[],
  ): Promise<CommunityRecommendation[]> {
    const recommendations: CommunityRecommendation[] = [];

    // Spending recommendations
    if (peerBenchmarks.spendingComparison.peerPercentile > 70) {
      recommendations.push({
        id: `rec-${userId}-reduce-spending`,
        type: "spending",
        title: "Reduce Spending to Community Average",
        description: "Your spending is above the community average. Consider reducing expenses.",
        reasoning: `You're in the top ${100 - peerBenchmarks.spendingComparison.peerPercentile.toFixed(1)}% of spenders`,
        expectedOutcome: "Lower spending and higher savings rate",
        implementationSteps: [
          "Review your top spending categories",
          "Identify non-essential expenses",
          "Set spending limits for high-cost categories",
          "Track progress monthly",
        ],
        difficulty: "medium",
        communitySupport: true,
      });
    }

    // Saving recommendations
    if (peerBenchmarks.savingsComparison.peerPercentile < 30) {
      recommendations.push({
        id: `rec-${userId}-increase-savings`,
        type: "saving",
        title: "Increase Savings Rate",
        description: "Your savings rate is below the community average. Focus on building savings.",
        reasoning: `You're in the bottom ${peerBenchmarks.savingsComparison.peerPercentile.toFixed(1)}% of savers`,
        expectedOutcome: "Higher savings rate and better financial security",
        implementationSteps: [
          "Set up automatic savings transfers",
          "Reduce monthly expenses",
          "Look for additional income sources",
          "Join community savings challenges",
        ],
        difficulty: "hard",
        communitySupport: true,
      });
    }

    // Budget recommendations
    if (peerBenchmarks.budgetComparison.budgetEfficiency < peerBenchmarks.budgetComparison.peerBudgetEfficiency) {
      recommendations.push({
        id: `rec-${userId}-optimize-budgets`,
        type: "budgeting",
        title: "Optimize Budget Management",
        description: "Your budget efficiency is below the community average. Improve budget utilization.",
        reasoning: "Community members are more efficient with their budgets",
        expectedOutcome: "Better budget utilization and financial control",
        implementationSteps: [
          "Review budget limits and actual spending",
          "Adjust budgets based on real usage",
          "Set up budget alerts",
          "Learn from community budget strategies",
        ],
        difficulty: "medium",
        communitySupport: true,
      });
    }

    return recommendations;
  }
}
