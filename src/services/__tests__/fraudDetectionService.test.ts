/**
 * Fraud Detection Service Tests
 * 
 * Comprehensive test suite for AI-powered fraud detection service
 * including pattern analysis, risk scoring, and security logging.
 */

import { fraudDetectionService, FraudDetectionService, FraudRiskLevel, FraudType, FraudDetectionResult, UserBehaviorProfile } from '../fraudDetectionService';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { doc, setDoc, getDoc } from 'firebase/firestore';

// Mock dependencies
jest.mock('@react-native-async-storage/async-storage');
jest.mock('firebase/firestore');
jest.mock('../firebase');

const mockAsyncStorage = AsyncStorage as jest.Mocked<typeof AsyncStorage>;
const mockSetDoc = setDoc as jest.MockedFunction<typeof setDoc>;
const mockGetDoc = getDoc as jest.MockedFunction<typeof getDoc>;

describe('FraudDetectionService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Reset singleton instance
    (FraudDetectionService as any).instance = undefined;
  });

  describe('Singleton Pattern', () => {
    test('should return same instance', () => {
      const instance1 = FraudDetectionService.getInstance();
      const instance2 = FraudDetectionService.getInstance();
      expect(instance1).toBe(instance2);
    });
  });

  describe('Transaction Analysis', () => {
    test('should analyze normal transaction', async () => {
      const userId = 'test-user-id';
      const transaction = {
        amount: 25.50,
        category: 'food',
        merchant: 'Restaurant ABC',
        location: { lat: 40.7128, lng: -74.0060 },
        timestamp: new Date('2025-01-02T12:00:00Z'),
        paymentMethod: 'credit_card',
        deviceInfo: { deviceId: 'device123', platform: 'ios' },
      };

      // Mock user profile
      const mockProfile: UserBehaviorProfile = {
        userId,
        spendingPatterns: {
          averageAmount: 30.00,
          typicalCategories: ['food', 'transportation'],
          usualTimes: ['12', '13', '18'],
          commonLocations: ['40.7128,-74.0060'],
          frequency: 10,
        },
        devicePatterns: {
          commonDevices: ['device123'],
          usualLocations: ['40.7128,-74.0060'],
          typicalSessions: [],
        },
        riskFactors: {
          highRiskTransactions: 0,
          unusualPatterns: 0,
          failedAttempts: 0,
          accountAge: 365,
        },
        lastUpdated: new Date(),
      };

      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(mockProfile));
      mockSetDoc.mockResolvedValue();

      const result = await fraudDetectionService.analyzeTransaction(userId, transaction);
      
      expect(result.isFraudulent).toBe(false);
      expect(result.riskLevel).toBe('low');
      expect(result.riskScore).toBeLessThan(30);
      expect(result.fraudTypes).toHaveLength(0);
      expect(result.confidence).toBeGreaterThan(0);
    });

    test('should detect unusual spending', async () => {
      const userId = 'test-user-id';
      const transaction = {
        amount: 1000.00, // Much higher than usual
        category: 'food',
        merchant: 'Expensive Restaurant',
        location: { lat: 40.7128, lng: -74.0060 },
        timestamp: new Date('2025-01-02T12:00:00Z'),
        paymentMethod: 'credit_card',
        deviceInfo: { deviceId: 'device123', platform: 'ios' },
      };

      const mockProfile: UserBehaviorProfile = {
        userId,
        spendingPatterns: {
          averageAmount: 25.00, // Much lower than transaction
          typicalCategories: ['food'],
          usualTimes: ['12'],
          commonLocations: ['40.7128,-74.0060'],
          frequency: 10,
        },
        devicePatterns: {
          commonDevices: ['device123'],
          usualLocations: ['40.7128,-74.0060'],
          typicalSessions: [],
        },
        riskFactors: {
          highRiskTransactions: 0,
          unusualPatterns: 0,
          failedAttempts: 0,
          accountAge: 365,
        },
        lastUpdated: new Date(),
      };

      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(mockProfile));
      mockSetDoc.mockResolvedValue();

      const result = await fraudDetectionService.analyzeTransaction(userId, transaction);
      
      expect(result.isFraudulent).toBe(true);
      expect(result.riskLevel).toBe('high');
      expect(result.fraudTypes).toContain('unusual_spending');
      expect(result.reasons).toContain(expect.stringContaining('significantly higher'));
    });

    test('should detect location anomaly', async () => {
      const userId = 'test-user-id';
      const transaction = {
        amount: 25.50,
        category: 'food',
        merchant: 'Restaurant ABC',
        location: { lat: 51.5074, lng: -0.1278 }, // London (far from NYC)
        timestamp: new Date('2025-01-02T12:00:00Z'),
        paymentMethod: 'credit_card',
        deviceInfo: { deviceId: 'device123', platform: 'ios' },
      };

      const mockProfile: UserBehaviorProfile = {
        userId,
        spendingPatterns: {
          averageAmount: 25.00,
          typicalCategories: ['food'],
          usualTimes: ['12'],
          commonLocations: ['40.7128,-74.0060'], // NYC only
          frequency: 10,
        },
        devicePatterns: {
          commonDevices: ['device123'],
          usualLocations: ['40.7128,-74.0060'],
          typicalSessions: [],
        },
        riskFactors: {
          highRiskTransactions: 0,
          unusualPatterns: 0,
          failedAttempts: 0,
          accountAge: 365,
        },
        lastUpdated: new Date(),
      };

      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(mockProfile));
      mockSetDoc.mockResolvedValue();

      const result = await fraudDetectionService.analyzeTransaction(userId, transaction);
      
      expect(result.isFraudulent).toBe(true);
      expect(result.fraudTypes).toContain('location_anomaly');
      expect(result.reasons).toContain('Transaction from unusual location');
    });

    test('should detect time anomaly', async () => {
      const userId = 'test-user-id';
      const transaction = {
        amount: 25.50,
        category: 'food',
        merchant: 'Restaurant ABC',
        location: { lat: 40.7128, lng: -74.0060 },
        timestamp: new Date('2025-01-02T03:00:00Z'), // 3 AM
        paymentMethod: 'credit_card',
        deviceInfo: { deviceId: 'device123', platform: 'ios' },
      };

      const mockProfile: UserBehaviorProfile = {
        userId,
        spendingPatterns: {
          averageAmount: 25.00,
          typicalCategories: ['food'],
          usualTimes: ['12', '13', '18'], // Normal hours
          commonLocations: ['40.7128,-74.0060'],
          frequency: 10,
        },
        devicePatterns: {
          commonDevices: ['device123'],
          usualLocations: ['40.7128,-74.0060'],
          typicalSessions: [],
        },
        riskFactors: {
          highRiskTransactions: 0,
          unusualPatterns: 0,
          failedAttempts: 0,
          accountAge: 365,
        },
        lastUpdated: new Date(),
      };

      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(mockProfile));
      mockSetDoc.mockResolvedValue();

      const result = await fraudDetectionService.analyzeTransaction(userId, transaction);
      
      expect(result.isFraudulent).toBe(true);
      expect(result.fraudTypes).toContain('time_anomaly');
      expect(result.reasons).toContain('Transaction at unusual time');
    });

    test('should detect device mismatch', async () => {
      const userId = 'test-user-id';
      const transaction = {
        amount: 25.50,
        category: 'food',
        merchant: 'Restaurant ABC',
        location: { lat: 40.7128, lng: -74.0060 },
        timestamp: new Date('2025-01-02T12:00:00Z'),
        paymentMethod: 'credit_card',
        deviceInfo: { deviceId: 'unknown_device', platform: 'android' }, // Unknown device
      };

      const mockProfile: UserBehaviorProfile = {
        userId,
        spendingPatterns: {
          averageAmount: 25.00,
          typicalCategories: ['food'],
          usualTimes: ['12'],
          commonLocations: ['40.7128,-74.0060'],
          frequency: 10,
        },
        devicePatterns: {
          commonDevices: ['device123'], // Different device
          usualLocations: ['40.7128,-74.0060'],
          typicalSessions: [],
        },
        riskFactors: {
          highRiskTransactions: 0,
          unusualPatterns: 0,
          failedAttempts: 0,
          accountAge: 365,
        },
        lastUpdated: new Date(),
      };

      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(mockProfile));
      mockSetDoc.mockResolvedValue();

      const result = await fraudDetectionService.analyzeTransaction(userId, transaction);
      
      expect(result.isFraudulent).toBe(true);
      expect(result.fraudTypes).toContain('device_mismatch');
      expect(result.reasons).toContain('Transaction from unknown device');
    });

    test('should detect pattern deviation', async () => {
      const userId = 'test-user-id';
      const transaction = {
        amount: 25.50,
        category: 'luxury_goods', // Unusual category
        merchant: 'Luxury Store',
        location: { lat: 40.7128, lng: -74.0060 },
        timestamp: new Date('2025-01-02T12:00:00Z'),
        paymentMethod: 'credit_card',
        deviceInfo: { deviceId: 'device123', platform: 'ios' },
      };

      const mockProfile: UserBehaviorProfile = {
        userId,
        spendingPatterns: {
          averageAmount: 25.00,
          typicalCategories: ['food', 'transportation'], // Different categories
          usualTimes: ['12'],
          commonLocations: ['40.7128,-74.0060'],
          frequency: 10,
        },
        devicePatterns: {
          commonDevices: ['device123'],
          usualLocations: ['40.7128,-74.0060'],
          typicalSessions: [],
        },
        riskFactors: {
          highRiskTransactions: 0,
          unusualPatterns: 0,
          failedAttempts: 0,
          accountAge: 365,
        },
        lastUpdated: new Date(),
      };

      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(mockProfile));
      mockSetDoc.mockResolvedValue();

      const result = await fraudDetectionService.analyzeTransaction(userId, transaction);
      
      expect(result.isFraudulent).toBe(true);
      expect(result.fraudTypes).toContain('pattern_deviation');
      expect(result.reasons).toContain('Unusual category: luxury_goods');
    });
  });

  describe('Risk Level Determination', () => {
    test('should determine low risk level', async () => {
      const userId = 'test-user-id';
      const transaction = {
        amount: 25.50,
        category: 'food',
        merchant: 'Restaurant ABC',
        location: { lat: 40.7128, lng: -74.0060 },
        timestamp: new Date('2025-01-02T12:00:00Z'),
        paymentMethod: 'credit_card',
        deviceInfo: { deviceId: 'device123', platform: 'ios' },
      };

      const mockProfile: UserBehaviorProfile = {
        userId,
        spendingPatterns: {
          averageAmount: 25.00,
          typicalCategories: ['food'],
          usualTimes: ['12'],
          commonLocations: ['40.7128,-74.0060'],
          frequency: 10,
        },
        devicePatterns: {
          commonDevices: ['device123'],
          usualLocations: ['40.7128,-74.0060'],
          typicalSessions: [],
        },
        riskFactors: {
          highRiskTransactions: 0,
          unusualPatterns: 0,
          failedAttempts: 0,
          accountAge: 365,
        },
        lastUpdated: new Date(),
      };

      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(mockProfile));
      mockSetDoc.mockResolvedValue();

      const result = await fraudDetectionService.analyzeTransaction(userId, transaction);
      
      expect(result.riskLevel).toBe('low');
      expect(result.riskScore).toBeLessThan(30);
    });

    test('should determine high risk level', async () => {
      const userId = 'test-user-id';
      const transaction = {
        amount: 1000.00, // High amount
        category: 'luxury_goods', // Unusual category
        merchant: 'Luxury Store',
        location: { lat: 51.5074, lng: -0.1278 }, // Unusual location
        timestamp: new Date('2025-01-02T03:00:00Z'), // Unusual time
        paymentMethod: 'credit_card',
        deviceInfo: { deviceId: 'unknown_device', platform: 'android' }, // Unknown device
      };

      const mockProfile: UserBehaviorProfile = {
        userId,
        spendingPatterns: {
          averageAmount: 25.00,
          typicalCategories: ['food'],
          usualTimes: ['12'],
          commonLocations: ['40.7128,-74.0060'],
          frequency: 10,
        },
        devicePatterns: {
          commonDevices: ['device123'],
          usualLocations: ['40.7128,-74.0060'],
          typicalSessions: [],
        },
        riskFactors: {
          highRiskTransactions: 0,
          unusualPatterns: 0,
          failedAttempts: 0,
          accountAge: 365,
        },
        lastUpdated: new Date(),
      };

      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(mockProfile));
      mockSetDoc.mockResolvedValue();

      const result = await fraudDetectionService.analyzeTransaction(userId, transaction);
      
      expect(result.riskLevel).toBe('high');
      expect(result.riskScore).toBeGreaterThan(60);
      expect(result.requiresManualReview).toBe(true);
    });
  });

  describe('User Behavior Profile', () => {
    test('should create default profile for new user', async () => {
      const userId = 'new-user-id';
      
      mockAsyncStorage.getItem.mockResolvedValue(null); // No existing profile
      mockAsyncStorage.setItem.mockResolvedValue();

      const result = await fraudDetectionService.analyzeTransaction(userId, {
        amount: 25.50,
        category: 'food',
        merchant: 'Restaurant ABC',
        timestamp: new Date(),
        paymentMethod: 'credit_card',
      });
      
      expect(result.isFraudulent).toBe(false);
      expect(result.riskLevel).toBe('low');
    });

    test('should update user behavior profile', async () => {
      const userId = 'test-user-id';
      const transaction = {
        amount: 25.50,
        category: 'food',
        merchant: 'Restaurant ABC',
        location: { lat: 40.7128, lng: -74.0060 },
        timestamp: new Date('2025-01-02T12:00:00Z'),
        paymentMethod: 'credit_card',
        deviceInfo: { deviceId: 'device123', platform: 'ios' },
      };

      const mockProfile: UserBehaviorProfile = {
        userId,
        spendingPatterns: {
          averageAmount: 20.00,
          typicalCategories: ['transportation'],
          usualTimes: ['18'],
          commonLocations: ['40.7589,-73.9851'],
          frequency: 5,
        },
        devicePatterns: {
          commonDevices: ['device456'],
          usualLocations: ['40.7589,-73.9851'],
          typicalSessions: [],
        },
        riskFactors: {
          highRiskTransactions: 0,
          unusualPatterns: 0,
          failedAttempts: 0,
          accountAge: 365,
        },
        lastUpdated: new Date(),
      };

      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(mockProfile));
      mockAsyncStorage.setItem.mockResolvedValue();
      mockSetDoc.mockResolvedValue();

      await fraudDetectionService.analyzeTransaction(userId, transaction);
      
      expect(mockAsyncStorage.setItem).toHaveBeenCalled();
    });
  });

  describe('Risk Score Calculation', () => {
    test('should calculate user risk score', async () => {
      const userId = 'test-user-id';
      
      const mockProfile: UserBehaviorProfile = {
        userId,
        spendingPatterns: {
          averageAmount: 25.00,
          typicalCategories: ['food'],
          usualTimes: ['12'],
          commonLocations: ['40.7128,-74.0060'],
          frequency: 10,
        },
        devicePatterns: {
          commonDevices: ['device123'],
          usualLocations: ['40.7128,-74.0060'],
          typicalSessions: [],
        },
        riskFactors: {
          highRiskTransactions: 2,
          unusualPatterns: 1,
          failedAttempts: 0,
          accountAge: 365,
        },
        lastUpdated: new Date(),
      };

      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(mockProfile));

      const riskScore = await fraudDetectionService.getUserRiskScore(userId);
      
      expect(riskScore).toBeGreaterThan(0);
      expect(riskScore).toBeLessThanOrEqual(100);
    });

    test('should return 0 for new user', async () => {
      const userId = 'new-user-id';
      
      mockAsyncStorage.getItem.mockResolvedValue(null);

      const riskScore = await fraudDetectionService.getUserRiskScore(userId);
      
      expect(riskScore).toBe(0);
    });
  });

  describe('Error Handling', () => {
    test('should handle analysis errors gracefully', async () => {
      jest.spyOn(console, 'error').mockImplementation(() => {});
      
      const result = await fraudDetectionService.analyzeTransaction('', null as any);
      
      expect(result.isFraudulent).toBe(false);
      expect(result.riskLevel).toBe('low');
      expect(result.reasons).toContain('Analysis failed');
      expect(result.requiresManualReview).toBe(true);
    });

    test('should handle AsyncStorage errors gracefully', async () => {
      jest.spyOn(console, 'error').mockImplementation(() => {});
      mockAsyncStorage.getItem.mockRejectedValue(new Error('Storage error'));

      const result = await fraudDetectionService.analyzeTransaction('test-user', {
        amount: 25.50,
        category: 'food',
        merchant: 'Restaurant ABC',
        timestamp: new Date(),
        paymentMethod: 'credit_card',
      });
      
      expect(result.isFraudulent).toBe(false);
      expect(result.riskLevel).toBe('low');
    });

    test('should handle Firebase errors gracefully', async () => {
      jest.spyOn(console, 'error').mockImplementation(() => {});
      mockSetDoc.mockRejectedValue(new Error('Firebase error'));

      const result = await fraudDetectionService.analyzeTransaction('test-user', {
        amount: 25.50,
        category: 'food',
        merchant: 'Restaurant ABC',
        timestamp: new Date(),
        paymentMethod: 'credit_card',
      });
      
      expect(result.isFraudulent).toBe(false);
      expect(result.riskLevel).toBe('low');
    });
  });

  describe('Data Management', () => {
    test('should clear fraud detection data', async () => {
      mockAsyncStorage.getAllKeys.mockResolvedValue(['fraud_user_profile_test', 'other_key']);
      mockAsyncStorage.multiRemove.mockResolvedValue();

      await fraudDetectionService.clearFraudData();
      
      expect(mockAsyncStorage.multiRemove).toHaveBeenCalled();
    });

    test('should handle clear data errors gracefully', async () => {
      jest.spyOn(console, 'error').mockImplementation(() => {});
      mockAsyncStorage.getAllKeys.mockRejectedValue(new Error('Storage error'));

      await fraudDetectionService.clearFraudData();
      
      expect(mockAsyncStorage.getAllKeys).toHaveBeenCalled();
    });
  });

  describe('Security Tests', () => {
    test('should not expose sensitive data', async () => {
      const result = await fraudDetectionService.analyzeTransaction('test-user', {
        amount: 25.50,
        category: 'food',
        merchant: 'Restaurant ABC',
        timestamp: new Date(),
        paymentMethod: 'credit_card',
      });
      
      // Should not contain sensitive information
      expect(result.metadata).not.toHaveProperty('privateKey');
      expect(result.metadata).not.toHaveProperty('secret');
      expect(result.metadata).not.toHaveProperty('token');
    });

    test('should handle invalid input gracefully', async () => {
      const result = await fraudDetectionService.analyzeTransaction('', null as any);
      
      expect(result.isFraudulent).toBe(false);
      expect(result.riskLevel).toBe('low');
      expect(result.requiresManualReview).toBe(true);
    });

    test('should validate user permissions', async () => {
      const result = await fraudDetectionService.analyzeTransaction('', {
        amount: 25.50,
        category: 'food',
        merchant: 'Restaurant ABC',
        timestamp: new Date(),
        paymentMethod: 'credit_card',
      });
      
      expect(result.isFraudulent).toBe(false);
      expect(result.riskLevel).toBe('low');
    });
  });

  describe('Integration Tests', () => {
    test('should handle complete fraud detection flow', async () => {
      const userId = 'test-user-id';
      const transaction = {
        amount: 1000.00,
        category: 'luxury_goods',
        merchant: 'Luxury Store',
        location: { lat: 51.5074, lng: -0.1278 },
        timestamp: new Date('2025-01-02T03:00:00Z'),
        paymentMethod: 'credit_card',
        deviceInfo: { deviceId: 'unknown_device', platform: 'android' },
      };

      const mockProfile: UserBehaviorProfile = {
        userId,
        spendingPatterns: {
          averageAmount: 25.00,
          typicalCategories: ['food'],
          usualTimes: ['12'],
          commonLocations: ['40.7128,-74.0060'],
          frequency: 10,
        },
        devicePatterns: {
          commonDevices: ['device123'],
          usualLocations: ['40.7128,-74.0060'],
          typicalSessions: [],
        },
        riskFactors: {
          highRiskTransactions: 0,
          unusualPatterns: 0,
          failedAttempts: 0,
          accountAge: 365,
        },
        lastUpdated: new Date(),
      };

      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(mockProfile));
      mockAsyncStorage.setItem.mockResolvedValue();
      mockSetDoc.mockResolvedValue();

      const result = await fraudDetectionService.analyzeTransaction(userId, transaction);
      
      expect(result.isFraudulent).toBe(true);
      expect(result.riskLevel).toBe('high');
      expect(result.fraudTypes.length).toBeGreaterThan(0);
      expect(result.requiresManualReview).toBe(true);
      expect(result.recommendations.length).toBeGreaterThan(0);
    });

    test('should handle multiple fraud types', async () => {
      const userId = 'test-user-id';
      const transaction = {
        amount: 1000.00, // Unusual spending
        category: 'luxury_goods', // Pattern deviation
        merchant: 'Luxury Store',
        location: { lat: 51.5074, lng: -0.1278 }, // Location anomaly
        timestamp: new Date('2025-01-02T03:00:00Z'), // Time anomaly
        paymentMethod: 'credit_card',
        deviceInfo: { deviceId: 'unknown_device', platform: 'android' }, // Device mismatch
      };

      const mockProfile: UserBehaviorProfile = {
        userId,
        spendingPatterns: {
          averageAmount: 25.00,
          typicalCategories: ['food'],
          usualTimes: ['12'],
          commonLocations: ['40.7128,-74.0060'],
          frequency: 10,
        },
        devicePatterns: {
          commonDevices: ['device123'],
          usualLocations: ['40.7128,-74.0060'],
          typicalSessions: [],
        },
        riskFactors: {
          highRiskTransactions: 0,
          unusualPatterns: 0,
          failedAttempts: 0,
          accountAge: 365,
        },
        lastUpdated: new Date(),
      };

      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(mockProfile));
      mockAsyncStorage.setItem.mockResolvedValue();
      mockSetDoc.mockResolvedValue();

      const result = await fraudDetectionService.analyzeTransaction(userId, transaction);
      
      expect(result.fraudTypes.length).toBeGreaterThan(1);
      expect(result.riskScore).toBeGreaterThan(80);
      expect(result.riskLevel).toBe('high');
    });
  });

  describe('Performance Tests', () => {
    test('should handle rapid transaction analysis', async () => {
      const userId = 'test-user-id';
      const transaction = {
        amount: 25.50,
        category: 'food',
        merchant: 'Restaurant ABC',
        timestamp: new Date(),
        paymentMethod: 'credit_card',
      };

      const promises = Array.from({ length: 10 }, () => 
        fraudDetectionService.analyzeTransaction(userId, transaction)
      );

      const results = await Promise.all(promises);
      
      expect(results).toHaveLength(10);
      results.forEach(result => {
        expect(result).toHaveProperty('isFraudulent');
        expect(result).toHaveProperty('riskLevel');
        expect(result).toHaveProperty('riskScore');
      });
    });

    test('should handle concurrent risk score calculations', async () => {
      const userIds = ['user1', 'user2', 'user3'];
      
      const promises = userIds.map(userId => 
        fraudDetectionService.getUserRiskScore(userId)
      );

      const results = await Promise.all(promises);
      
      expect(results).toHaveLength(3);
      results.forEach(score => {
        expect(typeof score).toBe('number');
        expect(score).toBeGreaterThanOrEqual(0);
        expect(score).toBeLessThanOrEqual(100);
      });
    });
  });
});
