import React, { useEffect, useState } from 'react';
import { View, ActivityIndicator, Text } from 'react-native';
import { useUserStore } from '../state/useUserStore';
import AppNavigator from './AppNavigator';
import AuthNavigator from './AuthNavigator';

export default function SimpleRootNavigator() {
  const [isLoading, setIsLoading] = useState(true);
  const { currentUser, setCurrentUser, hasManuallySignedOut } = useUserStore();
  
  useEffect(() => {
    const initializeApp = async () => {
      try {
        console.log('Simple app initialization...');
        
        // In development, auto-create a user for easier testing
        if (__DEV__ && !hasManuallySignedOut && !currentUser) {
          console.log('Creating dev user...');
          const devUser = {
            id: 'dev-user-' + Date.now(),
            name: 'Dev User',
            email: 'dev@billchop.com',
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
          setCurrentUser(devUser);
        }
        
        console.log('Simple app initialization complete');
      } catch (error) {
        console.error('Simple app initialization error:', error);
      } finally {
        setIsLoading(false);
      }
    };

    initializeApp();
  }, []);

  if (isLoading) {
    return (
      <View style={{ 
        flex: 1, 
        justifyContent: 'center', 
        alignItems: 'center', 
        backgroundColor: '#F3F4F6' 
      }}>
        <ActivityIndicator size="large" color="#3B82F6" />
        <Text style={{ marginTop: 16, color: '#6B7280' }}>
          Loading BillChop...
        </Text>
      </View>
    );
  }

  const shouldShowApp = currentUser && !hasManuallySignedOut;
  
  console.log('Simple navigation decision:', {
    hasCurrentUser: !!currentUser,
    hasManuallySignedOut,
    shouldShowApp
  });

  return shouldShowApp ? <AppNavigator /> : <AuthNavigator />;
}