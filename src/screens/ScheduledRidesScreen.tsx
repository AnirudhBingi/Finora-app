/**
 * ScheduledRidesScreen
 * 
 * Displays upcoming scheduled rides (rides with future dates)
 * Shows ride details, participants, and allows cancellation
 * Also shows recurring rides
 */

import React, { useState, useMemo, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Alert,
  RefreshControl,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { format, isAfter, parseISO } from 'date-fns';

import TopBar from '../components/TopBar';
import { BoldCard, BoldActionButton, SectionHeader } from '../components/UIComponents';
import { useTheme } from '../context/ThemeContext';
import { useSharedExpenseStore } from '../state/stores/useSharedExpenseStore';
import { useProfileStore } from '../state/stores/useProfileStore';
import { useFriendsStore } from '../state/stores/useFriendsStore';
import { getCurrentUserId } from '../utils/authUtils';
import { RootStackParamList } from '../types/navigation';
import { Expense } from '../types';
import AppIcon from '../components/AppIcon';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export default function ScheduledRidesScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NavigationProp>();
  const { colors } = useTheme();
  const { expenses, deleteExpense, loadExpensesFromFirebase } = useSharedExpenseStore();
  const { currentUser } = useProfileStore();
  const { friends } = useFriendsStore();
  const userId = getCurrentUserId();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (userId) {
      loadRides();
      checkAndCreateRecurringInstances();
    }
  }, [userId, expenses]);

  // Check for recurring rides that need next instances generated
  const checkAndCreateRecurringInstances = useCallback(async () => {
    if (!userId) return;
    
    const now = new Date();
    const storeState = useSharedExpenseStore.getState();
    const currentExpenses = storeState.expenses;
    const { addExpense } = storeState;
    
    // Find recurring rides where the ride date has passed but next instance hasn't been created
    const recurringRides = currentExpenses.filter((expense) => {
      if (!expense.isRideShare || !expense.rideDetails?.isRecurring || !expense.rideDetails?.recurringPattern) {
        return false;
      }
      
      const rideDate = expense.rideDetails?.rideDate 
        ? (expense.rideDetails.rideDate instanceof Date 
            ? expense.rideDetails.rideDate 
            : new Date(expense.rideDetails.rideDate))
        : expense.date instanceof Date 
          ? expense.date 
          : new Date(expense.date);
      
      // Check if ride date has passed
      return rideDate < now;
    });
    
    // Group by series ID to avoid duplicate generation
    const seriesMap = new Map<string, Expense>();
    recurringRides.forEach(ride => {
      const seriesId = ride.rideDetails?.recurringSeriesId || ride.id;
      if (!seriesMap.has(seriesId)) {
        seriesMap.set(seriesId, ride);
      }
    });
    
    // Generate next instance for each unique series
    for (const [seriesId, originalRide] of seriesMap) {
      try {
        const rideDate = originalRide.rideDetails?.rideDate 
          ? (originalRide.rideDetails.rideDate instanceof Date 
              ? originalRide.rideDetails.rideDate 
              : new Date(originalRide.rideDetails.rideDate))
          : originalRide.date instanceof Date 
            ? originalRide.date 
            : new Date(originalRide.date);
        
        // Calculate next ride date based on pattern
        const nextRideDate = new Date(rideDate);
        const pattern = originalRide.rideDetails?.recurringPattern;
        
        switch (pattern) {
          case 'daily':
            nextRideDate.setDate(nextRideDate.getDate() + 1);
            break;
          case 'weekly':
            nextRideDate.setDate(nextRideDate.getDate() + 7);
            break;
          case 'monthly':
            nextRideDate.setMonth(nextRideDate.getMonth() + 1);
            break;
        }
        
        // Check if next instance already exists
        const nextInstanceExists = currentExpenses.some(e => 
          e.isRideShare && 
          e.rideDetails?.recurringSeriesId === seriesId &&
          e.rideDetails?.rideDate &&
          Math.abs(
            (e.rideDetails.rideDate instanceof Date 
              ? e.rideDetails.rideDate.getTime() 
              : new Date(e.rideDetails.rideDate).getTime()) - nextRideDate.getTime()
          ) < 24 * 60 * 60 * 1000 // Within 24 hours (to account for time differences)
        );
        
        // Check if end date has passed
        const endDate = originalRide.rideDetails?.recurringEndDate;
        const shouldCreate = !endDate || nextRideDate <= endDate;
        
        if (!nextInstanceExists && shouldCreate && nextRideDate > now) {
          // Create next recurring instance
          const nextRide: Expense = {
            ...originalRide,
            id: Date.now().toString() + '_recurring',
            date: nextRideDate,
            createdAt: new Date(),
            rideDetails: {
              ...originalRide.rideDetails,
              rideDate: nextRideDate,
            },
          };
          
          await addExpense(nextRide);
          console.log(`✅ Created next recurring ride instance for series ${seriesId}`);
        }
      } catch (error) {
        console.error(`Failed to create next recurring instance for series ${seriesId}:`, error);
      }
    }
  }, [userId, expenses]);

  const loadRides = async () => {
    setLoading(true);
    try {
      await loadExpensesFromFirebase(userId!);
    } catch (error) {
      console.error('Failed to load scheduled rides:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadRides();
  }, []);

  // Filter scheduled rides (isRideShare: true and date > now)
  const scheduledRides = useMemo(() => {
    const now = new Date();
    return expenses
      .filter((expense) => {
        if (!expense.isRideShare) return false;
        
        // Check if ride date is in the future
        const rideDate = expense.rideDetails?.rideDate 
          ? (expense.rideDetails.rideDate instanceof Date 
              ? expense.rideDetails.rideDate 
              : new Date(expense.rideDetails.rideDate))
          : expense.date instanceof Date 
            ? expense.date 
            : new Date(expense.date);
        
        return isAfter(rideDate, now);
      })
      .sort((a, b) => {
        // Sort by date (upcoming first)
        const dateA = a.rideDetails?.rideDate
          ? (a.rideDetails.rideDate instanceof Date ? a.rideDetails.rideDate : new Date(a.rideDetails.rideDate))
          : a.date instanceof Date ? a.date : new Date(a.date);
        const dateB = b.rideDetails?.rideDate
          ? (b.rideDetails.rideDate instanceof Date ? b.rideDetails.rideDate : new Date(b.rideDetails.rideDate))
          : b.date instanceof Date ? b.date : new Date(b.date);
        
        return dateA.getTime() - dateB.getTime();
      });
  }, [expenses]);

  const getRideDate = (expense: Expense): Date => {
    if (expense.rideDetails?.rideDate) {
      return expense.rideDetails.rideDate instanceof Date
        ? expense.rideDetails.rideDate
        : new Date(expense.rideDetails.rideDate);
    }
    return expense.date instanceof Date ? expense.date : new Date(expense.date);
  };

  const getRideTime = (expense: Expense): string | undefined => {
    // Extract time from rideDetails or date
    const rideDate = getRideDate(expense);
    const hours = rideDate.getHours().toString().padStart(2, '0');
    const minutes = rideDate.getMinutes().toString().padStart(2, '0');
    return `${hours}:${minutes}`;
  };

  const getParticipantNames = (expense: Expense): string[] => {
    return expense.splitBetween
      .map((id) => {
        if (id === userId) return currentUser?.name || 'You';
        const friend = friends.find((f) => f.id === id);
        return friend?.name || 'Unknown';
      })
      .filter(Boolean) as string[];
  };

  const getRideTypeLabel = (expense: Expense): string => {
    const rideType = expense.rideDetails?.rideType;
    switch (rideType) {
      case 'give_ride': return 'Give Ride';
      case 'split_ride': return 'Split Ride';
      case 'community_post': return 'Community Post';
      default: return 'Ride';
    }
  };

  const handleCancelRide = (expense: Expense) => {
    const isRecurring = expense.rideDetails?.isRecurring;
    
    Alert.alert(
      isRecurring ? 'Cancel Recurring Ride Series' : 'Cancel Scheduled Ride',
      isRecurring
        ? `This is a recurring ride. Do you want to cancel just this instance or stop the entire recurring series?`
        : `Are you sure you want to cancel "${expense.title.replace('🚗 ', '')}"? This will delete the ride expense.`,
      [
        { text: 'Cancel', style: 'cancel' },
        ...(isRecurring ? [
          {
            text: 'Cancel This Instance',
            style: 'default',
            onPress: async () => {
              try {
                await deleteExpense(expense.id);
                Alert.alert('Success', 'This ride instance cancelled');
              } catch (error) {
                console.error('Failed to cancel ride:', error);
                Alert.alert('Error', 'Failed to cancel ride');
              }
            },
          },
          {
            text: 'Stop Recurring',
            style: 'destructive',
            onPress: async () => {
              try {
                // Update all rides in the series to stop recurring
                const seriesId = expense.rideDetails?.recurringSeriesId;
                if (seriesId) {
                  const seriesRides = expenses.filter(
                    e => e.isRideShare && 
                    e.rideDetails?.recurringSeriesId === seriesId &&
                    e.rideDetails?.isRecurring &&
                    e.rideDetails?.rideDate &&
                    isAfter(
                      e.rideDetails.rideDate instanceof Date 
                        ? e.rideDetails.rideDate 
                        : new Date(e.rideDetails.rideDate),
                      new Date()
                    )
                  );
                  
                  // Update all future instances to stop recurring
                  await Promise.all(
                    seriesRides.map(ride => 
                      deleteExpense(ride.id).catch(err => 
                        console.error(`Failed to delete ride ${ride.id}:`, err)
                      )
                    )
                  );
                  
                  Alert.alert('Success', 'Recurring ride series stopped. All future instances cancelled.');
                } else {
                  // Fallback: just delete this one and update it
                  await deleteExpense(expense.id);
                  Alert.alert('Success', 'Recurring ride series stopped');
                }
              } catch (error) {
                console.error('Failed to stop recurring ride:', error);
                Alert.alert('Error', 'Failed to stop recurring ride');
              }
            },
          },
        ] : [
          {
            text: 'Delete Ride',
            style: 'destructive',
            onPress: async () => {
              try {
                await deleteExpense(expense.id);
                Alert.alert('Success', 'Scheduled ride cancelled');
              } catch (error) {
                console.error('Failed to cancel ride:', error);
                Alert.alert('Error', 'Failed to cancel ride');
              }
            },
          },
        ]),
      ]
    );
  };

  const handleViewRide = (expense: Expense) => {
    navigation.navigate('ExpenseDetail', { expenseId: expense.id });
  };

  const renderRideCard = (expense: Expense, index: number) => {
    const rideDate = getRideDate(expense);
    const rideTime = getRideTime(expense);
    const participantNames = getParticipantNames(expense);
    const isDriver = expense.paidBy === userId;
    const rideTypeLabel = getRideTypeLabel(expense);

    const isUpcoming = isAfter(rideDate, new Date());

    return (
      <Animated.View key={expense.id} entering={FadeInUp.delay(index * 50)}>
        <BoldCard
          color={colors.surface}
          style={{ marginBottom: 16, padding: 16 }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 12 }}>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                <View style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  backgroundColor: colors.primary + '20',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: 12,
                }}>
                  <AppIcon name="car" size={20} color={colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 18, fontWeight: '700', color: colors.textPrimary }}>
                    {expense.title.replace('🚗 ', '')}
                  </Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                    <View style={{ backgroundColor: colors.primary + '20', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4 }}>
                      <Text style={{ fontSize: 11, fontWeight: '600', color: colors.primary }}>
                        {rideTypeLabel}
                      </Text>
                    </View>
                    {isDriver && (
                      <View style={{ backgroundColor: colors.success + '20', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4, marginLeft: 6 }}>
                        <Text style={{ fontSize: 11, fontWeight: '600', color: colors.success }}>
                          DRIVER
                        </Text>
                      </View>
                    )}
                    {expense.rideDetails?.isRecurring && expense.rideDetails.recurringPattern && (
                      <View style={{ backgroundColor: colors.tertiary + '20', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4, marginLeft: 6, flexDirection: 'row', alignItems: 'center' }}>
                        <AppIcon name="repeat" size={10} color={colors.tertiary} />
                        <Text style={{ fontSize: 11, fontWeight: '600', color: colors.tertiary, marginLeft: 4 }}>
                          {expense.rideDetails.recurringPattern.toUpperCase()}
                        </Text>
                      </View>
                    )}
                  </View>
                </View>
              </View>

              {/* Date & Time */}
              <View style={{ marginLeft: 52, gap: 6 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <AppIcon name="calendar" size={14} color={colors.textSecondary} />
                  <Text style={{ fontSize: 14, color: colors.textPrimary, marginLeft: 6, fontWeight: '600' }}>
                    {format(rideDate, 'EEEE, MMMM dd, yyyy')}
                  </Text>
                </View>
                {rideTime && (
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <AppIcon name="time" size={14} color={colors.textSecondary} />
                    <Text style={{ fontSize: 14, color: colors.textPrimary, marginLeft: 6 }}>
                      {rideTime}
                    </Text>
                  </View>
                )}

                {/* Locations */}
                {(expense.rideDetails?.fromLocation || expense.rideDetails?.toLocation) && (
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <AppIcon name="location" size={14} color={colors.textSecondary} />
                    <Text style={{ fontSize: 14, color: colors.textSecondary, marginLeft: 6 }}>
                      {expense.rideDetails.fromLocation || 'TBD'} → {expense.rideDetails.toLocation || 'TBD'}
                    </Text>
                  </View>
                )}

                {/* Participants */}
                {participantNames.length > 0 && (
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                    <AppIcon name="people" size={14} color={colors.textSecondary} />
                    <Text style={{ fontSize: 13, color: colors.textSecondary, marginLeft: 6 }}>
                      {isDriver ? 'Passengers' : 'Participants'}: {participantNames.join(', ')}
                    </Text>
                  </View>
                )}

                {/* Cost */}
                <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                  <AppIcon name="cash" size={14} color={colors.textSecondary} />
                  <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textPrimary, marginLeft: 6 }}>
                    ${expense.amount.toFixed(2)}
                    {expense.rideDetails?.type === 'per_mile' && expense.rideDetails.distance
                      ? ` (${expense.rideDetails.distance.toFixed(1)} mi)`
                      : ''}
                  </Text>
                </View>
              </View>
            </View>
          </View>

          <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
            <BoldActionButton
              title="View Details"
              icon="eye"
              color={colors.info}
              onPress={() => handleViewRide(expense)}
              size="small"
              fullWidth
            />
            {expense.createdBy === userId && (
              <BoldActionButton
                title="Cancel"
                icon="close-circle"
                color={colors.error}
                onPress={() => handleCancelRide(expense)}
                size="small"
                fullWidth
              />
            )}
          </View>
        </BoldCard>
      </Animated.View>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background, paddingTop: insets.top }}>
      <TopBar
        title="Scheduled Rides"
        leftIcon="arrow-back"
        onLeftPress={() => navigation.goBack()}
        rightIcon="refresh"
        onRightPress={onRefresh}
      />

      {loading ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={{ fontSize: 14, color: colors.textSecondary, marginTop: 12 }}>
            Loading scheduled rides...
          </Text>
        </View>
      ) : scheduledRides.length === 0 ? (
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32 }}
          showsVerticalScrollIndicator={false}
        >
          <AppIcon name="calendar-outline" size={64} color={colors.textSecondary} />
          <Text style={{ fontSize: 18, fontWeight: '600', color: colors.textPrimary, marginTop: 16, textAlign: 'center' }}>
            No Scheduled Rides
          </Text>
          <Text style={{ fontSize: 14, color: colors.textSecondary, marginTop: 8, textAlign: 'center' }}>
            Create a ride with a future date to see it here
          </Text>
          <BoldActionButton
            title="Create Ride"
            icon="add-circle"
            color={colors.primary}
            onPress={() => navigation.navigate('CreateRide')}
            size="medium"
            style={{ marginTop: 24 }}
          />
        </ScrollView>
      ) : (
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 16 }}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
          }
        >
          <SectionHeader
            title={`Upcoming Rides (${scheduledRides.length})`}
            icon="calendar"
            style={{ marginBottom: 16 }}
          />

          {scheduledRides.map((ride, index) => renderRideCard(ride, index))}
        </ScrollView>
      )}
    </View>
  );
}

