import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import AppIcon from './AppIcon';
import { useTheme } from '../context/ThemeContext';

interface QuickActionButtonProps {
  title: string;
  icon?: string;
  customIcon?: React.ReactNode;
  onPress: () => void;
  color: string;
}

const AnimatedTouchable = Animated.createAnimatedComponent(TouchableOpacity);

export const QuickActionButton: React.FC<QuickActionButtonProps> = ({ title, icon, customIcon, onPress, color }) => {
  const { colors } = useTheme();
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.95, { damping: 15, stiffness: 300 });
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, { damping: 15, stiffness: 300 });
  };

  // Create gradient colors from the base color
  const hexToRgba = (hex: string, alpha: number) => {
    if (hex.startsWith('#')) {
      const r = parseInt(hex.slice(1, 3), 16);
      const g = parseInt(hex.slice(3, 5), 16);
      const b = parseInt(hex.slice(5, 7), 16);
      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }
    if (hex.startsWith('rgba')) {
      return hex.replace(/[\d.]+\)$/g, `${alpha})`);
    }
    return color;
  };

  const gradientColors = [
    color,
    hexToRgba(color, 0.85),
  ];

  const styles = StyleSheet.create({
    container: {
      marginRight: 10,
    },
    button: {
      borderRadius: 14,
      overflow: 'hidden',
      shadowColor: color,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.2,
      shadowRadius: 5,
      elevation: 3,
    },
    gradient: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 14,
      paddingVertical: 10,
      minHeight: 44,
    },
    iconContainer: {
      width: 28,
      height: 28,
      borderRadius: 14,
      backgroundColor: 'rgba(255, 255, 255, 0.2)',
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 8,
      borderWidth: 1,
      borderColor: 'rgba(255, 255, 255, 0.25)',
    },
    title: {
      color: 'white',
      fontSize: 13,
      fontWeight: '600',
      flexShrink: 1,
      letterSpacing: 0.05,
    },
  });

  return (
    <AnimatedTouchable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[styles.container, animatedStyle]}
      activeOpacity={1}
      accessible={true}
      accessibilityLabel={title}
      accessibilityRole="button"
      accessibilityHint={`Tap to ${title.toLowerCase()}`}
    >
      <View style={styles.button}>
        <LinearGradient
          colors={gradientColors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.gradient}
        >
          <View style={styles.iconContainer}>
            {customIcon ? (
              React.cloneElement(customIcon as React.ReactElement, { 
                size: 18, 
                color: 'white' 
              })
            ) : (
              icon && <AppIcon name={icon as any} size={18} color="white" />
            )}
          </View>
          <Text style={styles.title}>{title}</Text>
        </LinearGradient>
      </View>
    </AnimatedTouchable>
  );
};
