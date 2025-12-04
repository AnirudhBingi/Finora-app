import React, { useState, useEffect } from 'react';
import { View, Text, Pressable, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeIn, useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { useTheme } from '../context/ThemeContext';

export interface QuickAccessItem {
  id: string;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  gradient: [string, string];
  count?: number; // Activity indicator
  hasNew?: boolean; // Red dot indicator
  onPress: () => void;
}

interface QuickAccessBarProps {
  items: QuickAccessItem[];
  style?: any;
}

export default function QuickAccessBar({ items, style }: QuickAccessBarProps) {
  const { colors } = useTheme();
  const [pressedId, setPressedId] = useState<string | null>(null);

  return (
    <Animated.View 
      entering={FadeIn.duration(500)}
      style={[
        {
          marginVertical: 16,
          paddingLeft: 16,
        },
        style
      ]}
    >
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingRight: 16, gap: 16 }}
      >
        {items.map((item, index) => {
          // Ensure a stable unique key even if an item is missing an explicit id
          const stableKey = (item && item.id) ? item.id : `${item?.label || 'item'}-${index}`;
          return (
            <QuickAccessButton
              key={stableKey}
              item={item}
              isPressed={pressedId === stableKey}
              onPressIn={() => setPressedId(stableKey)}
              onPressOut={() => setPressedId(null)}
              delay={index * 50} // Stagger animation
            />
          );
        })}
      </ScrollView>
    </Animated.View>
  );
}

interface QuickAccessButtonProps {
  item: QuickAccessItem;
  isPressed: boolean;
  onPressIn: () => void;
  onPressOut: () => void;
  delay: number;
}

function QuickAccessButton({ 
  item, 
  isPressed, 
  onPressIn, 
  onPressOut,
  delay 
}: QuickAccessButtonProps) {
  const { colors, isDark } = useTheme();

  // Adjust colors for dark mode - make them softer and more pastel
  const getAdjustedColor = (color: string) => {
    if (!isDark) return color;
    
    // Map bright colors to softer, more pastel versions for dark mode
    const darkModeColorMap: Record<string, string> = {
      '#F59E0B': '#FCD34D', // Amber -> Softer amber
      '#D97706': '#F59E0B', // Dark amber -> Medium amber
      '#8B5CF6': '#A78BFA', // Purple -> Softer purple
      '#7C3AED': '#9333EA', // Dark purple -> Medium purple
      '#F97316': '#FB923C', // Orange -> Softer orange
      '#EC4899': '#F472B6', // Pink -> Softer pink
      '#F472B6': '#FBCFE8', // Medium pink -> Light pink
      '#06B6D4': '#22D3EE', // Cyan -> Softer cyan
      '#0891B2': '#06B6D4', // Dark cyan -> Medium cyan
      '#10B981': '#34D399', // Green -> Softer green
      '#059669': '#10B981', // Dark green -> Medium green
      '#EF4444': '#F87171', // Red -> Softer red
      '#DC2626': '#EF4444', // Dark red -> Medium red
    };
    
    return darkModeColorMap[color] || color;
  };

  const adjustedColor = getAdjustedColor(item.color);
  const adjustedGradient: [string, string] = [
    getAdjustedColor(item.gradient[0]),
    getAdjustedColor(item.gradient[1])
  ];

  const animatedStyle = useAnimatedStyle(() => {
    return {
      transform: [
        {
          scale: withSpring(isPressed ? 0.9 : 1, {
            damping: 15,
            stiffness: 150,
          }),
        },
      ],
    };
  });

  return (
    <Animated.View
      entering={FadeIn.delay(delay).duration(400)}
      style={animatedStyle}
    >
      <Pressable
        onPress={item.onPress}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        style={{
          alignItems: 'center',
          width: 72, // Fixed width for consistency
        }}
      >
        {/* Icon Container with Gradient Ring */}
        <View style={{ position: 'relative', marginBottom: 8 }}>
          {/* Outer Ring (Gradient Border) */}
          <LinearGradient
            colors={adjustedGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{
              width: 64,
              height: 64,
              borderRadius: 32,
              padding: 3, // Border width
              shadowColor: adjustedColor,
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: isDark ? 0.4 : 0.2,
              shadowRadius: 4,
              elevation: 3,
            }}
          >
            {/* Inner Circle */}
            <View
              style={{
                width: '100%',
                height: '100%',
                borderRadius: 29,
                backgroundColor: colors.surface,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Ionicons name={item.icon} size={28} color={adjustedColor} />
            </View>
          </LinearGradient>

          {/* New Content Indicator (Red Dot) */}
          {item.hasNew && (
            <View
              style={{
                position: 'absolute',
                top: 2,
                right: 2,
                width: 14,
                height: 14,
                borderRadius: 7,
                backgroundColor: isDark ? '#F87171' : '#EF4444',
                borderWidth: 2,
                borderColor: colors.surface,
                shadowColor: isDark ? '#F87171' : '#EF4444',
                shadowOffset: { width: 0, height: 1 },
                shadowOpacity: isDark ? 0.6 : 0.5,
                shadowRadius: 2,
                elevation: 4,
              }}
            />
          )}

          {/* Count Badge */}
          {item.count !== undefined && item.count > 0 && (
            <View
              style={{
                position: 'absolute',
                bottom: 0,
                right: 0,
                minWidth: 20,
                height: 20,
                borderRadius: 10,
                backgroundColor: adjustedColor,
                alignItems: 'center',
                justifyContent: 'center',
                paddingHorizontal: 6,
                borderWidth: 2,
                borderColor: colors.surface,
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 1 },
                shadowOpacity: isDark ? 0.4 : 0.2,
                shadowRadius: 2,
                elevation: 3,
              }}
            >
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: '700',
                  color: isDark ? colors.background : 'white',
                }}
              >
                {item.count > 99 ? '99+' : item.count}
              </Text>
            </View>
          )}
        </View>

        {/* Label */}
        <Text
          style={{
            fontSize: 12,
            fontWeight: '600',
            color: colors.textPrimary,
            textAlign: 'center',
            lineHeight: 14,
          }}
          numberOfLines={2}
        >
          {item.label}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

// Preset configurations for common quick access items
export const QUICK_ACCESS_PRESETS = {
  leaderboard: {
    id: 'leaderboard',
    label: 'Leaderboard',
    icon: 'trophy' as keyof typeof Ionicons.glyphMap,
    color: '#F59E0B',
    gradient: ['#F59E0B', '#D97706'] as [string, string],
  },
  topUsers: {
    id: 'top-users',
    label: 'Top 10',
    icon: 'star' as keyof typeof Ionicons.glyphMap,
    color: '#8B5CF6',
    gradient: ['#8B5CF6', '#7C3AED'] as [string, string],
  },
  marketplace: {
    id: 'marketplace',
    label: 'Shop',
    icon: 'bag-handle' as keyof typeof Ionicons.glyphMap,
    color: '#F59E0B',
    gradient: ['#F59E0B', '#F97316'] as [string, string],
  },
  housing: {
    id: 'housing',
    label: 'Rooms',
    icon: 'home' as keyof typeof Ionicons.glyphMap,
    color: '#8B5CF6',
    gradient: ['#8B5CF6', '#A78BFA'] as [string, string],
  },
  roommates: {
    id: 'roommates',
    label: 'Find Roommate',
    icon: 'people' as keyof typeof Ionicons.glyphMap,
    color: '#EC4899',
    gradient: ['#EC4899', '#F472B6'] as [string, string],
  },
  events: {
    id: 'events',
    label: 'Events',
    icon: 'calendar' as keyof typeof Ionicons.glyphMap,
    color: '#06B6D4',
    gradient: ['#06B6D4', '#0891B2'] as [string, string],
  },
  verified: {
    id: 'verified',
    label: 'Verified',
    icon: 'shield-checkmark' as keyof typeof Ionicons.glyphMap,
    color: '#10B981',
    gradient: ['#10B981', '#059669'] as [string, string],
  },
  newListings: {
    id: 'new-listings',
    label: 'New Today',
    icon: 'flame' as keyof typeof Ionicons.glyphMap,
    color: '#EF4444',
    gradient: ['#EF4444', '#DC2626'] as [string, string],
  },
};

