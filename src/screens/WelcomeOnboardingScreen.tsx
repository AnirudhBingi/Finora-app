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
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import TopBar from '../components/TopBar';
import Animated, {
  FadeInUp,
  FadeInDown,
  SlideInRight,
  SlideOutLeft,
  FadeOutUp,
  SlideInUp,
  SlideOutUp
} from 'react-native-reanimated';
import { BlurView } from 'expo-blur';
import { useAuthStore } from '../state/useAuthStore';
import { useTheme } from '../context/ThemeContext';
import { 
  BoldCard,
  BoldActionButton,
  BoldMetricCard
} from '../components/UIComponents';
import FinoraLoginCharacter from '../components/FinoraLoginCharacter';

const { width, height } = Dimensions.get('window');

interface OnboardingScreenProps {
  onComplete?: () => void;
}

interface OnboardingStep {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  icon: keyof typeof Ionicons.glyphMap;
  gradient: [string, string];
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
  const { colors, isDark } = useTheme();
  
  console.log('🎯 WelcomeOnboardingScreen rendering');
  
  // Animation values removed - using v2 preset animations instead

  const onboardingSteps: OnboardingStep[] = [
    {
      id: 'welcome',
      title: 'Welcome to Finora',
      subtitle: 'Split expenses, build communities',
      description: 'The all-in-one platform for students and professionals to manage shared expenses, find roommates, and build meaningful connections.',
      icon: 'flash',
      gradient: ['#60A5FA', '#A78BFA'], // Blue to Purple
      features: [
        'Intelligent expense splitting',
        'Roommate & housing search',
        'Community marketplace',
        'Reliability scoring system'
      ]
    },
    {
      id: 'expense-management',
      title: 'Smart Expense Management',
      subtitle: 'Split bills with precision and ease',
      description: 'Track shared expenses, settle debts automatically, and maintain perfect financial transparency with friends and roommates.',
      icon: 'calculator',
      gradient: ['#10B981', '#06B6D4'], // Green to Cyan
      features: [
        'Equal, percentage, and custom splits',
        'Real-time balance calculations',
        'Automated settlement tracking',
        'Receipt scanning and categorization'
      ]
    },
    {
      id: 'community-features',
      title: 'Community & Housing',
      subtitle: 'Find your perfect living situation',
      description: 'Connect with potential roommates, browse housing options, and discover local community events and opportunities.',
      icon: 'home',
      gradient: ['#F59E0B', '#EC4899'], // Amber to Pink
      features: [
        'Roommate compatibility matching',
        'Housing search and listings',
        'Community event discovery',
        'Trust and reliability ratings'
      ]
    },
    {
      id: 'reliability-scoring',
      title: 'Reliability Scoring',
      subtitle: 'Build trust through consistent actions',
      description: 'Our unique scoring system tracks payment reliability and task completion to help you find dependable roommates and friends.',
      icon: 'star',
      gradient: ['#8B5CF6', '#EC4899'], // Purple to Pink
      features: [
        'Payment reliability tracking',
        'Task completion monitoring',
        'Transparent scoring system',
        'Trust-based matching'
      ]
    },
    {
      id: 'personal-finance',
      title: 'Personal Finance Tools',
      subtitle: 'Take control of your financial future',
      description: 'Set budgets, track spending patterns, and achieve your financial goals with intelligent insights and personalized recommendations.',
      icon: 'trending-up',
      gradient: ['#06B6D4', '#0EA5E9'], // Cyan to Blue
      features: [
        'Smart budget management',
        'Spending analytics and insights',
        'Financial goal tracking',
        'Personalized recommendations'
      ]
    }
  ];

  const handleComplete = async () => {
    try {
      await completeOnboarding();
      if (onComplete) {
        onComplete();
      }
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
    <View style={styles.container}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
      
      <LinearGradient
        colors={currentStepData.gradient}
        style={styles.gradient}
      >
        {/* Page Indicators - Clean Dots */}
        <View style={styles.pageIndicators}>
          {onboardingSteps.map((_, index) => (
            <View
              key={index}
              style={[
                styles.pageDot,
                {
                  backgroundColor: index === currentStep 
                    ? 'rgba(255, 255, 255, 0.9)' 
                    : 'rgba(255, 255, 255, 0.3)',
                  transform: [{ scale: index === currentStep ? 1.2 : 1 }]
                }
              ]}
            />
          ))}
        </View>

        {/* Main Content */}
        <View style={styles.content}>
          {/* Finora Character - Professional Animation */}
          <Animated.View 
            entering={FadeInUp.delay(200)}
            style={styles.characterContainer}
          >
            <FinoraLoginCharacter
              state="idle"
              size="large"
              showText={false}
            />
          </Animated.View>

          {/* Title & Subtitle with Unique Typography */}
          <Animated.View 
            entering={FadeInUp.delay(400)}
            style={styles.textContainer}
          >
            <Text style={styles.title}>{currentStepData.title}</Text>
            <Text style={styles.subtitle}>{currentStepData.subtitle}</Text>
            <Text style={styles.description}>{currentStepData.description}</Text>
          </Animated.View>

          {/* Features with Unique Layout */}
          <Animated.View 
            entering={FadeInUp.delay(600)}
            style={styles.featuresContainer}
          >
            {currentStepData.features.map((feature, index) => (
              <View key={index} style={styles.featureItem}>
                <View style={styles.featureIcon}>
                  <Ionicons name="checkmark-circle" size={18} color="rgba(255, 255, 255, 0.9)" />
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
                activeOpacity={0.8}
              >
                <Text style={styles.actionButtonText}>{currentStepData.action.title}</Text>
                <Text style={styles.actionButtonSubtext}>{currentStepData.action.description}</Text>
              </TouchableOpacity>
            </Animated.View>
          )}
        </View>

        {/* Navigation - Clean & Ergonomic */}
        <View style={styles.navigation}>
          {/* Back Button - Only show when not first step */}
          {currentStep > 0 && (
            <TouchableOpacity
              style={styles.navigationButton}
              onPress={prevStep}
              activeOpacity={0.8}
            >
              <Ionicons name="chevron-back" size={24} color="white" />
            </TouchableOpacity>
          )}

          {/* Next/Complete Button - Primary Action */}
          <TouchableOpacity
            style={styles.primaryButton}
            onPress={nextStep}
            activeOpacity={0.9}
          >
            <View style={styles.primaryButtonContent}>
              <Text style={styles.primaryButtonText}>
                {isLastStep ? 'Get Started' : 'Next'}
              </Text>
              <View style={styles.primaryButtonIcon}>
                <Ionicons 
                  name={isLastStep ? 'rocket' : 'chevron-forward'} 
                  size={20} 
                  color="white" 
                />
              </View>
            </View>
          </TouchableOpacity>
        </View>

        {/* Skip Button - Subtle & Accessible */}
        {currentStep < onboardingSteps.length - 1 && (
          <TouchableOpacity
            style={styles.skipButton}
            onPress={handleComplete}
            activeOpacity={0.7}
          >
            <Text style={styles.skipButtonText}>Skip Onboarding</Text>
          </TouchableOpacity>
        )}
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  gradient: {
    flex: 1,
  },
  pageIndicators: {
    position: 'absolute',
    top: 60,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
    gap: 8,
  },
  pageDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    justifyContent: 'center',
    paddingTop: 100, // Account for page indicators
  },
  characterContainer: {
    alignItems: 'center',
    marginBottom: 40,
  },
  textContainer: {
    alignItems: 'center',
    marginBottom: 32,
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.95)',
    textAlign: 'center',
    marginBottom: 12,
    letterSpacing: 0.5,
  },
  subtitle: {
    fontSize: 20,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.9)',
    textAlign: 'center',
    marginBottom: 16,
    letterSpacing: 0.3,
  },
  description: {
    fontSize: 16,
    fontWeight: '400',
    color: 'rgba(255, 255, 255, 0.85)',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 32,
    paddingHorizontal: 8,
  },
  featuresContainer: {
    marginBottom: 32,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    paddingHorizontal: 8,
  },
  featureIcon: {
    marginRight: 16,
    width: 24,
    alignItems: 'center',
  },
  featureText: {
    fontSize: 16,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.9)',
    flex: 1,
    lineHeight: 22,
  },
  actionContainer: {
    alignItems: 'center',
    marginBottom: 32,
  },
  actionButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 16,
            paddingHorizontal: 16, // Reduced from 24 for better screen utilization
    paddingVertical: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.9)', // Changed to white for light mode
    marginBottom: 4,
  },
  actionButtonSubtext: {
    fontSize: 14,
    fontWeight: '400',
    color: 'rgba(255, 255, 255, 0.8)',
  },
  navigation: {
    position: 'absolute',
    bottom: 80,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  navigationButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  primaryButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 24,
    paddingHorizontal: 24,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: 'rgba(0, 0, 0, 0.15)',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 8,
    elevation: 4,
    minWidth: 120,
  },
  primaryButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1F2937',
    marginRight: 8,
  },
  primaryButtonIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(31, 41, 55, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipButton: {
    position: 'absolute',
    top: 60,
    right: 24,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    minHeight: 40,
  },
  skipButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.9)',
    textAlign: 'center',
  },
});