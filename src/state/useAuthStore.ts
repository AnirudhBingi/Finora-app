import { create } from 'zustand';
import { authService, AuthState, AuthResult } from '../services/authService';
import { User } from '../types';
import { useUserGuideStore } from './useUserGuideStore';

interface AuthStoreState extends AuthState {
  // Actions
  signIn: (email: string, password: string, rememberMe?: boolean) => Promise<AuthResult>;
  signUp: (email: string, password: string, name: string, userData?: any) => Promise<AuthResult>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<AuthResult>;
  completeOnboarding: () => Promise<void>;
  
  // Enhanced authentication methods
  signInWithCredentials: (email: string, password: string, rememberMe?: boolean) => Promise<AuthResult>;
  attemptAutoLogin: () => Promise<AuthResult>;
  saveCredentials: (email: string, password: string, rememberMe?: boolean) => Promise<void>;
  clearSavedCredentials: () => Promise<void>;
  setAutoLogin: (enabled: boolean) => Promise<void>;
  isAutoLoginEnabled: () => Promise<boolean>;
  
  // User management methods
  updateUserProfile: (userId: string, updates: Partial<User>) => Promise<AuthResult>;
  getUserData: (userId: string) => Promise<User | null>;
  
  // Biometric authentication methods
  enableBiometricAuthentication: (userId: string, settings?: any) => Promise<AuthResult>;
  disableBiometricAuthentication: (userId: string) => Promise<AuthResult>;
  authenticateWithBiometric: (reason?: string) => Promise<AuthResult>;
  checkBiometricStatus: () => Promise<{ available: boolean; enabled: boolean; type?: string }>;
  getBiometricSettings: () => Promise<any>;
  updateBiometricSettings: (userId: string, updates: any) => Promise<AuthResult>;
  
  // Two-factor authentication methods
  enableTwoFactorAuthentication: (userId: string, method: string, contactInfo: string) => Promise<AuthResult>;
  verifyTwoFactorSetup: (userId: string, code: string) => Promise<AuthResult>;
  disableTwoFactorAuthentication: (userId: string) => Promise<AuthResult>;
  verifyTwoFactorCode: (userId: string, code: string) => Promise<AuthResult>;
  isTwoFactorEnabled: () => Promise<boolean>;
  getTwoFactorSettings: () => Promise<any>;
  getBackupCodes: () => Promise<any[]>;
  
  // Utility methods
  getCurrentUser: () => User | null;
  isUserAuthenticated: () => boolean;
  hasCompletedOnboarding: () => boolean;
}

export const useAuthStore = create<AuthStoreState>((set, get) => ({
  // Initial state - start with onboarding as not completed for new users
  isAuthenticated: false,
  currentUser: null,
  isLoading: false,
  onboardingCompleted: false, // Changed to false so new users see onboarding
  biometricSupported: false,
  biometricEnabled: false,
  rememberMeEnabled: false,

  // Actions
  signIn: async (email: string, password: string) => {
    set({ isLoading: true });
    try {
      const result = await authService.signIn(email, password);
      if (result.success && result.user) {
        set({
          isAuthenticated: true,
          currentUser: result.user,
          isLoading: false
        });
        
        // Initialize UserGuide store for returning user
        try {
          useUserGuideStore.getState().setUserId(result.user.id);
          console.log('✅ Auth store: UserGuide initialized for returning user');
        } catch (error) {
          console.warn('⚠️ Auth store: Failed to initialize UserGuide:', error);
        }
        
        // ✅ NEW: Subscribe to real-time data updates
        try {
          const { useExpenseStore } = await import('./useExpenseStore');
          useExpenseStore.getState().subscribeCoreData(result.user.id);
          console.log('✅ Auth store: Real-time listeners activated for user');
        } catch (error) {
          console.warn('⚠️ Auth store: Failed to setup real-time listeners:', error);
        }
      }
      return result;
    } catch (error) {
      set({ isLoading: false });
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Sign in failed'
      };
    }
  },

  signUp: async (email: string, password: string, name: string, userData?: any) => {
    console.log('🔄 Auth store: Starting sign up for:', email);
    set({ isLoading: true });
    try {
      const result = await authService.signUp(email, password, name, userData);
      console.log('🔄 Auth store: Sign up result:', { success: result.success, hasUser: !!result.user });
      
      if (result.success && result.user) {
        console.log('✅ Auth store: Sign up successful, updating state for user:', result.user.name);
        set({
          isAuthenticated: true,
          currentUser: result.user,
          isLoading: false
        });
        
        // Initialize UserGuide store for new user
        try {
          useUserGuideStore.getState().setUserId(result.user.id);
          console.log('✅ Auth store: UserGuide initialized for new user');
        } catch (error) {
          console.warn('⚠️ Auth store: Failed to initialize UserGuide:', error);
        }
        
        console.log('✅ Auth store: State updated successfully');
        
        // ✅ NEW: Subscribe to real-time data updates
        try {
          const { useExpenseStore } = await import('./useExpenseStore');
          useExpenseStore.getState().subscribeCoreData(result.user.id);
          console.log('✅ Auth store: Real-time listeners activated for new user');
        } catch (error) {
          console.warn('⚠️ Auth store: Failed to setup real-time listeners:', error);
        }
      } else {
        console.warn('⚠️ Auth store: Sign up failed or no user returned');
        console.warn('⚠️ Error details:', result.error);
      }
      return result;
    } catch (error) {
      console.error('❌ Auth store: Sign up error:', error);
      set({ isLoading: false });
      
      // Provide more specific error messages
      let errorMessage = 'Sign up failed';
      if (error instanceof Error) {
        if (error.message.includes('Failed to create user profile')) {
          errorMessage = 'Failed to create user profile - please try again';
        } else if (error.message.includes('Firebase connection test failed')) {
          errorMessage = 'Connection error - please check your internet connection';
        } else if (error.message.includes('Permission denied')) {
          errorMessage = 'Permission error - please contact support';
        } else {
          errorMessage = error.message;
        }
      }
      
      return {
        success: false,
        error: errorMessage
      };
    }
  },

  signOut: async () => {
    set({ isLoading: true });
    try {
      // ✅ NEW: Cleanup real-time listeners before sign out
      try {
        const { useExpenseStore } = await import('./useExpenseStore');
        useExpenseStore.getState().unsubscribeCoreData();
        console.log('✅ Auth store: Real-time listeners cleaned up');
      } catch (error) {
        console.warn('⚠️ Auth store: Failed to cleanup listeners:', error);
      }
      
      // Clear saved credentials on sign out
      await get().clearSavedCredentials();
      await authService.signOut();
      set({
        isAuthenticated: false,
        currentUser: null,
        isLoading: false
      });
    } catch (error) {
      set({ isLoading: false });
      console.error('❌ Sign out failed:', error);
    }
  },

  resetPassword: async (email: string) => {
    set({ isLoading: true });
    try {
      const result = await authService.resetPassword(email);
      set({ isLoading: false });
      return result;
    } catch (error) {
      set({ isLoading: false });
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Password reset failed'
      };
    }
  },

  completeOnboarding: async () => {
    try {
      await authService.completeOnboarding();
      set({ onboardingCompleted: true });
    } catch (error) {
      console.error('❌ Failed to complete onboarding:', error);
    }
  },

  // Enhanced authentication methods
  signInWithCredentials: async (email: string, password: string, rememberMe: boolean = false) => {
    set({ isLoading: true });
    try {
      const result = await authService.signInWithCredentials(email, password, rememberMe);
      if (result.success && result.user) {
        set({
          isAuthenticated: true,
          currentUser: result.user,
          isLoading: false
        });
      }
      return result;
    } catch (error) {
      set({ isLoading: false });
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Enhanced sign in failed'
      };
    }
  },

  attemptAutoLogin: async () => {
    set({ isLoading: true });
    try {
      const result = await authService.attemptAutoLogin();
      if (result.success && result.user) {
        set({
          isAuthenticated: true,
          currentUser: result.user,
          isLoading: false
        });
      }
      return result;
    } catch (error) {
      set({ isLoading: false });
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Auto-login failed'
      };
    }
  },

  saveCredentials: async (email: string, password: string, rememberMe: boolean = false) => {
    try {
      await authService.saveCredentials(email, password, rememberMe);
    } catch (error) {
      console.error('❌ Failed to save credentials:', error);
    }
  },

  clearSavedCredentials: async () => {
    try {
      await authService.clearSavedCredentials();
    } catch (error) {
      console.error('❌ Failed to clear saved credentials:', error);
    }
  },

  setAutoLogin: async (enabled: boolean) => {
    try {
      await authService.setAutoLogin(enabled);
    } catch (error) {
      console.error('❌ Failed to set auto-login:', error);
    }
  },

  isAutoLoginEnabled: async () => {
    try {
      return await authService.isAutoLoginEnabled();
    } catch (error) {
      console.error('❌ Failed to check auto-login status:', error);
      return false;
    }
  },

  // User management methods
  updateUserProfile: async (userId: string, updates: Partial<User>) => {
    try {
      const result = await authService.updateUserProfile(userId, updates);
      if (result.success && get().currentUser?.id === userId) {
        // Update local state if updating current user
        const currentUser = get().currentUser;
        if (currentUser) {
          set({ currentUser: { ...currentUser, ...updates } as User });
        }
      }
      return result;
    } catch (error) {
      console.error('❌ Failed to update user profile:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update profile'
      };
    }
  },

  getUserData: async (userId: string) => {
    try {
      return await authService.getUserData(userId);
    } catch (error) {
      console.error('❌ Failed to get user data:', error);
      return null;
    }
  },

  // Biometric authentication methods
  enableBiometricAuthentication: async (userId: string, settings?: any) => {
    try {
      const result = await authService.enableBiometricAuthentication(userId, settings);
      if (result.success) {
        set({ biometricEnabled: true });
      }
      return result;
    } catch (error) {
      console.error('❌ Failed to enable biometric authentication:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to enable biometric authentication'
      };
    }
  },

  disableBiometricAuthentication: async (userId: string) => {
    try {
      const result = await authService.disableBiometricAuthentication(userId);
      if (result.success) {
        set({ biometricEnabled: false });
      }
      return result;
    } catch (error) {
      console.error('❌ Failed to disable biometric authentication:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to disable biometric authentication'
      };
    }
  },

  authenticateWithBiometric: async (reason?: string) => {
    try {
      const result = await authService.authenticateWithBiometric(reason);
      return result;
    } catch (error) {
      console.error('❌ Failed to authenticate with biometric:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Biometric authentication failed',
        requiresBiometric: true,
        biometricSupported: false
      };
    }
  },

  checkBiometricStatus: async () => {
    try {
      const status = await authService.checkBiometricStatus();
      set({ 
        biometricSupported: status.available,
        biometricEnabled: status.enabled 
      });
      return status;
    } catch (error) {
      console.error('❌ Failed to check biometric status:', error);
      return {
        available: false,
        enabled: false
      };
    }
  },

  getBiometricSettings: async () => {
    try {
      return await authService.getBiometricSettings();
    } catch (error) {
      console.error('❌ Failed to get biometric settings:', error);
      return null;
    }
  },

  updateBiometricSettings: async (userId: string, updates: any) => {
    try {
      return await authService.updateBiometricSettings(userId, updates);
    } catch (error) {
      console.error('❌ Failed to update biometric settings:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update biometric settings'
      };
    }
  },

  // Two-factor authentication methods
  enableTwoFactorAuthentication: async (userId: string, method: string, contactInfo: string) => {
    try {
      return await authService.enableTwoFactorAuthentication(userId, method, contactInfo);
    } catch (error) {
      console.error('❌ Failed to enable 2FA:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to enable 2FA'
      };
    }
  },

  verifyTwoFactorSetup: async (userId: string, code: string) => {
    try {
      return await authService.verifyTwoFactorSetup(userId, code);
    } catch (error) {
      console.error('❌ Failed to verify 2FA setup:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to verify 2FA setup'
      };
    }
  },

  disableTwoFactorAuthentication: async (userId: string) => {
    try {
      return await authService.disableTwoFactorAuthentication(userId);
    } catch (error) {
      console.error('❌ Failed to disable 2FA:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to disable 2FA'
      };
    }
  },

  verifyTwoFactorCode: async (userId: string, code: string) => {
    try {
      return await authService.verifyTwoFactorCode(userId, code);
    } catch (error) {
      console.error('❌ Failed to verify 2FA code:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to verify 2FA code'
      };
    }
  },

  isTwoFactorEnabled: async () => {
    try {
      return await authService.isTwoFactorEnabled();
    } catch (error) {
      console.error('❌ Failed to check 2FA status:', error);
      return false;
    }
  },

  getTwoFactorSettings: async () => {
    try {
      return await authService.getTwoFactorSettings();
    } catch (error) {
      console.error('❌ Failed to get 2FA settings:', error);
      return null;
    }
  },

  getBackupCodes: async () => {
    try {
      return await authService.getBackupCodes();
    } catch (error) {
      console.error('❌ Failed to get backup codes:', error);
      return [];
    }
  },

  // Utility methods
  getCurrentUser: () => get().currentUser,
  isUserAuthenticated: () => get().isAuthenticated,
  hasCompletedOnboarding: () => get().onboardingCompleted,
}));

// Initialize auth state listener
authService.onAuthStateChanged((authState) => {
  console.log('🔄 Auth state changed:', {
    isAuthenticated: authState.isAuthenticated,
    currentUser: authState.currentUser,
    isLoading: authState.isLoading,
    onboardingCompleted: authState.onboardingCompleted,
  });
  
  // Update store state, but preserve onboardingCompleted if it's already true
  // This prevents the onboarding screen from blocking navigation
  const currentState = useAuthStore.getState();
  const newOnboardingCompleted = authState.onboardingCompleted !== undefined 
    ? authState.onboardingCompleted 
    : currentState.onboardingCompleted;
  
  useAuthStore.setState({
    isAuthenticated: authState.isAuthenticated,
    currentUser: authState.currentUser,
    isLoading: authState.isLoading,
    onboardingCompleted: newOnboardingCompleted,
  });
  
  // Initialize UserGuide store when user authenticates
  if (authState.isAuthenticated && authState.currentUser) {
    try {
      useUserGuideStore.getState().setUserId(authState.currentUser.id);
      console.log('✅ Auth state listener: UserGuide initialized for user:', authState.currentUser.id);
    } catch (error) {
      console.warn('⚠️ Auth state listener: Failed to initialize UserGuide:', error);
    }
  }
});
