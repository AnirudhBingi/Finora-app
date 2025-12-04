/**
 * Chore-related type definitions
 * 
 * @module types/chore
 */

export interface Chore {
  id: string;
  title: string;
  description?: string;
  category: string;
  assignedTo?: string; // User ID or comma-separated member IDs for group chores
  groupId: string;
  points: number;
  dueDate?: Date;
  completedAt?: Date;
  completedBy?: string;
  isRecurring: boolean;
  recurringPattern?: 'daily' | 'weekly' | 'monthly';
  rotationType?: 'fixed' | 'rotate' | 'random'; // For recurring chores
  priorityLevel?: 'low' | 'medium' | 'high' | 'urgent';
  status: 'pending' | 'in_progress' | 'completed' | 'overdue';
  createdBy: string;
  createdAt: Date;
  updatedAt?: Date;
  photo?: string; // Photo URL for task reference
  verificationType?: 'auto' | 'group_approval' | 'time_based';
  verificationStatus?: 'pending' | 'approved' | 'rejected';
  verificationComments?: string;
  estimatedDuration?: number; // in minutes
  actualDuration?: number; // in minutes
  tags?: string[]; // For categorization and search
  calendarEventId?: string; // Calendar event ID for integration
  notificationId?: string; // Push notification ID
  
  // New fields for grab task system
  choreType: 'individual' | 'group' | 'grab'; // Individual, group assigned, or grab task
  grabStatus?: 'available' | 'claimed' | 'accepted' | 'rejected'; // For grab tasks
  claimedBy?: string; // User who claimed the grab task
  claimedAt?: Date; // When the task was claimed
  acceptedAt?: Date; // When the task was accepted
  rejectedAt?: Date; // When the task was rejected
  rejectionReason?: string; // Reason for rejection
  groupMembersNotified?: string[]; // Members who received grab notifications
  
  // Auto-rotation fields
  lastRotatedAt?: Date; // When the chore was last auto-rotated
  rotationReason?: string; // Reason for the last rotation
  autoRotationEnabled?: boolean; // Whether auto-rotation is enabled for this chore
  
  // Version tracking (for conflict resolution)
  version?: number;
  lastModifiedBy?: string;
  lastModifiedAt?: Date;

  // Access control helpers
  participants?: string[]; // Users allowed to view/interact
  assignees?: string[]; // Legacy alias for participants
}

export interface ChoreLeaderboard {
  userId: string;
  totalPoints: number;
  completedChores: number;
  rank: number;
  // Separate tracking for different contexts
  individualPoints: number;
  groupPoints: number;
  grabTaskPoints: number;
  individualChores: number;
  groupChores: number;
  grabTasks: number;
}

export interface GrabTaskNotification {
  id: string;
  choreId: string;
  choreTitle: string;
  groupId: string;
  groupName: string;
  createdBy: string;
  createdByName: string;
  points: number;
  category: string;
  dueDate?: Date;
  notifiedUsers: string[]; // Users who received the notification
  createdAt: Date;
  expiresAt: Date; // When the grab task expires (e.g., 24 hours)
  status: 'active' | 'claimed' | 'expired';
}

export interface ChoreAcceptance {
  id: string;
  choreId: string;
  userId: string;
  userName: string;
  action: 'accept' | 'reject';
  reason?: string; // For rejections
  createdAt: Date;
}

export type ChoreCategory = 
  | 'kitchen' 
  | 'bathroom' 
  | 'living_room' 
  | 'bedroom' 
  | 'general_cleaning' 
  | 'laundry' 
  | 'maintenance' 
  | 'outdoor' 
  | 'other';

