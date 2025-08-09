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
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AuthStackParamList } from '../navigation/AuthNavigator';
import { useUserStore } from '../state/useUserStore';
import authService, { AuthError } from '../services/authService';

type NavigationProp = NativeStackNavigationProp<AuthStackParamList>;

export default function SignupScreen() {
  const navigation = useNavigation<NavigationProp>();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [authMode, setAuthMode] = useState<'email' | 'phone' | 'google'>('email');
  const [showVerification, setShowVerification] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const { setCurrentUser } = useUserStore();

  const validateEmail = (email: string) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const validatePassword = (password: string) => {
    return password.length >= 6;
  };

  const handleEmailSignup = async () => {
    if (!name || !email || !password || !confirmPassword) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    if (!validateEmail(email)) {
      Alert.alert('Error', 'Please enter a valid email address');
      return;
    }

    if (!validatePassword(password)) {
      Alert.alert('Error', 'Password must be at least 6 characters long');
      return;
    }

    if (password !== confirmPassword) {
      Alert.alert('Error', 'Passwords do not match');
      return;
    }

    setIsLoading(true);
    try {
      const user = await authService.signUpWithEmail(email, password, name);
      setCurrentUser(user);
      Alert.alert('Success', 'Account created successfully!');
      // Navigation will be handled by auth state listener
    } catch (error: any) {
      const authError = error as AuthError;
      Alert.alert('Signup Failed', authError.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handlePhoneVerification = async () => {
    if (!name || !phoneNumber) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    setIsLoading(true);
    try {
      await authService.sendPhoneVerification(phoneNumber);
      setShowVerification(true);
      Alert.alert('Success', 'Verification code sent to your phone');
    } catch (error: any) {
      const authError = error as AuthError;
      Alert.alert('Error', authError.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyCode = async () => {
    if (!verificationCode) {
      Alert.alert('Error', 'Please enter the verification code');
      return;
    }

    setIsLoading(true);
    try {
      const user = await authService.verifyPhoneCode(verificationCode);
      // Update user name for phone auth
      await authService.updateUserProfile(user.id, { name });
      const updatedUser = { ...user, name };
      setCurrentUser(updatedUser);
      Alert.alert('Success', 'Account created successfully!');
      // Navigation will be handled by auth state listener
    } catch (error: any) {
      const authError = error as AuthError;
      Alert.alert('Verification Failed', authError.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignUp = async () => {
    // TODO: Implement Google Sign-Up with Expo AuthSession
    Alert.alert('Coming Soon', 'Google Sign-Up will be available soon');
  };

  const renderEmailForm = () => (
    <View className="space-y-4">
      <View className="space-y-2">
        <Text className="text-gray-700 dark:text-gray-300 text-sm font-medium">
          Full Name
        </Text>
        <View className="relative">
          <TextInput
            className="bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-xl px-4 py-3 text-gray-900 dark:text-white"
            placeholder="Enter your full name"
            placeholderTextColor="#9CA3AF"
            value={name}
            onChangeText={setName}
            autoCapitalize="words"
            autoCorrect={false}
          />
          <Ionicons
            name="person-outline"
            size={20}
            color="#6B7280"
            className="absolute right-3 top-3"
          />
        </View>
      </View>

      <View className="space-y-2">
        <Text className="text-gray-700 dark:text-gray-300 text-sm font-medium">
          Email Address
        </Text>
        <View className="relative">
          <TextInput
            className="bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-xl px-4 py-3 text-gray-900 dark:text-white"
            placeholder="Enter your email"
            placeholderTextColor="#9CA3AF"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
          />
          <Ionicons
            name="mail-outline"
            size={20}
            color="#6B7280"
            className="absolute right-3 top-3"
          />
        </View>
      </View>

      <View className="space-y-2">
        <Text className="text-gray-700 dark:text-gray-300 text-sm font-medium">
          Password
        </Text>
        <View className="relative">
          <TextInput
            className="bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-xl px-4 py-3 text-gray-900 dark:text-white pr-12"
            placeholder="Create a password"
            placeholderTextColor="#9CA3AF"
            value={password}
            onChangeText={setPassword}
            secureTextEntry={!showPassword}
            autoCapitalize="none"
          />
          <TouchableOpacity
            onPress={() => setShowPassword(!showPassword)}
            className="absolute right-3 top-3"
          >
            <Ionicons
              name={showPassword ? 'eye-off' : 'eye'}
              size={20}
              color="#6B7280"
            />
          </TouchableOpacity>
        </View>
      </View>

      <View className="space-y-2">
        <Text className="text-gray-700 dark:text-gray-300 text-sm font-medium">
          Confirm Password
        </Text>
        <View className="relative">
          <TextInput
            className="bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-xl px-4 py-3 text-gray-900 dark:text-white pr-12"
            placeholder="Confirm your password"
            placeholderTextColor="#9CA3AF"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            secureTextEntry={!showConfirmPassword}
            autoCapitalize="none"
          />
          <TouchableOpacity
            onPress={() => setShowConfirmPassword(!showConfirmPassword)}
            className="absolute right-3 top-3"
          >
            <Ionicons
              name={showConfirmPassword ? 'eye-off' : 'eye'}
              size={20}
              color="#6B7280"
            />
          </TouchableOpacity>
        </View>
      </View>

      <TouchableOpacity
        onPress={handleEmailSignup}
        disabled={isLoading}
        className="bg-blue-600 dark:bg-blue-500 rounded-xl py-4 items-center"
      >
        {isLoading ? (
          <ActivityIndicator color="white" />
        ) : (
          <Text className="text-white font-semibold text-lg">
            Create Account
          </Text>
        )}
      </TouchableOpacity>
    </View>
  );

  const renderPhoneForm = () => (
    <View className="space-y-4">
      {!showVerification ? (
        <View className="space-y-2">
          <Text className="text-gray-700 dark:text-gray-300 text-sm font-medium">
            Full Name
          </Text>
          <View className="relative">
            <TextInput
              className="bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-xl px-4 py-3 text-gray-900 dark:text-white"
              placeholder="Enter your full name"
              placeholderTextColor="#9CA3AF"
              value={name}
              onChangeText={setName}
              autoCapitalize="words"
              autoCorrect={false}
            />
            <Ionicons
              name="person-outline"
              size={20}
              color="#6B7280"
              className="absolute right-3 top-3"
            />
          </View>

          <Text className="text-gray-700 dark:text-gray-300 text-sm font-medium">
            Phone Number
          </Text>
          <View className="relative">
            <TextInput
              className="bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-xl px-4 py-3 text-gray-900 dark:text-white"
              placeholder="Enter your phone number"
              placeholderTextColor="#9CA3AF"
              value={phoneNumber}
              onChangeText={setPhoneNumber}
              keyboardType="phone-pad"
            />
            <Ionicons
              name="call-outline"
              size={20}
              color="#6B7280"
              className="absolute right-3 top-3"
            />
          </View>

          <TouchableOpacity
            onPress={handlePhoneVerification}
            disabled={isLoading}
            className="bg-blue-600 dark:bg-blue-500 rounded-xl py-4 items-center"
          >
            {isLoading ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text className="text-white font-semibold text-lg">
                Send Verification Code
              </Text>
            )}
          </TouchableOpacity>
        </View>
      ) : (
        <View className="space-y-2">
          <Text className="text-gray-700 dark:text-gray-300 text-sm font-medium">
            Verification Code
          </Text>
          <View className="relative">
            <TextInput
              className="bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-xl px-4 py-3 text-gray-900 dark:text-white"
              placeholder="Enter 6-digit code"
              placeholderTextColor="#9CA3AF"
              value={verificationCode}
              onChangeText={setVerificationCode}
              keyboardType="number-pad"
              maxLength={6}
            />
            <Ionicons
              name="key-outline"
              size={20}
              color="#6B7280"
              className="absolute right-3 top-3"
            />
          </View>

          <TouchableOpacity
            onPress={handleVerifyCode}
            disabled={isLoading}
            className="bg-blue-600 dark:bg-blue-500 rounded-xl py-4 items-center"
          >
            {isLoading ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text className="text-white font-semibold text-lg">
                Create Account
              </Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setShowVerification(false)}
            className="self-center"
          >
            <Text className="text-blue-600 dark:text-blue-400 text-sm">
              Back to Phone Number
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      className="flex-1 bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800"
    >
      <ScrollView
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
      >
        <View className="flex-1 justify-center px-6 py-8">
          {/* Header */}
          <View className="items-center mb-8">
            <View className="w-20 h-20 bg-blue-600 dark:bg-blue-500 rounded-full items-center justify-center mb-4">
              <Ionicons name="wallet" size={40} color="white" />
            </View>
            <Text className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
              Create Account
            </Text>
            <Text className="text-gray-600 dark:text-gray-400 text-center">
              Join Vibecode and start managing your expenses
            </Text>
          </View>

          {/* Auth Mode Tabs */}
          <View className="flex-row bg-gray-200 dark:bg-gray-700 rounded-xl p-1 mb-6">
            <TouchableOpacity
              onPress={() => setAuthMode('email')}
              className={`flex-1 py-3 px-4 rounded-lg ${
                authMode === 'email'
                  ? 'bg-white dark:bg-gray-800 shadow-sm'
                  : ''
              }`}
            >
              <Text
                className={`text-center font-medium ${
                  authMode === 'email'
                    ? 'text-blue-600 dark:text-blue-400'
                    : 'text-gray-600 dark:text-gray-400'
                }`}
              >
                Email
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setAuthMode('phone')}
              className={`flex-1 py-3 px-4 rounded-lg ${
                authMode === 'phone'
                  ? 'bg-white dark:bg-gray-800 shadow-sm'
                  : ''
              }`}
            >
              <Text
                className={`text-center font-medium ${
                  authMode === 'phone'
                    ? 'text-blue-600 dark:text-blue-400'
                    : 'text-gray-600 dark:text-gray-400'
                }`}
              >
                Phone
              </Text>
            </TouchableOpacity>
          </View>

          {/* Auth Forms */}
          {authMode === 'email' && renderEmailForm()}
          {authMode === 'phone' && renderPhoneForm()}

          {/* Divider */}
          <View className="flex-row items-center my-6">
            <View className="flex-1 h-px bg-gray-300 dark:bg-gray-600" />
            <Text className="mx-4 text-gray-500 dark:text-gray-400">or</Text>
            <View className="flex-1 h-px bg-gray-300 dark:bg-gray-600" />
          </View>

          {/* Google Sign Up */}
          <TouchableOpacity
            onPress={handleGoogleSignUp}
            className="bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-xl py-4 flex-row items-center justify-center space-x-3"
          >
            <Ionicons name="logo-google" size={20} color="#DB4437" />
            <Text className="text-gray-700 dark:text-gray-300 font-medium">
              Sign up with Google
            </Text>
          </TouchableOpacity>

          {/* Terms and Privacy */}
          <View className="mt-6">
            <Text className="text-gray-500 dark:text-gray-400 text-xs text-center">
              By creating an account, you agree to our{' '}
              <Text className="text-blue-600 dark:text-blue-400">Terms of Service</Text>
              {' '}and{' '}
              <Text className="text-blue-600 dark:text-blue-400">Privacy Policy</Text>
            </Text>
          </View>

          {/* Sign In Link */}
          <View className="flex-row justify-center mt-8">
            <Text className="text-gray-600 dark:text-gray-400">
              Already have an account?{' '}
            </Text>
            <TouchableOpacity onPress={() => navigation.navigate('Login')}>
              <Text className="text-blue-600 dark:text-blue-400 font-medium">
                Sign In
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
} 