import React, { useEffect } from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import AppIcon from './AppIcon';
import { useTheme } from '../context/ThemeContext';

const { width, height } = Dimensions.get('window');

interface SplashScreenProps {
  onFinish: () => void;
  duration?: number;
}

export default function SplashScreen({ onFinish, duration = 2000 }: SplashScreenProps) {
  const { colors, isDark } = useTheme();

  useEffect(() => {
    const timer = setTimeout(() => {
      onFinish();
    }, duration);

    return () => clearTimeout(timer);
  }, [onFinish, duration]);

  return (
    <Animated.View 
      entering={FadeIn.duration(300)}
      exiting={FadeOut.duration(300)}
      style={styles.container}
    >
      <LinearGradient
        colors={isDark ? ['#1F2937', '#111827'] : ['#F3F4F6', '#E5E7EB']}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.content}>
        <Animated.View
          entering={FadeIn.delay(200).duration(600)}
          style={styles.logoContainer}
        >
          <AppIcon 
            customName="billchop" 
            size={120} 
            color={isDark ? '#6366F1' : '#4F46E5'} 
          />
        </Animated.View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width,
    height,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});

