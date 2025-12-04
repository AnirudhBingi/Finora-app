import React, { useState, useEffect, useRef } from 'react';
import { View, Text, Pressable, Animated as RNAnimated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeInDown, FadeOutUp, SlideInRight, SlideOutLeft } from 'react-native-reanimated';
import { useTheme } from '../context/ThemeContext';
import { adjustColorForDarkMode } from '../utils/darkModeColors';

export interface ActivityEvent {
  id: string;
  type: 'listing' | 'achievement' | 'match' | 'milestone';
  userName: string;
  userId: string;
  message: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  timestamp: Date;
  onPress?: () => void;
}

interface RealTimeActivityTickerProps {
  events: ActivityEvent[];
  autoRotate?: boolean;
  rotateInterval?: number; // milliseconds
  maxVisible?: number;
}

export default function RealTimeActivityTicker({
  events,
  autoRotate = true,
  rotateInterval = 5000,
  maxVisible = 1,
}: RealTimeActivityTickerProps) {
  const { colors, isDark } = useTheme();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (!autoRotate || isPaused || events.length === 0) return;

    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % events.length);
    }, rotateInterval);

    return () => clearInterval(timer);
  }, [autoRotate, isPaused, events.length, rotateInterval]);

  if (events.length === 0) return null;

  const currentEvent = events[currentIndex % events.length];
  const adjustedColor = adjustColorForDarkMode(currentEvent.color, { isDark });

  return (
    <Animated.View
      entering={FadeInDown}
      style={{
        marginHorizontal: 16,
        marginVertical: 12,
      }}
    >
      <Pressable
        onPress={() => {
          setIsPaused(!isPaused);
          currentEvent.onPress?.();
        }}
        onLongPress={() => setIsPaused(!isPaused)}
        style={{
          backgroundColor: colors.surface,
          borderRadius: 12,
          padding: 12,
          flexDirection: 'row',
          alignItems: 'center',
          borderWidth: 1,
          borderColor: adjustColorForDarkMode(currentEvent.color, { isDark, opacity: '40' }),
          shadowColor: adjustedColor,
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.1,
          shadowRadius: 4,
          elevation: 3,
        }}
      >
        {/* Icon with Pulse */}
        <View style={{
          width: 36,
          height: 36,
          borderRadius: 18,
          backgroundColor: adjustColorForDarkMode(currentEvent.color, { isDark, opacity: '20' }),
          alignItems: 'center',
          justifyContent: 'center',
          marginRight: 12,
        }}>
          <Ionicons name={currentEvent.icon} size={18} color={adjustedColor} />
        </View>

        {/* Message */}
        <View style={{ flex: 1 }}>
          <Text style={{
            fontSize: 13,
            color: colors.textPrimary,
            lineHeight: 18,
          }}>
            {currentEvent.message}
          </Text>
          <Text style={{
            fontSize: 11,
            color: colors.textSecondary,
            marginTop: 2,
          }}>
            {getTimeAgo(currentEvent.timestamp)}
          </Text>
        </View>

        {/* Controls */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          {/* Page Indicator */}
          {events.length > 1 && (
            <View style={{ flexDirection: 'row', gap: 4 }}>
              {events.slice(0, Math.min(3, events.length)).map((_, index) => (
                <View
                  key={index}
                  style={{
                    width: 6,
                    height: 6,
                    borderRadius: 3,
                    backgroundColor: index === currentIndex % events.length 
                      ? currentEvent.color 
                      : colors.textTertiary,
                  }}
                />
              ))}
              {events.length > 3 && (
                <Text style={{ fontSize: 10, color: colors.textSecondary }}>
                  +{events.length - 3}
                </Text>
              )}
            </View>
          )}

          {/* Pause/Play */}
          {autoRotate && (
            <Ionicons 
              name={isPaused ? 'play' : 'pause'} 
              size={14} 
              color={colors.textTertiary} 
            />
          )}

          <Ionicons name="chevron-forward" size={16} color={colors.textSecondary} />
        </View>
      </Pressable>
    </Animated.View>
  );
}

// Helper function for time ago
function getTimeAgo(timestamp: Date): string {
  const now = new Date();
  const diff = now.getTime() - new Date(timestamp).getTime();
  
  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (seconds < 60) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;
  return new Date(timestamp).toLocaleDateString();
}

// Utility to generate mock activity events (for demo/development)
export function generateMockActivityEvents(): ActivityEvent[] {
  return [
    {
      id: '1',
      type: 'listing',
      userName: 'John Doe',
      userId: 'user1',
      message: 'John just listed iPhone 13 in Andheri',
      icon: 'bag-add',
      color: '#F59E0B', // Will be adjusted in component
      timestamp: new Date(Date.now() - 300000), // 5 min ago
    },
    {
      id: '2',
      type: 'achievement',
      userName: 'Sarah',
      userId: 'user2',
      message: 'Sarah achieved "Trusted Seller" badge! 🎉',
      icon: 'trophy',
      color: '#10B981', // Will be adjusted in component
      timestamp: new Date(Date.now() - 600000), // 10 min ago
    },
    {
      id: '3',
      type: 'match',
      userName: 'You',
      userId: 'current',
      message: 'New roommate match: 92% compatible with Priya',
      icon: 'people',
      color: '#EC4899', // Will be adjusted in component
      timestamp: new Date(Date.now() - 1200000), // 20 min ago
    },
    {
      id: '4',
      type: 'milestone',
      userName: 'Priya',
      userId: 'user3',
      message: 'Priya completed 100th chore - Now #8 on leaderboard!',
      icon: 'trending-up',
      color: '#8B5CF6', // Will be adjusted in component
      timestamp: new Date(Date.now() - 1800000), // 30 min ago
    },
    {
      id: '5',
      type: 'listing',
      userName: 'Rahul',
      userId: 'user4',
      message: 'Rahul posted a room in Bandra - ₹15,000/mo',
      icon: 'home',
      color: '#06B6D4', // Will be adjusted in component
      timestamp: new Date(Date.now() - 3600000), // 1 hour ago
    },
  ];
}

