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
    console.log('🎉 Onboarding completed, navigating to main app');
    try {
      // Mark onboarding as completed
      await AsyncStorage.setItem('onboarding_completed', 'true');
      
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
    } catch (error) {
      console.error('❌ Error completing onboarding:', error);
      // Continue anyway
      const mockUser = {
        id: 'user-completed-onboarding',
        name: 'Onboarded User',
        email: 'user@billchop.com',
        createdAt: new Date(),
        isActive: true,
        joinedAt: new Date()
      };
      onAuthSuccess(mockUser);
    }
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
      <View style={{ 
        flex: 1, 
        justifyContent: 'center', 
        alignItems: 'center', 
        backgroundColor: '#667eea',
        padding: 20
      }}>
        <Text style={{ color: 'white', fontSize: 32, fontWeight: 'bold', marginBottom: 20 }}>
          🎉 Welcome Back to BillChop!
        </Text>
        <Text style={{ color: 'white', fontSize: 18, textAlign: 'center', marginBottom: 40 }}>
          You've already completed onboarding. Ready to continue splitting expenses!
        </Text>
        
        <TouchableOpacity
          onPress={() => {
            // Option to go back to onboarding if needed
            setShowOnboarding(true);
            setOnboardingCompleted(false);
          }}
          style={{
            backgroundColor: '#10B981',
            paddingVertical: 16,
            paddingHorizontal: 32,
            borderRadius: 16
          }}
        >
          <Text style={{ color: 'white', fontSize: 18, fontWeight: 'bold' }}>
            🚀 Continue to BillChop
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          onPress={() => {
            // Option to go back to onboarding if needed
            setShowOnboarding(true);
            setOnboardingCompleted(false);
          }}
          style={{
            marginTop: 16,
            paddingVertical: 12,
            paddingHorizontal: 24
          }}
        >
          <Text style={{ color: 'white', fontSize: 16, opacity: 0.8 }}>
            Replay Onboarding
          </Text>
        </TouchableOpacity>
      </View>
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
      onAuthSuccess={() => setShowOnboarding(true)} 
    />
  );
}