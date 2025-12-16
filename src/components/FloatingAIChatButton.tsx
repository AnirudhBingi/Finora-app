import React, { useRef, useState, useEffect } from 'react';
import {
  View,
  TouchableOpacity,
  Text,
  StyleSheet,
  Dimensions,
  Animated,
  PanResponder,
  StatusBar,
  Platform,
  Vibration,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useNavigationState } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors, Typography, Spacing, Shadows } from './DesignSystem';
import { useProfileStore } from '../state/stores/useProfileStore';
import { useNavigationChromeStore } from '../state/useNavigationChromeStore';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');
const BUTTON_SIZE = 60;
const STATUS_BAR_HEIGHT = StatusBar.currentHeight || 0;
const EDGE_SNAP_THRESHOLD = 80;
const EDGE_PADDING = 20;

interface FloatingAIChatButtonProps {
  visible?: boolean;
  onPress?: () => void;
}

export default function FloatingAIChatButton({ 
  visible = true, 
  onPress 
}: FloatingAIChatButtonProps) {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [isExpanded, setIsExpanded] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [ignoreTouches, setIgnoreTouches] = useState(false);
  const reduceMotion = useProfileStore((state) => state.settings.accessibility?.reduceMotion ?? false);
  const visibilityAnim = useRef(new Animated.Value(1)).current;
  const currentRouteName = useNavigationState((state) => {
    try {
      const routes = state?.routes ?? [];
      const index = state?.index ?? 0;
      return routes[index]?.name as string | undefined;
    } catch {
      return undefined;
    }
  });
  const chromeState = useNavigationChromeStore((state) =>
    currentRouteName ? state.routes[currentRouteName] : undefined
  );
  
  // Use Animated.ValueXY for smooth, native-driven position animations
  const pan = useRef(new Animated.ValueXY({
    x: screenWidth - BUTTON_SIZE - EDGE_PADDING,
    y: screenHeight * 0.6,
  })).current;
  
  // Track the last offset for proper gesture handling
  const lastOffset = useRef({
    x: screenWidth - BUTTON_SIZE - EDGE_PADDING,
    y: screenHeight * 0.6,
  });

  // Animation values
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const glowAnim = useRef(new Animated.Value(0)).current;
  const expandAnim = useRef(new Animated.Value(0)).current;
  const pulseLoopRef = useRef<Animated.CompositeAnimation | null>(null);

  // Pan responder for smooth dragging
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false, // Don't capture on start, wait for movement
      onMoveShouldSetPanResponder: (_, gestureState) => {
        // Only set pan responder if moved more than 5 pixels (prevents accidental drags on tap)
        return Math.abs(gestureState.dx) > 5 || Math.abs(gestureState.dy) > 5;
      },
      onPanResponderGrant: () => {
        // Set the offset to the current value when drag starts
        pan.setOffset({
          x: lastOffset.current.x,
          y: lastOffset.current.y,
        });
        pan.setValue({ x: 0, y: 0 }); // Reset to 0 so gestures are relative
        
        setIsDragging(true);
        
        // Haptic feedback on drag start
        if (Platform.OS === 'android') {
          Vibration.vibrate(10);
        }
        
        // Visual feedback animations
        Animated.parallel([
          Animated.spring(scaleAnim, {
            toValue: 1.15,
            friction: 5,
            tension: 40,
            useNativeDriver: true,
          }),
          Animated.timing(glowAnim, {
            toValue: 1,
            duration: 150,
            useNativeDriver: true,
          }),
        ]).start();
      },
      onPanResponderMove: (_event, gestureState) => {
        const newX = lastOffset.current.x + gestureState.dx;
        const newY = lastOffset.current.y + gestureState.dy;

        const boundedX = Math.max(0, Math.min(screenWidth - BUTTON_SIZE, newX));
        const boundedY = Math.max(
          STATUS_BAR_HEIGHT + EDGE_PADDING,
          Math.min(screenHeight - BUTTON_SIZE - EDGE_PADDING, newY)
        );

        pan.setValue({
          x: boundedX - lastOffset.current.x,
          y: boundedY - lastOffset.current.y,
        });
      },
      onPanResponderRelease: (_, gestureState) => {
        // Flatten the offset and value together
        pan.flattenOffset();
        
        // Get current position
        const currentX = lastOffset.current.x + gestureState.dx;
        const currentY = lastOffset.current.y + gestureState.dy;
        
        // Calculate final bounded position
        let finalX = Math.max(0, Math.min(screenWidth - BUTTON_SIZE, currentX));
        let finalY = Math.max(
          STATUS_BAR_HEIGHT + EDGE_PADDING,
          Math.min(screenHeight - BUTTON_SIZE - EDGE_PADDING, currentY)
        );

        const verticalSnapPoints = [
          STATUS_BAR_HEIGHT + EDGE_PADDING,
          screenHeight / 2 - BUTTON_SIZE / 2,
          screenHeight - BUTTON_SIZE - EDGE_PADDING,
        ];
        finalY = verticalSnapPoints.reduce((closest, candidate) =>
          Math.abs(candidate - finalY) < Math.abs(closest - finalY) ? candidate : closest
        );
        
        // Smart edge snapping - snap to left or right edge
        const screenCenter = screenWidth / 2;
        if (finalX < screenCenter) {
          // Snap to left edge
          finalX = EDGE_PADDING;
        } else {
          // Snap to right edge
          finalX = screenWidth - BUTTON_SIZE - EDGE_PADDING;
        }
        
        // Update last offset
        lastOffset.current = { x: finalX, y: finalY };
        
        // Haptic feedback on snap to edge
        if (Platform.OS === 'android' && (finalX === EDGE_PADDING || finalX === screenWidth - BUTTON_SIZE - EDGE_PADDING)) {
          Vibration.vibrate(15);
        }
        
        // Animate to final position with spring
        Animated.parallel([
          Animated.spring(pan, {
            toValue: { x: finalX, y: finalY },
            friction: 7,
            tension: 40,
            useNativeDriver: false,
          }),
          Animated.spring(scaleAnim, {
            toValue: 1,
            friction: 5,
            tension: 40,
            useNativeDriver: true,
          }),
          Animated.timing(glowAnim, {
            toValue: 0,
            duration: 200,
            useNativeDriver: true,
          }),
        ]).start();
        
        setIsDragging(false);
      },
    })
  ).current;

  // Pulse animation
  useEffect(() => {
    pulseLoopRef.current?.stop();

    if (!visible || reduceMotion) {
      pulseAnim.setValue(1);
      return;
    }

    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.05,
          duration: 2000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 2000,
          useNativeDriver: true,
        }),
      ])
    );

    pulseLoopRef.current = pulse;
    pulse.start();

    return () => pulse.stop();
  }, [visible, reduceMotion, pulseAnim]);

  useEffect(() => {
    if (!visible) {
      return;
    }

    if (!chromeState || reduceMotion) {
      Animated.timing(visibilityAnim, {
        toValue: 1,
        duration: 180,
        useNativeDriver: true,
      }).start();
      setIgnoreTouches(false);
      return;
    }

    const shouldHide =
      (chromeState.direction === 'down' && chromeState.scrollY > 120) ||
      chromeState.progress > 0.9;

    Animated.timing(visibilityAnim, {
      toValue: shouldHide ? 0 : 1,
      duration: 220,
      useNativeDriver: true,
    }).start();

    setIgnoreTouches(shouldHide);
  }, [chromeState?.direction, chromeState?.scrollY, chromeState?.progress, visible, reduceMotion, visibilityAnim]);

  // Handle button press
  const handlePress = () => {
    if (onPress) {
      onPress();
    } else {
      navigation.navigate('AIChat');
    }
    
    if (!reduceMotion) {
      setIsExpanded(true);
      Animated.sequence([
        Animated.timing(expandAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(expandAnim, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start(() => setIsExpanded(false));
    }
  };

  // Hide button on AIChat screen (already on that screen)
  if (!visible || currentRouteName === 'AIChat') return null;

  const hideTranslate = visibilityAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [24, 0],
  });
  const hideScale = visibilityAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.9, 1],
  });

  return (
    <Animated.View
      style={[
        styles.container,
        {
          left: pan.x,
          top: pan.y,
        },
      ]}
      pointerEvents={ignoreTouches ? 'none' : 'auto'}
      {...panResponder.panHandlers}
    >
      <Animated.View
        style={{
          opacity: visibilityAnim,
          transform: [
            { translateY: hideTranslate },
            { scale: hideScale },
          ],
        }}
      >
        <Animated.View
          style={{
            transform: [{ scale: scaleAnim }],
          }}
        >
        {/* Glow Effect */}
      <Animated.View
        style={[
          styles.glow,
          {
            opacity: glowAnim,
            transform: [{ scale: glowAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [1, 1.3],
            }) }],
          },
        ]}
      />
      
      {/* Main Button */}
      <TouchableOpacity
        style={styles.button}
        onPress={handlePress}
        activeOpacity={0.8}
        accessible
        accessibilityRole="button"
        accessibilityLabel="Open AI financial coach chat"
        accessibilityHint="Launches the Finora AI assistant conversation"
        focusable
      >
        <LinearGradient
          colors={['#8B5CF6', '#EC4899']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.gradient}
        >
          <Animated.View
            style={[
              styles.iconContainer,
              {
                transform: [{ scale: pulseAnim }],
              },
            ]}
          >
            <Ionicons name="sparkles" size={24} color="white" />
          </Animated.View>
        </LinearGradient>
      </TouchableOpacity>

      {/* Expand Animation */}
      {isExpanded && (
        <Animated.View
          style={[
            styles.expandEffect,
            {
              opacity: expandAnim,
              transform: [
                {
                  scale: expandAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.8, 1.2],
                  }),
                },
              ],
            },
          ]}
        />
      )}

      {/* Drag Indicator with Snap Direction */}
      {isDragging && (
        <View style={styles.dragIndicator}>
          <Ionicons name="move" size={14} color="white" style={{ marginRight: 6 }} />
          <Text style={styles.dragText}>Drag to move</Text>
        </View>
      )}
      </Animated.View>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    zIndex: 1000,
  },
  button: {
    width: 60,
    height: 60,
    borderRadius: 30,
    elevation: 8,
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  gradient: {
    width: '100%',
    height: '100%',
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  glow: {
    position: 'absolute',
    top: -10,
    left: -10,
    right: -10,
    bottom: -10,
    borderRadius: 40,
    backgroundColor: '#8B5CF6',
    opacity: 0.3,
    zIndex: -1,
  },
  expandEffect: {
    position: 'absolute',
    top: -20,
    left: -20,
    right: -20,
    bottom: -20,
    borderRadius: 50,
    backgroundColor: '#8B5CF6',
    opacity: 0.2,
    zIndex: -1,
  },
  dragIndicator: {
    position: 'absolute',
    top: -45,
    left: '50%',
    transform: [{ translateX: -50 }],
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },
  dragText: {
    color: 'white',
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
});
