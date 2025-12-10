/**
 * Expense-related type definitions
 * 
 * @module types/expense
 */

export interface Expense {
  id: string;
  createdBy: string; // User ID who created the expense (for tracking/permissions)
  title: string;
  description?: string;
  amount: number;
  currency: string;
  category: string;
  paidBy: string; // User ID who paid
  splitBetween: string[]; // User IDs sharing the cost
  groupId?: string;
  date: Date;
  createdAt: Date;
  isDraft: boolean;
  receipt?: string; // Image URL
  // Split method properties
  splitMethod?: 'equal' | 'percentage' | 'custom';
  splitPercentages?: { [userId: string]: number };
  splitAmounts?: { [userId: string]: number };
  
  // Rideshare specific properties
  isRideShare?: boolean;
  rideDetails?: {
    type: 'fixed' | 'per_mile';
    distance: number;
    duration: number; // in minutes
    rate: number;
    startLocation?: { latitude: number; longitude: number };
    endLocation?: { latitude: number; longitude: number };
    rideType?: 'give_ride' | 'community_post' | 'split_ride';
    fromLocation?: string;
    toLocation?: string;
    rideDate?: Date;
    communityPostId?: string;
    // Recurring ride properties
    isRecurring?: boolean;
    recurringPattern?: 'daily' | 'weekly' | 'monthly';
    recurringEndDate?: Date;
    recurringSeriesId?: string; // Unique ID to group recurring instances
  };
  
  // ✅ NEW: Chore reward specific properties
  isChoreReward?: boolean;
  choreId?: string;
  chorePoints?: number;
  
  // Locked exchange rate (for multi-currency expenses)
  lockedExchangeRate?: {
    rate: number;
    from: string;
    to: string;
    lockedAt: Date;
    source: 'api' | 'fallback';
    provider?: string;
  };
  
  // Version tracking (for conflict resolution)
  version?: number;
  lastModifiedBy?: string;
  lastModifiedAt?: Date;
  
  // Settlement tracking (for reliability scoring)
  settledAt?: Date; // When the expense was settled
  status?: 'pending' | 'settled' | 'disputed' | 'resolved'; // Settlement status
  dueDate?: Date; // When payment is due (for timeliness calculation)
}

export interface Balance {
  userId: string;
  owes: { [userId: string]: number };
  owedBy: { [userId: string]: number };
}

export type RecurringFrequency = 'daily' | 'weekly' | 'monthly' | 'yearly';

export type RecurringStatus = 'active' | 'paused' | 'ended';

export interface RecurringPattern {
  frequency: RecurringFrequency;
  interval: number;
  startDate?: Date;
  anchorDate?: Date;
  endDate?: Date;
  nextDueDate?: Date;
}

export interface PersonalExpense {
  id: string;
  title: string;
  amount: number;
  currency: string;
  category: ExpenseCategory | IncomeCategory;
  type: 'expense' | 'income';
  date: Date;
  description?: string;
  isHomeCountry: boolean;
  userId: string;
  createdAt: Date;
  updatedAt?: Date;
  lastModifiedAt?: Date;
  lockedExchangeRate?: number; // Exchange rate to USD at time of entry
  isRecurring?: boolean;
  recurringPattern?: RecurringPattern;
  recurringStatus?: RecurringStatus;
  recurringParentId?: string;
  metadata?: Record<string, unknown>;
}

export interface Budget {
  id: string;
  category: string; // Primary category (for backward compatibility)
  categories?: string[]; // Multiple categories this budget tracks (NEW: supports multi-category budgets)
  limit: number;
  spent: number;
  currency: string;
  period: 'daily' | 'weekly' | 'monthly';
  isHomeCountry: boolean;
  userId: string;
  createdAt: Date;
  alertThreshold: number; // percentage (e.g., 80 for 80%)
  isActive: boolean;
}

export interface FinancialGoal {
  id: string;
  title: string;
  description?: string;
  targetAmount: number;
  currentAmount: number;
  currency: string;
  category: string;
  targetDate: Date;
  isHomeCountry?: boolean;
  userId: string;
  createdAt: Date;
  updatedAt: Date;
  isCompleted?: boolean;
  isActive: boolean;
  priority: 'low' | 'medium' | 'high';
  progress: number; // 0-100
  status: 'active' | 'completed' | 'paused' | 'cancelled';
}

export interface SpendingInsight {
  id: string;
  type: 'warning' | 'tip' | 'achievement' | 'trend';
  title: string;
  description: string;
  category?: string;
  amount?: number;
  percentage?: number;
  createdAt: Date;
  isRead: boolean;
  userId: string;
  isHomeCountry: boolean;
}

export type ExpenseCategory = 
  | 'food' 
  | 'transportation' 
  | 'utilities' 
  | 'entertainment' 
  | 'shopping' 
  | 'healthcare' 
  | 'education' 
  | 'rent' 
  | 'groceries' 
  | 'subscriptions'
  | 'coffee'
  | 'gifts'
  | 'travel'
  | 'personal_care'
  | 'fitness'
  | 'other';

export type IncomeCategory = 
  | 'salary'
  | 'freelance'
  | 'part_time'
  | 'family_support'
  | 'scholarship'
  | 'investment'
  | 'bonus'
  | 'refund'
  | 'side_hustle'
  | 'rental_income'
  | 'online_sales'
  | 'tutoring'
  | 'gig_work'
  | 'other';

