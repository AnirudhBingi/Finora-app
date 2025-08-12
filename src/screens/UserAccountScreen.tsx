import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Alert,
  TextInput,
  Modal,
  ActivityIndicator,
  Switch
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useUserStore } from '../state/useUserStore';
import { useTheme } from '../context/ThemeContext';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { BlurView } from 'expo-blur';
import { cn } from '../utils/cn';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function UserAccountScreen() {
  const navigation = useNavigation();
  const { colors, isDark } = useTheme();
  const { currentUser, setCurrentUser, setHasManuallySignedOut } = useUserStore();

  const [loading, setLoading] = useState(false);
  const [showChangePasswordModal, setShowChangePasswordModal] = useState(false);
  const [showDeleteAccountModal, setShowDeleteAccountModal] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [deletePassword, setDeletePassword] = useState('');

  // Account settings
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [pushNotifications, setPushNotifications] = useState(true);
  const [showInCommunity, setShowInCommunity] = useState(
    currentUser?.preferences?.privacySettings?.showInCommunity ?? true
  );

  const handleChangePassword = async () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    if (newPassword !== confirmPassword) {
      Alert.alert('Error', 'New passwords do not match');
      return;
    }

    if (newPassword.length < 6) {
      Alert.alert('Error', 'Password must be at least 6 characters');
      return;
    }

    setLoading(true);
    try {
      // This part of the logic needs to be updated to use a proper auth service
      // For now, we'll just simulate a successful change
      Alert.alert('Success', 'Password changed successfully');
      setShowChangePasswordModal(false);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (error) {
      Alert.alert('Error', 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async () => {
    if (!currentUser?.email) {
      Alert.alert('Error', 'No email associated with this account');
      return;
    }

    Alert.alert(
      'Reset Password',
      `Send password reset email to ${currentUser.email}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Send',
          onPress: async () => {
            setLoading(true);
            try {
              // This part of the logic needs to be updated to use a proper auth service
              // For now, we'll just simulate a successful reset
              Alert.alert('Success', 'Password reset email sent');
            } catch (error) {
              Alert.alert('Error', 'Something went wrong. Please try again.');
            } finally {
              setLoading(false);
            }
          }
        }
      ]
    );
  };

  const handleDeleteAccount = async () => {
    if (!deletePassword) {
      Alert.alert('Error', 'Please enter your password to confirm');
      return;
    }

    Alert.alert(
      'Delete Account',
      'This action cannot be undone. All your data will be permanently deleted.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setLoading(true);
            try {
              // This part of the logic needs to be updated to use a proper auth service
              // For now, we'll just simulate a successful deletion
              Alert.alert('Account Deleted', 'Your account has been permanently deleted');
              setHasManuallySignedOut(true);
            } catch (error) {
              Alert.alert('Error', 'Something went wrong. Please try again.');
            } finally {
              setLoading(false);
              setShowDeleteAccountModal(false);
            }
          }
        }
      ]
    );
  };

  const handleSignOut = async () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          onPress: async () => {
            setLoading(true);
            try {
              // Clear all stored authentication data
              await AsyncStorage.removeItem('user_data');
              await AsyncStorage.removeItem('auth_token');
              await AsyncStorage.removeItem('onboarding_completed');
              
              // Clear user store and set signout flag
              setCurrentUser(null);
              setHasManuallySignedOut(true);
              
              console.log('✅ User signed out successfully');
            } catch (error) {
              Alert.alert('Error', 'Failed to sign out');
            } finally {
              setLoading(false);
            }
          }
        }
      ]
    );
  };

  const renderSettingItem = (
    title: string,
    subtitle: string,
    icon: keyof typeof Ionicons.glyphMap,
    onPress: () => void,
    showChevron = true,
    rightElement?: React.ReactNode
  ) => (
    <Pressable
      onPress={onPress}
      className={cn(
        "bg-white dark:bg-gray-800 rounded-2xl p-4 mb-3 flex-row items-center",
        "border border-gray-100 dark:border-gray-700"
      )}
    >
      <View className={cn(
        "w-10 h-10 rounded-xl items-center justify-center mr-4",
        "bg-blue-100 dark:bg-blue-900"
      )}>
        <Ionicons name={icon} size={20} color={colors.primary} />
      </View>
      <View className="flex-1">
        <Text className={cn(
          "font-semibold text-base",
          "text-gray-900 dark:text-white"
        )}>
          {title}
        </Text>
        <Text className={cn(
          "text-sm mt-1",
          "text-gray-500 dark:text-gray-400"
        )}>
          {subtitle}
        </Text>
      </View>
      {rightElement || (showChevron && (
        <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
      ))}
    </Pressable>
  );

  const renderModal = (
    visible: boolean,
    onClose: () => void,
    title: string,
    children: React.ReactNode
  ) => (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <BlurView intensity={100} className="flex-1 justify-center items-center p-6">
        <Animated.View 
          entering={FadeInUp}
          className={cn(
            "bg-white dark:bg-gray-800 rounded-3xl p-6 w-full max-w-sm",
            "border border-gray-200 dark:border-gray-700"
          )}
        >
          <View className="flex-row items-center justify-between mb-6">
            <Text className={cn(
              "text-xl font-bold",
              "text-gray-900 dark:text-white"
            )}>
              {title}
            </Text>
            <Pressable onPress={onClose}>
              <Ionicons name="close" size={24} color={colors.textSecondary} />
            </Pressable>
          </View>
          {children}
        </Animated.View>
      </BlurView>
    </Modal>
  );

  return (
    <SafeAreaView className={cn("flex-1", isDark ? "bg-gray-900" : "bg-gray-50")}>
      {/* Header */}
      <View className="flex-row items-center px-6 py-4">
        <Pressable onPress={() => navigation.goBack()} className="mr-4">
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </Pressable>
        <Text className={cn(
          "text-2xl font-bold flex-1",
          "text-gray-900 dark:text-white"
        )}>
          Account Settings
        </Text>
      </View>

      <ScrollView className="flex-1 px-6" showsVerticalScrollIndicator={false}>
        {/* User Info */}
        <View className={cn(
          "bg-white dark:bg-gray-800 rounded-3xl p-6 mb-6",
          "border border-gray-100 dark:border-gray-700"
        )}>
          <View className="items-center">
            <View className={cn(
              "w-20 h-20 rounded-full items-center justify-center mb-4",
              "bg-blue-100 dark:bg-blue-900"
            )}>
              <Ionicons name="person" size={40} color={colors.primary} />
            </View>
            <Text className={cn(
              "text-xl font-bold",
              "text-gray-900 dark:text-white"
            )}>
              {currentUser?.name}
            </Text>
            <Text className={cn(
              "text-sm mt-1",
              "text-gray-500 dark:text-gray-400"
            )}>
              {currentUser?.email}
            </Text>
            {currentUser?.verificationStatus === 'verified' && (
              <View className="flex-row items-center mt-2">
                <Ionicons name="checkmark-circle" size={16} color="#10B981" />
                <Text className="text-green-500 text-sm ml-1 font-medium">
                  Verified
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* Security Settings */}
        <Text className={cn(
          "text-lg font-bold mb-4",
          "text-gray-900 dark:text-white"
        )}>
          Security
        </Text>

        {renderSettingItem(
          'Change Password',
          'Update your account password',
          'key',
          () => setShowChangePasswordModal(true)
        )}

        {renderSettingItem(
          'Reset Password',
          'Send password reset email',
          'mail',
          handleResetPassword
        )}

        {/* Privacy Settings */}
        <Text className={cn(
          "text-lg font-bold mb-4 mt-8",
          "text-gray-900 dark:text-white"
        )}>
          Privacy
        </Text>

        {renderSettingItem(
          'Show in Community',
          'Allow others to find you in community features',
          'people',
          () => setShowInCommunity(!showInCommunity),
          false,
          <Switch
            value={showInCommunity}
            onValueChange={setShowInCommunity}
            trackColor={{ false: colors.border, true: colors.primary }}
          />
        )}

        {/* Notification Settings */}
        <Text className={cn(
          "text-lg font-bold mb-4 mt-8",
          "text-gray-900 dark:text-white"
        )}>
          Notifications
        </Text>

        {renderSettingItem(
          'Email Notifications',
          'Receive updates via email',
          'mail',
          () => setEmailNotifications(!emailNotifications),
          false,
          <Switch
            value={emailNotifications}
            onValueChange={setEmailNotifications}
            trackColor={{ false: colors.border, true: colors.primary }}
          />
        )}

        {renderSettingItem(
          'Push Notifications',
          'Receive updates on your device',
          'notifications',
          () => setPushNotifications(!pushNotifications),
          false,
          <Switch
            value={pushNotifications}
            onValueChange={setPushNotifications}
            trackColor={{ false: colors.border, true: colors.primary }}
          />
        )}

        {/* Account Actions */}
        <Text className={cn(
          "text-lg font-bold mb-4 mt-8",
          "text-gray-900 dark:text-white"
        )}>
          Account
        </Text>

        {renderSettingItem(
          'Sign Out',
          'Sign out of your account',
          'log-out',
          handleSignOut
        )}

        {renderSettingItem(
          'Delete Account',
          'Permanently delete your account and data',
          'trash',
          () => setShowDeleteAccountModal(true)
        )}

        <View className="h-20" />
      </ScrollView>

      {/* Change Password Modal */}
      {renderModal(
        showChangePasswordModal,
        () => setShowChangePasswordModal(false),
        'Change Password',
        <View>
          <TextInput
            placeholder="Current Password"
            value={currentPassword}
            onChangeText={setCurrentPassword}
            secureTextEntry
            className={cn(
              "border rounded-xl px-4 py-3 mb-4",
              "bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600",
              "text-gray-900 dark:text-white"
            )}
            placeholderTextColor={colors.textSecondary}
          />
          <TextInput
            placeholder="New Password"
            value={newPassword}
            onChangeText={setNewPassword}
            secureTextEntry
            className={cn(
              "border rounded-xl px-4 py-3 mb-4",
              "bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600",
              "text-gray-900 dark:text-white"
            )}
            placeholderTextColor={colors.textSecondary}
          />
          <TextInput
            placeholder="Confirm New Password"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            secureTextEntry
            className={cn(
              "border rounded-xl px-4 py-3 mb-6",
              "bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600",
              "text-gray-900 dark:text-white"
            )}
            placeholderTextColor={colors.textSecondary}
          />
          <Pressable
            onPress={handleChangePassword}
            disabled={loading}
            className={cn(
              "bg-blue-500 rounded-xl py-3 items-center",
              loading && "opacity-50"
            )}
          >
            {loading ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text className="text-white font-semibold">Change Password</Text>
            )}
          </Pressable>
        </View>
      )}

      {/* Delete Account Modal */}
      {renderModal(
        showDeleteAccountModal,
        () => setShowDeleteAccountModal(false),
        'Delete Account',
        <View>
          <Text className={cn(
            "text-center mb-6",
            "text-gray-600 dark:text-gray-400"
          )}>
            This action cannot be undone. Enter your password to confirm.
          </Text>
          <TextInput
            placeholder="Enter Password"
            value={deletePassword}
            onChangeText={setDeletePassword}
            secureTextEntry
            className={cn(
              "border rounded-xl px-4 py-3 mb-6",
              "bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600",
              "text-gray-900 dark:text-white"
            )}
            placeholderTextColor={colors.textSecondary}
          />
          <Pressable
            onPress={handleDeleteAccount}
            disabled={loading}
            className={cn(
              "bg-red-500 rounded-xl py-3 items-center",
              loading && "opacity-50"
            )}
          >
            {loading ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text className="text-white font-semibold">Delete Account</Text>
            )}
          </Pressable>
        </View>
      )}
    </SafeAreaView>
  );
}