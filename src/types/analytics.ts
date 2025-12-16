/**
 * Analytics and Financial Insights Types
 * Used for advanced analytics, predictions, and insights
 */

// User-friendly name: "Unusual Spending" or "Spending Alert"
export interface UnusualSpending {
  id: string;
  type: 'spending' | 'category' | 'timing' | 'amount';
  amount: number;
  expected: number;
  deviation: number;
  zScore?: number; // Internal technical metric
  explanation: string; // User-friendly explanation
  date: Date;
  category?: string;
  severity: 'low' | 'medium' | 'high';
  actionable: boolean;
  recommendation?: string;
  // User-friendly display names
  displayTitle?: string; // e.g., "Unusual Spending Detected"
  displayType?: string; // e.g., "High Spending" instead of "spending"
}

// Alias for backward compatibility (can remove later)
export type Anomaly = UnusualSpending;

// User-friendly name: "Spending Habits" or "Spending Patterns"
export interface SpendingHabit {
  id: string;
  type: 'day-of-week' | 'time-of-day' | 'category' | 'amount' | 'frequency';
  pattern: Record<string, number>;
  insight: string; // User-friendly insight
  confidence: number;
  trend?: 'increasing' | 'decreasing' | 'stable';
  actionable: boolean;
  recommendation?: string;
  // User-friendly display names
  displayTitle?: string; // e.g., "Weekend Spending" instead of "day-of-week"
  displayType?: string; // e.g., "Habit" instead of "pattern"
}

// Alias for backward compatibility
export type SpendingPattern = SpendingHabit;

export interface UnifiedHealthScore {
  overall: number; // 0-100
  rating: 'Poor' | 'Fair' | 'Good' | 'Excellent';
  components: {
    personalFinance: number; // 0-100
    billchop: number; // 0-100
    goals: number; // 0-100
    savings: number; // 0-100
  };
  trend: 'improving' | 'declining' | 'stable';
  trendPercentage: number;
  factors: {
    strengths: string[];
    risks: string[];
    opportunities: string[];
  };
  lastUpdated: Date;
}

export interface Forecast {
  id: string;
  period: string; // 'next-week' | 'next-month' | 'next-quarter'
  predicted: number;
  confidence: {
    lower: number;
    upper: number;
    level: number; // 0-100
  };
  accuracy?: number; // Historical accuracy if available
  seasonal?: boolean;
  method: 'exponential-smoothing' | 'linear' | 'average';
  basedOn: {
    dataPoints: number;
    period: string;
  };
  trend?: {
    slope: number;
    direction: 'increasing' | 'decreasing' | 'stable';
    strength: number; // 0-1
  };
}

export interface Scenario {
  id: string;
  name: string;
  description: string;
  changes: {
    income?: number; // Percentage change
    expenses?: Record<string, number>; // Category -> percentage change
    billchop?: number; // Percentage change
    savings?: number; // Percentage change
  };
  impact: {
    healthScore: number;
    healthScoreChange: number;
    goals: Array<{
      goalId: string;
      currentCompletionDate: Date;
      newCompletionDate: Date;
      changeInMonths: number;
    }>;
    savings: number;
    savingsChange: number;
    cashFlow: number;
    cashFlowChange: number;
  };
  confidence: number; // 0-100
}

export interface BillchopAnalytics {
  groupSpending: {
    groupId: string;
    groupName: string;
    totalSpent: number;
    userShare: number;
    averageExpense: number;
    expenseCount: number;
    categoryBreakdown: Record<string, number>;
    trend: 'increasing' | 'decreasing' | 'stable';
    trendPercentage: number;
  }[];
  paymentBehavior: {
    userId: string;
    userName: string;
    averageDaysToSettle: number;
    onTimePercentage: number;
    reliabilityScore: number; // 0-100
    paymentPattern: 'early' | 'on-time' | 'late';
  }[];
  settlementOptimization: {
    recommendedSettlements: Array<{
      fromUserId: string;
      toUserId: string;
      amount: number;
      priority: 'high' | 'medium' | 'low';
      reason: string;
    }>;
    cashFlowImpact: number;
    debtReductionTimeline: Date;
    totalTransactions: number;
  };
  groupHealth: {
    groupId: string;
    groupName: string;
    healthScore: number; // 0-100
    activeMembers: number;
    averageSettlementTime: number;
    financialStability: 'stable' | 'moderate' | 'unstable';
  }[];
}

export interface CashFlowNode {
  id: string;
  label: string;
  value: number;
  type: 'source' | 'category' | 'goal' | 'savings';
  currency?: string;
}

export interface CashFlowLink {
  source: string;
  target: string;
  value: number;
  percentage: number;
}

export interface SankeyCashFlowData {
  nodes: CashFlowNode[];
  links: CashFlowLink[];
  totalIncome: number;
  totalExpenses: number;
  totalSavings: number;
  currency: string;
}

export interface PatternInsight {
  id: string;
  title: string;
  description: string;
  type: 'day-of-week' | 'time-of-day' | 'category' | 'amount' | 'frequency';
  data: Record<string, number>;
  visualization: 'bar' | 'line' | 'pie' | 'heatmap';
  actionable: boolean;
  recommendation?: string;
  priority: 'high' | 'medium' | 'low';
}

export interface HealthScoreComponent {
  name: string;
  score: number;
  weight: number;
  trend: 'improving' | 'declining' | 'stable';
  factors: string[];
}

