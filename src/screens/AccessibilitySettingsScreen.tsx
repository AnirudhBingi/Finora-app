import React, { useState } from 'react';
import { View, Text, Pressable, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useUserStore } from '../state/useUserStore';
import Animated, { FadeInUp } from 'react-native-reanimated';

export default function AccessibilitySettingsScreen() {
  const { colors, isDark } = useTheme();
  const { settings, setSettings } = useUserStore();
  const insets = useSafeAreaInsets();
  
  const a11y = settings.accessibility || { 
    fontScale: 'medium', 
    reduceMotion: false, 
    highContrast: false, 
    haptics: true 
  };

  function toggle(key: keyof typeof a11y) {
    setSettings({ accessibility: { ...a11y, [key]: !a11y[key] } as any });
  }

  const AccessibilitySection = ({ 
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

  const AccessibilityItem = ({ 
    title, 
    description, 
    value, 
    onToggle,
    type = 'toggle',
    icon,
    iconColor = colors.primary
  }: {
    title: string;
    description?: string;
    value?: boolean;
    onToggle?: (value: boolean) => void;
    type?: 'toggle' | 'button';
    icon?: keyof typeof Ionicons.glyphMap;
    iconColor?: string;
  }) => (
    <View className="flex-row items-center justify-between py-3 border-b border-gray-200 dark:border-gray-700" style={{ borderColor: colors.border }}>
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
    </View>
  );

  const FontSizeSelector = () => (
    <View className="mb-4">
      <Text className="text-sm font-medium mb-3" style={{ color: colors.textSecondary }}>
        Text Size
      </Text>
      <View className="flex-row gap-3">
        {(['small', 'medium', 'large'] as const).map(size => (
          <Pressable 
            key={size} 
            onPress={() => setSettings({ accessibility: { ...a11y, fontScale: size } })}
            className="flex-1 py-3 px-4 rounded-xl items-center"
            style={{ 
              backgroundColor: a11y.fontScale === size ? colors.primary : colors.surface,
              borderWidth: 1,
              borderColor: a11y.fontScale === size ? colors.primary : colors.border
            }}
          >
            <Text 
              className="font-semibold"
              style={{ 
                color: a11y.fontScale === size ? colors.textInverse : colors.textPrimary,
                fontSize: size === 'small' ? 14 : size === 'medium' ? 16 : 18
              }}
            >
              {size.charAt(0).toUpperCase() + size.slice(1)}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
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
            Accessibility
          </Text>
          <Text className="text-sm mt-1" style={{ color: colors.textSecondary }}>
            Adjust visual and interaction preferences
          </Text>
        </View>
      </View>

      <ScrollView 
        className="flex-1 px-6" 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 100 }}
      >
        {/* Display Settings */}
        <AccessibilitySection
          title="Display"
          icon="eye"
          color={colors.primary}
        >
          <FontSizeSelector />
          
          <AccessibilityItem
            title="High Contrast"
            description="Increase contrast for better visibility"
            value={a11y.highContrast}
            onToggle={(value) => toggle('highContrast')}
            type="toggle"
            icon="contrast"
            iconColor={colors.primary}
          />
          
          <AccessibilityItem
            title="Dark Mode"
            description="Use dark theme for better readability"
            value={settings.theme === 'dark'}
            onToggle={(value) => setSettings({ theme: value ? 'dark' : 'light' })}
            type="toggle"
            icon="moon"
            iconColor={colors.primary}
          />
        </AccessibilitySection>

        {/* Interaction Settings */}
        <AccessibilitySection
          title="Interaction"
          icon="hand-left"
          color={colors.secondary}
        >
          <AccessibilityItem
            title="Reduce Motion"
            description="Minimize animations and transitions"
            value={a11y.reduceMotion}
            onToggle={(value) => toggle('reduceMotion')}
            type="toggle"
            icon="pause-circle"
            iconColor={colors.secondary}
          />
          
          <AccessibilityItem
            title="Haptic Feedback"
            description="Provide tactile feedback for interactions"
            value={a11y.haptics}
            onToggle={(value) => toggle('haptics')}
            type="toggle"
            icon="phone-portrait"
            iconColor={colors.secondary}
          />
          
          <AccessibilityItem
            title="Sound Effects"
            description="Play sounds for important actions"
            value={true}
            onToggle={() => {}}
            type="toggle"
            icon="volume-high"
            iconColor={colors.secondary}
          />
        </AccessibilitySection>

        {/* Reading & Navigation */}
        <AccessibilitySection
          title="Reading & Navigation"
          icon="book"
          color={colors.success}
        >
          <AccessibilityItem
            title="Screen Reader Support"
            description="Optimize for screen readers"
            value={true}
            onToggle={() => {}}
            type="toggle"
            icon="accessibility"
            iconColor={colors.success}
          />
          
          <AccessibilityItem
            title="Large Touch Targets"
            description="Increase size of interactive elements"
            value={false}
            onToggle={() => {}}
            type="toggle"
            icon="hand-left"
            iconColor={colors.success}
          />
          
          <AccessibilityItem
            title="Auto-Play Prevention"
            description="Prevent automatic media playback"
            value={true}
            onToggle={() => {}}
            type="toggle"
            icon="play-circle"
            iconColor={colors.success}
          />
        </AccessibilitySection>

        {/* Color & Vision */}
        <AccessibilitySection
          title="Color & Vision"
          icon="color-palette"
          color={colors.accent}
        >
          <AccessibilityItem
            title="Color Blind Support"
            description="Optimize colors for color vision deficiency"
            value={false}
            onToggle={() => {}}
            type="toggle"
            icon="eye-outline"
            iconColor={colors.accent}
          />
          
          <AccessibilityItem
            title="Custom Color Themes"
            description="Choose your preferred color scheme"
            value={false}
            onToggle={() => {}}
            type="toggle"
            icon="brush"
            iconColor={colors.accent}
          />
        </AccessibilitySection>
      </ScrollView>
    </View>
  );
}


