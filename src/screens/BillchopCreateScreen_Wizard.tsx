/**
 * BillchopCreateScreen - Multi-Step Wizard Version
 * 
 * Transformed from 1,795-line single form to focused 3-step wizard
 * - Step 1: Amount & Title (essentials)
 * - Step 2: People (who's splitting)
 * - Step 3: Review & Confirm (summary + optional features)
 */

import React, { useState, useEffect } from "react";
import {
  View,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from "react-native";
import { useNavigation, useRoute } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useSafeAreaInsets } from "react-native-safe-area-context";

// Types and state
import { RootStackParamList, Expense } from "../types";
import { useProfileStore } from "../state/stores/useProfileStore";
import { useFriendsStore } from "../state/stores/useFriendsStore";
import { useSharedExpenseStore } from "../state/stores/useSharedExpenseStore";
import { useGroupStore } from "../state/stores/useGroupStore";
import { useAuthStore } from "../state/useAuthStore";
import { useUIStore } from "../state/useUIStore";
import { useTheme } from "../context/ThemeContext";

// Hooks and services
import { useBillchopWizard } from "../hooks/useBillchopWizard";
import { billchopService } from "../services/facade/billchopService";
import { useNotificationService } from '../hooks/useNotificationService';

// Components
import TopBar from "../components/TopBar";
import { ProgressIndicator } from "../components/billchop/ProgressIndicator";
import { Step1_AmountAndTitle } from "../components/billchop/Step1_AmountAndTitle";
import { Step2_People } from "../components/billchop/Step2_People";
import { Step3_Review } from "../components/billchop/Step3_Review";
import { SplitCreatedSuccess, PersonalFinanceUpdatedSuccess } from "../components/SuccessAnimation";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export default function BillchopCreateScreen() {
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute();
  const { currentUser } = useProfileStore();
  const { friends } = useFriendsStore();
  const { addExpense, updateExpense, expenses } = useSharedExpenseStore();
  const { groups } = useGroupStore();
  const { showBanner } = useUIStore();
  const notificationService = useNotificationService();
  const { colors, isDark } = useTheme();
  const { currentUser: authUser } = useAuthStore();
  const userId = authUser?.id || currentUser?.id || '';
  const insets = useSafeAreaInsets();
  
  // Wizard state management
  const [wizardState, wizardActions] = useBillchopWizard(1);
  const [isSaving, setIsSaving] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [showUpdateSuccess, setShowUpdateSuccess] = useState(false);

  // Check if we're editing an existing expense
  const editExpense = (route.params as any)?.editExpense;
  const isEditing = !!editExpense;

  // Filter and validate friends
  const validatedFriends = (Array.isArray(friends) ? friends : []).filter(f => 
    f && f.id && f.name
  );

  // ✅ Back navigation warning for unsaved changes
  useEffect(() => {
    const hasUnsavedChanges = 
      wizardState.title.trim().length > 0 ||
      wizardState.amount.trim().length > 0 ||
      wizardState.description.trim().length > 0 ||
      wizardState.selectedFriends.length > 0 ||
      wizardState.selectedPayer.length > 0 ||
      wizardState.imageUri !== null;

    const unsubscribe = navigation.addListener('beforeRemove', (e) => {
      if (!hasUnsavedChanges || isSaving || showSuccess || showUpdateSuccess) {
        // No unsaved changes, currently saving, or success shown - allow navigation
        return;
      }

      // Prevent default behavior of leaving the screen
      e.preventDefault();

      // Show confirmation dialog
      Alert.alert(
        'Discard changes?',
        'You have unsaved changes. Are you sure you want to leave?',
        [
          {
            text: "Keep Editing",
            style: 'cancel',
            onPress: () => {},
          },
          {
            text: 'Discard',
            style: 'destructive',
            onPress: () => navigation.dispatch(e.data.action),
          },
        ]
      );
    });

    return unsubscribe;
  }, [navigation, wizardState, isSaving, showSuccess, showUpdateSuccess]);

  // Load expense data if editing
  useEffect(() => {
    if (isEditing && editExpense) {
      wizardActions.loadFromExpense(editExpense);
    } else {
      // Apply smart defaults for new billchop
      if (userId) {
        wizardActions.applySmartDefaults(userId);
      }
    }
  }, [editExpense, userId]);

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

  // Handle billchop creation/update
  const handleCreateBillchop = async () => {
    if (isSaving) return;
    
    setIsSaving(true);
    try {
      // Final validation
      const step2Validation = wizardActions.validateStep(2);
      if (!step2Validation.valid) {
        showBanner({ type: 'error', message: step2Validation.errors[0] });
        setIsSaving(false);
        return;
      }

      const totalAmount = parseFloat(wizardState.amount);
      const expense: Expense = {
        id: isEditing && editExpense ? editExpense.id : Date.now().toString(),
        createdBy: userId,
        title: wizardState.title.trim(),
        description: wizardState.description.trim(),
        amount: totalAmount,
        currency: "USD",
        category: wizardState.category,
        paidBy: wizardState.selectedPayer,
        splitBetween: wizardState.selectedFriends,
        groupId: wizardState.splitType === "group" ? wizardState.selectedGroup : undefined,
        date: new Date(),
        createdAt: isEditing && editExpense ? editExpense.createdAt : new Date(),
        isDraft: false,
        splitMethod: wizardState.splitMethod,
        splitAmounts: wizardState.splitMethod === "custom" ? wizardState.splitAmounts : undefined,
        splitPercentages: wizardState.splitMethod === "percentage" ? wizardState.splitPercentages : undefined,
        isRideShare: false,
      };

      if (isEditing && editExpense) {
        updateExpense(editExpense.id, expense);
        setShowUpdateSuccess(true);
      } else {
        addExpense(expense);
        
        // Send notifications to participants
        for (const participantId of wizardState.selectedFriends) {
          if (participantId !== wizardState.selectedPayer) {
            const userShare = totalAmount / wizardState.selectedFriends.length;
            const participant = validatedFriends.find(f => f.id === participantId);
            
            if (participant && userShare > 0 && notificationService) {
              await notificationService.sendSplitRequestNotification(
                participantId,
                currentUser?.name || 'Someone',
                wizardState.title.trim(),
                totalAmount,
                userShare,
                expense.id
              );
            }
          }
        }
        
        // Schedule reminders if enabled
        if (wizardState.enableReminder) {
          for (const splitterId of wizardState.selectedFriends) {
            if (splitterId !== wizardState.selectedPayer) {
              const userShare = totalAmount / wizardState.selectedFriends.length;
              
              if (userShare > 0) {
                await billchopService.reminders.schedule({
                  expenseId: expense.id,
                  userId: splitterId,
                  creditorId: wizardState.selectedPayer,
                  amount: userShare,
                  currency: 'USD',
                  reminderDate: wizardState.reminderDate,
                  urgency: 'gentle',
                  autoRemind: true,
                  frequency: 'once',
                });
              }
            }
          }
        }
        
        // Save as template if requested
        if (wizardState.saveAsTemplate && wizardState.title) {
          await billchopService.templates.create(userId, {
            name: wizardState.title,
            description: wizardState.description || undefined,
            splitMethod: wizardState.splitMethod as any,
            participants: wizardState.selectedFriends,
            participantNames: wizardState.selectedFriends.map(id => 
              validatedFriends.find(f => f.id === id)?.name || 'Unknown'
            ),
            amounts: wizardState.splitMethod === 'custom' ? wizardState.splitAmounts : undefined,
            percentages: wizardState.splitMethod === 'percentage' ? wizardState.splitPercentages : undefined,
            category: wizardState.category,
            frequency: 'once',
            groupId: wizardState.splitType === 'group' ? wizardState.selectedGroup : undefined,
            isDefault: false,
          });
        }
        
        // Show success animation
        setShowSuccess(true);
        
        // Navigate back after animation
        setTimeout(() => {
          wizardActions.reset();
          navigation.goBack();
        }, 2500);
      }
    } catch (error) {
      console.error("Error saving billchop:", error);
      showBanner({ type: "error", message: "Failed to save billchop. Please try again." });
      setIsSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 20}
    >
      <View style={{ flex: 1, backgroundColor: isDark ? "#111827" : "#F3F4F6" }}>
        {/* Header */}
        <TopBar 
          variant="screen"
          title={isEditing ? "Edit Billchop" : "Create Billchop"}
        />

        {/* Progress Indicator */}
        <ProgressIndicator
          currentStep={wizardState.currentStep}
          totalSteps={3}
          stepLabels={['Amount & Title', 'People', 'Review']}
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
          <Step1_AmountAndTitle
            state={wizardState}
            onUpdateField={wizardActions.updateField}
            onNext={handleNextStep}
            userId={userId}
            friends={validatedFriends}
            groups={groups}
          />
        )}

        {wizardState.currentStep === 2 && (
          <Step2_People
            state={wizardState}
            onUpdateField={wizardActions.updateField}
            onNext={handleNextStep}
            onBack={wizardActions.previousStep}
            currentUser={currentUser}
            friends={validatedFriends}
            groups={groups}
            expenses={expenses}
          />
        )}

        {wizardState.currentStep === 3 && (
          <Step3_Review
            state={wizardState}
            onUpdateField={wizardActions.updateField}
            onCreate={handleCreateBillchop}
            onBack={wizardActions.previousStep}
            onEditStep={(step) => wizardActions.goToStep(step)}
            currentUser={currentUser}
            friends={validatedFriends}
            isSaving={isSaving}
          />
        )}

        {/* Success Animation */}
        {showSuccess && !isEditing && (
          <SplitCreatedSuccess 
            onComplete={() => {
              wizardActions.reset();
              navigation.goBack();
            }}
          />
        )}

        {/* Update Success Animation */}
        {showUpdateSuccess && isEditing && (
          <PersonalFinanceUpdatedSuccess 
            onComplete={() => {
              wizardActions.reset();
              navigation.goBack();
            }}
          />
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

