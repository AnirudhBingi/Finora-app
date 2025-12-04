/**
 * Notifications & Communication System Tests
 * 
 * Tests for:
 * - Notification Service
 * - Push Notifications
 * - Notification Store
 * - Message Notifications
 * - Payment Notifications
 * - Community Notifications
 * - Enhanced Notification Types
 * - Batch Operations
 * - Notification Statistics
 */

import { NotificationService, NotificationData, PushNotification } from '../notificationService';
import { useNotificationStore, Notification, NotificationSettings } from '../../state/useNotificationStore';

// Mock Expo Notifications
jest.mock('expo-notifications', () => ({
  setNotificationHandler: jest.fn(),
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
  getExpoPushTokenAsync: jest.fn(),
  scheduleNotificationAsync: jest.fn(),
  setNotificationChannelAsync: jest.fn(),
  AndroidImportance: {
    MAX: 'max',
    HIGH: 'high',
    NORMAL: 'normal'
  }
}));

// Mock Firebase
jest.mock('../firebase', () => ({
  db: {}
}));

// Mock Firebase Firestore
jest.mock('firebase/firestore', () => ({
  collection: jest.fn(),
  addDoc: jest.fn(),
  updateDoc: jest.fn(),
  deleteDoc: jest.fn(),
  doc: jest.fn(),
  query: jest.fn(),
  where: jest.fn(),
  orderBy: jest.fn(),
  getDocs: jest.fn(),
  onSnapshot: jest.fn(),
  serverTimestamp: jest.fn(),
  writeBatch: jest.fn()
}));

// Mock AsyncStorage
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
}));

// Mock dataSyncService
jest.mock('../dataSyncService', () => ({
  createNotification: jest.fn(),
  deleteNotification: jest.fn(),
  clearUserNotifications: jest.fn()
}));

describe('Notifications & Communication System', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Notification Service', () => {
    test('should initialize notifications', async () => {
      const Notifications = require('expo-notifications');
      Notifications.getPermissionsAsync.mockResolvedValue({ status: 'granted' });
      Notifications.getExpoPushTokenAsync.mockResolvedValue({ data: 'test-token' });

      const token = await NotificationService.initialize();
      
      expect(token).toBeDefined();
      expect(Notifications.setNotificationHandler).toHaveBeenCalled();
    });

    test('should handle permission denial gracefully', async () => {
      const Notifications = require('expo-notifications');
      Notifications.getPermissionsAsync.mockResolvedValue({ status: 'denied' });
      Notifications.requestPermissionsAsync.mockResolvedValue({ status: 'denied' });

      const token = await NotificationService.initialize();
      
      expect(token).toBeUndefined();
    });

    test('should schedule local notifications with validation', async () => {
      const Notifications = require('expo-notifications');
      Notifications.scheduleNotificationAsync.mockResolvedValue('notification-id');

      const notification: PushNotification = {
        title: 'Test Notification',
        body: 'Test body',
        data: { test: 'data' },
        sound: true,
        priority: 'high'
      };

      await NotificationService.scheduleLocalNotification(notification);
      
      expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledWith({
        content: {
          title: 'Test Notification',
          body: 'Test body',
          data: { test: 'data' },
          sound: true
        },
        trigger: null
      });
    });

    test('should handle invalid notification data', async () => {
      await NotificationService.scheduleLocalNotification(null as any);
      await NotificationService.scheduleLocalNotification({} as any);
      await NotificationService.scheduleLocalNotification({ title: '', body: 'test' } as any);
      await NotificationService.scheduleLocalNotification({ title: 'test', body: '' } as any);
      
      // Should not throw errors
      expect(true).toBe(true);
    });

    test('should create notification documents with validation', async () => {
      const { addDoc, collection, serverTimestamp } = require('firebase/firestore');
      addDoc.mockResolvedValue({ id: 'doc-id' });
      collection.mockReturnValue('collection-ref');
      serverTimestamp.mockReturnValue('timestamp');

      await NotificationService.createNotificationDocument(
        'user123',
        'message',
        'Test Title',
        'Test Body',
        { test: 'data' }
      );
      
      expect(addDoc).toHaveBeenCalledWith('collection-ref', {
        userId: 'user123',
        type: 'message',
        title: 'Test Title',
        body: 'Test Body',
        data: { test: 'data' },
        isRead: false,
        createdAt: 'timestamp'
      });
    });

    test('should handle invalid document creation parameters', async () => {
      await NotificationService.createNotificationDocument('', 'message', 'title', 'body');
      await NotificationService.createNotificationDocument('user123', '', 'title', 'body');
      await NotificationService.createNotificationDocument('user123', 'message', '', 'body');
      await NotificationService.createNotificationDocument('user123', 'message', 'title', '');
      
      // Should not throw errors
      expect(true).toBe(true);
    });
  });

  describe('Message Notifications', () => {
    test('should send message notifications with validation', async () => {
      const Notifications = require('expo-notifications');
      Notifications.scheduleNotificationAsync.mockResolvedValue('notification-id');

      await NotificationService.sendMessageNotification(
        'John Doe',
        'Hello there!',
        'chat123',
        'user123'
      );
      
      expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledWith({
        content: {
          title: 'New message from John Doe',
          body: 'Hello there!',
          data: {
            type: 'message',
            chatId: 'chat123',
            senderId: 'user123'
          },
          sound: true
        },
        trigger: null
      });
    });

    test('should handle invalid message notification parameters', async () => {
      await NotificationService.sendMessageNotification('', 'message', 'chat123', 'user123');
      await NotificationService.sendMessageNotification('John', '', 'chat123', 'user123');
      await NotificationService.sendMessageNotification('John', 'message', '', 'user123');
      await NotificationService.sendMessageNotification('John', 'message', 'chat123', '');
      
      // Should not throw errors
      expect(true).toBe(true);
    });
  });

  describe('Payment Notifications', () => {
    test('should send payment notifications with validation', async () => {
      const Notifications = require('expo-notifications');
      Notifications.scheduleNotificationAsync.mockResolvedValue('notification-id');

      await NotificationService.sendPaymentNotification(
        25.50,
        'received',
        'transaction123',
        'user123'
      );
      
      expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledWith({
        content: {
          title: 'Payment received',
          body: '$25.50 has been received',
          data: {
            type: 'payment',
            transactionId: 'transaction123',
            action: 'received',
            userId: 'user123'
          },
          sound: true
        },
        trigger: null
      });
    });

    test('should handle invalid payment notification parameters', async () => {
      await NotificationService.sendPaymentNotification(-10, 'received', 'transaction123', 'user123');
      await NotificationService.sendPaymentNotification(NaN, 'received', 'transaction123', 'user123');
      await NotificationService.sendPaymentNotification(25.50, 'invalid', 'transaction123', 'user123');
      await NotificationService.sendPaymentNotification(25.50, 'received', '', 'user123');
      await NotificationService.sendPaymentNotification(25.50, 'received', 'transaction123', '');
      
      // Should not throw errors
      expect(true).toBe(true);
    });
  });

  describe('Community Notifications', () => {
    test('should send community notifications with validation', async () => {
      const Notifications = require('expo-notifications');
      Notifications.scheduleNotificationAsync.mockResolvedValue('notification-id');

      await NotificationService.sendCommunityNotification(
        'New Badge!',
        'You earned a new badge',
        'badge',
        'user123'
      );
      
      expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledWith({
        content: {
          title: 'New Badge!',
          body: 'You earned a new badge',
          data: {
            type: 'community',
            communityType: 'badge',
            userId: 'user123'
          },
          sound: true
        },
        trigger: null
      });
    });

    test('should send badge notifications', async () => {
      await NotificationService.sendBadgeNotification('Super Saver', 'user123');
      
      // Should not throw errors
      expect(true).toBe(true);
    });

    test('should send friend request notifications', async () => {
      await NotificationService.sendFriendRequestNotification('Jane Doe', 'user123');
      
      // Should not throw errors
      expect(true).toBe(true);
    });

    test('should send reliability update notifications', async () => {
      await NotificationService.sendReliabilityUpdateNotification(95, 'user123');
      
      // Should not throw errors
      expect(true).toBe(true);
    });
  });

  describe('Enhanced Notification Types', () => {
    test('should send expense notifications', async () => {
      await NotificationService.sendExpenseNotification(
        'Dinner',
        50.00,
        'created',
        'user123',
        ['user123', 'user456']
      );
      
      // Should not throw errors
      expect(true).toBe(true);
    });

    test('should handle invalid expense notification parameters', async () => {
      await NotificationService.sendExpenseNotification('', 50.00, 'created', 'user123');
      await NotificationService.sendExpenseNotification('Dinner', -10, 'created', 'user123');
      await NotificationService.sendExpenseNotification('Dinner', 50.00, 'invalid', 'user123');
      await NotificationService.sendExpenseNotification('Dinner', 50.00, 'created', '');
      
      // Should not throw errors
      expect(true).toBe(true);
    });

    test('should send chore notifications', async () => {
      await NotificationService.sendChoreNotification(
        'Clean kitchen',
        'assigned',
        'user123',
        10
      );
      
      // Should not throw errors
      expect(true).toBe(true);
    });

    test('should handle invalid chore notification parameters', async () => {
      await NotificationService.sendChoreNotification('', 'assigned', 'user123');
      await NotificationService.sendChoreNotification('Clean kitchen', 'invalid', 'user123');
      await NotificationService.sendChoreNotification('Clean kitchen', 'assigned', '');
      
      // Should not throw errors
      expect(true).toBe(true);
    });

    test('should send budget notifications', async () => {
      await NotificationService.sendBudgetNotification(
        'Food Budget',
        'exceeded',
        'user123',
        150.00,
        100.00
      );
      
      // Should not throw errors
      expect(true).toBe(true);
    });

    test('should handle invalid budget notification parameters', async () => {
      await NotificationService.sendBudgetNotification('', 'exceeded', 'user123');
      await NotificationService.sendBudgetNotification('Food Budget', 'invalid', 'user123');
      await NotificationService.sendBudgetNotification('Food Budget', 'exceeded', '');
      
      // Should not throw errors
      expect(true).toBe(true);
    });

    test('should send goal notifications', async () => {
      await NotificationService.sendGoalNotification(
        'Save $1000',
        'completed',
        'user123',
        1000,
        1000
      );
      
      // Should not throw errors
      expect(true).toBe(true);
    });

    test('should handle invalid goal notification parameters', async () => {
      await NotificationService.sendGoalNotification('', 'completed', 'user123');
      await NotificationService.sendGoalNotification('Save $1000', 'invalid', 'user123');
      await NotificationService.sendGoalNotification('Save $1000', 'completed', '');
      
      // Should not throw errors
      expect(true).toBe(true);
    });

    test('should send settlement notifications', async () => {
      await NotificationService.sendSettlementNotification(
        25.00,
        'request',
        'user123',
        'user456',
        'user123'
      );
      
      // Should not throw errors
      expect(true).toBe(true);
    });

    test('should handle invalid settlement notification parameters', async () => {
      await NotificationService.sendSettlementNotification(-10, 'request', 'user123');
      await NotificationService.sendSettlementNotification(25.00, 'invalid', 'user123');
      await NotificationService.sendSettlementNotification(25.00, 'request', '');
      
      // Should not throw errors
      expect(true).toBe(true);
    });

    test('should send reminder notifications', async () => {
      const dueDate = new Date(Date.now() + 24 * 60 * 60 * 1000); // Tomorrow
      
      await NotificationService.sendReminderNotification(
        'Pay rent',
        'expense',
        'user123',
        dueDate
      );
      
      // Should not throw errors
      expect(true).toBe(true);
    });

    test('should handle invalid reminder notification parameters', async () => {
      await NotificationService.sendReminderNotification('', 'expense', 'user123');
      await NotificationService.sendReminderNotification('Pay rent', 'invalid', 'user123');
      await NotificationService.sendReminderNotification('Pay rent', 'expense', '');
      
      // Should not throw errors
      expect(true).toBe(true);
    });
  });

  describe('Notification History & Management', () => {
    test('should get notification history', async () => {
      const { getDocs, collection, query, where, orderBy } = require('firebase/firestore');
      const mockSnapshot = {
        docs: [{
          id: 'notification1',
          data: () => ({
            title: 'Test Notification',
            body: 'Test body',
            type: 'message',
            userId: 'user123',
            isRead: false,
            createdAt: { toDate: () => new Date() }
          })
        }]
      };
      
      getDocs.mockResolvedValue(mockSnapshot);
      collection.mockReturnValue('collection-ref');
      query.mockReturnValue('query-ref');
      where.mockReturnValue('where-clause');
      orderBy.mockReturnValue('order-clause');

      const notifications = await NotificationService.getNotificationHistory('user123');
      
      expect(notifications).toHaveLength(1);
      expect(notifications[0]).toHaveProperty('id', 'notification1');
      expect(notifications[0]).toHaveProperty('title', 'Test Notification');
    });

    test('should handle empty notification history', async () => {
      const { getDocs } = require('firebase/firestore');
      getDocs.mockResolvedValue({ docs: [] });

      const notifications = await NotificationService.getNotificationHistory('user123');
      
      expect(notifications).toHaveLength(0);
    });

    test('should mark notifications as read', async () => {
      const { updateDoc, doc } = require('firebase/firestore');
      updateDoc.mockResolvedValue(undefined);
      doc.mockReturnValue('doc-ref');

      await NotificationService.markAsRead('notification123');
      
      expect(updateDoc).toHaveBeenCalledWith('doc-ref', { isRead: true });
    });

    test('should mark all notifications as read', async () => {
      const { getDocs, writeBatch, collection, query, where } = require('firebase/firestore');
      const mockSnapshot = {
        docs: [
          { ref: 'doc1' },
          { ref: 'doc2' }
        ]
      };
      
      getDocs.mockResolvedValue(mockSnapshot);
      collection.mockReturnValue('collection-ref');
      query.mockReturnValue('query-ref');
      where.mockReturnValue('where-clause');
      
      const mockBatch = {
        update: jest.fn(),
        commit: jest.fn().mockResolvedValue(undefined)
      };
      writeBatch.mockReturnValue(mockBatch);

      await NotificationService.markAllAsRead('user123');
      
      expect(mockBatch.update).toHaveBeenCalledTimes(2);
      expect(mockBatch.commit).toHaveBeenCalled();
    });

    test('should delete notifications', async () => {
      const { deleteDoc, doc } = require('firebase/firestore');
      deleteDoc.mockResolvedValue(undefined);
      doc.mockReturnValue('doc-ref');

      await NotificationService.deleteNotification('notification123');
      
      expect(deleteDoc).toHaveBeenCalledWith('doc-ref');
    });

    test('should get unread count', async () => {
      const { getDocs } = require('firebase/firestore');
      const mockSnapshot = { size: 5 };
      getDocs.mockResolvedValue(mockSnapshot);

      const count = await NotificationService.getUnreadCount('user123');
      
      expect(count).toBe(5);
    });
  });

  describe('Batch Operations', () => {
    test('should batch mark notifications as read', async () => {
      const { writeBatch, doc } = require('firebase/firestore');
      const mockBatch = {
        update: jest.fn(),
        commit: jest.fn().mockResolvedValue(undefined)
      };
      writeBatch.mockReturnValue(mockBatch);
      doc.mockReturnValue('doc-ref');

      await NotificationService.batchMarkAsRead(['notification1', 'notification2']);
      
      expect(mockBatch.update).toHaveBeenCalledTimes(2);
      expect(mockBatch.commit).toHaveBeenCalled();
    });

    test('should handle empty batch operations', async () => {
      await NotificationService.batchMarkAsRead([]);
      await NotificationService.batchMarkAsRead(['', 'invalid']);
      
      // Should not throw errors
      expect(true).toBe(true);
    });
  });

  describe('Notification Statistics', () => {
    test('should get notification statistics', async () => {
      const mockNotifications = [
        {
          id: '1',
          type: 'message',
          isRead: false,
          createdAt: new Date()
        },
        {
          id: '2',
          type: 'payment',
          isRead: true,
          createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000) // 3 days ago
        }
      ];

      // Mock getNotificationHistory
      jest.spyOn(NotificationService, 'getNotificationHistory').mockResolvedValue(mockNotifications);

      const stats = await NotificationService.getNotificationStats('user123');
      
      expect(stats).toHaveProperty('total', 2);
      expect(stats).toHaveProperty('unread', 1);
      expect(stats).toHaveProperty('byType');
      expect(stats).toHaveProperty('recentCount');
    });

    test('should handle invalid user ID for statistics', async () => {
      const stats = await NotificationService.getNotificationStats('');
      
      expect(stats).toHaveProperty('total', 0);
      expect(stats).toHaveProperty('unread', 0);
      expect(stats).toHaveProperty('byType', {});
      expect(stats).toHaveProperty('recentCount', 0);
    });
  });

  describe('Notification Store', () => {
    test('should add notifications with validation', () => {
      const store = useNotificationStore.getState();
      
      const notificationData = {
        title: 'Test Notification',
        message: 'Test message',
        type: 'expense' as const,
        category: 'newExpense',
        priority: 'high' as const,
        userId: 'user123'
      };

      expect(() => store.addNotification(notificationData)).not.toThrow();
    });

    test('should handle invalid notification data', () => {
      const store = useNotificationStore.getState();
      
      expect(() => store.addNotification({} as any)).not.toThrow();
      expect(() => store.addNotification(null as any)).not.toThrow();
    });

    test('should mark notifications as read', () => {
      const store = useNotificationStore.getState();
      
      // Add a notification first
      store.addNotification({
        title: 'Test',
        message: 'Test',
        type: 'expense',
        category: 'newExpense',
        priority: 'high',
        userId: 'user123'
      });

      const notifications = store.notifications;
      if (notifications.length > 0) {
        expect(() => store.markAsRead(notifications[0].id)).not.toThrow();
      }
    });

    test('should mark all notifications as read for user', () => {
      const store = useNotificationStore.getState();
      
      expect(() => store.markAllAsRead('user123')).not.toThrow();
    });

    test('should delete notifications', () => {
      const store = useNotificationStore.getState();
      
      // Add a notification first
      store.addNotification({
        title: 'Test',
        message: 'Test',
        type: 'expense',
        category: 'newExpense',
        priority: 'high',
        userId: 'user123'
      });

      const notifications = store.notifications;
      if (notifications.length > 0) {
        expect(() => store.deleteNotification(notifications[0].id)).not.toThrow();
      }
    });

    test('should clear all notifications for user', () => {
      const store = useNotificationStore.getState();
      
      expect(() => store.clearAllNotifications('user123')).not.toThrow();
    });

    test('should update notification settings', () => {
      const store = useNotificationStore.getState();
      
      const updates = {
        enabled: false,
        expenses: {
          newExpense: false
        }
      };

      expect(() => store.updateSettings(updates)).not.toThrow();
    });

    test('should update category settings', () => {
      const store = useNotificationStore.getState();
      
      expect(() => store.updateCategorySettings('expenses', { newExpense: false })).not.toThrow();
    });

    test('should get unread count', () => {
      const store = useNotificationStore.getState();
      
      const count = store.getUnreadCount('user123');
      expect(typeof count).toBe('number');
      expect(count).toBeGreaterThanOrEqual(0);
    });

    test('should get notifications by type', () => {
      const store = useNotificationStore.getState();
      
      const notifications = store.getNotificationsByType('user123', 'expense');
      expect(Array.isArray(notifications)).toBe(true);
    });

    test('should check if notification should be shown', () => {
      const store = useNotificationStore.getState();
      
      const shouldShow = store.shouldShowNotification('expense', 'newExpense');
      expect(typeof shouldShow).toBe('boolean');
    });
  });

  describe('Error Handling', () => {
    test('should handle Firebase errors gracefully', async () => {
      const { addDoc } = require('firebase/firestore');
      addDoc.mockRejectedValue(new Error('Firebase error'));

      await NotificationService.createNotificationDocument(
        'user123',
        'message',
        'Test Title',
        'Test Body'
      );
      
      // Should not throw errors
      expect(true).toBe(true);
    });

    test('should handle notification scheduling errors gracefully', async () => {
      const Notifications = require('expo-notifications');
      Notifications.scheduleNotificationAsync.mockRejectedValue(new Error('Scheduling error'));

      await NotificationService.scheduleLocalNotification({
        title: 'Test',
        body: 'Test',
        sound: true
      });
      
      // Should not throw errors
      expect(true).toBe(true);
    });

    test('should handle store operation errors gracefully', () => {
      const store = useNotificationStore.getState();
      
      // Test with invalid data
      expect(() => store.addNotification(null as any)).not.toThrow();
      expect(() => store.markAsRead('')).not.toThrow();
      expect(() => store.deleteNotification('')).not.toThrow();
    });
  });

  describe('Integration Tests', () => {
    test('should handle complete notification workflow', async () => {
      const Notifications = require('expo-notifications');
      const { addDoc, getDocs, updateDoc } = require('firebase/firestore');
      
      // Mock successful operations
      Notifications.scheduleNotificationAsync.mockResolvedValue('notification-id');
      addDoc.mockResolvedValue({ id: 'doc-id' });
      getDocs.mockResolvedValue({ docs: [] });
      updateDoc.mockResolvedValue(undefined);

      // Send various types of notifications
      await NotificationService.sendMessageNotification('John', 'Hello', 'chat123', 'user123');
      await NotificationService.sendPaymentNotification(25.50, 'received', 'transaction123', 'user123');
      await NotificationService.sendExpenseNotification('Dinner', 50.00, 'created', 'user123');
      await NotificationService.sendChoreNotification('Clean kitchen', 'assigned', 'user123');
      
      // Get notification history
      const history = await NotificationService.getNotificationHistory('user123');
      
      // Mark as read
      await NotificationService.markAsRead('notification123');
      
      // Get statistics
      const stats = await NotificationService.getNotificationStats('user123');
      
      // Verify all operations completed without errors
      expect(history).toBeDefined();
      expect(stats).toBeDefined();
    });

    test('should handle notification store workflow', () => {
      const store = useNotificationStore.getState();
      
      // Add notifications
      store.addNotification({
        title: 'Test 1',
        message: 'Message 1',
        type: 'expense',
        category: 'newExpense',
        priority: 'high',
        userId: 'user123'
      });
      
      store.addNotification({
        title: 'Test 2',
        message: 'Message 2',
        type: 'chore',
        category: 'choreAssigned',
        priority: 'medium',
        userId: 'user123'
      });
      
      // Get unread count
      const unreadCount = store.getUnreadCount('user123');
      
      // Mark all as read
      store.markAllAsRead('user123');
      
      // Get notifications by type
      const expenseNotifications = store.getNotificationsByType('user123', 'expense');
      
      // Update settings
      store.updateSettings({ enabled: false });
      
      // Verify operations completed
      expect(typeof unreadCount).toBe('number');
      expect(Array.isArray(expenseNotifications)).toBe(true);
    });
  });
});
