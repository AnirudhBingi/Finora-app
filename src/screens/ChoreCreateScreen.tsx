import React, { useMemo, useState, useEffect, useCallback } from 'react';
import { View, Text, KeyboardAvoidingView, Platform, Alert, StyleSheet, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute, useIsFocused } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import { useTheme } from '../context/ThemeContext';
import { RootStackParamList } from '../types/navigation';
import { useGroupStore } from '../state/stores/useGroupStore';
import { useChoreWizard } from '../hooks/useChoreWizard';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ProgressIndicator } from '../components/billchop/ProgressIndicator';
import Step1_Basics from '../components/chores/ChoreWizardStep1Basics';
import Step2_PeopleAndSchedule from '../components/chores/ChoreWizardStep2PeopleAndSchedule';
import Step3_Review from '../components/chores/ChoreWizardStep3Review';
import { useProfileStore } from '../state/stores/useProfileStore';
import { useFriendsStore } from '../state/stores/useFriendsStore';
import { getCurrentUserId } from '../utils/authUtils';
import { useChoreStore } from '../state/useChoreStore';
import { TaskCreatedSuccess } from "../components/SuccessAnimation";
import { templatesService } from '../services/facade/templatesService';
import { pushNotificationService } from '../services/pushNotifications';
import { calculateReminderDate } from '../utils/choreRotation';

type Nav = NativeStackNavigationProp<RootStackParamList>;

function ChoreCreateScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<RouteProp<RootStackParamList, 'ChoreCreate'>>();
  const isFocused = useIsFocused();
  const [isReady, setIsReady] = useState(false);
  
  // Wait for screen to be focused and ready before showing modal content
  useEffect(() => {
    if (isFocused) {
      // Small delay to ensure screen is fully mounted and layout is ready
      const timer = setTimeout(() => setIsReady(true), 100);
      return () => clearTimeout(timer);
    } else {
      setIsReady(false);
    }
  }, [isFocused]);
  const { colors, isDark } = useTheme();
  const { groups } = useGroupStore();
  const { currentUser } = useProfileStore();
  const { friends } = useFriendsStore();
  const { addChore } = useChoreStore();
  const [state, actions] = useChoreWizard();
  const [showSuccess, setShowSuccess] = useState(false);

  // Handle quickChore parameter from Quick Add
  useEffect(() => {
    if (route.params?.quickChore) {
      const { title, category, difficulty, points } = route.params.quickChore;
      actions.updateMany({
        title,
        category,
        points,
        // Set difficulty-related fields if needed
      });
    }
  }, [route.params?.quickChore, actions]);

  // Handle prefillAssignee from chat quick action
  useEffect(() => {
    if (route.params?.prefillAssignee) {
      actions.updateMany({
        assignmentMode: 'single',
        assignees: [route.params.prefillAssignee]
      });
    }
  }, [route.params?.prefillAssignee, actions]);

  const { top, bottom } = useSafeAreaInsets();

  const handleClose = () => {
    // Check for unsaved changes
    const hasUnsavedChanges = 
      state.title.trim().length > 0 ||
      (state.description?.trim().length ?? 0) > 0 ||
      state.assignees.length > 0 ||
      state.groupId.length > 0 ||
      state.points > 0;

    if (hasUnsavedChanges && !showSuccess) {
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
              actions.reset();
              navigation.goBack();
            },
          },
        ]
      );
    } else {
      actions.reset();
      navigation.goBack();
    }
  };

  const groupOptions = useMemo(() => {
    // Ensure unique groups and limit to 2 to avoid demo-data overload / duplicate keys
    const uniq = new Map<string, { id: string; name: string }>();
    for (const g of groups) {
      if (!g?.id || !g?.name) continue;
      if (!uniq.has(g.id)) uniq.set(g.id, { id: g.id, name: g.name });
    }
    return Array.from(uniq.values()).slice(0, 2);
  }, [groups]);

  // Don't render anything until screen is ready to prevent layout flash
  if (!isFocused || !isReady) {
    return null;
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.select({ ios: "padding", android: undefined })}
      style={[styles.flex, { backgroundColor: isDark ? '#0B0F13' : '#F7F7F9' }]}
    >
      <View
        style={[
          styles.container,
          {
            paddingTop: top + 16,
            paddingBottom: bottom > 20 ? bottom : bottom + 16,
            backgroundColor: isDark ? '#0B0F13' : '#F7F7F9',
          },
        ]}
      >
        <View style={styles.header}>
          <Text style={[styles.title, { color: isDark ? '#FFFFFF' : '#111827' }]}>
            Create Chore
          </Text>
          <Pressable onPress={handleClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color={isDark ? '#9CA3AF' : '#6B7280'} />
          </Pressable>
        </View>

        <ProgressIndicator currentStep={state.currentStep} stepLabels={["Basics", "People & Schedule", "Review"]} />

        {state.currentStep === 1 && (
          <Step1_Basics state={state} updateField={actions.updateField} onNext={actions.nextStep} groups={groupOptions} />
        )}
        {state.currentStep === 2 && (
          <Step2_PeopleAndSchedule
            state={state}
            updateField={actions.updateField}
            onNext={actions.nextStep}
            onBack={actions.previousStep}
            members={[...(currentUser ? [{ id: currentUser.id, name: 'You' }] : []), ...friends]}
          />
        )}
        {state.currentStep === 3 && (
          <Step3_Review
            state={state}
            onBack={actions.previousStep}
            updateField={actions.updateField}
            groups={groupOptions}
            onCreate={async () => {
              // ✅ FIX: Handle optional groupId - use empty string or undefined for individual chores
              const choreGroupId = state.groupId || (state.assignmentMode === 'single' ? '' : undefined);
              const userId = getCurrentUserId();
              const choreId = Date.now().toString();
              
              addChore({
                id: choreId,
                title: state.title,
                description: state.description || undefined,
                groupId: choreGroupId || '', // Use empty string if no group (individual chore)
                category: state.category,
                points: state.points,
                assignedTo: state.assignmentMode === 'single' ? state.assignees[0] : undefined,
                dueDate: state.dueDate,
                status: 'pending',
                createdAt: new Date(),
                createdBy: userId || '', // ✅ SECURITY: Use authenticated userId
                photo: state.photo || undefined,
                isRecurring: state.recurrence.type !== 'none',
                recurringPattern: state.recurrence.type !== 'none' ? (state.recurrence.type as 'daily' | 'weekly' | 'monthly') : undefined,
                choreType: state.assignmentMode === 'grab' ? 'grab' : state.assignmentMode === 'rotate' ? 'group' : 'individual',
                grabStatus: state.assignmentMode === 'grab' ? 'available' : undefined,
                rotation: state.assignmentMode === 'rotate' ? { members: state.rotationPool } as any : undefined,
                recurrence: state.recurrence.type !== 'none' ? state.recurrence as any : undefined,
                reminders: state.reminders.enabled ? state.reminders as any : undefined,
                // ✅ CRITICAL: Set verificationType based on chore type
                // Individual chores: auto-approve (no verification needed)
                // Group/grab chores: require group approval (for fairness)
                verificationType: state.assignmentMode === 'single' && !choreGroupId 
                  ? 'auto' as const 
                  : 'group_approval' as const,
              } as any);

              // Schedule reminder notification if enabled
              if (state.reminders.enabled && state.dueDate) {
                try {
                  const reminderDate = calculateReminderDate(
                    state.dueDate,
                    state.reminders.when,
                    state.reminders.minutesBefore
                  );

                  if (reminderDate) {
                    // Calculate time until due for better message
                    let reminderMessage = '';
                    if (state.reminders.when === 'on_due') {
                      reminderMessage = 'This chore is due now';
                    } else if (state.reminders.when === 'day_before') {
                      reminderMessage = 'This chore is due tomorrow';
                    } else if (state.reminders.when === 'custom' && state.reminders.minutesBefore) {
                      const hours = Math.floor(state.reminders.minutesBefore / 60);
                      const minutes = state.reminders.minutesBefore % 60;
                      if (hours > 0 && minutes > 0) {
                        reminderMessage = `This chore is due in ${hours}h ${minutes}m`;
                      } else if (hours > 0) {
                        reminderMessage = `This chore is due in ${hours} hour${hours > 1 ? 's' : ''}`;
                      } else {
                        reminderMessage = `This chore is due in ${minutes} minute${minutes > 1 ? 's' : ''}`;
                      }
                    } else {
                      reminderMessage = 'This chore is due soon';
                    }
                    
                    // Schedule notification
                    const notificationId = await pushNotificationService.scheduleLocalNotification(
                      `🔔 Reminder: ${state.title}`,
                      reminderMessage,
                      {
                        type: 'chore_reminder',
                        choreId: choreId,
                        title: state.title,
                      },
                      {
                        date: reminderDate,
                      }
                    );

                    // Store notification ID in chore (if we need to cancel it later)
                    // Note: We could update the chore with notificationId, but it's already saved
                    console.log(`✅ Scheduled reminder notification for chore "${state.title}" at ${reminderDate.toLocaleString()}`);
                  }
                } catch (error) {
                  console.error('Failed to schedule reminder notification:', error);
                  // Don't block chore creation if reminder scheduling fails
                }
              }

              // Save as template if requested
              if (state.saveAsTemplate && userId) {
                try {
                  // Build template object, excluding undefined values
                  const templateData: any = {
                    type: 'chore',
                    userId: userId,
                    name: state.title,
                    category: state.category,
                    description: state.description,
                    points: state.points,
                    isRecurring: state.recurrence.type !== 'none',
                  };
                  
                  // Only add optional fields if they have values
                  if (choreGroupId) templateData.groupId = choreGroupId;
                  if (state.recurrence.type !== 'none') {
                    templateData.recurringPattern = `${state.recurrence.type}${state.recurrence.interval ? `_${state.recurrence.interval}` : ''}`;
                  }
                  
                  await templatesService.createTemplate(templateData);
                } catch (error) {
                  console.error('Failed to save chore template:', error);
                  // Don't block chore creation if template save fails
                }
              }

              setShowSuccess(true);
              setTimeout(() => {
                actions.reset();
                navigation.goBack();
              }, 2500);
            }}
            members={[...(currentUser ? [{ id: currentUser.id, name: 'You' }] : []), ...friends]}
          />
        )}
        {showSuccess && (
          <TaskCreatedSuccess onComplete={() => {
            setShowSuccess(false);
          }} />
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
  },
  closeButton: {
    padding: 8,
    borderRadius: 999,
  },
});

export default React.memo(ChoreCreateScreen);


