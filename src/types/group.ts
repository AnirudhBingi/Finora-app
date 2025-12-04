/**
 * Group-related type definitions
 * 
 * @module types/group
 */

export interface Group {
  id: string;
  name: string;
  description?: string;
  members: string[]; // User IDs
  createdBy: string;
  createdAt: Date;
  isActive?: boolean;
  type?: 'apartment' | 'trip' | 'event' | 'other';
  currency?: string;
  settings?: {
    allowMemberExpenses: boolean;
    requireApproval: boolean;
    splitMethod: 'equal' | 'percentage' | 'amount';
    
    // ✅ NEW: Chore reward pool settings
    rewardPoolEnabled?: boolean;
    pointsToMoneyRate?: number; // e.g., 0.1 means 10 points = $1
    monthlyRewardBudget?: number;
    currentRewardPool?: number;
    lastRewardPoolRefill?: Date;
  };
}

