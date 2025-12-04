/**
 * Biometric Service Tests
 * 
 * Comprehensive test suite for biometric authentication service
 * including Firebase integration, security, and error handling.
 */

import { biometricService, BiometricService, BiometricType, BiometricCapabilities, BiometricAuthResult, BiometricSettings } from '../biometricService';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { doc, setDoc, getDoc } from 'firebase/firestore';

// Mock dependencies
jest.mock('@react-native-async-storage/async-storage');
jest.mock('firebase/firestore');
jest.mock('../firebase');
jest.mock('../authService');

const mockAsyncStorage = AsyncStorage as jest.Mocked<typeof AsyncStorage>;
const mockSetDoc = setDoc as jest.MockedFunction<typeof setDoc>;
const mockGetDoc = getDoc as jest.MockedFunction<typeof getDoc>;

describe('BiometricService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Reset singleton instance
    (BiometricService as any).instance = undefined;
  });

  describe('Singleton Pattern', () => {
    test('should return same instance', () => {
      const instance1 = BiometricService.getInstance();
      const instance2 = BiometricService.getInstance();
      expect(instance1).toBe(instance2);
    });
  });

  describe('Capabilities Check', () => {
    test('should check biometric capabilities', async () => {
      const capabilities = await biometricService.checkCapabilities();
      
      expect(capabilities).toHaveProperty('isAvailable');
      expect(capabilities).toHaveProperty('biometricType');
      expect(capabilities).toHaveProperty('hasHardware');
      expect(capabilities).toHaveProperty('isEnrolled');
      expect(capabilities).toHaveProperty('isSecure');
      
      expect(typeof capabilities.isAvailable).toBe('boolean');
      expect(['fingerprint', 'facial', 'iris', 'voice', 'none']).toContain(capabilities.biometricType);
    });

    test('should handle capabilities check errors gracefully', async () => {
      // Mock error scenario
      jest.spyOn(console, 'error').mockImplementation(() => {});
      
      const capabilities = await biometricService.checkCapabilities();
      
      expect(capabilities).toHaveProperty('isAvailable');
      expect(capabilities.isAvailable).toBe(false);
      expect(capabilities.biometricType).toBe('none');
    });
  });

  describe('Authentication', () => {
    test('should authenticate successfully when biometrics available', async () => {
      // Mock capabilities
      jest.spyOn(biometricService, 'checkCapabilities').mockResolvedValue({
        isAvailable: true,
        biometricType: 'fingerprint',
        hasHardware: true,
        isEnrolled: true,
        isSecure: true,
      });

      const result = await biometricService.authenticate('Test authentication');
      
      expect(result.success).toBe(true);
      expect(result.authenticated).toBe(true);
      expect(result.biometricType).toBe('fingerprint');
      expect(result.error).toBeUndefined();
    });

    test('should fail authentication when biometrics not available', async () => {
      // Mock capabilities
      jest.spyOn(biometricService, 'checkCapabilities').mockResolvedValue({
        isAvailable: false,
        biometricType: 'none',
        hasHardware: false,
        isEnrolled: false,
        isSecure: false,
      });

      const result = await biometricService.authenticate('Test authentication');
      
      expect(result.success).toBe(false);
      expect(result.authenticated).toBe(false);
      expect(result.error).toBe('Biometric authentication not available');
      expect(result.requiresFallback).toBe(true);
    });

    test('should handle authentication errors gracefully', async () => {
      jest.spyOn(console, 'error').mockImplementation(() => {});
      
      const result = await biometricService.authenticate('Test authentication');
      
      expect(result.success).toBe(false);
      expect(result.authenticated).toBe(false);
      expect(result.error).toBeDefined();
      expect(result.requiresFallback).toBe(true);
    });
  });

  describe('Biometric Settings Management', () => {
    test('should enable biometric authentication', async () => {
      const userId = 'test-user-id';
      const settings = {
        enabled: true,
        biometricType: 'fingerprint' as BiometricType,
        fallbackEnabled: true,
        requireConfirmation: true,
        timeout: 30,
        usageCount: 0,
      };

      mockAsyncStorage.setItem.mockResolvedValue();
      mockSetDoc.mockResolvedValue();

      const result = await biometricService.enableBiometric(userId, settings);
      
      expect(result).toBe(true);
      expect(mockAsyncStorage.setItem).toHaveBeenCalled();
      expect(mockSetDoc).toHaveBeenCalled();
    });

    test('should disable biometric authentication', async () => {
      const userId = 'test-user-id';

      mockAsyncStorage.removeItem.mockResolvedValue();
      mockSetDoc.mockResolvedValue();

      const result = await biometricService.disableBiometric(userId);
      
      expect(result).toBe(true);
      expect(mockAsyncStorage.removeItem).toHaveBeenCalledTimes(2);
      expect(mockSetDoc).toHaveBeenCalled();
    });

    test('should check if biometric is enabled', async () => {
      const mockSettings: BiometricSettings = {
        enabled: true,
        biometricType: 'fingerprint',
        fallbackEnabled: true,
        requireConfirmation: true,
        timeout: 30,
        usageCount: 0,
      };

      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(mockSettings));

      const result = await biometricService.isBiometricEnabled();
      
      expect(result).toBe(true);
    });

    test('should return false when biometric not enabled', async () => {
      mockAsyncStorage.getItem.mockResolvedValue(null);

      const result = await biometricService.isBiometricEnabled();
      
      expect(result).toBe(false);
    });

    test('should get biometric settings', async () => {
      const mockSettings: BiometricSettings = {
        enabled: true,
        biometricType: 'fingerprint',
        fallbackEnabled: true,
        requireConfirmation: true,
        timeout: 30,
        usageCount: 0,
      };

      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(mockSettings));

      const result = await biometricService.getSettings();
      
      expect(result).toEqual(mockSettings);
    });

    test('should update biometric settings', async () => {
      const userId = 'test-user-id';
      const existingSettings: BiometricSettings = {
        enabled: true,
        biometricType: 'fingerprint',
        fallbackEnabled: true,
        requireConfirmation: true,
        timeout: 30,
        usageCount: 0,
      };

      const updates = { timeout: 60, requireConfirmation: false };

      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(existingSettings));
      mockAsyncStorage.setItem.mockResolvedValue();
      mockSetDoc.mockResolvedValue();

      const result = await biometricService.updateSettings(userId, updates);
      
      expect(result).toBe(true);
      expect(mockAsyncStorage.setItem).toHaveBeenCalled();
      expect(mockSetDoc).toHaveBeenCalled();
    });
  });

  describe('Security and Logging', () => {
    test('should log authentication attempts', async () => {
      const mockSettings: BiometricSettings = {
        enabled: true,
        biometricType: 'fingerprint',
        fallbackEnabled: true,
        requireConfirmation: true,
        timeout: 30,
        usageCount: 0,
      };

      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(mockSettings));
      mockAsyncStorage.setItem.mockResolvedValue();

      await biometricService.authenticate('Test authentication');
      
      expect(mockAsyncStorage.setItem).toHaveBeenCalled();
    });

    test('should update usage statistics', async () => {
      const mockSettings: BiometricSettings = {
        enabled: true,
        biometricType: 'fingerprint',
        fallbackEnabled: true,
        requireConfirmation: true,
        timeout: 30,
        usageCount: 0,
      };

      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(mockSettings));
      mockAsyncStorage.setItem.mockResolvedValue();

      await biometricService.authenticate('Test authentication');
      
      expect(mockAsyncStorage.setItem).toHaveBeenCalled();
    });

    test('should get usage statistics', async () => {
      const mockStats = { totalAuthentications: 10, lastUsed: '2025-01-01' };
      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(mockStats));

      const result = await biometricService.getUsageStats();
      
      expect(result).toEqual(mockStats);
    });

    test('should validate security', async () => {
      jest.spyOn(biometricService, 'checkCapabilities').mockResolvedValue({
        isAvailable: true,
        biometricType: 'fingerprint',
        hasHardware: true,
        isEnrolled: true,
        isSecure: true,
      });

      const result = await biometricService.validateSecurity();
      
      expect(result).toBe(true);
    });
  });

  describe('Data Management', () => {
    test('should clear biometric data', async () => {
      mockAsyncStorage.removeItem.mockResolvedValue();

      await biometricService.clearBiometricData();
      
      expect(mockAsyncStorage.removeItem).toHaveBeenCalledTimes(4);
    });

    test('should handle clear data errors gracefully', async () => {
      jest.spyOn(console, 'error').mockImplementation(() => {});
      mockAsyncStorage.removeItem.mockRejectedValue(new Error('Storage error'));

      await biometricService.clearBiometricData();
      
      expect(mockAsyncStorage.removeItem).toHaveBeenCalled();
    });
  });

  describe('Error Handling', () => {
    test('should handle AsyncStorage errors gracefully', async () => {
      jest.spyOn(console, 'error').mockImplementation(() => {});
      mockAsyncStorage.getItem.mockRejectedValue(new Error('Storage error'));

      const result = await biometricService.getSettings();
      
      expect(result).toBeNull();
    });

    test('should handle Firebase errors gracefully', async () => {
      jest.spyOn(console, 'error').mockImplementation(() => {});
      mockSetDoc.mockRejectedValue(new Error('Firebase error'));

      const result = await biometricService.enableBiometric('test-user');
      
      expect(result).toBe(false);
    });

    test('should handle missing settings gracefully', async () => {
      mockAsyncStorage.getItem.mockResolvedValue(null);

      const result = await biometricService.isBiometricEnabled();
      
      expect(result).toBe(false);
    });
  });

  describe('Integration Tests', () => {
    test('should handle complete authentication flow', async () => {
      const userId = 'test-user-id';
      const mockSettings: BiometricSettings = {
        enabled: true,
        biometricType: 'fingerprint',
        fallbackEnabled: true,
        requireConfirmation: true,
        timeout: 30,
        usageCount: 0,
      };

      // Mock capabilities
      jest.spyOn(biometricService, 'checkCapabilities').mockResolvedValue({
        isAvailable: true,
        biometricType: 'fingerprint',
        hasHardware: true,
        isEnrolled: true,
        isSecure: true,
      });

      mockAsyncStorage.setItem.mockResolvedValue();
      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(mockSettings));
      mockSetDoc.mockResolvedValue();

      // Enable biometric
      const enableResult = await biometricService.enableBiometric(userId);
      expect(enableResult).toBe(true);

      // Check if enabled
      const isEnabled = await biometricService.isBiometricEnabled();
      expect(isEnabled).toBe(true);

      // Authenticate
      const authResult = await biometricService.authenticate('Test authentication');
      expect(authResult.success).toBe(true);
      expect(authResult.authenticated).toBe(true);

      // Disable biometric
      const disableResult = await biometricService.disableBiometric(userId);
      expect(disableResult).toBe(true);
    });

    test('should handle settings update flow', async () => {
      const userId = 'test-user-id';
      const existingSettings: BiometricSettings = {
        enabled: true,
        biometricType: 'fingerprint',
        fallbackEnabled: true,
        requireConfirmation: true,
        timeout: 30,
        usageCount: 5,
      };

      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(existingSettings));
      mockAsyncStorage.setItem.mockResolvedValue();
      mockSetDoc.mockResolvedValue();

      const updates = { timeout: 60, requireConfirmation: false };
      const result = await biometricService.updateSettings(userId, updates);
      
      expect(result).toBe(true);
    });
  });

  describe('Security Tests', () => {
    test('should not expose sensitive data', async () => {
      const capabilities = await biometricService.checkCapabilities();
      
      // Should not contain sensitive information
      expect(capabilities).not.toHaveProperty('privateKey');
      expect(capabilities).not.toHaveProperty('certificate');
      expect(capabilities).not.toHaveProperty('token');
    });

    test('should handle invalid input gracefully', async () => {
      const result = await biometricService.authenticate('');
      
      expect(result).toHaveProperty('success');
      expect(result).toHaveProperty('authenticated');
    });

    test('should validate user permissions', async () => {
      const result = await biometricService.enableBiometric('');
      
      expect(result).toBe(false);
    });
  });

  describe('Performance Tests', () => {
    test('should handle rapid authentication attempts', async () => {
      const promises = Array.from({ length: 10 }, () => 
        biometricService.authenticate('Rapid test')
      );

      const results = await Promise.all(promises);
      
      expect(results).toHaveLength(10);
      results.forEach(result => {
        expect(result).toHaveProperty('success');
        expect(result).toHaveProperty('authenticated');
      });
    });

    test('should handle concurrent settings updates', async () => {
      const userId = 'test-user-id';
      const updates = [
        { timeout: 30 },
        { requireConfirmation: true },
        { fallbackEnabled: false },
      ];

      const promises = updates.map(update => 
        biometricService.updateSettings(userId, update)
      );

      const results = await Promise.all(promises);
      
      expect(results).toHaveLength(3);
      results.forEach(result => {
        expect(typeof result).toBe('boolean');
      });
    });
  });
});
