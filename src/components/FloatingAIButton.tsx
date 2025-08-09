import React from 'react';
import { View, Pressable, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { useSharedValue, useAnimatedStyle, withSpring, withSequence } from 'react-native-reanimated';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export default function FloatingAIButton() {
  const navigation = useNavigation<NavigationProp>();
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePress = () => {
    // Bounce animation
    scale.value = withSequence(
      withSpring(0.9, { duration: 100 }),
      withSpring(1.1, { duration: 100 }),
      withSpring(1, { duration: 100 })
    );
    
    navigation.navigate('AIChat');
  };

  return (
    <AnimatedPressable
      onPress={handlePress}
      style={[
        {
          position: 'absolute',
          bottom: 100,
          right: 20,
          width: 56,
          height: 56,
          borderRadius: 28,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.3,
          shadowRadius: 8,
          elevation: 8,
          zIndex: 1000,
        },
        animatedStyle,
      ]}
    >
      <LinearGradient
        colors={['#6366F1', '#8B5CF6', '#3B82F6']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
          width: 56,
          height: 56,
          borderRadius: 28,
          alignItems: 'center',
          justifyContent: 'center',
          borderWidth: 2,
          borderColor: 'rgba(255,255,255,0.3)',
        }}
      >
        <View
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: 28,
            backgroundColor: 'rgba(255,255,255,0.1)',
          }}
        />
        <Ionicons name="sparkles" size={24} color="white" />
      </LinearGradient>
    </AnimatedPressable>
  );
}