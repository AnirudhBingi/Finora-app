import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Dimensions,
  Easing,
  TouchableOpacity,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';

const { width, height } = Dimensions.get('window');

interface FinoraLoginCharacterProps {
  state?: 'idle' | 'focus' | 'success' | 'error' | 'loading';
  onPress?: () => void;
  size?: 'small' | 'medium' | 'large';
  showText?: boolean;
}

export default function FinoraLoginCharacter({ 
  state = 'idle',
  onPress,
  size = 'large',
  showText = true
}: FinoraLoginCharacterProps) {
  // Use theme context with fallback for when outside ThemeProvider
  let colors, isDark;
  try {
    const theme = useTheme();
    colors = theme.colors;
    isDark = theme.isDark;
  } catch (error) {
    // Fallback colors when outside ThemeProvider context
    colors = {
      textPrimary: '#FFFFFF',
      textSecondary: '#9CA3AF',
      background: '#111827'
    };
    isDark = true;
  }
  
  // Animation values
  const floatAnim = useRef(new Animated.Value(0)).current;
  const rotateAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const bounceAnim = useRef(new Animated.Value(0)).current;
  const glowAnim = useRef(new Animated.Value(0)).current;
  const textFadeAnim = useRef(new Animated.Value(0)).current;
  const moneyAnim = useRef(new Animated.Value(0)).current;
  const communityAnim = useRef(new Animated.Value(0)).current;

  // Size configurations
  const sizeConfig = {
    small: { container: 80, character: 60, icon: 24, text: 14 },
    medium: { container: 100, character: 80, icon: 32, text: 16 },
    large: { container: 120, character: 100, icon: 40, text: 18 }
  };

  const config = sizeConfig[size];

  useEffect(() => {
    startAnimations();
  }, [state]);

  const startAnimations = () => {
    // Stop all animations first
    floatAnim.stopAnimation();
    rotateAnim.stopAnimation();
    scaleAnim.stopAnimation();
    pulseAnim.stopAnimation();
    bounceAnim.stopAnimation();
    glowAnim.stopAnimation();
    moneyAnim.stopAnimation();
    communityAnim.stopAnimation();

    switch (state) {
      case 'idle':
        startIdleAnimations();
        break;
      case 'focus':
        startFocusAnimations();
        break;
      case 'success':
        startSuccessAnimations();
        break;
      case 'error':
        startErrorAnimations();
        break;
      case 'loading':
        startLoadingAnimations();
        break;
    }
  };

  const startIdleAnimations = () => {
    // Gentle floating
    const floatAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, {
          toValue: 1,
          duration: 3000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(floatAnim, {
          toValue: 0,
          duration: 3000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );

    // Slow rotation
    const rotateAnimation = Animated.loop(
      Animated.timing(rotateAnim, {
        toValue: 1,
        duration: 8000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );

    // Gentle pulse
    const pulseAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.05,
          duration: 2000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 2000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );

    // Money symbols floating
    const moneyAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(moneyAnim, {
          toValue: 1,
          duration: 2000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(moneyAnim, {
          toValue: 0,
          duration: 2000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );

    // Community symbols floating
    const communityAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(communityAnim, {
          toValue: 1,
          duration: 2500,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(communityAnim, {
          toValue: 0,
          duration: 2500,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );

    // Text fade in
    Animated.timing(textFadeAnim, {
      toValue: 1,
      duration: 1000,
      easing: Easing.out(Easing.ease),
      useNativeDriver: true,
    }).start();

    floatAnimation.start();
    rotateAnimation.start();
    pulseAnimation.start();
    moneyAnimation.start();
    communityAnimation.start();
  };

  const startFocusAnimations = () => {
    // Scale up and glow
    Animated.parallel([
      Animated.timing(scaleAnim, {
        toValue: 1.1,
        duration: 300,
        easing: Easing.out(Easing.back(1.2)),
        useNativeDriver: true,
      }),
      Animated.timing(glowAnim, {
        toValue: 1,
        duration: 300,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
    ]).start();
  };

  const startSuccessAnimations = () => {
    // Celebration bounce
    Animated.sequence([
      Animated.timing(bounceAnim, {
        toValue: 1,
        duration: 200,
        easing: Easing.out(Easing.back(2)),
        useNativeDriver: true,
      }),
      Animated.timing(bounceAnim, {
        toValue: 0,
        duration: 200,
        easing: Easing.in(Easing.back(2)),
        useNativeDriver: true,
      }),
      Animated.timing(bounceAnim, {
        toValue: 1,
        duration: 200,
        easing: Easing.out(Easing.back(2)),
        useNativeDriver: true,
      }),
      Animated.timing(bounceAnim, {
        toValue: 0,
        duration: 200,
        easing: Easing.in(Easing.back(2)),
        useNativeDriver: true,
      }),
    ]).start();

    // Scale up
    Animated.timing(scaleAnim, {
      toValue: 1.2,
      duration: 400,
      easing: Easing.out(Easing.back(1.2)),
      useNativeDriver: true,
    }).start();
  };

  const startErrorAnimations = () => {
    // Shake animation
    Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: 0.9,
        duration: 100,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1.1,
        duration: 100,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 0.9,
        duration: 100,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 100,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const startLoadingAnimations = () => {
    // Fast rotation
    const rotateAnimation = Animated.loop(
      Animated.timing(rotateAnim, {
        toValue: 1,
        duration: 1000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );

    // Pulse
    const pulseAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.1,
          duration: 600,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 600,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );

    rotateAnimation.start();
    pulseAnimation.start();
  };

  const floatInterpolate = floatAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -10],
  });

  const rotateInterpolate = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const bounceInterpolate = bounceAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -20],
  });

  const glowOpacity = glowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 0.6],
  });

  const moneyOpacity = moneyAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.3, 1],
  });

  const communityOpacity = communityAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.3, 1],
  });

  return (
    <TouchableOpacity 
      style={styles.container}
      onPress={onPress}
      activeOpacity={0.8}
    >
      {/* Main Character Container */}
      <Animated.View
        style={[
          styles.characterContainer,
          {
            width: config.container,
            height: config.container,
            transform: [
              { scale: scaleAnim },
              { translateY: bounceInterpolate },
            ],
          },
        ]}
      >
        {/* Outer Glow Ring */}
        <Animated.View
          style={[
            styles.outerGlow,
            {
              width: config.container,
              height: config.container,
              opacity: glowOpacity,
            },
          ]}
        >
          <LinearGradient
            colors={['#60A5FA20', '#A78BFA20', '#EC489920']}
            style={styles.glowGradient}
          />
        </Animated.View>

        {/* Main Character Circle */}
        <Animated.View
          style={[
            styles.characterCircle,
            {
              width: config.character,
              height: config.character,
              transform: [
                { scale: pulseAnim },
              ],
            },
          ]}
        >
          <LinearGradient
            colors={['#60A5FA', '#A78BFA']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.characterGradient}
          >
            {/* Clean Finora "F" */}
            <View style={styles.characterContent}>
              <Ionicons
                name="flash"
                size={config.icon}
                color="white"
                style={styles.characterIcon}
              />
            </View>
          </LinearGradient>
        </Animated.View>

        {/* Subtle Inner Ring */}
        <Animated.View
          style={[
            styles.innerRing,
            {
              width: config.character - 16,
              height: config.character - 16,
              transform: [{ rotate: rotateInterpolate }],
            },
          ]}
        >
          <View style={[styles.ringBorder, { borderColor: 'rgba(255,255,255,0.3)' }]} />
        </Animated.View>
      </Animated.View>

      {/* Character Text */}
      {showText && (
        <Animated.View
          style={[
            styles.textContainer,
            {
              opacity: textFadeAnim,
            },
          ]}
        >
          <Text style={[styles.characterName, { 
            fontSize: config.text,
            color: colors.textPrimary 
          }]}>
            Finora
          </Text>
          <Text style={[styles.characterTagline, { 
            fontSize: config.text * 0.7,
            color: colors.textSecondary 
          }]}>
            Split expenses, build communities
          </Text>
        </Animated.View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  characterContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  outerGlow: {
    position: 'absolute',
    borderRadius: 50,
  },
  glowGradient: {
    flex: 1,
    borderRadius: 50,
  },
  characterCircle: {
    borderRadius: 50,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#60A5FA',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 8,
  },
  characterGradient: {
    flex: 1,
    borderRadius: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  characterContent: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    height: '100%',
  },
  characterIcon: {
    fontWeight: 'bold',
    textAlign: 'center',
  },
  innerRing: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringBorder: {
    width: '100%',
    height: '100%',
    borderRadius: 50,
    borderWidth: 1,
  },
  textContainer: {
    marginTop: 24,
    alignItems: 'center',
  },
  characterName: {
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 6,
    letterSpacing: 0.5,
  },
  characterTagline: {
    fontWeight: '400',
    textAlign: 'center',
    opacity: 0.8,
    lineHeight: 20,
  },
});
