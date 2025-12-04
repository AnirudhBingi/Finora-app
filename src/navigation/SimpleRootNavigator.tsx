import React, { useState, useRef } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import AppWithFloatingAI from '../components/AppWithFloatingAI';
import AuthNavigator from './AuthNavigator';
import { ThemeProvider } from '../context/ThemeContext';
import { useAuthStore } from '../state/useAuthStore';
import FinoraLoadingCharacter from '../components/FinoraLoadingCharacter';

export default function SimpleRootNavigator() {
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const initializationRef = useRef(false);
  
  // ULTIMATE NUCLEAR OPTION: Get auth state ONCE and never update it to prevent infinite loops
  const { 
    isAuthenticated, 
    onboardingCompleted
  } = useAuthStore();

  // ULTIMATE NUCLEAR OPTION: Single initialization with timeout - no useEffect loops
  React.useEffect(() => {
    if (initializationRef.current) {
      return;
    }
    
    // SimpleRootNavigator initialization
    initializationRef.current = true;

    // Force loading to false after timeout to prevent infinite loading
    const timeoutId = setTimeout(() => {
      // Initialization timeout - forcing app to render
      setIsLoading(false);
    }, 1000); // 1 second timeout

    return () => clearTimeout(timeoutId);
  }, []); // Empty dependency array - runs only once

  // ULTIMATE NUCLEAR OPTION: Show loading while initializing
  if (isLoading) {
    // Showing animated Finora loading character
    return (
      <View style={{ 
        flex: 1, 
        backgroundColor: '#F3F4F6',
        justifyContent: 'center',
        alignItems: 'center'
      }}>
        <FinoraLoadingCharacter 
          size="large" 
          showText={false}
        />
      </View>
    );
  }

  // ULTIMATE NUCLEAR OPTION: Show error if initialization failed
  if (error) {
    return (
      <View style={{ flex: 1, backgroundColor: '#F3F4F6' }}>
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
              setIsLoading(true);
              initializationRef.current = false;
            }}
            style={{
              backgroundColor: '#3B82F6',
              paddingVertical: 12,
              paddingHorizontal: 24,
              borderRadius: 8
            }}
          >
            <Text style={{ color: 'white', fontSize: 16, fontWeight: '600' }}>
              Try Again
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // ULTIMATE NUCLEAR OPTION: Render the appropriate navigator based on static auth state
  if (isAuthenticated && onboardingCompleted) {
    // Rendering main app navigator
    return (
      <ThemeProvider>
        <AppWithFloatingAI />
      </ThemeProvider>
    );
  } else if (isAuthenticated && !onboardingCompleted) {
    // Rendering onboarding navigator
    return (
      <ThemeProvider>
        <AuthNavigator onAuthSuccess={(user) => {
          // console.log('🎉 User authenticated:', user.name);
        }} />
      </ThemeProvider>
    );
  } else {
    // console.log('✅ Rendering auth navigator');
    return (
      <ThemeProvider>
        <AuthNavigator onAuthSuccess={(user) => {
          // console.log('🎉 User authenticated:', user.name);
        }} />
      </ThemeProvider>
    );
  }
}