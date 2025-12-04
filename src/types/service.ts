/**
 * Service Type Definitions
 * 
 * Common types used across service facades and internal services
 */

/**
 * Generic service response wrapper
 */
export interface ServiceResponse<T> {
  success: boolean;
  data?: T;
  error?: ServiceError;
}

/**
 * Service error structure
 */
export interface ServiceError {
  code: string;
  message: string;
  details?: Record<string, unknown>;
  stack?: string;
}

/**
 * AI Service Types
 */
export interface AIChatContext {
  userId?: string;
  conversationId?: string;
  history?: AIChatMessage[];
  metadata?: Record<string, unknown>;
}

export interface AIChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp?: Date;
}

export interface AIChatResponse {
  message: string;
  confidence?: number;
  sources?: string[];
  metadata?: Record<string, unknown>;
}

export interface SpendingPatternAnalysis {
  timeframe: 'week' | 'month';
  totalSpending: number;
  categoryBreakdown: CategorySpending[];
  trends: SpendingTrend[];
  insights: string[];
}

export interface CategorySpending {
  category: string;
  amount: number;
  percentage: number;
  transactions: number;
}

export interface SpendingTrend {
  period: string;
  amount: number;
  change: number; // percentage change
}

export interface CoachingInsight {
  type: 'warning' | 'suggestion' | 'achievement';
  title: string;
  message: string;
  actionItems?: string[];
  priority: 'low' | 'medium' | 'high';
}

export interface FinancialCoachingInsights {
  insights: CoachingInsight[];
  summary: string;
  recommendations: string[];
}

export interface BillSplitCalculation {
  totalAmount: number;
  splitAmount: number;
  participantAmounts: Record<string, number>;
  tax?: number;
  tip?: number;
}

/**
 * Utility Service Types
 */
export interface ErrorLogContext {
  userId?: string;
  feature?: string;
  action?: string;
  metadata?: Record<string, unknown>;
}

export interface ShareContent {
  title: string;
  message: string;
  url?: string;
  image?: string;
}

export interface SocialShareData {
  platform: 'facebook' | 'twitter' | 'whatsapp' | 'email';
  content: ShareContent;
}

export interface BalanceBreakdown {
  primaryCurrency: string;
  homeCurrency: string;
  convertedTotal: number;
  breakdown: {
    local: {
      currency: string;
      income: number;
      expenses: number;
      net: number;
    };
    home: {
      currency: string;
      income: number;
      expenses: number;
      net: number;
      convertedToPrimary: number;
    };
    split: {
      currency: string;
      owed: number;
      owing: number;
      net: number;
    };
  };
}

export interface FraudDetectionParams {
  userId: string;
  transaction: TransactionData;
  userHistory?: TransactionData[];
}

export interface TransactionData {
  id: string;
  amount: number;
  currency: string;
  merchant?: string;
  category?: string;
  timestamp: Date;
  location?: {
    latitude: number;
    longitude: number;
  };
}

export interface FraudDetectionResult {
  isFraudulent: boolean;
  riskScore: number; // 0-100
  reasons: string[];
  confidence: number; // 0-1
}

/**
 * Form Validation Types
 */
export interface ValidationRule {
  required?: boolean;
  minLength?: number;
  maxLength?: number;
  min?: number;
  max?: number;
  pattern?: RegExp;
  custom?: (value: unknown) => string | null;
}

export interface FieldValidationResult {
  isValid: boolean;
  error?: string;
}

export interface ValidationResult {
  isValid: boolean;
  errors: Record<string, string>;
  firstError?: string;
}

/**
 * Cache Types
 */
export interface CacheEntry<T> {
  data: T;
  timestamp: number;
  ttl?: number;
}

export interface CacheStats {
  size: number;
  maxSize: number;
  keys: string[];
  hits?: number;
  misses?: number;
}

