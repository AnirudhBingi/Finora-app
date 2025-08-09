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
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useUserStore } from '../state/useUserStore';
import AuthenticationService from '../services/AuthenticationService';
import AnalyticsService from '../services/AnalyticsService';

export default function SimpleLoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const { setCurrentUser } = useUserStore();

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    setIsLoading(true);
    
    try {
      const authService = AuthenticationService.getInstance();
      const result = await authService.signIn({ email, password });
      
      if (result.success && result.user) {
        setCurrentUser(result.user);
        await AnalyticsService.getInstance().initialize(result.user.id);
        await AnalyticsService.getInstance().trackEvent('user_login', { method: 'email' });
      } else {
        Alert.alert('Login Failed', result.error || 'Invalid credentials');
      }
    } catch (error) {
      Alert.alert('Error', 'Login failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickLogin = () => {
    const user = {
      id: 'billchop-demo-user',
      name: 'Demo User',
      email: 'demo@billchop.com',
      createdAt: new Date(),
      isActive: true,
      joinedAt: new Date(),
      preferences: { currency: 'USD', language: 'en', notifications: true }
    };
    setCurrentUser(user);
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={{ flex: 1, backgroundColor: '#F3F4F6' }}
    >
      <ScrollView
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
      >
        <View style={{ flex: 1, justifyContent: 'center', padding: 24 }}>
          {/* Header */}
          <View style={{ alignItems: 'center', marginBottom: 32 }}>
            <View style={{ 
              width: 80, 
              height: 80, 
              backgroundColor: '#3B82F6', 
              borderRadius: 40, 
              alignItems: 'center', 
              justifyContent: 'center',
              marginBottom: 16
            }}>
              <Ionicons name="wallet" size={40} color="white" />
            </View>
            <Text style={{ 
              fontSize: 32, 
              fontWeight: 'bold', 
              color: '#111827',
              marginBottom: 8
            }}>
              BillChop
            </Text>
            <Text style={{ 
              fontSize: 16, 
              color: '#6B7280',
              textAlign: 'center'
            }}>
              Smart expense splitting for students
            </Text>
          </View>

          {/* Quick Demo Button */}
          <TouchableOpacity
            onPress={handleQuickLogin}
            style={{
              backgroundColor: '#10B981',
              paddingVertical: 16,
              paddingHorizontal: 24,
              borderRadius: 12,
              alignItems: 'center',
              marginBottom: 24
            }}
          >
            <Text style={{ 
              color: 'white', 
              fontSize: 16, 
              fontWeight: '600'
            }}>
              🚀 Try Demo Now
            </Text>
          </TouchableOpacity>

          {/* Divider */}
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 24 }}>
            <View style={{ flex: 1, height: 1, backgroundColor: '#E5E7EB' }} />
            <Text style={{ marginHorizontal: 16, color: '#6B7280' }}>or sign in</Text>
            <View style={{ flex: 1, height: 1, backgroundColor: '#E5E7EB' }} />
          </View>

          {/* Email Input */}
          <View style={{ marginBottom: 16 }}>
            <Text style={{ 
              fontSize: 14, 
              fontWeight: '500', 
              color: '#374151',
              marginBottom: 8
            }}>
              Email
            </Text>
            <TextInput
              style={{
                backgroundColor: 'white',
                borderWidth: 1,
                borderColor: '#D1D5DB',
                borderRadius: 12,
                paddingHorizontal: 16,
                paddingVertical: 12,
                fontSize: 16,
                color: '#111827'
              }}
              placeholder="Enter your email"
              placeholderTextColor="#9CA3AF"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>

          {/* Password Input */}
          <View style={{ marginBottom: 24 }}>
            <Text style={{ 
              fontSize: 14, 
              fontWeight: '500', 
              color: '#374151',
              marginBottom: 8
            }}>
              Password
            </Text>
            <View style={{ position: 'relative' }}>
              <TextInput
                style={{
                  backgroundColor: 'white',
                  borderWidth: 1,
                  borderColor: '#D1D5DB',
                  borderRadius: 12,
                  paddingHorizontal: 16,
                  paddingVertical: 12,
                  paddingRight: 48,
                  fontSize: 16,
                  color: '#111827'
                }}
                placeholder="Enter your password"
                placeholderTextColor="#9CA3AF"
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
              />
              <TouchableOpacity
                onPress={() => setShowPassword(!showPassword)}
                style={{
                  position: 'absolute',
                  right: 12,
                  top: 12,
                  padding: 4
                }}
              >
                <Ionicons
                  name={showPassword ? 'eye-off' : 'eye'}
                  size={20}
                  color="#6B7280"
                />
              </TouchableOpacity>
            </View>
          </View>

          {/* Sign In Button */}
          <TouchableOpacity
            onPress={handleLogin}
            disabled={isLoading}
            style={{
              backgroundColor: '#3B82F6',
              paddingVertical: 16,
              borderRadius: 12,
              alignItems: 'center',
              marginBottom: 16
            }}
          >
            {isLoading ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text style={{ 
                color: 'white', 
                fontSize: 16, 
                fontWeight: '600'
              }}>
                Sign In
              </Text>
            )}
          </TouchableOpacity>

          {/* Test Credentials Info */}
          <View style={{
            padding: 16,
            backgroundColor: '#EBF5FF',
            borderRadius: 12,
            borderWidth: 1,
            borderColor: '#BFDBFE'
          }}>
            <Text style={{ 
              fontSize: 14,
              fontWeight: '500',
              color: '#1E40AF',
              marginBottom: 4
            }}>
              💡 Test Credentials
            </Text>
            <Text style={{ fontSize: 12, color: '#3730A3' }}>
              Any email/password combination works for demo
            </Text>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}