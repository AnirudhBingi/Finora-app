import React, { useEffect, useState } from 'react';
import { View, ActivityIndicator, Text, TouchableOpacity } from 'react-native';
import AppNavigator from './AppNavigator';
import AuthNavigator from './AuthNavigator';
import { ThemeProvider } from '../context/ThemeContext';
import { useUserStore } from '../state/useUserStore';

export default function SimpleRootNavigator() {
  const [isLoading, setIsLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    console.log('🔄 SimpleRootNavigator mounting...');
    
    // Simulate a brief loading period
    const timer = setTimeout(() => {
      setIsLoading(false);
      console.log('✅ SimpleRootNavigator ready');
    }, 1000);

    return () => clearTimeout(timer);
  }, []);

  // Always show loading first
  if (isLoading) {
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

  // Handle user authentication state
  const handleUserAuthenticated = (user: any) => {
    console.log('🎉 User authenticated:', user);
    
    // Initialize the user store with the authenticated user
    const { setCurrentUser: setStoreUser } = useUserStore.getState();
    setStoreUser(user);
    
    // Set local state
    setCurrentUser(user);
  };

  const handleUserLogout = () => {
    console.log('👋 User logged out');
    
    // Clear the user store
    const { setCurrentUser: setStoreUser } = useUserStore.getState();
    setStoreUser(null);
    
    // Clear local state
    setCurrentUser(null);
  };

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