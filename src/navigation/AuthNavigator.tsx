import React from 'react';
import UnifiedLoginScreen from '../screens/UnifiedLoginScreen';
import WelcomeOnboardingScreen from '../screens/WelcomeOnboardingScreen';
import { View } from 'react-native';
import { useAuthStore } from '../state/useAuthStore';
import { AuthSuccessCallback } from '../types';
import FinoraLoadingCharacter from '../components/FinoraLoadingCharacter';

interface AuthNavigatorProps {
  onAuthSuccess: AuthSuccessCallback;
}

export default function AuthNavigator({ onAuthSuccess }: AuthNavigatorProps) {
  const { onboardingCompleted, isLoading, completeOnboarding } = useAuthStore();

  // console.log('🔐 AuthNavigator rendering:', { onboardingCompleted, isLoading });

  // Only show loading during actual authentication, not during navigation
  if (isLoading && !onboardingCompleted) {
    // console.log('⏳ AuthNavigator showing animated Finora character...');
    return (
      <View style={{ 
        flex: 1, 
        justifyContent: 'center', 
        alignItems: 'center', 
        backgroundColor: '#667eea'
      }}>
        <FinoraLoadingCharacter 
          size="medium" 
          showText={false}
        />
      </View>
    );
  }

  // Navigation logic:
  // 1. If onboarding is not completed, show onboarding screen
  // 2. If onboarding is completed, show login screen
  
  if (!onboardingCompleted) {
    // console.log('🎯 AuthNavigator showing WelcomeOnboardingScreen');
    return (
      <WelcomeOnboardingScreen 
        onComplete={() => {
          // console.log('🎉 Onboarding completed, user can now authenticate');
          // Actually complete the onboarding process
          completeOnboarding();
        }} 
      />
    );
  }
  
  // console.log('✅ AuthNavigator showing UnifiedLoginScreen');
  return (
    <UnifiedLoginScreen onAuthSuccess={onAuthSuccess} />
  );
}