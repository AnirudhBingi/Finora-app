import React from 'react';
import UnifiedLoginScreen from '../screens/UnifiedLoginScreen';
import WelcomeOnboardingScreen from '../screens/WelcomeOnboardingScreen';
import { View, Text, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useAuthStore } from '../state/useAuthStore';

interface AuthNavigatorProps {
  onAuthSuccess: (user: any) => void;
}

export default function AuthNavigator({ onAuthSuccess }: AuthNavigatorProps) {
  const { onboardingCompleted, isLoading } = useAuthStore();

  // Show loading while checking auth state
  if (isLoading) {
    return (
      <View style={{ 
        flex: 1, 
        justifyContent: 'center', 
        alignItems: 'center', 
        backgroundColor: '#667eea'
      }}>
        <ActivityIndicator size="large" color="#FFFFFF" />
        <Text style={{ color: 'white', fontSize: 16, marginTop: 16 }}>
          Checking authentication...
        </Text>
      </View>
    );
  }

  // Show onboarding for new users
  if (!onboardingCompleted) {
    return (
      <WelcomeOnboardingScreen 
        onComplete={() => {
          console.log('🎉 Onboarding completed, user can now authenticate');
        }} 
      />
    );
  }

  // Show login for users who completed onboarding
  return (
    <UnifiedLoginScreen onAuthSuccess={onAuthSuccess} />
  );
}