/**
 * User Management Actions
 * 
 * Handles user profile and data management:
 * - Profile updates
 * - User data retrieval
 */

import type { AuthResult } from '../../services/facade/profileService';
import { User } from '../../types';
import { devConsole } from '../../utils/consoleCleanup';

export interface UserManagementActions {
  updateUserProfile: (userId: string, updates: Partial<User>) => Promise<AuthResult>;
  getUserData: (userId: string) => Promise<User | null>;
}

export const createUserManagementActions = (
  set: (partial: any) => void,
  get: () => any
): UserManagementActions => {
  const loadAuthService = async () => {
    const { profileService } = await import('../../services/facade/profileService');
    return profileService.auth;
  };

  return {
    updateUserProfile: async (userId: string, updates: Partial<User>) => {
      try {
        const authService = await loadAuthService();
        const result = await authService.updateUserProfile(userId, updates);
        
        if (result.success && result.user) {
          set({ currentUser: result.user });
        }
        
        return result;
      } catch (error) {
        return {
          success: false,
          error: error instanceof Error ? error.message : 'Profile update failed'
        };
      }
    },

    getUserData: async (userId: string) => {
      try {
        const authService = await loadAuthService();
        return await authService.getUserData(userId);
      } catch (error) {
        devConsole.error('❌ User Management: Failed to get user data:', error);
        return null;
      }
    }
  };
};
