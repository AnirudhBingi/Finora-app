import React from 'react';
import { View, Text, Pressable, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useUserStore } from '../state/useUserStore';
import { cn } from '../utils/cn';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown } from 'react-native-reanimated';

interface TopBarProps {
  variant?: 'home' | 'screen' | 'modal';
  title?: string;
  subtitle?: string;
  showBack?: boolean;
  showSettings?: boolean;
  showProfile?: boolean;
  rightIcon?: keyof typeof Ionicons.glyphMap;
  onRightPress?: () => void;
  backgroundColor?: string;
  textColor?: string;
  gradient?: boolean;
}

export default function TopBar({
  variant = 'screen',
  title,
  subtitle,
  showBack = false,
  showSettings = true,
  showProfile = true,
  rightIcon,
  onRightPress,
  backgroundColor,
  textColor,
  gradient = false
}: TopBarProps) {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const { currentUser, settings } = useUserStore();
  const isDark = settings.theme === 'dark';

  // Default colors based on theme
  const defaultBgColor = isDark ? '#1F2937' : '#FFFFFF';
  const defaultTextColor = isDark ? '#FFFFFF' : '#111827';
  const defaultSubtextColor = isDark ? '#9CA3AF' : '#6B7280';

  const bgColor = backgroundColor || defaultBgColor;
  const mainTextColor = textColor || defaultTextColor;

  // Determine content based on variant
  const renderContent = () => {
    switch (variant) {
      case 'home':
        return (
          <View className="flex-1 justify-center">
            <Text 
              className="text-2xl font-bold"
              style={{ color: mainTextColor }}
            >
              Welcome, {currentUser?.name?.split(' ')[0] || 'User'}
            </Text>
            <Text 
              className="text-sm mt-1 opacity-70"
              style={{ color: mainTextColor }}
            >
              {subtitle || 'Manage your expenses effortlessly'}
            </Text>
          </View>
        );
      
      case 'screen':
        return (
          <View className="flex-1 justify-center">
            {title && (
              <Text 
                className="text-xl font-bold"
                style={{ color: mainTextColor }}
              >
                {title}
              </Text>
            )}
            {subtitle && (
              <Text 
                className="text-sm mt-1"
                style={{ color: defaultSubtextColor }}
              >
                {subtitle}
              </Text>
            )}
          </View>
        );
      
      case 'modal':
        return (
          <View className="flex-1 justify-center items-center">
            {title && (
              <Text 
                className="text-lg font-semibold"
                style={{ color: mainTextColor }}
              >
                {title}
              </Text>
            )}
          </View>
        );
    }
  };

  // Render profile picture or fallback to initials
  const renderProfilePicture = () => {
    const profilePicture = currentUser?.profilePicture || currentUser?.avatar;
    
    if (profilePicture) {
      return (
        <Image 
          source={{ uri: profilePicture }}
          className="w-12 h-12 rounded-full"
          style={{ borderWidth: 2, borderColor: 'rgba(255,255,255,0.2)' }}
        />
      );
    } else {
      return (
        <View 
          className="w-12 h-12 rounded-full items-center justify-center"
          style={{ backgroundColor: '#3B82F6' }}
        >
          <Text className="text-white text-xl font-bold">
            {currentUser?.name?.charAt(0).toUpperCase() || 'U'}
          </Text>
        </View>
      );
    }
  };

  const TopBarContent = (
    <Animated.View 
      entering={FadeInDown}
      className="flex-row items-center px-6 py-4"
      style={{ 
        paddingTop: insets.top + 16,
        minHeight: insets.top + 80,
        backgroundColor: gradient ? 'transparent' : bgColor,
        borderBottomWidth: variant === 'modal' ? 0 : 1,
        borderBottomColor: isDark ? '#374151' : '#E5E7EB'
      }}
    >
      {/* Left Section */}
      <View className="flex-row items-center">
        {showBack && (
          <Pressable
            onPress={() => navigation.goBack()}
            className="w-10 h-10 rounded-full items-center justify-center mr-3"
            style={{ backgroundColor: isDark ? '#374151' : '#F3F4F6' }}
          >
            <Ionicons name="arrow-back" size={20} color={mainTextColor} />
          </Pressable>
        )}
        
        {showProfile && variant === 'home' && (
          <Pressable
            onPress={() => navigation.navigate('UserProfile' as any)}
            className="mr-4"
          >
            {renderProfilePicture()}
          </Pressable>
        )}
      </View>

      {/* Center Content */}
      {renderContent()}

      {/* Right Section */}
      <View className="flex-row items-center">
        {rightIcon && onRightPress && (
          <Pressable
            onPress={onRightPress}
            className="w-10 h-10 rounded-full items-center justify-center mr-2"
            style={{ backgroundColor: isDark ? '#374151' : '#F3F4F6' }}
          >
            <Ionicons name={rightIcon} size={20} color={mainTextColor} />
          </Pressable>
        )}
        
        {variant === 'home' && (
          <Pressable
            onPress={() => (navigation as any).navigate('NotificationCenter')}
            className="w-10 h-10 rounded-full items-center justify-center mr-2 relative"
            style={{ backgroundColor: isDark ? '#374151' : '#F3F4F6' }}
          >
            <Ionicons name="notifications-outline" size={20} color={mainTextColor} />
            {/* Notification badge - in real app this would come from notification service */}
            <View className="absolute -top-1 -right-1 w-5 h-5 rounded-full items-center justify-center" style={{ backgroundColor: '#EF4444' }}>
              <Text className="text-xs font-bold text-white">3</Text>
            </View>
          </Pressable>
        )}
        
        {showSettings && (
          <Pressable
            onPress={() => navigation.navigate('Settings' as any)}
            className="w-10 h-10 rounded-full items-center justify-center"
            style={{ backgroundColor: isDark ? '#374151' : '#F3F4F6' }}
          >
            <Ionicons name="settings-outline" size={20} color={mainTextColor} />
          </Pressable>
        )}
      </View>
    </Animated.View>
  );

  if (gradient) {
    return (
      <LinearGradient
        colors={isDark ? ['#1F2937', '#111827'] : ['#EBF5FF', '#FFFFFF']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        {TopBarContent}
      </LinearGradient>
    );
  }

  return TopBarContent;
}

// Specialized TopBar variants for common use cases
export const HomeTopBar = (props: Partial<TopBarProps>) => (
  <TopBar 
    {...props} 
    variant="home" 
    gradient={true}
    showProfile={true}
    showSettings={true}
  />
);

export const ScreenTopBar = (props: Partial<TopBarProps>) => (
  <TopBar 
    {...props} 
    variant="screen"
    showBack={true}
    showSettings={true}
  />
);

export const ModalTopBar = (props: Partial<TopBarProps>) => (
  <TopBar 
    {...props} 
    variant="modal"
    showBack={false}
    showSettings={false}
    rightIcon="close"
    onRightPress={() => {
      // Navigation will be handled by the parent component
    }}
  />
);