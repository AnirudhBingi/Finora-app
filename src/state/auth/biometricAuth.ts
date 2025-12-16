/**
 * Biometric Authentication Actions
 * 
 * Handles biometric authentication features:
 * - Enable/disable biometric authentication
 * - Biometric authentication attempts
 * - Biometric status and settings management
 */

// ✅ FIXED: Direct import instead of barrel export
import type { AuthResult } from '../../services/facade/profileService';
import { devConsole } from '../../utils/consoleCleanup';

export interface BiometricAuthActions {
  enableBiometricAuthentication: (userId: string, settings?: any) => Promise<AuthResult>;
  disableBiometricAuthentication: (userId: string) => Promise<AuthResult>;
  authenticateWithBiometric: (reason?: string) => Promise<AuthResult>;
  checkBiometricStatus: () => Promise<{ available: boolean; enabled: boolean; type?: string }>;
  getBiometricSettings: () => Promise<any>;
  updateBiometricSettings: (userId: string, updates: any) => Promise<AuthResult>;
}

export const createBiometricAuthActions = (
  set: (partial: any) => void,
  get: () => any
): BiometricAuthActions => {
  const loadAuthService = async () => {
    const { profileService } = await import('../../services/facade/profileService');
    return profileService.auth;
  };

  return {
    enableBiometricAuthentication: async (userId: string, settings?: any) => {
      try {
        const authService = await loadAuthService();
        const result = await authService.enableBiometricAuthentication(userId, settings);
        
        if (result.success) {
          set({ 
            biometricEnabled: true,
            biometricSupported: true 
          });
        }
        
        return result;
      } catch (error) {
        return {
          success: false,
          error: error instanceof Error ? error.message : 'Failed to enable biometric authentication'
        };
      }
    },

    disableBiometricAuthentication: async (userId: string) => {
      try {
        const authService = await loadAuthService();
        const result = await authService.disableBiometricAuthentication();
        
        if (result.success) {
          set({ biometricEnabled: false });
        }
        
        return result;
      } catch (error) {
        return {
          success: false,
          error: error instanceof Error ? error.message : 'Failed to disable biometric authentication'
        };
      }
    },

    authenticateWithBiometric: async (reason?: string) => {
      try {
        const authService = await loadAuthService();
        const result = await authService.authenticateWithBiometric();
        
        if (result.success && result.user) {
          set({
            isAuthenticated: true,
            currentUser: result.user,
            isLoading: false
          });
        }
        
        return result;
      } catch (error) {
        return {
          success: false,
          error: error instanceof Error ? error.message : 'Biometric authentication failed'
        };
      }
    },

    checkBiometricStatus: async () => {
      try {
        const authService = await loadAuthService();
        const status = await authService.checkBiometricStatus();
        
        set({
          biometricSupported: status.available,
          biometricEnabled: status.enabled
        });
        
        return status;
      } catch (error) {
        devConsole.error('❌ Biometric Auth: Failed to check biometric status:', error);
        return { available: false, enabled: false };
      }
    },

    getBiometricSettings: async () => {
      try {
        const authService = await loadAuthService();
        return await authService.getBiometricSettings();
      } catch (error) {
        devConsole.error('❌ Biometric Auth: Failed to get biometric settings:', error);
        return null;
      }
    },

    updateBiometricSettings: async (userId: string, updates: any) => {
      try {
        const authService = await loadAuthService();
        return await authService.updateBiometricSettings(userId, updates);
      } catch (error) {
        return {
          success: false,
          error: error instanceof Error ? error.message : 'Failed to update biometric settings'
        };
      }
    }
  };
};
