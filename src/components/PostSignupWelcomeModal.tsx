import React, { useState } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  ScrollView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  FadeInUp,
  FadeOutDown,
  SlideInRight,
  SlideOutLeft,
} from 'react-native-reanimated';
import { BlurView } from 'expo-blur';
import { useTheme } from '../context/ThemeContext';
import FinoraLoginCharacter from './FinoraLoginCharacter';

const { width, height } = Dimensions.get('window');

export interface WelcomeWizardModalProps {
  visible: boolean;
  userName: string;
  onComplete: () => void;
  onSkip: () => void;
  onNavigateToUserGuide: () => void;
  onNavigateToChecklist: () => void;
  onAddFirstFriend: () => void;
  onCreateFirstExpense: () => void;
}

interface WizardStep {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  icon: keyof typeof Ionicons.glyphMap;
  gradient: [string, string];
  actions?: {
    primary?: {
      label: string;
      onPress: () => void;
      icon: keyof typeof Ionicons.glyphMap;
    };
    secondary?: {
      label: string;
      onPress: () => void;
      icon: keyof typeof Ionicons.glyphMap;
    };
  };
}

export default function WelcomeWizardModal({
  visible,
  userName,
  onComplete,
  onSkip,
  onNavigateToUserGuide,
  onNavigateToChecklist,
  onAddFirstFriend,
  onCreateFirstExpense,
}: WelcomeWizardModalProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const { colors, isDark } = useTheme();

  const steps: WizardStep[] = [
    {
      id: 'welcome',
      title: `Welcome, ${userName}! 🎉`,
      subtitle: "You're all set to start splitting smarter",
      description: "Let's take a quick tour to help you make the most of your new account. This will only take a minute!",
      icon: 'sparkles',
      gradient: ['#60A5FA', '#A78BFA'],
    },
    {
      id: 'features',
      title: 'Everything You Need',
      subtitle: 'Split bills, track expenses, and more',
      description: "• Split expenses with friends and roommates\n• Track your personal spending\n• Manage group finances effortlessly\n• Get AI-powered financial insights\n• Settle balances automatically",
      icon: 'grid',
      gradient: ['#10B981', '#06B6D4'],
    },
    {
      id: 'quick-setup',
      title: 'Quick Setup',
      subtitle: "Let's get you started",
      description: "We've prepared a personalized checklist and user guide to help you master all features. Ready to take action?",
      icon: 'checkmark-done-circle',
      gradient: ['#F59E0B', '#EC4899'],
      actions: {
        primary: {
          label: 'Add First Friend',
          onPress: onAddFirstFriend,
          icon: 'person-add',
        },
        secondary: {
          label: 'Create Expense',
          onPress: onCreateFirstExpense,
          icon: 'add-circle',
        },
      },
    },
  ];

  const currentStepData = steps[currentStep];
  const isLastStep = currentStep === steps.length - 1;
  const progress = ((currentStep + 1) / steps.length) * 100;

  const handleNext = () => {
    if (isLastStep) {
      onComplete();
    } else {
      setCurrentStep(currentStep + 1);
    }
  };

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleSkip = () => {
    onSkip();
  };

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent
      statusBarTranslucent
      onRequestClose={handleSkip}
    >
      <BlurView
        intensity={Platform.OS === 'ios' ? 20 : 50}
        tint={isDark ? 'dark' : 'light'}
        style={styles.blurContainer}
      >
        <View style={styles.modalContainer}>
          <Animated.View
            entering={FadeInUp.duration(500)}
            exiting={FadeOutDown.duration(300)}
            style={[
              styles.contentContainer,
              { backgroundColor: colors.surface },
            ]}
          >
            {/* Header with gradient */}
            <LinearGradient
              colors={currentStepData.gradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.header}
            >
              {/* Progress indicator */}
              <View style={styles.progressContainer}>
                <View style={[styles.progressBarBg, { backgroundColor: 'rgba(255,255,255,0.3)' }]}>
                  <Animated.View
                    style={[
                      styles.progressBarFill,
                      {
                        width: `${progress}%`,
                        backgroundColor: 'white',
                      },
                    ]}
                  />
                </View>
                <Text style={styles.progressText}>
                  Step {currentStep + 1} of {steps.length}
                </Text>
              </View>

              {/* Skip button */}
              {!isLastStep && (
                <TouchableOpacity style={styles.skipButton} onPress={handleSkip}>
                  <Text style={styles.skipButtonText}>Skip</Text>
                  <Ionicons name="close" size={16} color="white" />
                </TouchableOpacity>
              )}

              {/* Character */}
              <View style={styles.characterContainer}>
                <FinoraLoginCharacter
                  state="success"
                  size="medium"
                  showText={false}
                />
              </View>

              {/* Icon */}
              <View style={styles.iconContainer}>
                <Ionicons name={currentStepData.icon} size={48} color="white" />
              </View>
            </LinearGradient>

            {/* Content */}
            <ScrollView
              style={styles.contentScroll}
              contentContainerStyle={styles.contentScrollInner}
              showsVerticalScrollIndicator={false}
            >
              <Animated.View
                key={currentStep}
                entering={SlideInRight.duration(300)}
                exiting={SlideOutLeft.duration(200)}
              >
                <Text style={[styles.title, { color: colors.textPrimary }]}>
                  {currentStepData.title}
                </Text>
                <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
                  {currentStepData.subtitle}
                </Text>
                <Text style={[styles.description, { color: colors.textTertiary }]}>
                  {currentStepData.description}
                </Text>

                {/* Action buttons for quick setup */}
                {currentStepData.actions && (
                  <View style={styles.actionsContainer}>
                    {currentStepData.actions.primary && (
                      <TouchableOpacity
                        style={[
                          styles.actionButton,
                          styles.primaryActionButton,
                          { backgroundColor: colors.primary },
                        ]}
                        onPress={currentStepData.actions.primary.onPress}
                      >
                        <Ionicons
                          name={currentStepData.actions.primary.icon}
                          size={20}
                          color="white"
                        />
                        <Text style={styles.actionButtonText}>
                          {currentStepData.actions.primary.label}
                        </Text>
                      </TouchableOpacity>
                    )}
                    {currentStepData.actions.secondary && (
                      <TouchableOpacity
                        style={[
                          styles.actionButton,
                          styles.secondaryActionButton,
                          {
                            backgroundColor: colors.surfaceVariant,
                            borderColor: colors.border,
                          },
                        ]}
                        onPress={currentStepData.actions.secondary.onPress}
                      >
                        <Ionicons
                          name={currentStepData.actions.secondary.icon}
                          size={20}
                          color={colors.primary}
                        />
                        <Text
                          style={[
                            styles.actionButtonText,
                            { color: colors.textPrimary },
                          ]}
                        >
                          {currentStepData.actions.secondary.label}
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>
                )}

                {/* Quick links for last step */}
                {isLastStep && (
                  <View style={styles.quickLinksContainer}>
                    <Text style={[styles.quickLinksTitle, { color: colors.textSecondary }]}>
                      Or explore on your own:
                    </Text>
                    
                    <TouchableOpacity
                      style={[
                        styles.quickLinkButton,
                        {
                          backgroundColor: colors.surfaceVariant,
                          borderColor: colors.border,
                        },
                      ]}
                      onPress={onNavigateToUserGuide}
                    >
                      <Ionicons name="book" size={20} color={colors.primary} />
                      <Text style={[styles.quickLinkText, { color: colors.textPrimary }]}>
                        View User Guide
                      </Text>
                      <Ionicons name="chevron-forward" size={16} color={colors.textTertiary} />
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[
                        styles.quickLinkButton,
                        {
                          backgroundColor: colors.surfaceVariant,
                          borderColor: colors.border,
                        },
                      ]}
                      onPress={onNavigateToChecklist}
                    >
                      <Ionicons name="list" size={20} color={colors.primary} />
                      <Text style={[styles.quickLinkText, { color: colors.textPrimary }]}>
                        Onboarding Checklist
                      </Text>
                      <Ionicons name="chevron-forward" size={16} color={colors.textTertiary} />
                    </TouchableOpacity>
                  </View>
                )}
              </Animated.View>
            </ScrollView>

            {/* Navigation Footer */}
            <View style={[styles.footer, { borderTopColor: colors.border }]}>
              <View style={styles.navigationButtons}>
                {currentStep > 0 && (
                  <TouchableOpacity
                    style={[
                      styles.navButton,
                      styles.backButton,
                      { borderColor: colors.border },
                    ]}
                    onPress={handleBack}
                  >
                    <Ionicons name="chevron-back" size={20} color={colors.textSecondary} />
                    <Text style={[styles.navButtonText, { color: colors.textSecondary }]}>
                      Back
                    </Text>
                  </TouchableOpacity>
                )}

                <TouchableOpacity
                  style={[
                    styles.navButton,
                    styles.nextButton,
                    { backgroundColor: colors.primary },
                    currentStep === 0 && styles.singleButton,
                  ]}
                  onPress={handleNext}
                >
                  <Text style={styles.nextButtonText}>
                    {isLastStep ? 'Get Started' : 'Next'}
                  </Text>
                  <Ionicons
                    name={isLastStep ? 'checkmark-circle' : 'chevron-forward'}
                    size={20}
                    color="white"
                  />
                </TouchableOpacity>
              </View>
            </View>
          </Animated.View>
        </View>
      </BlurView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  blurContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    width: '100%',
  },
  contentContainer: {
    width: '100%',
    maxWidth: 500,
    borderRadius: 24,
    overflow: 'hidden',
    maxHeight: height * 0.85,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.3,
    shadowRadius: 30,
    elevation: 15,
  },
  header: {
    paddingTop: 60,
    paddingBottom: 30,
    paddingHorizontal: 24,
    alignItems: 'center',
  },
  progressContainer: {
    position: 'absolute',
    top: 20,
    left: 24,
    right: 24,
    alignItems: 'center',
    gap: 8,
  },
  progressBarBg: {
    width: '100%',
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 2,
  },
  progressText: {
    fontSize: 12,
    color: 'white',
    fontWeight: '600',
    opacity: 0.9,
  },
  skipButton: {
    position: 'absolute',
    top: 20,
    right: 24,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    gap: 4,
  },
  skipButtonText: {
    fontSize: 12,
    color: 'white',
    fontWeight: '600',
  },
  characterContainer: {
    marginBottom: 16,
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  contentScroll: {
    flex: 1,
  },
  contentScrollInner: {
    padding: 24,
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 16,
    textAlign: 'center',
  },
  description: {
    fontSize: 15,
    lineHeight: 24,
    textAlign: 'center',
    marginBottom: 24,
  },
  actionsContainer: {
    gap: 12,
    marginTop: 8,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 16,
    gap: 10,
  },
  primaryActionButton: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  secondaryActionButton: {
    borderWidth: 2,
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
  },
  quickLinksContainer: {
    marginTop: 24,
    gap: 12,
  },
  quickLinksTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
    textAlign: 'center',
  },
  quickLinkButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    gap: 12,
  },
  quickLinkText: {
    fontSize: 15,
    fontWeight: '600',
    flex: 1,
  },
  footer: {
    borderTopWidth: 1,
    padding: 16,
  },
  navigationButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  navButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 12,
    gap: 8,
  },
  backButton: {
    flex: 1,
    borderWidth: 2,
  },
  nextButton: {
    flex: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  singleButton: {
    flex: 1,
  },
  navButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  nextButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: 'white',
  },
});

