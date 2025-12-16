/**
 * Enhanced Authentication Actions
 * 
 * Handles advanced authentication features:
 * - Auto-login functionality
 * - Credential management
 * - Remember me functionality
 */

import type { AuthResult } from '../../services/facade/profileService';
import { devConsole } from '../../utils/consoleCleanup';

export interface EnhancedAuthActions {
  signInWithCredentials: (email: string, password: string, rememberMe?: boolean) => Promise<AuthResult>;
  attemptAutoLogin: () => Promise<AuthResult>;
  saveCredentials: (email: string, password: string, rememberMe?: boolean) => Promise<void>;
  clearSavedCredentials: () => Promise<void>;
  setAutoLogin: (enabled: boolean) => Promise<void>;
  isAutoLoginEnabled: () => Promise<boolean>;
}

export const createEnhancedAuthActions = (
  set: (partial: any) => void,
  get: () => any
): EnhancedAuthActions => {
  const loadAuthService = async () => {
    const { profileService } = await import('../../services/facade/profileService');
    return profileService.auth;
  };

  return {
    signInWithCredentials: async (email: string, password: string, rememberMe: boolean = false) => {
      set({ isLoading: true });
      try {
        const authService = await loadAuthService();
        const result = await authService.signInWithCredentials(email, password, rememberMe);
        
        if (result.success && result.user) {
          set({
            isAuthenticated: true,
            currentUser: result.user,
            isLoading: false,
            // @ts-ignore - internal flag not in public interface
            authReady: true,
          });
        }
        
        return result;
      } catch (error) {
        set({ isLoading: false });
        return {
          success: false,
          error: error instanceof Error ? error.message : 'Sign in failed',
        };
      }
    },

    attemptAutoLogin: async () => {
      // Auto-login should never block navigation; keep this silent and non-blocking
      try {
        const authService = await loadAuthService();
        const result = await authService.attemptAutoLogin();
        if (result.success && result.user) {
          set({ isAuthenticated: true, currentUser: result.user });
        }
        return result;
      } catch (error) {
        // Swallow errors; return a benign failure without noisy logs
        return { success: false } as AuthResult;
      }
    },

    saveCredentials: async (email: string, password: string, rememberMe: boolean = false) => {
      try {
        const authService = await loadAuthService();
        await authService.saveCredentials(email, password, rememberMe);
        set({ rememberMeEnabled: rememberMe });
      } catch (error) {
        // Non-critical; do not throw
        devConsole.warn('⚠️ Enhanced Auth: Failed to save credentials');
      }
    },

    clearSavedCredentials: async () => {
      try {
        const authService = await loadAuthService();
        await authService.clearSavedCredentials();
        set({ rememberMeEnabled: false });
      } catch (error) {
        devConsole.warn('⚠️ Enhanced Auth: Failed to clear credentials');
      }
    },

    setAutoLogin: async (enabled: boolean) => {
      try {
        const authService = await loadAuthService();
        await authService.setAutoLogin(enabled);
        set({ rememberMeEnabled: enabled });
      } catch (error) {
        devConsole.warn('⚠️ Enhanced Auth: Failed to set auto login');
      }
    },

    isAutoLoginEnabled: async () => {
      try {
        const authService = await loadAuthService();
        return await authService.isAutoLoginEnabled();
      } catch (error) {
        // Non-critical; keep silent in production
        devConsole.warn('⚠️ Enhanced Auth: Failed to check auto login status');
        return false;
      }
    },
  };
};
