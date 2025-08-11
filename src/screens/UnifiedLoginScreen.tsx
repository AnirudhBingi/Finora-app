import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
  StatusBar
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

interface LoginScreenProps {
  onAuthSuccess: () => void;
}

type AuthMode = 'signin' | 'signup' | 'forgot';

export default function UnifiedLoginScreen({ onAuthSuccess }: LoginScreenProps) {
  const [authMode, setAuthMode] = useState<AuthMode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<{[key: string]: string}>({});

  console.log('🎯 UnifiedLoginScreen rendering in mode:', authMode);

  // Form validation
  const validateForm = (): boolean => {
    const newErrors: {[key: string]: string} = {};

    if (!email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      newErrors.email = 'Invalid email format';
    }

    if (authMode !== 'forgot') {
      if (!password.trim()) {
        newErrors.password = 'Password is required';
      } else if (password.length < 6) {
        newErrors.password = 'Password must be at least 6 characters';
      }

      if (authMode === 'signup') {
        if (!name.trim()) {
          newErrors.name = 'Name is required';
        }
        if (password !== confirmPassword) {
          newErrors.confirmPassword = 'Passwords do not match';
        }
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleAuth = async () => {
    if (!validateForm()) {
      return;
    }

    setLoading(true);

    try {
      // For now, simulate successful authentication
      console.log(`🔄 Authenticating in ${authMode} mode with:`, { email, name });
      
      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Create a mock user
      const mockUser = {
        id: `user-${Date.now()}`,
        name: name || email.split('@')[0],
        email: email,
        createdAt: new Date(),
        isActive: true,
        joinedAt: new Date()
      };

      console.log('✅ Authentication successful:', mockUser);
      onAuthSuccess();
      
    } catch (error) {
      console.error('❌ Authentication failed:', error);
      Alert.alert('Error', 'Authentication failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemo = async () => {
    console.log('🚀 Quick demo mode activated');
    setLoading(true);
    
    try {
      // Simulate demo login
      await new Promise(resolve => setTimeout(resolve, 500));
      
      const demoUser = {
        id: 'demo-user',
        name: 'Demo User',
        email: 'demo@billchop.com',
        createdAt: new Date(),
        isActive: true,
        joinedAt: new Date()
      };

      console.log('🎉 Demo user created:', demoUser);
      onAuthSuccess();
      
    } catch (error) {
      console.error('❌ Demo failed:', error);
      Alert.alert('Error', 'Demo mode failed. Please try manual login.');
    } finally {
      setLoading(false);
    }
  };

  const getButtonText = () => {
    switch (authMode) {
      case 'signin': return 'Sign In';
      case 'signup': return 'Create Account';
      case 'forgot': return 'Send Reset Email';
    }
  };

  const getTitle = () => {
    switch (authMode) {
      case 'signin': return 'Welcome Back!';
      case 'signup': return 'Join BillChop!';
      case 'forgot': return 'Reset Password';
    }
  };

  const getSubtitle = () => {
    switch (authMode) {
      case 'signin': return 'Sign in to continue your BillChop journey';
      case 'signup': return 'Create your account and start splitting smarter';
      case 'forgot': return 'Enter your email to receive reset instructions';
    }
  };

  return (
    <View style={{ flex: 1 }}>
      <StatusBar barStyle="light-content" />
      <LinearGradient
        colors={['#667eea', '#764ba2']}
        style={{ flex: 1 }}
      >
        <SafeAreaView style={{ flex: 1 }}>
          <KeyboardAvoidingView 
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={{ flex: 1 }}
          >
            <ScrollView 
              contentContainerStyle={{ flexGrow: 1, padding: 24 }}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              {/* Header */}
              <View style={{ alignItems: 'center', paddingTop: 48, paddingBottom: 32 }}>
                <View style={{ 
                  backgroundColor: 'rgba(255,255,255,0.2)', 
                  borderRadius: 24, 
                  padding: 24, 
                  marginBottom: 24 
                }}>
                  <Ionicons name="wallet" size={48} color="#FFFFFF" />
                </View>
                <Text style={{ color: '#FFFFFF', fontSize: 36, fontWeight: 'bold', marginBottom: 8 }}>
                  BillChop
                </Text>
                <Text style={{ color: 'rgba(255,255,255,0.8)', fontSize: 16, textAlign: 'center' }}>
                  Smart expense splitting for modern life
                </Text>
              </View>

              {/* Quick Demo Button */}
              <TouchableOpacity
                onPress={handleQuickDemo}
                disabled={loading}
                style={{
                  backgroundColor: '#10B981',
                  borderRadius: 16,
                  paddingVertical: 16,
                  paddingHorizontal: 24,
                  alignItems: 'center',
                  marginBottom: 24
                }}
              >
                <Text style={{ color: '#FFFFFF', fontSize: 18, fontWeight: 'bold' }}>
                  🚀 Try Demo Now
                </Text>
                <Text style={{ color: 'rgba(255,255,255,0.8)', fontSize: 14, marginTop: 4 }}>
                  Instant access to all features
                </Text>
              </TouchableOpacity>

              {/* Form Container */}
              <View style={{ 
                backgroundColor: 'rgba(255,255,255,0.1)', 
                borderRadius: 24, 
                padding: 24, 
                marginBottom: 24 
              }}>
                {/* Mode Header */}
                <View style={{ alignItems: 'center', marginBottom: 24 }}>
                  <Text style={{ color: '#FFFFFF', fontSize: 24, fontWeight: 'bold', marginBottom: 8 }}>
                    {getTitle()}
                  </Text>
                  <Text style={{ color: 'rgba(255,255,255,0.8)', textAlign: 'center' }}>
                    {getSubtitle()}
                  </Text>
                </View>

                {/* Form Fields */}
                {authMode === 'signup' && (
                  <View style={{ marginBottom: 16 }}>
                    <TextInput
                      placeholder="Full Name"
                      placeholderTextColor="rgba(255,255,255,0.7)"
                      value={name}
                      onChangeText={setName}
                      style={{
                        backgroundColor: 'rgba(255,255,255,0.1)',
                        borderRadius: 16,
                        paddingHorizontal: 16,
                        paddingVertical: 16,
                        color: '#FFFFFF',
                        fontSize: 16,
                        borderWidth: 1,
                        borderColor: 'rgba(255,255,255,0.2)'
                      }}
                    />
                    {errors.name && (
                      <Text style={{ color: '#FCA5A5', fontSize: 14, marginTop: 8, marginLeft: 16 }}>
                        {errors.name}
                      </Text>
                    )}
                  </View>
                )}

                <View style={{ marginBottom: 16 }}>
                  <TextInput
                    placeholder="Email Address"
                    placeholderTextColor="rgba(255,255,255,0.7)"
                    value={email}
                    onChangeText={setEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    style={{
                      backgroundColor: 'rgba(255,255,255,0.1)',
                      borderRadius: 16,
                      paddingHorizontal: 16,
                      paddingVertical: 16,
                      color: '#FFFFFF',
                      fontSize: 16,
                      borderWidth: 1,
                      borderColor: 'rgba(255,255,255,0.2)'
                    }}
                  />
                  {errors.email && (
                    <Text style={{ color: '#FCA5A5', fontSize: 14, marginTop: 8, marginLeft: 16 }}>
                      {errors.email}
                    </Text>
                  )}
                </View>

                {authMode !== 'forgot' && (
                  <View style={{ marginBottom: 16 }}>
                    <View style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      backgroundColor: 'rgba(255,255,255,0.1)',
                      borderRadius: 16,
                      paddingHorizontal: 16,
                      paddingVertical: 16,
                      borderWidth: 1,
                      borderColor: 'rgba(255,255,255,0.2)'
                    }}>
                      <TextInput
                        placeholder="Password"
                        placeholderTextColor="rgba(255,255,255,0.7)"
                        value={password}
                        onChangeText={setPassword}
                        secureTextEntry={!showPassword}
                        style={{
                          flex: 1,
                          color: '#FFFFFF',
                          fontSize: 16
                        }}
                      />
                      <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                        <Ionicons 
                          name={showPassword ? 'eye-off' : 'eye'} 
                          size={20} 
                          color="rgba(255,255,255,0.7)" 
                        />
                      </TouchableOpacity>
                    </View>
                    {errors.password && (
                      <Text style={{ color: '#FCA5A5', fontSize: 14, marginTop: 8, marginLeft: 16 }}>
                        {errors.password}
                      </Text>
                    )}
                  </View>
                )}

                {authMode === 'signup' && (
                  <View style={{ marginBottom: 24 }}>
                    <TextInput
                      placeholder="Confirm Password"
                      placeholderTextColor="rgba(255,255,255,0.7)"
                      value={confirmPassword}
                      onChangeText={setConfirmPassword}
                      secureTextEntry={!showPassword}
                      style={{
                        backgroundColor: 'rgba(255,255,255,0.1)',
                        borderRadius: 16,
                        paddingHorizontal: 16,
                        paddingVertical: 16,
                        color: '#FFFFFF',
                        fontSize: 16,
                        borderWidth: 1,
                        borderColor: 'rgba(255,255,255,0.2)'
                      }}
                    />
                    {errors.confirmPassword && (
                      <Text style={{ color: '#FCA5A5', fontSize: 14, marginTop: 8, marginLeft: 16 }}>
                        {errors.confirmPassword}
                      </Text>
                    )}
                  </View>
                )}

                {/* Main Action Button */}
                <TouchableOpacity
                  onPress={handleAuth}
                  disabled={loading}
                  style={{
                    backgroundColor: '#FFFFFF',
                    borderRadius: 16,
                    paddingVertical: 16,
                    paddingHorizontal: 24,
                    alignItems: 'center',
                    marginBottom: 16,
                    opacity: loading ? 0.6 : 1
                  }}
                >
                  {loading ? (
                    <ActivityIndicator color="#667eea" size="small" />
                  ) : (
                    <Text style={{ color: '#667eea', fontSize: 18, fontWeight: 'bold' }}>
                      {getButtonText()}
                    </Text>
                  )}
                </TouchableOpacity>
              </View>

              {/* Mode Switching */}
              <View style={{ alignItems: 'center', paddingBottom: 32 }}>
                {authMode === 'signin' && (
                  <View style={{ alignItems: 'center' }}>
                    <TouchableOpacity onPress={() => setAuthMode('forgot')} style={{ marginBottom: 16 }}>
                      <Text style={{ color: 'rgba(255,255,255,0.8)', fontWeight: '500' }}>
                        Forgot your password?
                      </Text>
                    </TouchableOpacity>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <Text style={{ color: 'rgba(255,255,255,0.8)' }}>Don't have an account? </Text>
                      <TouchableOpacity onPress={() => setAuthMode('signup')}>
                        <Text style={{ color: '#FFFFFF', fontWeight: '600' }}>Sign Up</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                )}

                {authMode === 'signup' && (
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Text style={{ color: 'rgba(255,255,255,0.8)' }}>Already have an account? </Text>
                    <TouchableOpacity onPress={() => setAuthMode('signin')}>
                      <Text style={{ color: '#FFFFFF', fontWeight: '600' }}>Sign In</Text>
                    </TouchableOpacity>
                  </View>
                )}

                {authMode === 'forgot' && (
                  <TouchableOpacity onPress={() => setAuthMode('signin')}>
                    <Text style={{ color: '#FFFFFF', fontWeight: '600' }}>Back to Sign In</Text>
                  </TouchableOpacity>
                )}
              </View>
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </LinearGradient>
    </View>
  );
}