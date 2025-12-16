import React, { useState, useEffect } from 'react';
import UnifiedLoginScreen from '../screens/UnifiedLoginScreen';
import WelcomeOnboardingScreen from '../screens/WelcomeOnboardingScreen';
import { View } from 'react-native';
import { useAuthStore } from '../state/useAuthStore';
import FinoraLoadingCharacter from '../components/FinoraLoadingCharacter';
import { useTheme } from '../context/ThemeContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Animated, { FadeIn, FadeOut, useSharedValue, useAnimatedStyle, withTiming } from 'react-native-reanimated';

type AuthSuccessHandler = (user: unknown) => void;

interface AuthNavigatorProps {
  onAuthSuccess: AuthSuccessHandler;
}

const HAS_SEEN_WELCOME_ONBOARDING_KEY = 'hasSeenWelcomeOnboarding';

export default function AuthNavigator({ onAuthSuccess }: AuthNavigatorProps) {
  const { onboardingCompleted, isLoading, isAuthenticated, currentUser } = useAuthStore();
  // @ts-ignore - internal hydration flag not in public type
  const authReady = useAuthStore((s: any) => (s as any).authReady ?? false);
  const { colors } = useTheme();
  const [hasSeenWelcomeOnboarding, setHasSeenWelcomeOnboarding] = useState<boolean | null>(null);
  const [isCheckingOnboarding, setIsCheckingOnboarding] = useState(true);
  const [showLoginScreen, setShowLoginScreen] = useState(false);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const welcomeOpacity = useSharedValue(1);
  const loginOpacity = useSharedValue(0);

  // Check if user has seen welcome onboarding
  useEffect(() => {
    const checkWelcomeOnboarding = async () => {
      try {
        const value = await AsyncStorage.getItem(HAS_SEEN_WELCOME_ONBOARDING_KEY);
        const hasSeen = value === 'true';
        setHasSeenWelcomeOnboarding(hasSeen);
        // Always mount login screen, but control visibility
        setShowLoginScreen(true);
        if (hasSeen) {
          // User has seen onboarding, show login screen immediately
          loginOpacity.value = 1;
          welcomeOpacity.value = 0;
        } else {
          // User hasn't seen onboarding, show welcome screen, hide login screen
          loginOpacity.value = 0;
          welcomeOpacity.value = 1;
        }
      } catch (error) {
        console.warn('Failed to check welcome onboarding status:', error);
        setHasSeenWelcomeOnboarding(false); // Default to showing onboarding on error
        setShowLoginScreen(true);
        loginOpacity.value = 0;
        welcomeOpacity.value = 1;
      } finally {
        setIsCheckingOnboarding(false);
      }
    };

    checkWelcomeOnboarding();
  }, []);

  const handleWelcomeOnboardingComplete = async () => {
    try {
      // Mark that we're transitioning to prevent unmounting welcome screen too early
      setIsTransitioning(true);
      
      // Ensure login screen is mounted first
      setShowLoginScreen(true);
      
      // Save to AsyncStorage first (don't wait for animation)
      try {
        await AsyncStorage.setItem(HAS_SEEN_WELCOME_ONBOARDING_KEY, 'true');
      } catch (error) {
        console.warn('Failed to save welcome onboarding status:', error);
        // Continue anyway - this is not critical
      }
      
      // Start fade out welcome and fade in login simultaneously
      welcomeOpacity.value = withTiming(0, { duration: 300 });
      loginOpacity.value = withTiming(1, { duration: 400 }, (finished) => {
        // Only update state after login screen is fully visible to prevent blank screen
        if (finished) {
          setHasSeenWelcomeOnboarding(true);
          setIsTransitioning(false);
        }
      });
      
      // Fallback timeout: ensure transition completes even if animation callback doesn't fire
      setTimeout(() => {
        setHasSeenWelcomeOnboarding(true);
        setIsTransitioning(false);
      }, 500); // Slightly longer than animation duration
    } catch (error) {
      console.warn('Failed to start transition:', error);
      // Fallback: show login immediately
      setShowLoginScreen(true);
      welcomeOpacity.value = 0;
      loginOpacity.value = 1;
      setHasSeenWelcomeOnboarding(true);
      setIsTransitioning(false);
    }
  };

  const welcomeAnimatedStyle = useAnimatedStyle(() => {
    return {
      opacity: welcomeOpacity.value,
      position: welcomeOpacity.value === 0 ? 'absolute' : 'relative',
      width: '100%',
      height: '100%',
    };
  });

  const loginAnimatedStyle = useAnimatedStyle(() => {
    return {
      opacity: loginOpacity.value,
      position: loginOpacity.value === 0 ? 'absolute' : 'relative',
      width: '100%',
      height: '100%',
    };
  });

  // ✅ FIX: Show loading only while checking welcome onboarding status
  // Do NOT show loading during login attempts - let the login screen handle its own loading state
  if (isCheckingOnboarding) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center',
          backgroundColor: colors.background,
        }}
      >
        <FinoraLoadingCharacter 
          size="medium" 
          showText={false}
        />
      </View>
    );
  }

  // ✅ FIX: If user is authenticated, AuthNavigator shouldn't be shown
  // SimpleRootNavigator handles authenticated users
  // This component is only for unauthenticated users
  if (isAuthenticated && currentUser) {
    return null; // Let SimpleRootNavigator handle it
  }

  // If onboarding status is unknown or auth not ready yet, show loader to avoid flashing onboarding
  const onboardingUnknown =
    isAuthenticated && (onboardingCompleted as any) === (null as any);

  if (!authReady || onboardingUnknown) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center',
          backgroundColor: colors.background,
        }}
      >
        <FinoraLoadingCharacter 
          size="medium" 
          showText={false}
        />
      </View>
    );
  }

  // ✅ Show welcome onboarding for first-time users (before login)
  // Use cross-fade transition for smooth animation
  // Mount both screens but control visibility with opacity for smooth transition
  return (
    <View style={{ flex: 1 }}>
      {/* Welcome Onboarding - shown when user hasn't seen it yet or is transitioning */}
      {(hasSeenWelcomeOnboarding === false || isTransitioning) && (
        <Animated.View style={[{ flex: 1 }, welcomeAnimatedStyle]}>
          <WelcomeOnboardingScreen 
            onComplete={handleWelcomeOnboardingComplete}
          />
        </Animated.View>
      )}
      
      {/* Login Screen - always mounted when showLoginScreen is true, visibility controlled by opacity */}
      {showLoginScreen && (
        <Animated.View style={[{ flex: 1 }, loginAnimatedStyle]}>
          <UnifiedLoginScreen onAuthSuccess={onAuthSuccess} />
        </Animated.View>
      )}
    </View>
  );
}