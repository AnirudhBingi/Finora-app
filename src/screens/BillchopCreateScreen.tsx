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
  Text,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Pressable,
  StyleSheet,
} from "react-native";
import { useNavigation, useRoute, useIsFocused } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

// Types and state
import { RootStackParamList, Expense } from "../types";
import { useProfileStore } from "../state/stores/useProfileStore";
import { useFriendsStore } from "../state/stores/useFriendsStore";
import { useSharedExpenseStore } from "../state/stores/useSharedExpenseStore";
import { useGroupStore } from "../state/stores/useGroupStore";
import { useAuthStore } from "../state/useAuthStore";
import { useUIStore } from "../state/useUIStore";
import { useTheme } from "../context/ThemeContext";
import { getCurrentUserId } from "../utils/authUtils";

// Hooks and services
import { useBillchopWizard } from "../hooks/useBillchopWizard";
import { billchopService } from "../services/facade/billchopService";
import { templatesService } from "../services/facade/templatesService";
import { useNotificationService } from '../hooks/useNotificationService';
import { devConsole } from '../utils/consoleCleanup';

// Components
import TopBar from "../components/TopBar";
import { ProgressIndicator } from "../components/billchop/ProgressIndicator";
import { Step1_AmountAndTitle } from "../components/billchop/Step1_AmountAndTitle";
import { Step2_People } from "../components/billchop/Step2_People";
import { Step3_Review } from "../components/billchop/Step3_Review";
import { SplitCreatedSuccess } from "../components/SuccessAnimation";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export default function BillchopCreateScreen() {
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute();
  const isFocused = useIsFocused();
  const { currentUser } = useProfileStore();
  const { friends, loadFriendsFromFirebase, subscribeToFriendRequests } = useFriendsStore();
  const { addExpense, updateExpense, expenses } = useSharedExpenseStore();
  const { groups } = useGroupStore();
  const { showBanner } = useUIStore();
  const { colors, isDark } = useTheme();
  const { currentUser: authUser } = useAuthStore();
  const notificationService = useNotificationService();
  // ✅ SECURITY: Use getCurrentUserId() helper for consistent, secure user ID retrieval
  const userId = getCurrentUserId();
  
  // Wizard state management
  const [wizardState, wizardActions] = useBillchopWizard(1);
  const [isSaving, setIsSaving] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  // Check if we're editing an existing expense
  const editExpense = (route.params as any)?.editExpense;
  const prefillParticipants = (route.params as any)?.prefillParticipants;
  const isEditing = !!editExpense;

  // Filter and validate friends
  const validatedFriends = (Array.isArray(friends) ? friends : []).filter(f => 
    f && f.id && f.name
  );

  // Load friends and subscribe to updates
  useEffect(() => {
    if (!userId) return;
    
    loadFriendsFromFirebase();
    const unsubscribe = subscribeToFriendRequests(userId);
    
    return unsubscribe;
  }, [userId, loadFriendsFromFirebase, subscribeToFriendRequests]);

  // Note: Back navigation warning is now handled in handleClose function

  // Load expense data if editing
  useEffect(() => {
    if (isEditing && editExpense) {
      wizardActions.loadFromExpense(editExpense);
      return;
    }

    if (!userId) {
      return;
    }

    // Pre-populate participants if provided (e.g., from chat quick action)
    if (prefillParticipants && Array.isArray(prefillParticipants) && prefillParticipants.length > 0) {
      wizardActions.updateMultiple({
        selectedFriends: prefillParticipants,
        selectedPayer: userId, // Default to current user as payer
      });
    } else {
      wizardActions.applySmartDefaults(userId);
    }

    (async () => {
      try {
        const templates = await billchopService.templates.list(userId);
        if (Array.isArray(templates) && templates.length > 0) {
          wizardActions.setAvailableTemplates(templates);
        } else {
          wizardActions.setAvailableTemplates([]);
        }
      } catch (error: any) {
        const message = String(error?.code || error?.message || error);
        if (message.includes('permission') || message.includes('insufficient')) {
          devConsole.warn('⚠️ Billchop templates unavailable due to permissions. Continuing without templates.');
        } else {
          devConsole.error('❌ Failed to load Billchop templates:', error);
        }
        wizardActions.setAvailableTemplates([]);
      }
    })();
  }, [editExpense, isEditing, userId]);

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
      const creatorId = currentUser?.id || userId;

      if (!creatorId) {
        showBanner({
          type: 'error',
          message: 'Unable to determine the current user for this expense. Please sign in again.',
        });
        setIsSaving(false);
        return;
      }

      const expense: Expense = {
        id: isEditing && editExpense ? editExpense.id : Date.now().toString(),
        createdBy: creatorId,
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
        showBanner({ type: "success", message: "Expense updated successfully" });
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
        if (wizardState.saveAsTemplate && wizardState.title && userId) {
          try {
            await templatesService.createTemplate({
              type: 'expense',
              userId,
              name: wizardState.title,
              description: wizardState.description || undefined,
              category: wizardState.category,
              splitMethod: wizardState.splitMethod,
              participants: wizardState.selectedFriends,
              splitPercentages: wizardState.splitMethod === 'percentage' ? wizardState.splitPercentages : undefined,
              splitAmounts: wizardState.splitMethod === 'custom' ? wizardState.splitAmounts : undefined,
              amount: totalAmount,
              currency: 'USD',
              groupId: wizardState.splitType === 'group' ? wizardState.selectedGroup : undefined,
              isDefault: false,
            });
            devConsole.log('✅ Template saved successfully');
          } catch (templateError: any) {
            const errorMessage = String(templateError?.code || templateError?.message || templateError);
            if (errorMessage.includes('permission') || errorMessage.includes('insufficient')) {
              devConsole.warn('⚠️ Skipping Billchop template save due to permissions.');
            } else {
              devConsole.error('❌ Failed to save Billchop template:', templateError);
            }
          }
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

  const insets = useSafeAreaInsets();
  const { top, bottom } = insets;
  
  // ✅ Use safe default padding to prevent empty flash
  // Default to iPhone notch height (44) and home indicator (34) if insets not ready
  const safeTop = top > 0 ? top : 44;
  const safeBottom = bottom > 0 ? bottom : 34;

  const handleClose = () => {
    // Check for unsaved changes
    const hasUnsavedChanges = 
      wizardState.title.trim().length > 0 ||
      wizardState.amount.trim().length > 0 ||
      wizardState.description.trim().length > 0 ||
      wizardState.selectedFriends.length > 0 ||
      wizardState.selectedPayer.length > 0 ||
      wizardState.imageUri !== null;

    if (hasUnsavedChanges && !isSaving && !showSuccess) {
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
            onPress: () => {
              wizardActions.reset();
              navigation.goBack();
            },
          },
        ]
      );
    } else {
      wizardActions.reset();
      navigation.goBack();
    }
  };

  // Don't render anything until screen is focused
  if (!isFocused) {
    return null;
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.select({ ios: "padding", android: undefined })}
      style={[styles.flex, { backgroundColor: isDark ? "#111827" : "#F3F4F6" }]}
    >
      <View
        style={[
          styles.container,
          {
            paddingTop: safeTop + 16,
            paddingBottom: safeBottom > 20 ? safeBottom : safeBottom + 16,
            backgroundColor: isDark ? "#111827" : "#F3F4F6",
          },
        ]}
      >
          {/* Header */}
          <View style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: 16,
            marginBottom: 8,
          }}>
            <Pressable
              onPress={handleClose}
              style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Ionicons name="arrow-back" size={24} color={isDark ? "#FFFFFF" : "#111827"} />
            </Pressable>
            <View style={{ flex: 1, alignItems: 'center' }}>
              <Text style={{
                fontSize: 22,
                fontWeight: '700',
                color: isDark ? "#FFFFFF" : "#111827",
              }}>
                {isEditing ? "Edit Billchop" : "Create Billchop"}
              </Text>
            </View>
            <View style={{ width: 40 }} />
          </View>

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
        {wizardState.currentStep === 1 && !!userId && (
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
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  container: {
    flex: 1,
    paddingHorizontal: 16,
  },
});

