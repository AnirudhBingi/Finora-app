/**
 * Conflict Resolution Service Tests
 * 
 * Tests for conflict detection and resolution including:
 * - Version conflict detection
 * - Auto-merge strategies
 * - Field-level merge rules
 * - Manual resolution
 */

import { conflictResolutionService, Conflict } from '../conflictResolutionService';
import { doc, getDoc } from 'firebase/firestore';

// Mock Firestore
jest.mock('firebase/firestore', () => ({
  doc: jest.fn(),
  getDoc: jest.fn(),
}));

jest.mock('../../lib/firebase', () => ({
  firestore: {}
}));

describe('ConflictResolutionService', () => {
  const mockUserId = 'user_123';
  const mockDocumentId = 'exp_456';
  const mockCollection = 'expenses';

  beforeEach(() => {
    jest.clearAllMocks();
    conflictResolutionService.clearAll();
  });

  describe('Conflict Detection', () => {
    test('should detect version conflict', async () => {
      const localData = {
        title: 'Lunch - Updated',
        amount: 30,
        version: 1
      };

      const remoteData = {
        title: 'Lunch - Different Update',
        amount: 30,
        version: 2 // Higher version
      };

      // Mock Firestore response
      (getDoc as jest.Mock).mockResolvedValue({
        exists: () => true,
        data: () => remoteData
      });

      const conflict = await conflictResolutionService.detectConflict(
        mockCollection,
        mockDocumentId,
        localData,
        1, // Local version
        mockUserId
      );

      expect(conflict).not.toBeNull();
      expect(conflict?.localVersion).toBe(1);
      expect(conflict?.remoteVersion).toBe(2);
    });

    test('should not detect conflict when versions match', async () => {
      const localData = {
        title: 'Lunch',
        amount: 30,
        version: 5
      };

      const remoteData = {
        title: 'Lunch - Old',
        amount: 25,
        version: 5 // Same version
      };

      (getDoc as jest.Mock).mockResolvedValue({
        exists: () => true,
        data: () => remoteData
      });

      const conflict = await conflictResolutionService.detectConflict(
        mockCollection,
        mockDocumentId,
        localData,
        5, // Same as remote
        mockUserId
      );

      expect(conflict).toBeNull();
    });

    test('should handle document deletion gracefully', async () => {
      (getDoc as jest.Mock).mockResolvedValue({
        exists: () => false
      });

      const conflict = await conflictResolutionService.detectConflict(
        mockCollection,
        mockDocumentId,
        { title: 'Test' },
        1,
        mockUserId
      );

      expect(conflict).toBeNull();
    });

    test('should analyze changed fields correctly', async () => {
      const localData = {
        title: 'Lunch - Local',
        amount: 30,
        category: 'food',
        version: 1
      };

      const remoteData = {
        title: 'Lunch - Remote',
        amount: 35, // Different
        category: 'food',
        version: 2
      };

      (getDoc as jest.Mock).mockResolvedValue({
        exists: () => true,
        data: () => remoteData
      });

      const conflict = await conflictResolutionService.detectConflict(
        mockCollection,
        mockDocumentId,
        localData,
        1,
        mockUserId
      );

      expect(conflict).not.toBeNull();
      expect(conflict?.changedFields.overlapping).toContain('title');
      expect(conflict?.changedFields.overlapping).toContain('amount');
    });
  });

  describe('Auto-Resolution', () => {
    test('should auto-merge non-overlapping changes', async () => {
      const conflict: Conflict = {
        id: 'conflict_1',
        collection: 'expenses',
        documentId: mockDocumentId,
        localVersion: 1,
        remoteVersion: 2,
        localData: {
          title: 'Lunch',
          amount: 30,
          description: 'Local description', // Only local changed this
        },
        remoteData: {
          title: 'Lunch',
          amount: 30,
          category: 'food', // Only remote changed this
        },
        timestamp: new Date(),
        userId: mockUserId,
        changedFields: {
          local: ['description'],
          remote: ['category'],
          overlapping: [] // No overlap
        }
      };

      const resolution = await conflictResolutionService.autoResolve(conflict);

      expect(resolution.type).toBe('merge');
      expect(resolution.resolvedData).toMatchObject({
        description: 'Local description',
        category: 'food'
      });
    });

    test('should accept remote for minor changes', async () => {
      const conflict: Conflict = {
        id: 'conflict_2',
        collection: 'expenses',
        documentId: mockDocumentId,
        localVersion: 1,
        remoteVersion: 2,
        localData: {
          title: 'Lunch',
          category: 'dining', // Minor change
        },
        remoteData: {
          title: 'Lunch',
          category: 'food',
        },
        timestamp: new Date(),
        userId: mockUserId,
        changedFields: {
          local: ['category'],
          remote: ['category'],
          overlapping: ['category'] // Minor field
        }
      };

      const resolution = await conflictResolutionService.autoResolve(conflict);

      expect(resolution.type).toBe('accept_remote');
    });

    test('should require manual resolution for critical fields', async () => {
      const conflict: Conflict = {
        id: 'conflict_3',
        collection: 'expenses',
        documentId: mockDocumentId,
        localVersion: 1,
        remoteVersion: 2,
        localData: {
          title: 'Lunch',
          amount: 30, // Critical field
        },
        remoteData: {
          title: 'Lunch',
          amount: 50, // Different amount
        },
        timestamp: new Date(),
        userId: mockUserId,
        changedFields: {
          local: ['amount'],
          remote: ['amount'],
          overlapping: ['amount'] // Critical field
        }
      };

      const resolution = await conflictResolutionService.autoResolve(conflict);

      expect(resolution.type).toBe('manual');
      expect(resolution.message).toContain('amount');
    });
  });

  describe('Manual Resolution', () => {
    test('should resolve with local changes', () => {
      const conflict: Conflict = {
        id: 'conflict_4',
        collection: 'expenses',
        documentId: mockDocumentId,
        localVersion: 1,
        remoteVersion: 2,
        localData: {
          title: 'Local Title',
          amount: 30,
        },
        remoteData: {
          title: 'Remote Title',
          amount: 50,
          version: 2
        },
        timestamp: new Date(),
        userId: mockUserId,
        changedFields: {
          local: ['title', 'amount'],
          remote: ['title', 'amount'],
          overlapping: ['title', 'amount']
        }
      };

      // Store conflict first
      (conflictResolutionService as any).conflicts.set(conflict.id, conflict);

      const resolved = conflictResolutionService.resolveManually(
        conflict.id,
        'accept_local'
      );

      expect(resolved.title).toBe('Local Title');
      expect(resolved.amount).toBe(30);
      expect(resolved.version).toBe(3); // Incremented
    });

    test('should resolve with remote changes', () => {
      const conflict: Conflict = {
        id: 'conflict_5',
        collection: 'expenses',
        documentId: mockDocumentId,
        localVersion: 1,
        remoteVersion: 2,
        localData: {
          title: 'Local Title',
          amount: 30,
        },
        remoteData: {
          title: 'Remote Title',
          amount: 50,
          version: 2
        },
        timestamp: new Date(),
        userId: mockUserId,
        changedFields: {
          local: ['title', 'amount'],
          remote: ['title', 'amount'],
          overlapping: ['title', 'amount']
        }
      };

      (conflictResolutionService as any).conflicts.set(conflict.id, conflict);

      const resolved = conflictResolutionService.resolveManually(
        conflict.id,
        'accept_remote'
      );

      expect(resolved.title).toBe('Remote Title');
      expect(resolved.amount).toBe(50);
    });

    test('should throw error for non-existent conflict', () => {
      expect(() => {
        conflictResolutionService.resolveManually(
          'non_existent',
          'accept_local'
        );
      }).toThrow('Conflict not found');
    });
  });

  describe('Conflict Management', () => {
    test('should track pending conflicts', async () => {
      const conflict: Conflict = {
        id: 'conflict_6',
        collection: 'expenses',
        documentId: mockDocumentId,
        localVersion: 1,
        remoteVersion: 2,
        localData: {},
        remoteData: {},
        timestamp: new Date(),
        userId: mockUserId,
        changedFields: { local: [], remote: [], overlapping: [] }
      };

      (conflictResolutionService as any).conflicts.set(conflict.id, conflict);

      const pending = conflictResolutionService.getPendingConflicts();
      expect(pending).toHaveLength(1);
      expect(pending[0].id).toBe('conflict_6');
    });

    test('should get conflicts by user', () => {
      const conflict1: Conflict = {
        id: 'conflict_7',
        collection: 'expenses',
        documentId: 'exp_1',
        localVersion: 1,
        remoteVersion: 2,
        localData: {},
        remoteData: {},
        timestamp: new Date(),
        userId: 'user_A',
        changedFields: { local: [], remote: [], overlapping: [] }
      };

      const conflict2: Conflict = {
        id: 'conflict_8',
        collection: 'expenses',
        documentId: 'exp_2',
        localVersion: 1,
        remoteVersion: 2,
        localData: {},
        remoteData: {},
        timestamp: new Date(),
        userId: 'user_B',
        changedFields: { local: [], remote: [], overlapping: [] }
      };

      (conflictResolutionService as any).conflicts.set(conflict1.id, conflict1);
      (conflictResolutionService as any).conflicts.set(conflict2.id, conflict2);

      const userAConflicts = conflictResolutionService.getUserConflicts('user_A');
      expect(userAConflicts).toHaveLength(1);
      expect(userAConflicts[0].id).toBe('conflict_7');
    });

    test('should dismiss conflict', () => {
      const conflict: Conflict = {
        id: 'conflict_9',
        collection: 'expenses',
        documentId: mockDocumentId,
        localVersion: 1,
        remoteVersion: 2,
        localData: {},
        remoteData: {},
        timestamp: new Date(),
        userId: mockUserId,
        changedFields: { local: [], remote: [], overlapping: [] }
      };

      (conflictResolutionService as any).conflicts.set(conflict.id, conflict);
      expect(conflictResolutionService.getConflictCount()).toBe(1);

      conflictResolutionService.dismissConflict(conflict.id);
      expect(conflictResolutionService.getConflictCount()).toBe(0);
    });

    test('should check if document has conflicts', () => {
      const conflict: Conflict = {
        id: 'conflict_10',
        collection: 'expenses',
        documentId: 'exp_123',
        localVersion: 1,
        remoteVersion: 2,
        localData: {},
        remoteData: {},
        timestamp: new Date(),
        userId: mockUserId,
        changedFields: { local: [], remote: [], overlapping: [] }
      };

      (conflictResolutionService as any).conflicts.set(conflict.id, conflict);

      expect(conflictResolutionService.hasConflict('expenses', 'exp_123')).toBe(true);
      expect(conflictResolutionService.hasConflict('expenses', 'exp_999')).toBe(false);
    });
  });

  describe('Merge Strategies', () => {
    test('should add custom merge strategy', () => {
      conflictResolutionService.addMergeStrategy('expenses', 'customField', 'sum');

      // Strategy should be added (internal test)
      const strategies = (conflictResolutionService as any).mergeStrategies['expenses'];
      const customStrategy = strategies.find((s: any) => s.field === 'customField');
      
      expect(customStrategy).toBeDefined();
      expect(customStrategy.strategy).toBe('sum');
    });
  });
});

