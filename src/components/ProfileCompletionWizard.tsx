import React, { useState } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  TextInput,
  Platform,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInUp, SlideInRight, SlideOutLeft } from 'react-native-reanimated';
import { BlurView } from 'expo-blur';
import { useTheme } from '../context/ThemeContext';
import CurrencySelectionModal from './CurrencySelectionModal';
import UserIntentSelector, { UserIntent } from './UserIntentSelector';
import { useAuthStore } from '../state/useAuthStore';
import { useProfileStore } from '../state/stores/useProfileStore';

// Currency type for compatibility
interface Currency {
  code: string;
  name: string;
  symbol: string;
  flag?: string;
}

const { height } = Dimensions.get('window');

export interface ProfileCompletionWizardProps {
  visible: boolean;
  onComplete: () => void;
  onSkip: () => void;
  userId: string;
  userName: string;
}

interface WizardStep {
  id: string;
  title: string;
  subtitle: string;
  icon: keyof typeof Ionicons.glyphMap;
  gradient: [string, string];
  isOptional?: boolean;
}

export default function ProfileCompletionWizard({
  visible,
  onComplete,
  onSkip,
  userId,
  userName,
}: ProfileCompletionWizardProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const { colors, isDark } = useTheme();
  const { updateUserProfile } = useAuthStore();
  const { updateSettings } = useProfileStore();

  // Form state
  const [userIntent, setUserIntent] = useState<UserIntent | null>(null);
  const [selectedCurrency, setSelectedCurrency] = useState<Currency | null>(null);
  const [location, setLocation] = useState('');
  const [timezone, setTimezone] = useState('');
  const [bio, setBio] = useState('');
  const [interests, setInterests] = useState<string[]>([]);
  const [showCurrencyModal, setShowCurrencyModal] = useState(false);
  const [saving, setSaving] = useState(false);

  const steps: WizardStep[] = [
    {
      id: 'intent',
      title: 'What Brings You Here?',
      subtitle: "We'll customize your experience",
      icon: 'compass',
      gradient: ['#8B5CF6', '#EC4899'],
    },
    {
      id: 'currency',
      title: 'Choose Your Currency',
      subtitle: 'Essential for accurate expense tracking',
      icon: 'cash',
      gradient: ['#F59E0B', '#EC4899'],
    },
    {
      id: 'location',
      title: 'Set Your Location',
      subtitle: 'Help us customize your experience',
      icon: 'location',
      gradient: ['#10B981', '#06B6D4'],
      isOptional: true,
    },
    {
      id: 'personalize',
      title: 'Personal Touches',
      subtitle: 'Add bio and interests (optional)',
      icon: 'heart',
      gradient: ['#EC4899', '#8B5CF6'],
      isOptional: true,
    },
  ];

  const currentStepData = steps[currentStep];
  const isLastStep = currentStep === steps.length - 1;
  const progress = ((currentStep + 1) / steps.length) * 100;

  const availableInterests = [
    'Travel', 'Food', 'Sports', 'Music', 'Gaming',
    'Fitness', 'Reading', 'Technology', 'Art', 'Photography',
    'Cooking', 'Movies', 'Fashion', 'Nature', 'Finance',
  ];

  const toggleInterest = (interest: string) => {
    setInterests((prev) =>
      prev.includes(interest)
        ? prev.filter((i) => i !== interest)
        : [...prev, interest]
    );
  };

  const handleNext = async () => {
    // Save data for current step
    if (currentStep === 0 && userIntent) {
      // Save user intent
      setSaving(true);
      try {
        await updateUserProfile(userId, {
          useCase: userIntent,
        } as any);
      } catch (error) {
        console.error('Failed to save user intent:', error);
      }
      setSaving(false);
    }

    if (currentStep === 1 && selectedCurrency) {
      // Save currency
      setSaving(true);
      try {
        await updateUserProfile(userId, {
          preferences: {
            currency: selectedCurrency.code,
            language: 'en',
            notifications: {
              email: true,
              sms: true,
              push: true,
            },
            privacySettings: {
              showInCommunity: true,
              showDependencyScore: true,
              showActivityLevel: true,
              allowSearchByEmailName: true,
              profileVisibility: 'friends',
              expenseVisibility: 'friends',
            },
          },
        } as any);
        
        // Mark onboarding action as complete
        try {
          const { markActionComplete } = await import('../utils/onboardingState');
          await markActionComplete(userId, 'set-currency');
        } catch (error) {
          console.warn('⚠️ Failed to mark set-currency action as complete:', error);
          // Don't fail the currency save if onboarding state update fails
        }
      } catch (error) {
        console.error('Failed to save currency:', error);
      }
      setSaving(false);
    }

    if (currentStep === 2 && location) {
      // Save location
      setSaving(true);
      try {
        await updateUserProfile(userId, {
          location,
        } as any);
      } catch (error) {
        console.error('Failed to save location:', error);
      }
      setSaving(false);
    }

    if (currentStep === 3) {
      // Save bio and interests
      setSaving(true);
      try {
        await updateUserProfile(userId, {
          bio,
          interests,
        } as any);
      } catch (error) {
        console.error('Failed to save profile:', error);
      }
      setSaving(false);
    }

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

  const handleSkipStep = () => {
    if (isLastStep || currentStepData.isOptional) {
      if (isLastStep) {
        onComplete();
      } else {
        setCurrentStep(currentStep + 1);
      }
    }
  };

  const canProceed = () => {
    switch (currentStep) {
      case 0:
        return !!userIntent; // Intent required
      case 1:
        return !!selectedCurrency; // Currency required
      case 2:
        return true; // Location optional
      case 3:
        return true; // Bio/interests optional
      default:
        return true;
    }
  };

  const renderStepContent = () => {
    switch (currentStep) {
      case 0:
        // User Intent
        return (
          <Animated.View
            key="intent"
            entering={SlideInRight.duration(300)}
            style={styles.stepContent}
          >
            <UserIntentSelector
              onSelect={setUserIntent}
              selectedIntent={userIntent || undefined}
            />
          </Animated.View>
        );

      case 1:
        // Currency Selection
        return (
          <Animated.View
            key="currency"
            entering={SlideInRight.duration(300)}
            style={styles.stepContent}
          >
            <Text style={[styles.stepTitle, { color: colors.textPrimary }]}>
              What's Your Primary Currency?
            </Text>
            <Text style={[styles.stepDescription, { color: colors.textTertiary }]}>
              This will be used for all your expense tracking and financial reports.
            </Text>

            {selectedCurrency ? (
              <View style={[styles.selectedCurrencyCard, { backgroundColor: colors.surface }]}>
                <Text style={styles.selectedCurrencyFlag}>{selectedCurrency.flag}</Text>
                <View style={styles.selectedCurrencyInfo}>
                  <Text style={[styles.selectedCurrencyName, { color: colors.textPrimary }]}>
                    {selectedCurrency.name}
                  </Text>
                  <Text style={[styles.selectedCurrencyCode, { color: colors.textTertiary }]}>
                    {selectedCurrency.code} • {selectedCurrency.symbol}
                  </Text>
                </View>
                <TouchableOpacity
                  style={[styles.changeButton, { backgroundColor: colors.primary }]}
                  onPress={() => setShowCurrencyModal(true)}
                >
                  <Text style={styles.changeButtonText}>Change</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity
                style={[styles.selectCurrencyButton, { backgroundColor: colors.primary }]}
                onPress={() => setShowCurrencyModal(true)}
              >
                <Ionicons name="cash" size={24} color="white" />
                <Text style={styles.selectCurrencyText}>Select Currency</Text>
              </TouchableOpacity>
            )}

            <View style={[styles.infoBox, { backgroundColor: colors.surfaceVariant }]}>
              <Ionicons name="information-circle" size={20} color={colors.primary} />
              <Text style={[styles.infoText, { color: colors.textTertiary }]}>
                You can change this later in Settings
              </Text>
            </View>
          </Animated.View>
        );

      case 2:
        // Location
        return (
          <Animated.View
            key="location"
            entering={SlideInRight.duration(300)}
            style={styles.stepContent}
          >
            <Text style={[styles.stepTitle, { color: colors.textPrimary }]}>
              Where Are You Based?
            </Text>
            <Text style={[styles.stepDescription, { color: colors.textTertiary }]}>
              This helps us show you relevant community features and local events.
            </Text>

            <View style={[styles.inputContainer, { backgroundColor: colors.surface }]}>
              <Ionicons name="location" size={20} color={colors.textSecondary} />
              <TextInput
                style={[styles.input, { color: colors.textPrimary }]}
                placeholder="City, Country (e.g., New York, USA)"
                placeholderTextColor={colors.textTertiary}
                value={location}
                onChangeText={setLocation}
                autoCapitalize="words"
              />
            </View>

            <View style={[styles.infoBox, { backgroundColor: colors.surfaceVariant }]}>
              <Ionicons name="shield-checkmark" size={20} color={colors.success} />
              <Text style={[styles.infoText, { color: colors.textTertiary }]}>
                Your location is optional and used only to enhance your experience
              </Text>
            </View>
          </Animated.View>
        );

      case 3:
        // Personalization
        return (
          <Animated.View
            key="personalize"
            entering={SlideInRight.duration(300)}
            style={styles.stepContent}
          >
            <Text style={[styles.stepTitle, { color: colors.textPrimary }]}>
              Tell Us About Yourself
            </Text>
            <Text style={[styles.stepDescription, { color: colors.textTertiary }]}>
              Help your friends and community get to know you better.
            </Text>

            <View style={[styles.inputContainer, { backgroundColor: colors.surface }]}>
              <Ionicons name="create" size={20} color={colors.textSecondary} />
              <TextInput
                style={[styles.input, styles.bioInput, { color: colors.textPrimary }]}
                placeholder="Write a short bio (optional)"
                placeholderTextColor={colors.textTertiary}
                value={bio}
                onChangeText={setBio}
                multiline
                numberOfLines={3}
                maxLength={200}
              />
            </View>

            <Text style={[styles.interestsTitle, { color: colors.textPrimary }]}>
              Select Your Interests (Optional)
            </Text>
            <View style={styles.interestsGrid}>
              {availableInterests.map((interest) => (
                <TouchableOpacity
                  key={interest}
                  style={[
                    styles.interestChip,
                    {
                      backgroundColor: interests.includes(interest)
                        ? colors.primary
                        : colors.surfaceVariant,
                      borderColor: interests.includes(interest)
                        ? colors.primary
                        : colors.border,
                    },
                  ]}
                  onPress={() => toggleInterest(interest)}
                >
                  <Text
                    style={[
                      styles.interestText,
                      {
                        color: interests.includes(interest)
                          ? 'white'
                          : colors.textSecondary,
                      },
                    ]}
                  >
                    {interest}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={[styles.infoBox, { backgroundColor: colors.surfaceVariant }]}>
              <Ionicons name="people" size={20} color={colors.primary} />
              <Text style={[styles.infoText, { color: colors.textTertiary }]}>
                This helps match you with like-minded people in the community
              </Text>
            </View>
          </Animated.View>
        );

      default:
        return null;
    }
  };

  if (!visible) return null;

  return (
    <>
      <Modal
        visible={visible && !showCurrencyModal}
        animationType="fade"
        transparent
        statusBarTranslucent
        onRequestClose={onSkip}
      >
        <BlurView
          intensity={Platform.OS === 'ios' ? 20 : 50}
          tint={isDark ? 'dark' : 'light'}
          style={styles.blurContainer}
        >
          <View style={styles.modalContainer}>
            <Animated.View
              entering={FadeInUp.duration(500)}
              style={[
                styles.contentContainer,
                { backgroundColor: colors.background },
              ]}
            >
              {/* Header */}
              <LinearGradient
                colors={currentStepData.gradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.header}
              >
                {/* Progress Bar */}
                <View style={styles.progressContainer}>
                  <View style={[styles.progressBarBg, { backgroundColor: 'rgba(255,255,255,0.3)' }]}>
                    <Animated.View
                      style={[
                        styles.progressBarFill,
                        { width: `${progress}%`, backgroundColor: 'white' },
                      ]}
                    />
                  </View>
                  <Text style={styles.progressText}>
                    Step {currentStep + 1} of {steps.length}
                  </Text>
                </View>

                {/* Skip Button */}
                {(currentStepData.isOptional || currentStep === 0) && (
                  <TouchableOpacity style={styles.skipButton} onPress={handleSkipStep}>
                    <Text style={styles.skipButtonText}>
                      {isLastStep ? 'Skip All' : 'Skip'}
                    </Text>
                  </TouchableOpacity>
                )}

                {/* Header Content */}
                <View style={styles.headerContent}>
                  <View style={styles.headerIconContainer}>
                    <Ionicons name={currentStepData.icon} size={40} color="white" />
                  </View>
                  <Text style={styles.headerTitle}>{currentStepData.title}</Text>
                  <Text style={styles.headerSubtitle}>{currentStepData.subtitle}</Text>
                </View>
              </LinearGradient>

              {/* Content */}
              <ScrollView
                style={styles.scrollView}
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
              >
                {renderStepContent()}
              </ScrollView>

              {/* Footer Navigation */}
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
                      disabled={saving}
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
                      { backgroundColor: canProceed() ? colors.primary : colors.surfaceVariant },
                      currentStep === 0 && styles.singleButton,
                    ]}
                    onPress={handleNext}
                    disabled={!canProceed() || saving}
                  >
                    {saving ? (
                      <Text style={[styles.nextButtonText, { opacity: 0.7 }]}>Saving...</Text>
                    ) : (
                      <>
                        <Text style={styles.nextButtonText}>
                          {isLastStep ? 'Complete Profile' : 'Next'}
                        </Text>
                        <Ionicons
                          name={isLastStep ? 'checkmark-circle' : 'chevron-forward'}
                          size={20}
                          color="white"
                        />
                      </>
                    )}
                  </TouchableOpacity>
                </View>

                {/* Completion Progress */}
                <View style={styles.progressInfo}>
                  <Text style={[styles.progressInfoText, { color: colors.textTertiary }]}>
                    {Math.round(progress)}% complete
                  </Text>
                </View>
              </View>
            </Animated.View>
          </View>
        </BlurView>
      </Modal>

      {/* Currency Selection Modal - Using existing component */}
      <CurrencySelectionModal
        visible={showCurrencyModal}
        userId={userId}
        currentCurrency={selectedCurrency?.code || 'USD'}
        type="primary"
        onClose={() => setShowCurrencyModal(false)}
        onCurrencyUpdated={(currency) => {
          setSelectedCurrency({ code: currency, name: currency, symbol: currency });
          setShowCurrencyModal(false);
        }}
      />
    </>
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
    maxHeight: height * 0.85,
    borderRadius: 24,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.3,
    shadowRadius: 30,
    elevation: 15,
  },
  header: {
    paddingTop: 60,
    paddingBottom: 24,
    paddingHorizontal: 20,
  },
  progressContainer: {
    position: 'absolute',
    top: 20,
    left: 20,
    right: 20,
    gap: 6,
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
    fontSize: 11,
    color: 'white',
    fontWeight: '600',
    opacity: 0.9,
  },
  skipButton: {
    position: 'absolute',
    top: 20,
    right: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  skipButtonText: {
    fontSize: 12,
    color: 'white',
    fontWeight: '600',
  },
  headerContent: {
    alignItems: 'center',
  },
  headerIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: 'white',
    marginBottom: 6,
    textAlign: 'center',
  },
  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.9)',
    textAlign: 'center',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
  },
  stepContent: {
    minHeight: 200,
  },
  welcomeContent: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  welcomeTitle: {
    fontSize: 28,
    fontWeight: '700',
    marginTop: 20,
    marginBottom: 12,
    textAlign: 'center',
  },
  welcomeText: {
    fontSize: 16,
    lineHeight: 24,
    textAlign: 'center',
    marginBottom: 20,
    paddingHorizontal: 20,
  },
  welcomeSubtext: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 16,
  },
  benefitsList: {
    alignSelf: 'stretch',
    paddingHorizontal: 20,
    gap: 12,
  },
  benefitItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  benefitText: {
    fontSize: 15,
    lineHeight: 20,
  },
  stepTitle: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 12,
    textAlign: 'center',
  },
  stepDescription: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    marginBottom: 24,
    paddingHorizontal: 10,
  },
  selectedCurrencyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    borderRadius: 16,
    marginBottom: 16,
    gap: 12,
  },
  selectedCurrencyFlag: {
    fontSize: 40,
  },
  selectedCurrencyInfo: {
    flex: 1,
  },
  selectedCurrencyName: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 4,
  },
  selectedCurrencyCode: {
    fontSize: 14,
  },
  changeButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  changeButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: 'white',
  },
  selectCurrencyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    borderRadius: 16,
    gap: 12,
    marginBottom: 16,
  },
  selectCurrencyText: {
    fontSize: 18,
    fontWeight: '700',
    color: 'white',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    gap: 12,
    marginBottom: 16,
  },
  input: {
    flex: 1,
    fontSize: 16,
    padding: 0,
  },
  bioInput: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  interestsTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  interestsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  interestChip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 2,
  },
  interestText: {
    fontSize: 14,
    fontWeight: '600',
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 12,
    gap: 10,
  },
  infoText: {
    fontSize: 13,
    lineHeight: 18,
    flex: 1,
  },
  footer: {
    borderTopWidth: 1,
    padding: 16,
  },
  navigationButtons: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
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
  progressInfo: {
    alignItems: 'center',
  },
  progressInfoText: {
    fontSize: 12,
    fontWeight: '600',
  },
});

