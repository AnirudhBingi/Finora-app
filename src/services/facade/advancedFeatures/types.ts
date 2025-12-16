/**
 * Shared types for Advanced Features services
 */

export type Unsubscribe = () => void;

export type TelemetrySnapshot = {
  session: {
    currentSessionId: string | null;
    lastScreen?: string | null;
  };
  eventBuffer: {
    queueSize: number;
  };
  intentCounts: Record<string, number>;
  llmFallbacks: number;
  guardrailTriggers: Record<string, number>;
};

export interface AIConfirmationRequest {
  id: string;
  type: string;
  payload?: Record<string, unknown>;
  title?: string;
  message?: string;
  preview?: {
    amount?: number;
    category?: string;
    description?: string;
    [key: string]: unknown;
  };
  reasoning?: string;
  confidence?: number;
  actions?: Array<{
    id: string;
    label: string;
    primary?: boolean;
    [key: string]: unknown;
  }>;
  onConfirm?: () => Promise<void> | void;
  onCancel?: () => void;
}

export interface BudgetUsage {
  budgetId: string;
  budget?: import('../../../types').Budget;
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
    personalExpenses: unknown[];
    splitExpenses: unknown[];
    settlements: unknown[];
  };
}

export interface GoalProgress {
  goalId: string;
  goal: import('../../../types').FinancialGoal;
  totalSaved: number;
  remainingAmount: number;
  progressPercentage: number;
  monthlyContribution?: number;
  nextContributionDate?: Date;
  isCompleted: boolean;
  monthsToCompletion?: number;
  personalContributions: number;
  splitRefunds: number;
  settlementReceived: number;
}

export interface FinancialOverview {
  mode: 'local' | 'home';
  healthScore: {
    overall: number;
    spending: number;
    savings: number;
    budgeting: number;
    trends: {
      spendingTrend: 'improving' | 'stable' | 'declining';
      savingsTrend: 'improving' | 'stable' | 'declining';
      budgetAdherence: 'excellent' | 'good' | 'needs_work';
    };
  };
  insights: Array<{
    id: string;
    type: 'tip' | 'warning' | 'achievement';
    title: string;
    description: string;
    actionable?: boolean;
    recommendation?: string;
  }>;
  monthlyComparison: {
    current: { income: number; expenses: number };
    previous: { income: number; expenses: number };
    changes: { income: number; expenses: number };
  };
  topCategories: Array<{
    category: string;
    amount: number;
    percentage: number;
    transactions: number;
  }>;
  cashFlow: {
    inflow: number;
    outflow: number;
    net: number;
    trend: 'positive' | 'negative' | 'stable';
  };
}

export interface EnhancedAIAction {
  id: string;
  label: string;
  icon?: string;
  action: 'confirm' | 'update' | 'dismiss' | string;
  requiresConfirmation?: boolean;
  onPress?: () => void;
}

export interface EnhancedAIResponse {
  message: string;
  visualType?: 'metric' | 'chart' | 'action' | 'insight' | string;
  visualData?: Record<string, unknown>;
  requiresConfirmation?: boolean;
  confirmationType?: string;
  confirmationData?: Record<string, unknown>;
  actions?: EnhancedAIAction[];
  confidence?: number;
  category?: string;
  reasoning?: string;
  suggestions?: string[];
}

export interface EnhancedAIChatOptions {
  context?: unknown;
  tone?: 'casual' | 'formal';
  allowActions?: boolean;
}

export interface ConversationMessage {
  id: string;
  author: 'user' | 'ai';
  content: string;
  timestamp: Date;
  metadata?: Record<string, unknown>;
}

export interface ReceiptItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  category?: string;
  selected?: boolean;
  splitWith?: string[];
  confidence?: number;
  isUserEdited?: boolean;
}

export interface ReceiptData {
  id?: string;
  merchant: string;
  date: string;
  total: number;
  subtotal?: number;
  tax?: number;
  tip?: number;
  items?: ReceiptItem[];
  paymentMethod?: string;
  category?: string;
  confidence?: number;
  needsUserReview?: boolean;
  validationIssues?: Array<{ type: 'error' | 'warning' | 'info'; field: string; message: string }> | string[];
  rawData?: UniversalReceiptData;
  parsingStrategy?: string;
  ocrProvider?: string;
  validationConfidence?: number;
  quotaRemaining?: number;
  usedOCR?: boolean;
  qualityScore?: { overall: number };
  processingTime?: number;
}

export interface UniversalReceiptField<T> {
  value: T;
  confidence?: number;
  suggestions?: T[];
  isUserEdited?: boolean;
}

export interface UniversalReceiptItem {
  id: string;
  name: UniversalReceiptField<string>;
  quantity: UniversalReceiptField<number>;
  unitPrice: UniversalReceiptField<number>;
  totalPrice: UniversalReceiptField<number>;
  category: UniversalReceiptField<string>;
  lineConfidence?: number;
  isUserEdited?: boolean;
}

export interface UniversalReceiptData {
  merchant: UniversalReceiptField<string>;
  date: UniversalReceiptField<Date>;
  total: UniversalReceiptField<number>;
  subtotal: UniversalReceiptField<number>;
  tax: UniversalReceiptField<number>;
  tip: UniversalReceiptField<number>;
  items: UniversalReceiptItem[];
  metadata?: Record<string, unknown>;
}

export interface AnalysisOptions {
  userId?: string;
  offline?: boolean;
  skipLLM?: boolean;
  skipValidation?: boolean;
}

export interface ValidationResult {
  isValid: boolean;
  errors: string[];
  firstError?: string;
  error?: string;
}

