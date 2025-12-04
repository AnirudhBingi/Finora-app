import { backgroundSyncService } from '../backgroundSyncService';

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
  enableNetwork: jest.fn(),
  disableNetwork: jest.fn(),
  onSnapshot: jest.fn(),
  writeBatch: jest.fn(),
}));

// Mock AsyncStorage
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
}));

// Mock NetInfo
jest.mock('@react-native-community/netinfo', () => ({
  addEventListener: jest.fn(() => jest.fn()),
}));

describe('BackgroundSyncService', () => {
  const mockUserId = 'test-user-123';
  const mockData = { id: 'test-id', amount: 100, category: 'food' };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('initializeSync', () => {
    it('should initialize sync successfully', async () => {
      const result = await backgroundSyncService.initializeSync(mockUserId);
      expect(result).toBe(true);
    });

    it('should handle empty user ID', async () => {
      const result = await backgroundSyncService.initializeSync('');
      expect(result).toBe(false);
    });
  });

  describe('addToSyncQueue', () => {
    it('should add item to sync queue successfully', async () => {
      const result = await backgroundSyncService.addToSyncQueue(mockUserId, 'expense', mockData, 'create');
      expect(result).toBe(true);
    });

    it('should handle missing parameters', async () => {
      const result = await backgroundSyncService.addToSyncQueue('', 'expense', mockData, 'create');
      expect(result).toBe(false);
    });

    it('should handle invalid action', async () => {
      const result = await backgroundSyncService.addToSyncQueue(mockUserId, 'expense', mockData, 'invalid' as any);
      expect(result).toBe(true); // Should still add to queue
    });
  });

  describe('performSync', () => {
    it('should perform sync successfully', async () => {
      // First add an item to sync
      await backgroundSyncService.addToSyncQueue(mockUserId, 'expense', mockData, 'create');
      
      const result = await backgroundSyncService.performSync();
      expect(result).toBeDefined();
      expect(result.success).toBeDefined();
      expect(result.syncedCount).toBeDefined();
      expect(result.errorCount).toBeDefined();
    });

    it('should handle empty sync queue', async () => {
      const result = await backgroundSyncService.performSync();
      expect(result.success).toBe(true);
      expect(result.syncedCount).toBe(0);
      expect(result.errorCount).toBe(0);
    });
  });

  describe('cacheData', () => {
    it('should cache data successfully', async () => {
      const result = await backgroundSyncService.cacheData(mockUserId, 'expenses', mockData, 24);
      expect(result).toBe(true);
    });

    it('should handle missing parameters', async () => {
      const result = await backgroundSyncService.cacheData('', 'expenses', mockData, 24);
      expect(result).toBe(false);
    });

    it('should use default expiration', async () => {
      const result = await backgroundSyncService.cacheData(mockUserId, 'expenses', mockData);
      expect(result).toBe(true);
    });
  });

  describe('getCachedData', () => {
    it('should get cached data successfully', async () => {
      // First cache some data
      await backgroundSyncService.cacheData(mockUserId, 'expenses', mockData, 24);
      
      const result = await backgroundSyncService.getCachedData(mockUserId, 'expenses');
      expect(result).toBeDefined();
    });

    it('should handle missing parameters', async () => {
      const result = await backgroundSyncService.getCachedData('', 'expenses');
      expect(result).toBeNull();
    });

    it('should return null for non-existent cache', async () => {
      const result = await backgroundSyncService.getCachedData(mockUserId, 'non-existent');
      expect(result).toBeNull();
    });
  });

  describe('clearExpiredCache', () => {
    it('should clear expired cache successfully', async () => {
      const result = await backgroundSyncService.clearExpiredCache(mockUserId);
      expect(result).toBe(true);
    });

    it('should handle empty user ID', async () => {
      const result = await backgroundSyncService.clearExpiredCache('');
      expect(result).toBe(false);
    });
  });

  describe('getSyncSettings', () => {
    it('should get sync settings successfully', async () => {
      const result = await backgroundSyncService.getSyncSettings(mockUserId);
      expect(result).toBeDefined();
    });

    it('should handle empty user ID', async () => {
      const result = await backgroundSyncService.getSyncSettings('');
      expect(result).toBeNull();
    });
  });

  describe('updateSyncSettings', () => {
    it('should update sync settings successfully', async () => {
      const mockSettings = { enableAutoSync: true, syncInterval: 10 };
      const result = await backgroundSyncService.updateSyncSettings(mockUserId, mockSettings);
      expect(result).toBe(true);
    });

    it('should handle missing parameters', async () => {
      const result = await backgroundSyncService.updateSyncSettings('', {});
      expect(result).toBe(false);
    });
  });

  describe('getSyncAnalytics', () => {
    it('should get sync analytics successfully', async () => {
      const result = await backgroundSyncService.getSyncAnalytics(mockUserId);
      expect(result).toBeDefined();
    });

    it('should handle empty user ID', async () => {
      const result = await backgroundSyncService.getSyncAnalytics('');
      expect(result).toBeNull();
    });
  });

  describe('getSyncQueueStatus', () => {
    it('should get sync queue status successfully', async () => {
      const result = await backgroundSyncService.getSyncQueueStatus(mockUserId);
      expect(result).toBeDefined();
      expect(result.pendingCount).toBeDefined();
      expect(result.lastSync).toBeDefined();
      expect(result.isOnline).toBeDefined();
    });

    it('should handle empty user ID', async () => {
      const result = await backgroundSyncService.getSyncQueueStatus('');
      expect(result.pendingCount).toBe(0);
      expect(result.lastSync).toBeNull();
      expect(result.isOnline).toBe(false);
    });
  });

  describe('Error Handling', () => {
    it('should handle service errors gracefully', async () => {
      // Test error handling by providing invalid data
      const result = await backgroundSyncService.addToSyncQueue('invalid-user-id', 'expense', null, 'create');
      expect(result).toBe(false);
    });
  });

  describe('Cleanup', () => {
    it('should cleanup resources', () => {
      expect(() => backgroundSyncService.destroy()).not.toThrow();
    });
  });
});
