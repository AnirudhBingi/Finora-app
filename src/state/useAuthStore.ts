import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { authService, AuthState, AuthResult } from '../services/authService';
import { User } from '../types';

interface AuthStoreState extends AuthState {
  // Actions
  signIn: (email: string, password: string) => Promise<AuthResult>;
  signUp: (email: string, password: string, name: string) => Promise<AuthResult>;
  signOut: () => Promise<void>;
  signInAsGuest: () => Promise<AuthResult>;
  resetPassword: (email: string) => Promise<AuthResult>;
  completeOnboarding: () => Promise<void>;
  
  // Utility methods
  getCurrentUser: () => User | null;
  isUserAuthenticated: () => boolean;
  hasCompletedOnboarding: () => boolean;
}

export const useAuthStore = create<AuthStoreState>()(
  persist(
    (set, get) => ({
      // Initial state
      isAuthenticated: false,
      currentUser: null,
      isLoading: false,
      onboardingCompleted: false,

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

      signUp: async (email: string, password: string, name: string) => {
        set({ isLoading: true });
        try {
          const result = await authService.signUp(email, password, name);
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
            error: error instanceof Error ? error.message : 'Sign up failed'
          };
        }
      },

      signOut: async () => {
        set({ isLoading: true });
        try {
          await authService.signOut();
          set({
            isAuthenticated: false,
            currentUser: null,
            isLoading: false
          });
        } catch (error) {
          set({ isLoading: false });
          throw error;
        }
      },

      signInAsGuest: async () => {
        set({ isLoading: true });
        try {
          const result = await authService.signInAsGuest();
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
            error: error instanceof Error ? error.message : 'Guest sign in failed'
          };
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
          console.error('Failed to complete onboarding:', error);
          throw error;
        }
      },

      // Utility methods
      getCurrentUser: () => get().currentUser,
      isUserAuthenticated: () => get().isAuthenticated,
      hasCompletedOnboarding: () => get().onboardingCompleted,
    }),
    {
      name: 'auth-storage',
      storage: {
        getItem: async (name) => {
          const value = await AsyncStorage.getItem(name);
          return value ? JSON.parse(value) : null;
        },
        setItem: async (name, value) => {
          await AsyncStorage.setItem(name, JSON.stringify(value));
        },
        removeItem: async (name) => {
          await AsyncStorage.removeItem(name);
        },
      },
      // Only persist non-sensitive data
      partialize: (state) => ({
        onboardingCompleted: state.onboardingCompleted,
      } as Partial<AuthStoreState>),
    }
  )
);

// Initialize auth state listener
authService.onAuthStateChanged((authState) => {
  useAuthStore.setState({
    isAuthenticated: authState.isAuthenticated,
    currentUser: authState.currentUser,
    isLoading: authState.isLoading,
    onboardingCompleted: authState.onboardingCompleted,
  });
});
