/**
 * SuccessAnimation - Delightful success feedback
 * 
 * Shows animated checkmark with haptic feedback
 * Auto-dismisses and calls onComplete callback
 */

import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withSequence,
  withTiming,
  withDelay,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../context/ThemeContext';
import { SPACING, ICON_SIZES, FONT_SIZES, ANIMATION } from '../constants/designTokens';

interface SuccessAnimationProps {
  message: string;
  subtitle?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  iconColor?: string;
  duration?: number;
  onComplete?: () => void;
  showConfetti?: boolean;
}

export const SuccessAnimation: React.FC<SuccessAnimationProps> = ({
  message,
  subtitle,
  icon = 'checkmark-circle',
  iconColor = '#10B981',
  duration = 2500,
  onComplete,
  showConfetti = false,
}) => {
  const { colors } = useTheme();
  
  // Animation values
  const scale = useSharedValue(0);
  const opacity = useSharedValue(0);
  const messageOpacity = useSharedValue(0);
  const containerOpacity = useSharedValue(1);

  useEffect(() => {
    // Haptic feedback
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    // Icon animation - bounce in
    scale.value = withSequence(
      withSpring(1.3, { damping: 6, stiffness: 100 }),
      withSpring(1, { damping: 8, stiffness: 120 })
    );
    
    // Fade in
    opacity.value = withTiming(1, { duration: ANIMATION.normal });
    
    // Message appears after icon
    messageOpacity.value = withDelay(
      ANIMATION.fast,
      withTiming(1, { duration: ANIMATION.normal })
    );

    // Auto-dismiss
    const dismissTimeout = setTimeout(() => {
      containerOpacity.value = withTiming(0, { duration: ANIMATION.normal });
      if (onComplete) {
        setTimeout(onComplete, ANIMATION.normal);
      }
    }, duration);

    return () => clearTimeout(dismissTimeout);
  }, []);

  const iconAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  const messageAnimatedStyle = useAnimatedStyle(() => ({
    opacity: messageOpacity.value,
  }));

  const containerAnimatedStyle = useAnimatedStyle(() => ({
    opacity: containerOpacity.value,
  }));

  return (
    <Animated.View style={[styles.overlay, containerAnimatedStyle]}>
      <View style={[styles.container, { backgroundColor: colors.surface }]}>
        {/* Animated Icon */}
        <Animated.View style={[styles.iconContainer, iconAnimatedStyle]}>
          <View style={[styles.iconBackground, { backgroundColor: iconColor + '20' }]}>
            <Ionicons name={icon} size={ICON_SIZES['2xl']} color={iconColor} />
          </View>
        </Animated.View>

        {/* Message */}
        <Animated.View style={messageAnimatedStyle}>
          <Text style={[styles.message, { color: colors.textPrimary }]}>
            {message}
          </Text>
          {subtitle && (
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              {subtitle}
            </Text>
          )}
        </Animated.View>

        {/* Confetti (if enabled) */}
        {showConfetti && <ConfettiOverlay />}
      </View>
    </Animated.View>
  );
};

/**
 * Confetti Overlay - Lightweight celebration animation
 */
const ConfettiOverlay: React.FC = () => {
  const confettiColors = ['#60A5FA', '#10B981', '#F59E0B', '#EC4899', '#8B5CF6'];
  
  // Create 15 confetti pieces
  const confettiPieces = Array.from({ length: 15 }, (_, i) => {
    const translateY = useSharedValue(-50);
    const translateX = useSharedValue((Math.random() - 0.5) * 200);
    const rotate = useSharedValue(0);
    const opacity = useSharedValue(1);

    useEffect(() => {
      // Animate down with rotation
      translateY.value = withTiming(400, { duration: 1200 + Math.random() * 400 });
      rotate.value = withTiming(720 + Math.random() * 360, { duration: 1200 + Math.random() * 400 });
      opacity.value = withDelay(
        800,
        withTiming(0, { duration: 400 })
      );
    }, []);

    const animatedStyle = useAnimatedStyle(() => ({
      transform: [
        { translateY: translateY.value },
        { translateX: translateX.value },
        { rotate: `${rotate.value}deg` },
      ],
      opacity: opacity.value,
    }));

    return (
      <Animated.View
        key={i}
        style={[
          styles.confettiPiece,
          {
            backgroundColor: confettiColors[i % confettiColors.length],
            left: `${50 + (Math.random() - 0.5) * 60}%`,
          },
          animatedStyle,
        ]}
      />
    );
  });

  return (
    <View style={styles.confettiContainer} pointerEvents="none">
      {confettiPieces}
    </View>
  );
};

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 999,
  },
  container: {
    borderRadius: 24,
    padding: SPACING['2xl'],
    alignItems: 'center',
    maxWidth: 320,
    marginHorizontal: SPACING.xl,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 10,
  },
  iconContainer: {
    marginBottom: SPACING.xl,
  },
  iconBackground: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  message: {
    fontSize: FONT_SIZES.xl,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: SPACING.sm,
  },
  subtitle: {
    fontSize: FONT_SIZES.md,
    textAlign: 'center',
    lineHeight: 20,
  },
  confettiContainer: {
    ...StyleSheet.absoluteFillObject,
  },
  confettiPiece: {
    position: 'absolute',
    width: 8,
    height: 8,
    borderRadius: 4,
    top: -50,
  },
});

/**
 * Quick success toast - less intrusive than full modal
 */
export const SuccessToast: React.FC<{
  message: string;
  icon?: keyof typeof Ionicons.glyphMap;
  duration?: number;
  onComplete?: () => void;
}> = ({ message, icon = 'checkmark-circle', duration = 2000, onComplete }) => {
  const { colors } = useTheme();
  const translateY = useSharedValue(-100);
  const opacity = useSharedValue(0);

  useEffect(() => {
    // Haptic feedback
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    // Slide in from top
    translateY.value = withSpring(0, { damping: 15, stiffness: 120 });
    opacity.value = withTiming(1, { duration: ANIMATION.fast });

    // Auto-dismiss
    const timeout = setTimeout(() => {
      translateY.value = withTiming(-100, { duration: ANIMATION.normal });
      opacity.value = withTiming(0, { duration: ANIMATION.normal });
      if (onComplete) {
        setTimeout(onComplete, ANIMATION.normal);
      }
    }, duration);

    return () => clearTimeout(timeout);
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
    opacity: opacity.value,
  }));

  return (
    <Animated.View style={[toastStyles.toastContainer, animatedStyle]}>
      <View style={[toastStyles.toast, { backgroundColor: colors.success }]}>
        <Ionicons name={icon} size={ICON_SIZES.md} color="white" />
        <Text style={toastStyles.toastText}>{message}</Text>
      </View>
    </Animated.View>
  );
};

const toastStyles = StyleSheet.create({
  toastContainer: {
    position: 'absolute',
    top: 60,
    left: SPACING.lg,
    right: SPACING.lg,
    zIndex: 999,
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  toastText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: 'white',
    marginLeft: SPACING.md,
    flex: 1,
  },
});

/**
 * Pre-configured success animations for common actions
 */

export const SplitCreatedSuccess: React.FC<{ onComplete?: () => void }> = ({ onComplete }) => (
  <SuccessAnimation
    message="Bill split successfully!"
    subtitle="Notifications sent to all participants"
    icon="checkmark-circle"
    showConfetti={true}
    onComplete={onComplete}
  />
);

/**
 * Task/Chore Success Animations
 */
export const TaskCreatedSuccess: React.FC<{ onComplete?: () => void }> = ({ onComplete }) => (
  <SuccessAnimation
    message="Task created successfully!"
    subtitle="Your task has been added and assigned"
    icon="checkmark-circle"
    iconColor="#10B981"
    showConfetti={true}
    onComplete={onComplete}
  />
);

export const TaskUpdatedSuccess: React.FC<{ onComplete?: () => void }> = ({ onComplete }) => (
  <SuccessToast
    message="Task updated successfully!"
    icon="checkmark-circle"
    onComplete={onComplete}
  />
);

export const SettlementSuccess: React.FC<{ 
  amount: number; 
  personName: string;
  timeSaved?: number;
  onComplete?: () => void;
}> = ({ amount, personName, timeSaved, onComplete }) => (
  <SuccessAnimation
    message="Settlement recorded!"
    subtitle={timeSaved 
      ? `$${amount.toFixed(2)} with ${personName} • Saved ~${timeSaved}s ⚡` 
      : `$${amount.toFixed(2)} with ${personName}`
    }
    icon="checkmark-circle"
    onComplete={onComplete}
  />
);

export const QuickSettleSuccess: React.FC<{ onComplete?: () => void }> = ({ onComplete }) => (
  <SuccessToast
    message="⚡ Quick settled in 1 tap!"
    icon="flash"
    onComplete={onComplete}
  />
);

/**
 * Personal Finance Success Animations
 */
export const PersonalFinanceSuccess: React.FC<{ 
  type: 'income' | 'expense';
  amount: number;
  onComplete?: () => void;
}> = ({ type, amount, onComplete }) => (
  <SuccessAnimation
    message={`${type === 'income' ? 'Income' : 'Expense'} recorded!`}
    subtitle={`$${amount.toFixed(2)} ${type === 'income' ? 'added to' : 'deducted from'} your balance`}
    icon={type === 'income' ? 'trending-up' : 'trending-down'}
    iconColor={type === 'income' ? '#10B981' : '#EF4444'}
    showConfetti={true}
    onComplete={onComplete}
  />
);

export const PersonalFinanceUpdatedSuccess: React.FC<{ onComplete?: () => void }> = ({ onComplete }) => (
  <SuccessToast
    message="Transaction updated successfully!"
    icon="checkmark-circle"
    onComplete={onComplete}
  />
);

/**
 * Budget Success Animations
 */
export const BudgetCreatedSuccess: React.FC<{ 
  amount: number;
  period: 'daily' | 'weekly' | 'monthly';
  category: string;
  onComplete?: () => void;
}> = ({ amount, period, category, onComplete }) => {
  const periodLabel = period === 'daily' ? 'Daily' : period === 'weekly' ? 'Weekly' : 'Monthly';
  
  return (
    <SuccessAnimation
      message="Budget Created!"
      subtitle={`$${amount.toFixed(2)} ${periodLabel} budget for ${category}`}
      icon="shield-checkmark"
      iconColor="#8B5CF6"
      showConfetti={true}
      onComplete={onComplete}
    />
  );
};

export const BudgetUpdatedSuccess: React.FC<{ onComplete?: () => void }> = ({ onComplete }) => (
  <SuccessToast
    message="Budget updated successfully!"
    icon="checkmark-circle"
    onComplete={onComplete}
  />
);

/**
 * Goal Success Animations
 */
export const GoalCreatedSuccess: React.FC<{ 
  title: string;
  targetAmount: number;
  months: number;
  onComplete?: () => void;
}> = ({ title, targetAmount, months, onComplete }) => (
  <SuccessAnimation
    message="Goal Created!"
    subtitle={`${title} - $${targetAmount.toFixed(2)} in ${months} months`}
    icon="flag"
    iconColor="#10B981"
    showConfetti={true}
    onComplete={onComplete}
  />
);

export const GoalUpdatedSuccess: React.FC<{ onComplete?: () => void }> = ({ onComplete }) => (
  <SuccessToast
    message="Goal updated successfully!"
    icon="checkmark-circle"
    onComplete={onComplete}
  />
);

