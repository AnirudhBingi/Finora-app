/**
 * Create Ride Screen - 3-Step Wizard
 * 
 * Refactored to use wizard pattern matching FinanceWizardModal and ChoreCreateScreen
 * Supports three ride types:
 * - give_ride: Charge friends full amount
 * - split_ride: Split costs equally among group
 * - community_post: Post ride offer to community feed
 */

import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, Pressable, Alert, KeyboardAvoidingView, Platform, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute, useIsFocused } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import { isAfter } from 'date-fns';
import { RootStackParamList } from '../types';
import { Expense } from '../types';
import { useProfileStore } from '../state/stores/useProfileStore';
import { useFriendsStore } from '../state/stores/useFriendsStore';
import { useGroupStore } from '../state/stores/useGroupStore';
import { useSharedExpenseStore } from '../state/stores/useSharedExpenseStore';
import { useRideLoggerStore } from '../state/useRideLoggerStore';
import { useTheme } from '../context/ThemeContext';
import { useRideWizard, type RideWizardStep } from '../hooks/useRideWizard';
import { ProgressIndicator } from '../components/billchop/ProgressIndicator';
import { Step1_RideTypeAndDetails } from '../components/rides/Step1_RideTypeAndDetails';
import { Step2_PassengersAndSelection } from '../components/rides/Step2_PassengersAndSelection';
import { Step3_ReviewAndConfirm } from '../components/rides/Step3_ReviewAndConfirm';
import { advancedFeaturesService } from '../services/facade/advancedFeaturesService';
import { getCurrentUserId } from '../utils/authUtils';
import { communityService } from '../services/facade/communityService';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export default function CreateRideScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NavigationProp>();
  const isFocused = useIsFocused();
  const route = useRoute<RouteProp<RootStackParamList, 'CreateRide'>>();
  const { colors, isDark } = useTheme();
  const { top, bottom } = insets;
  
  const { currentUser } = useProfileStore();
  const { friends, loadFriendsFromFirebase, subscribeToFriendRequests } = useFriendsStore();
  const { groups, loadGroupsFromFirebase } = useGroupStore();
  const { addExpense, updateExpense } = useSharedExpenseStore();
  const { favoriteRiders } = useRideLoggerStore();
  
  const [state, actions] = useRideWizard();
  const [isSaving, setIsSaving] = useState(false);
  const [isReady, setIsReady] = useState(false);
  
  // Check if editing
  const editExpenseParam = route.params?.editExpense;
  const editExpense: Expense | undefined = editExpenseParam ? editExpenseParam as Expense : undefined;
  const isEditing = !!editExpense;

  // Load friends and groups, subscribe to updates
  useEffect(() => {
    if (!currentUser?.id) return;
    loadFriendsFromFirebase();
    loadGroupsFromFirebase(currentUser.id);
    const unsubscribe = subscribeToFriendRequests(currentUser.id);
    return unsubscribe;
  }, [currentUser?.id, loadFriendsFromFirebase, loadGroupsFromFirebase, subscribeToFriendRequests]);

  // Load expense data if editing
  useEffect(() => {
    if (isEditing && editExpense) {
      // Ensure editExpense has all required Expense properties
      const expenseWithDetails: Expense = {
        ...editExpense,
        category: editExpense.category || 'transportation',
        paidBy: editExpense.paidBy || '',
        createdAt: editExpense.createdAt || new Date(),
        isDraft: editExpense.isDraft ?? false,
      };
      actions.loadFromExpense(expenseWithDetails);
      return;
    }
    
    // Pre-fill from route params (for new rides)
    if (route.params?.rideDescription) {
      actions.updateField('description', route.params.rideDescription);
    }
    if (route.params?.selectedPassenger) {
      actions.updateField('selectedFriends', [route.params.selectedPassenger]);
    }
    
    // Pre-fill from template
    if (route.params?.template && !isEditing) {
      const template = route.params.template;
      if (template.description) actions.updateField('description', template.description);
      if (template.fromLocation) actions.updateField('fromLocation', template.fromLocation);
      if (template.toLocation) actions.updateField('toLocation', template.toLocation);
      if (template.costType) actions.updateField('costType', template.costType);
      if (template.fixedCost) actions.updateField('fixedCost', template.fixedCost);
      if (template.distance) actions.updateField('distance', template.distance);
      if (template.perMileRate) actions.updateField('perMileRate', template.perMileRate);
    }
  }, [isEditing, editExpense, route.params, actions]);

  // Wait for screen to be focused
  useEffect(() => {
    if (isFocused) {
      const timer = setTimeout(() => setIsReady(true), 100);
      return () => clearTimeout(timer);
    } else {
      setIsReady(false);
    }
  }, [isFocused]);

  const handleClose = useCallback(() => {
    const hasUnsavedChanges = 
      state.description.trim().length > 0 ||
      state.selectedFriends.length > 0 ||
      state.selectedGroupMembers.length > 0 ||
      state.favoriteRiders.length > 0 ||
      (state.costType === 'fixed' && state.fixedCost.trim().length > 0) ||
      (state.costType === 'per_mile' && (state.distance.trim().length > 0 || state.perMileRate !== '0.50'));

    if (hasUnsavedChanges && !isSaving) {
      Alert.alert(
        'Discard changes?',
        'You have unsaved changes. Are you sure you want to leave?',
        [
          {
            text: "Keep Editing",
            style: 'cancel',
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
  }, [state, isSaving, actions, navigation]);

  const handleCreateRide = useCallback(async () => {
    if (isSaving) return;

    const userId = getCurrentUserId();
    if (!userId) {
      Alert.alert('Error', 'Please sign in to create a ride');
      return;
    }

    setIsSaving(true);

    try {
      // Calculate total cost
      const totalCost = state.costType === 'fixed'
        ? parseFloat(state.fixedCost || '0')
        : parseFloat(state.distance || '0') * parseFloat(state.perMileRate || '0');

      if (totalCost <= 0) {
        Alert.alert('Error', 'Please enter a valid cost');
        setIsSaving(false);
        return;
      }

      let communityPostId: string | undefined;
      let splitBetween: string[] = [];

      // Handle community post creation
      if (state.rideType === 'community_post' && state.postToCommunity) {
        try {
          // Create community post (using 'general' type with ride details in content)
          const rideDetailsText = [
            state.fromLocation && `From: ${state.fromLocation}`,
            state.toLocation && `To: ${state.toLocation}`,
            state.rideDate && `Date: ${state.rideDate.toLocaleDateString()}`,
            state.rideTime && `Time: ${state.rideTime}`,
            `Cost: $${totalCost.toFixed(2)} ${state.costType === 'per_mile' ? `(${state.distance} miles @ $${state.perMileRate}/mile)` : '(fixed rate)'}`,
          ].filter(Boolean).join('\n');

          const postId = await communityService.posts.createPost({
            userId,
            userName: currentUser?.name || 'User',
            userProfilePicture: currentUser?.profilePicture || undefined,
            userReliabilityScore: 0, // Default, will be calculated by service
            title: state.communityPostTitle || state.description,
            content: `${state.communityPostDescription || `Ride offer: ${state.description}`}\n\n${rideDetailsText}`,
            type: 'general',
            isPublic: true,
            tags: ['ride', 'transportation', 'carpool'],
            isActive: true,
            isVerified: false,
            status: 'active',
            userLiked: false,
            userCommented: false,
            userShared: false,
            likes: 0,
            comments: 0,
            shares: 0,
            views: 0,
            createdAt: new Date(),
            updatedAt: new Date(),
            // Store ride details - link via expense.rideDetails.communityPostId
          });
          communityPostId = postId;
        } catch (error) {
          console.error('Failed to create community post:', error);
          Alert.alert('Error', 'Failed to post to community. Please try again.');
          setIsSaving(false);
          return;
        }
      }

      // Determine splitBetween based on ride type
      if (state.rideType === 'give_ride') {
        // ✅ FIXED: For give_ride, driver is NOT in splitBetween - only passengers
        splitBetween = [...state.selectedFriends, ...state.favoriteRiders];
        // Ensure driver is NOT included
        splitBetween = splitBetween.filter(id => id !== userId);
      } else if (state.rideType === 'split_ride') {
        if (state.selectedGroupId && state.selectedGroupMembers.length > 0) {
          // ✅ FIXED: For split_ride, driver can be selected/unselected
          // If driver is in selectedGroupMembers, they're included in split
          // If not, they're not included (they don't pay their share)
          splitBetween = state.selectedGroupMembers;
          // Note: Driver can be in splitBetween if they selected themselves
        } else {
          Alert.alert('Error', 'Please select group members');
          setIsSaving(false);
          return;
        }
      }
      // For community_post, splitBetween is empty initially (will be filled when someone accepts)

      if (state.rideType !== 'community_post' && splitBetween.length === 0) {
        Alert.alert('Error', 'Please select at least one passenger');
        setIsSaving(false);
        return;
      }

      // Create expense update payload
      // IMPORTANT: For give_ride, do NOT set splitMethod - balance calculator will handle it
      // For split_ride, explicitly set splitMethod to 'equal'
      const rideExpenseUpdate: Partial<Expense> = {
        title: `🚗 ${state.description}`,
        description: state.costType === 'fixed'
          ? `Ride expense - $${totalCost.toFixed(2)} total`
          : `${state.distance} miles @ $${state.perMileRate}/mile`,
        amount: totalCost,
        category: 'transportation',
        paidBy: userId,
        splitBetween,
        date: state.rideDate || new Date(),
        isRideShare: true, // CRITICAL: This flag ensures balance calculator uses rideshare logic
        rideDetails: {
          type: state.costType,
          distance: state.costType === 'per_mile' ? parseFloat(state.distance || '0') : 0,
          duration: (isEditing && editExpense?.rideDetails?.duration) ? editExpense.rideDetails.duration : 0,
          rate: state.costType === 'per_mile' ? parseFloat(state.perMileRate || '0') : totalCost,
          rideType: state.rideType, // CRITICAL: Must be set for balance calculator to work correctly
          fromLocation: state.fromLocation,
          toLocation: state.toLocation,
          rideDate: state.rideDate,
          ...(communityPostId && { communityPostId }),
          // Preserve existing communityPostId if editing and not changing
          ...(isEditing && editExpense?.rideDetails?.communityPostId && !communityPostId && {
            communityPostId: editExpense.rideDetails.communityPostId,
          }),
          // Recurring ride properties
          ...(state.isRecurring && state.recurringPattern && {
            isRecurring: true,
            recurringPattern: state.recurringPattern,
            recurringEndDate: state.recurringEndDate,
            recurringSeriesId: isEditing && editExpense?.rideDetails?.recurringSeriesId
              ? editExpense.rideDetails.recurringSeriesId
              : `ride_series_${Date.now()}_${userId}`, // Generate unique series ID for new recurring rides
          }),
        },
        // Only set splitMethod for split_ride - give_ride should NOT have splitMethod
        // This ensures balance calculator uses rideshare logic (full amount per passenger)
        ...(state.rideType === 'split_ride' && {
          splitMethod: 'equal' as const,
        }),
      };

      // Update or create expense
      let expenseId: string;
      if (isEditing && editExpense) {
        expenseId = editExpense.id;
        await updateExpense(expenseId, rideExpenseUpdate);
      } else {
        expenseId = Date.now().toString();
        await addExpense({
          ...rideExpenseUpdate,
          id: expenseId,
          createdBy: userId,
          createdAt: new Date(),
          isDraft: false,
          currency: 'USD',
        } as Expense);
        
        // ✅ Save as template if requested
        if (state.saveAsTemplate && userId && state.templateName.trim()) {
          try {
            const { templatesService } = await import('../services/facade/templatesService');
            await templatesService.createTemplate({
              type: 'rideshare',
              userId: userId,
              name: state.templateName.trim(),
              description: state.description || undefined,
              fromLocation: state.fromLocation || undefined,
              toLocation: state.toLocation || undefined,
              rate: totalCost,
              rateType: state.costType,
              commonPassengers: state.rideType === 'give_ride' ? [...state.selectedFriends, ...state.favoriteRiders] : undefined,
            });
            console.log(`✅ Saved ride template: "${state.templateName}"`);
          } catch (error) {
            console.error('Failed to save ride template:', error);
            // Don't block ride creation if template save fails
          }
        }
        
        // ✅ Create ride reminder if enabled and ride is scheduled
        if (state.enableReminder && state.rideDate && isAfter(new Date(state.rideDate), new Date())) {
          try {
            const { loadReminderService } = await import('../utils/lazyServices');
            const reminderService = await loadReminderService();
            
            // Calculate reminder date: ride date/time minus hours before
            const rideDateTime = new Date(state.rideDate);
            if (state.rideTime) {
              const [hours, minutes] = state.rideTime.split(':').map(Number);
              rideDateTime.setHours(hours, minutes, 0, 0);
            }
            const reminderDate = new Date(rideDateTime);
            reminderDate.setHours(reminderDate.getHours() - state.reminderHoursBefore);
            
            // Only create reminder if reminder date is in the future
            if (isAfter(reminderDate, new Date())) {
              await reminderService.createReminder(
                userId,
                'local', // Use local mode for rides
                {
                  title: `🚗 Ride Reminder: ${state.description}`,
                  description: `Don't forget your ride${state.fromLocation && state.toLocation ? ` from ${state.fromLocation} to ${state.toLocation}` : ''}`,
                  amount: totalCost,
                  currency: 'USD',
                  dueDate: reminderDate,
                  nextDueDate: reminderDate,
                  frequency: 'one_time',
                  reminderDays: [0], // Remind on the day
                  isActive: true,
                  reminderType: 'other',
                  notes: `Linked to ride expense: ${expenseId}`,
                }
              );
              console.log(`✅ Created ride reminder for ${reminderDate.toISOString()}`);
            }
          } catch (error) {
            console.error('Failed to create ride reminder:', error);
            // Don't block ride creation if reminder creation fails
          }
        }
      }

      // Send ride request notifications (only for new rides with passengers)
      if (splitBetween.length > 0 && !isEditing) {
        const creatorName = currentUser?.name || 'Someone';
        const rideDescription = state.description || 'Ride';
        
        await Promise.all(
          splitBetween.map(async (passengerId) => {
            try {
              // Use ride-specific notification for better UX
              await advancedFeaturesService.notifications.sendRideRequestNotification(
                passengerId,
                creatorName,
                rideDescription,
                state.fromLocation,
                state.toLocation,
                totalCost,
                expenseId
              );
            } catch (notifErr) {
              console.warn('Ride notification failed:', notifErr);
            }
          })
        );
      }

      // Success message
      const successMessage = isEditing
        ? 'Ride updated successfully!'
        : state.rideType === 'community_post'
        ? 'Ride offer posted to community!'
        : state.rideType === 'split_ride'
        ? `Ride created! ${splitBetween.length + 1} people will split $${totalCost.toFixed(2)}`
        : `Ride logged! ${splitBetween.length} passenger${splitBetween.length > 1 ? 's' : ''} owe${splitBetween.length > 1 ? '' : 's'} you $${totalCost.toFixed(2)} each.`;

      Alert.alert(
        isEditing ? 'Ride Updated Successfully!' : 'Ride Created Successfully!',
        successMessage,
        [
          {
            text: 'View Expenses',
            onPress: () => navigation.navigate('MainTabs')
          },
          {
            text: 'Done',
            onPress: () => {
              actions.reset();
              navigation.goBack();
            }
          }
        ]
      );
    } catch (error) {
      console.error('Failed to create ride:', error);
      Alert.alert('Error', 'Failed to create ride. Please try again.');
    } finally {
      setIsSaving(false);
    }
  }, [state, currentUser, addExpense, navigation, actions, isSaving]);

  if (!isFocused || !isReady) {
    return null;
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.select({ ios: "padding", android: undefined })}
      style={[styles.flex, { backgroundColor: colors.background }]}
    >
      <View
        style={[
          styles.container,
          {
            paddingTop: top + 16,
            paddingBottom: bottom > 20 ? bottom : bottom + 16,
            backgroundColor: colors.background,
          },
        ]}
      >
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>
            {isEditing ? 'Edit Ride' : 'Create Ride'}
          </Text>
          <Pressable onPress={handleClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color={colors.textSecondary} />
          </Pressable>
        </View>

        <ProgressIndicator 
          currentStep={state.currentStep} 
          stepLabels={["Ride Type & Details", "Passengers & Selection", "Review & Confirm"]}
          completedSteps={state.completedSteps}
          onStepPress={(step) => {
            if (step === state.currentStep) return;
            const stepNum = step as RideWizardStep;
            if (stepNum < state.currentStep || state.completedSteps.has(stepNum)) {
              actions.goToStep(stepNum);
            }
          }}
          allowJumpToCompleted
        />

        {state.currentStep === 1 && (
          <Step1_RideTypeAndDetails
            state={state}
            onUpdateField={actions.updateField}
            onNext={actions.nextStep}
          />
        )}

        {state.currentStep === 2 && (
          <Step2_PassengersAndSelection
            state={state}
            onUpdateField={actions.updateField}
            onNext={actions.nextStep}
            onBack={actions.previousStep}
            friends={friends}
            favoriteRiders={favoriteRiders}
            groups={groups}
            currentUserId={currentUser?.id}
            currentUser={currentUser ? { id: currentUser.id, name: currentUser.name || 'You', email: currentUser.email } : undefined}
          />
        )}

        {state.currentStep === 3 && (
          <Step3_ReviewAndConfirm
            state={state}
            onBack={actions.previousStep}
            onCreate={handleCreateRide}
            friends={friends}
            favoriteRiders={favoriteRiders}
            groups={groups}
            isSaving={isSaving}
            isEditing={isEditing}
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
