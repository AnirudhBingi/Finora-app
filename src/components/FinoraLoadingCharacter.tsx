import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Dimensions,
  Easing,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
// import { useTheme } from '../context/ThemeContext';

const { width, height } = Dimensions.get('window');

interface FinoraLoadingCharacterProps {
  size?: 'small' | 'medium' | 'large';
  showText?: boolean;
  text?: string;
}

export default function FinoraLoadingCharacter({ 
  size = 'medium', 
  showText = false,
  text = 'Loading...'
}: FinoraLoadingCharacterProps) {
  // Use default colors since we're outside ThemeProvider context
  const colors = {
    textPrimary: '#FFFFFF',
    textSecondary: '#9CA3AF',
    background: '#111827'
  };
  const isDark = true;
  
  // Animation values
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const rotateAnim = useRef(new Animated.Value(0)).current;
  const bounceAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.8)).current;
  const glowAnim = useRef(new Animated.Value(0)).current;
  const textFadeAnim = useRef(new Animated.Value(0)).current;

  // Size configurations
  const sizeConfig = {
    small: { container: 60, character: 40, icon: 20 },
    medium: { container: 100, character: 70, icon: 35 },
    large: { container: 140, character: 100, icon: 50 }
  };

  const config = sizeConfig[size];

  useEffect(() => {
    // Start all animations
    startAnimations();
  }, []);

  const startAnimations = () => {
    // Pulse animation for the main container
    const pulseAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.1,
          duration: 800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );

    // Rotation animation for the outer ring
    const rotateAnimation = Animated.loop(
      Animated.timing(rotateAnim, {
        toValue: 1,
        duration: 2000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );

    // Bounce animation for the character
    const bounceAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(bounceAnim, {
          toValue: 1,
          duration: 600,
          easing: Easing.out(Easing.back(1.2)),
          useNativeDriver: true,
        }),
        Animated.timing(bounceAnim, {
          toValue: 0,
          duration: 600,
          easing: Easing.in(Easing.back(1.2)),
          useNativeDriver: true,
        }),
      ])
    );

    // Scale animation for the character
    const scaleAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(scaleAnim, {
          toValue: 1,
          duration: 1000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(scaleAnim, {
          toValue: 0.9,
          duration: 1000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );

    // Glow animation
    const glowAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(glowAnim, {
          toValue: 1,
          duration: 1200,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(glowAnim, {
          toValue: 0,
          duration: 1200,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );

    // Text fade animation
    if (showText) {
      const textAnimation = Animated.loop(
        Animated.sequence([
          Animated.timing(textFadeAnim, {
            toValue: 1,
            duration: 1000,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(textFadeAnim, {
            toValue: 0.3,
            duration: 1000,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ])
      );
      textAnimation.start();
    }

    // Start all animations
    pulseAnimation.start();
    rotateAnimation.start();
    bounceAnimation.start();
    scaleAnimation.start();
    glowAnimation.start();
  };

  const rotateInterpolate = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const bounceInterpolate = bounceAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -8],
  });

  const glowOpacity = glowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.3, 0.8],
  });

  return (
    <View style={styles.container}>
      {/* Outer rotating ring with gradient */}
      <Animated.View
        style={[
          styles.outerRing,
          {
            width: config.container,
            height: config.container,
            transform: [{ rotate: rotateInterpolate }],
          },
        ]}
      >
        <LinearGradient
          colors={['#60A5FA', '#A78BFA', '#EC4899', '#F59E0B']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.gradientRing}
        />
      </Animated.View>

      {/* Main character container with pulse */}
      <Animated.View
        style={[
          styles.characterContainer,
          {
            width: config.container,
            height: config.container,
            transform: [
              { scale: pulseAnim },
              { translateY: bounceInterpolate },
            ],
          },
        ]}
      >
        {/* Glow effect */}
        <Animated.View
          style={[
            styles.glowEffect,
            {
              width: config.character,
              height: config.character,
              opacity: glowOpacity,
            },
          ]}
        >
          <LinearGradient
            colors={['#60A5FA40', '#A78BFA40']}
            style={styles.glowGradient}
          />
        </Animated.View>

        {/* Main character circle */}
        <Animated.View
          style={[
            styles.characterCircle,
            {
              width: config.character,
              height: config.character,
              transform: [{ scale: scaleAnim }],
            },
          ]}
        >
          <LinearGradient
            colors={['#60A5FA', '#A78BFA']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.characterGradient}
          >
            {/* Finora "F" icon */}
            <Ionicons
              name="flash"
              size={config.icon}
              color="white"
              style={styles.characterIcon}
            />
          </LinearGradient>
        </Animated.View>

        {/* Inner rotating dots */}
        <Animated.View
          style={[
            styles.innerDots,
            {
              width: config.character - 20,
              height: config.character - 20,
              transform: [{ rotate: rotateInterpolate }],
            },
          ]}
        >
          {[...Array(8)].map((_, index) => (
            <View
              key={index}
              style={[
                styles.dot,
                {
                  transform: [
                    {
                      rotate: `${(index * 45)}deg`,
                    },
                    {
                      translateX: (config.character - 20) / 2 - 2,
                    },
                  ],
                },
              ]}
            />
          ))}
        </Animated.View>
      </Animated.View>

      {/* Loading text with fade animation */}
      {showText && (
        <Animated.View
          style={[
            styles.textContainer,
            {
              opacity: textFadeAnim,
            },
          ]}
        >
          <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
            {text}
          </Text>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  outerRing: {
    position: 'absolute',
    borderRadius: 50,
    borderWidth: 3,
    borderColor: 'transparent',
  },
  gradientRing: {
    flex: 1,
    borderRadius: 50,
    borderWidth: 3,
    borderColor: 'transparent',
  },
  characterContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  glowEffect: {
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
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  characterGradient: {
    flex: 1,
    borderRadius: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  characterIcon: {
    fontWeight: 'bold',
  },
  innerDots: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    position: 'absolute',
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#60A5FA',
    top: 0,
  },
  textContainer: {
    marginTop: 20,
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
});
