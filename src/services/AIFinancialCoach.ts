// AI API removed - using simple fallback responses
import { Expense, PersonalExpense, Budget, FinancialGoal, User, Balance } from "../types";

interface FinancialPattern {
  category: string;
  weeklyAverage: number;
  monthlyTrend: "increasing" | "decreasing" | "stable";
  budgetAlignment: number; // percentage of budget used
  riskLevel: "low" | "medium" | "high";
}

interface CoachingInsight {
  id: string;
  type: "warning" | "tip" | "achievement" | "opportunity";
  title: string;
  message: string;
  action?: {
    label: string;
    type: "navigate" | "modal" | "function";
    destination?: string;
    execute?: () => void;
  };
  priority: number; // 1-10, higher = more important
  bookReference?: string; // Which financial book principle this follows
}

export class AIFinancialCoach {
  private conversationHistory: Array<{ role: "user" | "assistant"; content: string }> = [];

  // Core pattern analysis inspired by "The Psychology of Money"
  analyzeSpendingPatterns(
    personalExpenses: PersonalExpense[],
    budgets: Budget[],
    timeframe: "week" | "month" = "month",
  ): FinancialPattern[] {
    const patterns: FinancialPattern[] = [];
    const categories = [...new Set(personalExpenses.map((e) => e.category))];

    categories.forEach((category) => {
      const categoryExpenses = personalExpenses.filter((e) => e.category === category && e.type === "expense");

      if (categoryExpenses.length === 0) return;

      const totalSpent = categoryExpenses.reduce((sum, e) => sum + (e.amount || 0), 0);
      const budget = budgets.find((b) => b.category === category);

      // Calculate weekly average
      const weeks = timeframe === "week" ? 1 : 4;
      const weeklyAverage = totalSpent / weeks;

      // Determine trend (simplified - would use historical data in production)
      const recentExpenses = categoryExpenses.slice(-5);
      const olderExpenses = categoryExpenses.slice(0, -5);
      const recentAvg = recentExpenses.reduce((sum, e) => sum + e.amount, 0) / recentExpenses.length;
      const olderAvg = olderExpenses.reduce((sum, e) => sum + e.amount, 0) / olderExpenses.length;

      let monthlyTrend: "increasing" | "decreasing" | "stable" = "stable";
      if (recentAvg > olderAvg * 1.1) monthlyTrend = "increasing";
      else if (recentAvg < olderAvg * 0.9) monthlyTrend = "decreasing";

      // Budget alignment
      const budgetAlignment = budget ? (totalSpent / budget.limit) * 100 : 0;

      // Risk assessment
      let riskLevel: "low" | "medium" | "high" = "low";
      if (budgetAlignment > 90) riskLevel = "high";
      else if (budgetAlignment > 70) riskLevel = "medium";

      patterns.push({
        category,
        weeklyAverage,
        monthlyTrend,
        budgetAlignment,
        riskLevel,
      });
    });

    return patterns;
  }

  // Generate coaching insights based on financial book principles
  generateCoachingInsights(
    personalExpenses: PersonalExpense[],
    budgets: Budget[],
    goals: FinancialGoal[],
    userBalance: Balance | null,
    currentUser: User | null,
  ): CoachingInsight[] {
    try {
      const insights: CoachingInsight[] = [];
      
      // Enhanced validation
      if (!personalExpenses || personalExpenses.length === 0) {
        insights.push({
          id: 'no-data',
          type: 'tip',
          title: 'Start Tracking Your Finances',
          message: 'Begin by adding your first income or expense to get personalized insights.',
          priority: 5,
          bookReference: 'The Psychology of Money - Start with small steps'
        });
        return insights;
      }

      const patterns = this.analyzeSpendingPatterns(personalExpenses, budgets);

      // "I Will Teach You to Be Rich" - Automated systems
      const totalIncome = personalExpenses.filter((e) => e.type === "income").reduce((sum, e) => sum + e.amount, 0);
      const totalExpenses = personalExpenses.filter((e) => e.type === "expense").reduce((sum, e) => sum + e.amount, 0);
      const savingsRate = totalIncome > 0 ? ((totalIncome - totalExpenses) / totalIncome) * 100 : 0;

    // Savings rate coaching (Ramit Sethi principle)
    if (savingsRate < 20) {
      insights.push({
        id: "savings_rate_low",
        type: "opportunity",
        title: "Boost Your Savings Rate",
        message: `You're saving ${savingsRate.toFixed(1)}% of income. Top performers save 20%+. Small increases compound dramatically over time.`,
        action: {
          label: "Create Savings Goal",
          type: "navigate",
          destination: "Personal",
        },
        priority: 8,
        bookReference: "I Will Teach You to Be Rich",
      });
    }

    // Budget overspending warnings (Total Money Makeover)
    patterns.forEach((pattern) => {
      if (pattern.riskLevel === "high") {
        insights.push({
          id: `budget_risk_${pattern.category}`,
          type: "warning",
          title: `${pattern.category} Budget Alert`,
          message: `You've used ${pattern.budgetAlignment.toFixed(0)}% of your ${pattern.category} budget. Consider pausing non-essential spending in this category.`,
          action: {
            label: "Review Budget",
            type: "navigate",
            destination: "Personal",
          },
          priority: 9,
          bookReference: "The Total Money Makeover",
        });
      }
    });

    // Psychology of Money - Behavior patterns
    const foodSpending = patterns.find((p) => p.category === "food" || p.category === "groceries");
    if (foodSpending && foodSpending.monthlyTrend === "increasing") {
      insights.push({
        id: "food_trend_concern",
        type: "tip",
        title: "Food Spending Creeping Up",
        message:
          "Food costs are rising month-over-month. Consider meal planning or cooking more at home - small changes create big savings.",
        action: {
          label: "Set Food Budget",
          type: "navigate",
          destination: "Personal",
        },
        priority: 6,
        bookReference: "The Psychology of Money",
      });
    }

    // Emergency fund check (Simple Path to Wealth)
    const emergencyGoal = goals.find((g) => g.title.toLowerCase().includes("emergency") || g.category === "emergency");

    if (!emergencyGoal && totalIncome > 0) {
      insights.push({
        id: "emergency_fund_missing",
        type: "opportunity",
        title: "Build Your Safety Net",
        message:
          "Every financial expert recommends 3-6 months of expenses saved. This is your foundation for wealth building.",
        action: {
          label: "Create Emergency Fund",
          type: "navigate",
          destination: "Personal",
        },
        priority: 10,
        bookReference: "The Simple Path to Wealth",
      });
    }

    // Positive reinforcement (Broke Millennial approach)
    if (savingsRate > 25) {
      insights.push({
        id: "savings_achievement",
        type: "achievement",
        title: "🎉 Savings Superstar!",
        message: `${savingsRate.toFixed(1)}% savings rate puts you in the top 10% of savers. You're building serious wealth!`,
        priority: 7,
        bookReference: "Broke Millennial",
      });
    }

    // Sort by priority (highest first)
    return insights.sort((a, b) => b.priority - a.priority);
    } catch (error) {
      console.error('Error generating coaching insights:', error);
      return [{
        id: 'error_fallback',
        type: 'tip',
        title: 'Keep Tracking Your Finances',
        message: 'Continue adding your expenses to get personalized insights!',
        priority: 1,
        bookReference: 'The Psychology of Money - Consistency is key'
      }];
    }
  }

  // Smart contextual coaching during user actions
  async provideContextualCoaching(
    action: "expense_added" | "budget_exceeded" | "goal_achieved" | "weekly_review",
    context: {
      personalExpenses: PersonalExpense[];
      budgets: Budget[];
      goals: FinancialGoal[];
      recentExpense?: PersonalExpense;
    },
  ): Promise<CoachingInsight | null> {
    const { personalExpenses, budgets, goals, recentExpense } = context;

    switch (action) {
      case "expense_added":
        if (!recentExpense) return null;

        // Check if this expense pushes budget over threshold
        const categoryBudget = budgets.find((b) => b.category === recentExpense.category);
        if (categoryBudget) {
          const categorySpending = personalExpenses
            .filter((e) => e.category === recentExpense.category && e.type === "expense")
            .reduce((sum, e) => sum + e.amount, 0);

          const usagePercentage = (categorySpending / categoryBudget.limit) * 100;

          if (usagePercentage > 80) {
            return {
              id: `budget_warning_${recentExpense.category}`,
              type: "warning",
              title: "Budget Alert",
              message: `This ${recentExpense.category} expense brings you to ${usagePercentage.toFixed(0)}% of your budget. Consider if this aligns with your goals.`,
              priority: 8,
              bookReference: "The Psychology of Money",
            };
          }
        }
        break;

      case "weekly_review":
        // Provide weekly insights
        const weeklyInsights = this.generateCoachingInsights(personalExpenses, budgets, goals, null, null);
        return weeklyInsights.length > 0 ? weeklyInsights[0] : null;
    }

    return null;
  }

  // Natural language financial chat with book-based wisdom
  async chat(
    userMessage: string,
    context: {
      personalExpenses: PersonalExpense[];
      budgets: Budget[];
      goals: FinancialGoal[];
      userBalance: Balance | null;
      currentUser: User | null;
    },
  ): Promise<{ message: string; insights: CoachingInsight[] }> {
    try {
      const insights = this.generateCoachingInsights(
        context.personalExpenses,
        context.budgets,
        context.goals,
        context.userBalance,
        context.currentUser,
      );

      // AI API removed - using simple fallback responses
      const lowerMessage = userMessage.toLowerCase();
      let content = "I'm here to help you build better financial habits! 💰";

      if (lowerMessage.includes("budget") || lowerMessage.includes("spending")) {
        content =
          "Focus on creating automated systems for your finances. Set up recurring transfers and track your spending patterns. 📊";
      } else if (lowerMessage.includes("goal") || lowerMessage.includes("save")) {
        content =
          "Remember: consistency beats perfection. Small, regular contributions to your goals will compound over time. 🎯";
      } else if (lowerMessage.includes("debt") || lowerMessage.includes("credit")) {
        content =
          "Prioritize paying off high-interest debt first. The 'debt snowball' method can help build momentum. 💳";
      } else if (lowerMessage.includes("invest") || lowerMessage.includes("wealth")) {
        content = "Start simple with index funds. Time in the market beats timing the market. 📈";
      } else if (lowerMessage.includes("emergency") || lowerMessage.includes("safety")) {
        content =
          "Build an emergency fund of 3-6 months of expenses. This gives you peace of mind and financial security. 🛡️";
      }

      this.conversationHistory.push({ role: "user", content: userMessage }, { role: "assistant", content });

      return {
        message: content,
        insights: insights.slice(0, 3), // Return top 3 insights
      };
    } catch (error) {
      console.error("AI Coach Error:", error);
      return {
        message: "I'm here to help you make smarter financial decisions! What would you like to know?",
        insights: this.generateCoachingInsights(
          context.personalExpenses,
          context.budgets,
          context.goals,
          context.userBalance,
          context.currentUser,
        ).slice(0, 2),
      };
    }
  }
}

export const aiFinancialCoach = new AIFinancialCoach();
