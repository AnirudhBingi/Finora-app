/**
 * Rideshare History Screen
 * 
 * Displays all past rideshare expenses with improved UI/UX
 * - Modern card-based design
 * - Theme-aware colors
 * - Better visual hierarchy
 * - Enhanced stats section
 */

import React, { useCallback } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types';
import { useProfileStore } from '../state/stores/useProfileStore';
import { useFriendsStore } from '../state/stores/useFriendsStore';
import { useSharedExpenseStore } from '../state/stores/useSharedExpenseStore';
import { Expense } from '../types';
import { formatSafe } from '../utils/dateSafe';
import { useTheme } from '../context/ThemeContext';
import { BoldCard, BoldActionButton } from '../components/UIComponents';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { SPACING, RADIUS, FONT_SIZES } from '../constants/designTokens';
import { communityService } from '../services/facade/communityService';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export default function RideshareHistoryScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NavigationProp>();
  const { currentUser } = useProfileStore();
  const { friends } = useFriendsStore();
  const { expenses, deleteExpense } = useSharedExpenseStore();
  const { colors, isDark } = useTheme();
  
  // Filter for rideshare expenses
  const rideshareExpenses = expenses.filter(expense => 
    !expense.isDraft && 
    (expense.isRideShare || 
     expense.category === 'transportation' || 
     expense.title.includes('🚗') || 
     expense.description?.includes('Ride expense'))
  ).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const totalRideshareAmount = rideshareExpenses.reduce((sum, expense) => sum + expense.amount, 0);
  const totalRides = rideshareExpenses.length;
  const avgPerRide = totalRides > 0 ? totalRideshareAmount / totalRides : 0;

  // Calculate total owed/owing using correct rideshare logic
  const totalOwed = rideshareExpenses
    .filter(e => e.paidBy === currentUser?.id)
    .reduce((sum, e) => {
      const rideType = e.rideDetails?.rideType;
      const splitCount = e.splitBetween.length;
      
      if (rideType === 'split_ride') {
        // Split ride: each passenger owes amount / (splitCount + 1) [including driver]
        const perPerson = e.amount / (splitCount + 1);
      return sum + (splitCount * perPerson);
      } else {
        // give_ride & community_post: each passenger owes the FULL amount
        return sum + (splitCount * e.amount);
      }
    }, 0);

  const totalOwing = rideshareExpenses
    .filter(e => e.paidBy !== currentUser?.id && e.splitBetween.includes(currentUser?.id || ''))
    .reduce((sum, e) => {
      const rideType = e.rideDetails?.rideType;
      
      if (rideType === 'split_ride') {
        // Split ride: current user owes amount / (splitCount + 1) [including driver]
        const splitCount = e.splitBetween.length;
        return sum + (e.amount / (splitCount + 1));
      } else {
        // give_ride & community_post: current user owes the FULL amount
        return sum + e.amount;
      }
    }, 0);

  const handleDeleteRide = useCallback((expense: Expense) => {
    const rideType = expense.rideDetails?.rideType;
    const communityPostId = expense.rideDetails?.communityPostId;
    const hasCommunityPost = !!communityPostId;
    
    Alert.alert(
      'Delete Ride',
      `Are you sure you want to delete this ride?\n\n"${expense.title.replace('🚗', '').trim()}"\n$${expense.amount.toFixed(2)}\n${formatSafe(expense.date, 'MMM dd, yyyy')}\n\n${hasCommunityPost ? 'This will also remove the community post.\n\n' : ''}This will update all balances and cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              // Delete community post if it exists
              if (hasCommunityPost && communityPostId) {
                try {
                  await communityService.posts.deletePost(communityPostId);
                } catch (postError) {
                  console.warn('Failed to delete community post:', postError);
                  // Continue with expense deletion even if post deletion fails
                }
              }
              
              // Delete the expense (this will update balances automatically)
              await deleteExpense(expense.id);
              
              // Show success message
              Alert.alert('Success', 'Ride deleted successfully.');
            } catch (error) {
              console.error('Failed to delete ride:', error);
              Alert.alert('Error', 'Failed to delete ride. Please try again.');
            }
          },
        },
      ]
    );
  }, [deleteExpense]);

  const RideshareItem = ({ expense, index }: { expense: Expense; index: number }) => {
    const paidByUser = friends.find(f => f.id === expense.paidBy) || 
                      (currentUser && currentUser.id === expense.paidBy ? currentUser : null) ||
                      { id: expense.paidBy, name: 'Unknown User', email: '', createdAt: new Date() };
    
    const splitCount = expense.splitBetween.length;
    const rideType = expense.rideDetails?.rideType;
    
    // Calculate per-person amount based on ride type
    let perPersonAmount: number;
    if (rideType === 'split_ride') {
      // ✅ FIXED: Split ride calculation - check if driver is in splitBetween
      const driverId = expense.paidBy;
      const driverInSplit = expense.splitBetween.includes(driverId);
      const totalParticipants = driverInSplit 
        ? splitCount  // Driver is in splitBetween, so count them
        : splitCount + 1; // Driver not in splitBetween, but they paid, so add +1
      perPersonAmount = expense.amount / totalParticipants;
    } else {
      // Give ride or community: each passenger owes full amount
      perPersonAmount = expense.amount;
    }
    
    const isCurrentUserPayer = currentUser?.id === expense.paidBy;
    const isCurrentUserInSplit = currentUser ? expense.splitBetween.includes(currentUser.id) : false;
    const isCurrentUserDriver = isCurrentUserPayer;

    // Extract ride details
    const distance = expense.rideDetails?.distance;
    const rate = expense.rideDetails?.rate;
    const fromLocation = expense.rideDetails?.fromLocation;
    const toLocation = expense.rideDetails?.toLocation;

    // Get passenger names
    const passengerNames = expense.splitBetween
      .map(id => {
        if (id === currentUser?.id) return 'You';
        const friend = friends.find(f => f.id === id);
        return friend?.name || 'Unknown';
      })
      .filter(Boolean);

    return (
      <Animated.View 
        entering={FadeInUp.delay(index * 50)} 
        style={styles.itemContainer}
      >
        <BoldCard style={{ backgroundColor: colors.surface }}>
          {/* Header Row */}
          <View style={styles.itemHeader}>
            <View style={styles.itemHeaderLeft}>
              <View style={[styles.rideIconContainer, { backgroundColor: colors.primary + '20' }]}>
                <Ionicons name="car" size={20} color={colors.primary} />
              </View>
              <View style={styles.itemTitleContainer}>
                <Text style={[styles.itemTitle, { color: colors.textPrimary }]}>
                  {expense.title.replace('🚗', '').trim() || 'Ride'}
                </Text>
                <View style={styles.badgeRow}>
                  {isCurrentUserDriver && (
                    <View style={[styles.badge, { backgroundColor: colors.success + '20' }]}>
                      <Text style={[styles.badgeText, { color: colors.success }]}>
                        YOU DROVE
                      </Text>
                    </View>
                  )}
                  {rideType && (
                    <View style={[styles.badge, { backgroundColor: colors.info + '20' }]}>
                      <Text style={[styles.badgeText, { color: colors.info }]}>
                        {rideType === 'give_ride' ? 'GIVE RIDE' : 
                         rideType === 'split_ride' ? 'SPLIT' : 
                         'COMMUNITY'}
                      </Text>
                    </View>
                  )}
                </View>
              </View>
            </View>
            <View style={styles.itemHeaderRight}>
              <Text style={[styles.totalAmount, { color: colors.textPrimary }]}>
                ${expense.amount.toFixed(2)}
              </Text>
              <Text style={[styles.totalLabel, { color: colors.textSecondary }]}>
                Total
              </Text>
            </View>
          </View>

          {/* Details Section */}
          <View style={styles.itemDetails}>
            {/* Date & Time */}
            <View style={styles.detailRow}>
              <Ionicons name="calendar-outline" size={16} color={colors.textSecondary} />
              <Text style={[styles.detailText, { color: colors.textSecondary }]}>
                {formatSafe(expense.date, 'MMM dd, yyyy • h:mm a')}
              </Text>
            </View>

            {/* Locations */}
            {(fromLocation || toLocation) && (
              <View style={styles.detailRow}>
                <Ionicons name="location-outline" size={16} color={colors.textSecondary} />
                <Text style={[styles.detailText, { color: colors.textSecondary }]} numberOfLines={1}>
                  {fromLocation && toLocation 
                    ? `${fromLocation} → ${toLocation}`
                    : fromLocation || toLocation}
                </Text>
              </View>
            )}

            {/* Distance & Rate */}
            {distance && rate && (
              <View style={styles.detailRow}>
                <Ionicons name="speedometer-outline" size={16} color={colors.textSecondary} />
                <Text style={[styles.detailText, { color: colors.textSecondary }]}>
                  {distance} miles @ ${rate.toFixed(2)}/mile
                </Text>
              </View>
            )}

            {/* Passengers */}
            <View style={styles.detailRow}>
              <Ionicons name="people-outline" size={16} color={colors.textSecondary} />
              <Text style={[styles.detailText, { color: colors.textSecondary }]}>
                {rideType === 'split_ride' 
                  ? `Split with ${splitCount} ${splitCount === 1 ? 'person' : 'people'} • $${perPersonAmount.toFixed(2)} each`
                  : splitCount > 0
                  ? `${splitCount} ${splitCount === 1 ? 'passenger' : 'passengers'} • $${perPersonAmount.toFixed(2)} each`
                  : 'No passengers'}
              </Text>
            </View>

            {/* Driver */}
            <View style={styles.detailRow}>
              <Ionicons name="person-outline" size={16} color={colors.textSecondary} />
              <Text style={[styles.detailText, { color: colors.textSecondary }]}>
                Driver: {paidByUser.name}
              </Text>
            </View>
          </View>

          {/* Status Badge & Actions */}
          <View style={styles.itemFooter}>
            <View style={styles.footerLeft}>
              {isCurrentUserInSplit && !isCurrentUserPayer && (
                <View style={[styles.statusBadge, { backgroundColor: colors.warning + '20' }]}>
                  <Ionicons name="arrow-up-circle" size={14} color={colors.warning} />
                  <Text style={[styles.statusText, { color: colors.warning }]}>
                    You owe ${perPersonAmount.toFixed(2)}
                  </Text>
                </View>
              )}
              {isCurrentUserPayer && splitCount > 0 && (
                <View style={[styles.statusBadge, { backgroundColor: colors.success + '20' }]}>
                  <Ionicons name="arrow-down-circle" size={14} color={colors.success} />
                  <Text style={[styles.statusText, { color: colors.success }]}>
                    You're owed ${(splitCount * perPersonAmount).toFixed(2)}
                  </Text>
                </View>
              )}
            </View>
            
            {/* Edit/Delete Actions - Only show if user is the creator */}
            {isCurrentUserPayer && (
              <View style={styles.actionButtons}>
                <Pressable
                  onPress={() => navigation.navigate('CreateRide', { editExpense: expense })}
                  style={[styles.actionButton, { backgroundColor: colors.primary + '20' }]}
                >
                  <Ionicons name="create-outline" size={16} color={colors.primary} />
                  <Text style={[styles.actionButtonText, { color: colors.primary }]}>Edit</Text>
                </Pressable>
                <Pressable
                  onPress={() => handleDeleteRide(expense)}
                  style={[styles.actionButton, { backgroundColor: colors.error + '20' }]}
                >
                  <Ionicons name="trash-outline" size={16} color={colors.error} />
                  <Text style={[styles.actionButtonText, { color: colors.error }]}>Delete</Text>
                </Pressable>
              </View>
            )}
          </View>
        </BoldCard>
      </Animated.View>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: insets.top }]}>
        <Pressable 
          onPress={() => navigation.goBack()}
          style={styles.backButton}
        >
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </Pressable>
        <View style={styles.headerContent}>
          <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>
            Rideshare History
          </Text>
          <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>
            Your past rides
          </Text>
        </View>
        <Pressable 
          onPress={() => navigation.navigate('CreateRide')}
          style={[styles.addButton, { backgroundColor: colors.primary }]}
        >
          <Ionicons name="add" size={24} color="white" />
        </Pressable>
      </View>

      {/* Enhanced Stats Section */}
      <View style={styles.statsContainer}>
        <BoldCard style={{ backgroundColor: colors.primary + '10', marginBottom: SPACING.md }}>
          <View style={styles.statsGrid}>
            <View style={styles.statCard}>
              <View style={[styles.statIconContainer, { backgroundColor: colors.primary + '20' }]}>
                <Ionicons name="car" size={20} color={colors.primary} />
              </View>
              <Text style={[styles.statValue, { color: colors.textPrimary }]}>
                {totalRides}
              </Text>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
                Total Rides
              </Text>
            </View>
            <View style={styles.statCard}>
              <View style={[styles.statIconContainer, { backgroundColor: colors.success + '20' }]}>
                <Ionicons name="cash" size={20} color={colors.success} />
              </View>
              <Text style={[styles.statValue, { color: colors.textPrimary }]}>
                ${totalRideshareAmount.toFixed(2)}
              </Text>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
                Total Amount
              </Text>
            </View>
            <View style={styles.statCard}>
              <View style={[styles.statIconContainer, { backgroundColor: colors.info + '20' }]}>
                <Ionicons name="trending-up" size={20} color={colors.info} />
              </View>
              <Text style={[styles.statValue, { color: colors.textPrimary }]}>
                ${avgPerRide.toFixed(2)}
              </Text>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
                Avg per Ride
              </Text>
            </View>
          </View>
        </BoldCard>

        {/* Balance Summary */}
        {(totalOwed > 0 || totalOwing > 0) && (
          <BoldCard style={{ backgroundColor: colors.surface }}>
            <View style={styles.balanceRow}>
              {totalOwed > 0 && (
                <View style={styles.balanceItem}>
                  <Ionicons name="arrow-down-circle" size={16} color={colors.success} />
                  <Text style={[styles.balanceLabel, { color: colors.textSecondary }]}>
                    You're owed
                  </Text>
                  <Text style={[styles.balanceValue, { color: colors.success }]}>
                    ${totalOwed.toFixed(2)}
                  </Text>
                </View>
              )}
              {totalOwing > 0 && (
                <View style={styles.balanceItem}>
                  <Ionicons name="arrow-up-circle" size={16} color={colors.warning} />
                  <Text style={[styles.balanceLabel, { color: colors.textSecondary }]}>
                    You owe
                  </Text>
                  <Text style={[styles.balanceValue, { color: colors.warning }]}>
                    ${totalOwing.toFixed(2)}
                  </Text>
                </View>
              )}
            </View>
          </BoldCard>
        )}
      </View>

      {/* Rides List */}
      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(140, insets.bottom + 120) }
        ]}
        showsVerticalScrollIndicator={false}
      >
        {rideshareExpenses.length > 0 ? (
          rideshareExpenses.map((expense, index) => (
            <RideshareItem key={expense.id} expense={expense} index={index} />
          ))
        ) : (
          <Animated.View entering={FadeInUp} style={styles.emptyState}>
            <View style={[styles.emptyIconContainer, { backgroundColor: colors.surface }]}>
              <Ionicons name="car-outline" size={48} color={colors.textSecondary} />
            </View>
            <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
              No rides yet
            </Text>
            <Text style={[styles.emptyDescription, { color: colors.textSecondary }]}>
              Start logging your rideshare expenses{'\n'}to track them here
            </Text>
            <BoldActionButton
              title="Create Your First Ride"
              variant="primary"
              size="large"
              fullWidth
              onPress={() => navigation.navigate('CreateRide')}
              icon="add-circle"
              style={{ marginTop: SPACING.lg }}
            />
          </Animated.View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.05)',
  },
  backButton: {
    padding: SPACING.xs,
    marginRight: SPACING.sm,
  },
  headerContent: {
    flex: 1,
  },
  headerTitle: {
    fontSize: FONT_SIZES.xl,
    fontWeight: '700',
  },
  headerSubtitle: {
    fontSize: FONT_SIZES.sm,
    marginTop: 2,
  },
  addButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statsContainer: {
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.lg,
    paddingBottom: SPACING.md,
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statCard: {
    alignItems: 'center',
    flex: 1,
  },
  statIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.sm,
  },
  statValue: {
    fontSize: FONT_SIZES.xl,
    fontWeight: '700',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '500',
  },
  balanceRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    gap: SPACING.md,
  },
  balanceItem: {
    flex: 1,
    alignItems: 'center',
    flexDirection: 'row',
    gap: SPACING.xs,
  },
  balanceLabel: {
    fontSize: FONT_SIZES.sm,
    flex: 1,
  },
  balanceValue: {
    fontSize: FONT_SIZES.md,
    fontWeight: '700',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.sm,
  },
  itemContainer: {
    marginBottom: SPACING.md,
  },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: SPACING.md,
  },
  itemHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    flex: 1,
    marginRight: SPACING.sm,
  },
  rideIconContainer: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.sm,
  },
  itemTitleContainer: {
    flex: 1,
  },
  itemTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '700',
    marginBottom: SPACING.xs,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.xs,
    marginTop: 4,
  },
  badge: {
    paddingHorizontal: SPACING.xs,
    paddingVertical: 2,
    borderRadius: RADIUS.sm,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  itemHeaderRight: {
    alignItems: 'flex-end',
  },
  totalAmount: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '700',
  },
  totalLabel: {
    fontSize: FONT_SIZES.xs,
    marginTop: 2,
  },
  itemDetails: {
    gap: SPACING.xs,
    marginBottom: SPACING.md,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.05)',
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  detailText: {
    fontSize: FONT_SIZES.sm,
    flex: 1,
  },
  itemFooter: {
    marginTop: SPACING.sm,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  footerLeft: {
    flex: 1,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: RADIUS.md,
    alignSelf: 'flex-start',
  },
  statusText: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: SPACING.xs,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: RADIUS.md,
  },
  actionButtonText: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING['2xl'] * 2,
  },
  emptyIconContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.lg,
  },
  emptyTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '700',
    marginBottom: SPACING.sm,
  },
  emptyDescription: {
    fontSize: FONT_SIZES.md,
    textAlign: 'center',
    lineHeight: 20,
  },
});
