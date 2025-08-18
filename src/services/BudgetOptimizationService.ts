import { Budget, FinancialGoal, PersonalExpense } from "../types";
import { SpendingPatternAnalyzer, SpendingPattern } from "./SpendingPatternAnalyzer";

export interface BudgetOptimization {
  id: string;
  userId: string;
  currentBudgets: Budget[];
  optimizedBudgets: Budget[];
  recommendations: BudgetRecommendation[];
  savingsOpportunities: SavingsOpportunity[];
  riskAssessment: RiskAssessment;
  createdAt: Date;
}

export interface BudgetRecommendation {
  id: string;
  type: "increase" | "decrease" | "create" | "consolidate" | "split";
  category: string;
  currentAmount?: number;
  recommendedAmount: number;
  reasoning: string;
  impact: "high" | "medium" | "low";
  confidence: number;
  expectedSavings?: number;
  implementationSteps: string[];
  priority: "immediate" | "short-term" | "long-term";
}

export interface SavingsOpportunity {
  id: string;
  category: string;
  currentSpending: number;
  potentialSavings: number;
  savingsPercentage: number;
  strategies: string[];
  difficulty: "easy" | "medium" | "hard";
  timeframe: "immediate" | "1-month" | "3-months" | "6-months";
}

export interface RiskAssessment {
  overallRisk: "low" | "medium" | "high";
  riskFactors: RiskFactor[];
  mitigationStrategies: string[];
  emergencyFundRecommendation: number;
}

export interface RiskFactor {
  factor: string;
  riskLevel: "low" | "medium" | "high";
  description: string;
  impact: string;
}

export class BudgetOptimizationService {
  private static instance: BudgetOptimizationService;
  private spendingAnalyzer: SpendingPatternAnalyzer;

  private constructor() {
    this.spendingAnalyzer = SpendingPatternAnalyzer.getInstance();
  }

  static getInstance(): BudgetOptimizationService {
    if (!BudgetOptimizationService.instance) {
      BudgetOptimizationService.instance = new BudgetOptimizationService();
    }
    return BudgetOptimizationService.instance;
  }

  // Main optimization method
  async optimizeBudgets(
    userId: string,
    budgets: Budget[],
    expenses: PersonalExpense[],
    goals: FinancialGoal[],
  ): Promise<BudgetOptimization> {
    try {
      console.log("🔄 Starting budget optimization for user:", userId);

      // Analyze spending patterns
      const monthlyPattern = this.spendingAnalyzer.analyzeMonthlyPatterns(userId, expenses, 6);
      const weeklyPattern = this.spendingAnalyzer.analyzeWeeklyPatterns(userId, expenses, 8);

      // Generate budget recommendations
      const recommendations = this.generateBudgetRecommendations(budgets, expenses, monthlyPattern, goals);

      // Identify savings opportunities
      const savingsOpportunities = this.identifySavingsOpportunities(expenses, monthlyPattern);

      // Assess financial risk
      const riskAssessment = this.assessFinancialRisk(budgets, expenses, goals, monthlyPattern);

      // Create optimized budgets
      const optimizedBudgets = this.createOptimizedBudgets(budgets, recommendations, monthlyPattern);

      const optimization: BudgetOptimization = {
        id: `optimization-${userId}-${Date.now()}`,
        userId,
        currentBudgets: budgets,
        optimizedBudgets,
        recommendations,
        savingsOpportunities,
        riskAssessment,
        createdAt: new Date(),
      };

      console.log("✅ Budget optimization completed successfully");
      return optimization;
    } catch (error) {
      console.error("❌ Error in budget optimization:", error);
      throw error;
    }
  }

  // Generate budget recommendations
  private generateBudgetRecommendations(
    budgets: Budget[],
    expenses: PersonalExpense[],
    spendingPattern: SpendingPattern,
    goals: FinancialGoal[],
  ): BudgetRecommendation[] {
    const recommendations: BudgetRecommendation[] = [];

    // Analyze current budget performance
    budgets.forEach((budget) => {
      const categoryExpenses = expenses.filter((exp) => exp.category === budget.category && exp.type === "expense");

      const actualSpending = categoryExpenses.reduce((sum, exp) => sum + exp.amount, 0);
      const utilizationRate = (actualSpending / budget.limit) * 100;

      if (utilizationRate > 90) {
        // Budget is too tight
        recommendations.push({
          id: `rec-${budget.id}-increase`,
          type: "increase",
          category: budget.category,
          currentAmount: budget.limit,
          recommendedAmount: Math.round(budget.limit * 1.2), // 20% increase
          reasoning: `High utilization rate (${utilizationRate.toFixed(1)}%). Budget is too restrictive.`,
          impact: "high",
          confidence: 85,
          expectedSavings: 0,
          implementationSteps: [
            "Review recent expenses in this category",
            "Consider seasonal variations",
            "Adjust budget to realistic levels",
          ],
          priority: "immediate",
        });
      } else if (utilizationRate < 50 && actualSpending > 0) {
        // Budget is too loose
        recommendations.push({
          id: `rec-${budget.id}-decrease`,
          type: "decrease",
          category: budget.category,
          currentAmount: budget.limit,
          recommendedAmount: Math.round(actualSpending * 1.1), // 10% buffer
          reasoning: `Low utilization rate (${utilizationRate.toFixed(1)}%). Budget can be optimized.`,
          impact: "medium",
          confidence: 75,
          expectedSavings: budget.limit - actualSpending,
          implementationSteps: [
            "Reduce budget to actual spending + 10% buffer",
            "Reallocate savings to other categories",
            "Monitor for spending increases",
          ],
          priority: "short-term",
        });
      }
    });

    // Identify missing budgets for high-spending categories
    const highSpendingCategories = spendingPattern.topCategories.filter(
      (cat) => cat.percentage > 15 && !budgets.find((b) => b.category === cat.category),
    );

    highSpendingCategories.forEach((category) => {
      recommendations.push({
        id: `rec-create-${category.category}`,
        type: "create",
        category: category.category,
        recommendedAmount: Math.round(category.amount * 1.1), // 10% buffer
        reasoning: `High spending category (${category.percentage.toFixed(1)}% of total) without budget control.`,
        impact: "high",
        confidence: 90,
        expectedSavings: Math.round(category.amount * 0.1), // 10% potential savings
        implementationSteps: [
          "Create new budget for this category",
          "Set realistic spending limits",
          "Monitor spending patterns",
        ],
        priority: "immediate",
      });
    });

    // Consolidate similar categories
    const consolidationOpportunities = this.findConsolidationOpportunities(budgets, expenses);
    consolidationOpportunities.forEach((opp) => {
      recommendations.push({
        id: `rec-consolidate-${opp.categories.join("-")}`,
        type: "consolidate",
        category: opp.consolidatedCategory,
        recommendedAmount: opp.recommendedAmount,
        reasoning: `Consolidate ${opp.categories.join(", ")} into single budget for better management.`,
        impact: "medium",
        confidence: 70,
        expectedSavings: opp.potentialSavings,
        implementationSteps: [
          "Merge similar category budgets",
          "Adjust spending limits accordingly",
          "Update expense categorization",
        ],
        priority: "short-term",
      });
    });

    // Split oversized budgets
    const splitOpportunities = this.findSplitOpportunities(budgets, expenses);
    splitOpportunities.forEach((opp) => {
      recommendations.push({
        id: `rec-split-${opp.category}`,
        type: "split",
        category: opp.category,
        currentAmount: opp.currentAmount,
        recommendedAmount: opp.recommendedAmount,
        reasoning: `Large budget can be split into more manageable sub-categories.`,
        impact: "medium",
        confidence: 65,
        expectedSavings: 0,
        implementationSteps: [
          "Break down category into sub-categories",
          "Create separate budgets for each",
          "Monitor individual category performance",
        ],
        priority: "long-term",
      });
    });

    return recommendations.sort((a, b) => {
      // Sort by priority and impact
      const priorityOrder = { immediate: 3, "short-term": 2, "long-term": 1 };
      const impactOrder = { high: 3, medium: 2, low: 1 };

      if (priorityOrder[a.priority] !== priorityOrder[b.priority]) {
        return priorityOrder[b.priority] - priorityOrder[a.priority];
      }
      return impactOrder[b.impact] - impactOrder[a.impact];
    });
  }

  // Identify savings opportunities
  private identifySavingsOpportunities(
    expenses: PersonalExpense[],
    spendingPattern: SpendingPattern,
  ): SavingsOpportunity[] {
    const opportunities: SavingsOpportunity[] = [];

    // Analyze category spending for savings potential
    spendingPattern.topCategories.forEach((category) => {
      const categoryExpenses = expenses.filter((exp) => exp.category === category.category && exp.type === "expense");

      // Calculate potential savings based on spending patterns
      const averageExpense = category.amount / categoryExpenses.length;
      const potentialSavings = this.calculatePotentialSavings(categoryExpenses, averageExpense);

      if (potentialSavings > 0) {
        opportunities.push({
          id: `savings-${category.category}`,
          category: category.category,
          currentSpending: category.amount,
          potentialSavings,
          savingsPercentage: (potentialSavings / category.amount) * 100,
          strategies: this.generateSavingsStrategies(category.category, categoryExpenses),
          difficulty: this.assessSavingsDifficulty(category.category, potentialSavings),
          timeframe: this.assessSavingsTimeframe(category.category, potentialSavings),
        });
      }
    });

    return opportunities.sort((a, b) => b.potentialSavings - a.potentialSavings);
  }

  // Assess financial risk
  private assessFinancialRisk(
    budgets: Budget[],
    expenses: PersonalExpense[],
    goals: FinancialGoal[],
    spendingPattern: SpendingPattern,
  ): RiskAssessment {
    const riskFactors: RiskFactor[] = [];
    let overallRisk: "low" | "medium" | "high" = "low";

    // Budget overruns
    const overrunBudgets = budgets.filter((budget) => {
      const categoryExpenses = expenses.filter((exp) => exp.category === budget.category && exp.type === "expense");
      const actualSpending = categoryExpenses.reduce((sum, exp) => sum + exp.amount, 0);
      return actualSpending > budget.limit;
    });

    if (overrunBudgets.length > 0) {
      riskFactors.push({
        factor: "Budget Overruns",
        riskLevel: overrunBudgets.length > 2 ? "high" : "medium",
        description: `${overrunBudgets.length} budget(s) exceeded limits`,
        impact: "Reduced financial flexibility and potential debt accumulation",
      });
    }

    // High spending rate
    if (spendingPattern.totalSpent > spendingPattern.totalIncome * 0.8) {
      riskFactors.push({
        factor: "High Spending Rate",
        riskLevel: "high",
        description: `Spending ${((spendingPattern.totalSpent / spendingPattern.totalIncome) * 100).toFixed(1)}% of income`,
        impact: "Limited savings and emergency fund building",
      });
    }

    // Category concentration risk
    const topCategory = spendingPattern.topCategories[0];
    if (topCategory && topCategory.percentage > 50) {
      riskFactors.push({
        factor: "Category Concentration",
        riskLevel: "medium",
        description: `${topCategory.category} accounts for ${topCategory.percentage.toFixed(1)}% of spending`,
        impact: "Vulnerable to price increases in single category",
      });
    }

    // Emergency fund assessment
    const monthlyExpenses = spendingPattern.totalSpent / 6; // 6-month period
    const emergencyFundRecommendation = monthlyExpenses * 3; // 3 months of expenses

    // Determine overall risk
    const highRiskFactors = riskFactors.filter((f) => f.riskLevel === "high").length;
    const mediumRiskFactors = riskFactors.filter((f) => f.riskLevel === "medium").length;

    if (highRiskFactors > 0) overallRisk = "high";
    else if (mediumRiskFactors > 1) overallRisk = "medium";

    // Generate mitigation strategies
    const mitigationStrategies = this.generateMitigationStrategies(riskFactors, budgets, expenses);

    return {
      overallRisk,
      riskFactors,
      mitigationStrategies,
      emergencyFundRecommendation,
    };
  }

  // Create optimized budgets
  private createOptimizedBudgets(
    currentBudgets: Budget[],
    recommendations: BudgetRecommendation[],
    spendingPattern: SpendingPattern,
  ): Budget[] {
    const optimizedBudgets: Budget[] = [];

    // Apply recommendations to existing budgets
    currentBudgets.forEach((budget) => {
      const recommendation = recommendations.find((r) => r.type === "increase" || r.type === "decrease");

      if (recommendation) {
        optimizedBudgets.push({
          ...budget,
          limit: recommendation.recommendedAmount,
          alertThreshold: 80,
        });
      } else {
        optimizedBudgets.push(budget);
      }
    });

    // Add new budgets based on recommendations
    recommendations
      .filter((r) => r.type === "create")
      .forEach((rec) => {
        optimizedBudgets.push({
          id: `budget-${Date.now()}-${Math.random()}`,
          userId: currentBudgets[0]?.userId || "",
          category: rec.category,
          limit: rec.recommendedAmount,
          spent: 0,
          currency: "USD",
          period: "monthly",
          isHomeCountry: false,
          createdAt: new Date(),
          alertThreshold: 80,
          isActive: true,
        });
      });

    return optimizedBudgets;
  }

  // Helper methods
  private findConsolidationOpportunities(
    budgets: Budget[],
    expenses: PersonalExpense[],
  ): Array<{
    categories: string[];
    consolidatedCategory: string;
    recommendedAmount: number;
    potentialSavings: number;
  }> {
    const opportunities: Array<{
      categories: string[];
      consolidatedCategory: string;
      recommendedAmount: number;
      potentialSavings: number;
    }> = [];

    // Look for similar categories that could be consolidated
    const similarCategories = [
      ["food", "groceries", "dining"],
      ["transportation", "gas", "public_transit"],
      ["entertainment", "movies", "concerts", "hobbies"],
    ];

    similarCategories.forEach((categoryGroup) => {
      const existingBudgets = budgets.filter((b) => categoryGroup.includes(b.category));
      if (existingBudgets.length > 1) {
        const totalAmount = existingBudgets.reduce((sum, b) => sum + b.limit, 0);
        const consolidatedAmount = Math.round(totalAmount * 0.9); // 10% efficiency gain

        opportunities.push({
          categories: categoryGroup.filter((c) => budgets.find((b) => b.category === c)),
          consolidatedCategory: categoryGroup[0],
          recommendedAmount: consolidatedAmount,
          potentialSavings: totalAmount - consolidatedAmount,
        });
      }
    });

    return opportunities;
  }

  private findSplitOpportunities(
    budgets: Budget[],
    expenses: PersonalExpense[],
  ): Array<{
    category: string;
    currentAmount: number;
    recommendedAmount: number;
  }> {
    const opportunities: Array<{
      category: string;
      currentAmount: number;
      recommendedAmount: number;
    }> = [];

    // Look for large budgets that could be split
    budgets.forEach((budget) => {
      if (budget.limit > 1000) {
        // Large budget threshold
        const categoryExpenses = expenses.filter((exp) => exp.category === budget.category && exp.type === "expense");

        if (categoryExpenses.length > 10) {
          // Many transactions
          opportunities.push({
            category: budget.category,
            currentAmount: budget.limit,
            recommendedAmount: Math.round(budget.limit * 0.8), // 20% reduction
          });
        }
      }
    });

    return opportunities;
  }

  private calculatePotentialSavings(expenses: PersonalExpense[], averageExpense: number): number {
    // Identify expenses that are significantly above average
    const highExpenses = expenses.filter((exp) => exp.amount > averageExpense * 1.5);
    return highExpenses.reduce((sum, exp) => sum + (exp.amount - averageExpense), 0);
  }

  private generateSavingsStrategies(category: string, expenses: PersonalExpense[]): string[] {
    const strategies: string[] = [];

    switch (category) {
      case "food":
        strategies.push(
          "Cook meals at home instead of eating out",
          "Use grocery store loyalty programs",
          "Plan meals and buy ingredients in bulk",
          "Look for coupons and discounts",
        );
        break;
      case "transportation":
        strategies.push(
          "Use public transportation when possible",
          "Carpool with colleagues or friends",
          "Maintain your vehicle for better fuel efficiency",
          "Consider walking or biking for short trips",
        );
        break;
      case "entertainment":
        strategies.push(
          "Look for free community events",
          "Use library resources for books and movies",
          "Find student discounts for activities",
          "Host game nights instead of going out",
        );
        break;
      default:
        strategies.push(
          "Review recurring subscriptions",
          "Look for alternative providers",
          "Negotiate better rates",
          "Consider DIY alternatives",
        );
    }

    return strategies;
  }

  private assessSavingsDifficulty(category: string, potentialSavings: number): "easy" | "medium" | "hard" {
    if (potentialSavings < 50) return "easy";
    if (potentialSavings < 200) return "medium";
    return "hard";
  }

  private assessSavingsTimeframe(
    category: string,
    potentialSavings: number,
  ): "immediate" | "1-month" | "3-months" | "6-months" {
    if (potentialSavings < 50) return "immediate";
    if (potentialSavings < 200) return "1-month";
    if (potentialSavings < 500) return "3-months";
    return "6-months";
  }

  private generateMitigationStrategies(
    riskFactors: RiskFactor[],
    budgets: Budget[],
    expenses: PersonalExpense[],
  ): string[] {
    const strategies: string[] = [];

    riskFactors.forEach((factor) => {
      switch (factor.factor) {
        case "Budget Overruns":
          strategies.push(
            "Review and adjust budget limits based on actual spending",
            "Set up budget alerts at 80% and 90% utilization",
            "Create emergency fund for unexpected expenses",
          );
          break;
        case "High Spending Rate":
          strategies.push(
            "Implement 50/30/20 rule (50% needs, 30% wants, 20% savings)",
            "Track all expenses for 30 days to identify spending patterns",
            "Set up automatic savings transfers",
          );
          break;
        case "Category Concentration":
          strategies.push(
            "Diversify spending across multiple categories",
            "Set category spending limits",
            "Look for alternatives in high-spending categories",
          );
          break;
      }
    });

    return [...new Set(strategies)]; // Remove duplicates
  }
}
