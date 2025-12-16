/**
 * Two-Factor Authentication Actions
 * 
 * Handles two-factor authentication features:
 * - Enable/disable 2FA
 * - 2FA setup and verification
 * - Backup codes management
 */

// ✅ FIXED: Direct import instead of barrel export
import type { AuthResult } from '../../services/facade/profileService';
import { devConsole } from '../../utils/consoleCleanup';

export interface TwoFactorAuthActions {
  enableTwoFactorAuthentication: (userId: string, method: string, contactInfo: string) => Promise<AuthResult>;
  verifyTwoFactorSetup: (userId: string, code: string) => Promise<AuthResult>;
  disableTwoFactorAuthentication: (userId: string) => Promise<AuthResult>;
  verifyTwoFactorCode: (userId: string, code: string) => Promise<AuthResult>;
  isTwoFactorEnabled: () => Promise<boolean>;
  getTwoFactorSettings: () => Promise<any>;
  getBackupCodes: () => Promise<any[]>;
}

export const createTwoFactorAuthActions = (
  set: (partial: any) => void,
  get: () => any
): TwoFactorAuthActions => {
  const loadAuthService = async () => {
    const { profileService } = await import('../../services/facade/profileService');
    return profileService.auth;
  };

  return {
    enableTwoFactorAuthentication: async (userId: string, method: string, contactInfo: string) => {
      try {
        const authService = await loadAuthService();
        return await authService.enableTwoFactorAuthentication(userId, method, contactInfo);
      } catch (error) {
        return {
          success: false,
          error: error instanceof Error ? error.message : 'Failed to enable two-factor authentication'
        };
      }
    },

    verifyTwoFactorSetup: async (userId: string, code: string) => {
      try {
        const authService = await loadAuthService();
        return await authService.verifyTwoFactorSetup();
      } catch (error) {
        return {
          success: false,
          error: error instanceof Error ? error.message : 'Failed to verify two-factor setup'
        };
      }
    },

    disableTwoFactorAuthentication: async (userId: string) => {
      try {
        const authService = await loadAuthService();
        return await authService.disableTwoFactorAuthentication();
      } catch (error) {
        return {
          success: false,
          error: error instanceof Error ? error.message : 'Failed to disable two-factor authentication'
        };
      }
    },

    verifyTwoFactorCode: async (userId: string, code: string) => {
      try {
        const authService = await loadAuthService();
        return await authService.verifyTwoFactorCode();
      } catch (error) {
        return {
          success: false,
          error: error instanceof Error ? error.message : 'Failed to verify two-factor code'
        };
      }
    },

    isTwoFactorEnabled: async () => {
      try {
        const authService = await loadAuthService();
        return await authService.isTwoFactorEnabled();
      } catch (error) {
        devConsole.error('❌ Two-Factor Auth: Failed to check 2FA status:', error);
        return false;
      }
    },

    getTwoFactorSettings: async () => {
      try {
        const authService = await loadAuthService();
        return await authService.getTwoFactorSettings();
      } catch (error) {
        devConsole.error('❌ Two-Factor Auth: Failed to get 2FA settings:', error);
        return null;
      }
    },

    getBackupCodes: async () => {
      try {
        const authService = await loadAuthService();
        return await authService.getBackupCodes();
      } catch (error) {
        devConsole.error('❌ Two-Factor Auth: Failed to get backup codes:', error);
        return [];
      }
    }
  };
};
