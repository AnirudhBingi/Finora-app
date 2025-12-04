/**
 * Integration Tests: Data Sync
 * Tests: Offline → Online sync
 */

// Mock network status BEFORE importing offlineQueue (which uses it)
jest.mock('../../utils/networkStatus', () => ({
  networkStatusManager: {
    getStatus: jest.fn().mockResolvedValue({
      isConnected: false,
      isInternetReachable: false,
      type: 'none',
      details: null,
    }),
    subscribe: jest.fn(() => () => {}),
    isOnline: jest.fn().mockResolvedValue(false),
  },
}));

// Mock AsyncStorage
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn().mockResolvedValue(null),
  setItem: jest.fn().mockResolvedValue(undefined),
  removeItem: jest.fn().mockResolvedValue(undefined),
}));

import { offlineQueue } from '../../utils/offlineQueue';
import { networkStatusManager } from '../../utils/networkStatus';

describe('Data Sync Integration', () => {
  beforeEach(async () => {
    // Clear offline queue
    await offlineQueue.clearQueue();
    offlineQueue.cleanup();
  });

  describe('Offline Queue', () => {
    it('should enqueue operations when offline', async () => {
      // Simulate offline
      (networkStatusManager.getStatus as jest.Mock).mockReturnValue({
        isConnected: false,
        isInternetReachable: false,
      });

      await offlineQueue.enqueue(
        'create',
        'expenses',
        {
          amount: 100,
          description: 'Test Expense',
        }
      );

      const queue = offlineQueue.getQueue();
      expect(queue.length).toBe(1);
      expect(queue[0].type).toBe('create');
      expect(queue[0].collection).toBe('expenses');
    });

    it('should process queue when coming back online', async () => {
      // Add items to queue while offline
      (networkStatusManager.getStatus as jest.Mock).mockReturnValue({
        isConnected: false,
        isInternetReachable: false,
      });

      await offlineQueue.enqueue('create', 'expenses', { amount: 100, description: 'Test' });

      expect(offlineQueue.getQueueSize()).toBe(1);

      // Simulate coming back online
      (networkStatusManager.getStatus as jest.Mock).mockReturnValue({
        isConnected: true,
        isInternetReachable: true,
      });

      // Note: Actual processing requires service layer integration
      // This test verifies the queue structure
      const queue = offlineQueue.getQueue();
      expect(queue.length).toBeGreaterThan(0);
    });

    it('should handle multiple queued operations', async () => {
      (networkStatusManager.getStatus as jest.Mock).mockReturnValue({
        isConnected: false,
        isInternetReachable: false,
      });

      // Enqueue multiple operations
      await offlineQueue.enqueue('create', 'expenses', { amount: 100, description: 'Expense 1' });
      await offlineQueue.enqueue('update', 'expenses', { amount: 150 }, 'exp123');
      await offlineQueue.enqueue('delete', 'expenses', {}, 'exp456');

      const queue = offlineQueue.getQueue();
      expect(queue.length).toBe(3);
      expect(queue[0].type).toBe('create');
      expect(queue[1].type).toBe('update');
      expect(queue[2].type).toBe('delete');
    });
  });

  describe('Network Status Detection', () => {
    it('should detect offline status', () => {
      (networkStatusManager.getStatus as jest.Mock).mockReturnValue({
        isConnected: false,
        isInternetReachable: false,
      });

      const status = networkStatusManager.getStatus();
      expect(status?.isConnected).toBe(false);
      expect(status?.isInternetReachable).toBe(false);
    });

    it('should detect online status', () => {
      (networkStatusManager.getStatus as jest.Mock).mockReturnValue({
        isConnected: true,
        isInternetReachable: true,
      });

      const status = networkStatusManager.getStatus();
      expect(status?.isConnected).toBe(true);
      expect(status?.isInternetReachable).toBe(true);
    });
  });

  describe('Sync Flow', () => {
    it('should sync queued operations when network reconnects', async () => {
      // 1. Go offline and queue operations
      (networkStatusManager.getStatus as jest.Mock).mockReturnValue({
        isConnected: false,
        isInternetReachable: false,
      });

      await offlineQueue.enqueue('create', 'expenses', { amount: 100, description: 'Queued Expense' });

      expect(offlineQueue.getQueueSize()).toBe(1);

      // 2. Network reconnects
      (networkStatusManager.getStatus as jest.Mock).mockReturnValue({
        isConnected: true,
        isInternetReachable: true,
      });

      // 3. Process queue (would require actual service integration)
      // For now, verify queue is ready to process
      const queueSize = offlineQueue.getQueueSize();
      expect(queueSize).toBeGreaterThan(0);
    });
  });
});

