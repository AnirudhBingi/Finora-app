import { getNextAssignee, shouldRotateChore, createRotationState, updateRotationState } from '../choreRotation';
import { Chore } from '../../types';

describe('Task Management System', () => {
  const mockChore: Chore = {
    id: '1',
    title: 'Test Chore',
    description: 'Test Description',
    category: 'cleaning',
    assignedTo: 'user1',
    createdBy: 'user1',
    groupId: 'group1',
    status: 'pending',
    priority: 'medium',
    points: 10,
    dueDate: new Date(),
    createdAt: new Date(),
    updatedAt: new Date(),
    isRecurring: true,
    rotationType: 'rotate',
    recurringPattern: 'weekly',
  };

  const groupMembers = ['user1', 'user2', 'user3'];

  describe('Chore Rotation', () => {
    it('should assign to first member for non-recurring chores', () => {
      const nonRecurringChore = { ...mockChore, isRecurring: false };
      const assignee = getNextAssignee(nonRecurringChore, groupMembers);
      
      expect(assignee).toBe('user1');
    });

    it('should rotate through members sequentially', () => {
      const rotationState = createRotationState(groupMembers);
      const assignee1 = getNextAssignee(mockChore, groupMembers, rotationState);
      
      const updatedState = updateRotationState(rotationState, assignee1);
      const assignee2 = getNextAssignee(mockChore, groupMembers, updatedState);
      
      expect(assignee1).toBe('user1');
      expect(assignee2).toBe('user2');
    });

    it('should handle random assignment', () => {
      const randomChore = { ...mockChore, rotationType: 'random' as const };
      const assignee = getNextAssignee(randomChore, groupMembers);
      
      expect(groupMembers).toContain(assignee);
    });

    it('should handle empty group members gracefully', () => {
      const assignee = getNextAssignee(mockChore, []);
      
      expect(assignee).toBe('');
    });

    it('should handle null chore gracefully', () => {
      const assignee = getNextAssignee(null as any, groupMembers);
      
      expect(assignee).toBe('');
    });
  });

  describe('Chore Rotation Timing', () => {
    it('should rotate daily chores after 24 hours', () => {
      const dailyChore = { ...mockChore, recurringPattern: 'daily' as const };
      const yesterday = new Date(Date.now() - 25 * 60 * 60 * 1000); // 25 hours ago
      
      const shouldRotate = shouldRotateChore(dailyChore, yesterday);
      
      expect(shouldRotate).toBe(true);
    });

    it('should not rotate daily chores before 24 hours', () => {
      const dailyChore = { ...mockChore, recurringPattern: 'daily' as const };
      const recent = new Date(Date.now() - 12 * 60 * 60 * 1000); // 12 hours ago
      
      const shouldRotate = shouldRotateChore(dailyChore, recent);
      
      expect(shouldRotate).toBe(false);
    });

    it('should rotate weekly chores after 7 days', () => {
      const weeklyChore = { ...mockChore, recurringPattern: 'weekly' as const };
      const lastWeek = new Date(Date.now() - 8 * 24 * 60 * 60 * 1000); // 8 days ago
      
      const shouldRotate = shouldRotateChore(weeklyChore, lastWeek);
      
      expect(shouldRotate).toBe(true);
    });

    it('should rotate monthly chores after 30 days', () => {
      const monthlyChore = { ...mockChore, recurringPattern: 'monthly' as const };
      const lastMonth = new Date(Date.now() - 31 * 24 * 60 * 60 * 1000); // 31 days ago
      
      const shouldRotate = shouldRotateChore(monthlyChore, lastMonth);
      
      expect(shouldRotate).toBe(true);
    });

    it('should rotate first-time chores', () => {
      const shouldRotate = shouldRotateChore(mockChore);
      
      expect(shouldRotate).toBe(true);
    });

    it('should not rotate non-recurring chores', () => {
      const nonRecurringChore = { ...mockChore, isRecurring: false };
      const shouldRotate = shouldRotateChore(nonRecurringChore);
      
      expect(shouldRotate).toBe(false);
    });
  });

  describe('Rotation State Management', () => {
    it('should create rotation state correctly', () => {
      const state = createRotationState(groupMembers);
      
      expect(state.lastAssignedIndex).toBe(-1);
      expect(state.memberIds).toEqual(groupMembers);
      expect(state.lastRotationDate).toBeInstanceOf(Date);
    });

    it('should update rotation state correctly', () => {
      const state = createRotationState(groupMembers);
      const updatedState = updateRotationState(state, 'user2');
      
      expect(updatedState.lastAssignedIndex).toBe(1);
      expect(updatedState.memberIds).toEqual(groupMembers);
      expect(updatedState.lastRotationDate).toBeInstanceOf(Date);
    });

    it('should handle invalid member in rotation state update', () => {
      const state = createRotationState(groupMembers);
      const updatedState = updateRotationState(state, 'invalid_user');
      
      expect(updatedState.lastAssignedIndex).toBe(-1); // Should remain unchanged
    });
  });

  describe('Error Handling', () => {
    it('should handle invalid chore data gracefully', () => {
      const invalidChore = null as any;
      const assignee = getNextAssignee(invalidChore, groupMembers);
      
      expect(assignee).toBe('');
    });

    it('should handle invalid group members gracefully', () => {
      const assignee = getNextAssignee(mockChore, null as any);
      
      expect(assignee).toBe('');
    });

    it('should handle invalid rotation state gracefully', () => {
      const assignee = getNextAssignee(mockChore, groupMembers, null);
      
      expect(assignee).toBe('user1');
    });
  });
});
