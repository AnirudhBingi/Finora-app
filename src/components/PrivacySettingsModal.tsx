import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Pressable,
  Modal,
  Alert,
  ActivityIndicator,
  ScrollView,
  Switch,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { settingsService, PrivacySettings } from '../services/SettingsService';
import Animated, { FadeInUp } from 'react-native-reanimated';

interface PrivacySettingsModalProps {
  visible: boolean;
  onClose: () => void;
  userId: string;
}

export default function PrivacySettingsModal({
  visible,
  onClose,
  userId,
}: PrivacySettingsModalProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  
  const [settings, setSettings] = useState<PrivacySettings>({
    shareExpenses: true,
    shareChores: true,
    shareBudgets: false,
    allowFriendRequests: true,
    showOnlineStatus: true,
    showInCommunityDirectory: true,
    allowSearchByEmailName: true,
  });
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);

  useEffect(() => {
    if (visible) {
      loadPrivacySettings();
    }
  }, [visible]);

  const loadPrivacySettings = async () => {
    try {
      const privacySettings = await settingsService.getPrivacySettings(userId);
      setSettings(privacySettings);
    } catch (error) {
      console.error('Error loading privacy settings:', error);
    } finally {
      setInitialLoading(false);
    }
  };

  const handleSave = async () => {
    setLoading(true);
    try {
      const success = await settingsService.updatePrivacySettings(userId, settings);
      
      if (success) {
        Alert.alert('Success', 'Privacy settings updated successfully!');
        onClose();
      } else {
        Alert.alert('Error', 'Failed to update privacy settings. Please try again.');
      }
    } catch (error) {
      console.error('Error updating privacy settings:', error);
      Alert.alert('Error', 'An unexpected error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    if (loading) return;
    loadPrivacySettings(); // Reset to original values
    onClose();
  };

  const PrivacyItem = ({ 
    title, 
    description, 
    value, 
    onToggle,
    icon,
    iconColor = colors.primary
  }: {
    title: string;
    description: string;
    value: boolean;
    onToggle: (value: boolean) => void;
    icon: keyof typeof Ionicons.glyphMap;
    iconColor?: string;
  }) => (
    <View className="flex-row items-center justify-between py-4 border-b border-gray-200 dark:border-gray-700" style={{ borderColor: colors.border }}>
      <View className="flex-row items-center flex-1">
        <View 
          className="w-8 h-8 rounded-full items-center justify-center mr-3"
          style={{ backgroundColor: iconColor + '20' }}
        >
          <Ionicons name={icon} size={16} color={iconColor} />
        </View>
        <View className="flex-1">
          <Text className="font-medium" style={{ color: colors.textPrimary }}>
            {title}
          </Text>
          <Text className="text-sm mt-1" style={{ color: colors.textSecondary }}>
            {description}
          </Text>
        </View>
      </View>
      
      <Switch
        value={value}
        onValueChange={onToggle}
        trackColor={{ false: colors.surface, true: colors.primary }}
        thumbColor={value ? colors.textInverse : colors.textSecondary}
      />
    </View>
  );

  if (initialLoading) {
    return (
      <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
        <View style={{ 
          flex: 1, 
          backgroundColor: colors.background,
          paddingTop: insets.top 
        }}>
          <View className="flex-1 justify-center items-center">
            <ActivityIndicator size="large" color={colors.primary} />
            <Text className="mt-4" style={{ color: colors.textSecondary }}>
              Loading privacy settings...
            </Text>
          </View>
        </View>
      </Modal>
    );
  }

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
    >
      <View style={{ 
        flex: 1, 
        backgroundColor: colors.background,
        paddingTop: insets.top 
      }}>
        {/* Header */}
        <View className="flex-row items-center px-6 py-4 border-b border-gray-200 dark:border-gray-700" style={{ borderColor: colors.border }}>
          <Pressable 
            onPress={handleCancel} 
            className="mr-4 p-2 rounded-full"
            style={{ backgroundColor: colors.surface }}
          >
            <Ionicons name="close" size={24} color={colors.textPrimary} />
          </Pressable>
          <View className="flex-1">
            <Text className="text-2xl font-bold" style={{ color: colors.textPrimary }}>
              Privacy Settings
            </Text>
            <Text className="text-sm mt-1" style={{ color: colors.textSecondary }}>
              Control who can see your information
            </Text>
          </View>
          <Pressable
            onPress={handleSave}
            disabled={loading}
            className="px-6 py-2 rounded-xl"
            style={{ backgroundColor: colors.primary }}
          >
            {loading ? (
              <ActivityIndicator size="small" color="white" />
            ) : (
              <Text className="text-white font-semibold">Save</Text>
            )}
          </Pressable>
        </View>

        <ScrollView 
          className="flex-1 px-6" 
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 100 }}
        >
          {/* Sharing Preferences */}
          <Animated.View entering={FadeInUp} className="mb-6">
            <View 
              className="p-6 rounded-2xl"
              style={{ backgroundColor: colors.surface }}
            >
              <View className="flex-row items-center mb-4">
                <View 
                  className="w-10 h-10 rounded-full items-center justify-center mr-3"
                  style={{ backgroundColor: colors.primary + '20' }}
                >
                  <Ionicons name="share-social" size={20} color={colors.primary} />
                </View>
                <Text className="text-lg font-semibold" style={{ color: colors.textPrimary }}>
                  Sharing Preferences
                </Text>
              </View>
              
              <PrivacyItem
                title="Share Expenses"
                description="Allow friends to see your expenses"
                value={settings.shareExpenses}
                onToggle={(value) => setSettings(prev => ({ ...prev, shareExpenses: value }))}
                icon="receipt"
                iconColor={colors.success}
              />
              
              <PrivacyItem
                title="Share Chores"
                description="Show your chores to group members"
                value={settings.shareChores}
                onToggle={(value) => setSettings(prev => ({ ...prev, shareChores: value }))}
                icon="checkmark-circle"
                iconColor={colors.secondary}
              />
              
              <PrivacyItem
                title="Share Budgets"
                description="Display your budget information"
                value={settings.shareBudgets}
                onToggle={(value) => setSettings(prev => ({ ...prev, shareBudgets: value }))}
                icon="wallet"
                iconColor={colors.accent}
              />
            </View>
          </Animated.View>

          {/* Social Preferences */}
          <Animated.View entering={FadeInUp.delay(100)} className="mb-6">
            <View 
              className="p-6 rounded-2xl"
              style={{ backgroundColor: colors.surface }}
            >
              <View className="flex-row items-center mb-4">
                <View 
                  className="w-10 h-10 rounded-full items-center justify-center mr-3"
                  style={{ backgroundColor: colors.secondary + '20' }}
                >
                  <Ionicons name="people" size={20} color={colors.secondary} />
                </View>
                <Text className="text-lg font-semibold" style={{ color: colors.textPrimary }}>
                  Social Preferences
                </Text>
              </View>
              
              <PrivacyItem
                title="Allow Friend Requests"
                description="Let others send you friend requests"
                value={settings.allowFriendRequests}
                onToggle={(value) => setSettings(prev => ({ ...prev, allowFriendRequests: value }))}
                icon="person-add"
                iconColor={colors.success}
              />
              
              <PrivacyItem
                title="Show Online Status"
                description="Display when you're active"
                value={settings.showOnlineStatus}
                onToggle={(value) => setSettings(prev => ({ ...prev, showOnlineStatus: value }))}
                icon="radio-button-on"
                iconColor={colors.accent}
              />
              
              <PrivacyItem
                title="Show in Community Directory"
                description="Appear in community searches"
                value={settings.showInCommunityDirectory}
                onToggle={(value) => setSettings(prev => ({ ...prev, showInCommunityDirectory: value }))}
                icon="search"
                iconColor={colors.primary}
              />
              
              <PrivacyItem
                title="Search by Email/Name"
                description="Allow others to find you"
                value={settings.allowSearchByEmailName}
                onToggle={(value) => setSettings(prev => ({ ...prev, allowSearchByEmailName: value }))}
                icon="at"
                iconColor={colors.warning}
              />
            </View>
          </Animated.View>

          {/* Information */}
          <Animated.View entering={FadeInUp.delay(200)} className="mb-6">
            <View 
              className="p-4 rounded-xl"
              style={{ backgroundColor: colors.info + '10', borderWidth: 1, borderColor: colors.info + '30' }}
            >
              <View className="flex-row items-start">
                <Ionicons name="information-circle" size={20} color={colors.info} style={{ marginRight: 8, marginTop: 2 }} />
                <View className="flex-1">
                  <Text className="font-medium" style={{ color: colors.info }}>
                    Privacy Note
                  </Text>
                  <Text className="text-sm mt-1" style={{ color: colors.info }}>
                    These settings control how much information is visible to other users. You can change these at any time.
                  </Text>
                </View>
              </View>
            </View>
          </Animated.View>
        </ScrollView>
      </View>
    </Modal>
  );
} 