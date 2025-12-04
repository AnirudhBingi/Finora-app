/**
 * Authentication Utility Functions
 * 
 * Simple utility functions for authentication state:
 * - Get current user
 * - Check authentication status
 * - Check onboarding status
 */

import { User } from '../../types';

export interface AuthUtils {
  getCurrentUser: () => User | null;
  isUserAuthenticated: () => boolean;
  hasCompletedOnboarding: () => boolean;
}

export const createAuthUtils = (
  get: () => any
): AuthUtils => ({
  getCurrentUser: () => get().currentUser,
  isUserAuthenticated: () => get().isAuthenticated,
  hasCompletedOnboarding: () => get().onboardingCompleted
});
