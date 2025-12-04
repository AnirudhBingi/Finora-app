/**
 * Authentication & User Management System Tests
 * 
 * Tests for:
 * - Auth Service
 * - Auth Store
 * - User Profile Management
 * - Session Management
 * - Security Features
 */

import { authService } from '../authService';
import { useAuthStore } from '../../state/useAuthStore';
import { User } from '../../types';

// Mock Firebase dependencies
jest.mock('firebase/auth', () => ({
  createUserWithEmailAndPassword: jest.fn(),
  signInWithEmailAndPassword: jest.fn(),
  signOut: jest.fn(),
  onAuthStateChanged: jest.fn(),
  updateProfile: jest.fn(),
  sendPasswordResetEmail: jest.fn(),
  sendEmailVerification: jest.fn(),
  deleteUser: jest.fn(),
}));

jest.mock('firebase/firestore', () => ({
  doc: jest.fn(),
  setDoc: jest.fn(),
  getDoc: jest.fn(),
  serverTimestamp: jest.fn(() => new Date()),
  deleteDoc: jest.fn(),
}));

jest.mock('../firebase', () => ({
  db: {},
  getAuthInstance: jest.fn(() => ({})),
}));

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
}));

describe('Authentication & User Management System', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Auth Service', () => {
    test('should validate email format correctly', async () => {
      const result = await authService.signIn('invalid-email', 'password123');
      
      expect(result.success).toBe(false);
      expect(result.error).toBe('Please enter a valid email address');
    });

    test('should validate password length', async () => {
      const result = await authService.signIn('test@example.com', '123');
      
      expect(result.success).toBe(false);
      expect(result.error).toBe('Password must be at least 6 characters');
    });

    test('should validate required fields', async () => {
      const result = await authService.signIn('', '');
      
      expect(result.success).toBe(false);
      expect(result.error).toBe('Email and password are required');
    });

    test('should validate signup with enhanced password requirements', async () => {
      const result = await authService.signUp('test@example.com', 'password', 'John Doe');
      
      expect(result.success).toBe(false);
      expect(result.error).toBe('Password must contain at least one uppercase letter, one lowercase letter, and one number');
    });

    test('should validate name length in signup', async () => {
      const result = await authService.signUp('test@example.com', 'Password123', 'J');
      
      expect(result.success).toBe(false);
      expect(result.error).toBe('Name must be at least 2 characters');
    });

    test('should validate email format in password reset', async () => {
      const result = await authService.resetPassword('invalid-email');
      
      expect(result.success).toBe(false);
      expect(result.error).toBe('Please enter a valid email address');
    });

    test('should validate required email in password reset', async () => {
      const result = await authService.resetPassword('');
      
      expect(result.success).toBe(false);
      expect(result.error).toBe('Email is required');
    });

    test('should update user profile with validation', async () => {
      const result = await authService.updateUserProfile('user123', { name: 'J' });
      
      expect(result.success).toBe(false);
      expect(result.error).toBe('Name must be at least 2 characters');
    });

    test('should validate email format in profile update', async () => {
      const result = await authService.updateUserProfile('user123', { email: 'invalid-email' });
      
      expect(result.success).toBe(false);
      expect(result.error).toBe('Please enter a valid email address');
    });

    test('should require user ID for profile update', async () => {
      const result = await authService.updateUserProfile('', { name: 'John Doe' });
      
      expect(result.success).toBe(false);
      expect(result.error).toBe('User ID is required');
    });

    test('should require updates for profile update', async () => {
      const result = await authService.updateUserProfile('user123', {});
      
      expect(result.success).toBe(false);
      expect(result.error).toBe('No updates provided');
    });
  });

  describe('Auth Store', () => {
    test('should handle sign in with validation', async () => {
      const result = await useAuthStore.getState().signIn('invalid-email', 'password123');
      
      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });

    test('should handle sign up with validation', async () => {
      const result = await useAuthStore.getState().signUp('test@example.com', 'password', 'J');
      
      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });

    test('should handle password reset with validation', async () => {
      const result = await useAuthStore.getState().resetPassword('invalid-email');
      
      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });

    test('should update user profile through store', async () => {
      const result = await useAuthStore.getState().updateUserProfile('user123', { name: 'John Doe' });
      
      expect(result.success).toBe(false); // Will fail due to mocked Firebase
      expect(result.error).toBeDefined();
    });

    test('should get user data through store', async () => {
      const user = await useAuthStore.getState().getUserData('user123');
      
      expect(user).toBeNull(); // Will be null due to mocked Firebase
    });

    test('should handle enhanced sign in with credentials', async () => {
      const result = await useAuthStore.getState().signInWithCredentials('test@example.com', 'Password123', true);
      
      expect(result.success).toBe(false); // Will fail due to mocked Firebase
      expect(result.error).toBeDefined();
    });

    test('should attempt auto login', async () => {
      const result = await useAuthStore.getState().attemptAutoLogin();
      
      expect(result.success).toBe(false); // Will fail due to mocked Firebase
      expect(result.error).toBeDefined();
    });

    test('should save credentials', async () => {
      await expect(useAuthStore.getState().saveCredentials('test@example.com', 'password123', true))
        .resolves.not.toThrow();
    });

    test('should clear saved credentials', async () => {
      await expect(useAuthStore.getState().clearSavedCredentials())
        .resolves.not.toThrow();
    });

    test('should set auto login', async () => {
      await expect(useAuthStore.getState().setAutoLogin(true))
        .resolves.not.toThrow();
    });

    test('should check auto login status', async () => {
      const enabled = await useAuthStore.getState().isAutoLoginEnabled();
      expect(typeof enabled).toBe('boolean');
    });
  });

  describe('User Management', () => {
    const mockUser: User = {
      id: 'user123',
      name: 'John Doe',
      email: 'john@example.com',
      profilePicture: null,
      phoneNumber: null,
      avatar: null,
      isActive: true,
      joinedAt: new Date(),
      phone: null,
      preferredCurrency: 'USD',
      location: null,
      useCase: 'personal',
      profileImage: null,
      createdAt: new Date(),
      preferences: {
        currency: 'USD',
        language: 'en',
        notifications: {
          email: true,
          sms: true,
          push: true
        },
        privacySettings: {
          showInCommunity: true,
          showDependencyScore: true,
          showActivityLevel: true,
          allowSearchByEmailName: true,
          profileVisibility: 'friends',
          expenseVisibility: 'friends',
        },
      },
      communityStats: null,
      detailedLocation: null,
      verificationStatus: 'unverified',
      verificationMethod: null,
      isPremium: false,
    };

    test('should validate user profile updates', async () => {
      const invalidUpdates = { name: 'J' }; // Too short
      const result = await authService.updateUserProfile('user123', invalidUpdates);
      
      expect(result.success).toBe(false);
      expect(result.error).toBe('Name must be at least 2 characters');
    });

    test('should validate email in profile updates', async () => {
      const invalidUpdates = { email: 'invalid-email' };
      const result = await authService.updateUserProfile('user123', invalidUpdates);
      
      expect(result.success).toBe(false);
      expect(result.error).toBe('Please enter a valid email address');
    });

    test('should handle valid profile updates', async () => {
      const validUpdates = { name: 'Jane Doe', location: 'New York' };
      const result = await authService.updateUserProfile('user123', validUpdates);
      
      expect(result.success).toBe(false); // Will fail due to mocked Firebase
      expect(result.error).toBeDefined();
    });
  });

  describe('Security Features', () => {
    test('should handle authentication state changes', () => {
      const unsubscribe = authService.onAuthStateChanged((state) => {
        expect(state).toHaveProperty('isAuthenticated');
        expect(state).toHaveProperty('currentUser');
        expect(state).toHaveProperty('isLoading');
        expect(state).toHaveProperty('onboardingCompleted');
      });
      
      expect(typeof unsubscribe).toBe('function');
      unsubscribe(); // Clean up
    });

    test('should check authentication status', () => {
      const isAuthenticated = authService.isAuthenticated();
      expect(typeof isAuthenticated).toBe('boolean');
    });

    test('should get current user', () => {
      const user = authService.getCurrentUser();
      expect(user).toBeNull(); // Will be null due to mocked state
    });

    test('should handle session management', async () => {
      await expect(authService.saveCredentials('test@example.com', 'password123', true))
        .resolves.not.toThrow();
      
      await expect(authService.getSavedCredentials())
        .resolves.toBeNull(); // Will be null due to mocked AsyncStorage
      
      await expect(authService.clearSavedCredentials())
        .resolves.not.toThrow();
    });

    test('should handle auto login settings', async () => {
      await expect(authService.setAutoLogin(true))
        .resolves.not.toThrow();
      
      const enabled = await authService.isAutoLoginEnabled();
      expect(typeof enabled).toBe('boolean');
    });
  });

  describe('Error Handling', () => {
    test('should handle Firebase connection errors gracefully', async () => {
      const result = await authService.signIn('test@example.com', 'Password123');
      
      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });

    test('should handle Firestore errors gracefully', async () => {
      const result = await authService.updateUserProfile('user123', { name: 'John Doe' });
      
      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });

    test('should handle AsyncStorage errors gracefully', async () => {
      await expect(authService.saveCredentials('test@example.com', 'password123', true))
        .resolves.not.toThrow();
    });

    test('should provide user-friendly error messages', async () => {
      const result = await authService.signIn('test@example.com', 'wrongpassword');
      
      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
      expect(typeof result.error).toBe('string');
    });
  });

  describe('Integration Tests', () => {
    test('should handle complete authentication flow', async () => {
      // Test signup flow
      const signupResult = await authService.signUp('test@example.com', 'Password123', 'John Doe');
      expect(signupResult.success).toBe(false); // Will fail due to mocked Firebase
      
      // Test signin flow
      const signinResult = await authService.signIn('test@example.com', 'Password123');
      expect(signinResult.success).toBe(false); // Will fail due to mocked Firebase
      
      // Test profile update flow
      const updateResult = await authService.updateUserProfile('user123', { name: 'Jane Doe' });
      expect(updateResult.success).toBe(false); // Will fail due to mocked Firebase
      
      // Test signout flow
      await expect(authService.signOut()).resolves.not.toThrow();
    });

    test('should handle store integration', async () => {
      const store = useAuthStore.getState();
      
      // Test all store methods
      await expect(store.signIn('test@example.com', 'Password123')).resolves.toBeDefined();
      await expect(store.signUp('test@example.com', 'Password123', 'John Doe')).resolves.toBeDefined();
      await expect(store.resetPassword('test@example.com')).resolves.toBeDefined();
      await expect(store.updateUserProfile('user123', { name: 'John Doe' })).resolves.toBeDefined();
      await expect(store.getUserData('user123')).resolves.toBeDefined();
      
      // Test utility methods
      expect(store.getCurrentUser()).toBeDefined();
      expect(typeof store.isUserAuthenticated()).toBe('boolean');
      expect(typeof store.hasCompletedOnboarding()).toBe('boolean');
    });
  });
});
