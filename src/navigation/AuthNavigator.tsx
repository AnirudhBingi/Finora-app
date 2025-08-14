import React, { useState, useEffect } from 'react';
import UnifiedLoginScreen from '../screens/UnifiedLoginScreen';
import WelcomeOnboardingScreen from '../screens/WelcomeOnboardingScreen';
import { View, Text, TouchableOpacity, ActivityIndicator } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface AuthNavigatorProps {
  onAuthSuccess: (user: any) => void;
}

export default function AuthNavigator({ onAuthSuccess }: AuthNavigatorProps) {
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [onboardingCompleted, setOnboardingCompleted] = useState(false);
  const [isCheckingOnboarding, setIsCheckingOnboarding] = useState(true);

  useEffect(() => {
    const checkOnboardingStatus = async () => {
      try {
        const onboardingStatus = await AsyncStorage.getItem('onboarding_completed');
        if (onboardingStatus === 'true') {
          console.log('✅ User has completed onboarding, showing login');
          setOnboardingCompleted(true);
        } else {
          console.log('🆕 New user, showing onboarding');
          setShowOnboarding(true);
        }
      } catch (error) {
        console.error('❌ Error checking onboarding status:', error);
        // Default to showing onboarding on error
        setShowOnboarding(true);
      } finally {
        setIsCheckingOnboarding(false);
      }
    };

    checkOnboardingStatus();
  }, []);

  // Handle when onboarding is completed - this should go to main app
  const handleOnboardingComplete = async () => {
    console.log('🎉 Onboarding completed, show login');
    try {
      await AsyncStorage.setItem('onboarding_completed', 'true');
    } catch {}
    setShowOnboarding(false);
    setOnboardingCompleted(true);
  };

  // Show loading while checking onboarding status
  if (isCheckingOnboarding) {
    return (
      <View style={{ 
        flex: 1, 
        justifyContent: 'center', 
        alignItems: 'center', 
        backgroundColor: '#667eea'
      }}>
        <ActivityIndicator size="large" color="#FFFFFF" />
        <Text style={{ color: 'white', fontSize: 16, marginTop: 16 }}>
          Checking onboarding status...
        </Text>
      </View>
    );
  }

  // If onboarding is completed, show a success screen that leads to main app
  if (onboardingCompleted) {
    return (
      <UnifiedLoginScreen onAuthSuccess={onAuthSuccess} />
    );
  }

  if (showOnboarding) {
    return (
      <WelcomeOnboardingScreen 
        onComplete={handleOnboardingComplete} 
      />
    );
  }

  return (
    <UnifiedLoginScreen 
      onAuthSuccess={onAuthSuccess}
    />
  );
}