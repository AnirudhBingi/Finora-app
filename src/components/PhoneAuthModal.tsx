import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  Modal,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { useTheme } from '../context/ThemeContext';
import { cn } from '../utils/cn';

interface PhoneAuthModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess: (user: any) => void;
}

export default function PhoneAuthModal({ visible, onClose, onSuccess }: PhoneAuthModalProps) {
  const { colors, isDark } = useTheme();
  const [step, setStep] = useState<'phone' | 'code'>('phone');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [loading, setLoading] = useState(false);

  const formatPhoneNumber = (phone: string) => {
    // Remove all non-digits
    const cleaned = phone.replace(/\D/g, '');
    
    // Format as (XXX) XXX-XXXX
    if (cleaned.length >= 6) {
      return `(${cleaned.slice(0, 3)}) ${cleaned.slice(3, 6)}-${cleaned.slice(6, 10)}`;
    } else if (cleaned.length >= 3) {
      return `(${cleaned.slice(0, 3)}) ${cleaned.slice(3)}`;
    } else {
      return cleaned;
    }
  };

  const handlePhoneSubmit = async () => {
    if (!phoneNumber.trim()) {
      Alert.alert('Error', 'Please enter your phone number');
      return;
    }

    // Basic phone validation
    const cleaned = phoneNumber.replace(/\D/g, '');
    if (cleaned.length !== 10) {
      Alert.alert('Error', 'Please enter a valid 10-digit phone number');
      return;
    }

    setLoading(true);
    try {
      // TODO: Implement phone verification with Firebase
      // For now, we'll simulate the process
      
      // Simulate API call delay
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // In development, show mock success
      if (__DEV__) {
        setStep('code');
        Alert.alert(
          'Verification Code Sent',
          `A verification code has been sent to ${formatPhoneNumber(phoneNumber)}. For demo purposes, use code: 123456`
        );
      } else {
        // In production, this would use Firebase phone auth
        Alert.alert('Coming Soon', 'Phone authentication will be available in the next update!');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to send verification code. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleCodeSubmit = async () => {
    if (!verificationCode.trim()) {
      Alert.alert('Error', 'Please enter the verification code');
      return;
    }

    if (verificationCode.length !== 6) {
      Alert.alert('Error', 'Please enter a valid 6-digit code');
      return;
    }

    setLoading(true);
    try {
      // TODO: Implement code verification with Firebase
      // For now, we'll simulate the process
      
      // Simulate API call delay
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      // In development, accept 123456 as valid code
      if (__DEV__ && verificationCode === '123456') {
        const mockUser = {
          id: 'phone-user-' + Date.now(),
          name: 'Phone User',
          email: `phone-${Date.now()}@example.com`,
          phoneNumber: '+1' + phoneNumber.replace(/\D/g, ''),
          createdAt: new Date(),
          isActive: true,
          joinedAt: new Date(),
          preferences: {
            currency: 'USD',
            language: 'en',
            notifications: true,
            privacySettings: {
              showInCommunity: true,
              showDependencyScore: true,
              showActivityLevel: true,
              showInCommunityDirectory: true,
              allowSearchByEmailName: true
            }
          },
          verificationStatus: 'verified',
          verificationMethod: 'phone'
        };
        
        onSuccess(mockUser);
        onClose();
        resetModal();
      } else {
        Alert.alert('Error', 'Invalid verification code. Please try again.');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to verify code. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const resetModal = () => {
    setStep('phone');
    setPhoneNumber('');
    setVerificationCode('');
    setLoading(false);
  };

  const handleClose = () => {
    resetModal();
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleClose}
    >
      <BlurView intensity={100} className="flex-1 justify-center items-center p-6">
        <KeyboardAvoidingView 
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <Animated.View 
            entering={FadeInUp}
            className={cn(
              "bg-white dark:bg-gray-800 rounded-3xl p-6 w-full max-w-sm",
              "border border-gray-200 dark:border-gray-700"
            )}
          >
            {/* Header */}
            <View className="flex-row items-center justify-between mb-6">
              <Text className={cn(
                "text-xl font-bold",
                "text-gray-900 dark:text-white"
              )}>
                {step === 'phone' ? 'Phone Sign In' : 'Enter Code'}
              </Text>
              <Pressable onPress={handleClose}>
                <Ionicons name="close" size={24} color={colors.textSecondary} />
              </Pressable>
            </View>

            {step === 'phone' ? (
              <>
                <Text className={cn(
                  "text-center mb-6",
                  "text-gray-600 dark:text-gray-400"
                )}>
                  Enter your phone number to receive a verification code
                </Text>

                <View className="mb-6">
                  <Text className={cn(
                    "text-sm font-medium mb-2",
                    "text-gray-700 dark:text-gray-300"
                  )}>
                    Phone Number
                  </Text>
                  <View className={cn(
                    "flex-row items-center border rounded-xl px-4 py-3",
                    "bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600"
                  )}>
                    <Text className={cn(
                      "mr-3 font-medium",
                      "text-gray-600 dark:text-gray-400"
                    )}>
                      +1
                    </Text>
                    <TextInput
                      placeholder="(555) 123-4567"
                      value={formatPhoneNumber(phoneNumber)}
                      onChangeText={(text) => {
                        const cleaned = text.replace(/\D/g, '');
                        setPhoneNumber(cleaned);
                      }}
                      keyboardType="phone-pad"
                      maxLength={14} // Formatted length
                      className={cn(
                        "flex-1 text-base",
                        "text-gray-900 dark:text-white"
                      )}
                      placeholderTextColor={colors.textSecondary}
                    />
                  </View>
                </View>

                <Pressable
                  onPress={handlePhoneSubmit}
                  disabled={loading}
                  className={cn(
                    "bg-blue-500 rounded-xl py-3 items-center",
                    loading && "opacity-50"
                  )}
                >
                  {loading ? (
                    <ActivityIndicator color="white" />
                  ) : (
                    <Text className="text-white font-semibold text-base">
                      Send Code
                    </Text>
                  )}
                </Pressable>
              </>
            ) : (
              <>
                <Text className={cn(
                  "text-center mb-6",
                  "text-gray-600 dark:text-gray-400"
                )}>
                  Enter the 6-digit code sent to{'\n'}
                  {formatPhoneNumber(phoneNumber)}
                </Text>

                <View className="mb-6">
                  <Text className={cn(
                    "text-sm font-medium mb-2",
                    "text-gray-700 dark:text-gray-300"
                  )}>
                    Verification Code
                  </Text>
                  <TextInput
                    placeholder="123456"
                    value={verificationCode}
                    onChangeText={setVerificationCode}
                    keyboardType="number-pad"
                    maxLength={6}
                    className={cn(
                      "border rounded-xl px-4 py-3 text-center text-lg font-mono",
                      "bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600",
                      "text-gray-900 dark:text-white"
                    )}
                    placeholderTextColor={colors.textSecondary}
                  />
                </View>

                <Pressable
                  onPress={handleCodeSubmit}
                  disabled={loading}
                  className={cn(
                    "bg-blue-500 rounded-xl py-3 items-center mb-4",
                    loading && "opacity-50"
                  )}
                >
                  {loading ? (
                    <ActivityIndicator color="white" />
                  ) : (
                    <Text className="text-white font-semibold text-base">
                      Verify Code
                    </Text>
                  )}
                </Pressable>

                <Pressable
                  onPress={() => setStep('phone')}
                  className="items-center"
                >
                  <Text className={cn(
                    "font-medium",
                    "text-blue-500 dark:text-blue-400"
                  )}>
                    Change Phone Number
                  </Text>
                </Pressable>
              </>
            )}

            {/* Footer */}
            <Text className={cn(
              "text-xs text-center mt-6",
              "text-gray-500 dark:text-gray-400"
            )}>
              By continuing, you agree to our Terms of Service and Privacy Policy
            </Text>
          </Animated.View>
        </KeyboardAvoidingView>
      </BlurView>
    </Modal>
  );
}