/**
 * Settlement Types
 * 
 * Type definitions for settlement history and tracking.
 * 
 * @module types/settlement
 */

/**
 * Payment method for settlements
 */
export type PaymentMethod = 
  | 'cash'
  | 'bank_transfer'
  | 'venmo'
  | 'paypal'
  | 'zelle'
  | 'cashapp'
  | 'crypto'
  | 'other';

/**
 * Settlement status
 */
export type SettlementStatus = 
  | 'pending'          // Created but not yet confirmed
  | 'confirmed'        // Both parties confirmed
  | 'completed'        // Fully settled
  | 'disputed'         // Under dispute
  | 'cancelled';       // Cancelled by either party

/**
 * Settlement history entry
 * 
 * Tracks individual settlement transactions between users.
 * Provides audit trail for all money transfers.
 */
export interface SettlementHistory {
  id: string;
  
  // Parties involved
  fromUserId: string;              // User who paid
  fromUserName: string;
  toUserId: string;                // User who received
  toUserName: string;
  
  // Amount details
  amount: number;
  currency: string;
  exchangeRate?: number;           // If currency conversion involved
  convertedAmount?: number;        // Amount in recipient's currency
  
  // Related expenses
  relatedExpenses: string[];       // Expense IDs this settles
  partialSettlement: boolean;      // True if only partial settlement
  remainingBalance?: number;       // Balance after this settlement
  
  // Settlement details
  method: PaymentMethod;
  reference?: string;              // Transaction reference (e.g., Venmo ID)
  notes?: string;                  // Optional notes
  receipt?: string;                // Receipt/proof image URL
  
  // Timestamps
  settledAt: Date;                 // When settlement occurred
  createdAt: Date;                 // When record was created
  confirmedAt?: Date;              // When both parties confirmed
  
  // Status tracking
  status: SettlementStatus;
  confirmedByPayer: boolean;
  confirmedByReceiver: boolean;
  
  // Context
  groupId?: string;                // If part of a group settlement
  splitContext?: 'direct' | 'group' | 'rideshare';
  
  // Metadata
  metadata?: {
    location?: string;
    category?: string;
    tags?: string[];
    automated?: boolean;           // If settlement was auto-generated
  };
}

/**
 * Settlement summary for a user pair
 * 
 * Aggregates all settlements between two users.
 */
export interface SettlementSummary {
  userId: string;                  // The other user
  userName: string;
  
  // Totals
  totalSettled: number;            // Total amount settled
  totalExpenses: number;           // Total expenses between users
  remainingBalance: number;        // Current balance
  
  // Counts
  settlementCount: number;
  expenseCount: number;
  
  // Dates
  lastSettlement: Date | null;
  firstSettlement: Date | null;
  
  // Performance metrics
  averageSettlementTime: number;   // Days to settle on average
  onTimeSettlements: number;       // Settled within 7 days
  lateSettlements: number;         // Settled after 7 days
  
  // Methods used
  preferredMethod: PaymentMethod;
  methodsUsed: PaymentMethod[];
}

/**
 * Settlement analytics for a user
 * 
 * Provides insights into user's settlement behavior.
 */
export interface SettlementAnalytics {
  userId: string;
  
  // Overview
  totalSettlements: number;
  totalAmountSettled: number;
  currency: string;
  
  // Timeliness
  averageSettlementDays: number;
  onTimeRate: number;              // Percentage (0-100)
  fastestSettlement: number;       // Days
  slowestSettlement: number;       // Days
  
  // Breakdown by method
  byMethod: Record<PaymentMethod, {
    count: number;
    total: number;
    avgAmount: number;
  }>;
  
  // Breakdown by period
  byPeriod: {
    thisWeek: number;
    thisMonth: number;
    lastMonth: number;
    last3Months: number;
  };
  
  // Trends
  settlementTrend: 'improving' | 'stable' | 'declining';
  recentAverage: number;           // Last 30 days average
  historicalAverage: number;       // All-time average
  
  // Dates
  lastUpdated: Date;
}

/**
 * Settlement reminder
 * 
 * Automated reminders for pending settlements.
 */
export interface SettlementReminder {
  id: string;
  
  // Users involved
  fromUserId: string;
  toUserId: string;
  
  // Amount
  amount: number;
  currency: string;
  
  // Related data
  expenseIds: string[];
  dueDate: Date;
  
  // Reminder settings
  reminderType: 'gentle' | 'standard' | 'urgent';
  remindersSent: number;
  lastReminderSent?: Date;
  nextReminderAt: Date;
  
  // Status
  isActive: boolean;
  isDismissed: boolean;
  dismissedBy?: string;
  dismissedAt?: Date;
  
  createdAt: Date;
}

/**
 * Settlement plan
 * 
 * Suggested settlement plan for optimal balance resolution.
 */
export interface SettlementPlan {
  id: string;
  userId: string;
  
  // Recommended settlements
  settlements: Array<{
    toUserId: string;
    toUserName: string;
    amount: number;
    currency: string;
    priority: 'high' | 'medium' | 'low';
    reason: string;
    relatedExpenses: string[];
  }>;
  
  // Summary
  totalToSettle: number;
  numberOfSettlements: number;
  estimatedTime: string;           // e.g., "2 weeks"
  
  // Optimization
  optimizationStrategy: 'minimize_transactions' | 'minimize_amounts' | 'by_priority';
  
  createdAt: Date;
  expiresAt: Date;
}

