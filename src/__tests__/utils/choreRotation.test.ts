import { getNextAssignee, shouldRotateChore, createRotationState, updateRotationState } from '../../utils/choreRotation';
import { Chore } from '../../types';

describe('choreRotation', () => {
  const mockMembers = ['user1', 'user2', 'user3'];

  describe('getNextAssignee', () => {
    it('should return first member for fixed rotation', () => {
      const chore: Chore = {
        id: 'chore1',
        title: 'Test Chore',
        isRecurring: true,
        rotationType: 'fixed',
        recurringPattern: 'daily',
        assignedTo: 'user1',
        createdBy: 'user1',
        createdAt: new Date(),
        groupId: 'group1',
      };

      const result = getNextAssignee(chore, mockMembers);
      expect(result).toBe('user1');
    });

    it('should rotate sequentially for rotate type', () => {
      const chore: Chore = {
        id: 'chore1',
        title: 'Test Chore',
        isRecurring: true,
        rotationType: 'rotate',
        recurringPattern: 'daily',
        assignedTo: 'user1',
        createdBy: 'user1',
        createdAt: new Date(),
        groupId: 'group1',
      };

      const rotationState = { lastAssignedIndex: 0, memberIds: mockMembers, lastRotationDate: new Date() };
      const result = getNextAssignee(chore, mockMembers, rotationState);
      expect(result).toBe('user2');
    });

    it('should wrap around to first member when rotating past end', () => {
      const chore: Chore = {
        id: 'chore1',
        title: 'Test Chore',
        isRecurring: true,
        rotationType: 'rotate',
        recurringPattern: 'daily',
        assignedTo: 'user3',
        createdBy: 'user1',
        createdAt: new Date(),
        groupId: 'group1',
      };

      const rotationState = { lastAssignedIndex: 2, memberIds: mockMembers, lastRotationDate: new Date() };
      const result = getNextAssignee(chore, mockMembers, rotationState);
      expect(result).toBe('user1');
    });

    it('should return first member for random type (randomness tested separately)', () => {
      const chore: Chore = {
        id: 'chore1',
        title: 'Test Chore',
        isRecurring: true,
        rotationType: 'random',
        recurringPattern: 'daily',
        assignedTo: 'user1',
        createdBy: 'user1',
        createdAt: new Date(),
        groupId: 'group1',
      };

      // For random, we just verify it returns a valid member
      const result = getNextAssignee(chore, mockMembers);
      expect(mockMembers).toContain(result);
    });

    it('should return first member for non-recurring chore', () => {
      const chore: Chore = {
        id: 'chore1',
        title: 'Test Chore',
        isRecurring: false,
        assignedTo: 'user1',
        createdBy: 'user1',
        createdAt: new Date(),
        groupId: 'group1',
      };

      const result = getNextAssignee(chore, mockMembers);
      expect(result).toBe('user1');
    });

    it('should return empty string for invalid input', () => {
      const result = getNextAssignee({} as Chore, []);
      expect(result).toBe('');
    });
  });

  describe('shouldRotateChore', () => {
    it('should return true for first completion (no lastCompletionDate)', () => {
      const chore: Chore = {
        id: 'chore1',
        title: 'Test Chore',
        isRecurring: true,
        recurringPattern: 'daily',
        assignedTo: 'user1',
        createdBy: 'user1',
        createdAt: new Date(),
        groupId: 'group1',
      };

      const result = shouldRotateChore(chore);
      expect(result).toBe(true);
    });

    it('should return true for daily pattern after 24 hours', () => {
      const chore: Chore = {
        id: 'chore1',
        title: 'Test Chore',
        isRecurring: true,
        recurringPattern: 'daily',
        assignedTo: 'user1',
        createdBy: 'user1',
        createdAt: new Date(),
        groupId: 'group1',
      };

      const lastCompletion = new Date(Date.now() - 25 * 60 * 60 * 1000); // 25 hours ago
      const result = shouldRotateChore(chore, lastCompletion);
      expect(result).toBe(true);
    });

    it('should return false for daily pattern before 24 hours', () => {
      const chore: Chore = {
        id: 'chore1',
        title: 'Test Chore',
        isRecurring: true,
        recurringPattern: 'daily',
        assignedTo: 'user1',
        createdBy: 'user1',
        createdAt: new Date(),
        groupId: 'group1',
      };

      const lastCompletion = new Date(Date.now() - 12 * 60 * 60 * 1000); // 12 hours ago
      const result = shouldRotateChore(chore, lastCompletion);
      expect(result).toBe(false);
    });

    it('should return true for weekly pattern after 7 days', () => {
      const chore: Chore = {
        id: 'chore1',
        title: 'Test Chore',
        isRecurring: true,
        recurringPattern: 'weekly',
        assignedTo: 'user1',
        createdBy: 'user1',
        createdAt: new Date(),
        groupId: 'group1',
      };

      const lastCompletion = new Date(Date.now() - 8 * 24 * 60 * 60 * 1000); // 8 days ago
      const result = shouldRotateChore(chore, lastCompletion);
      expect(result).toBe(true);
    });

    it('should return false for non-recurring chore', () => {
      const chore: Chore = {
        id: 'chore1',
        title: 'Test Chore',
        isRecurring: false,
        assignedTo: 'user1',
        createdBy: 'user1',
        createdAt: new Date(),
        groupId: 'group1',
      };

      const result = shouldRotateChore(chore);
      expect(result).toBe(false);
    });
  });

  describe('createRotationState', () => {
    it('should create initial rotation state', () => {
      const result = createRotationState(mockMembers);
      
      expect(result.lastAssignedIndex).toBe(-1);
      expect(result.memberIds).toEqual(mockMembers);
      expect(result.lastRotationDate).toBeInstanceOf(Date);
    });
  });

  describe('updateRotationState', () => {
    it('should update rotation state with new assignment', () => {
      const state = createRotationState(mockMembers);
      const result = updateRotationState(state, 'user2');
      
      expect(result.lastAssignedIndex).toBe(1);
      expect(result.memberIds).toEqual(mockMembers);
      expect(result.lastRotationDate).toBeInstanceOf(Date);
    });

    it('should keep old index if member not found', () => {
      const state = { lastAssignedIndex: 0, memberIds: mockMembers, lastRotationDate: new Date() };
      const result = updateRotationState(state, 'unknown');
      
      expect(result.lastAssignedIndex).toBe(0); // Kept old index
    });
  });
});

