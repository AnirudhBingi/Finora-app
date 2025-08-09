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
  if (!chore.isRecurring || !chore.rotationType || groupMembers.length === 0) {
    return groupMembers[0] || '';
  }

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
      return groupMembers[nextIndex];
    
    case 'random':
      // Randomly assign to any member
      const randomIndex = Math.floor(Math.random() * groupMembers.length);
      return groupMembers[randomIndex];
    
    default:
      return groupMembers[0];
  }
};

export const shouldRotateChore = (chore: Chore, lastCompletionDate?: Date): boolean => {
  if (!chore.isRecurring || !chore.recurringPattern) {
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