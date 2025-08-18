import { FinancialGoal, PersonalExpense, Budget } from "../types";
import { SpendingPatternAnalyzer, SpendingPattern } from "./SpendingPatternAnalyzer";

export interface GoalProgress {
  id: string;
  goalId: string;
  userId: string;
  currentAmount: number;
  targetAmount: number;
  progressPercentage: number;
  daysRemaining: number;
  projectedCompletionDate: Date | null;
  onTrack: boolean;
  milestones: GoalMilestone[];
  recommendations: GoalRecommendation[];
  riskFactors: GoalRiskFactor[];
  createdAt: Date;
}

export interface GoalMilestone {
  id: string;
  title: string;
  targetAmount: number;
  achieved: boolean;
  achievedDate?: Date;
  reward?: string;
  motivation: string;
}

export interface GoalRecommendation {
  id: string;
  type: "savings" | "timeline" | "budget" | "income";
  title: string;
  description: string;
  impact: "high" | "medium" | "low";
  implementationSteps: string[];
  expectedOutcome: string;
  difficulty: "easy" | "medium" | "hard";
}

export interface GoalRiskFactor {
  factor: string;
  riskLevel: "low" | "medium" | "high";
  description: string;
  impact: string;
  mitigationStrategy: string;
}

export interface GoalAchievementPrediction {
  goalId: string;
  predictedCompletionDate: Date;
  confidence: number;
  factors: string[];
  recommendations: string[];
}

export class GoalAchievementTracker {
  private static instance: GoalAchievementTracker;
  private spendingAnalyzer: SpendingPatternAnalyzer;

  private constructor() {
    this.spendingAnalyzer = SpendingPatternAnalyzer.getInstance();
  }

  static getInstance(): GoalAchievementTracker {
    if (!GoalAchievementTracker.instance) {
      GoalAchievementTracker.instance = new GoalAchievementTracker();
    }
    return GoalAchievementTracker.instance;
  }

  // Track goal progress with enhanced analytics
  async trackGoalProgress(goal: FinancialGoal, expenses: PersonalExpense[], budgets: Budget[]): Promise<GoalProgress> {
    try {
      console.log("🔄 Tracking goal progress for:", goal.title);

      // Calculate current progress
      const progressPercentage = (goal.currentAmount / goal.targetAmount) * 100;
      const daysRemaining = this.calculateDaysRemaining(goal.targetDate);

      // Generate milestones
      const milestones = this.generateMilestones(goal);

      // Generate recommendations
      const recommendations = this.generateGoalRecommendations(goal, expenses, budgets);

      // Assess risks
      const riskFactors = this.assessGoalRisks(goal, expenses, budgets);

      // Project completion date
      const projectedCompletionDate = this.projectCompletionDate(goal, expenses);
      const onTrack = this.assessOnTrackStatus(goal, projectedCompletionDate);

      const progress: GoalProgress = {
        id: `progress-${goal.id}-${Date.now()}`,
        goalId: goal.id,
        userId: goal.userId,
        currentAmount: goal.currentAmount,
        targetAmount: goal.targetAmount,
        progressPercentage,
        daysRemaining,
        projectedCompletionDate,
        onTrack,
        milestones,
        recommendations,
        riskFactors,
        createdAt: new Date(),
      };

      console.log("✅ Goal progress tracking completed");
      return progress;
    } catch (error) {
      console.error("❌ Error tracking goal progress:", error);
      throw error;
    }
  }

  // Predict goal achievement
  async predictGoalAchievement(
    goal: FinancialGoal,
    expenses: PersonalExpense[],
    budgets: Budget[],
  ): Promise<GoalAchievementPrediction> {
    try {
      console.log("🔮 Predicting goal achievement for:", goal.title);

      // Analyze spending patterns
      const monthlyPattern = this.spendingAnalyzer.analyzeMonthlyPatterns(goal.userId, expenses, 6);

      // Calculate savings rate
      const savingsRate = this.calculateSavingsRate(monthlyPattern);

      // Project completion based on current savings rate
      const projectedCompletionDate = this.projectCompletionDate(goal, expenses);

      // Assess confidence level
      const confidence = this.calculatePredictionConfidence(goal, expenses, savingsRate);

      // Identify factors affecting achievement
      const factors = this.identifyAchievementFactors(goal, expenses, budgets);

      // Generate recommendations
      const recommendations = this.generateAchievementRecommendations(goal, expenses, budgets, savingsRate);

      const prediction: GoalAchievementPrediction = {
        goalId: goal.id,
        predictedCompletionDate: projectedCompletionDate || new Date(),
        confidence,
        factors,
        recommendations,
      };

      console.log("✅ Goal achievement prediction completed");
      return prediction;
    } catch (error) {
      console.error("❌ Error predicting goal achievement:", error);
      throw error;
    }
  }

  // Generate smart milestones
  private generateMilestones(goal: FinancialGoal): GoalMilestone[] {
    const milestones: GoalMilestone[] = [];
    const totalAmount = goal.targetAmount;

    // Generate percentage-based milestones
    const milestonePercentages = [25, 50, 75, 90];

    milestonePercentages.forEach((percentage) => {
      const milestoneAmount = (totalAmount * percentage) / 100;

      milestones.push({
        id: `milestone-${goal.id}-${percentage}`,
        title: `${percentage}% Complete`,
        targetAmount: milestoneAmount,
        achieved: goal.currentAmount >= milestoneAmount,
        achievedDate: goal.currentAmount >= milestoneAmount ? new Date() : undefined,
        reward: this.generateMilestoneReward(percentage),
        motivation: this.generateMilestoneMotivation(percentage, goal.title),
      });
    });

    // Add custom milestones based on goal type
    if (goal.title.toLowerCase().includes("emergency")) {
      milestones.push({
        id: `milestone-${goal.id}-emergency`,
        title: "Emergency Fund Established",
        targetAmount: totalAmount * 0.5,
        achieved: goal.currentAmount >= totalAmount * 0.5,
        achievedDate: goal.currentAmount >= totalAmount * 0.5 ? new Date() : undefined,
        reward: "Peace of mind and financial security",
        motivation: "You're halfway to financial safety!",
      });
    }

    if (goal.title.toLowerCase().includes("vacation") || goal.title.toLowerCase().includes("trip")) {
      milestones.push({
        id: `milestone-${goal.id}-planning`,
        title: "Planning Phase Complete",
        targetAmount: totalAmount * 0.3,
        achieved: goal.currentAmount >= totalAmount * 0.3,
        achievedDate: goal.currentAmount >= totalAmount * 0.3 ? new Date() : undefined,
        reward: "Start planning your dream trip!",
        motivation: "You can now start researching destinations and activities",
      });
    }

    return milestones;
  }

  // Generate goal recommendations
  private generateGoalRecommendations(
    goal: FinancialGoal,
    expenses: PersonalExpense[],
    budgets: Budget[],
  ): GoalRecommendation[] {
    const recommendations: GoalRecommendation[] = [];

    // Analyze current savings rate
    const monthlyExpenses =
      expenses.filter((exp) => exp.type === "expense").reduce((sum, exp) => sum + exp.amount, 0) / 6; // 6-month average

    const monthlyIncome = expenses.filter((exp) => exp.type === "income").reduce((sum, exp) => sum + exp.amount, 0) / 6;

    const currentSavings = monthlyIncome - monthlyExpenses;
    const requiredMonthlySavings = this.calculateRequiredMonthlySavings(goal);

    // Savings recommendations
    if (currentSavings < requiredMonthlySavings) {
      const shortfall = requiredMonthlySavings - currentSavings;

      recommendations.push({
        id: `rec-${goal.id}-savings`,
        type: "savings",
        title: "Increase Monthly Savings",
        description: `You need to save $${shortfall.toFixed(2)} more per month to reach your goal on time.`,
        impact: "high",
        implementationSteps: [
          "Review your monthly expenses for non-essential items",
          "Set up automatic transfers to your goal account",
          "Consider a side hustle or part-time job",
          "Look for ways to reduce recurring expenses",
        ],
        expectedOutcome: `Reach your goal of $${goal.targetAmount} on schedule`,
        difficulty: currentSavings > 0 ? "medium" : "hard",
      });
    }

    // Timeline recommendations
    if (goal.currentAmount < goal.targetAmount * 0.25) {
      recommendations.push({
        id: `rec-${goal.id}-timeline`,
        type: "timeline",
        title: "Consider Extending Timeline",
        description: "You're behind schedule. Consider extending your target date for more realistic savings.",
        impact: "medium",
        implementationSteps: [
          "Calculate a new realistic target date",
          "Adjust your monthly savings target",
          "Update your goal timeline",
          "Set intermediate milestones",
        ],
        expectedOutcome: "More achievable goal timeline with less stress",
        difficulty: "easy",
      });
    }

    // Budget recommendations
    const relevantBudgets = budgets.filter((b) => this.isBudgetRelevantToGoal(b, goal));

    if (relevantBudgets.length > 0) {
      recommendations.push({
        id: `rec-${goal.id}-budget`,
        type: "budget",
        title: "Optimize Related Budgets",
        description: "Adjust budgets in categories related to your goal for better savings.",
        impact: "medium",
        implementationSteps: [
          "Review budgets in related categories",
          "Reduce non-essential spending",
          "Reallocate savings to your goal",
          "Monitor progress monthly",
        ],
        expectedOutcome: "Faster progress toward your goal",
        difficulty: "medium",
      });
    }

    // Income recommendations
    if (currentSavings < requiredMonthlySavings * 0.5) {
      recommendations.push({
        id: `rec-${goal.id}-income`,
        type: "income",
        title: "Increase Income Sources",
        description: "Consider additional income sources to accelerate your goal achievement.",
        impact: "high",
        implementationSteps: [
          "Look for freelance opportunities",
          "Consider a part-time job",
          "Sell unused items",
          "Negotiate salary increases",
        ],
        expectedOutcome: "Significantly faster goal achievement",
        difficulty: "hard",
      });
    }

    return recommendations.sort((a, b) => {
      const impactOrder = { high: 3, medium: 2, low: 1 };
      return impactOrder[b.impact] - impactOrder[a.impact];
    });
  }

  // Assess goal risks
  private assessGoalRisks(goal: FinancialGoal, expenses: PersonalExpense[], budgets: Budget[]): GoalRiskFactor[] {
    const riskFactors: GoalRiskFactor[] = [];

    // Timeline risk
    const daysRemaining = this.calculateDaysRemaining(goal.targetDate);
    const requiredMonthlySavings = this.calculateRequiredMonthlySavings(goal);
    const currentSavings = this.calculateCurrentMonthlySavings(expenses);

    if (currentSavings < requiredMonthlySavings * 0.7) {
      riskFactors.push({
        factor: "Insufficient Savings Rate",
        riskLevel: "high",
        description: `Current monthly savings ($${currentSavings.toFixed(2)}) is below required rate ($${requiredMonthlySavings.toFixed(2)})`,
        impact: "Goal may not be achieved on time",
        mitigationStrategy: "Increase monthly savings or extend timeline",
      });
    }

    // Income volatility risk
    const incomeVolatility = this.calculateIncomeVolatility(expenses);
    if (incomeVolatility > 0.3) {
      riskFactors.push({
        factor: "Income Volatility",
        riskLevel: "medium",
        description: `Income varies by ${(incomeVolatility * 100).toFixed(1)}% month over month`,
        impact: "Unpredictable savings ability",
        mitigationStrategy: "Build emergency fund and diversify income sources",
      });
    }

    // Expense risk
    const expenseTrend = this.calculateExpenseTrend(expenses);
    if (expenseTrend > 0.1) {
      riskFactors.push({
        factor: "Rising Expenses",
        riskLevel: "medium",
        description: `Monthly expenses increasing by ${(expenseTrend * 100).toFixed(1)}%`,
        impact: "Reduced savings capacity",
        mitigationStrategy: "Review and reduce non-essential expenses",
      });
    }

    // Goal priority risk
    if (goal.priority === "low") {
      riskFactors.push({
        factor: "Low Priority Goal",
        riskLevel: "medium",
        description: "Goal marked as low priority, may be deprioritized",
        impact: "Goal achievement may be delayed or abandoned",
        mitigationStrategy: "Reassess goal importance and consider increasing priority",
      });
    }

    return riskFactors;
  }

  // Project completion date
  private projectCompletionDate(goal: FinancialGoal, expenses: PersonalExpense[]): Date | null {
    const currentSavings = this.calculateCurrentMonthlySavings(expenses);
    const remainingAmount = goal.targetAmount - goal.currentAmount;

    if (currentSavings <= 0) return null;

    const monthsToComplete = remainingAmount / currentSavings;
    const projectedDate = new Date();
    projectedDate.setMonth(projectedDate.getMonth() + Math.ceil(monthsToComplete));

    return projectedDate;
  }

  // Assess if goal is on track
  private assessOnTrackStatus(goal: FinancialGoal, projectedDate: Date | null): boolean {
    if (!projectedDate) return false;

    const targetDate = new Date(goal.targetDate);
    return projectedDate <= targetDate;
  }

  // Calculate required monthly savings
  private calculateRequiredMonthlySavings(goal: FinancialGoal): number {
    const remainingAmount = goal.targetAmount - goal.currentAmount;
    const daysRemaining = this.calculateDaysRemaining(goal.targetDate);
    const monthsRemaining = daysRemaining / 30;

    return remainingAmount / monthsRemaining;
  }

  // Calculate current monthly savings
  private calculateCurrentMonthlySavings(expenses: PersonalExpense[]): number {
    const monthlyIncome = expenses.filter((exp) => exp.type === "income").reduce((sum, exp) => sum + exp.amount, 0) / 6;

    const monthlyExpenses =
      expenses.filter((exp) => exp.type === "expense").reduce((sum, exp) => sum + exp.amount, 0) / 6;

    return monthlyIncome - monthlyExpenses;
  }

  // Calculate income volatility
  private calculateIncomeVolatility(expenses: PersonalExpense[]): number {
    const monthlyIncomes = this.getMonthlyIncomes(expenses);
    if (monthlyIncomes.length < 2) return 0;

    const mean = monthlyIncomes.reduce((sum, income) => sum + income, 0) / monthlyIncomes.length;
    const variance =
      monthlyIncomes.reduce((sum, income) => sum + Math.pow(income - mean, 2), 0) / monthlyIncomes.length;
    const standardDeviation = Math.sqrt(variance);

    return standardDeviation / mean;
  }

  // Calculate expense trend
  private calculateExpenseTrend(expenses: PersonalExpense[]): number {
    const monthlyExpenses = this.getMonthlyExpenses(expenses);
    if (monthlyExpenses.length < 2) return 0;

    // Simple linear regression slope
    const n = monthlyExpenses.length;
    const sumX = monthlyExpenses.reduce((sum, _, index) => sum + index, 0);
    const sumY = monthlyExpenses.reduce((sum, expense) => sum + expense, 0);
    const sumXY = monthlyExpenses.reduce((sum, expense, index) => sum + index * expense, 0);
    const sumX2 = monthlyExpenses.reduce((sum, _, index) => sum + index * index, 0);

    const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
    const firstExpense = monthlyExpenses[0];

    return slope / firstExpense; // Normalized trend
  }

  // Helper methods
  private calculateDaysRemaining(targetDate: string): number {
    const target = new Date(targetDate);
    const now = new Date();
    const diffTime = target.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return Math.max(0, diffDays);
  }

  private generateMilestoneReward(percentage: number): string {
    switch (percentage) {
      case 25:
        return "Quarter milestone achieved!";
      case 50:
        return "Halfway there! You're doing great!";
      case 75:
        return "Almost there! Final push!";
      case 90:
        return "So close! Don't give up now!";
      default:
        return "Great progress!";
    }
  }

  private generateMilestoneMotivation(percentage: number, goalTitle: string): string {
    switch (percentage) {
      case 25:
        return `You've made a solid start toward ${goalTitle}. Keep the momentum going!`;
      case 50:
        return `Halfway to ${goalTitle}! You're proving you can do this!`;
      case 75:
        return `${goalTitle} is within reach! Stay focused on the finish line!`;
      case 90:
        return `You're almost at ${goalTitle}! The final stretch is always the hardest but most rewarding!`;
      default:
        return `Every step toward ${goalTitle} is progress worth celebrating!`;
    }
  }

  private isBudgetRelevantToGoal(budget: Budget, goal: FinancialGoal): boolean {
    // Check if budget category is relevant to the goal
    const goalKeywords = goal.title.toLowerCase().split(" ");
    const budgetCategory = budget.category.toLowerCase();

    return goalKeywords.some((keyword) => budgetCategory.includes(keyword));
  }

  private getMonthlyIncomes(expenses: PersonalExpense[]): number[] {
    const monthlyIncomes: Record<string, number> = {};

    expenses
      .filter((exp) => exp.type === "income")
      .forEach((exp) => {
        const monthKey = new Date(exp.date).toISOString().slice(0, 7); // YYYY-MM
        monthlyIncomes[monthKey] = (monthlyIncomes[monthKey] || 0) + exp.amount;
      });

    return Object.values(monthlyIncomes);
  }

  private getMonthlyExpenses(expenses: PersonalExpense[]): number[] {
    const monthlyExpenses: Record<string, number> = {};

    expenses
      .filter((exp) => exp.type === "expense")
      .forEach((exp) => {
        const monthKey = new Date(exp.date).toISOString().slice(0, 7); // YYYY-MM
        monthlyExpenses[monthKey] = (monthlyExpenses[monthKey] || 0) + exp.amount;
      });

    return Object.values(monthlyExpenses);
  }

  private calculatePredictionConfidence(goal: FinancialGoal, expenses: PersonalExpense[], savingsRate: number): number {
    let confidence = 70; // Base confidence

    // Factor in data quality
    const monthsOfData = Math.min(6, expenses.length / 10);
    confidence += monthsOfData * 5;

    // Factor in savings consistency
    const savingsVolatility = this.calculateSavingsVolatility(expenses);
    if (savingsVolatility < 0.2) confidence += 15;
    else if (savingsVolatility > 0.5) confidence -= 20;

    // Factor in goal progress
    const progressPercentage = (goal.currentAmount / goal.targetAmount) * 100;
    if (progressPercentage > 50) confidence += 10;
    else if (progressPercentage < 25) confidence -= 15;

    return Math.max(10, Math.min(95, confidence));
  }

  private calculateSavingsRate(spendingPattern: SpendingPattern): number {
    if (spendingPattern.totalIncome === 0) return 0;
    return (spendingPattern.totalIncome - spendingPattern.totalSpent) / spendingPattern.totalIncome;
  }

  private calculateSavingsVolatility(expenses: PersonalExpense[]): number {
    const monthlySavings = this.getMonthlySavings(expenses);
    if (monthlySavings.length < 2) return 0;

    const mean = monthlySavings.reduce((sum, savings) => sum + savings, 0) / monthlySavings.length;
    const variance =
      monthlySavings.reduce((sum, savings) => sum + Math.pow(savings - mean, 2), 0) / monthlySavings.length;
    const standardDeviation = Math.sqrt(variance);

    return mean !== 0 ? standardDeviation / Math.abs(mean) : 0;
  }

  private getMonthlySavings(expenses: PersonalExpense[]): number[] {
    const monthlyData: Record<string, { income: number; expenses: number }> = {};

    expenses.forEach((exp) => {
      const monthKey = new Date(exp.date).toISOString().slice(0, 7);
      if (!monthlyData[monthKey]) {
        monthlyData[monthKey] = { income: 0, expenses: 0 };
      }

      if (exp.type === "income") {
        monthlyData[monthKey].income += exp.amount;
      } else {
        monthlyData[monthKey].expenses += exp.amount;
      }
    });

    return Object.values(monthlyData).map((data) => data.income - data.expenses);
  }

  private identifyAchievementFactors(goal: FinancialGoal, expenses: PersonalExpense[], budgets: Budget[]): string[] {
    const factors: string[] = [];

    // Current progress
    const progressPercentage = (goal.currentAmount / goal.targetAmount) * 100;
    factors.push(`Current progress: ${progressPercentage.toFixed(1)}%`);

    // Savings rate
    const savingsRate = this.calculateSavingsRate(
      this.spendingAnalyzer.analyzeMonthlyPatterns(goal.userId, expenses, 6),
    );
    factors.push(`Monthly savings rate: ${(savingsRate * 100).toFixed(1)}%`);

    // Timeline
    const daysRemaining = this.calculateDaysRemaining(goal.targetDate);
    factors.push(`Days remaining: ${daysRemaining}`);

    // Budget alignment
    const relevantBudgets = budgets.filter((b) => this.isBudgetRelevantToGoal(b, goal));
    factors.push(`Relevant budgets: ${relevantBudgets.length}`);

    return factors;
  }

  private generateAchievementRecommendations(
    goal: FinancialGoal,
    expenses: PersonalExpense[],
    budgets: Budget[],
    savingsRate: number,
  ): string[] {
    const recommendations: string[] = [];

    if (savingsRate < 0.2) {
      recommendations.push("Focus on increasing your monthly savings rate");
    }

    if (goal.currentAmount < goal.targetAmount * 0.3) {
      recommendations.push("Consider setting smaller intermediate goals");
    }

    const daysRemaining = this.calculateDaysRemaining(goal.targetDate);
    if (daysRemaining < 90) {
      recommendations.push("Accelerate savings to meet your deadline");
    }

    return recommendations;
  }
}
