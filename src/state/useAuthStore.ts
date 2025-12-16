/**
 * ✅ REFACTORED: Modular Authentication Store
 * 
 * This store has been broken down into smaller, focused modules:
 * - Core Authentication (signIn, signUp, signOut, resetPassword, completeOnboarding)
 * - Enhanced Authentication (auto-login, credentials management)
 * - User Management (profile updates, user data)
 * - Biometric Authentication (6 methods)
 * - Two-Factor Authentication (7 methods)
 * - Utility Functions (3 simple getters)
 */

import { create } from 'zustand';
// ✅ FIXED: Direct imports instead of barrel export
import { profileService, type AuthState } from '../services/facade/profileService';
import type { User } from '../types/user';
import { createCoreAuthActions, CoreAuthActions } from './auth/coreAuth';
import { createEnhancedAuthActions, EnhancedAuthActions } from './auth/enhancedAuth';
import { createUserManagementActions, UserManagementActions } from './auth/userManagement';
import { createBiometricAuthActions, BiometricAuthActions } from './auth/biometricAuth';
import { createTwoFactorAuthActions, TwoFactorAuthActions } from './auth/twoFactorAuth';
import { createAuthUtils, AuthUtils } from './auth/authUtils';

const authService = profileService.auth;

interface AuthStoreState extends AuthState, CoreAuthActions, EnhancedAuthActions, UserManagementActions, BiometricAuthActions, TwoFactorAuthActions, AuthUtils {
  updateCurrentUser: (updates: Partial<User>) => Promise<void>;
}

export const useAuthStore = create<AuthStoreState>((set, get) => ({
  // Initial state
  isAuthenticated: false,
  currentUser: null,
  isLoading: false,
  // Tri-state: null until known to avoid onboarding flash for returning users
  onboardingCompleted: null as unknown as boolean,
  biometricSupported: false,
  biometricEnabled: false,
  rememberMeEnabled: false,
  // Internal: first auth hydration completed
  // Consumers can gate UI on this to avoid onboarding flash
  // (not exported via types to keep external API clean)
  authReady: false as unknown as boolean,

  // Core Authentication Actions
  ...createCoreAuthActions(set, get),

  // Enhanced Authentication Actions
  ...createEnhancedAuthActions(set, get),

  // User Management Actions
  ...createUserManagementActions(set, get),

  // Biometric Authentication Actions
  ...createBiometricAuthActions(set, get),

  // Two-Factor Authentication Actions
  ...createTwoFactorAuthActions(set, get),

  // Utility Functions
  ...createAuthUtils(get),

  updateCurrentUser: async (updates) => {
    const current = get().currentUser;
    if (!current) return;
    const updatedUser = { ...current, ...updates, updatedAt: new Date() };
    set({ currentUser: updatedUser });
    try {
      await profileService.auth.updateUserProfile(current.id, updates);
    } catch (error) {
      console.warn('⚠️ Failed to persist user update:', error);
    }
  },
}));

// Set up auth state change listener with cross-store synchronization
authService.onAuthStateChanged((authState) => {
  const newUser = authState.currentUser;
  
  // Update useAuthStore
  useAuthStore.setState({
    isAuthenticated: authState.isAuthenticated,
    currentUser: newUser,
    // Keep null until we have a definitive boolean from auth
    onboardingCompleted: (authState.onboardingCompleted as any) ?? (null as any),
    // Ensure isLoading is synced from authState (should be false after auth completes)
    isLoading: authState.isLoading ?? false,
    // mark first hydration complete
    // @ts-ignore - internal flag not in public interface
    authReady: true
  });

  // ✅ MIGRATED: Only sync to useProfileStore (useUserStore removed)
  if (newUser) {
    // Sync to useProfileStore (lazy import to avoid circular dependencies)
    try {
      const { useProfileStore } = require('./stores/useProfileStore');
      useProfileStore.getState().setCurrentUser?.(newUser);
    } catch (e) {
      // Store might not be available yet, continue
    }
  } else {
    // Clear user from all stores on sign out
    try {
      const { useProfileStore } = require('./stores/useProfileStore');
      useProfileStore.getState().setCurrentUser?.(null);
    } catch (e) {}
  }
});
