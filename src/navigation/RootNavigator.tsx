import React, { useEffect, useState } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { useUserStore } from '../state/useUserStore';
import AppNavigator from './AppNavigator';
import AuthNavigator from './AuthNavigator';
import WelcomeOnboardingScreen from '../screens/WelcomeOnboardingScreen';
import SimpleAuthService from '../services/simpleAuthService';
import AnalyticsService from '../services/AnalyticsService';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function RootNavigator() {
  const [isLoading, setIsLoading] = useState(true);
  const { currentUser, setCurrentUser, hasManuallySignedOut } = useUserStore();
  
  // Dev-only auto-login to streamline testing
  const AUTO_LOGIN = __DEV__;
  
  useEffect(() => {
    const initializeApp = async () => {
      try {
        console.log('Initializing app...');
        
        if (AUTO_LOGIN && !hasManuallySignedOut && !currentUser) {
          console.log('Setting up dev user...');
          // Development bypass - create a simple user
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
          
          // Initialize analytics safely
          try {
            await AnalyticsService.getInstance().initialize(user.id);
          } catch (analyticsError) {
            console.log('Analytics service not available:', analyticsError);
          }
        }
        
        console.log('App initialization complete');
      } catch (error) {
        console.error('App initialization error:', error);
      } finally {
        setIsLoading(false);
      }
    };

    initializeApp();
  }, [setCurrentUser, currentUser, hasManuallySignedOut]);

  // Handle user authentication success
  const handleAuthSuccess = (user: any) => {
    console.log('🎉 User authenticated in RootNavigator:', user);
    setCurrentUser(user);
  };

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F3F4F6' }}>
        <ActivityIndicator size="large" color="#3B82F6" />
      </View>
    );
  }

  // Simple navigation logic
  const shouldShowApp = currentUser && !hasManuallySignedOut;
  
  console.log('Navigation decision:', {
    currentUser: !!currentUser,
    hasManuallySignedOut,
    shouldShowApp
  });

  return shouldShowApp ? <AppNavigator /> : <AuthNavigator onAuthSuccess={handleAuthSuccess} />;
} 