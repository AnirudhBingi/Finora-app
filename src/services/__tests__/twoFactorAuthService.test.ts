/**
 * Two-Factor Authentication Service Tests
 * 
 * Comprehensive test suite for 2FA service including SMS/Email verification,
 * backup codes, security logging, and Firebase integration.
 */

import { twoFactorAuthService, TwoFactorAuthService, TwoFactorMethod, TwoFactorResult, TwoFactorSettings, BackupCode } from '../twoFactorAuthService';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { doc, setDoc, getDoc, deleteDoc } from 'firebase/firestore';

// Mock dependencies
jest.mock('@react-native-async-storage/async-storage');
jest.mock('firebase/firestore');
jest.mock('../firebase');

const mockAsyncStorage = AsyncStorage as jest.Mocked<typeof AsyncStorage>;
const mockSetDoc = setDoc as jest.MockedFunction<typeof setDoc>;
const mockGetDoc = getDoc as jest.MockedFunction<typeof getDoc>;
const mockDeleteDoc = deleteDoc as jest.MockedFunction<typeof deleteDoc>;

describe('TwoFactorAuthService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Reset singleton instance
    (TwoFactorAuthService as any).instance = undefined;
  });

  describe('Singleton Pattern', () => {
    test('should return same instance', () => {
      const instance1 = TwoFactorAuthService.getInstance();
      const instance2 = TwoFactorAuthService.getInstance();
      expect(instance1).toBe(instance2);
    });
  });

  describe('Enable Two-Factor Authentication', () => {
    test('should enable 2FA with SMS', async () => {
      const userId = 'test-user-id';
      const method: TwoFactorMethod = 'sms';
      const phoneNumber = '+1234567890';

      mockSetDoc.mockResolvedValue();
      mockAsyncStorage.setItem.mockResolvedValue();

      const result = await twoFactorAuthService.enableTwoFactor(userId, method, phoneNumber);
      
      expect(result.success).toBe(true);
      expect(result.verified).toBe(false);
      expect(result.error).toBeUndefined();
      expect(mockSetDoc).toHaveBeenCalled();
      expect(mockAsyncStorage.setItem).toHaveBeenCalled();
    });

    test('should enable 2FA with email', async () => {
      const userId = 'test-user-id';
      const method: TwoFactorMethod = 'email';
      const email = 'test@example.com';

      mockSetDoc.mockResolvedValue();
      mockAsyncStorage.setItem.mockResolvedValue();

      const result = await twoFactorAuthService.enableTwoFactor(userId, method, email);
      
      expect(result.success).toBe(true);
      expect(result.verified).toBe(false);
      expect(result.error).toBeUndefined();
    });

    test('should fail with invalid input', async () => {
      const result = await twoFactorAuthService.enableTwoFactor('', '', '');
      
      expect(result.success).toBe(false);
      expect(result.verified).toBe(false);
      expect(result.error).toBe('User ID is required');
    });

    test('should handle enable 2FA errors gracefully', async () => {
      jest.spyOn(console, 'error').mockImplementation(() => {});
      mockSetDoc.mockRejectedValue(new Error('Firebase error'));

      const result = await twoFactorAuthService.enableTwoFactor('test-user', 'sms', '+1234567890');
      
      expect(result.success).toBe(false);
      expect(result.verified).toBe(false);
      expect(result.error).toBeDefined();
    });
  });

  describe('Verify and Complete Setup', () => {
    test('should verify code and complete setup', async () => {
      const userId = 'test-user-id';
      const code = '123456';

      // Mock verification record
      const mockVerification = {
        id: `${userId}_${Date.now()}`,
        userId,
        method: 'sms' as TwoFactorMethod,
        code,
        expiresAt: new Date(Date.now() + 10 * 60 * 1000), // 10 minutes from now
        attempts: 0,
        maxAttempts: 3,
        verified: false,
        createdAt: new Date(),
      };

      // Mock temporary settings
      const mockTempSettings = {
        enabled: true,
        primaryMethod: 'sms' as TwoFactorMethod,
        backupMethods: [],
        smsEnabled: true,
        emailEnabled: false,
        totpEnabled: false,
        backupCodesEnabled: false,
        phoneNumber: '+1234567890',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockAsyncStorage.getItem
        .mockResolvedValueOnce(JSON.stringify(mockVerification)) // verification record
        .mockResolvedValueOnce(JSON.stringify(mockTempSettings)); // temp settings

      mockSetDoc.mockResolvedValue();
      mockAsyncStorage.setItem.mockResolvedValue();
      mockAsyncStorage.removeItem.mockResolvedValue();

      const result = await twoFactorAuthService.verifyAndCompleteSetup(userId, code);
      
      expect(result.success).toBe(true);
      expect(result.verified).toBe(true);
      expect(result.error).toBeUndefined();
    });

    test('should fail with invalid code', async () => {
      const userId = 'test-user-id';
      const code = '123456';
      const invalidCode = '654321';

      const mockVerification = {
        id: `${userId}_${Date.now()}`,
        userId,
        method: 'sms' as TwoFactorMethod,
        code,
        expiresAt: new Date(Date.now() + 10 * 60 * 1000),
        attempts: 0,
        maxAttempts: 3,
        verified: false,
        createdAt: new Date(),
      };

      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(mockVerification));
      mockAsyncStorage.setItem.mockResolvedValue();

      const result = await twoFactorAuthService.verifyAndCompleteSetup(userId, invalidCode);
      
      expect(result.success).toBe(false);
      expect(result.verified).toBe(false);
      expect(result.error).toBe('Invalid verification code');
      expect(result.remainingAttempts).toBe(2);
    });

    test('should fail with expired code', async () => {
      const userId = 'test-user-id';
      const code = '123456';

      const mockVerification = {
        id: `${userId}_${Date.now()}`,
        userId,
        method: 'sms' as TwoFactorMethod,
        code,
        expiresAt: new Date(Date.now() - 10 * 60 * 1000), // 10 minutes ago
        attempts: 0,
        maxAttempts: 3,
        verified: false,
        createdAt: new Date(),
      };

      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(mockVerification));

      const result = await twoFactorAuthService.verifyAndCompleteSetup(userId, code);
      
      expect(result.success).toBe(false);
      expect(result.verified).toBe(false);
      expect(result.error).toBe('Verification code has expired');
    });

    test('should fail with too many attempts', async () => {
      const userId = 'test-user-id';
      const code = '123456';

      const mockVerification = {
        id: `${userId}_${Date.now()}`,
        userId,
        method: 'sms' as TwoFactorMethod,
        code,
        expiresAt: new Date(Date.now() + 10 * 60 * 1000),
        attempts: 3,
        maxAttempts: 3,
        verified: false,
        createdAt: new Date(),
      };

      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(mockVerification));

      const result = await twoFactorAuthService.verifyAndCompleteSetup(userId, code);
      
      expect(result.success).toBe(false);
      expect(result.verified).toBe(false);
      expect(result.error).toBe('Too many attempts');
    });
  });

  describe('Disable Two-Factor Authentication', () => {
    test('should disable 2FA successfully', async () => {
      const userId = 'test-user-id';

      mockSetDoc.mockResolvedValue();
      mockAsyncStorage.removeItem.mockResolvedValue();

      const result = await twoFactorAuthService.disableTwoFactor(userId);
      
      expect(result.success).toBe(true);
      expect(result.verified).toBe(true);
      expect(result.error).toBeUndefined();
      expect(mockSetDoc).toHaveBeenCalled();
      expect(mockAsyncStorage.removeItem).toHaveBeenCalledTimes(3);
    });

    test('should fail with invalid user ID', async () => {
      const result = await twoFactorAuthService.disableTwoFactor('');
      
      expect(result.success).toBe(false);
      expect(result.verified).toBe(false);
      expect(result.error).toBe('User ID is required');
    });

    test('should handle disable 2FA errors gracefully', async () => {
      jest.spyOn(console, 'error').mockImplementation(() => {});
      mockSetDoc.mockRejectedValue(new Error('Firebase error'));

      const result = await twoFactorAuthService.disableTwoFactor('test-user');
      
      expect(result.success).toBe(false);
      expect(result.verified).toBe(false);
      expect(result.error).toBeDefined();
    });
  });

  describe('Verify Two-Factor During Login', () => {
    test('should verify 2FA code successfully', async () => {
      const userId = 'test-user-id';
      const code = '123456';

      // Mock settings
      const mockSettings: TwoFactorSettings = {
        enabled: true,
        primaryMethod: 'sms',
        backupMethods: [],
        smsEnabled: true,
        emailEnabled: false,
        totpEnabled: false,
        backupCodesEnabled: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const mockVerification = {
        id: `${userId}_${Date.now()}`,
        userId,
        method: 'sms' as TwoFactorMethod,
        code,
        expiresAt: new Date(Date.now() + 10 * 60 * 1000),
        attempts: 0,
        maxAttempts: 3,
        verified: false,
        createdAt: new Date(),
      };

      mockAsyncStorage.getItem
        .mockResolvedValueOnce(JSON.stringify(mockSettings)) // settings
        .mockResolvedValueOnce(JSON.stringify(mockVerification)); // verification

      mockAsyncStorage.setItem.mockResolvedValue();
      mockSetDoc.mockResolvedValue();

      const result = await twoFactorAuthService.verifyTwoFactor(userId, code);
      
      expect(result.success).toBe(true);
      expect(result.verified).toBe(true);
      expect(result.error).toBeUndefined();
    });

    test('should verify backup code successfully', async () => {
      const userId = 'test-user-id';
      const backupCode = 'ABC12345';

      const mockSettings: TwoFactorSettings = {
        enabled: true,
        primaryMethod: 'sms',
        backupMethods: [],
        smsEnabled: true,
        emailEnabled: false,
        totpEnabled: false,
        backupCodesEnabled: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const mockBackupCodes: BackupCode[] = [
        {
          id: 'backup_1',
          code: backupCode,
          used: false,
          createdAt: new Date(),
        },
      ];

      mockAsyncStorage.getItem
        .mockResolvedValueOnce(JSON.stringify(mockSettings)) // settings
        .mockResolvedValueOnce(JSON.stringify(mockBackupCodes)); // backup codes

      mockAsyncStorage.setItem.mockResolvedValue();
      mockSetDoc.mockResolvedValue();

      const result = await twoFactorAuthService.verifyTwoFactor(userId, backupCode);
      
      expect(result.success).toBe(true);
      expect(result.verified).toBe(true);
      expect(result.error).toBeUndefined();
    });

    test('should fail when 2FA not enabled', async () => {
      const userId = 'test-user-id';
      const code = '123456';

      mockAsyncStorage.getItem.mockResolvedValue(null); // no settings

      const result = await twoFactorAuthService.verifyTwoFactor(userId, code);
      
      expect(result.success).toBe(false);
      expect(result.verified).toBe(false);
      expect(result.error).toBe('2FA is not enabled');
    });

    test('should fail with invalid code', async () => {
      const userId = 'test-user-id';
      const code = '123456';
      const invalidCode = '654321';

      const mockSettings: TwoFactorSettings = {
        enabled: true,
        primaryMethod: 'sms',
        backupMethods: [],
        smsEnabled: true,
        emailEnabled: false,
        totpEnabled: false,
        backupCodesEnabled: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const mockVerification = {
        id: `${userId}_${Date.now()}`,
        userId,
        method: 'sms' as TwoFactorMethod,
        code,
        expiresAt: new Date(Date.now() + 10 * 60 * 1000),
        attempts: 0,
        maxAttempts: 3,
        verified: false,
        createdAt: new Date(),
      };

      mockAsyncStorage.getItem
        .mockResolvedValueOnce(JSON.stringify(mockSettings))
        .mockResolvedValueOnce(JSON.stringify(mockVerification));

      mockAsyncStorage.setItem.mockResolvedValue();

      const result = await twoFactorAuthService.verifyTwoFactor(userId, invalidCode);
      
      expect(result.success).toBe(false);
      expect(result.verified).toBe(false);
      expect(result.error).toBe('Invalid verification code');
      expect(result.remainingAttempts).toBe(2);
    });
  });

  describe('Settings Management', () => {
    test('should check if 2FA is enabled', async () => {
      const mockSettings: TwoFactorSettings = {
        enabled: true,
        primaryMethod: 'sms',
        backupMethods: [],
        smsEnabled: true,
        emailEnabled: false,
        totpEnabled: false,
        backupCodesEnabled: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(mockSettings));

      const result = await twoFactorAuthService.isTwoFactorEnabled();
      
      expect(result).toBe(true);
    });

    test('should return false when 2FA not enabled', async () => {
      mockAsyncStorage.getItem.mockResolvedValue(null);

      const result = await twoFactorAuthService.isTwoFactorEnabled();
      
      expect(result).toBe(false);
    });

    test('should get 2FA settings', async () => {
      const mockSettings: TwoFactorSettings = {
        enabled: true,
        primaryMethod: 'sms',
        backupMethods: [],
        smsEnabled: true,
        emailEnabled: false,
        totpEnabled: false,
        backupCodesEnabled: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(mockSettings));

      const result = await twoFactorAuthService.getSettings();
      
      expect(result).toEqual(mockSettings);
    });

    test('should get backup codes', async () => {
      const mockBackupCodes: BackupCode[] = [
        {
          id: 'backup_1',
          code: 'ABC12345',
          used: false,
          createdAt: new Date(),
        },
        {
          id: 'backup_2',
          code: 'DEF67890',
          used: true,
          usedAt: new Date(),
          createdAt: new Date(),
        },
      ];

      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(mockBackupCodes));

      const result = await twoFactorAuthService.getBackupCodesForUser();
      
      expect(result).toEqual(mockBackupCodes);
    });
  });

  describe('Data Management', () => {
    test('should clear all 2FA data', async () => {
      mockAsyncStorage.removeItem.mockResolvedValue();

      await twoFactorAuthService.clearTwoFactorData();
      
      expect(mockAsyncStorage.removeItem).toHaveBeenCalledTimes(5);
    });

    test('should handle clear data errors gracefully', async () => {
      jest.spyOn(console, 'error').mockImplementation(() => {});
      mockAsyncStorage.removeItem.mockRejectedValue(new Error('Storage error'));

      await twoFactorAuthService.clearTwoFactorData();
      
      expect(mockAsyncStorage.removeItem).toHaveBeenCalled();
    });
  });

  describe('Error Handling', () => {
    test('should handle AsyncStorage errors gracefully', async () => {
      jest.spyOn(console, 'error').mockImplementation(() => {});
      mockAsyncStorage.getItem.mockRejectedValue(new Error('Storage error'));

      const result = await twoFactorAuthService.getSettings();
      
      expect(result).toBeNull();
    });

    test('should handle Firebase errors gracefully', async () => {
      jest.spyOn(console, 'error').mockImplementation(() => {});
      mockSetDoc.mockRejectedValue(new Error('Firebase error'));

      const result = await twoFactorAuthService.enableTwoFactor('test-user', 'sms', '+1234567890');
      
      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });

    test('should handle missing data gracefully', async () => {
      mockAsyncStorage.getItem.mockResolvedValue(null);

      const result = await twoFactorAuthService.isTwoFactorEnabled();
      
      expect(result).toBe(false);
    });
  });

  describe('Security Tests', () => {
    test('should not expose sensitive data', async () => {
      const result = await twoFactorAuthService.getSettings();
      
      // Should not contain sensitive information
      if (result) {
        expect(result).not.toHaveProperty('privateKey');
        expect(result).not.toHaveProperty('secret');
        expect(result).not.toHaveProperty('token');
      }
    });

    test('should handle invalid input gracefully', async () => {
      const result = await twoFactorAuthService.verifyTwoFactor('', '');
      
      expect(result.success).toBe(false);
      expect(result.error).toBe('User ID and code are required');
    });

    test('should validate user permissions', async () => {
      const result = await twoFactorAuthService.enableTwoFactor('', 'sms', '');
      
      expect(result.success).toBe(false);
      expect(result.error).toBe('User ID is required');
    });
  });

  describe('Integration Tests', () => {
    test('should handle complete 2FA flow', async () => {
      const userId = 'test-user-id';
      const method: TwoFactorMethod = 'sms';
      const phoneNumber = '+1234567890';
      const code = '123456';

      // Enable 2FA
      mockSetDoc.mockResolvedValue();
      mockAsyncStorage.setItem.mockResolvedValue();

      const enableResult = await twoFactorAuthService.enableTwoFactor(userId, method, phoneNumber);
      expect(enableResult.success).toBe(true);

      // Verify and complete setup
      const mockVerification = {
        id: `${userId}_${Date.now()}`,
        userId,
        method,
        code,
        expiresAt: new Date(Date.now() + 10 * 60 * 1000),
        attempts: 0,
        maxAttempts: 3,
        verified: false,
        createdAt: new Date(),
      };

      const mockTempSettings = {
        enabled: true,
        primaryMethod: method,
        backupMethods: [],
        smsEnabled: true,
        emailEnabled: false,
        totpEnabled: false,
        backupCodesEnabled: false,
        phoneNumber,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockAsyncStorage.getItem
        .mockResolvedValueOnce(JSON.stringify(mockVerification))
        .mockResolvedValueOnce(JSON.stringify(mockTempSettings));

      mockAsyncStorage.removeItem.mockResolvedValue();

      const verifyResult = await twoFactorAuthService.verifyAndCompleteSetup(userId, code);
      expect(verifyResult.success).toBe(true);
      expect(verifyResult.verified).toBe(true);

      // Check if enabled
      const isEnabled = await twoFactorAuthService.isTwoFactorEnabled();
      expect(isEnabled).toBe(true);

      // Disable 2FA
      mockAsyncStorage.removeItem.mockResolvedValue();

      const disableResult = await twoFactorAuthService.disableTwoFactor(userId);
      expect(disableResult.success).toBe(true);
    });

    test('should handle backup code flow', async () => {
      const userId = 'test-user-id';
      const backupCode = 'ABC12345';

      const mockSettings: TwoFactorSettings = {
        enabled: true,
        primaryMethod: 'sms',
        backupMethods: [],
        smsEnabled: true,
        emailEnabled: false,
        totpEnabled: false,
        backupCodesEnabled: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const mockBackupCodes: BackupCode[] = [
        {
          id: 'backup_1',
          code: backupCode,
          used: false,
          createdAt: new Date(),
        },
      ];

      mockAsyncStorage.getItem
        .mockResolvedValueOnce(JSON.stringify(mockSettings))
        .mockResolvedValueOnce(JSON.stringify(mockBackupCodes));

      mockAsyncStorage.setItem.mockResolvedValue();
      mockSetDoc.mockResolvedValue();

      const result = await twoFactorAuthService.verifyTwoFactor(userId, backupCode);
      
      expect(result.success).toBe(true);
      expect(result.verified).toBe(true);
    });
  });

  describe('Performance Tests', () => {
    test('should handle rapid verification attempts', async () => {
      const userId = 'test-user-id';
      const code = '123456';

      const promises = Array.from({ length: 5 }, () => 
        twoFactorAuthService.verifyTwoFactor(userId, code)
      );

      const results = await Promise.all(promises);
      
      expect(results).toHaveLength(5);
      results.forEach(result => {
        expect(result).toHaveProperty('success');
        expect(result).toHaveProperty('verified');
      });
    });

    test('should handle concurrent enable/disable operations', async () => {
      const userId = 'test-user-id';
      const operations = [
        () => twoFactorAuthService.enableTwoFactor(userId, 'sms', '+1234567890'),
        () => twoFactorAuthService.disableTwoFactor(userId),
        () => twoFactorAuthService.isTwoFactorEnabled(),
      ];

      const results = await Promise.all(operations.map(op => op()));
      
      expect(results).toHaveLength(3);
      results.forEach(result => {
        expect(result).toHaveProperty('success');
      });
    });
  });
});
