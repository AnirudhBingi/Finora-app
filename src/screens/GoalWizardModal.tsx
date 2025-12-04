/**
 * GoalWizardModal - 3-Step Wizard for Goal Creation
 * 
 * Step 1: Amount & Timeline
 * Step 2: Category & Priority
 * Step 3: Review & Confirm
 */

import React, { useState, useEffect } from 'react';
import { View, Modal, KeyboardAvoidingView, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { FinancialGoal } from '../types';
import { useUserStore } from '../state/useUserStore';
import { useExpenseStore } from '../state/useExpenseStore';
import { useUIStore } from '../state/useUIStore';

// Wizard components
import TopBar from '../components/TopBar';
import { ProgressIndicator } from '../components/billchop/ProgressIndicator';
import { GoalStep1_AmountAndTimeline } from '../components/goal/GoalStep1_AmountAndTimeline';
import { GoalStep2_CategoryAndPriority } from '../components/goal/GoalStep2_CategoryAndPriority';
import { GoalStep3_ReviewAndConfirm } from '../components/goal/GoalStep3_ReviewAndConfirm';
import { useGoalWizard } from '../hooks/useGoalWizard';
import { GoalCreatedSuccess } from '../components/SuccessAnimation';

interface GoalWizardModalProps {
  visible: boolean;
  onClose: () => void;
  selectedMode?: 'local' | 'home';
}

export default function GoalWizardModal({
  visible,
  onClose,
  selectedMode = 'local',
}: GoalWizardModalProps) {
  const { colors, isDark } = useTheme();
  const { currentUser } = useUserStore();
  const { addGoal } = useExpenseStore();
  const { showBanner } = useUIStore();
  const insets = useSafeAreaInsets();

  // Wizard state management
  const [wizardState, wizardActions] = useGoalWizard(1, selectedMode);
  const [isSaving, setIsSaving] = useState(false);
  const [showSuccessAnimation, setShowSuccessAnimation] = useState(false);
  const [successAnimationData, setSuccessAnimationData] = useState<{
    title: string;
    targetAmount: number;
    months: number;
  } | null>(null);

  const isHomeCountry = selectedMode === 'home';

  // Handle step navigation with validation
  const handleNextStep = () => {
    const success = wizardActions.nextStep();
    if (!success) {
      const validation = wizardActions.validateStep(wizardState.currentStep);
      if (validation.errors.length > 0) {
        showBanner({ 
          type: 'error', 
          message: validation.errors[0] 
        });
      }
    }
  };

  // Handle goal creation
  const handleCreateGoal = async () => {
    if (!currentUser?.id) {
      showBanner({ type: 'error', message: 'User not found' });
      return;
    }

    // Final validation
    const validation = wizardActions.validateStep(3);
    if (!validation.isValid) {
      showBanner({ 
        type: 'error', 
        message: validation.errors[0] || 'Please fill in all required fields' 
      });
      return;
    }

    setIsSaving(true);

    try {
      const targetDate = new Date();
      targetDate.setMonth(targetDate.getMonth() + parseInt(wizardState.targetMonths));

      const goalData: FinancialGoal = {
        id: Date.now().toString(),
        title: wizardState.title.trim(),
        description: wizardState.description.trim(),
        targetAmount: parseFloat(wizardState.targetAmount),
        currentAmount: 0,
        category: wizardState.category as any,
        priority: wizardState.priority,
        targetDate,
        isHomeCountry,
        userId: currentUser.id,
        currency: wizardState.currency,
        createdAt: new Date(),
        isCompleted: false,
      };

      await addGoal(goalData);

      // Show success animation
      setSuccessAnimationData({
        title: wizardState.title.trim(),
        targetAmount: parseFloat(wizardState.targetAmount),
        months: parseInt(wizardState.targetMonths),
      });
      setShowSuccessAnimation(true);

      setIsSaving(false);
    } catch (error) {
      console.error('Error creating goal:', error);
      showBanner({ type: 'error', message: 'Failed to create goal. Please try again.' });
      setIsSaving(false);
    }
  };

  // Handle close with unsaved changes warning
  const handleClose = () => {
    if (wizardState.title || wizardState.targetAmount) {
      showBanner({
        type: 'warning',
        message: 'Discarding unsaved changes',
      });
    }
    wizardActions.reset();
    onClose();
  };

  const handleSuccessAnimationComplete = () => {
    setShowSuccessAnimation(false);
    setSuccessAnimationData(null);
    wizardActions.reset();
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={handleClose}
    >
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
        <View style={{ flex: 1, backgroundColor: isDark ? '#111827' : '#F3F4F6' }}>
          {/* Header */}
          <TopBar 
            variant="modal"
            title="Create Goal"
            showBack={false}
            showSettings={false}
            leftIcon="close"
            onLeftPress={handleClose}
          />

          {/* Progress Indicator */}
          <ProgressIndicator
            currentStep={wizardState.currentStep}
            totalSteps={3}
            stepLabels={['Amount', 'Details', 'Review']}
            completedSteps={wizardState.completedSteps}
            onStepPress={(step) => {
              if (wizardState.completedSteps.has(step as 1 | 2 | 3) || step === wizardState.currentStep) {
                wizardActions.goToStep(step as 1 | 2 | 3);
              }
            }}
            allowJumpToCompleted={true}
          />

          {/* Step Content */}
          {wizardState.currentStep === 1 && (
            <GoalStep1_AmountAndTimeline
              state={wizardState}
              onUpdateField={wizardActions.updateField}
              onNext={handleNextStep}
            />
          )}

          {wizardState.currentStep === 2 && (
            <GoalStep2_CategoryAndPriority
              state={wizardState}
              onUpdateField={wizardActions.updateField}
              onNext={handleNextStep}
              onBack={wizardActions.previousStep}
            />
          )}

          {wizardState.currentStep === 3 && (
            <GoalStep3_ReviewAndConfirm
              state={wizardState}
              onCreate={handleCreateGoal}
              onBack={wizardActions.previousStep}
              onEditStep={(step) => wizardActions.goToStep(step)}
              isSaving={isSaving}
            />
          )}
        </View>
      </KeyboardAvoidingView>

      {/* Success Animation */}
      {showSuccessAnimation && successAnimationData && (
        <GoalCreatedSuccess
          title={successAnimationData.title}
          targetAmount={successAnimationData.targetAmount}
          months={successAnimationData.months}
          onComplete={handleSuccessAnimationComplete}
        />
      )}
    </Modal>
  );
}

