import React, { useState } from 'react';
import { View, Text, Pressable, Alert, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import Animated, { FadeInUp } from 'react-native-reanimated';

export default function SecuritySettingsScreen() {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const [twoFA, setTwoFA] = useState(true);
  const [biometricAuth, setBiometricAuth] = useState(false);
  const [loginNotifications, setLoginNotifications] = useState(true);
  
  const sessions = [
    { 
      id: 'this', 
      device: 'This device', 
      lastActive: 'Just now',
      icon: 'phone-portrait' as keyof typeof Ionicons.glyphMap,
      isCurrent: true
    }, 
    { 
      id: 'other', 
      device: 'Pixel 7', 
      lastActive: '2 days ago',
      icon: 'phone-portrait' as keyof typeof Ionicons.glyphMap,
      isCurrent: false
    }
  ];

  const SecuritySection = ({ 
    title, 
    icon, 
    children, 
    color = colors.primary 
  }: {
    title: string;
    icon: keyof typeof Ionicons.glyphMap;
    children: React.ReactNode;
    color?: string;
  }) => (
    <Animated.View 
      entering={FadeInUp}
      className="mb-4"
      style={{ backgroundColor: colors.surface, borderRadius: 16 }}
    >
      <View className="p-4 flex-row items-center">
        <View 
          className="w-10 h-10 rounded-full items-center justify-center mr-3"
          style={{ backgroundColor: color + '20' }}
        >
          <Ionicons name={icon} size={20} color={color} />
        </View>
        <Text className="text-lg font-semibold" style={{ color: colors.textPrimary }}>
          {title}
        </Text>
      </View>
      
      <View className="px-4 pb-4">
        {children}
      </View>
    </Animated.View>
  );

  const SecurityItem = ({ 
    title, 
    description, 
    value, 
    onToggle,
    onPress,
    type = 'toggle',
    icon,
    iconColor = colors.primary
  }: {
    title: string;
    description?: string;
    value?: boolean;
    onToggle?: (value: boolean) => void;
    onPress?: () => void;
    type?: 'toggle' | 'button';
    icon?: keyof typeof Ionicons.glyphMap;
    iconColor?: string;
  }) => (
    <Pressable
      onPress={onPress || (onToggle ? () => onToggle(!value) : undefined)}
      className="flex-row items-center justify-between py-3 border-b border-gray-200 dark:border-gray-700"
      style={{ borderColor: colors.border }}
    >
      <View className="flex-row items-center flex-1">
        {icon && (
          <View 
            className="w-8 h-8 rounded-full items-center justify-center mr-3"
            style={{ backgroundColor: iconColor + '20' }}
          >
            <Ionicons name={icon} size={16} color={iconColor} />
          </View>
        )}
        <View className="flex-1">
          <Text className="font-medium" style={{ color: colors.textPrimary }}>
            {title}
          </Text>
          {description && (
            <Text className="text-sm mt-1" style={{ color: colors.textSecondary }}>
              {description}
            </Text>
          )}
        </View>
      </View>
      
      {type === 'toggle' && onToggle && (
        <View 
          className="w-12 h-6 rounded-full items-center justify-center"
          style={{ 
            backgroundColor: value ? colors.primary : colors.border,
            paddingHorizontal: 2
          }}
        >
          <View 
            className="w-5 h-5 rounded-full"
            style={{ 
              backgroundColor: 'white',
              transform: [{ translateX: value ? 14 : 0 }]
            }}
          />
        </View>
      )}
      
      {type === 'button' && (
        <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
      )}
    </Pressable>
  );

  return (
    <View style={{ 
      flex: 1, 
      backgroundColor: colors.background,
      paddingTop: insets.top 
    }}>
      {/* Header */}
      <View className="flex-row items-center px-6 py-4">
        <Pressable 
          onPress={() => {/* navigation.goBack() */}} 
          className="mr-4 p-2 rounded-full"
          style={{ backgroundColor: colors.surface }}
        >
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </Pressable>
        <View className="flex-1">
          <Text className="text-2xl font-bold" style={{ color: colors.textPrimary }}>
            Security
          </Text>
          <Text className="text-sm mt-1" style={{ color: colors.textSecondary }}>
            Protect your account and data
          </Text>
        </View>
      </View>

      <ScrollView 
        className="flex-1 px-6" 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 100 }}
      >
        {/* Authentication */}
        <SecuritySection
          title="Authentication"
          icon="shield-checkmark"
          color={colors.success}
        >
          <SecurityItem
            title="Two-Factor Authentication"
            description="Add an extra layer of security to your account"
            value={twoFA}
            onToggle={setTwoFA}
            type="toggle"
            icon="key"
            iconColor={colors.success}
          />
          
          <SecurityItem
            title="Biometric Authentication"
            description="Use fingerprint or face ID to sign in"
            value={biometricAuth}
            onToggle={setBiometricAuth}
            type="toggle"
            icon="finger-print"
            iconColor={colors.success}
          />
          
          <SecurityItem
            title="Login Notifications"
            description="Get notified of new sign-ins to your account"
            value={loginNotifications}
            onToggle={setLoginNotifications}
            type="toggle"
            icon="notifications"
            iconColor={colors.success}
          />
        </SecuritySection>

        {/* Active Sessions */}
        <SecuritySection
          title="Active Sessions"
          icon="phone-portrait"
          color={colors.secondary}
        >
          {sessions.map((session, index) => (
            <View key={session.id} className="flex-row items-center justify-between py-3 border-b border-gray-200 dark:border-gray-700" style={{ borderColor: colors.border }}>
              <View className="flex-row items-center flex-1">
                <View 
                  className="w-8 h-8 rounded-full items-center justify-center mr-3"
                  style={{ backgroundColor: colors.secondary + '20' }}
                >
                  <Ionicons name={session.icon} size={16} color={colors.secondary} />
                </View>
                <View className="flex-1">
                  <Text className="font-medium" style={{ color: colors.textPrimary }}>
                    {session.device}
                    {session.isCurrent && (
                      <Text className="text-xs ml-2 px-2 py-1 rounded-full" style={{ backgroundColor: colors.primary + '20', color: colors.primary }}>
                        Current
                      </Text>
                    )}
                  </Text>
                  <Text className="text-sm mt-1" style={{ color: colors.textSecondary }}>
                    Last active: {session.lastActive}
                  </Text>
                </View>
              </View>
              
              {!session.isCurrent && (
                <Pressable
                  onPress={() => Alert.alert(
                    'Sign out session', 
                    `Are you sure you want to sign out from ${session.device}?`,
                    [
                      { text: 'Cancel', style: 'cancel' },
                      { 
                        text: 'Sign out', 
                        style: 'destructive',
                        onPress: () => Alert.alert('Success', `Signed out from ${session.device}`)
                      }
                    ]
                  )}
                  className="px-3 py-1 rounded-full"
                  style={{ backgroundColor: colors.error + '20' }}
                >
                  <Text className="text-xs font-medium" style={{ color: colors.error }}>
                    Sign out
                  </Text>
                </Pressable>
              )}
            </View>
          ))}
        </SecuritySection>

        {/* Security Options */}
        <SecuritySection
          title="Security Options"
          icon="settings"
          color={colors.accent}
        >
          <SecurityItem
            title="Change Password"
            description="Update your account password"
            type="button"
            icon="key-outline"
            iconColor={colors.accent}
          />
          
          <SecurityItem
            title="Security Questions"
            description="Set up security questions for account recovery"
            type="button"
            icon="help-circle-outline"
            iconColor={colors.accent}
          />
          
          <SecurityItem
            title="Trusted Devices"
            description="Manage devices that can access your account"
            type="button"
            icon="phone-portrait-outline"
            iconColor={colors.accent}
          />
        </SecuritySection>
      </ScrollView>
    </View>
  );
}


