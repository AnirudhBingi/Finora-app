/**
 * Session Management Service Tests
 * 
 * Comprehensive test suite for session management service
 * including automatic timeouts, device tracking, and security monitoring.
 */

import { sessionManagementService, SessionManagementService, SessionInfo, SessionStatus, SessionSecurityLevel, SessionSettings } from '../sessionManagementService';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { doc, setDoc, getDoc, deleteDoc, collection, query, where, getDocs, orderBy } from 'firebase/firestore';

// Mock dependencies
jest.mock('@react-native-async-storage/async-storage');
jest.mock('firebase/firestore');
jest.mock('../firebase');

const mockAsyncStorage = AsyncStorage as jest.Mocked<typeof AsyncStorage>;
const mockSetDoc = setDoc as jest.MockedFunction<typeof setDoc>;
const mockGetDoc = getDoc as jest.MockedFunction<typeof getDoc>;
const mockDeleteDoc = deleteDoc as jest.MockedFunction<typeof deleteDoc>;
const mockCollection = collection as jest.MockedFunction<typeof collection>;
const mockQuery = query as jest.MockedFunction<typeof query>;
const mockGetDocs = getDocs as jest.MockedFunction<typeof getDocs>;

describe('SessionManagementService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Reset singleton instance
    (SessionManagementService as any).instance = undefined;
    // Clear timers
    jest.clearAllTimers();
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe('Singleton Pattern', () => {
    test('should return same instance', () => {
      const instance1 = SessionManagementService.getInstance();
      const instance2 = SessionManagementService.getInstance();
      expect(instance1).toBe(instance2);
    });
  });

  describe('Session Creation', () => {
    test('should create new session successfully', async () => {
      const userId = 'test-user-id';
      const deviceInfo = {
        deviceId: 'device123',
        platform: 'ios',
        version: '15.0',
        model: 'iPhone 13',
        manufacturer: 'Apple',
      };
      const loginMethod = 'password';

      mockSetDoc.mockResolvedValue();
      mockAsyncStorage.setItem.mockResolvedValue();

      const session = await sessionManagementService.createSession(userId, deviceInfo, loginMethod);
      
      expect(session.userId).toBe(userId);
      expect(session.deviceId).toBe('device123');
      expect(session.status).toBe('active');
      expect(session.securityLevel).toBe('low');
      expect(session.metadata.loginMethod).toBe('password');
      expect(mockSetDoc).toHaveBeenCalled();
      expect(mockAsyncStorage.setItem).toHaveBeenCalled();
    });

    test('should create session with biometric login', async () => {
      const userId = 'test-user-id';
      const deviceInfo = { deviceId: 'device123', platform: 'ios' };
      const loginMethod = 'biometric';
      const metadata = { biometricUsed: true };

      mockSetDoc.mockResolvedValue();
      mockAsyncStorage.setItem.mockResolvedValue();

      const session = await sessionManagementService.createSession(userId, deviceInfo, loginMethod, metadata);
      
      expect(session.metadata.biometricUsed).toBe(true);
      expect(session.securityLevel).toBe('high');
    });

    test('should create session with 2FA', async () => {
      const userId = 'test-user-id';
      const deviceInfo = { deviceId: 'device123', platform: 'ios' };
      const loginMethod = 'password';
      const metadata = { twoFactorUsed: true };

      mockSetDoc.mockResolvedValue();
      mockAsyncStorage.setItem.mockResolvedValue();

      const session = await sessionManagementService.createSession(userId, deviceInfo, loginMethod, metadata);
      
      expect(session.metadata.twoFactorUsed).toBe(true);
      expect(session.securityLevel).toBe('medium');
    });

    test('should fail with invalid input', async () => {
      await expect(sessionManagementService.createSession('', {})).rejects.toThrow('User ID is required');
    });

    test('should handle session creation errors gracefully', async () => {
      jest.spyOn(console, 'error').mockImplementation(() => {});
      mockSetDoc.mockRejectedValue(new Error('Firebase error'));

      await expect(sessionManagementService.createSession('test-user', {})).rejects.toThrow();
    });
  });

  describe('Session Activity', () => {
    test('should update session activity', async () => {
      const userId = 'test-user-id';
      const deviceInfo = { deviceId: 'device123', platform: 'ios' };

      // Create session first
      mockSetDoc.mockResolvedValue();
      mockAsyncStorage.setItem.mockResolvedValue();

      await sessionManagementService.createSession(userId, deviceInfo);
      
      // Update activity
      await sessionManagementService.updateSessionActivity('user_action', { action: 'button_click' });
      
      expect(mockSetDoc).toHaveBeenCalledTimes(2); // Once for creation, once for activity update
      expect(mockAsyncStorage.setItem).toHaveBeenCalledTimes(2);
    });

    test('should handle activity update when no session', async () => {
      await sessionManagementService.updateSessionActivity('user_action');
      
      // Should not throw error
      expect(mockSetDoc).not.toHaveBeenCalled();
    });

    test('should handle activity update errors gracefully', async () => {
      jest.spyOn(console, 'error').mockImplementation(() => {});
      
      const userId = 'test-user-id';
      const deviceInfo = { deviceId: 'device123', platform: 'ios' };

      mockSetDoc.mockResolvedValue();
      mockAsyncStorage.setItem.mockResolvedValue();

      await sessionManagementService.createSession(userId, deviceInfo);
      
      // Mock error on activity update
      mockSetDoc.mockRejectedValueOnce(new Error('Firebase error'));
      
      await sessionManagementService.updateSessionActivity('user_action');
      
      // Should not throw error
    });
  });

  describe('Session Extension', () => {
    test('should extend session successfully', async () => {
      const userId = 'test-user-id';
      const deviceInfo = { deviceId: 'device123', platform: 'ios' };

      mockSetDoc.mockResolvedValue();
      mockAsyncStorage.setItem.mockResolvedValue();

      await sessionManagementService.createSession(userId, deviceInfo);
      
      const result = await sessionManagementService.extendSession(60);
      
      expect(result).toBe(true);
      expect(mockSetDoc).toHaveBeenCalledTimes(2); // Once for creation, once for extension
    });

    test('should return false when no active session', async () => {
      const result = await sessionManagementService.extendSession();
      
      expect(result).toBe(false);
    });

    test('should handle extension errors gracefully', async () => {
      jest.spyOn(console, 'error').mockImplementation(() => {});
      
      const userId = 'test-user-id';
      const deviceInfo = { deviceId: 'device123', platform: 'ios' };

      mockSetDoc.mockResolvedValue();
      mockAsyncStorage.setItem.mockResolvedValue();

      await sessionManagementService.createSession(userId, deviceInfo);
      
      // Mock error on extension
      mockSetDoc.mockRejectedValueOnce(new Error('Firebase error'));
      
      const result = await sessionManagementService.extendSession();
      
      expect(result).toBe(false);
    });
  });

  describe('Session Termination', () => {
    test('should terminate session successfully', async () => {
      const userId = 'test-user-id';
      const deviceInfo = { deviceId: 'device123', platform: 'ios' };

      mockSetDoc.mockResolvedValue();
      mockAsyncStorage.setItem.mockResolvedValue();
      mockAsyncStorage.removeItem.mockResolvedValue();

      await sessionManagementService.createSession(userId, deviceInfo);
      
      await sessionManagementService.terminateSession('user_logout');
      
      expect(mockSetDoc).toHaveBeenCalledTimes(2); // Once for creation, once for termination
      expect(mockAsyncStorage.removeItem).toHaveBeenCalled();
    });

    test('should handle termination when no active session', async () => {
      await sessionManagementService.terminateSession();
      
      // Should not throw error
      expect(mockSetDoc).not.toHaveBeenCalled();
    });

    test('should handle termination errors gracefully', async () => {
      jest.spyOn(console, 'error').mockImplementation(() => {});
      
      const userId = 'test-user-id';
      const deviceInfo = { deviceId: 'device123', platform: 'ios' };

      mockSetDoc.mockResolvedValue();
      mockAsyncStorage.setItem.mockResolvedValue();

      await sessionManagementService.createSession(userId, deviceInfo);
      
      // Mock error on termination
      mockSetDoc.mockRejectedValueOnce(new Error('Firebase error'));
      
      await sessionManagementService.terminateSession();
      
      // Should not throw error
    });
  });

  describe('Session Suspension', () => {
    test('should suspend session successfully', async () => {
      const userId = 'test-user-id';
      const deviceInfo = { deviceId: 'device123', platform: 'ios' };

      mockSetDoc.mockResolvedValue();
      mockAsyncStorage.setItem.mockResolvedValue();

      await sessionManagementService.createSession(userId, deviceInfo);
      
      await sessionManagementService.suspendSession('suspicious_activity', 'high');
      
      expect(mockSetDoc).toHaveBeenCalledTimes(2); // Once for creation, once for suspension
    });

    test('should handle suspension when no active session', async () => {
      await sessionManagementService.suspendSession('test_reason');
      
      // Should not throw error
      expect(mockSetDoc).not.toHaveBeenCalled();
    });

    test('should handle suspension errors gracefully', async () => {
      jest.spyOn(console, 'error').mockImplementation(() => {});
      
      const userId = 'test-user-id';
      const deviceInfo = { deviceId: 'device123', platform: 'ios' };

      mockSetDoc.mockResolvedValue();
      mockAsyncStorage.setItem.mockResolvedValue();

      await sessionManagementService.createSession(userId, deviceInfo);
      
      // Mock error on suspension
      mockSetDoc.mockRejectedValueOnce(new Error('Firebase error'));
      
      await sessionManagementService.suspendSession('test_reason');
      
      // Should not throw error
    });
  });

  describe('Session Validation', () => {
    test('should validate active session', async () => {
      const userId = 'test-user-id';
      const deviceInfo = { deviceId: 'device123', platform: 'ios' };

      mockSetDoc.mockResolvedValue();
      mockAsyncStorage.setItem.mockResolvedValue();

      await sessionManagementService.createSession(userId, deviceInfo);
      
      const isValid = await sessionManagementService.isSessionValid();
      
      expect(isValid).toBe(true);
    });

    test('should invalidate expired session', async () => {
      const userId = 'test-user-id';
      const deviceInfo = { deviceId: 'device123', platform: 'ios' };

      mockSetDoc.mockResolvedValue();
      mockAsyncStorage.setItem.mockResolvedValue();
      mockAsyncStorage.removeItem.mockResolvedValue();

      await sessionManagementService.createSession(userId, deviceInfo);
      
      // Fast forward time to expire session
      jest.advanceTimersByTime(31 * 60 * 1000); // 31 minutes
      
      const isValid = await sessionManagementService.isSessionValid();
      
      expect(isValid).toBe(false);
    });

    test('should invalidate terminated session', async () => {
      const userId = 'test-user-id';
      const deviceInfo = { deviceId: 'device123', platform: 'ios' };

      mockSetDoc.mockResolvedValue();
      mockAsyncStorage.setItem.mockResolvedValue();
      mockAsyncStorage.removeItem.mockResolvedValue();

      await sessionManagementService.createSession(userId, deviceInfo);
      await sessionManagementService.terminateSession();
      
      const isValid = await sessionManagementService.isSessionValid();
      
      expect(isValid).toBe(false);
    });

    test('should return false when no session', async () => {
      const isValid = await sessionManagementService.isSessionValid();
      
      expect(isValid).toBe(false);
    });
  });

  describe('Session Retrieval', () => {
    test('should get current session', async () => {
      const userId = 'test-user-id';
      const deviceInfo = { deviceId: 'device123', platform: 'ios' };

      mockSetDoc.mockResolvedValue();
      mockAsyncStorage.setItem.mockResolvedValue();

      await sessionManagementService.createSession(userId, deviceInfo);
      
      const session = sessionManagementService.getCurrentSession();
      
      expect(session).not.toBeNull();
      expect(session?.userId).toBe(userId);
      expect(session?.status).toBe('active');
    });

    test('should return null when no current session', () => {
      const session = sessionManagementService.getCurrentSession();
      
      expect(session).toBeNull();
    });

    test('should get active sessions for user', async () => {
      const userId = 'test-user-id';
      
      const mockQuerySnapshot = {
        forEach: jest.fn((callback) => {
          callback({
            id: 'session1',
            data: () => ({
              userId,
              deviceId: 'device123',
              deviceInfo: { platform: 'ios' },
              status: 'active',
              securityLevel: 'low',
              createdAt: { toDate: () => new Date() },
              lastActivity: { toDate: () => new Date() },
              expiresAt: { toDate: () => new Date(Date.now() + 30 * 60 * 1000) },
              metadata: {},
            }),
          });
        }),
      };

      mockCollection.mockReturnValue({} as any);
      mockQuery.mockReturnValue({} as any);
      mockGetDocs.mockResolvedValue(mockQuerySnapshot as any);

      const sessions = await sessionManagementService.getActiveSessions(userId);
      
      expect(sessions).toHaveLength(1);
      expect(sessions[0].userId).toBe(userId);
      expect(sessions[0].status).toBe('active');
    });

    test('should handle get active sessions errors gracefully', async () => {
      jest.spyOn(console, 'error').mockImplementation(() => {});
      mockGetDocs.mockRejectedValue(new Error('Firebase error'));

      const sessions = await sessionManagementService.getActiveSessions('test-user');
      
      expect(sessions).toEqual([]);
    });
  });

  describe('Session Management', () => {
    test('should terminate all sessions for user', async () => {
      const userId = 'test-user-id';
      
      const mockQuerySnapshot = {
        forEach: jest.fn((callback) => {
          callback({
            id: 'session1',
            data: () => ({
              userId,
              deviceId: 'device123',
              deviceInfo: { platform: 'ios' },
              status: 'active',
              securityLevel: 'low',
              createdAt: { toDate: () => new Date() },
              lastActivity: { toDate: () => new Date() },
              expiresAt: { toDate: () => new Date(Date.now() + 30 * 60 * 1000) },
              metadata: {},
            }),
          });
        }),
      };

      mockCollection.mockReturnValue({} as any);
      mockQuery.mockReturnValue({} as any);
      mockGetDocs.mockResolvedValue(mockQuerySnapshot as any);
      mockSetDoc.mockResolvedValue();

      await sessionManagementService.terminateAllSessions(userId, 'security_logout');
      
      expect(mockSetDoc).toHaveBeenCalled();
    });

    test('should handle terminate all sessions errors gracefully', async () => {
      jest.spyOn(console, 'error').mockImplementation(() => {});
      mockGetDocs.mockRejectedValue(new Error('Firebase error'));

      await sessionManagementService.terminateAllSessions('test-user');
      
      // Should not throw error
    });
  });

  describe('Session Settings', () => {
    test('should update session settings', async () => {
      const userId = 'test-user-id';
      const updates = {
        sessionTimeout: 60,
        autoLogout: false,
        maxConcurrentSessions: 5,
      };

      mockSetDoc.mockResolvedValue();
      mockAsyncStorage.setItem.mockResolvedValue();

      const result = await sessionManagementService.updateSessionSettings(userId, updates);
      
      expect(result).toBe(true);
      expect(mockSetDoc).toHaveBeenCalled();
      expect(mockAsyncStorage.setItem).toHaveBeenCalled();
    });

    test('should get session settings', async () => {
      const mockSettings: SessionSettings = {
        userId: 'test-user',
        sessionTimeout: 30,
        autoLogout: true,
        deviceTracking: true,
        locationTracking: false,
        securityMonitoring: true,
        maxConcurrentSessions: 3,
        requireReauthForSensitiveActions: true,
        biometricTimeout: 5,
        twoFactorTimeout: 10,
        lastUpdated: new Date(),
      };

      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(mockSettings));

      const settings = await sessionManagementService.getSessionSettings();
      
      expect(settings).toEqual(mockSettings);
    });

    test('should return null when no settings', async () => {
      mockAsyncStorage.getItem.mockResolvedValue(null);

      const settings = await sessionManagementService.getSessionSettings();
      
      expect(settings).toBeNull();
    });

    test('should handle settings update errors gracefully', async () => {
      jest.spyOn(console, 'error').mockImplementation(() => {});
      mockSetDoc.mockRejectedValue(new Error('Firebase error'));

      const result = await sessionManagementService.updateSessionSettings('test-user', {});
      
      expect(result).toBe(false);
    });
  });

  describe('Data Management', () => {
    test('should clear session data', async () => {
      mockAsyncStorage.removeItem.mockResolvedValue();

      await sessionManagementService.clearSessionData();
      
      expect(mockAsyncStorage.removeItem).toHaveBeenCalledTimes(4);
    });

    test('should handle clear data errors gracefully', async () => {
      jest.spyOn(console, 'error').mockImplementation(() => {});
      mockAsyncStorage.removeItem.mockRejectedValue(new Error('Storage error'));

      await sessionManagementService.clearSessionData();
      
      expect(mockAsyncStorage.removeItem).toHaveBeenCalled();
    });
  });

  describe('Error Handling', () => {
    test('should handle AsyncStorage errors gracefully', async () => {
      jest.spyOn(console, 'error').mockImplementation(() => {});
      mockAsyncStorage.getItem.mockRejectedValue(new Error('Storage error'));

      const settings = await sessionManagementService.getSessionSettings();
      
      expect(settings).toBeNull();
    });

    test('should handle Firebase errors gracefully', async () => {
      jest.spyOn(console, 'error').mockImplementation(() => {});
      mockSetDoc.mockRejectedValue(new Error('Firebase error'));

      const result = await sessionManagementService.updateSessionSettings('test-user', {});
      
      expect(result).toBe(false);
    });

    test('should handle missing data gracefully', async () => {
      mockAsyncStorage.getItem.mockResolvedValue(null);

      const session = sessionManagementService.getCurrentSession();
      
      expect(session).toBeNull();
    });
  });

  describe('Security Tests', () => {
    test('should not expose sensitive data', async () => {
      const userId = 'test-user-id';
      const deviceInfo = { deviceId: 'device123', platform: 'ios' };

      mockSetDoc.mockResolvedValue();
      mockAsyncStorage.setItem.mockResolvedValue();

      const session = await sessionManagementService.createSession(userId, deviceInfo);
      
      // Should not contain sensitive information
      expect(session.metadata).not.toHaveProperty('privateKey');
      expect(session.metadata).not.toHaveProperty('secret');
      expect(session.metadata).not.toHaveProperty('token');
    });

    test('should handle invalid input gracefully', async () => {
      await expect(sessionManagementService.createSession('', {})).rejects.toThrow('User ID is required');
    });

    test('should validate user permissions', async () => {
      const result = await sessionManagementService.updateSessionSettings('', {});
      
      expect(result).toBe(false);
    });
  });

  describe('Integration Tests', () => {
    test('should handle complete session lifecycle', async () => {
      const userId = 'test-user-id';
      const deviceInfo = { deviceId: 'device123', platform: 'ios' };

      mockSetDoc.mockResolvedValue();
      mockAsyncStorage.setItem.mockResolvedValue();
      mockAsyncStorage.removeItem.mockResolvedValue();

      // Create session
      const session = await sessionManagementService.createSession(userId, deviceInfo);
      expect(session.status).toBe('active');

      // Update activity
      await sessionManagementService.updateSessionActivity('user_action');
      
      // Extend session
      const extended = await sessionManagementService.extendSession(60);
      expect(extended).toBe(true);

      // Check validity
      const isValid = await sessionManagementService.isSessionValid();
      expect(isValid).toBe(true);

      // Terminate session
      await sessionManagementService.terminateSession('user_logout');
      
      // Check validity after termination
      const isValidAfter = await sessionManagementService.isSessionValid();
      expect(isValidAfter).toBe(false);
    });

    test('should handle session timeout', async () => {
      const userId = 'test-user-id';
      const deviceInfo = { deviceId: 'device123', platform: 'ios' };

      mockSetDoc.mockResolvedValue();
      mockAsyncStorage.setItem.mockResolvedValue();
      mockAsyncStorage.removeItem.mockResolvedValue();

      await sessionManagementService.createSession(userId, deviceInfo);
      
      // Fast forward time to trigger timeout
      jest.advanceTimersByTime(31 * 60 * 1000); // 31 minutes
      
      // Session should be terminated
      const isValid = await sessionManagementService.isSessionValid();
      expect(isValid).toBe(false);
    });
  });

  describe('Performance Tests', () => {
    test('should handle rapid activity updates', async () => {
      const userId = 'test-user-id';
      const deviceInfo = { deviceId: 'device123', platform: 'ios' };

      mockSetDoc.mockResolvedValue();
      mockAsyncStorage.setItem.mockResolvedValue();

      await sessionManagementService.createSession(userId, deviceInfo);
      
      const promises = Array.from({ length: 10 }, (_, i) => 
        sessionManagementService.updateSessionActivity(`activity_${i}`)
      );

      await Promise.all(promises);
      
      expect(mockSetDoc).toHaveBeenCalledTimes(11); // 1 for creation + 10 for activities
    });

    test('should handle concurrent session operations', async () => {
      const userId = 'test-user-id';
      const deviceInfo = { deviceId: 'device123', platform: 'ios' };

      mockSetDoc.mockResolvedValue();
      mockAsyncStorage.setItem.mockResolvedValue();

      const operations = [
        () => sessionManagementService.createSession(userId, deviceInfo),
        () => sessionManagementService.updateSessionActivity('activity1'),
        () => sessionManagementService.extendSession(60),
        () => sessionManagementService.isSessionValid(),
      ];

      const results = await Promise.all(operations.map(op => op()));
      
      expect(results).toHaveLength(4);
      expect(results[0]).toHaveProperty('status', 'active');
      expect(results[1]).toBeUndefined(); // updateSessionActivity returns void
      expect(results[2]).toBe(true);
      expect(results[3]).toBe(true);
    });
  });
});
