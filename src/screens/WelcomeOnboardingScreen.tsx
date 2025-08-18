import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Dimensions,
  StyleSheet,
  StatusBar,
  Alert,
  TouchableOpacity
} from 'react-native';
import { PanGestureHandler } from 'react-native-gesture-handler';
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
import { useAuthStore } from '../state/useAuthStore';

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
  gradient: [string, string]; // Fixed to tuple type
  features: string[];
  action?: {
    title: string;
    description: string;
    onPress: () => void;
  };
}

export default function WelcomeOnboardingScreen({ onComplete }: OnboardingScreenProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const { completeOnboarding } = useAuthStore();
  
  console.log('🎯 WelcomeOnboardingScreen rendering');
  
  const translateX = useSharedValue(0);
  const scale = useSharedValue(1);

  const onboardingSteps: OnboardingStep[] = [
    {
      id: 'welcome',
      title: 'Welcome to BillChop! 👋',
      subtitle: 'Ready to revolutionize how you split expenses?',
      description: 'BillChop makes sharing costs with friends, roommates, and groups effortless and fun.',
      icon: 'wallet',
      gradient: ['#667eea', '#764ba2'] as [string, string],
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
      gradient: ['#fa709a', '#fee140'] as [string, string],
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
      gradient: ['#4facfe', '#00f2fe'] as [string, string],
      features: [
        'Find roommates & travel buddies',
        'Local community marketplace',
        'Trust scores & reliability ratings',
        'Shared accommodation search'
      ]
    },
    {
      id: 'smart-splitting',
      title: 'Smart Expense Splitting 🧠',
      subtitle: 'Multiple ways to split, zero confusion',
      description: 'Choose from equal splits, percentages, custom amounts, or let AI suggest the fairest split.',
      icon: 'calculator',
      gradient: ['#43e97b', '#38f9d7'] as [string, string],
      features: [
        'Equal, percentage, or custom splits',
        'AI-powered split suggestions',
        'Real-time balance calculations',
        'Automatic debt tracking'
      ]
    },
    {
      id: 'personal-finance',
      title: 'Personal Finance Mastery 💰',
      subtitle: 'Track your spending and reach your goals',
      description: 'Set budgets, track expenses, and achieve your financial goals with intelligent insights.',
      icon: 'trending-up',
      gradient: ['#ff9a9e', '#fecfef'] as [string, string],
      features: [
        'Smart budget tracking',
        'Spending insights & analytics',
        'Financial goal setting',
        'AI-powered financial coaching'
      ]
    }
  ];

  const handleComplete = async () => {
    try {
      await completeOnboarding();
      onComplete();
    } catch (error) {
      console.error('Failed to complete onboarding:', error);
      Alert.alert('Error', 'Failed to complete onboarding. Please try again.');
    }
  };

  const nextStep = () => {
    if (currentStep < onboardingSteps.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      handleComplete();
    }
  };

  const prevStep = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const currentStepData = onboardingSteps[currentStep];
  const isLastStep = currentStep === onboardingSteps.length - 1;
  const progress = (currentStep + 1) / onboardingSteps.length;

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      
      <LinearGradient
        colors={currentStepData.gradient}
        style={styles.gradient}
      >
        {/* Progress Bar */}
        <View style={styles.progressContainer}>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
          </View>
          <Text style={styles.progressText}>
            {currentStep + 1} of {onboardingSteps.length}
          </Text>
        </View>

        {/* Main Content */}
        <View style={styles.content}>
          {/* Icon */}
          <Animated.View 
            entering={FadeInDown.delay(200)}
            style={styles.iconContainer}
          >
            <BlurView intensity={20} style={styles.iconBlur}>
              <Ionicons name={currentStepData.icon} size={48} color="#FFFFFF" />
            </BlurView>
          </Animated.View>

          {/* Title & Subtitle */}
          <Animated.View 
            entering={FadeInUp.delay(400)}
            style={styles.textContainer}
          >
            <Text style={styles.title}>{currentStepData.title}</Text>
            <Text style={styles.subtitle}>{currentStepData.subtitle}</Text>
            <Text style={styles.description}>{currentStepData.description}</Text>
          </Animated.View>

          {/* Features */}
          <Animated.View 
            entering={FadeInUp.delay(600)}
            style={styles.featuresContainer}
          >
            {currentStepData.features.map((feature, index) => (
              <View key={index} style={styles.featureItem}>
                <View style={styles.featureIcon}>
                  <Ionicons name="checkmark-circle" size={20} color="#10B981" />
                </View>
                <Text style={styles.featureText}>{feature}</Text>
              </View>
            ))}
          </Animated.View>

          {/* Action Button (if exists) */}
          {currentStepData.action && (
            <Animated.View 
              entering={FadeInUp.delay(800)}
              style={styles.actionContainer}
            >
              <TouchableOpacity
                style={styles.actionButton}
                onPress={currentStepData.action.onPress}
              >
                <Text style={styles.actionButtonText}>{currentStepData.action.title}</Text>
                <Text style={styles.actionButtonSubtext}>{currentStepData.action.description}</Text>
              </TouchableOpacity>
            </Animated.View>
          )}
        </View>

        {/* Navigation */}
        <View style={styles.navigation}>
          {/* Back Button */}
          {currentStep > 0 && (
            <TouchableOpacity
              style={styles.navButton}
              onPress={prevStep}
            >
              <Ionicons name="chevron-back" size={24} color="#FFFFFF" />
            </TouchableOpacity>
          )}

          {/* Next/Complete Button */}
          <TouchableOpacity
            style={[styles.navButton, styles.primaryNavButton]}
            onPress={nextStep}
          >
            <Text style={styles.navButtonText}>
              {isLastStep ? 'Get Started' : 'Next'}
            </Text>
            <Ionicons 
              name={isLastStep ? 'rocket' : 'chevron-forward'} 
              size={20} 
              color="#FFFFFF" 
            />
          </TouchableOpacity>
        </View>

        {/* Skip Button */}
        {currentStep < onboardingSteps.length - 1 && (
          <TouchableOpacity
            style={styles.skipButton}
            onPress={handleComplete}
          >
            <Text style={styles.skipButtonText}>Skip</Text>
          </TouchableOpacity>
        )}
      </LinearGradient>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  gradient: {
    flex: 1,
  },
  progressContainer: {
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 20,
  },
  progressBar: {
    height: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    borderRadius: 2,
    marginBottom: 8,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 2,
  },
  progressText: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 14,
    textAlign: 'center',
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: 'center',
  },
  iconContainer: {
    alignItems: 'center',
    marginBottom: 32,
  },
  iconBlur: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  textContainer: {
    alignItems: 'center',
    marginBottom: 40,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 12,
    lineHeight: 34,
  },
  subtitle: {
    fontSize: 18,
    color: 'rgba(255, 255, 255, 0.9)',
    textAlign: 'center',
    marginBottom: 16,
    fontWeight: '600',
  },
  description: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
    lineHeight: 24,
  },
  featuresContainer: {
    marginBottom: 40,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  featureIcon: {
    marginRight: 12,
  },
  featureText: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.9)',
    flex: 1,
  },
  actionContainer: {
    alignItems: 'center',
    marginBottom: 40,
  },
  actionButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 16,
    paddingVertical: 16,
    paddingHorizontal: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  actionButtonSubtext: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  navigation: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingBottom: 40,
  },
  navButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  primaryNavButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderColor: 'rgba(255, 255, 255, 0.9)',
  },
  navButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#667eea',
    marginRight: 8,
  },
  skipButton: {
    position: 'absolute',
    top: 60,
    right: 24,
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  skipButtonText: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 16,
    fontWeight: '500',
  },
});