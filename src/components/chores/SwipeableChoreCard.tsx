import React, { useRef, useState } from 'react';
import { View, Text, Pressable, Animated as RNAnimated, PanResponder, StyleSheet } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import AppIcon from '../AppIcon';
import * as Haptics from 'expo-haptics';

interface SwipeableChoreCardProps {
  children: React.ReactNode;
  onSwipeComplete?: () => void;
  onLongPress?: () => void;
  showCompleteAction?: boolean;
}

export default function SwipeableChoreCard({
  children,
  onSwipeComplete,
  onLongPress,
  showCompleteAction = true,
}: SwipeableChoreCardProps) {
  const { colors } = useTheme();
  const pan = useRef(new RNAnimated.ValueXY()).current;
  const scale = useRef(new RNAnimated.Value(1)).current;
  const longPressTimer = useRef<NodeJS.Timeout | null>(null);
  const [showSwipeAction, setShowSwipeAction] = useState(false);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, gestureState) => {
        // Only activate if moving horizontally more than 5px
        return Math.abs(gestureState.dx) > 5 && Math.abs(gestureState.dx) > Math.abs(gestureState.dy);
      },
      onPanResponderGrant: () => {
        // Start long press timer
        longPressTimer.current = setTimeout(() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          onLongPress?.();
          longPressTimer.current = null;
        }, 500); // 500ms for long press

        // Animate scale down slightly
        RNAnimated.spring(scale, {
          toValue: 0.98,
          useNativeDriver: true,
        }).start();
      },
      onPanResponderMove: (_, gestureState) => {
        // Cancel long press if user starts swiping
        if (longPressTimer.current && Math.abs(gestureState.dx) > 10) {
          clearTimeout(longPressTimer.current);
          longPressTimer.current = null;
        }

        // Only allow right swipe (positive dx)
        if (gestureState.dx > 0 && showCompleteAction) {
          pan.setValue({ x: Math.min(gestureState.dx, 120), y: 0 });
          setShowSwipeAction(gestureState.dx > 50);
        }
      },
      onPanResponderRelease: (_, gestureState) => {
        // Clear long press timer
        if (longPressTimer.current) {
          clearTimeout(longPressTimer.current);
          longPressTimer.current = null;
        }

        // Reset scale
        RNAnimated.spring(scale, {
          toValue: 1,
          useNativeDriver: true,
        }).start();

        // Check for swipe right (complete action)
        const threshold = 80;
        if (gestureState.dx > threshold && showCompleteAction && onSwipeComplete) {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          // Animate swipe out
          RNAnimated.parallel([
            RNAnimated.timing(pan, {
              toValue: { x: 300, y: 0 },
              duration: 200,
              useNativeDriver: false,
            }),
            RNAnimated.timing(scale, {
              toValue: 0.8,
              duration: 200,
              useNativeDriver: true,
            }),
          ]).start(() => {
            onSwipeComplete();
            // Reset position
            pan.setValue({ x: 0, y: 0 });
            scale.setValue(1);
            setShowSwipeAction(false);
          });
        } else {
          // Return to original position
          RNAnimated.spring(pan, {
            toValue: { x: 0, y: 0 },
            useNativeDriver: false,
            friction: 8,
            tension: 40,
          }).start();
          setShowSwipeAction(false);
        }
      },
      onPanResponderTerminate: () => {
        // Clear long press timer on cancel
        if (longPressTimer.current) {
          clearTimeout(longPressTimer.current);
          longPressTimer.current = null;
        }
        // Reset position
        RNAnimated.spring(pan, {
          toValue: { x: 0, y: 0 },
          useNativeDriver: false,
        }).start();
        setShowSwipeAction(false);
      },
    })
  ).current;

  const animatedStyle = {
    transform: [
      { translateX: pan.x },
      { translateY: pan.y },
      { scale: scale },
    ],
  };

  return (
    <View style={styles.container}>
      {/* Swipe Action Background */}
      {showSwipeAction && (
        <View style={[styles.swipeActionBackground, { backgroundColor: colors.success + '20' }]}>
          <View style={[styles.swipeActionContent, { backgroundColor: colors.success }]}>
            <AppIcon name="checkmark-circle" size={24} color="white" />
            <Text style={styles.swipeActionText}>Complete</Text>
          </View>
        </View>
      )}

      {/* Swipeable Card */}
      <RNAnimated.View
        style={[styles.card, animatedStyle]}
        {...panResponder.panHandlers}
      >
        {children}
      </RNAnimated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    marginBottom: 12,
  },
  card: {
    zIndex: 2,
  },
  swipeActionBackground: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    borderRadius: 12,
    zIndex: 1,
    justifyContent: 'center',
    alignItems: 'flex-start',
    paddingLeft: 16,
  },
  swipeActionContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  swipeActionText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '700',
    marginLeft: 8,
  },
});

