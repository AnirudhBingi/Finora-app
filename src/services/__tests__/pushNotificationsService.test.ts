import { pushNotificationsService } from '../pushNotificationsService';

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

// Mock Expo Notifications
jest.mock('expo-notifications', () => ({
  setNotificationHandler: jest.fn(),
  getPermissionsAsync: jest.fn(() => Promise.resolve({ status: 'granted' })),
  requestPermissionsAsync: jest.fn(() => Promise.resolve({ status: 'granted' })),
  getExpoPushTokenAsync: jest.fn(() => Promise.resolve({ data: 'mock-token' })),
  scheduleNotificationAsync: jest.fn(() => Promise.resolve('mock-notification-id')),
  cancelScheduledNotificationAsync: jest.fn(() => Promise.resolve()),
  cancelAllScheduledNotificationsAsync: jest.fn(() => Promise.resolve()),
  getBadgeCountAsync: jest.fn(() => Promise.resolve(0)),
  setBadgeCountAsync: jest.fn(() => Promise.resolve()),
  addNotificationReceivedListener: jest.fn(() => jest.fn()),
  addNotificationResponseReceivedListener: jest.fn(() => jest.fn()),
  removeNotificationSubscription: jest.fn(),
  AndroidImportance: {
    MIN: 1,
    LOW: 2,
    DEFAULT: 3,
    HIGH: 4,
    MAX: 5,
  },
  setNotificationChannelAsync: jest.fn(() => Promise.resolve()),
}));

// Mock Expo Device
jest.mock('expo-device', () => ({
  isDevice: true,
}));

// Mock Expo Constants
jest.mock('expo-constants', () => ({
  default: {
    expoConfig: {
      extra: {
        eas: {
          projectId: 'mock-project-id',
        },
      },
    },
  },
}));

// Mock Platform
jest.mock('react-native', () => ({
  Platform: {
    OS: 'android',
  },
}));

describe('PushNotificationsService', () => {
  const mockUserId = 'test-user-123';
  const mockTemplateId = 'expense-reminder';
  const mockData = { amount: 100, category: 'food' };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('registerForPushNotifications', () => {
    it('should register for push notifications successfully', async () => {
      const result = await pushNotificationsService.registerForPushNotifications();
      expect(result).toBeDefined();
    });
  });

  describe('sendPushNotification', () => {
    it('should send push notification successfully', async () => {
      const result = await pushNotificationsService.sendPushNotification(mockUserId, mockTemplateId, mockData);
      expect(result).toBeDefined();
    });

    it('should handle missing parameters', async () => {
      const result = await pushNotificationsService.sendPushNotification('', mockTemplateId, mockData);
      expect(result).toBe(false);
    });
  });

  describe('sendScheduledNotification', () => {
    it('should send scheduled notification successfully', async () => {
      const triggerDate = new Date(Date.now() + 60000); // 1 minute from now
      const result = await pushNotificationsService.sendScheduledNotification(mockUserId, mockTemplateId, triggerDate, mockData);
      expect(result).toBeDefined();
    });

    it('should handle missing parameters', async () => {
      const result = await pushNotificationsService.sendScheduledNotification('', mockTemplateId, new Date(), mockData);
      expect(result).toBe(false);
    });
  });

  describe('sendBatchNotifications', () => {
    it('should send batch notifications successfully', async () => {
      const notifications = [
        { templateId: 'expense-reminder', data: { amount: 100 } },
        { templateId: 'budget-alert', data: { budget: 'food' } }
      ];
      const result = await pushNotificationsService.sendBatchNotifications(mockUserId, notifications);
      expect(result).toBeDefined();
      expect(result.success).toBeDefined();
      expect(result.failed).toBeDefined();
    });

    it('should handle empty notifications array', async () => {
      const result = await pushNotificationsService.sendBatchNotifications(mockUserId, []);
      expect(result.success).toBe(0);
      expect(result.failed).toBe(0);
    });
  });

  describe('getNotificationTemplates', () => {
    it('should get notification templates successfully', async () => {
      const result = await pushNotificationsService.getNotificationTemplates();
      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
    });

    it('should filter by category', async () => {
      const result = await pushNotificationsService.getNotificationTemplates('expense');
      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
    });
  });

  describe('getNotificationTemplate', () => {
    it('should get notification template successfully', async () => {
      const result = await pushNotificationsService.getNotificationTemplate(mockTemplateId);
      expect(result).toBeDefined();
    });

    it('should handle empty template ID', async () => {
      const result = await pushNotificationsService.getNotificationTemplate('');
      expect(result).toBeNull();
    });
  });

  describe('getNotificationSettings', () => {
    it('should get notification settings successfully', async () => {
      const result = await pushNotificationsService.getNotificationSettings(mockUserId);
      expect(result).toBeDefined();
    });

    it('should handle empty user ID', async () => {
      const result = await pushNotificationsService.getNotificationSettings('');
      expect(result).toBeNull();
    });
  });

  describe('updateNotificationSettings', () => {
    it('should update notification settings successfully', async () => {
      const mockSettings = { enablePushNotifications: true, quietHours: { enabled: true } };
      const result = await pushNotificationsService.updateNotificationSettings(mockUserId, mockSettings);
      expect(result).toBe(true);
    });

    it('should handle missing parameters', async () => {
      const result = await pushNotificationsService.updateNotificationSettings('', {});
      expect(result).toBe(false);
    });
  });

  describe('getNotificationHistory', () => {
    it('should get notification history successfully', async () => {
      const result = await pushNotificationsService.getNotificationHistory(mockUserId);
      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
    });

    it('should respect limit parameter', async () => {
      const result = await pushNotificationsService.getNotificationHistory(mockUserId, 10);
      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
    });

    it('should handle empty user ID', async () => {
      const result = await pushNotificationsService.getNotificationHistory('');
      expect(result).toEqual([]);
    });
  });

  describe('getNotificationAnalytics', () => {
    it('should get notification analytics successfully', async () => {
      const result = await pushNotificationsService.getNotificationAnalytics(mockUserId);
      expect(result).toBeDefined();
    });

    it('should handle empty user ID', async () => {
      const result = await pushNotificationsService.getNotificationAnalytics('');
      expect(result).toBeNull();
    });
  });

  describe('cancelNotification', () => {
    it('should cancel notification successfully', async () => {
      const result = await pushNotificationsService.cancelNotification('notification-123');
      expect(result).toBe(true);
    });

    it('should handle empty notification ID', async () => {
      const result = await pushNotificationsService.cancelNotification('');
      expect(result).toBe(false);
    });
  });

  describe('cancelAllNotifications', () => {
    it('should cancel all notifications successfully', async () => {
      const result = await pushNotificationsService.cancelAllNotifications();
      expect(result).toBe(true);
    });
  });

  describe('getBadgeCount', () => {
    it('should get badge count successfully', async () => {
      const result = await pushNotificationsService.getBadgeCount();
      expect(result).toBeDefined();
      expect(typeof result).toBe('number');
    });
  });

  describe('setBadgeCount', () => {
    it('should set badge count successfully', async () => {
      const result = await pushNotificationsService.setBadgeCount(5);
      expect(result).toBe(true);
    });
  });

  describe('Error Handling', () => {
    it('should handle service errors gracefully', async () => {
      // Test error handling by providing invalid data
      const result = await pushNotificationsService.sendPushNotification('invalid-user-id', '', null);
      expect(result).toBe(false);
    });
  });

  describe('Cleanup', () => {
    it('should cleanup resources', () => {
      expect(() => pushNotificationsService.destroy()).not.toThrow();
    });
  });
});
