import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  StatusBar,
  ScrollView,
  Switch
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import SimpleAuthService from '../services/simpleAuthService';
import FirebaseAuthService from '../services/firebaseAuthService';
import { useUserStore } from '../state/useUserStore';
import { checkFirebaseStatus, logFirebaseStatus } from '../utils/firebaseStatusCheck';
import { cn } from '../utils/cn';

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
  const [useFirebase, setUseFirebase] = useState(true); // Toggle between Firebase and local auth
  
  const { setCurrentUser } = useUserStore();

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
      const authService = useFirebase 
        ? FirebaseAuthService.getInstance()
        : SimpleAuthService.getInstance();
      
      let result;

      console.log(`🔄 Using ${useFirebase ? 'Firebase' : 'Local'} auth for ${authMode}`);

      switch (authMode) {
        case 'signin':
          result = await authService.signInWithEmail(email, password);
          break;
        case 'signup':
          result = await authService.signUpWithEmail({
            email,
            password,
            name
          });
          break;
        case 'forgot':
          result = await authService.resetPassword(email);
          break;
      }

      if (result.success) {
        if (authMode === 'forgot') {
          Alert.alert(
            'Password Reset Sent',
            'Check your email for password reset instructions.',
            [{ text: 'OK', onPress: () => setAuthMode('signin') }]
          );
        } else if (result.needsEmailVerification) {
          Alert.alert(
            'Verification Required',
            'Please check your email and verify your account before signing in.',
            [{ text: 'OK', onPress: () => setAuthMode('signin') }]
          );
        } else if (result.user) {
          console.log('✅ Authentication successful!');
          setCurrentUser(result.user);
          onAuthSuccess();
        }
      } else if (result.error) {
        console.error('❌ Authentication failed:', result.error);
        Alert.alert('Error', result.error.userFriendlyMessage);
      }
    } catch (error) {
      console.error('❌ Authentication error:', error);
      Alert.alert('Error', 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemo = async () => {
    setLoading(true);
    try {
      // Always use local auth for demo
      const authService = SimpleAuthService.getInstance();
      const result = await authService.signUpWithEmail({
        email: 'demo@billchop.com',
        password: 'demo123',
        name: 'Demo User'
      });
      
      if (result.success && result.user) {
        setCurrentUser(result.user);
        onAuthSuccess();
      } else {
        // If user already exists, try to sign in
        const signInResult = await authService.signInWithEmail('demo@billchop.com', 'demo123');
        if (signInResult.success && signInResult.user) {
          setCurrentUser(signInResult.user);
          onAuthSuccess();
        }
      }
    } catch (error) {
      console.error('Demo login error:', error);
      Alert.alert('Error', 'Demo login failed. Please try manual login.');
    } finally {
      setLoading(false);
    }
  };

  const handleFirebaseTest = async () => {
    setLoading(true);
    try {
      console.log('🔍 Running Firebase status check...');
      const status = await checkFirebaseStatus();
      logFirebaseStatus(status);
      
      Alert.alert(
        'Firebase Status',
        status.overall.message + '\n\nCheck console for detailed report.',
        [{ text: 'OK' }]
      );
    } catch (error) {
      console.error('Firebase test error:', error);
      Alert.alert('Error', 'Firebase test failed. Check console for details.');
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
    <View className="flex-1">
      <StatusBar barStyle="light-content" />
      <LinearGradient
        colors={['#667eea', '#764ba2']}
        className="flex-1"
      >
        <SafeAreaView className="flex-1">
          <KeyboardAvoidingView 
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            className="flex-1"
          >
            <ScrollView 
              contentContainerStyle={{ flexGrow: 1, padding: 24 }}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              {/* Header */}
              <View className="items-center pt-12 pb-8">
                <View className="bg-white/20 rounded-3xl p-6 mb-6">
                  <Ionicons name="wallet" size={48} color="#FFFFFF" />
                </View>
                <Text className="text-4xl font-bold text-white mb-2">BillChop</Text>
                <Text className="text-lg text-white/80 text-center">
                  Smart expense splitting for modern life
                </Text>
                <Text className="text-sm text-white/60 text-center mt-2">
                  {useFirebase ? '🔥 Firebase Mode' : '📱 Local Mode'}
                </Text>
              </View>

              {/* Quick Demo Button */}
              <Pressable
                onPress={handleQuickDemo}
                disabled={loading}
                className="bg-green-500 rounded-2xl py-4 px-6 items-center justify-center mb-6"
              >
                <Text className="text-white font-bold text-lg">
                  🚀 Try Demo Now
                </Text>
                <Text className="text-white/80 text-sm mt-1">
                  Instant access to all features
                </Text>
              </Pressable>

              {/* Auth Mode Toggle */}
              <View className="bg-white/10 rounded-2xl p-4 mb-6">
                <View className="flex-row items-center justify-between">
                  <View>
                    <Text className="text-white font-semibold text-base">
                      {useFirebase ? 'Firebase Authentication' : 'Local Authentication'}
                    </Text>
                    <Text className="text-white/70 text-sm">
                      {useFirebase ? 'Multi-user with cloud sync' : 'Single device, offline'}
                    </Text>
                  </View>
                  <Switch
                    value={useFirebase}
                    onValueChange={setUseFirebase}
                    trackColor={{ false: 'rgba(255,255,255,0.3)', true: '#10B981' }}
                    thumbColor={useFirebase ? '#FFFFFF' : '#FFFFFF'}
                  />
                </View>
              </View>

              {/* Form Container */}
              <View className="bg-white/10 rounded-3xl p-6 mb-6">
                {/* Mode Header */}
                <View className="items-center mb-8">
                  <Text className="text-2xl font-bold text-white mb-2">
                    {getTitle()}
                  </Text>
                  <Text className="text-white/80 text-center">
                    {getSubtitle()}
                  </Text>
                </View>

                {/* Form Fields */}
                {authMode === 'signup' && (
                  <View className="mb-4">
                    <TextInput
                      placeholder="Full Name"
                      placeholderTextColor="rgba(255,255,255,0.7)"
                      value={name}
                      onChangeText={setName}
                      className="bg-white/10 rounded-2xl px-4 py-4 text-white text-base border border-white/20"
                    />
                    {errors.name && (
                      <Text className="text-red-400 text-sm mt-2 ml-2">
                        {errors.name}
                      </Text>
                    )}
                  </View>
                )}

                <View className="mb-4">
                  <TextInput
                    placeholder="Email Address"
                    placeholderTextColor="rgba(255,255,255,0.7)"
                    value={email}
                    onChangeText={setEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    className="bg-white/10 rounded-2xl px-4 py-4 text-white text-base border border-white/20"
                  />
                  {errors.email && (
                    <Text className="text-red-400 text-sm mt-2 ml-2">
                      {errors.email}
                    </Text>
                  )}
                </View>

                {authMode !== 'forgot' && (
                  <View className="mb-4">
                    <View className="flex-row items-center bg-white/10 rounded-2xl px-4 py-4 border border-white/20">
                      <TextInput
                        placeholder="Password"
                        placeholderTextColor="rgba(255,255,255,0.7)"
                        value={password}
                        onChangeText={setPassword}
                        secureTextEntry={!showPassword}
                        className="flex-1 text-white text-base"
                      />
                      <Pressable onPress={() => setShowPassword(!showPassword)}>
                        <Ionicons 
                          name={showPassword ? 'eye-off' : 'eye'} 
                          size={20} 
                          color="rgba(255,255,255,0.7)" 
                        />
                      </Pressable>
                    </View>
                    {errors.password && (
                      <Text className="text-red-400 text-sm mt-2 ml-2">
                        {errors.password}
                      </Text>
                    )}
                  </View>
                )}

                {authMode === 'signup' && (
                  <View className="mb-4">
                    <TextInput
                      placeholder="Confirm Password"
                      placeholderTextColor="rgba(255,255,255,0.7)"
                      value={confirmPassword}
                      onChangeText={setConfirmPassword}
                      secureTextEntry={!showPassword}
                      className="bg-white/10 rounded-2xl px-4 py-4 text-white text-base border border-white/20"
                    />
                    {errors.confirmPassword && (
                      <Text className="text-red-400 text-sm mt-2 ml-2">
                        {errors.confirmPassword}
                      </Text>
                    )}
                  </View>
                )}

                {/* Main Action Button */}
                <Pressable
                  onPress={handleAuth}
                  disabled={loading}
                  className={cn(
                    "bg-white rounded-2xl py-4 px-6 items-center justify-center mb-4",
                    loading && "opacity-50"
                  )}
                >
                  {loading ? (
                    <ActivityIndicator color="#667eea" size="small" />
                  ) : (
                    <Text className="text-purple-600 font-bold text-lg">
                      {getButtonText()}
                    </Text>
                  )}
                </Pressable>
              </View>

              {/* Mode Switching */}
              <View className="items-center pb-8">
                {authMode === 'signin' && (
                  <View className="items-center">
                    <Pressable onPress={() => setAuthMode('forgot')} className="mb-4">
                      <Text className="text-white/80 font-medium">
                        Forgot your password?
                      </Text>
                    </Pressable>
                    <View className="flex-row items-center">
                      <Text className="text-white/80">Don't have an account? </Text>
                      <Pressable onPress={() => setAuthMode('signup')}>
                        <Text className="text-white font-semibold">Sign Up</Text>
                      </Pressable>
                    </View>
                  </View>
                )}

                {authMode === 'signup' && (
                  <View className="flex-row items-center">
                    <Text className="text-white/80">Already have an account? </Text>
                    <Pressable onPress={() => setAuthMode('signin')}>
                      <Text className="text-white font-semibold">Sign In</Text>
                    </Pressable>
                  </View>
                )}

                {authMode === 'forgot' && (
                  <Pressable onPress={() => setAuthMode('signin')}>
                    <Text className="text-white font-semibold">Back to Sign In</Text>
                  </Pressable>
                )}
              </View>

              {/* Debug Info (Dev Only) */}
              {__DEV__ && (
                <View className="bg-black/20 rounded-2xl p-4 mb-4">
                  <Text className="text-white font-bold text-sm mb-2">🛠️ Debug Info</Text>
                  <Text className="text-white/70 text-xs mb-3">
                    • Firebase: {useFirebase ? 'Enabled' : 'Disabled'}{'\n'}
                    • Mode: {authMode}{'\n'}
                    • Email: {email}{'\n'}
                    • Name: {name}
                  </Text>
                  <Pressable
                    onPress={handleFirebaseTest}
                    disabled={loading}
                    className="bg-blue-500 rounded-xl py-2 px-4 items-center"
                  >
                    <Text className="text-white font-semibold text-xs">
                      🔍 Test Firebase Status
                    </Text>
                  </Pressable>
                </View>
              )}
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </LinearGradient>
    </View>
  );
}