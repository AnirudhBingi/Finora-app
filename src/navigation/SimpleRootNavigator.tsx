import React, { useEffect, useState } from 'react';
import { View, ActivityIndicator, Text } from 'react-native';
import { useUserStore } from '../state/useUserStore';
import AppNavigator from './AppNavigator';
import AuthNavigator from './AuthNavigator';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Lazy load Firebase Auth to prevent module-level initialization
function getFirebaseAuthService() {
  const FirebaseAuthService = require('../services/firebaseAuthService').default;
  return FirebaseAuthService;
}

export default function SimpleRootNavigator() {
  const [isLoading, setIsLoading] = useState(true);
  const { currentUser, setCurrentUser, hasManuallySignedOut } = useUserStore();
  
  useEffect(() => {
    const initializeApp = async () => {
      try {
        console.log('🚀 App initialization starting...');
        
        // Wait a bit to ensure Firebase is ready before setting up auth listener
        await new Promise(resolve => setTimeout(resolve, 100));
        
        // Check for manual signout flag
        if (hasManuallySignedOut) {
          console.log('🚫 User manually signed out, skipping Firebase auth check');
          setIsLoading(false);
          return null;
        }
        
        // Setup Firebase auth listener (lazy loaded to prevent module-level initialization)
        console.log('🔐 Setting up Firebase auth listener...');
        const authService = getFirebaseAuthService();
        
        const unsubscribe = authService.onAuthStateChanged((user) => {
          console.log('🔐 Firebase auth state changed:', user ? 'User found' : 'No user');
          if (user) {
            const userData = {
              id: user.uid,
              name: user.displayName || user.email?.split('@')[0] || 'User',
              email: user.email || '',
              profilePicture: user.photoURL,
              createdAt: user.metadata?.creationTime ? new Date(user.metadata.creationTime) : new Date(),
              isActive: true,
              joinedAt: user.metadata?.creationTime ? new Date(user.metadata.creationTime) : new Date(),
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
            setCurrentUser(userData);
          } else {
            setCurrentUser(null);
          }
          setIsLoading(false);
        });

        console.log('✅ Firebase auth listener set up');
        return unsubscribe;
      } catch (error) {
        console.error('❌ Firebase auth setup error:', error);
        console.log('📱 Falling back to local auth only');
        setIsLoading(false);
        return null;
      }
    };

    const cleanup = initializeApp();
    
    return () => {
      if (cleanup && typeof cleanup.then === 'function') {
        cleanup.then((unsubscribe) => {
          if (unsubscribe && typeof unsubscribe === 'function') {
            unsubscribe();
          }
        });
      } else if (cleanup && typeof cleanup === 'function') {
        cleanup();
      }
    };
  }, [hasManuallySignedOut]);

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