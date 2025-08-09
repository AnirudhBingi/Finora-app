import React, { useEffect, useState } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { useUserStore } from '../state/useUserStore';
import AppNavigator from './AppNavigator';
import AuthNavigator from './AuthNavigator';
import AuthenticationService from '../services/AuthenticationService';
import AnalyticsService from '../services/AnalyticsService';

export default function RootNavigator() {
  const [isLoading, setIsLoading] = useState(true);
  const { currentUser, setCurrentUser, hasManuallySignedOut, setHasManuallySignedOut } = useUserStore();
  
  // Dev-only auto-login to streamline testing
  const AUTO_LOGIN = __DEV__;
  
  useEffect(() => {
    const initializeApp = async () => {
      try {
        // Initialize authentication service
        await AuthenticationService.getInstance().initialize();
        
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
              preferences: { currency: 'USD', language: 'en', notifications: true }
            };
            setCurrentUser(user);
            await AnalyticsService.getInstance().initialize(user.id);
          } else {
            // User is already persisted, just initialize analytics
            await AnalyticsService.getInstance().initialize(currentUser.id);
          }
        } else {
          // Check for existing session
          const authService = AuthenticationService.getInstance();
          const existingUser = authService.getCurrentUser();
          
          if (existingUser && authService.isAuthenticated()) {
            setCurrentUser(existingUser);
            await AnalyticsService.getInstance().initialize(existingUser.id);
          }
        }
      } catch (error) {
        console.error('App initialization error:', error);
      } finally {
        setIsLoading(false);
      }
    };

    initializeApp();
  }, [setCurrentUser, currentUser]);

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F3F4F6' }}>
        <ActivityIndicator size="large" color="#3B82F6" />
      </View>
    );
  }

   // If user explicitly signed out, ensure we show Auth stack even in dev
   return currentUser && !hasManuallySignedOut ? <AppNavigator /> : <AuthNavigator />;
} 