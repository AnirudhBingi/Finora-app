/**
 * GroupDetailScreen - Completely Rebuilt
 * 
 * Clean, focused design for viewing group details, expenses, and members
 * - Proper back navigation that returns to previous screen
 * - Clean 3-tab system: Overview | Expenses | Members
 * - Single balance display (no duplicates)
 * - Tasks integrated in Overview (not separate tab)
 * - Non-overlapping action buttons
 * - Consistent with Billchop ecosystem UI patterns
 */

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { View, Text, Pressable, Alert } from 'react-native';
import OptimizedFlatList from '../components/OptimizedFlatList';
import { RouteProp, useRoute, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { format } from 'date-fns';

// Types and State
import { RootStackParamList, Expense, Group } from '../types';
import { useGroupStore } from '../state/stores/useGroupStore';
import { useSharedExpenseStore } from '../state/stores/useSharedExpenseStore';
import { useProfileStore } from '../state/stores/useProfileStore';
import { useChoreStore } from '../state/useChoreStore';
import { useTheme } from '../context/ThemeContext';
import { useNavigationChromeStore } from '../state/useNavigationChromeStore';

// Components
import TopBar from '../components/TopBar';
import { BoldCard, BoldActionButton } from '../components/UIComponents';
import { calculateGroupBalances, getUserName } from '../utils/balanceCalculator';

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

type GroupDetailRouteProp = RouteProp<RootStackParamList, 'GroupDetail'>;
type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export default function GroupDetailScreen() {
  const route = useRoute<GroupDetailRouteProp>();
  const navigation = useNavigation<NavigationProp>();
  const { groupId } = route.params;
  const { groups } = useGroupStore();
  const { expenses, deleteExpense } = useSharedExpenseStore();
  const { users, currentUser } = useProfileStore();
  const { chores } = useChoreStore();
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const registerContextActions = useNavigationChromeStore((state) => state.registerContextActions);

  // State
  const [selectedTab, setSelectedTab] = useState<'overview' | 'expenses' | 'members'>('overview');
  const [sortBy, setSortBy] = useState<'recent' | 'oldest' | 'amount'>('recent');

  // Get group data
  const group = useMemo(() => groups.find(g => g.id === groupId), [groups, groupId]);
  
  // Get group expenses
  const groupExpenses = useMemo(() => {
    const filtered = expenses.filter(e => e.groupId === groupId && !e.isDraft);
    
    // Sort expenses
    return [...filtered].sort((a, b) => {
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
  }, [expenses, groupId, sortBy]);

  // Calculate group balance
  const balance = useMemo(() => {
    if (!group || !currentUser?.id) return null;
    return calculateGroupBalances(group, groupExpenses, users, currentUser.id);
  }, [group, groupExpenses, users, currentUser?.id]);

  // Get group tasks
  const groupTasks = useMemo(() => {
    if (!Array.isArray(chores)) {
      return []; // Return an empty array if chores is not an array
    }
    return chores.filter(chore => chore.groupId === groupId && chore.status !== 'completed').slice(0, 3);
  }, [chores, groupId]);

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

  const handleAddExpensePress = useCallback(() => {
    navigation.navigate('BillchopCreate', { editExpense: undefined });
  }, [navigation]);

  const handleShowMembers = useCallback(() => {
    setSelectedTab('members');
  }, []);

  useEffect(() => {
    registerContextActions(route.name, [
      {
        key: 'add-group-expense',
        icon: 'add-circle-outline',
        label: 'Add',
        onPress: handleAddExpensePress,
      },
      {
        key: 'group-members',
        icon: 'people-outline',
        label: 'Members',
        onPress: handleShowMembers,
      },
    ]);

    return () => {
      registerContextActions(route.name, []);
    };
  }, [handleAddExpensePress, handleShowMembers, registerContextActions, route.name]);
  // Render expense card
  const renderExpenseCard = useCallback(({ item, index }: { item: Expense; index: number }) => {
    const payerName = getUserName(item.paidBy, users);
    const isCurrentUserPayer = currentUser?.id === item.paidBy;
    const splitAmount = item.amount / item.splitBetween.length;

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
                  {item.category} • Split {item.splitBetween.length} ways • ${splitAmount.toFixed(2)} each
                </Text>
              </View>

              {!isCurrentUserPayer && (
                <View style={{ paddingHorizontal: 8, paddingVertical: 4, backgroundColor: hexToRgba(colors.warning, 0.15), borderRadius: 12, alignSelf: 'flex-start', marginBottom: 6 }}>
                  <Text style={{ fontSize: 11, fontWeight: '600', color: colors.warning }}>
                    YOU OWE ${splitAmount.toFixed(2)}
                  </Text>
                </View>
              )}

              <Text style={{ fontSize: 11, color: colors.textTertiary, marginTop: 4 }}>
                Paid by {payerName} • {(() => { const d = toDateSafe(item.date); return d ? format(d, 'MMM dd, yyyy') : '—'; })()}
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
  }, [users, currentUser, colors, navigation]);

  // Render member card
  const renderMemberCard = useCallback(({ item: memberId, index }: { item: string; index: number }) => {
    const member = users.find(u => u.id === memberId);
    const memberBalance = balance?.detailedBalances[memberId] || 0;

    return (
      <Animated.View entering={FadeInUp.delay(index * 50)}>
        <BoldCard color={colors.surface} style={{ marginBottom: 12 }}>
          <Pressable
            onPress={() => navigation.navigate('FriendDetail', { friendId: memberId })}
            style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
              <View style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                backgroundColor: colors.primary,
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 12
              }}>
                <Text style={{ color: 'white', fontSize: 16, fontWeight: '700' }}>
                  {(member?.name?.charAt(0) || 'U').toUpperCase()}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 16, fontWeight: '600', color: colors.textPrimary }}>
                  {member?.name || 'Unknown'}
                </Text>
                <Text style={{ fontSize: 13, color: colors.textSecondary }}>
                  {member?.email || 'No email'}
                </Text>
              </View>
            </View>

            <View style={{ alignItems: 'flex-end' }}>
              <Text style={{
                fontSize: 18,
                fontWeight: '700',
                color: memberBalance >= 0 ? colors.success : colors.error
              }}>
                ${Math.abs(memberBalance).toFixed(2)}
              </Text>
              <Text style={{ fontSize: 12, color: colors.textTertiary }}>
                {memberBalance >= 0 ? 'Owed' : 'Owes'}
              </Text>
            </View>
          </Pressable>
        </BoldCard>
      </Animated.View>
    );
  }, [users, balance, colors, navigation]);

  // If group not found
  if (!group) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center', padding: 20 }}>
        <Ionicons name="alert-circle" size={64} color={colors.error} />
        <Text style={{ fontSize: 18, fontWeight: '600', color: colors.textPrimary, marginTop: 16, textAlign: 'center' }}>
          Group not found
        </Text>
        <Pressable
          onPress={() => navigation.goBack()}
          style={{ marginTop: 24, backgroundColor: colors.primary, paddingVertical: 12, paddingHorizontal: 16, borderRadius: 10 }}
        >
          <Text style={{ color: 'white', fontWeight: '600' }}>Go Back</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {/* Universal TopBar */}
      <TopBar
        variant="screen"
        title={group.name}
        subtitle={`${group.members.length} members • shared expenses`}
        rightIcon="ellipsis-horizontal"
        onRightPress={() => Alert.alert('Group Options', 'More options coming soon!')}
      />

      {/* Tab Selector */}
      <View style={{ paddingHorizontal: 16, paddingTop: 24, paddingBottom: 0 }}>
        <View style={{ flexDirection: 'row', backgroundColor: colors.surfaceVariant, borderRadius: 12, padding: 4 }}>
          {(['overview', 'expenses', 'members'] as const).map((tab) => (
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
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
                {tab === 'expenses' && groupExpenses.length > 0 && (
                  <Text style={{ color: tab === selectedTab ? 'rgba(255,255,255,0.8)' : colors.textTertiary }}>
                    {' '}({groupExpenses.length})
                  </Text>
                )}
                {tab === 'members' && (
                  <Text style={{ color: tab === selectedTab ? 'rgba(255,255,255,0.8)' : colors.textTertiary }}>
                    {' '}({group.members.length})
                  </Text>
                )}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {/* Content */}
      {selectedTab === 'overview' ? (
        <FlatList
          data={[]} // We're using ListHeaderComponent for all content
          renderItem={() => null}
          ListHeaderComponent={() => (
            <View style={{ padding: 16 }}>
              {/* Group Info Card */}
              <Animated.View entering={FadeInUp.delay(100)}>
                <BoldCard color={colors.surface} style={{ marginBottom: 16 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <View style={{
                      width: 56,
                      height: 56,
                      borderRadius: 28,
                      backgroundColor: colors.info,
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginRight: 16
                    }}>
                      <Ionicons name="people" size={28} color="white" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 20, fontWeight: '700', color: colors.textPrimary, marginBottom: 4 }}>
                        {group.name}
                      </Text>
                      <Text style={{ fontSize: 14, color: colors.textSecondary }}>
                        {group.members.length} members • {groupExpenses.length} expenses
                      </Text>
                    </View>
                  </View>
                </BoldCard>
              </Animated.View>

              {/* Balance Card */}
              {balance && (
                <Animated.View entering={FadeInUp.delay(200)}>
                  <BoldCard color={colors.surface} style={{ marginBottom: 16 }}>
                    <Text style={{ fontSize: 16, fontWeight: '600', color: colors.textPrimary, marginBottom: 12 }}>
                      Group Balance
                    </Text>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16 }}>
                      <View style={{ flex: 1, alignItems: 'center' }}>
                        <Text style={{ fontSize: 12, color: colors.textSecondary, marginBottom: 6 }}>
                          You're Owed
                        </Text>
                        <Text style={{ fontSize: 20, fontWeight: '700', color: colors.success }}>
                          ${balance.totalOwed.toFixed(2)}
                        </Text>
                      </View>
                      <View style={{ flex: 1, alignItems: 'center' }}>
                        <Text style={{ fontSize: 12, color: colors.textSecondary, marginBottom: 6 }}>
                          You Owe
                        </Text>
                        <Text style={{ fontSize: 20, fontWeight: '700', color: colors.error }}>
                          ${balance.totalOwing.toFixed(2)}
                        </Text>
                      </View>
                    </View>
                    <View style={{ alignItems: 'center', paddingTop: 16, borderTopWidth: 1, borderTopColor: colors.border }}>
                      <Text style={{ fontSize: 12, color: colors.textSecondary, marginBottom: 6 }}>
                        Net Balance
                      </Text>
                      <Text style={{
                        fontSize: 28,
                        fontWeight: '700',
                        color: balance.netBalance >= 0 ? colors.success : colors.error
                      }}>
                        ${Math.abs(balance.netBalance).toFixed(2)}
                      </Text>
                      <Text style={{ fontSize: 14, color: colors.textSecondary, marginTop: 4 }}>
                        {balance.netBalance >= 0 ? "You'll receive" : "You need to pay"}
                      </Text>
                    </View>
                  </BoldCard>
                </Animated.View>
              )}

              {/* Members Preview */}
              <Animated.View entering={FadeInUp.delay(300)}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                  <Text style={{ fontSize: 16, fontWeight: '600', color: colors.textPrimary }}>
                    Members Preview
                  </Text>
                  <Pressable onPress={() => setSelectedTab('members')}>
                    <Text style={{ fontSize: 14, fontWeight: '600', color: colors.primary }}>
                      View All →
                    </Text>
                  </Pressable>
                </View>
                {group.members.slice(0, 3).map((memberId) => {
                  const member = users.find(u => u.id === memberId);
                  const memberBalance = balance?.detailedBalances[memberId] || 0;
                  
                  return (
                    <BoldCard key={memberId} color={colors.surface} style={{ marginBottom: 8 }}>
                      <Pressable
                        onPress={() => navigation.navigate('FriendDetail', { friendId: memberId })}
                        style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
                      >
                        <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                          <View style={{
                            width: 36,
                            height: 36,
                            borderRadius: 18,
                            backgroundColor: colors.primary,
                            alignItems: 'center',
                            justifyContent: 'center',
                            marginRight: 12
                          }}>
                            <Text style={{ color: 'white', fontSize: 14, fontWeight: '700' }}>
                              {(member?.name?.charAt(0) || 'U').toUpperCase()}
                            </Text>
                          </View>
                          <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textPrimary }}>
                            {member?.name || 'Unknown'}
                          </Text>
                        </View>
                        <Text style={{
                          fontSize: 16,
                          fontWeight: '700',
                          color: memberBalance >= 0 ? colors.success : colors.error
                        }}>
                          {memberBalance >= 0 ? '+' : ''}${memberBalance.toFixed(2)}
                        </Text>
                      </Pressable>
                    </BoldCard>
                  );
                })}
              </Animated.View>

              {/* Tasks Preview (if any) */}
              {groupTasks.length > 0 && (
                <Animated.View entering={FadeInUp.delay(400)} style={{ marginTop: 8 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                    <Text style={{ fontSize: 16, fontWeight: '600', color: colors.textPrimary }}>
                      Pending Tasks ({groupTasks.length})
                    </Text>
                    <Pressable onPress={() => navigation.navigate('Chores', { openAdd: false })}>
                      <Text style={{ fontSize: 14, fontWeight: '600', color: colors.primary }}>
                        View All →
                      </Text>
                    </Pressable>
                  </View>
                  {groupTasks.map((task) => (
                    <BoldCard key={task.id} color={colors.surface} style={{ marginBottom: 8 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                        <View style={{ flex: 1 }}>
                          <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textPrimary }}>
                            {task.title}
                          </Text>
                          <Text style={{ fontSize: 12, color: colors.textSecondary, marginTop: 2 }}>
                            {users.find(u => u.id === task.assignedTo)?.name || 'Unassigned'}
                          </Text>
                        </View>
                        <View style={{
                          paddingHorizontal: 8,
                          paddingVertical: 4,
                          backgroundColor: hexToRgba(colors.warning, 0.15),
                          borderRadius: 8
                        }}>
                          <Text style={{ fontSize: 12, fontWeight: '600', color: colors.warning }}>
                            {task.points} pts
                          </Text>
                        </View>
                      </View>
                    </BoldCard>
                  ))}
                </Animated.View>
              )}
            </View>
          )}
          contentContainerStyle={{ paddingBottom: insets.bottom + 100 }}
        />
      ) : selectedTab === 'expenses' ? (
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
            data={groupExpenses}
            renderItem={renderExpenseCard}
            keyExtractor={item => item.id}
            contentContainerStyle={{ padding: 16, paddingTop: 0, paddingBottom: insets.bottom + 100 }}
            ListEmptyComponent={() => (
              <Animated.View entering={FadeInUp.delay(300)}>
                <BoldCard color={colors.surface}>
                  <View style={{ alignItems: 'center', paddingVertical: 40 }}>
                    <Ionicons name="receipt-outline" size={64} color={colors.textTertiary} />
                    <Text style={{ fontSize: 16, fontWeight: '600', color: colors.textPrimary, marginTop: 16 }}>
                      No group expenses yet
                    </Text>
                    <Text style={{ fontSize: 14, color: colors.textSecondary, marginTop: 8, textAlign: 'center' }}>
                      Start adding expenses to track group spending
                    </Text>
                  </View>
                </BoldCard>
              </Animated.View>
            )}
          />
        </View>
      ) : (
        <FlatList
          data={group.members}
          renderItem={renderMemberCard}
          keyExtractor={item => item}
          contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 100 }}
          ListEmptyComponent={() => (
            <Animated.View entering={FadeInUp.delay(300)}>
              <BoldCard color={colors.surface}>
                <View style={{ alignItems: 'center', paddingVertical: 40 }}>
                  <Ionicons name="people-outline" size={64} color={colors.textTertiary} />
                  <Text style={{ fontSize: 16, fontWeight: '600', color: colors.textPrimary, marginTop: 16 }}>
                    No members found
                  </Text>
                </View>
              </BoldCard>
            </Animated.View>
          )}
        />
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
            title="Add Expense"
            icon="add"
            variant="success"
            size="large"
            onPress={() => navigation.navigate('BillchopCreate', { editExpense: undefined })}
            style={{ flex: 1 }}
          />
          <BoldActionButton
            title="Settle Up"
            icon="card"
            variant="primary"
            size="large"
            onPress={() => navigation.navigate('SettleUp', { groupId })}
            disabled={balance?.netBalance === 0}
            style={{ flex: 1 }}
          />
        </View>
      </View>
    </View>
  );
}

