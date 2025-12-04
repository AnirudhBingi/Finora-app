/**
 * PersonalFinanceWizardModal - Multi-Step Wizard for Personal Finance
 * 
 * Unified wizard for both expense and income transactions
 * - Step 1: Amount & Basic Info (amount, title, date)
 * - Step 2: Category & Details (category, description, recurring)
 * - Step 3: Review & Confirm (summary, photo attachment)
 */

import React, { useState, useEffect } from 'react';
import { View, Modal, KeyboardAvoidingView, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { PersonalExpense } from '../types';
import { useUserStore } from '../state/useUserStore';
import { useExpenseStore } from '../state/useExpenseStore';
import { useUIStore } from '../state/useUIStore';
import CurrencyService from '../services/CurrencyService';

// Wizard components
import TopBar from '../components/TopBar';
import { ProgressIndicator } from '../components/billchop/ProgressIndicator';
import { PFStep1_AmountAndBasicInfo } from '../components/personalfinance/PFStep1_AmountAndBasicInfo';
import { PFStep2_CategoryAndDetails } from '../components/personalfinance/PFStep2_CategoryAndDetails';
import { PFStep3_ReviewAndConfirm } from '../components/personalfinance/PFStep3_ReviewAndConfirm';
import { usePersonalFinanceWizard } from '../hooks/usePersonalFinanceWizard';
import { PersonalFinanceSuccess, PersonalFinanceUpdatedSuccess } from '../components/SuccessAnimation';

interface PersonalFinanceWizardModalProps {
  visible: boolean;
  onClose: () => void;
  selectedMode?: 'local' | 'home';
  initialType?: 'income' | 'expense';
  editExpense?: PersonalExpense;
}

export default function PersonalFinanceWizardModal({
  visible,
  onClose,
  selectedMode = 'local',
  initialType = 'expense',
  editExpense,
}: PersonalFinanceWizardModalProps) {
  const { colors, isDark } = useTheme();
  const { currentUser } = useUserStore();
  const { addPersonalExpense, updatePersonalExpense } = useExpenseStore();
  const { showBanner } = useUIStore();
  const insets = useSafeAreaInsets();

  // Wizard state management
  const [wizardState, wizardActions] = usePersonalFinanceWizard(1, initialType, selectedMode);
  const [isSaving, setIsSaving] = useState(false);
  const [showSuccessAnimation, setShowSuccessAnimation] = useState(false);
  const [successAnimationData, setSuccessAnimationData] = useState<{
    type: 'income' | 'expense';
    amount: number;
    isUpdate: boolean;
  } | null>(null);

  const isEditing = !!editExpense;
  const isExpense = wizardState.transactionType === 'expense';

  // Load expense data if editing
  useEffect(() => {
    if (isEditing && editExpense) {
      wizardActions.loadFromExpense(editExpense);
    } else {
      // Apply smart defaults for new transaction
      if (currentUser?.id) {
        wizardActions.applySmartDefaults(currentUser.id, initialType);
      }
    }
  }, [editExpense, currentUser?.id]);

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

  // Handle transaction creation/update
  const handleCreateTransaction = async () => {
    if (isSaving) return;
    
    setIsSaving(true);
    try {
      if (!currentUser?.id) {
        showBanner({ type: 'error', message: 'User not found' });
        setIsSaving(false);
        return;
      }

      // Get locked exchange rate if needed
      let lockedExchangeRate: number | undefined;
      if (wizardState.currency !== 'USD') {
        try {
          const currencyService = CurrencyService.getInstance();
          lockedExchangeRate = await currencyService.getExchangeRate(wizardState.currency, 'USD');
        } catch (currencyError) {
          console.warn('Could not fetch exchange rate, will use without locked rate');
        }
      }

      const transactionData: PersonalExpense = {
        id: isEditing && editExpense ? editExpense.id : Date.now().toString(),
        title: wizardState.title.trim(),
        amount: parseFloat(wizardState.amount),
        currency: wizardState.currency,
        category: wizardState.category as any,
        type: wizardState.transactionType,
        date: wizardState.transactionDate,
        description: wizardState.description.trim(),
        isHomeCountry: wizardState.isHomeCountry,
        userId: currentUser.id,
        createdAt: isEditing && editExpense ? editExpense.createdAt : new Date(),
        lockedExchangeRate,
        isRecurring: wizardState.isRecurring,
        recurringPattern: wizardState.isRecurring ? {
          frequency: wizardState.recurringFrequency,
          interval: wizardState.recurringInterval,
          ...(wizardState.recurringEndDate && { endDate: wizardState.recurringEndDate }),
        } : undefined,
      };

      // Initialize recurring transaction if needed
      if (wizardState.isRecurring && !isEditing) {
        const { recurringTransactionService } = await import('../services/recurringTransactionService');
        const initializedTransaction = recurringTransactionService.initializeRecurringTransaction(transactionData);
        
        if (isEditing && editExpense) {
          updatePersonalExpense(editExpense.id, initializedTransaction);
          setSuccessAnimationData({
            type: wizardState.transactionType,
            amount: parseFloat(wizardState.amount),
            isUpdate: true
          });
          setShowSuccessAnimation(true);
        } else {
          addPersonalExpense(initializedTransaction);
          setSuccessAnimationData({
            type: wizardState.transactionType,
            amount: parseFloat(wizardState.amount),
            isUpdate: false
          });
          setShowSuccessAnimation(true);
        }
      } else {
        if (isEditing && editExpense) {
          updatePersonalExpense(editExpense.id, transactionData);
          setSuccessAnimationData({
            type: wizardState.transactionType,
            amount: parseFloat(wizardState.amount),
            isUpdate: true
          });
          setShowSuccessAnimation(true);
        } else {
          addPersonalExpense(transactionData);
          setSuccessAnimationData({
            type: wizardState.transactionType,
            amount: parseFloat(wizardState.amount),
            isUpdate: false
          });
          setShowSuccessAnimation(true);
        }
      }

      // Success animation will handle closing the modal
    } catch (error) {
      console.error('Error saving transaction:', error);
      showBanner({ type: 'error', message: 'Failed to save transaction. Please try again.' });
      setIsSaving(false);
    }
  };

  // Handle close with unsaved changes warning
  const handleClose = () => {
    if (wizardState.title || wizardState.amount) {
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
            title={isEditing ? 'Edit Transaction' : (isExpense ? 'Add Expense' : 'Add Income')}
            showBack={false}
            showSettings={false}
            leftIcon="close"
            onLeftPress={handleClose}
          />

          {/* Progress Indicator */}
          <ProgressIndicator
            currentStep={wizardState.currentStep}
            totalSteps={3}
            stepLabels={['Amount & Info', 'Category', 'Review']}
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
            <PFStep1_AmountAndBasicInfo
              state={wizardState}
              onUpdateField={wizardActions.updateField}
              onNext={handleNextStep}
            />
          )}

          {wizardState.currentStep === 2 && (
            <PFStep2_CategoryAndDetails
              state={wizardState}
              onUpdateField={wizardActions.updateField}
              onNext={handleNextStep}
              onBack={wizardActions.previousStep}
            />
          )}

          {wizardState.currentStep === 3 && (
            <PFStep3_ReviewAndConfirm
              state={wizardState}
              onUpdateField={wizardActions.updateField}
              onCreate={handleCreateTransaction}
              onBack={wizardActions.previousStep}
              onEditStep={(step) => wizardActions.goToStep(step)}
              isSaving={isSaving}
              isEditing={isEditing}
            />
          )}
        </View>
      </KeyboardAvoidingView>

      {/* Success Animation */}
      {showSuccessAnimation && successAnimationData && (
        successAnimationData.isUpdate ? (
          <PersonalFinanceUpdatedSuccess onComplete={handleSuccessAnimationComplete} />
        ) : (
          <PersonalFinanceSuccess
            type={successAnimationData.type}
            amount={successAnimationData.amount}
            onComplete={handleSuccessAnimationComplete}
          />
        )
      )}
    </Modal>
  );
}

