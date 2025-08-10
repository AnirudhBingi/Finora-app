import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Dimensions,
  StyleSheet,
  PanGestureHandler,
  StatusBar,
  Alert
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  FadeInUp,
  FadeInDown,
  SlideInRight,
  SlideOutLeft,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
  interpolate,
  runOnJS,
  useAnimatedGestureHandler
} from 'react-native-reanimated';
import { BlurView } from 'expo-blur';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useUserStore } from '../state/useUserStore';

const { width, height } = Dimensions.get('window');

interface OnboardingScreenProps {
  onComplete: () => void;
}

interface OnboardingStep {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  icon: keyof typeof Ionicons.glyphMap;
  gradient: string[];
  features: string[];
  action?: {
    title: string;
    description: string;
    onPress: () => void;
  };
}

export default function WelcomeOnboardingScreen({ onComplete }: OnboardingScreenProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const { currentUser, settings } = useUserStore();
  
  const translateX = useSharedValue(0);
  const scale = useSharedValue(1);

  const onboardingSteps: OnboardingStep[] = [
    {
      id: 'welcome',
      title: `Welcome, ${currentUser?.name?.split(' ')[0] || 'Friend'}! 👋`,
      subtitle: 'Ready to revolutionize how you split expenses?',
      description: 'BillChop makes sharing costs with friends, roommates, and groups effortless and fun.',
      icon: 'wallet',
      gradient: ['#667eea', '#764ba2'],
      features: [
        'Smart expense splitting',
        'AI-powered receipt scanning',
        'Real-time balance tracking',
        'Community features'
      ]
    },
    {
      id: 'receipt-scanning',
      title: 'Magic Receipt Scanning 📸',
      subtitle: 'World\'s first item-level receipt splitting',
      description: 'Just snap a photo! Our AI extracts every item and lets you assign different items to different people.',
      icon: 'camera',
      gradient: ['#fa709a', '#fee140'],
      features: [
        'Scan any receipt instantly',
        'AI extracts 15+ items perfectly',
        'Split items between friends',
        'Automatic categorization'
      ]
    },
    {
      id: 'communities',
      title: 'Join the Community 🏠',
      subtitle: 'Connect with people around you',
      description: 'Find roommates, split travel costs, discover local deals, and build meaningful connections.',
      icon: 'people',
      gradient: ['#a8edea', '#fed6e3'],
      features: [
        'Find roommates nearby',
        'Join group expenses',
        'Community marketplace',
        'Social leaderboards'
      ]
    },
    {
      id: 'chores',
      title: 'ChoreQuest Gaming 🎮',
      subtitle: 'Turn household tasks into fun challenges',
      description: 'Gamify your shared responsibilities with points, badges, and friendly competition.',
      icon: 'trophy',
      gradient: ['#ff9a9e', '#fecfef'],
      features: [
        'Points for completing chores',
        'Friend leaderboards',
        'Achievement badges',
        'Smart task assignments'
      ]
    },
    {
      id: 'personal-finance',
      title: 'Smart Money Management 💰',
      subtitle: 'Perfect for international students',
      description: 'Manage expenses in multiple currencies with AI-powered insights and budgeting tools.',
      icon: 'analytics',
      gradient: ['#667eea', '#764ba2'],
      features: [
        'Dual-currency support',
        'Smart budgeting alerts',
        'Spending insights',
        'Goal tracking'
      ]
    },
    {
      id: 'ready',
      title: 'You\'re All Set! 🚀',
      subtitle: 'Time to start your BillChop journey',
      description: 'Everything is ready. Let\'s create your first expense or find some friends to split with!',
      icon: 'checkmark-circle',
      gradient: ['#667eea', '#764ba2'],
      features: [
        'Invite friends via email, SMS, or QR',
        'Create your first group',
        'Scan your first receipt',
        'Join the community'
      ],
      action: {
        title: 'Start Exploring',
        description: 'Jump into BillChop and discover all features',
        onPress: () => completeOnboarding()
      }
    }
  ];

  const currentStepData = onboardingSteps[currentStep];

  // Gesture handler for swiping
  const gestureHandler = useAnimatedGestureHandler({
    onStart: (_, context: any) => {
      context.startX = translateX.value;
    },
    onActive: (event, context) => {
      translateX.value = context.startX + event.translationX;
    },
    onEnd: (event) => {
      const shouldGoNext = event.translationX < -width * 0.3 && currentStep < onboardingSteps.length - 1;
      const shouldGoPrev = event.translationX > width * 0.3 && currentStep > 0;
      
      if (shouldGoNext) {
        translateX.value = withTiming(-width);
        runOnJS(nextStep)();
      } else if (shouldGoPrev) {
        translateX.value = withTiming(width);
        runOnJS(prevStep)();
      } else {
        translateX.value = withSpring(0);
      }
    }
  });

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { scale: scale.value }
    ]
  }));

  const nextStep = () => {
    if (currentStep < onboardingSteps.length - 1) {
      setCurrentStep(currentStep + 1);
      translateX.value = withSpring(0);
      scale.value = withSpring(0.9, undefined, () => {
        scale.value = withSpring(1);
      });
    }
  };

  const prevStep = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
      translateX.value = withSpring(0);
    }
  };

  const skipToEnd = () => {
    setCurrentStep(onboardingSteps.length - 1);
    translateX.value = withSpring(0);
  };

  const completeOnboarding = async () => {
    try {
      await AsyncStorage.setItem('onboarding_completed', 'true');
      onComplete();
    } catch (error) {
      console.error('Error completing onboarding:', error);
      onComplete(); // Complete anyway
    }
  };

  // Auto-progress for demonstration (optional)
  useEffect(() => {
    if (currentStep === 0) {
      const timer = setTimeout(() => {
        // Auto-progress after 5 seconds on welcome screen
        // nextStep();
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [currentStep]);

  return (
    <View style={StyleSheet.absoluteFill}>
      <StatusBar barStyle="light-content" />
      <LinearGradient
        colors={currentStepData.gradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      >
        <SafeAreaView style={{ flex: 1 }}>
          {/* Progress Indicator */}
          <Animated.View 
            entering={FadeInUp}
            className="flex-row justify-center items-center px-6 py-4"
          >
            {onboardingSteps.map((_, index) => (
              <View
                key={index}
                className={`h-2 rounded-full mx-1 ${
                  index === currentStep ? 'bg-white w-8' : 'bg-white/30 w-2'
                }`}
              />
            ))}
            <Pressable 
              onPress={skipToEnd}
              className="ml-auto"
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Text className="text-white/80 font-medium">Skip</Text>
            </Pressable>
          </Animated.View>

          {/* Main Content */}
          <PanGestureHandler onGestureEvent={gestureHandler}>
            <Animated.View style={[{ flex: 1 }, animatedStyle]} className="px-6">
              <ScrollView 
                contentContainerStyle={{ flexGrow: 1 }}
                showsVerticalScrollIndicator={false}
              >
                {/* Icon */}
                <Animated.View 
                  entering={FadeInUp.delay(200)}
                  className="items-center py-12"
                >
                  <BlurView intensity={20} className="rounded-full p-8 mb-6">
                    <Ionicons 
                      name={currentStepData.icon} 
                      size={80} 
                      color="#FFFFFF" 
                    />
                  </BlurView>
                </Animated.View>

                {/* Title & Subtitle */}
                <Animated.View 
                  entering={FadeInUp.delay(400)}
                  className="items-center mb-8"
                >
                  <Text className="text-3xl font-bold text-white text-center mb-4">
                    {currentStepData.title}
                  </Text>
                  <Text className="text-xl text-white/90 text-center mb-6 font-medium">
                    {currentStepData.subtitle}
                  </Text>
                  <Text className="text-lg text-white/80 text-center leading-6">
                    {currentStepData.description}
                  </Text>
                </Animated.View>

                {/* Features List */}
                <Animated.View 
                  entering={FadeInUp.delay(600)}
                  className="mb-8"
                >
                  <BlurView intensity={20} className="rounded-3xl p-6">
                    <Text className="text-white font-bold text-lg mb-4 text-center">
                      Key Features:
                    </Text>
                    {currentStepData.features.map((feature, index) => (
                      <Animated.View 
                        key={feature}
                        entering={SlideInRight.delay(700 + index * 100)}
                        className="flex-row items-center mb-3"
                      >
                        <View className="bg-white/20 rounded-full p-2 mr-4">
                          <Ionicons name="checkmark" size={16} color="#FFFFFF" />
                        </View>
                        <Text className="text-white font-medium text-16 flex-1">
                          {feature}
                        </Text>
                      </Animated.View>
                    ))}
                  </BlurView>
                </Animated.View>

                {/* Action Button */}
                {currentStepData.action && (
                  <Animated.View 
                    entering={FadeInUp.delay(800)}
                    className="mb-8"
                  >
                    <Pressable
                      onPress={currentStepData.action.onPress}
                      className="bg-white rounded-2xl py-4 px-6 items-center justify-center mb-4"
                    >
                      <Text className="text-purple-600 font-bold text-lg">
                        {currentStepData.action.title}
                      </Text>
                      <Text className="text-purple-500 text-sm mt-1">
                        {currentStepData.action.description}
                      </Text>
                    </Pressable>
                  </Animated.View>
                )}
              </ScrollView>
            </Animated.View>
          </PanGestureHandler>

          {/* Navigation Buttons */}
          <Animated.View 
            entering={FadeInDown.delay(600)}
            className="flex-row justify-between items-center px-6 pb-8"
          >
            <Pressable
              onPress={prevStep}
              disabled={currentStep === 0}
              className={`bg-white/20 backdrop-blur-lg rounded-2xl py-3 px-6 ${
                currentStep === 0 ? 'opacity-50' : ''
              }`}
            >
              <Text className="text-white font-semibold">Previous</Text>
            </Pressable>

            <View className="flex-1 items-center mx-4">
              <Text className="text-white/70 font-medium">
                Swipe to navigate
              </Text>
            </View>

            <Pressable
              onPress={currentStep === onboardingSteps.length - 1 ? completeOnboarding : nextStep}
              className="bg-white rounded-2xl py-3 px-6"
            >
              <Text className="text-purple-600 font-bold">
                {currentStep === onboardingSteps.length - 1 ? 'Get Started' : 'Next'}
              </Text>
            </Pressable>
          </Animated.View>
        </SafeAreaView>
      </LinearGradient>
    </View>
  );
}