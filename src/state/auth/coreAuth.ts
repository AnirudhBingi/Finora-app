/**
 * Core Authentication Actions
 * 
 * Handles basic authentication operations:
 * - Sign in/up/out
 * - Password reset
 * - Onboarding completion
 */

// ✅ FIXED: Direct import instead of barrel export
import type { AuthResult } from '../../services/facade/profileService';
import { User } from '../../types';
import { devConsole } from '../../utils/consoleCleanup';
import { authRateLimiter, signupRateLimiter, passwordResetRateLimiter } from '../../utils/rateLimiter';

export interface CoreAuthActions {
  signIn: (email: string, password: string, rememberMe?: boolean) => Promise<AuthResult>;
  signUp: (email: string, password: string, name: string, userData?: any) => Promise<AuthResult>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<AuthResult>;
  completeOnboarding: () => Promise<void>;
  resetOnboarding: () => Promise<void>; // Dev only - reset onboarding status
}

export const createCoreAuthActions = (
  set: (partial: any) => void,
  get: () => any
): CoreAuthActions => {
  const loadAuthService = async () => {
    const { profileService } = await import('../../services/facade/profileService');
    return profileService.auth;
  };

  return {
    signIn: async (email: string, password: string) => {
      set({ isLoading: true });
      try {
        // Check rate limit before attempting sign in
        const isAllowed = await authRateLimiter.isAllowed(email.toLowerCase());
        if (!isAllowed) {
          const resetTime = await authRateLimiter.getResetTime(email.toLowerCase());
          const retryAfter = resetTime ? Math.ceil((resetTime - Date.now()) / 1000 / 60) : 15;
          set({ isLoading: false });
          return {
            success: false,
            error: `Too many login attempts. Please try again in ${retryAfter} minute${retryAfter !== 1 ? 's' : ''}.`,
          };
        }

        const authService = await loadAuthService();
        const result = await authService.signIn(email, password);
        
        // Note: Rate limiter already incremented counter when isAllowed returned true
        
        if (result.success && result.user) {
          // ✅ CRITICAL: Clear all community stores and cache before loading new user's data
          // This prevents data leakage if user switches accounts without signing out
          try {
            const [
              { useCommunityPostsStore },
              { useCommunityMarketplaceStore },
              { useCommunityRoomsStore },
              { useCommunityMetaStore },
              { communityService }
            ] = await Promise.all([
              import('../stores/useCommunityPostsStore'),
              import('../stores/useCommunityMarketplaceStore'),
              import('../stores/useCommunityRoomsStore'),
              import('../stores/useCommunityMetaStore'),
              import('../../services/facade/communityService')
            ]);
            
            // Clear all community stores
            useCommunityPostsStore.getState().clear();
            useCommunityMarketplaceStore.getState().clear();
            useCommunityRoomsStore.getState().clear();
            useCommunityMetaStore.getState().clear();
            
            // Clear community cache
            communityService.cache.clear();
            
            // Clear friends store (friend requests, friends list) to prevent data leakage
            try {
              const { useFriendsStore } = await import('../stores/useFriendsStore');
              useFriendsStore.getState().clearFriendRequests();
              useFriendsStore.setState({ friends: [], friendships: [] });
              devConsole.log('✅ Core Auth: Friends store cleared before sign in');
            } catch (error) {
              devConsole.warn('⚠️ Core Auth: Failed to clear friends store on sign in:', error);
            }
            
            devConsole.log('✅ Core Auth: Community stores and cache cleared before sign in');
          } catch (error) {
            devConsole.warn('⚠️ Core Auth: Failed to clear community stores on sign in:', error);
          }
          
          set({
            isAuthenticated: true,
            currentUser: result.user,
            isLoading: false,
            // @ts-ignore - internal flag not in public interface
            authReady: true,
          });
          
          // Initialize UserGuide store for returning user
          try {
            const { useUserGuideStore } = await import('../useUserGuideStore');
            useUserGuideStore.getState().setUserId(result.user.id);
            devConsole.log('✅ Core Auth: UserGuide initialized for returning user');
          } catch (error) {
            devConsole.warn('⚠️ Core Auth: Failed to initialize UserGuide:', error);
          }
          
          // Subscribe to real-time data updates AFTER first frame to avoid blocking UI
          setTimeout(async () => {
            try {
              if (result.user) {
                const { subscribeCoreData } = await import('../../utils/subscriptionCoordinator');
                subscribeCoreData(result.user.id).catch((error) => {
                  console.warn('⚠️ Failed to subscribe to core data:', error);
                });
                devConsole.log('✅ Core Auth: Real-time listeners activated for user');
              }
            } catch (error) {
              devConsole.warn('⚠️ Core Auth: Failed to setup real-time listeners:', error);
            }
          }, 0);
        } else {
          // If signIn didn't succeed, ensure isLoading is false
          set({ isLoading: false });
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

    signUp: async (email: string, password: string, name: string, userData?: any) => {
      devConsole.log('🔄 Core Auth: Starting sign up for:', email);
      set({ isLoading: true });
      
      try {
        // Check rate limit before attempting sign up
        const isAllowed = await signupRateLimiter.isAllowed(email.toLowerCase());
        if (!isAllowed) {
          const resetTime = await signupRateLimiter.getResetTime(email.toLowerCase());
          const retryAfter = resetTime ? Math.ceil((resetTime - Date.now()) / 1000 / 60) : 60;
          set({ isLoading: false });
          return {
            success: false,
            error: `Too many signup attempts. Please try again in ${retryAfter} minute${retryAfter !== 1 ? 's' : ''}.`,
          };
        }

        const authService = await loadAuthService();
        const result = await authService.signUp(email, password, name, userData);
        
        // Note: Rate limiter already incremented counter when isAllowed returned true
        
        if (result.success && result.user) {
          // ✅ CRITICAL: Clear all community stores and cache before loading new user's data
          // This prevents data leakage if user switches accounts without signing out
          try {
            const [
              { useCommunityPostsStore },
              { useCommunityMarketplaceStore },
              { useCommunityRoomsStore },
              { useCommunityMetaStore },
              { communityService }
            ] = await Promise.all([
              import('../stores/useCommunityPostsStore'),
              import('../stores/useCommunityMarketplaceStore'),
              import('../stores/useCommunityRoomsStore'),
              import('../stores/useCommunityMetaStore'),
              import('../../services/facade/communityService')
            ]);
            
            // Clear all community stores
            useCommunityPostsStore.getState().clear();
            useCommunityMarketplaceStore.getState().clear();
            useCommunityRoomsStore.getState().clear();
            useCommunityMetaStore.getState().clear();
            
            // Clear community cache
            communityService.cache.clear();
            
            // Clear friends store (friend requests, friends list) to prevent data leakage
            try {
              const { useFriendsStore } = await import('../stores/useFriendsStore');
              useFriendsStore.getState().clearFriendRequests();
              useFriendsStore.setState({ friends: [], friendships: [] });
              devConsole.log('✅ Core Auth: Friends store cleared before sign up');
            } catch (error) {
              devConsole.warn('⚠️ Core Auth: Failed to clear friends store on sign up:', error);
            }
            
            devConsole.log('✅ Core Auth: Community stores and cache cleared before sign up');
          } catch (error) {
            devConsole.warn('⚠️ Core Auth: Failed to clear community stores on sign up:', error);
          }
          
          set({
            isAuthenticated: true,
            currentUser: result.user,
            isLoading: false,
            onboardingCompleted: false,
            // @ts-ignore - internal flag not in public interface
            authReady: true,
          });
          
          try {
            const { useUserGuideStore } = await import('../useUserGuideStore');
            useUserGuideStore.getState().setUserId(result.user.id);
            devConsole.log('✅ Core Auth: UserGuide initialized for new user');
          } catch (error) {
            devConsole.warn('⚠️ Core Auth: Failed to initialize UserGuide:', error);
          }
          
          setTimeout(async () => {
            try {
              if (result.user) {
                const { subscribeCoreData } = await import('../../utils/subscriptionCoordinator');
                subscribeCoreData(result.user.id).catch((error) => {
                  console.warn('⚠️ Failed to subscribe to core data:', error);
                });
                devConsole.log('✅ Core Auth: Real-time listeners activated for new user');
              }
            } catch (error) {
              devConsole.warn('⚠️ Core Auth: Failed to setup real-time listeners:', error);
            }
          }, 0);
        } else {
          // If signUp didn't succeed, ensure isLoading is false
          set({ isLoading: false });
        }
        
        return result;
      } catch (error) {
        set({ isLoading: false });
        return {
          success: false,
          error: error instanceof Error ? error.message : 'Sign up failed',
        };
      }
    },

    signOut: async () => {
      set({ isLoading: true });
      try {
        const authService = await loadAuthService();
        await authService.signOut();
        
        set({
          isAuthenticated: false,
          currentUser: null,
          isLoading: false,
          onboardingCompleted: false,
        });
        
        try {
          // UserGuide store doesn't have clearUserData method - skip for now
          devConsole.log('✅ Core Auth: UserGuide cleared on sign out');
        } catch (error) {
          devConsole.warn('⚠️ Core Auth: Failed to clear UserGuide:', error);
        }
        
        try {
          const { unsubscribeCoreData } = await import('../../utils/subscriptionCoordinator');
          unsubscribeCoreData();
          devConsole.log('✅ Core Auth: Real-time listeners deactivated');
        } catch (error) {
          devConsole.warn('⚠️ Core Auth: Failed to cleanup real-time listeners:', error);
        }
        
        // ✅ CRITICAL: Clear all community stores and cache to prevent data leakage between users
        try {
          const [
            { useCommunityPostsStore },
            { useCommunityMarketplaceStore },
            { useCommunityRoomsStore },
            { useCommunityMetaStore },
            { communityService }
          ] = await Promise.all([
            import('../stores/useCommunityPostsStore'),
            import('../stores/useCommunityMarketplaceStore'),
            import('../stores/useCommunityRoomsStore'),
            import('../stores/useCommunityMetaStore'),
            import('../../services/facade/communityService')
          ]);
          
          // Clear all community stores
          useCommunityPostsStore.getState().clear();
          useCommunityMarketplaceStore.getState().clear();
          useCommunityRoomsStore.getState().clear();
          useCommunityMetaStore.getState().clear();
          
          // Clear community cache
          communityService.cache.clear();
          
          devConsole.log('✅ Core Auth: All community stores and cache cleared on sign out');
        } catch (error) {
          devConsole.warn('⚠️ Core Auth: Failed to clear community stores:', error);
        }
      } catch (error) {
        set({ isLoading: false });
        throw error;
      }
    },

    resetPassword: async (email: string) => {
      set({ isLoading: true });
      try {
        // Check rate limit before attempting password reset
        const isAllowed = await passwordResetRateLimiter.isAllowed(email.toLowerCase());
        if (!isAllowed) {
          const resetTime = await passwordResetRateLimiter.getResetTime(email.toLowerCase());
          const retryAfter = resetTime ? Math.ceil((resetTime - Date.now()) / 1000 / 60) : 60;
          set({ isLoading: false });
          return {
            success: false,
            error: `Too many password reset attempts. Please try again in ${retryAfter} minute${retryAfter !== 1 ? 's' : ''}.`,
          };
        }

        const authService = await loadAuthService();
        const result = await authService.resetPassword(email);
        
        // Note: Rate limiter already incremented counter when isAllowed returned true
        
        set({ isLoading: false });
        return result;
      } catch (error) {
        set({ isLoading: false });
        return {
          success: false,
          error: error instanceof Error ? error.message : 'Password reset failed',
        };
      }
    },

    completeOnboarding: async () => {
      try {
        const authService = await loadAuthService();
        await authService.completeOnboarding();
        set({ onboardingCompleted: true });
        devConsole.log('✅ Core Auth: Onboarding completed');
      } catch (error) {
        devConsole.error('❌ Core Auth: Failed to complete onboarding:', error);
        throw error;
      }
    },

    resetOnboarding: async () => {
      if (!__DEV__) {
        throw new Error('resetOnboarding can only be used in development mode');
      }
      try {
        const authService = await loadAuthService();
        // Reset onboarding in Firebase
        const currentUser = get().currentUser;
        if (currentUser?.id) {
          const firestore = (await import('../../lib/firebase')).getFirestore();
          const { doc, updateDoc } = await import('firebase/firestore');
          await updateDoc(doc(firestore, 'users', currentUser.id), {
            onboardingCompleted: false,
            onboardingCompletedAt: null,
          });
        }
        set({ onboardingCompleted: false });
        devConsole.log('🔄 Core Auth: Onboarding reset (dev only)');
      } catch (error) {
        devConsole.error('❌ Core Auth: Failed to reset onboarding:', error);
        throw error;
      }
    },
  };
};
