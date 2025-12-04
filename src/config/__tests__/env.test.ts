/**
 * Environment Configuration Tests
 * 
 * Tests for environment variable validation and Firebase config
 */

import { __resetEnvCache } from '../env';

describe('Environment Configuration', () => {
  // Store original environment
  const originalEnv = { ...process.env };

  beforeEach(() => {
    // Reset cache before each test
    __resetEnvCache();
    // Restore original environment
    process.env = { ...originalEnv };
  });

  afterAll(() => {
    // Restore original environment after all tests
    process.env = originalEnv;
  });

  describe('getFirebaseConfig', () => {
    it('should throw error when EXPO_PUBLIC_FIREBASE_API_KEY is missing', () => {
      // Remove the API key
      delete process.env.EXPO_PUBLIC_FIREBASE_API_KEY;

      const { getFirebaseConfig } = require('../env');

      expect(() => getFirebaseConfig()).toThrow('EXPO_PUBLIC_FIREBASE_API_KEY');
    });

    it('should throw error when EXPO_PUBLIC_FIREBASE_PROJECT_ID is missing', () => {
      // Set only API key
      process.env.EXPO_PUBLIC_FIREBASE_API_KEY = 'test-api-key';
      delete process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID;

      const { getFirebaseConfig } = require('../env');

      expect(() => getFirebaseConfig()).toThrow('EXPO_PUBLIC_FIREBASE_PROJECT_ID');
    });

    it('should return valid config when all required variables are present', () => {
      // Set all required environment variables
      process.env.EXPO_PUBLIC_FIREBASE_API_KEY = 'test-api-key';
      process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN = 'test.firebaseapp.com';
      process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID = 'test-project';
      process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET = 'test.appspot.com';
      process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID = '123456789';
      process.env.EXPO_PUBLIC_FIREBASE_APP_ID = '1:123456789:web:abc123';

      const { getFirebaseConfig } = require('../env');
      const config = getFirebaseConfig();

      expect(config).toMatchObject({
        apiKey: 'test-api-key',
        authDomain: 'test.firebaseapp.com',
        projectId: 'test-project',
        storageBucket: 'test.appspot.com',
        messagingSenderId: '123456789',
        appId: '1:123456789:web:abc123',
      });
    });

    it('should handle optional EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID', () => {
      // Set all required + optional
      process.env.EXPO_PUBLIC_FIREBASE_API_KEY = 'test-api-key';
      process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN = 'test.firebaseapp.com';
      process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID = 'test-project';
      process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET = 'test.appspot.com';
      process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID = '123456789';
      process.env.EXPO_PUBLIC_FIREBASE_APP_ID = '1:123456789:web:abc123';
      process.env.EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID = 'G-TEST123';

      const { getFirebaseConfig } = require('../env');
      const config = getFirebaseConfig();

      expect(config.measurementId).toBe('G-TEST123');
    });

    it('should cache config after first call', () => {
      // Set required environment variables
      process.env.EXPO_PUBLIC_FIREBASE_API_KEY = 'test-api-key';
      process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN = 'test.firebaseapp.com';
      process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID = 'test-project';
      process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET = 'test.appspot.com';
      process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID = '123456789';
      process.env.EXPO_PUBLIC_FIREBASE_APP_ID = '1:123456789:web:abc123';

      const { getFirebaseConfig } = require('../env');
      
      const config1 = getFirebaseConfig();
      const config2 = getFirebaseConfig();

      // Should return the same object reference (cached)
      expect(config1).toBe(config2);
    });

    it('should reject empty strings as valid values', () => {
      process.env.EXPO_PUBLIC_FIREBASE_API_KEY = '';
      process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN = 'test.firebaseapp.com';
      process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID = 'test-project';
      process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET = 'test.appspot.com';
      process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID = '123456789';
      process.env.EXPO_PUBLIC_FIREBASE_APP_ID = '1:123456789:web:abc123';

      const { getFirebaseConfig } = require('../env');

      expect(() => getFirebaseConfig()).toThrow('EXPO_PUBLIC_FIREBASE_API_KEY');
    });

    it('should reject "undefined" string as valid value', () => {
      process.env.EXPO_PUBLIC_FIREBASE_API_KEY = 'undefined';
      process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN = 'test.firebaseapp.com';
      process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID = 'test-project';
      process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET = 'test.appspot.com';
      process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID = '123456789';
      process.env.EXPO_PUBLIC_FIREBASE_APP_ID = '1:123456789:web:abc123';

      const { getFirebaseConfig } = require('../env');

      expect(() => getFirebaseConfig()).toThrow('EXPO_PUBLIC_FIREBASE_API_KEY');
    });
  });

  describe('isDevelopment and isProduction', () => {
    it('should correctly identify development mode', () => {
      // Mock __DEV__ global
      (global as any).__DEV__ = true;

      const { isDevelopment } = require('../env');
      
      expect(isDevelopment()).toBe(true);
    });

    it('should correctly identify production mode', () => {
      // Mock __DEV__ global
      (global as any).__DEV__ = false;
      process.env.NODE_ENV = 'production';

      const { isProduction } = require('../env');
      
      expect(isProduction()).toBe(true);
    });
  });
});

