import React, { useRef } from 'react';
import { View, Text, Pressable, Animated as RNAnimated, PanResponder } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { adjustColorForDarkMode, getPresetColor } from '../utils/darkModeColors';

interface SwipeableFeedCardProps {
  children: React.ReactNode;
  onSwipeLeft?: () => void;  // Pass/Hide
  onSwipeRight?: () => void; // Like/Interested
  onSwipeUp?: () => void;    // Save
  onSwipeDown?: () => void;  // Report/Hide
  onDoubleTap?: () => void;  // Quick like (Instagram-style)
  enableSwipe?: boolean;
}

export default function SwipeableFeedCard({
  children,
  onSwipeLeft,
  onSwipeRight,
  onSwipeUp,
  onSwipeDown,
  onDoubleTap,
  enableSwipe = true,
}: SwipeableFeedCardProps) {
  const { colors, isDark } = useTheme();
  const pan = useRef(new RNAnimated.ValueXY()).current;
  const scale = useRef(new RNAnimated.Value(1)).current;
  const lastTap = useRef(0);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => enableSwipe,
      onMoveShouldSetPanResponder: (_, gestureState) => {
        // Only activate if moving more than 5px
        return enableSwipe && (Math.abs(gestureState.dx) > 5 || Math.abs(gestureState.dy) > 5);
      },
      onPanResponderGrant: () => {
        // Animate scale down slightly
        RNAnimated.spring(scale, {
          toValue: 0.98,
          useNativeDriver: true,
        }).start();
      },
      onPanResponderMove: RNAnimated.event(
        [null, { dx: pan.x, dy: pan.y }],
        { useNativeDriver: false }
      ),
      onPanResponderRelease: (_, gestureState) => {
        const { dx, dy, vx, vy } = gestureState;
        const threshold = 100; // Swipe threshold
        const velocity = 0.5; // Velocity threshold

        // Reset scale
        RNAnimated.spring(scale, {
          toValue: 1,
          useNativeDriver: true,
        }).start();

        // Check for swipe gestures
        if (Math.abs(dx) > threshold || Math.abs(vx) > velocity) {
          if (dx > 0) {
            // Swipe Right - Like
            animateSwipeOut(300, 0, onSwipeRight);
          } else {
            // Swipe Left - Pass
            animateSwipeOut(-300, 0, onSwipeLeft);
          }
        } else if (Math.abs(dy) > threshold || Math.abs(vy) > velocity) {
          if (dy < 0) {
            // Swipe Up - Save
            animateSwipeOut(0, -300, onSwipeUp);
          } else {
            // Swipe Down - Report/Hide
            animateSwipeOut(0, 300, onSwipeDown);
          }
        } else {
          // Return to original position
          RNAnimated.spring(pan, {
            toValue: { x: 0, y: 0 },
            useNativeDriver: false,
          }).start();
        }
      },
    })
  ).current;

  const animateSwipeOut = (x: number, y: number, callback?: () => void) => {
    RNAnimated.parallel([
      RNAnimated.timing(pan, {
        toValue: { x, y },
        duration: 200,
        useNativeDriver: false,
      }),
      RNAnimated.timing(scale, {
        toValue: 0.8,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => {
      callback?.();
      // Reset position
      pan.setValue({ x: 0, y: 0 });
      scale.setValue(1);
    });
  };

  const handlePress = () => {
    const now = Date.now();
    const DOUBLE_TAP_DELAY = 300; // milliseconds

    if (now - lastTap.current < DOUBLE_TAP_DELAY) {
      // Double tap detected
      onDoubleTap?.();
      
      // Show quick animation
      RNAnimated.sequence([
        RNAnimated.timing(scale, {
          toValue: 1.05,
          duration: 100,
          useNativeDriver: true,
        }),
        RNAnimated.timing(scale, {
          toValue: 1,
          duration: 100,
          useNativeDriver: true,
        }),
      ]).start();
    }
    
    lastTap.current = now;
  };

  // Calculate rotation based on horizontal swipe
  const rotate = pan.x.interpolate({
    inputRange: [-200, 0, 200],
    outputRange: ['-10deg', '0deg', '10deg'],
    extrapolate: 'clamp',
  });

  // Calculate opacity for action overlays
  const likeOpacity = pan.x.interpolate({
    inputRange: [0, 100],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  const passOpacity = pan.x.interpolate({
    inputRange: [-100, 0],
    outputRange: [1, 0],
    extrapolate: 'clamp',
  });

  const saveOpacity = pan.y.interpolate({
    inputRange: [-100, 0],
    outputRange: [1, 0],
    extrapolate: 'clamp',
  });

  return (
    <RNAnimated.View
      {...panResponder.panHandlers}
      style={{
        transform: [
          { translateX: pan.x },
          { translateY: pan.y },
          { rotate },
          { scale },
        ],
      }}
    >
      <Pressable onPress={handlePress} activeOpacity={1}>
        <View style={{ position: 'relative' }}>
          {children}

          {/* Swipe Action Overlays */}
          {enableSwipe && (
            <>
              {/* Like Overlay (Swipe Right) */}
              <RNAnimated.View
                style={{
                  position: 'absolute',
                  top: 20,
                  left: 20,
                  backgroundColor: getPresetColor('success', isDark),
                  paddingVertical: 8,
                  paddingHorizontal: 16,
                  borderRadius: 12,
                  opacity: likeOpacity,
                  shadowColor: getPresetColor('success', isDark),
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.4,
                  shadowRadius: 4,
                  elevation: 4,
                }}
                pointerEvents="none"
              >
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Ionicons name="heart" size={20} color="white" />
                  <Text style={{
                    fontSize: 16,
                    fontWeight: '700',
                    color: 'white',
                    marginLeft: 8,
                  }}>
                    LIKE
                  </Text>
                </View>
              </RNAnimated.View>

              {/* Pass Overlay (Swipe Left) */}
              <RNAnimated.View
                style={{
                  position: 'absolute',
                  top: 20,
                  right: 20,
                  backgroundColor: getPresetColor('error', isDark),
                  paddingVertical: 8,
                  paddingHorizontal: 16,
                  borderRadius: 12,
                  opacity: passOpacity,
                  shadowColor: getPresetColor('error', isDark),
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.4,
                  shadowRadius: 4,
                  elevation: 4,
                }}
                pointerEvents="none"
              >
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Ionicons name="close" size={20} color="white" />
                  <Text style={{
                    fontSize: 16,
                    fontWeight: '700',
                    color: 'white',
                    marginLeft: 8,
                  }}>
                    PASS
                  </Text>
                </View>
              </RNAnimated.View>

              {/* Save Overlay (Swipe Up) */}
              <RNAnimated.View
                style={{
                  position: 'absolute',
                  bottom: 20,
                  left: 0,
                  right: 0,
                  backgroundColor: getPresetColor('primary', isDark),
                  paddingVertical: 8,
                  paddingHorizontal: 16,
                  borderRadius: 12,
                  opacity: saveOpacity,
                  alignItems: 'center',
                  marginHorizontal: 20,
                  shadowColor: getPresetColor('primary', isDark),
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.4,
                  shadowRadius: 4,
                  elevation: 4,
                }}
                pointerEvents="none"
              >
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Ionicons name="bookmark" size={20} color="white" />
                  <Text style={{
                    fontSize: 16,
                    fontWeight: '700',
                    color: 'white',
                    marginLeft: 8,
                  }}>
                    SAVE
                  </Text>
                </View>
              </RNAnimated.View>
            </>
          )}
        </View>
      </Pressable>
    </RNAnimated.View>
  );
}

// Swipe Instructions Component
export function SwipeInstructions() {
  const { colors } = useTheme();

  return (
    <View style={{
      backgroundColor: colors.surfaceVariant,
      borderRadius: 12,
      padding: 16,
      marginHorizontal: 16,
      marginBottom: 16,
    }}>
      <Text style={{
        fontSize: 14,
        fontWeight: '700',
        color: colors.textPrimary,
        marginBottom: 12,
      }}>
        💡 Swipe to Interact
      </Text>
      <View style={{ gap: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Ionicons name="arrow-forward" size={16} color={getPresetColor('success', isDark)} style={{ marginRight: 8 }} />
          <Text style={{ fontSize: 13, color: colors.textSecondary }}>
            Swipe Right to Like
          </Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Ionicons name="arrow-back" size={16} color={getPresetColor('error', isDark)} style={{ marginRight: 8 }} />
          <Text style={{ fontSize: 13, color: colors.textSecondary }}>
            Swipe Left to Pass
          </Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Ionicons name="arrow-up" size={16} color={getPresetColor('primary', isDark)} style={{ marginRight: 8 }} />
          <Text style={{ fontSize: 13, color: colors.textSecondary }}>
            Swipe Up to Save
          </Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Ionicons name="heart" size={16} color={getPresetColor('error', isDark)} style={{ marginRight: 8 }} />
          <Text style={{ fontSize: 13, color: colors.textSecondary }}>
            Double Tap to Quick Like
          </Text>
        </View>
      </View>
    </View>
  );
}

