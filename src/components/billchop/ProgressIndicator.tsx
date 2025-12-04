/**
 * ProgressIndicator - Visual progress for multi-step wizard
 * 
 * Shows current step with dots (●●○) and step label
 */

import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import Animated, { 
  useAnimatedStyle, 
  withSpring,
  withTiming 
} from 'react-native-reanimated';
import { useTheme } from '../../context/ThemeContext';
import { SPACING, FONT_SIZES, RADIUS, ANIMATION } from '../../constants/designTokens';

interface ProgressIndicatorProps {
  currentStep: 1 | 2 | 3;
  totalSteps?: number;
  stepLabels?: string[];
  completedSteps?: Set<number>;
  onStepPress?: (step: number) => void;
  allowJumpToCompleted?: boolean;
}

export const ProgressIndicator: React.FC<ProgressIndicatorProps> = ({
  currentStep,
  totalSteps = 3,
  stepLabels = ['Amount & Title', 'People', 'Review'],
  completedSteps = new Set(),
  onStepPress,
  allowJumpToCompleted = true,
}) => {
  const { colors } = useTheme();

  const canJumpToStep = (step: number): boolean => {
    if (!allowJumpToCompleted) return false;
    return completedSteps.has(step) || step === currentStep;
  };

  const getStepState = (step: number): 'completed' | 'current' | 'upcoming' => {
    if (completedSteps.has(step) && step !== currentStep) return 'completed';
    if (step === currentStep) return 'current';
    return 'upcoming';
  };

  return (
    <View style={styles.container}>
      {/* Progress Dots */}
      <View style={styles.dotsContainer}>
        {Array.from({ length: totalSteps }, (_, index) => {
          const stepNumber = index + 1;
          const stepState = getStepState(stepNumber);
          const isClickable = canJumpToStep(stepNumber);

          const DotComponent = isClickable ? Pressable : View;

          return (
            <React.Fragment key={stepNumber}>
              <DotComponent
                onPress={isClickable && onStepPress ? () => onStepPress(stepNumber) : undefined}
                style={styles.dotWrapper}
              >
                <Animated.View
                  style={[
                    styles.dot,
                    {
                      backgroundColor:
                        stepState === 'completed' || stepState === 'current'
                          ? colors.primary
                          : colors.surfaceVariant,
                      borderWidth: stepState === 'current' ? 2 : 0,
                      borderColor: 'white',
                      transform: [{ scale: stepState === 'current' ? 1.2 : 1 }],
                    },
                  ]}
                >
                  {stepState === 'completed' && stepNumber !== currentStep && (
                    <Text style={styles.checkmark}>✓</Text>
                  )}
                </Animated.View>
              </DotComponent>

              {/* Connecting Line */}
              {index < totalSteps - 1 && (
                <View
                  style={[
                    styles.line,
                    {
                      backgroundColor:
                        completedSteps.has(stepNumber) || stepNumber < currentStep
                          ? colors.primary
                          : colors.surfaceVariant,
                    },
                  ]}
                />
              )}
            </React.Fragment>
          );
        })}
      </View>

      {/* Step Label */}
      <View style={styles.labelContainer}>
        <Text style={[styles.stepNumber, { color: colors.textSecondary }]}>
          Step {currentStep} of {totalSteps}
        </Text>
        <Text style={[styles.stepLabel, { color: colors.textPrimary }]}>
          {stepLabels[currentStep - 1]}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.lg,
    backgroundColor: 'transparent',
  },
  dotsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  dotWrapper: {
    padding: 4, // Tap target padding
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkmark: {
    fontSize: 8,
    color: 'white',
    fontWeight: '700',
  },
  line: {
    height: 2,
    flex: 1,
    marginHorizontal: 4,
    maxWidth: 40,
  },
  labelContainer: {
    alignItems: 'center',
  },
  stepNumber: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '500',
    marginBottom: 2,
  },
  stepLabel: {
    fontSize: FONT_SIZES.md,
    fontWeight: '700',
  },
});

