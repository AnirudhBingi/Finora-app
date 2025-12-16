import React, { useEffect, useState, useRef } from 'react';
import { View, ActivityIndicator, Text, TouchableOpacity, Modal } from 'react-native';
import AppNavigator from './AppNavigator';
import AuthNavigator from './AuthNavigator';
import PostLoginOnboardingScreen from '../screens/PostLoginOnboardingScreen';
import SplashScreen from '../components/SplashScreen';
import { ThemeProvider, useTheme } from '../context/ThemeContext';
import { useAuthStore } from '../state/useAuthStore';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

function SimpleRootNavigatorContent() {
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showSplash, setShowSplash] = useState(true);
  const [showPostLoginTransition, setShowPostLoginTransition] = useState(false);
  const [justAuthenticated, setJustAuthenticated] = useState(false);
  const previousAuthState = useRef<{ isAuthenticated: boolean; onboardingCompleted: boolean }>({
    isAuthenticated: false,
    onboardingCompleted: false,
  });
  const { colors } = useTheme();
  
  const { 
    isAuthenticated, 
    currentUser, 
    onboardingCompleted, 
    isLoading: authLoading 
  } = useAuthStore();
  // @ts-ignore - internal hydration flag
  const authReady = useAuthStore((s: any) => (s as any).authReady ?? false);
  
  // Import subscription coordinator utility (not a store to avoid memory leaks)
  const [subscriptionCoordinator, setSubscriptionCoordinator] = useState<{
    subscribeCoreData: (userId: string) => Promise<() => void>;
    unsubscribeCoreData: () => void;
    reconcileLocalData: (userId: string) => Promise<void>;
  } | null>(null);

  useEffect(() => {
    // Dynamically import to avoid circular dependencies
    import('../utils/subscriptionCoordinator').then(module => {
      setSubscriptionCoordinator({
        subscribeCoreData: module.subscribeCoreData,
        unsubscribeCoreData: module.unsubscribeCoreData,
        reconcileLocalData: module.reconcileLocalData,
      });
    });
  }, []);

  useEffect(() => {
    console.log('🔄 SimpleRootNavigator mounting...');
    console.log('🔐 Auth state:', { isAuthenticated, onboardingCompleted, authLoading, currentUser: currentUser?.name });
    console.log('📱 Should show PostLoginOnboarding?', !onboardingCompleted && isAuthenticated && !authLoading);
    
    setIsLoading(false);

    // ✅ Detect when user JUST authenticated (transition from unauthenticated to authenticated)
    const wasUnauthenticated = !previousAuthState.current.isAuthenticated;
    const isNowAuthenticated = isAuthenticated && !authLoading && currentUser;
    const justLoggedIn = wasUnauthenticated && isNowAuthenticated;
    
    // Update previous state
    previousAuthState.current = {
      isAuthenticated: isAuthenticated || false,
      onboardingCompleted: onboardingCompleted || false,
    };

    // ✅ Show smooth transition when user just authenticated and needs onboarding
    if (justLoggedIn && !onboardingCompleted) {
      setJustAuthenticated(true);
      // Brief delay for smooth transition after login/signup (like Instagram, TikTok)
      setShowPostLoginTransition(true);
      const timer = setTimeout(() => {
        setShowPostLoginTransition(false);
      }, 600); // 600ms smooth transition - feels natural and not too slow
      return () => clearTimeout(timer);
    } else if (isAuthenticated && onboardingCompleted) {
      // Reset flags when onboarding is completed
      setJustAuthenticated(false);
      setShowPostLoginTransition(false);
    } else {
      setShowPostLoginTransition(false);
    }
  }, [isAuthenticated, onboardingCompleted, authLoading, currentUser]);

  const subscriptionCleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (!subscriptionCoordinator) {
      return;
    }

    let cancelled = false;

    const setup = async () => {
      if (isAuthenticated && currentUser?.id) {
        console.log('✅ User authenticated, setting up data subscriptions');
        try {
          subscriptionCleanupRef.current?.();
          subscriptionCleanupRef.current = null;

          const cleanup = await subscriptionCoordinator.subscribeCoreData(currentUser.id);
          if (!cancelled) {
            subscriptionCleanupRef.current = cleanup;
            subscriptionCoordinator.reconcileLocalData(currentUser.id);
          } else if (cleanup) {
            cleanup();
          }
        } catch (error) {
          console.warn('⚠️ Failed to subscribe to core data:', error);
        }
      } else {
        console.log('👋 User not authenticated, clearing data subscriptions');
        subscriptionCleanupRef.current?.();
        subscriptionCleanupRef.current = null;
        try {
          subscriptionCoordinator.unsubscribeCoreData();
        } catch (error) {
          console.log('Failed to clear expense subscriptions:', error);
        }
      }
    };

    setup();

    return () => {
      cancelled = true;
      subscriptionCleanupRef.current?.();
      subscriptionCleanupRef.current = null;
    };
  }, [isAuthenticated, currentUser?.id, subscriptionCoordinator]);

  // ✅ CLEAR NAVIGATION FLOW (See docs/NAVIGATION_FLOW.md for full documentation)
  // 
  // Flow Decision Tree (executed in order):
  // 1. Error State → Show Error Screen
  // 2. Loading State → Show Loading Screen  
  // 3. Not Authenticated → AuthNavigator (Login/Signup) → When signed out, lands here
  // 4. Authenticated + Auth Not Ready → Loading (wait for auth state to load)
  // 5. Smooth Transition → Brief overlay after login/signup
  // 6. Authenticated + Not Onboarded → PostLoginOnboardingScreen (Full-screen, no nav bars)
  // 7. Authenticated + Onboarded → AppNavigator (Dashboard)
  //
  // Key Principles:
  // - SimpleRootNavigator is the single source of truth for navigation decisions
  // - Only one screen stack visible at a time
  // - Onboarding is shown INSTEAD of AppNavigator, not within it (no nav bars)
  // - Smooth transitions for better UX
  // - When signed out, always lands on login screen
  
  // 1. Show error if initialization failed
  if (error) {
    return (
      <View style={{
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: colors.background || '#F3F4F6',
        padding: 20
      }}>
        <Text style={{ color: colors.error || '#EF4444', fontSize: 18, textAlign: 'center', marginBottom: 16 }}>
          Initialization Failed
        </Text>
        <Text style={{ color: colors.textSecondary || '#6B7280', fontSize: 14, textAlign: 'center', marginBottom: 20 }}>
          {error}
        </Text>
        <TouchableOpacity
          onPress={() => {
            setError(null);
            setIsLoading(false);
          }}
          style={{
            backgroundColor: colors.primary || '#3B82F6',
            paddingVertical: 12,
            paddingHorizontal: 24,
            borderRadius: 8
          }}
        >
          <Text style={{ color: 'white', fontSize: 16 }}>
            Try Again
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  // 1. Show splash screen on app launch
  if (showSplash) {
    return (
      <SplashScreen 
        onFinish={() => {
          setShowSplash(false);
          setIsLoading(false);
        }}
        duration={2000}
      />
    );
  }

  // 2. Show loading while auth state is initializing (only during initial app load, not during login)
  // If user is authenticated and authReady, don't show loading even if authLoading is temporarily true
  if (isLoading || (authLoading && (!isAuthenticated || !authReady))) {
    return (
      <View style={{
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: colors.background || '#F3F4F6'
      }}>
        <ActivityIndicator size="large" color={colors.primary || '#6366F1'} />
      </View>
    );
  }

  // 3. Not authenticated → Show welcome onboarding (if first time) or login/signup screen
  if (!isAuthenticated) {
    console.log('📱 Flow: Not authenticated → Showing AuthNavigator (Welcome Onboarding → Login/Signup)');
    return (
      <AuthNavigator 
        onAuthSuccess={(user: unknown) => {
          const displayName = typeof user === 'object' && user && 'name' in user
            ? (user as { name?: string }).name
            : 'unknown';
          console.log('🎉 User authenticated:', displayName ?? 'unknown');
        }}
      />
    );
  }

  // 4. Authenticated but auth state not ready → Wait (prevents flashing wrong screen)
  if (!authReady) {
    console.log('📱 Flow: Authenticated but auth not ready → Showing loading');
    return (
      <View style={{
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: colors.background || '#F3F4F6'
      }}>
        <ActivityIndicator size="large" color={colors.primary || '#6366F1'} />
      </View>
    );
  }

  // 5. Smooth transition after login/signup (for new users)
  if (showPostLoginTransition) {
    console.log('📱 Flow: Showing smooth transition after login/signup');
    return (
      <Modal
        visible={true}
        animationType="fade"
        transparent={true}
        statusBarTranslucent={true}
        hardwareAccelerated={true}
      >
        <Animated.View 
          entering={FadeIn.duration(200)}
          exiting={FadeOut.duration(300)}
          style={{
            flex: 1,
            backgroundColor: colors.background || '#000000',
            justifyContent: 'center',
            alignItems: 'center',
          }}
        >
          <ActivityIndicator size="large" color={colors.primary || '#6366F1'} />
        </Animated.View>
      </Modal>
    );
  }

  // 6. Handle null onboardingCompleted state (tri-state: null, false, true)
  // If onboardingCompleted is null, we need to wait until it's known to avoid showing wrong screen
  if (onboardingCompleted === null || onboardingCompleted === undefined) {
    console.log('📱 Flow: Authenticated but onboarding status unknown → Showing loading');
    return (
      <View style={{
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: colors.background || '#F3F4F6'
      }}>
        <ActivityIndicator size="large" color={colors.primary || '#6366F1'} />
      </View>
    );
  }

  // 7. Authenticated but onboarding not completed → Show post-login onboarding
  // This shows after signup (new users), existing users who login skip this
  if (onboardingCompleted === false) {
    console.log('📱 Flow: Authenticated but not onboarded → Showing PostLoginOnboardingScreen');
    return (
      <Animated.View 
        entering={FadeIn.duration(400)}
        exiting={FadeOut.duration(300)}
        style={{ flex: 1 }}
      >
        <PostLoginOnboardingScreen 
          onComplete={async () => {
            console.log('✅ Post-login onboarding completed, transitioning to dashboard');
            // Onboarding completion updates authStore.onboardingCompleted
            // This will trigger a re-render and show AppNavigator
          }}
          onAddFirstFriend={() => {
            console.log('📱 User wants to add first friend after onboarding');
            // Navigation handled after onboarding completes and AppNavigator is mounted
          }}
          onCreateFirstExpense={() => {
            console.log('📱 User wants to create first expense after onboarding');
            // Navigation handled after onboarding completes and AppNavigator is mounted
          }}
        />
      </Animated.View>
    );
  }

  // 8. Authenticated and onboarded → Show main app (Dashboard)
  // Existing users who login go directly here (skip post-login onboarding)
  console.log('📱 Flow: Authenticated and onboarded → Showing AppNavigator (Dashboard)');
  return <AppNavigator />;
}

export default function SimpleRootNavigator() {
  return (
    <ThemeProvider>
      <SimpleRootNavigatorContent />
    </ThemeProvider>
  );
}