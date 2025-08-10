import React, { useEffect, useState } from 'react';
import { View, ActivityIndicator, Text } from 'react-native';
import { useUserStore } from '../state/useUserStore';
import FirebaseAuthService from '../services/firebaseAuthService';
import AppNavigator from './AppNavigator';
import AuthNavigator from './AuthNavigator';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function SimpleRootNavigator() {
  const [isLoading, setIsLoading] = useState(true);
  const { currentUser, setCurrentUser, hasManuallySignedOut } = useUserStore();
  
  useEffect(() => {
    const initializeApp = async () => {
      try {
        console.log('🚀 App initialization starting...');
        
        // Set up Firebase Auth state listener
        const firebaseAuth = FirebaseAuthService.getInstance();
        const unsubscribe = firebaseAuth.onAuthStateChanged(async (user) => {
          console.log('🔄 Firebase auth state changed:', user ? `User: ${user.email}` : 'No user');
          
          if (user) {
            setCurrentUser(user);
            
            // Check if user needs onboarding
            const onboardingCompleted = await AsyncStorage.getItem('onboarding_completed');
            if (!onboardingCompleted) {
              console.log('📚 User needs onboarding');
            }
          } else if (!hasManuallySignedOut) {
            // Only clear user if they didn't manually sign out
            setCurrentUser(null);
          }
        });

        // Development auto-login (optional)
        const AUTO_DEV_LOGIN = false; // Set to true if you want auto-login in dev
        if (__DEV__ && AUTO_DEV_LOGIN && !hasManuallySignedOut && !currentUser) {
          console.log('🛠️ Creating dev user...');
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
        
        console.log('✅ App initialization complete');
        
        // Return cleanup function
        return unsubscribe;
      } catch (error) {
        console.error('❌ App initialization error:', error);
      } finally {
        setIsLoading(false);
      }
    };

    const cleanup = initializeApp();
    
    // Cleanup on unmount
    return () => {
      cleanup.then(unsubscribe => {
        if (unsubscribe) unsubscribe();
      });
    };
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