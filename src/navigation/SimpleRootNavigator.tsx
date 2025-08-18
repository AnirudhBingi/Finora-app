import React, { useEffect, useState } from 'react';
import { View, ActivityIndicator, Text, TouchableOpacity } from 'react-native';
import AppNavigator from './AppNavigator';
import AuthNavigator from './AuthNavigator';
import { ThemeProvider } from '../context/ThemeContext';
import { useAuthStore } from '../state/useAuthStore';
import { useExpenseStore } from '../state/useExpenseStore';

export default function SimpleRootNavigator() {
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const { 
    isAuthenticated, 
    currentUser, 
    onboardingCompleted, 
    isLoading: authLoading 
  } = useAuthStore();
  
  const { subscribeCoreData, unsubscribeCoreData, reconcileLocalData } = useExpenseStore();

  useEffect(() => {
    console.log('🔄 SimpleRootNavigator mounting...');
    console.log('🔐 Auth state:', { isAuthenticated, onboardingCompleted, authLoading });
    
    setIsLoading(false);
  }, [isAuthenticated, onboardingCompleted, authLoading]);

  useEffect(() => {
    if (isAuthenticated && currentUser) {
      console.log('✅ User authenticated, setting up data subscriptions');
      
      // Set up data subscriptions with Firebase UID
      try {
        subscribeCoreData(currentUser.id);
        reconcileLocalData(currentUser.id);
      } catch (e) { 
        console.log('Expense subscriptions not initialized:', e); 
      }
    } else if (!isAuthenticated) {
      console.log('👋 User not authenticated, clearing data subscriptions');
      
      // Clear data subscriptions
      try {
        unsubscribeCoreData();
      } catch (e) {
        console.log('Failed to clear expense subscriptions:', e);
      }
    }
  }, [isAuthenticated, currentUser, subscribeCoreData, unsubscribeCoreData, reconcileLocalData]);

  // Show loading while initializing
  if (isLoading || authLoading) {
    return (
      <View style={{
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#F3F4F6'
      }}>
        <View style={{
          width: 40,
          height: 40,
          borderWidth: 4,
          borderColor: '#E5E7EB',
          borderTopColor: '#3B82F6',
          borderRadius: 20,
          marginBottom: 16
        }} />
        <Text style={{ color: '#6B7280', fontSize: 16 }}>
          Initializing BillChop...
        </Text>
      </View>
    );
  }

  // Show error if initialization failed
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
          Initialization Failed
        </Text>
        <Text style={{ color: '#6B7280', fontSize: 14, textAlign: 'center', marginBottom: 20 }}>
          {error}
        </Text>
        <TouchableOpacity
          onPress={() => {
            setError(null);
            setIsLoading(false);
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

  return (
    <ThemeProvider>
      {!onboardingCompleted ? (
        // Show onboarding for new users
        <AuthNavigator 
          onAuthSuccess={() => {
            console.log('🎉 Onboarding completed, user can now authenticate');
          }}
        />
      ) : !isAuthenticated ? (
        // Show authentication for users who completed onboarding
        <AuthNavigator 
          onAuthSuccess={(user) => {
            console.log('🎉 User authenticated:', user.name);
          }}
        />
      ) : (
        // Show main app for authenticated users
        <AppNavigator />
      )}
    </ThemeProvider>
  );
}