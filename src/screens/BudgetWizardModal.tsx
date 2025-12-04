/**
 * BudgetWizardModal - 3-Step Wizard for Budget Creation
 * 
 * Step 1: Amount & Period
 * Step 2: Category & Details
 * Step 3: Review & Confirm
 */

import React, { useState, useEffect } from 'react';
import { View, Modal, KeyboardAvoidingView, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { Budget } from '../types';
import { useUserStore } from '../state/useUserStore';
import { useExpenseStore } from '../state/useExpenseStore';
import { useUIStore } from '../state/useUIStore';

// Wizard components
import TopBar from '../components/TopBar';
import { ProgressIndicator } from '../components/billchop/ProgressIndicator';
import { BudgetStep1_AmountAndPeriod } from '../components/budget/BudgetStep1_AmountAndPeriod';
import { BudgetStep2_CategoryAndDetails } from '../components/budget/BudgetStep2_CategoryAndDetails';
import { BudgetStep3_ReviewAndConfirm } from '../components/budget/BudgetStep3_ReviewAndConfirm';
import { useBudgetWizard } from '../hooks/useBudgetWizard';
import { BudgetCreatedSuccess } from '../components/SuccessAnimation';

interface BudgetWizardModalProps {
  visible: boolean;
  onClose: () => void;
  selectedMode?: 'local' | 'home';
}

export default function BudgetWizardModal({
  visible,
  onClose,
  selectedMode = 'local',
}: BudgetWizardModalProps) {
  const { colors, isDark } = useTheme();
  const { currentUser } = useUserStore();
  const { addBudget } = useExpenseStore();
  const { showBanner } = useUIStore();
  const insets = useSafeAreaInsets();

  // Wizard state management
  const [wizardState, wizardActions] = useBudgetWizard(1, selectedMode);
  const [isSaving, setIsSaving] = useState(false);
  const [showSuccessAnimation, setShowSuccessAnimation] = useState(false);
  const [successAnimationData, setSuccessAnimationData] = useState<{
    amount: number;
    period: 'daily' | 'weekly' | 'monthly';
    category: string;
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

  // Handle budget creation
  const handleCreateBudget = async () => {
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
      const budgetData: Budget = {
        id: Date.now().toString(),
        category: wizardState.category,
        limit: parseFloat(wizardState.limit),
        spent: 0,
        currency: wizardState.currency,
        period: wizardState.period,
        isHomeCountry,
        userId: currentUser.id,
        createdAt: new Date(),
        alertThreshold: parseFloat(wizardState.alertThreshold),
        isActive: true,
      };

      await addBudget(budgetData);

      // Show success animation
      setSuccessAnimationData({
        amount: parseFloat(wizardState.limit),
        period: wizardState.period,
        category: wizardState.category,
      });
      setShowSuccessAnimation(true);

      setIsSaving(false);
    } catch (error) {
      console.error('Error creating budget:', error);
      showBanner({ type: 'error', message: 'Failed to create budget. Please try again.' });
      setIsSaving(false);
    }
  };

  // Handle close with unsaved changes warning
  const handleClose = () => {
    if (wizardState.limit || wizardState.category !== 'food') {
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
            title="Create Budget"
            showBack={false}
            showSettings={false}
            leftIcon="close"
            onLeftPress={handleClose}
          />

          {/* Progress Indicator */}
          <ProgressIndicator
            currentStep={wizardState.currentStep}
            totalSteps={3}
            stepLabels={['Amount', 'Category', 'Review']}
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
            <BudgetStep1_AmountAndPeriod
              state={wizardState}
              onUpdateField={wizardActions.updateField}
              onNext={handleNextStep}
            />
          )}

          {wizardState.currentStep === 2 && (
            <BudgetStep2_CategoryAndDetails
              state={wizardState}
              onUpdateField={wizardActions.updateField}
              onNext={handleNextStep}
              onBack={wizardActions.previousStep}
            />
          )}

          {wizardState.currentStep === 3 && (
            <BudgetStep3_ReviewAndConfirm
              state={wizardState}
              onCreate={handleCreateBudget}
              onBack={wizardActions.previousStep}
              onEditStep={(step) => wizardActions.goToStep(step)}
              isSaving={isSaving}
            />
          )}
        </View>
      </KeyboardAvoidingView>

      {/* Success Animation */}
      {showSuccessAnimation && successAnimationData && (
        <BudgetCreatedSuccess
          amount={successAnimationData.amount}
          period={successAnimationData.period}
          category={successAnimationData.category}
          onComplete={handleSuccessAnimationComplete}
        />
      )}
    </Modal>
  );
}

