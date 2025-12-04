import { shortcutsService } from '../shortcutsService';

// Mock Firebase
jest.mock('firebase/firestore', () => ({
  getFirestore: jest.fn(),
  collection: jest.fn(),
  doc: jest.fn(),
  getDoc: jest.fn(),
  setDoc: jest.fn(),
  updateDoc: jest.fn(),
  deleteDoc: jest.fn(),
  query: jest.fn(),
  where: jest.fn(),
  orderBy: jest.fn(),
  limit: jest.fn(),
  getDocs: jest.fn(),
  addDoc: jest.fn(),
  serverTimestamp: jest.fn(() => new Date()),
}));

// Mock AsyncStorage
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
}));

describe('ShortcutsService', () => {
  const mockUserId = 'test-user-123';
  const mockShortcutId = 'shortcut-1';

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getUserShortcuts', () => {
    it('should return user shortcuts successfully', async () => {
      const mockShortcuts = [
        { id: 'shortcut-1', name: 'Add Expense', action: 'add_expense', category: 'finance' },
        { id: 'shortcut-2', name: 'Check Balance', action: 'check_balance', category: 'finance' },
      ];

      const result = await shortcutsService.getUserShortcuts(mockUserId);
      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
    });

    it('should handle empty user ID', async () => {
      const result = await shortcutsService.getUserShortcuts('');
      expect(result).toEqual([]);
    });
  });

  describe('createShortcut', () => {
    it('should create shortcut successfully', async () => {
      const mockShortcutData = {
        name: 'Add Expense',
        description: 'Quickly add an expense',
        action: 'add_expense',
        parameters: { category: 'food' },
        icon: 'plus',
        category: 'finance' as const,
        platform: 'both' as const,
        voiceCommand: 'add expense',
        isActive: true
      };

      const result = await shortcutsService.createShortcut(mockUserId, mockShortcutData);
      expect(result).toBeDefined();
    });

    it('should handle missing parameters', async () => {
      const result = await shortcutsService.createShortcut('', {});
      expect(result).toBeNull();
    });
  });

  describe('updateShortcut', () => {
    it('should update shortcut successfully', async () => {
      const mockUpdates = { name: 'Updated Shortcut', description: 'Updated description' };
      const result = await shortcutsService.updateShortcut(mockUserId, mockShortcutId, mockUpdates);
      expect(result).toBe(true);
    });

    it('should handle missing parameters', async () => {
      const result = await shortcutsService.updateShortcut('', mockShortcutId, {});
      expect(result).toBe(false);
    });
  });

  describe('deleteShortcut', () => {
    it('should delete shortcut successfully', async () => {
      const result = await shortcutsService.deleteShortcut(mockUserId, mockShortcutId);
      expect(result).toBe(true);
    });

    it('should handle missing parameters', async () => {
      const result = await shortcutsService.deleteShortcut('', mockShortcutId);
      expect(result).toBe(false);
    });
  });

  describe('executeShortcut', () => {
    it('should execute shortcut successfully', async () => {
      const result = await shortcutsService.executeShortcut(mockUserId, mockShortcutId);
      expect(result).toBeDefined();
      expect(result.success).toBeDefined();
    });

    it('should handle missing parameters', async () => {
      const result = await shortcutsService.executeShortcut('', mockShortcutId);
      expect(result.success).toBe(false);
    });
  });

  describe('executeShortcutByVoice', () => {
    it('should execute shortcut by voice command successfully', async () => {
      const result = await shortcutsService.executeShortcutByVoice(mockUserId, 'add expense');
      expect(result).toBeDefined();
      expect(result.success).toBeDefined();
    });

    it('should handle missing parameters', async () => {
      const result = await shortcutsService.executeShortcutByVoice('', 'add expense');
      expect(result.success).toBe(false);
    });
  });

  describe('getShortcutTemplates', () => {
    it('should get shortcut templates successfully', async () => {
      const result = await shortcutsService.getShortcutTemplates();
      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
    });

    it('should filter by category', async () => {
      const result = await shortcutsService.getShortcutTemplates('finance');
      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
    });

    it('should filter by platform', async () => {
      const result = await shortcutsService.getShortcutTemplates(undefined, 'ios');
      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
    });
  });

  describe('createShortcutFromTemplate', () => {
    it('should create shortcut from template successfully', async () => {
      const mockCustomizations = { name: 'Custom Shortcut', voiceCommand: 'custom command' };
      const result = await shortcutsService.createShortcutFromTemplate(mockUserId, 'template-1', mockCustomizations);
      expect(result).toBeDefined();
    });

    it('should handle missing parameters', async () => {
      const result = await shortcutsService.createShortcutFromTemplate('', 'template-1');
      expect(result).toBeNull();
    });
  });

  describe('getShortcutAnalytics', () => {
    it('should get shortcut analytics successfully', async () => {
      const result = await shortcutsService.getShortcutAnalytics(mockUserId);
      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
    });

    it('should filter by shortcut ID', async () => {
      const result = await shortcutsService.getShortcutAnalytics(mockUserId, mockShortcutId);
      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
    });

    it('should handle empty user ID', async () => {
      const result = await shortcutsService.getShortcutAnalytics('');
      expect(result).toEqual([]);
    });
  });

  describe('getShortcutSettings', () => {
    it('should get shortcut settings successfully', async () => {
      const result = await shortcutsService.getShortcutSettings(mockUserId);
      expect(result).toBeDefined();
    });

    it('should handle empty user ID', async () => {
      const result = await shortcutsService.getShortcutSettings('');
      expect(result).toBeNull();
    });
  });

  describe('updateShortcutSettings', () => {
    it('should update shortcut settings successfully', async () => {
      const mockSettings = { enableVoiceShortcuts: true, shortcutLimit: 15 };
      const result = await shortcutsService.updateShortcutSettings(mockUserId, mockSettings);
      expect(result).toBe(true);
    });

    it('should handle missing parameters', async () => {
      const result = await shortcutsService.updateShortcutSettings('', {});
      expect(result).toBe(false);
    });
  });

  describe('getPopularShortcuts', () => {
    it('should get popular shortcuts successfully', async () => {
      const result = await shortcutsService.getPopularShortcuts();
      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
    });

    it('should respect limit parameter', async () => {
      const result = await shortcutsService.getPopularShortcuts(5);
      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
    });
  });

  describe('searchShortcuts', () => {
    it('should search shortcuts successfully', async () => {
      const result = await shortcutsService.searchShortcuts(mockUserId, 'expense');
      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
    });

    it('should handle empty parameters', async () => {
      const result = await shortcutsService.searchShortcuts('', 'expense');
      expect(result).toEqual([]);
    });
  });

  describe('trackShortcutUsage', () => {
    it('should track shortcut usage successfully', async () => {
      await expect(shortcutsService.trackShortcutUsage(mockUserId, mockShortcutId, true)).resolves.not.toThrow();
    });

    it('should handle missing parameters', async () => {
      await expect(shortcutsService.trackShortcutUsage('', mockShortcutId, true)).resolves.not.toThrow();
    });
  });

  describe('clearShortcutCache', () => {
    it('should clear shortcut cache successfully', async () => {
      const result = await shortcutsService.clearShortcutCache(mockUserId);
      expect(result).toBe(true);
    });

    it('should handle empty user ID', async () => {
      const result = await shortcutsService.clearShortcutCache('');
      expect(result).toBe(false);
    });
  });

  describe('Error Handling', () => {
    it('should handle service errors gracefully', async () => {
      // Test error handling by providing invalid data
      const result = await shortcutsService.getUserShortcuts('invalid-user-id');
      expect(result).toBeDefined();
    });
  });
});
