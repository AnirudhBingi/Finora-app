/**
 * FriendDetailScreen - Completely Rebuilt
 * 
 * Clean, focused design for viewing friend details and shared expenses
 * - Proper back navigation that returns to previous screen
 * - Clean 2-tab system: Overview | Expenses
 * - Non-overlapping action buttons
 * - Consistent with Billchop ecosystem UI patterns
 * - Loading and empty states
 * - Smooth animations
 */

import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { View, Text, Pressable, Alert, ScrollView } from 'react-native';
import OptimizedFlatList from '../components/OptimizedFlatList';
import { RouteProp, useRoute, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { format } from 'date-fns';

// Types and State
import { RootStackParamList, Expense } from '../types';
import { useSharedExpenseStore } from '../state/stores/useSharedExpenseStore';
import { useProfileStore } from '../state/stores/useProfileStore';
import { useFriendsStore } from '../state/stores/useFriendsStore';
import { useTheme } from '../context/ThemeContext';
import { useNavigationChromeStore } from '../state/useNavigationChromeStore';

// Components
import TopBar from '../components/TopBar';
import { BoldCard, BoldActionButton, BoldMetricCard } from '../components/UIComponents';
import { getUserName, calculateIndividualAmounts } from '../utils/balanceCalculator';

// Utility function for safe date conversion
const toDateSafe = (value: any): Date | null => {
  if (!value) return null;
  if (value instanceof Date) return isNaN(value.getTime()) ? null : value;
  if (typeof value === 'number') { const d = new Date(value); return isNaN(d.getTime()) ? null : d; }
  if (typeof value === 'string') { const d = new Date(value); return isNaN(d.getTime()) ? null : d; }
  if (typeof value === 'object' && typeof value.toDate === 'function') {
    try { const d = value.toDate(); return d instanceof Date && !isNaN(d.getTime()) ? d : null; } catch { return null; }
  }
  return null;
};

// Helper to create transparent color from hex
const hexToRgba = (hex: string, alpha: number): string => {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

type FriendDetailRouteProp = RouteProp<RootStackParamList, 'FriendDetail'>;
type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export default function FriendDetailScreen() {
  const route = useRoute<FriendDetailRouteProp>();
  const navigation = useNavigation<NavigationProp>();
  const { friendId } = route.params;
  const { expenses, getDetailedUserBalance, deleteExpense } = useSharedExpenseStore();
  const { currentUser } = useProfileStore();
  const { friends } = useFriendsStore();
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const registerContextActions = useNavigationChromeStore((state) => state.registerContextActions);
  
  // State
  const [selectedTab, setSelectedTab] = useState<'overview' | 'expenses'>('overview');
  const [sortBy, setSortBy] = useState<'recent' | 'oldest' | 'amount'>('recent');

  // Get friend data
  const friend = friends.find(f => f.id === friendId);
  const friendName = getUserName(friendId, friends);
  const safeFriendName = friendName || friend?.name || 'Unknown Friend';
  
  // Calculate balance
  const userBalance = getDetailedUserBalance(currentUser?.id || '');
  const friendBalance = userBalance.balanceByPerson.find(bp => bp.userId === friendId);
  const displayBalance = friendBalance ? (
    friendBalance.type === 'owed' ? friendBalance.amount : -friendBalance.amount
  ) : 0;
  
  // Get shared expenses
  const sharedExpenses = useMemo(() => {
    const filtered = expenses.filter(expense => 
      !expense.isDraft &&
      ((expense.paidBy === currentUser?.id && expense.splitBetween.includes(friendId)) ||
       (expense.paidBy === friendId && expense.splitBetween.includes(currentUser?.id || '')))
    );
    
    // Sort expenses
    const sorted = [...filtered].sort((a, b) => {
      if (sortBy === 'amount') {
        return b.amount - a.amount;
      } else if (sortBy === 'oldest') {
        const dateA = toDateSafe(a.date)?.getTime() || 0;
        const dateB = toDateSafe(b.date)?.getTime() || 0;
        return dateA - dateB;
      } else { // recent
        const dateA = toDateSafe(a.date)?.getTime() || 0;
        const dateB = toDateSafe(b.date)?.getTime() || 0;
        return dateB - dateA;
      }
    });
    
    return sorted;
  }, [expenses, friendId, currentUser?.id, sortBy]);

  const handleSettleUp = useCallback(() => {
    navigation.navigate('SettleUp', { friendId });
  }, [friendId, navigation]);

  const handleAddSharedExpense = useCallback(() => {
    navigation.navigate('BillchopCreate', { editExpense: undefined });
  }, [navigation]);

  useEffect(() => {
    registerContextActions(route.name, [
      {
        key: 'add-shared-expense',
        icon: 'add-circle-outline',
        label: 'Add',
        onPress: handleAddSharedExpense,
      },
      {
        key: 'settle-up',
        icon: 'swap-vertical',
        label: 'Settle',
        onPress: handleSettleUp,
      },
    ]);

    return () => {
      registerContextActions(route.name, []);
    };
  }, [handleAddSharedExpense, handleSettleUp, registerContextActions, route.name]);

  // Calculate quick stats
  const quickStats = useMemo(() => {
    const totalExpenses = sharedExpenses.length;
    const lastExpenseDate = sharedExpenses[0] ? toDateSafe(sharedExpenses[0].date) : null;
    
    // Find most common category
    const categoryCount: { [key: string]: number } = {};
    sharedExpenses.forEach(exp => {
      categoryCount[exp.category] = (categoryCount[exp.category] || 0) + 1;
    });
    const mostCommonCategory = Object.entries(categoryCount).sort((a, b) => b[1] - a[1])[0]?.[0] || 'food';
    
    return {
      totalExpenses,
      lastExpenseDate,
      mostCommonCategory
    };
  }, [sharedExpenses]);

  // Category icons
  const getCategoryIcon = (category: string) => {
    const icons: { [key: string]: keyof typeof Ionicons.glyphMap } = {
      food: 'restaurant', transportation: 'car', entertainment: 'game-controller',
      shopping: 'bag', utilities: 'flash', rent: 'home', healthcare: 'medical',
      education: 'school', travel: 'airplane', other: 'ellipse'
    };
    return icons[category] || 'ellipse';
  };

  // Handlers
  const handleEditExpense = (expense: Expense) => {
    navigation.navigate('BillchopCreate', { editExpense: expense });
  };

  const handleDeleteExpense = (expenseId: string) => {
    Alert.alert(
      'Delete Expense',
      'Are you sure? This will update all balances.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteExpense(expenseId);
              Alert.alert('Success', 'Expense deleted successfully!');
            } catch (error) {
              Alert.alert('Error', 'Failed to delete expense.');
            }
          }
        }
      ]
    );
  };

  // Render expense card
  const renderExpenseCard = ({ item, index }: { item: Expense; index: number }) => {
    const isCurrentUserPayer = currentUser?.id === item.paidBy;
    // ✅ FIXED: Use calculateIndividualAmounts for correct rideshare calculations
    const individualAmounts = calculateIndividualAmounts(item);
    const friendIdInSplit = item.splitBetween.includes(friendId);
    const currentUserIdInSplit = item.splitBetween.includes(currentUser?.id || '');
    
    // Calculate split amount based on who's viewing and who paid
    let splitAmount = 0;
    if (isCurrentUserPayer && friendIdInSplit) {
      // You paid, friend owes you
      splitAmount = individualAmounts[friendId] || 0;
    } else if (!isCurrentUserPayer && currentUserIdInSplit) {
      // Friend paid, you owe
      splitAmount = individualAmounts[currentUser?.id || ''] || 0;
    }
    
    return (
      <Animated.View entering={FadeInUp.delay(index * 50)}>
        <BoldCard color={colors.surface} style={{ marginBottom: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' }}>
            {/* Left side - Details */}
            <View style={{ flex: 1, marginRight: 12 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                <Text style={{ fontWeight: '600', fontSize: 16, color: colors.textPrimary, flex: 1 }}>
                  {item.title}
                </Text>
                {isCurrentUserPayer && (
                  <View style={{ paddingHorizontal: 8, paddingVertical: 4, backgroundColor: hexToRgba(colors.success, 0.15), borderRadius: 12 }}>
                    <Text style={{ fontSize: 10, fontWeight: '600', color: colors.success }}>YOU PAID</Text>
                  </View>
                )}
              </View>
              
              {item.description && (
                <Text style={{ fontSize: 14, color: colors.textSecondary, marginTop: 2, marginBottom: 4 }}>
                  {item.description}
                </Text>
              )}
              
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 6, marginBottom: 6 }}>
                <Ionicons name={getCategoryIcon(item.category)} size={14} color={colors.textTertiary} />
                <Text style={{ fontSize: 12, color: colors.textTertiary, marginLeft: 6 }}>
                  {item.category} • Split {item.splitBetween.length} ways
                  {splitAmount > 0 && ` • $${splitAmount.toFixed(2)} ${isCurrentUserPayer ? 'owed' : 'each'}`}
                </Text>
              </View>
              
              {!isCurrentUserPayer && splitAmount > 0 && (
                <View style={{ paddingHorizontal: 8, paddingVertical: 4, backgroundColor: hexToRgba(colors.warning, 0.15), borderRadius: 12, alignSelf: 'flex-start', marginBottom: 6 }}>
                  <Text style={{ fontSize: 11, fontWeight: '600', color: colors.warning }}>
                    YOU OWE ${splitAmount.toFixed(2)}
                  </Text>
                </View>
              )}
              
              <Text style={{ fontSize: 11, color: colors.textTertiary, marginTop: 4 }}>
                {isCurrentUserPayer ? 'You' : safeFriendName} • {(() => { const d = toDateSafe(item.date); return d ? format(d, 'MMM dd, yyyy') : '—'; })()}
              </Text>
            </View>
            
            {/* Right side - Amount */}
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={{ fontSize: 18, fontWeight: '700', color: colors.textPrimary }}>
                ${item.amount.toFixed(2)}
              </Text>
              <Text style={{ fontSize: 11, color: colors.textTertiary, marginTop: 2 }}>
                {item.currency}
              </Text>
              {isCurrentUserPayer && splitAmount > 0 && (
                <Text style={{ fontSize: 11, color: colors.success, fontWeight: '600', marginTop: 4 }}>
                  Net: +${splitAmount.toFixed(2)}
                </Text>
              )}
            </View>
          </View>
          
          {/* Action Buttons */}
          <View style={{ flexDirection: 'row', justifyContent: 'flex-end', marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.border }}>
            <Pressable
              onPress={() => handleEditExpense(item)}
              style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 6, marginRight: 8 }}
            >
              <Ionicons name="create-outline" size={16} color={colors.info} />
              <Text style={{ color: colors.info, fontSize: 13, fontWeight: '600', marginLeft: 4 }}>Edit</Text>
            </Pressable>
            <Pressable
              onPress={() => handleDeleteExpense(item.id)}
              style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 6 }}
            >
              <Ionicons name="trash-outline" size={16} color={colors.error} />
              <Text style={{ color: colors.error, fontSize: 13, fontWeight: '600', marginLeft: 4 }}>Delete</Text>
            </Pressable>
          </View>
        </BoldCard>
      </Animated.View>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {/* Universal TopBar */}
      <TopBar
        variant="screen"
        title={safeFriendName}
        subtitle="View shared expenses and activity"
        rightIcon="ellipsis-horizontal"
        onRightPress={() => Alert.alert('Friend Options', 'More options coming soon!')}
      />

      {/* Tab Selector */}
      <View style={{ paddingHorizontal: 16, paddingTop: 24, paddingBottom: 0 }}>
        <View style={{ flexDirection: 'row', backgroundColor: colors.surfaceVariant, borderRadius: 12, padding: 4 }}>
          {(['overview', 'expenses'] as const).map((tab) => (
            <Pressable
              key={tab}
              style={{
                flex: 1,
                paddingVertical: 10,
                borderRadius: 10,
                alignItems: 'center',
                backgroundColor: tab === selectedTab ? colors.primary : 'transparent'
              }}
              onPress={() => setSelectedTab(tab)}
            >
              <Text style={{
                fontSize: 14,
                fontWeight: '600',
                color: tab === selectedTab ? 'white' : colors.textSecondary
              }}>
                {tab === 'overview' ? 'Overview' : 'Expenses'}
                {tab === 'expenses' && sharedExpenses.length > 0 && (
                  <Text style={{ color: tab === selectedTab ? 'rgba(255,255,255,0.8)' : colors.textTertiary }}>
                    {' '}({sharedExpenses.length})
                  </Text>
                )}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {/* Content */}
      {selectedTab === 'overview' ? (
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 100 }}>
          {/* Friend Info Card */}
          <Animated.View entering={FadeInUp.delay(100)}>
            <BoldCard color={colors.surface} style={{ marginBottom: 16 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <View style={{
                  width: 56,
                  height: 56,
                  borderRadius: 28,
                  backgroundColor: colors.primary,
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: 16
                }}>
                  <Text style={{ color: 'white', fontWeight: '700', fontSize: 24 }}>
                    {safeFriendName.charAt(0).toUpperCase()}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 20, fontWeight: '700', color: colors.textPrimary, marginBottom: 4 }}>
                    {safeFriendName}
                  </Text>
                  <Text style={{ fontSize: 14, color: colors.textSecondary }}>
                    {friend?.email || 'No email'}
                  </Text>
                </View>
              </View>
            </BoldCard>
          </Animated.View>

          {/* Balance Card */}
          <Animated.View entering={FadeInUp.delay(200)}>
            <BoldMetricCard
              title="Current Balance"
              value={`$${Math.abs(displayBalance).toFixed(2)}`}
              subtitle={displayBalance >= 0 ? `${safeFriendName} owes you` : `You owe ${safeFriendName}`}
              color={displayBalance >= 0 ? "success" : "error"}
              style={{ marginBottom: 16 }}
            />
          </Animated.View>

          {/* Quick Stats */}
          <Animated.View entering={FadeInUp.delay(300)}>
            <BoldCard color={colors.surface} style={{ marginBottom: 16 }}>
              <Text style={{ fontSize: 16, fontWeight: '600', color: colors.textPrimary, marginBottom: 12 }}>
                Quick Stats
              </Text>
              <View style={{ gap: 10 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Ionicons name="receipt" size={16} color={colors.textTertiary} />
                  <Text style={{ fontSize: 14, color: colors.textSecondary, marginLeft: 8 }}>
                    {quickStats.totalExpenses} expenses together
                  </Text>
                </View>
                {quickStats.lastExpenseDate && (
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Ionicons name="time" size={16} color={colors.textTertiary} />
                    <Text style={{ fontSize: 14, color: colors.textSecondary, marginLeft: 8 }}>
                      Last expense: {format(quickStats.lastExpenseDate, 'MMM dd, yyyy')}
                    </Text>
                  </View>
                )}
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Ionicons name={getCategoryIcon(quickStats.mostCommonCategory)} size={16} color={colors.textTertiary} />
                  <Text style={{ fontSize: 14, color: colors.textSecondary, marginLeft: 8 }}>
                    Most common: {quickStats.mostCommonCategory.charAt(0).toUpperCase() + quickStats.mostCommonCategory.slice(1)}
                  </Text>
                </View>
              </View>
            </BoldCard>
          </Animated.View>

          {/* Recent Activity */}
          {sharedExpenses.length > 0 && (
            <Animated.View entering={FadeInUp.delay(400)}>
              <Text style={{ fontSize: 16, fontWeight: '600', color: colors.textPrimary, marginBottom: 12 }}>
                Recent Activity
              </Text>
              {sharedExpenses.slice(0, 3).map((expense, index) => {
                const isCurrentUserPayer = currentUser?.id === expense.paidBy;
                // ✅ FIXED: Use calculateIndividualAmounts for correct rideshare calculations
                const individualAmounts = calculateIndividualAmounts(expense);
                const friendIdInSplit = expense.splitBetween.includes(friendId);
                const currentUserIdInSplit = expense.splitBetween.includes(currentUser?.id || '');
                
                // Calculate amount for display
                let displayAmount = 0;
                if (isCurrentUserPayer && friendIdInSplit) {
                  // You paid, friend owes you
                  displayAmount = individualAmounts[friendId] || 0;
                } else if (!isCurrentUserPayer && currentUserIdInSplit) {
                  // Friend paid, you owe
                  displayAmount = individualAmounts[currentUser?.id || ''] || 0;
                }
                
                return (
                  <Pressable
                    key={expense.id}
                    onPress={() => navigation.navigate('ExpenseDetail', { expenseId: expense.id })}
                  >
                    <BoldCard color={colors.surface} style={{ marginBottom: 8 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                        <View style={{ flex: 1 }}>
                          <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textPrimary, marginBottom: 2 }}>
                            {expense.title}
                          </Text>
                          <Text style={{ fontSize: 12, color: colors.textTertiary }}>
                            {(() => { const d = toDateSafe(expense.date); return d ? format(d, 'MMM dd, yyyy') : '—'; })()}
                          </Text>
                        </View>
                        {displayAmount > 0 && (
                          <Text style={{ fontSize: 16, fontWeight: '700', color: isCurrentUserPayer ? colors.success : colors.error }}>
                            {isCurrentUserPayer ? '+' : '-'}${displayAmount.toFixed(2)}
                          </Text>
                        )}
                      </View>
                    </BoldCard>
                  </Pressable>
                );
              })}
            </Animated.View>
          )}
        </ScrollView>
      ) : (
        <View style={{ flex: 1 }}>
          {/* Sort Options */}
          <View style={{ flexDirection: 'row', padding: 16, paddingBottom: 8, gap: 8 }}>
            <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textSecondary, marginRight: 8, alignSelf: 'center' }}>
              Sort:
            </Text>
            {(['recent', 'oldest', 'amount'] as const).map((sort) => (
              <Pressable
                key={sort}
                onPress={() => setSortBy(sort)}
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 6,
                  borderRadius: 8,
                  backgroundColor: sortBy === sort ? colors.primary : colors.surfaceVariant
                }}
              >
                <Text style={{
                  fontSize: 12,
                  fontWeight: '600',
                  color: sortBy === sort ? 'white' : colors.textSecondary
                }}>
                  {sort.charAt(0).toUpperCase() + sort.slice(1)}
                </Text>
              </Pressable>
            ))}
          </View>

          {/* Expense List */}
          <OptimizedFlatList
            data={sharedExpenses}
            renderItem={renderExpenseCard}
            keyExtractor={item => item.id}
            contentContainerStyle={{ padding: 16, paddingTop: 0, paddingBottom: insets.bottom + 100 }}
            ListEmptyComponent={() => (
              <Animated.View entering={FadeInUp.delay(300)}>
                <BoldCard color={colors.surface}>
                  <View style={{ alignItems: 'center', paddingVertical: 40 }}>
                    <Ionicons name="receipt-outline" size={64} color={colors.textTertiary} />
                    <Text style={{ fontSize: 16, fontWeight: '600', color: colors.textPrimary, marginTop: 16 }}>
                      No shared expenses yet
                    </Text>
                    <Text style={{ fontSize: 14, color: colors.textSecondary, marginTop: 8, textAlign: 'center' }}>
                      Start splitting bills to see them here
                    </Text>
                  </View>
                </BoldCard>
              </Animated.View>
            )}
          />
        </View>
      )}

      {/* Fixed Action Bar */}
      <View style={{
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: colors.surface,
        borderTopWidth: 1,
        borderTopColor: colors.border,
        padding: 16,
        paddingBottom: Math.max(insets.bottom, 16)
      }}>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <BoldActionButton
            title="Settle Up"
            icon="card"
            variant={displayBalance === 0 ? "accent" : "primary"}
            size="large"
            onPress={() => navigation.navigate('SettleUp', { friendId })}
            disabled={displayBalance === 0}
            style={{ flex: 1 }}
          />
          <BoldActionButton
            title="Add Expense"
            icon="add"
            variant="success"
            size="large"
            onPress={() => navigation.navigate('BillchopCreate', { editExpense: undefined })}
            style={{ flex: 1 }}
          />
        </View>
      </View>
    </View>
  );
}

