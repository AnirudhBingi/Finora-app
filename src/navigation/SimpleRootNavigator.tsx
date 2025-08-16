import React, { useEffect, useState } from 'react';
import { View, ActivityIndicator, Text, TouchableOpacity } from 'react-native';
import AppNavigator from './AppNavigator';
import AuthNavigator from './AuthNavigator';
import { ThemeProvider } from '../context/ThemeContext';
import { useUserStore } from '../state/useUserStore';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { firebaseAuthService } from '../services/firebase';

export default function SimpleRootNavigator() {
  const [isLoading, setIsLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [hasCheckedAuth, setHasCheckedAuth] = useState(false);

  useEffect(() => {
    console.log('🔄 SimpleRootNavigator mounting...');
    
    const checkAuthenticationState = async () => {
      // Subscribe to Firebase auth changes
      const unsub = firebaseAuthService.addAuthStateListener((fbUser) => {
        console.log('🔐 Firebase auth state changed:', fbUser ? `User: ${fbUser.email || fbUser.uid}` : 'No user');
        
        if (fbUser) {
          // User is authenticated with Firebase
          const mapped = {
            id: fbUser.uid,
            name: fbUser.displayName || fbUser.email || 'User',
            email: fbUser.email || '',
            createdAt: new Date(),
            isActive: true,
            joinedAt: new Date()
          };
          
          console.log('✅ Setting authenticated user:', mapped.name);
          
          // Update both stores
          const { setCurrentUser: setStoreUser } = useUserStore.getState();
          setStoreUser(mapped);
          setCurrentUser(mapped);
          
          // Set up data subscriptions with Firebase UID
          try {
            const expenseStore = require('../state/useExpenseStore');
            const es = expenseStore.useExpenseStore.getState();
            es.subscribeCoreData(fbUser.uid);
            es.reconcileLocalData(fbUser.uid);
          } catch (e) { 
            console.log('Expense subscriptions not initialized:', e); 
          }
          
          // Store user data in AsyncStorage for persistence
          try {
            AsyncStorage.setItem('user_data', JSON.stringify(mapped));
            AsyncStorage.setItem('auth_token', `token_${fbUser.uid}_${Date.now()}`);
          } catch (e) {
            console.warn('Failed to store user data:', e);
          }
        } else {
          // User is NOT authenticated with Firebase
          console.log('👋 User signed out, clearing all data');
          
          // Clear both stores
          const { setCurrentUser: setStoreUser } = useUserStore.getState();
          setStoreUser(null);
          setCurrentUser(null);
          
          // Clear data subscriptions
          try {
            const expenseStore = require('../state/useExpenseStore');
            expenseStore.useExpenseStore.getState().unsubscribeCoreData();
          } catch (e) {
            console.log('Failed to clear expense subscriptions:', e);
          }
          
          // Clear AsyncStorage
          try {
            AsyncStorage.removeItem('user_data');
            AsyncStorage.removeItem('auth_token');
          } catch (e) {
            console.warn('Failed to clear stored data:', e);
          }
        }
        
        setHasCheckedAuth(true);
        setIsLoading(false);
      });

      // Only check onboarding status, don't restore user from AsyncStorage
      try {
        const onboardingCompleted = await AsyncStorage.getItem('onboarding_completed');
        
        if (onboardingCompleted === 'true') {
          console.log('✅ Onboarding completed - waiting for Firebase auth');
          // User has completed onboarding, wait for Firebase auth state
          setCurrentUser(null);
        } else {
          console.log('🆕 New user - show onboarding');
          // New user - show onboarding
          setCurrentUser(null);
        }
      } catch (error) {
        console.error('❌ Error checking onboarding status:', error);
        setError('Failed to check onboarding status');
      }
    };

    checkAuthenticationState();
  }, []);

  // Always show loading first
  if (isLoading || !hasCheckedAuth) {
    console.log('⏳ SimpleRootNavigator showing loading...');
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

  // Handle user authentication success
  const handleUserAuthenticated = async (user: any) => {
    console.log('🎉 User authenticated via login screen:', user);
    
    // Note: The Firebase auth state listener will handle setting the user
    // This function is mainly for the login screen callback
    // The actual user state will be set by the Firebase auth listener
  };

  const handleUserLogout = async () => {
    console.log('👋 User logging out...');
    
    try {
      // Only sign out of Firebase - the auth state listener will handle everything else
      await firebaseAuthService.signOut();
      
      // Set the manual signout flag for the user store
      const { setHasManuallySignedOut } = useUserStore.getState();
      setHasManuallySignedOut(true);
      
      console.log('✅ Logout initiated - Firebase auth listener will handle state cleanup');
    } catch (error) {
      console.error('❌ Error during logout:', error);
    }
  };

  // Show error if authentication check failed
  if (error) {
    return (
      <View style={{ 
        flex: 1, 
        justifyContent: 'center', 
        alignItems: 'center', 
        backgroundColor: '#F3F4F6',
        padding: 20
      }}>
        <Text style={{ color: '#EF4444', fontSize: 18, textAlign: 'center', marginBottom: 16 }}>
          Authentication Error
        </Text>
        <Text style={{ color: '#6B7280', fontSize: 14, textAlign: 'center', marginBottom: 20 }}>
          {error}
        </Text>
        <TouchableOpacity
          onPress={() => {
            setError(null);
            setIsLoading(true);
            setHasCheckedAuth(false);
          }}
          style={{
            backgroundColor: '#3B82F6',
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

  // Show main app if user is authenticated, otherwise show auth
  if (currentUser) {
    console.log('🎯 SimpleRootNavigator rendering AppNavigator for user:', currentUser.name);
    return (
      <View style={{ flex: 1 }}>
        {/* Wrap AppNavigator with ThemeProvider */}
        <ThemeProvider>
          <AppNavigator />
        </ThemeProvider>
      </View>
    );
  }

  console.log('🎯 SimpleRootNavigator rendering AuthNavigator...');
  return (
    <AuthNavigator 
      onAuthSuccess={handleUserAuthenticated}
    />
  );
}