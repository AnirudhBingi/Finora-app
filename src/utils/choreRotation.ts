import { Chore } from '../types';

export interface RotationState {
  lastAssignedIndex: number;
  memberIds: string[];
  lastRotationDate: Date;
}

export const getNextAssignee = (
  chore: Chore,
  groupMembers: string[],
  rotationState?: RotationState
): string => {
  // Enhanced validation
  if (!chore || !groupMembers || groupMembers.length === 0) {
    return '';
  }

  if (!chore.isRecurring || !chore.rotationType) {
    return groupMembers[0] || '';
  }

  try {
    switch (chore.rotationType) {
      case 'fixed':
        // Always assign to the same person (first member)
        return groupMembers[0];
      
      case 'rotate':
        // Rotate through members sequentially
        if (!rotationState) {
          return groupMembers[0];
        }
        const nextIndex = (rotationState.lastAssignedIndex + 1) % groupMembers.length;
        return groupMembers[nextIndex] || groupMembers[0];
      
      case 'random':
        // Randomly assign to any member
        const randomIndex = Math.floor(Math.random() * groupMembers.length);
        return groupMembers[randomIndex] || groupMembers[0];
      
      default:
        return groupMembers[0];
    }
  } catch (error) {
    // Fallback to first member on any error
    return groupMembers[0] || '';
  }
};

export const shouldRotateChore = (chore: Chore, lastCompletionDate?: Date): boolean => {
  try {
    if (!chore || !chore.isRecurring || !chore.recurringPattern) {
      return false;
    }

    if (!lastCompletionDate) {
      return true; // First time, should rotate
    }

    const now = new Date();
    const timeSinceLastCompletion = now.getTime() - lastCompletionDate.getTime();
    
    switch (chore.recurringPattern) {
      case 'daily':
        return timeSinceLastCompletion >= 24 * 60 * 60 * 1000; // 24 hours
      case 'weekly':
        return timeSinceLastCompletion >= 7 * 24 * 60 * 60 * 1000; // 7 days
      case 'monthly':
        return timeSinceLastCompletion >= 30 * 24 * 60 * 60 * 1000; // 30 days
      default:
        return false;
    }
  } catch (error) {
    // Return false on any error to prevent unexpected rotations
    return false;
  }
};

/**
 * Calculate reminder date based on when preference and due date
 */
export const calculateReminderDate = (
  dueDate: Date | undefined,
  when: 'on_due' | 'day_before' | 'custom',
  minutesBefore?: number
): Date | null => {
  if (!dueDate) {
    return null;
  }

  const reminderDate = new Date(dueDate);

  switch (when) {
    case 'on_due':
      // Remind on the due date at 9 AM
      reminderDate.setHours(9, 0, 0, 0);
      break;
    case 'day_before':
      // Remind 1 day before at 9 AM
      reminderDate.setDate(reminderDate.getDate() - 1);
      reminderDate.setHours(9, 0, 0, 0);
      break;
    case 'custom':
      // Remind X minutes before due date
      if (minutesBefore && minutesBefore > 0) {
        reminderDate.setMinutes(reminderDate.getMinutes() - minutesBefore);
      } else {
        return null; // Invalid custom minutes
      }
      break;
    default:
      return null;
  }

  // Don't schedule reminders in the past
  if (reminderDate.getTime() < Date.now()) {
    return null;
  }

  return reminderDate;
};

export const createRotationState = (memberIds: string[]): RotationState => ({
  lastAssignedIndex: -1,
  memberIds,
  lastRotationDate: new Date(),
});

export const updateRotationState = (
  state: RotationState,
  assignedMemberId: string
): RotationState => {
  const newIndex = state.memberIds.indexOf(assignedMemberId);
  return {
    ...state,
    lastAssignedIndex: newIndex >= 0 ? newIndex : state.lastAssignedIndex,
    lastRotationDate: new Date(),
  };
}; 