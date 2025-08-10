import React, { useEffect, useState } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { useUserStore } from '../state/useUserStore';
import AppNavigator from './AppNavigator';
import AuthNavigator from './AuthNavigator';
import WelcomeOnboardingScreen from '../screens/WelcomeOnboardingScreen';
import FirebaseAuthService from '../services/firebaseAuthService';
import AnalyticsService from '../services/AnalyticsService';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function RootNavigator() {
  const [isLoading, setIsLoading] = useState(true);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const { currentUser, setCurrentUser, hasManuallySignedOut, setHasManuallySignedOut } = useUserStore();
  
  // Dev-only auto-login to streamline testing
  const AUTO_LOGIN = __DEV__;
  
  useEffect(() => {
    const initializeApp = async () => {
      try {
        const authService = FirebaseAuthService.getInstance();
        
        // Set up auth state listener
        const unsubscribe = authService.onAuthStateChanged(async (user) => {
          if (user) {
            setCurrentUser(user);
            await AnalyticsService.getInstance().initialize(user.id);
            
            // Check if user needs onboarding
            const onboardingCompleted = await AsyncStorage.getItem('onboarding_completed');
            if (!onboardingCompleted) {
              setShowOnboarding(true);
            }
          } else {
            setCurrentUser(null);
            setShowOnboarding(false);
          }
        });

        if (AUTO_LOGIN && !hasManuallySignedOut) {
          // Development bypass - only if no user is already persisted
          if (!currentUser) {
            const user = {
              id: 'billchop-user',
              name: 'BillChop User',
              email: 'user@billchop.com',
              createdAt: new Date(),
              isActive: true,
              joinedAt: new Date(),
              preferences: { 
                currency: 'USD', 
                language: 'en', 
                notifications: true,
                privacySettings: {
                  showInCommunity: true,
                  showDependencyScore: true,
                  showActivityLevel: true,
                  showInCommunityDirectory: true,
                  allowSearchByEmailName: true
                }
              }
            };
            setCurrentUser(user);
            await AnalyticsService.getInstance().initialize(user.id);
            
            // Skip onboarding for dev user
            await AsyncStorage.setItem('onboarding_completed', 'true');
          } else {
            // User is already persisted, just initialize analytics
            await AnalyticsService.getInstance().initialize(currentUser.id);
          }
        }

        // Cleanup function will be called on component unmount
        return unsubscribe;
      } catch (error) {
        console.error('App initialization error:', error);
      } finally {
        setIsLoading(false);
      }
    };

    initializeApp();
  }, [setCurrentUser, currentUser, hasManuallySignedOut]);

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F3F4F6' }}>
        <ActivityIndicator size="large" color="#3B82F6" />
      </View>
    );
  }

  // Show onboarding for new users
  if (currentUser && showOnboarding && !hasManuallySignedOut) {
    return (
      <WelcomeOnboardingScreen 
        onComplete={() => setShowOnboarding(false)} 
      />
    );
  }

  // If user explicitly signed out, ensure we show Auth stack even in dev
  return currentUser && !hasManuallySignedOut ? <AppNavigator /> : <AuthNavigator />;
} 