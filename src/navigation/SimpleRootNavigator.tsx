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
        if (fbUser) {
          const mapped = {
            id: fbUser.uid,
            name: fbUser.displayName || fbUser.email || 'User',
            email: fbUser.email || '',
            createdAt: new Date(),
            isActive: true,
            joinedAt: new Date()
          };
          const { setCurrentUser: setStoreUser } = useUserStore.getState();
          setStoreUser(mapped);
          setCurrentUser(mapped);
          try {
            const { subscribeCoreData } = require('../state/useExpenseStore');
          } catch {}
          try {
            const expenseStore = require('../state/useExpenseStore');
            const es = expenseStore.useExpenseStore.getState();
            es.subscribeCoreData(fbUser.uid);
            es.reconcileLocalData(fbUser.uid);
          } catch (e) { console.log('Expense subscriptions not initialized:', e); }
        } else {
          const { setCurrentUser: setStoreUser } = useUserStore.getState();
          setStoreUser(null);
          setCurrentUser(null);
          try {
            const expenseStore = require('../state/useExpenseStore');
            expenseStore.useExpenseStore.getState().unsubscribeCoreData();
          } catch {}
        }
        setHasCheckedAuth(true);
        setIsLoading(false);
      });

      try {
        // Check if user has completed onboarding
        const onboardingCompleted = await AsyncStorage.getItem('onboarding_completed');
        
        // Check if user is already authenticated
        const storedUser = await AsyncStorage.getItem('user_data');
        const storedToken = await AsyncStorage.getItem('auth_token');
        
        if (storedUser && storedToken) {
          try {
            const user = JSON.parse(storedUser);
            console.log('✅ Found stored user:', user.name);
            
            // Initialize the user store with the stored user
            const { setCurrentUser: setStoreUser } = useUserStore.getState();
            setStoreUser(user);
            
            // Set local state
            setCurrentUser(user);
          } catch (parseError) {
            console.error('❌ Error parsing stored user:', parseError);
            // Clear corrupted data
            await AsyncStorage.removeItem('user_data');
            await AsyncStorage.removeItem('auth_token');
          }
        } else if (onboardingCompleted === 'true') {
          console.log('✅ Onboarding completed, but no stored user - show login');
          // User has completed onboarding but not logged in
          setCurrentUser(null);
        } else {
          console.log('🆕 New user - show onboarding');
          // New user - show onboarding
          setCurrentUser(null);
        }
      } catch (error) {
        console.error('❌ Error checking authentication state:', error);
        setError('Failed to check authentication state');
      } finally {
        setHasCheckedAuth(true);
        setIsLoading(false);
        console.log('✅ Authentication state check complete');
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
    console.log('🎉 User authenticated:', user);
    
    try {
      // Store user data and token for persistence
      await AsyncStorage.setItem('user_data', JSON.stringify(user));
      await AsyncStorage.setItem('auth_token', `token_${user.id}_${Date.now()}`);
      
      // Initialize the user store with the authenticated user
      const { setCurrentUser: setStoreUser } = useUserStore.getState();
      setStoreUser(user);
      
      // Set local state
      setCurrentUser(user);
    } catch (error) {
      console.error('❌ Error storing user data:', error);
      setError('Failed to save authentication state');
    }
  };

  const handleUserLogout = async () => {
    console.log('👋 User logged out');
    
    try {
      // Sign out of Firebase and clear stored authentication data
      await firebaseAuthService.signOut();
      await AsyncStorage.removeItem('user_data');
      await AsyncStorage.removeItem('auth_token');
      await AsyncStorage.removeItem('onboarding_completed');
      
      // Clear the user store and set signout flag
      const { setCurrentUser: setStoreUser, setHasManuallySignedOut } = useUserStore.getState();
      setStoreUser(null);
      setHasManuallySignedOut(true);
      
      // Clear local state
      setCurrentUser(null);
      
      console.log('✅ Logout completed successfully');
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
        {/* Add a simple logout button at the top for testing */}
        <View style={{ 
          position: 'absolute', 
          top: 50, 
          right: 20, 
          zIndex: 1000,
          backgroundColor: 'rgba(0,0,0,0.7)',
          borderRadius: 20,
          padding: 8
        }}>
          <TouchableOpacity onPress={handleUserLogout}>
            <Text style={{ color: 'white', fontSize: 12 }}>Logout</Text>
          </TouchableOpacity>
        </View>
        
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