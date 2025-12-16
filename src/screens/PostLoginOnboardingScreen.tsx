import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
  StatusBar,
  Alert,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  FadeInUp,
  FadeInDown,
  SlideInRight,
  SlideOutLeft,
} from 'react-native-reanimated';
import { useAuthStore } from '../state/useAuthStore';
import { useTheme } from '../context/ThemeContext';
import { usePostOnboardingNavigationStore } from '../state/usePostOnboardingNavigationStore';
import FinoraLoginCharacter from '../components/FinoraLoginCharacter';

const { width, height } = Dimensions.get('window');

interface PostLoginOnboardingScreenProps {
  onComplete?: () => void;
  onAddFirstFriend?: () => void;
  onCreateFirstExpense?: () => void;
}

interface OnboardingStep {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  icon: keyof typeof Ionicons.glyphMap;
  gradient: [string, string];
  features?: string[];
  showActions?: boolean;
}

export default function PostLoginOnboardingScreen({ 
  onComplete, 
  onAddFirstFriend,
  onCreateFirstExpense 
}: PostLoginOnboardingScreenProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const { completeOnboarding, currentUser } = useAuthStore();
  const { colors, isDark } = useTheme();
  const { setPendingIntent } = usePostOnboardingNavigationStore();
  
  console.log('🎯 PostLoginOnboardingScreen rendering');

  // ✅ 3-4 Step Onboarding based on Enhancement Priorities
  // Focus on: Reliability Scores, Key Features, First Action
  const onboardingSteps: OnboardingStep[] = [
    {
      id: 'welcome',
      title: `Welcome, ${currentUser?.name || 'there'}! 🎉`,
      subtitle: 'Your all-in-one financial platform',
      description: 'Finora helps you split expenses, manage finances, and build trusted relationships. Let\'s get you started!',
      icon: 'flash',
      gradient: ['#60A5FA', '#A78BFA'], // Blue to Purple
      features: [
        'Split bills with friends & roommates',
        'Track personal finances & budgets',
        'Find roommates & community',
        'Build your reliability score'
      ]
    },
    {
      id: 'reliability-score',
      title: 'Reliability Score',
      subtitle: 'Your trust score that matters',
      description: 'We track your payment reliability, chore completion, and punctuality to build a unique score that helps you find trustworthy roommates and friends.',
      icon: 'star',
      gradient: ['#8B5CF6', '#EC4899'], // Purple to Pink
      features: [
        'Based on payment history (35%)',
        'Chore completion tracking (25%)',
        'Rideshare punctuality (25%)',
        'Dispute resolution (15%)'
      ]
    },
    {
      id: 'key-features',
      title: 'Key Features',
      subtitle: 'Everything in one place',
      description: 'Manage expenses, personal finances, chores, rideshares, and community connections—all seamlessly integrated.',
      icon: 'apps',
      gradient: ['#10B981', '#06B6D4'], // Green to Cyan
      features: [
        'Billchop: Smart expense splitting',
        'Personal Finance: Budgets & goals',
        'Chores: Task coordination',
        'Community: Marketplace & roommates'
      ]
    },
    {
      id: 'get-started',
      title: "Let's Get Started",
      subtitle: 'Take your first step',
      description: 'Add your first friend to split expenses, or create an expense to see how it works. You can always explore more features later!',
      icon: 'rocket',
      gradient: ['#F59E0B', '#EC4899'], // Amber to Pink
      showActions: true,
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
        {/* Page Indicators */}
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

        {/* Progress Bar */}
        <View style={styles.progressBarContainer}>
          <View style={styles.progressBarBackground}>
            <View style={[styles.progressBarFill, { width: `${progress * 100}%` }]} />
          </View>
        </View>

        {/* Main Content */}
        <Animated.View style={styles.content}>
            {/* Character Icon */}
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

            {/* Title & Subtitle */}
            <Animated.View 
              entering={FadeInUp.delay(400)}
              style={styles.textContainer}
            >
              <Text style={styles.title}>{currentStepData.title}</Text>
              <Text style={styles.subtitle}>{currentStepData.subtitle}</Text>
              <Text style={styles.description}>{currentStepData.description}</Text>
            </Animated.View>

            {/* Features List */}
            {currentStepData.features && (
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
            )}

            {/* Action Buttons (for Get Started step) */}
            {currentStepData.showActions && (
              <Animated.View 
                entering={FadeInUp.delay(800)}
                style={styles.actionsContainer}
              >
                <TouchableOpacity
                  style={styles.actionButton}
                  onPress={() => {
                    // Set navigation intent before completing onboarding
                    setPendingIntent({ type: 'AddFriend' });
                    handleComplete();
                    // Callback will be invoked after onboarding completes
                    if (onAddFirstFriend) {
                      onAddFirstFriend();
                    }
                  }}
                  activeOpacity={0.8}
                >
                  <Ionicons name="person-add" size={20} color="#1F2937" style={styles.actionIcon} />
                  <Text style={styles.actionButtonText}>Add First Friend</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionButton, styles.actionButtonSecondary]}
                  onPress={() => {
                    // Set navigation intent before completing onboarding
                    setPendingIntent({ type: 'BillchopCreate', params: { editExpense: undefined } });
                    handleComplete();
                    // Callback will be invoked after onboarding completes
                    if (onCreateFirstExpense) {
                      onCreateFirstExpense();
                    }
                  }}
                  activeOpacity={0.8}
                >
                  <Ionicons name="receipt" size={20} color="rgba(255, 255, 255, 0.9)" style={styles.actionIcon} />
                  <Text style={[styles.actionButtonText, styles.actionButtonTextSecondary]}>Create Expense</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.skipActionButton}
                  onPress={handleComplete}
                  activeOpacity={0.7}
                >
                  <Text style={styles.skipActionText}>I'll explore on my own</Text>
                </TouchableOpacity>
              </Animated.View>
            )}
        </Animated.View>

        {/* Navigation */}
        <View style={styles.navigation}>
          {/* Back Button */}
          {currentStep > 0 && (
            <TouchableOpacity
              style={styles.navigationButton}
              onPress={prevStep}
              activeOpacity={0.8}
            >
              <Ionicons name="chevron-back" size={24} color="white" />
            </TouchableOpacity>
          )}

          {/* Spacer */}
          {currentStep === 0 && <View style={styles.navigationButton} />}

          {/* Next/Complete Button */}
          {!currentStepData.showActions && (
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
          )}

          {/* Spacer if on last step with actions */}
          {currentStepData.showActions && <View style={styles.navigationButton} />}
        </View>

        {/* Skip Button */}
        {currentStep < onboardingSteps.length - 1 && !currentStepData.showActions && (
          <TouchableOpacity
            style={styles.skipButton}
            onPress={handleComplete}
            activeOpacity={0.7}
          >
            <Text style={styles.skipButtonText}>Skip</Text>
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
  progressBarContainer: {
    position: 'absolute',
    top: 100,
    left: 0,
    right: 0,
    paddingHorizontal: 32,
    zIndex: 10,
  },
  progressBarBackground: {
    height: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 2,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: 'center',
    paddingTop: 140,
    paddingBottom: 120,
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
    marginBottom: 24,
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
  actionsContainer: {
    alignItems: 'center',
    marginTop: 24,
    gap: 12,
  },
  actionButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 16,
    paddingHorizontal: 24,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 200,
    shadowColor: 'rgba(0, 0, 0, 0.15)',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 8,
    elevation: 4,
  },
  actionButtonSecondary: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  actionIcon: {
    marginRight: 8,
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1F2937',
  },
  actionButtonTextSecondary: {
    color: 'rgba(255, 255, 255, 0.9)',
  },
  skipActionButton: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    marginTop: 8,
  },
  skipActionText: {
    fontSize: 14,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.7)',
    textAlign: 'center',
  },
  navigation: {
    position: 'absolute',
    bottom: 60,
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
