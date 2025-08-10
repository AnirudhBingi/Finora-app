import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  Pressable,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Dimensions,
  ActivityIndicator,
  StatusBar
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { 
  FadeInUp, 
  FadeInDown, 
  SlideInRight,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withSequence,
  withDelay
} from 'react-native-reanimated';
import { BlurView } from 'expo-blur';
import FirebaseAuthService from '../services/firebaseAuthService';
import { useUserStore } from '../state/useUserStore';
import PhoneAuthModal from '../components/PhoneAuthModal';
import { cn } from '../utils/cn';

const { width, height } = Dimensions.get('window');

interface LoginScreenProps {
  onAuthSuccess: () => void;
}

type AuthMode = 'signin' | 'signup' | 'forgot';

export default function NewLoginScreen({ onAuthSuccess }: LoginScreenProps) {
  const [authMode, setAuthMode] = useState<AuthMode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [name, setName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<{[key: string]: string}>({});
  const [showPhoneAuth, setShowPhoneAuth] = useState(false);
  
  const { setCurrentUser } = useUserStore();
  const authService = FirebaseAuthService.getInstance();

  // Animation values
  const formOpacity = useSharedValue(0);
  const buttonScale = useSharedValue(1);

  useEffect(() => {
    formOpacity.value = withDelay(300, withSpring(1));
  }, []);

  const animatedFormStyle = useAnimatedStyle(() => ({
    opacity: formOpacity.value,
    transform: [{ translateY: interpolate(formOpacity.value, [0, 1], [50, 0]) }]
  }));

  const animatedButtonStyle = useAnimatedStyle(() => ({
    transform: [{ scale: buttonScale.value }]
  }));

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
      buttonScale.value = withSequence(
        withSpring(0.95),
        withSpring(1)
      );
      return;
    }

    setLoading(true);
    buttonScale.value = withSpring(0.95);

    try {
      let result;

      switch (authMode) {
        case 'signin':
          result = await authService.signInWithEmail(email, password);
          break;
        case 'signup':
          result = await authService.signUpWithEmail({
            email,
            password,
            name,
            phoneNumber: phoneNumber || undefined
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
          setCurrentUser(result.user);
          onAuthSuccess();
        }
      } else if (result.error) {
        Alert.alert('Error', result.error.userFriendlyMessage);
      }
    } catch (error) {
      Alert.alert('Error', 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
      buttonScale.value = withSpring(1);
    }
  };

  const handleGoogleSignIn = async () => {
    const result = await authService.signInWithGoogle();
    if (result.error) {
      Alert.alert('Google Sign-In', result.error.userFriendlyMessage);
    }
  };

  const renderInput = (
    placeholder: string,
    value: string,
    onChangeText: (text: string) => void,
    secureTextEntry = false,
    keyboardType: 'default' | 'email-address' | 'phone-pad' = 'default',
    icon?: keyof typeof Ionicons.glyphMap,
    error?: string
  ) => (
    <View className="mb-4">
      <View className={cn(
        "flex-row items-center bg-white/10 backdrop-blur-lg rounded-2xl px-4 py-4 border",
        error ? "border-red-400" : "border-white/20"
      )}>
        {icon && (
          <Ionicons 
            name={icon} 
            size={20} 
            color={error ? "#F87171" : "#FFFFFF"} 
            style={{ marginRight: 12 }} 
          />
        )}
        <TextInput
          placeholder={placeholder}
          placeholderTextColor="rgba(255,255,255,0.7)"
          value={value}
          onChangeText={onChangeText}
          secureTextEntry={secureTextEntry && !showPassword}
          keyboardType={keyboardType}
          autoCapitalize={keyboardType === 'email-address' ? 'none' : 'words'}
          className="flex-1 text-white text-16 font-medium"
          style={{ fontSize: 16 }}
        />
        {placeholder.toLowerCase().includes('password') && (
          <Pressable onPress={() => setShowPassword(!showPassword)}>
            <Ionicons 
              name={showPassword ? 'eye-off' : 'eye'} 
              size={20} 
              color="rgba(255,255,255,0.7)" 
            />
          </Pressable>
        )}
      </View>
      {error && (
        <Animated.Text 
          entering={SlideInRight}
          className="text-red-400 text-sm mt-2 ml-2 font-medium"
        >
          {error}
        </Animated.Text>
      )}
    </View>
  );

  const getButtonText = () => {
    switch (authMode) {
      case 'signin': return 'Sign In';
      case 'signup': return 'Create Account';
      case 'forgot': return 'Send Reset Email';
    }
  };

  const getWelcomeText = () => {
    switch (authMode) {
      case 'signin': return { title: 'Welcome Back!', subtitle: 'Sign in to continue your BillChop journey' };
      case 'signup': return { title: 'Join BillChop!', subtitle: 'Create your account and start splitting smarter' };
      case 'forgot': return { title: 'Reset Password', subtitle: 'Enter your email to receive reset instructions' };
    }
  };

  return (
    <View className="flex-1">
      <StatusBar barStyle="light-content" />
      <LinearGradient
        colors={['#667eea', '#764ba2', '#f093fb']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        className="flex-1"
      >
        <SafeAreaView className="flex-1">
          <KeyboardAvoidingView 
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            className="flex-1"
          >
            <ScrollView 
              contentContainerStyle={{ flexGrow: 1 }}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              {/* Header */}
              <Animated.View 
                entering={FadeInUp.delay(100)}
                className="items-center pt-12 pb-8"
              >
                <View className="bg-white/20 backdrop-blur-lg rounded-3xl p-6 mb-6">
                  <Ionicons name="wallet" size={48} color="#FFFFFF" />
                </View>
                <Text className="text-4xl font-bold text-white mb-2">BillChop</Text>
                <Text className="text-lg text-white/80 text-center">
                  Smart expense splitting for modern life
                </Text>
              </Animated.View>

              {/* Form Container */}
              <Animated.View 
                style={animatedFormStyle}
                className="flex-1 px-6"
              >
                <BlurView intensity={20} className="rounded-3xl p-6 mb-6">
                  {/* Mode Header */}
                  <View className="items-center mb-8">
                    <Text className="text-2xl font-bold text-white mb-2">
                      {getWelcomeText().title}
                    </Text>
                    <Text className="text-white/80 text-center">
                      {getWelcomeText().subtitle}
                    </Text>
                  </View>

                  {/* Form Fields */}
                  {authMode === 'signup' && (
                    <Animated.View entering={FadeInUp.delay(200)}>
                      {renderInput('Full Name', name, setName, false, 'default', 'person', errors.name)}
                    </Animated.View>
                  )}

                  <Animated.View entering={FadeInUp.delay(authMode === 'signup' ? 300 : 200)}>
                    {renderInput('Email Address', email, setEmail, false, 'email-address', 'mail', errors.email)}
                  </Animated.View>

                  {authMode === 'signup' && (
                    <Animated.View entering={FadeInUp.delay(400)}>
                      {renderInput('Phone Number (Optional)', phoneNumber, setPhoneNumber, false, 'phone-pad', 'call')}
                    </Animated.View>
                  )}

                  {authMode !== 'forgot' && (
                    <Animated.View entering={FadeInUp.delay(authMode === 'signup' ? 500 : 300)}>
                      {renderInput('Password', password, setPassword, true, 'default', 'lock-closed', errors.password)}
                    </Animated.View>
                  )}

                  {authMode === 'signup' && (
                    <Animated.View entering={FadeInUp.delay(600)}>
                      {renderInput('Confirm Password', confirmPassword, setConfirmPassword, true, 'default', 'lock-closed', errors.confirmPassword)}
                    </Animated.View>
                  )}

                  {/* Main Action Button */}
                  <Animated.View 
                    style={animatedButtonStyle}
                    entering={FadeInUp.delay(authMode === 'signup' ? 700 : 400)}
                  >
                    <Pressable
                      onPress={handleAuth}
                      disabled={loading}
                      className="bg-white rounded-2xl py-4 px-6 items-center justify-center mb-4"
                    >
                      {loading ? (
                        <ActivityIndicator color="#667eea" size="small" />
                      ) : (
                        <Text className="text-purple-600 font-bold text-lg">
                          {getButtonText()}
                        </Text>
                      )}
                    </Pressable>
                  </Animated.View>

                  {/* Google Sign-In (only for signin/signup) */}
                  {authMode !== 'forgot' && (
                    <Animated.View entering={FadeInUp.delay(authMode === 'signup' ? 800 : 500)}>
                      <Pressable
                        onPress={handleGoogleSignIn}
                        className="bg-white/10 backdrop-blur-lg border border-white/20 rounded-2xl py-4 px-6 flex-row items-center justify-center mb-6"
                      >
                        <Ionicons name="logo-google" size={20} color="#FFFFFF" style={{ marginRight: 12 }} />
                        <Text className="text-white font-semibold text-16">
                          Continue with Google
                        </Text>
                      </Pressable>
                    </Animated.View>
                  )}

                  {/* Phone Sign-In (only for signin/signup) */}
                  {authMode !== 'forgot' && (
                    <Animated.View entering={FadeInUp.delay(authMode === 'signup' ? 900 : 600)}>
                      <Pressable
                        onPress={() => setShowPhoneAuth(true)}
                        className="bg-white/10 backdrop-blur-lg border border-white/20 rounded-2xl py-4 px-6 flex-row items-center justify-center mb-6"
                      >
                        <Ionicons name="call" size={20} color="#FFFFFF" style={{ marginRight: 12 }} />
                        <Text className="text-white font-semibold text-16">
                          Continue with Phone
                        </Text>
                      </Pressable>
                    </Animated.View>
                  )}
                </BlurView>

                {/* Mode Switching */}
                <Animated.View 
                  entering={FadeInDown.delay(600)}
                  className="items-center pb-8"
                >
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
                </Animated.View>
              </Animated.View>
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </LinearGradient>

      {/* Phone Auth Modal */}
      <PhoneAuthModal
        visible={showPhoneAuth}
        onClose={() => setShowPhoneAuth(false)}
        onSuccess={(user) => {
          setCurrentUser(user);
          onAuthSuccess();
        }}
      />
    </View>
  );
}