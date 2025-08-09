// Refactored for robust auth flows, Google sign-in, and navigation context safety.
import React, { useState, useEffect, useRef } from 'react';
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
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../context/ThemeContext';
import { useUserStore } from '../state/useUserStore';
import authService, { AuthError } from '../services/authService';
import { User } from '../types';
import * as WebBrowser from 'expo-web-browser';
import * as Google from 'expo-auth-session/providers/google';
import * as AuthSession from 'expo-auth-session';

const { width } = Dimensions.get('window');

// Phone number validation helper
const validatePhoneNumber = (number: string) => {
  // Must start with +, be at least 10 digits, and only numbers after +
  return /^\+[1-9]\d{9,14}$/.test(number);
};

export default function LoginScreen() {
  const navigation = useNavigation<any>();
  const { colors } = useTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [authMode, setAuthMode] = useState<'email' | 'phone' | 'google'>('email');
  const [showVerification, setShowVerification] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const { setCurrentUser } = useUserStore();
  const isMounted = useRef(true);
  useEffect(() => {
    isMounted.current = true;
    return () => { isMounted.current = false; };
  }, []);

  // Google AuthSession setup
  WebBrowser.maybeCompleteAuthSession();
  const [request, response, promptAsync] = Google.useAuthRequest({
    iosClientId: '680840879886-emsbit9uofktavik65amed08vdmqeb44.apps.googleusercontent.com',
    androidClientId: '680840879886-emsbit9uofktavik65amed08vdmqeb44.apps.googleusercontent.com',
    webClientId: '680840879886-emsbit9uofktavik65amed08vdmqeb44.apps.googleusercontent.com',
  });

  useEffect(() => {
    if (response?.type === 'success') {
      const { id_token } = response.params;
      if (id_token) {
        handleGoogleAuth(id_token);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [response]);

  const handleGoogleAuth = async (idToken: string) => {
    setIsLoading(true);
    try {
      const user = await authService.signInWithGoogle(idToken);
      if (isMounted.current) setCurrentUser(user);
    } catch (error: any) {
      if (isMounted.current) Alert.alert('Google Sign-In Failed', error.message || 'Could not sign in with Google.');
    } finally {
      if (isMounted.current) setIsLoading(false);
    }
  };

  const handleEmailLogin = async () => {
    if (!email || !password) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }
    if (__DEV__ && email === 'test@example.com' && password === '123456') {
      const testUser = {
        id: 'test-user-id',
        name: 'Test User',
        email: 'test@example.com',
        createdAt: new Date(),
        isActive: true,
        joinedAt: new Date(),
        preferences: { currency: 'USD', language: 'en', notifications: true }
      };
      setCurrentUser(testUser);
      return;
    }
    setIsLoading(true);
    try {
      const user = await authService.signInWithEmail(email.trim().toLowerCase(), password);
      if (isMounted.current) setCurrentUser(user);
    } catch (error: any) {
      const authError = error as AuthError;
      if (isMounted.current) Alert.alert('Login Failed', authError.message);
    } finally {
      if (isMounted.current) setIsLoading(false);
    }
  };

  const handlePhoneVerification = async () => {
    if (!phoneNumber) {
      Alert.alert('Error', 'Please enter your phone number');
      return;
    }
    if (!validatePhoneNumber(phoneNumber)) {
      Alert.alert('Error', 'Please enter a valid phone number with country code (e.g., +1234567890)');
      return;
    }
    setIsLoading(true);
    try {
      console.log('Sending phone verification for:', phoneNumber);
      
      // Development mode: bypass Firebase phone auth
      if (__DEV__) {
        console.log('Development mode: Simulating phone verification');
        // Simulate a delay
        await new Promise(resolve => setTimeout(resolve, 1000));
        if (isMounted.current) {
          setShowVerification(true);
          Alert.alert('Success', 'Verification code sent to your phone (Demo Mode)');
        }
        return;
      }
      
      await authService.sendPhoneVerification(phoneNumber);
      console.log('Phone verification sent successfully');
      if (isMounted.current) {
        setShowVerification(true);
        Alert.alert('Success', 'Verification code sent to your phone');
      }
    } catch (error: any) {
      console.error('Phone verification error:', error);
      const authError = error as AuthError;
      if (isMounted.current) {
        Alert.alert('Error', authError.message || 'Failed to send verification code. Please try again.');
      }
    } finally {
      if (isMounted.current) setIsLoading(false);
    }
  };

  const handleVerifyCode = async () => {
    if (!verificationCode) {
      Alert.alert('Error', 'Please enter the verification code');
      return;
    }
    if (!/^[0-9]{6}$/.test(verificationCode)) {
      Alert.alert('Error', 'Please enter a valid 6-digit code');
      return;
    }
    setIsLoading(true);
    try {
      console.log('Verifying phone code:', verificationCode);
      
      // Development mode: bypass Firebase phone verification
      if (__DEV__) {
        console.log('Development mode: Simulating phone verification');
        // Simulate a delay
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        // Create a demo user for phone verification
        const demoUser = {
          id: 'phone-demo-user',
          name: 'Phone Demo User',
          email: 'phone@demo.com',
          phoneNumber: phoneNumber,
          createdAt: new Date(),
          isActive: true,
          joinedAt: new Date(),
          preferences: { currency: 'USD', language: 'en', notifications: true }
        };
        
        if (isMounted.current) {
          setCurrentUser(demoUser);
          Alert.alert('Success', 'Phone verification successful (Demo Mode)');
        }
        return;
      }
      
      const user = await authService.verifyPhoneCode(verificationCode);
      if (isMounted.current) setCurrentUser(user);
    } catch (error: any) {
      console.error('Phone verification error:', error);
      const authError = error as AuthError;
      if (isMounted.current) {
        Alert.alert('Verification Failed', authError.message || 'Invalid code. Please try again.');
        setShowVerification(false);
        setVerificationCode('');
      }
    } finally {
      if (isMounted.current) setIsLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    if (isLoading) return;
    try {
      await promptAsync();
    } catch (error: any) {
      Alert.alert('Google Sign-In Error', error.message || 'Could not start Google sign-in.');
    }
  };

  const handleForgotPassword = async () => {
    if (!email) {
      Alert.alert('Error', 'Please enter your email address');
      return;
    }

    try {
      await authService.resetPassword(email);
      Alert.alert('Success', 'Password reset email sent to your email address');
    } catch (error: any) {
      const authError = error as AuthError;
      Alert.alert('Error', authError.message);
    }
  };

  const renderEmailForm = () => (
    <View style={{ rowGap: 16 }}>
      <View style={{ rowGap: 6 }}>
        <Text style={{ color: colors.textSecondary, fontSize: 14, fontWeight: '600' }}>Email Address</Text>
        <View style={{ position: 'relative' }}>
          <TextInput
            placeholder="Enter your email"
            placeholderTextColor={colors.placeholder}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            style={{ backgroundColor: colors.input, color: colors.textPrimary, borderColor: colors.border, borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12 }}
          />
          <Ionicons name="mail-outline" size={20} color={colors.textSecondary} style={{ position: 'absolute', right: 12, top: 12 }} />
        </View>
      </View>

      <View style={{ rowGap: 6 }}>
        <Text style={{ color: colors.textSecondary, fontSize: 14, fontWeight: '600' }}>Password</Text>
        <View style={{ position: 'relative' }}>
          <TextInput
            placeholder="Enter your password"
            placeholderTextColor={colors.placeholder}
            value={password}
            onChangeText={setPassword}
            secureTextEntry={!showPassword}
            autoCapitalize="none"
            style={{ backgroundColor: colors.input, color: colors.textPrimary, borderColor: colors.border, borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, paddingRight: 48 }}
          />
          <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={{ position: 'absolute', right: 12, top: 12 }}>
            <Ionicons name={showPassword ? 'eye-off' : 'eye'} size={20} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>
      </View>

      <TouchableOpacity onPress={handleForgotPassword} style={{ alignSelf: 'flex-end' }}>
        <Text style={{ color: colors.primary, fontSize: 14, fontWeight: '600' }}>Forgot Password?</Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={handleEmailLogin} disabled={isLoading} style={{ backgroundColor: colors.primary, borderRadius: 12, paddingVertical: 14, alignItems: 'center' }}>
        {isLoading ? (
          <ActivityIndicator color={colors.textInverse} />
        ) : (
          <Text style={{ color: colors.textInverse, fontWeight: '700', fontSize: 16 }}>Sign In</Text>
        )}
      </TouchableOpacity>
    </View>
  );

  const renderPhoneForm = () => (
    <View style={{ rowGap: 16 }}>
      {!showVerification ? (
        <View style={{ rowGap: 6 }}>
          <Text style={{ color: colors.textSecondary, fontSize: 14, fontWeight: '600' }}>Phone Number</Text>
          <View style={{ position: 'relative' }}>
            <TextInput
              placeholder="Enter your phone number (e.g., +1234567890)"
              placeholderTextColor={colors.placeholder}
              value={phoneNumber}
              onChangeText={setPhoneNumber}
              keyboardType="phone-pad"
              autoCapitalize="none"
              autoCorrect={false}
              maxLength={16}
              style={{ backgroundColor: colors.input, color: colors.textPrimary, borderColor: colors.border, borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12 }}
            />
            <Ionicons name="call-outline" size={20} color={colors.textSecondary} style={{ position: 'absolute', right: 12, top: 12 }} />
          </View>
          <TouchableOpacity onPress={handlePhoneVerification} disabled={isLoading} style={{ backgroundColor: colors.primary, borderRadius: 12, paddingVertical: 14, alignItems: 'center' }}>
            {isLoading ? (
              <ActivityIndicator color={colors.textInverse} />
            ) : (
              <Text style={{ color: colors.textInverse, fontWeight: '700', fontSize: 16 }}>Send Verification Code</Text>
            )}
          </TouchableOpacity>
        </View>
      ) : (
        <View style={{ rowGap: 6 }}>
          <Text style={{ color: colors.textSecondary, fontSize: 14, fontWeight: '600' }}>Verification Code</Text>
          <View style={{ position: 'relative' }}>
            <TextInput
              placeholder="Enter 6-digit code"
              placeholderTextColor={colors.placeholder}
              value={verificationCode}
              onChangeText={setVerificationCode}
              keyboardType="number-pad"
              maxLength={6}
              autoCapitalize="none"
              autoCorrect={false}
              style={{ backgroundColor: colors.input, color: colors.textPrimary, borderColor: colors.border, borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12 }}
            />
            <Ionicons name="key-outline" size={20} color={colors.textSecondary} style={{ position: 'absolute', right: 12, top: 12 }} />
          </View>
          <TouchableOpacity onPress={handleVerifyCode} disabled={isLoading} style={{ backgroundColor: colors.primary, borderRadius: 12, paddingVertical: 14, alignItems: 'center' }}>
            {isLoading ? (
              <ActivityIndicator color={colors.textInverse} />
            ) : (
              <Text style={{ color: colors.textInverse, fontWeight: '700', fontSize: 16 }}>Verify Code</Text>
            )}
          </TouchableOpacity>
          <TouchableOpacity onPress={() => { setShowVerification(false); setVerificationCode(''); }} style={{ alignSelf: 'center' }}>
            <Text style={{ color: colors.primary, fontSize: 14, fontWeight: '600' }}>Back to Phone Number</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
      >
        <View style={{ flex: 1, justifyContent: 'center', paddingHorizontal: 24, paddingVertical: 16 }}>
          {/* Header */}
          <View style={{ alignItems: 'center', marginBottom: 24 }}>
            <View style={{ width: 80, height: 80, backgroundColor: colors.primary, borderRadius: 40, alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}>
              <Ionicons name="wallet" size={40} color={colors.textInverse} />
            </View>
            <Text style={{ fontSize: 24, fontWeight: '800', color: colors.textPrimary, marginBottom: 4 }}>Welcome Back</Text>
            <Text style={{ color: colors.textSecondary, textAlign: 'center' }}>Sign in to your BillChop account</Text>
          </View>

          {/* Auth Mode Tabs */}
          <View style={{ flexDirection: 'row', backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 12, padding: 4, marginBottom: 16 }}>
            <TouchableOpacity
              onPress={() => { setAuthMode('email'); setShowVerification(false); }}
              style={{ flex: 1, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 10, backgroundColor: authMode === 'email' ? colors.primary : 'transparent' }}
            >
              <Text style={{ textAlign: 'center', fontWeight: '700', color: authMode === 'email' ? colors.textInverse : colors.textSecondary }}>Email</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => { setAuthMode('phone'); setShowVerification(false); }}
              style={{ flex: 1, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 10, backgroundColor: authMode === 'phone' ? colors.primary : 'transparent' }}
            >
              <Text style={{ textAlign: 'center', fontWeight: '700', color: authMode === 'phone' ? colors.textInverse : colors.textSecondary }}>Phone</Text>
            </TouchableOpacity>
          </View>

          {/* Auth Forms */}
          {authMode === 'email' && renderEmailForm()}
          {authMode === 'phone' && (() => {
            try {
              console.log('Rendering phone form');
              return renderPhoneForm();
            } catch (error) {
              console.error('Error rendering phone form:', error);
              return (
                <View className="space-y-4">
                  <Text className="text-red-600 text-center">
                    Error loading phone form. Please try again.
                  </Text>
                  <TouchableOpacity
                    onPress={() => setAuthMode('email')}
                    className="bg-blue-600 rounded-xl py-4 items-center"
                  >
                    <Text className="text-white font-semibold text-lg">
                      Back to Email
                    </Text>
                  </TouchableOpacity>
                </View>
              );
            }
          })()}

          {/* Divider */}
          <View style={{ flexDirection: 'row', alignItems: 'center', marginVertical: 16 }}>
            <View style={{ flex: 1, height: 1, backgroundColor: colors.border }} />
            <Text style={{ marginHorizontal: 12, color: colors.textSecondary }}>or</Text>
            <View style={{ flex: 1, height: 1, backgroundColor: colors.border }} />
          </View>

          {/* Google Sign In */}
          <TouchableOpacity onPress={handleGoogleSignIn} style={{ backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 12, paddingVertical: 14, alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: 8 }}>
            <Ionicons name="logo-google" size={20} color="#DB4437" />
            <Text style={{ color: colors.textPrimary, fontWeight: '600' }}>Continue with Google</Text>
          </TouchableOpacity>

          {/* Sign Up Link */}
          <View style={{ flexDirection: 'row', justifyContent: 'center', marginTop: 24 }}>
            <Text style={{ color: colors.textSecondary }}>Don't have an account? </Text>
            <TouchableOpacity onPress={() => navigation.navigate('Signup' as never)}>
              <Text style={{ color: colors.primary, fontWeight: '700' }}>Sign Up</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
} 