import React, { useState } from 'react';
import UnifiedLoginScreen from '../screens/UnifiedLoginScreen';
import WelcomeOnboardingScreen from '../screens/WelcomeOnboardingScreen';
import { View, Text, TouchableOpacity } from 'react-native';

interface AuthNavigatorProps {
  onAuthSuccess: (user: any) => void;
}

export default function AuthNavigator({ onAuthSuccess }: AuthNavigatorProps) {
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [onboardingCompleted, setOnboardingCompleted] = useState(false);

  // Handle when onboarding is completed - this should go to main app
  const handleOnboardingComplete = () => {
    console.log('🎉 Onboarding completed, navigating to main app');
    // Create a mock user for now
    const mockUser = {
      id: 'user-completed-onboarding',
      name: 'Onboarded User',
      email: 'user@billchop.com',
      createdAt: new Date(),
      isActive: true,
      joinedAt: new Date()
    };
    onAuthSuccess(mockUser);
  };

  // If onboarding is completed, show a success screen that leads to main app
  if (onboardingCompleted) {
    return (
      <View style={{ 
        flex: 1, 
        justifyContent: 'center', 
        alignItems: 'center', 
        backgroundColor: '#667eea',
        padding: 20
      }}>
        <Text style={{ color: 'white', fontSize: 32, fontWeight: 'bold', marginBottom: 20 }}>
          🎉 Welcome to BillChop!
        </Text>
        <Text style={{ color: 'white', fontSize: 18, textAlign: 'center', marginBottom: 40 }}>
          Your onboarding is complete. Ready to start splitting expenses!
        </Text>
        
        <TouchableOpacity
          onPress={handleOnboardingComplete}
          style={{
            backgroundColor: '#10B981',
            paddingVertical: 16,
            paddingHorizontal: 32,
            borderRadius: 16
          }}
        >
          <Text style={{ color: 'white', fontSize: 18, fontWeight: 'bold' }}>
            🚀 Start Using BillChop
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          onPress={() => {
            // Option to go back to login if needed
            setOnboardingCompleted(false);
            setShowOnboarding(false);
          }}
          style={{
            marginTop: 16,
            paddingVertical: 12,
            paddingHorizontal: 24
          }}
        >
          <Text style={{ color: 'white', fontSize: 16, opacity: 0.8 }}>
            Back to Login
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (showOnboarding) {
    return (
      <WelcomeOnboardingScreen 
        onComplete={() => setOnboardingCompleted(true)} 
      />
    );
  }

  return (
    <UnifiedLoginScreen 
      onAuthSuccess={() => setShowOnboarding(true)} 
    />
  );
}