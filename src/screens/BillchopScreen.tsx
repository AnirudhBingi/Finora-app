import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { View, Text, ScrollView, Pressable, Alert, TextInput } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AppIcon from '../components/AppIcon';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types';
import { useProfileStore } from '../state/stores/useProfileStore';
import { useFriendsStore } from '../state/stores/useFriendsStore';
import { useSharedExpenseStore } from '../state/stores/useSharedExpenseStore';
import { useGroupStore } from '../state/stores/useGroupStore';
import { getCurrentUserId } from '../utils/authUtils';
// import Animated, { FadeInUp } from 'react-native-reanimated';
import { Group } from '../types';
// import { format } from 'date-fns';
import { calculateIndividualAmounts } from '../utils/balanceCalculator';

// Import Bold Design System components - but use them intelligently
import { useTheme } from '../context/ThemeContext';
import { ListLayout } from '../components/EnhancedScreenLayout';
import { SectionHeader, BoldCard, BoldMetricCard, BoldActionButton } from '../components/UIComponents';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export default function BillchopScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NavigationProp>();
  const { currentUser } = useProfileStore();
  const { friends } = useFriendsStore();
  const { expenses, getTotalOwed, getTotalOwing, getDetailedUserBalance } = useSharedExpenseStore();
  const { groups } = useGroupStore();
  const [selectedTab, setSelectedTab] = useState<'balances' | 'groups' | 'friends'>('balances');
  const [friendQuery, setFriendQuery] = useState('');
  
  // ✅ SECURITY: Use getCurrentUserId() helper for consistent, secure user ID retrieval
  const userId = getCurrentUserId();
  
  const { colors } = useTheme();
  
  const filteredExpenses = expenses.filter(e => !e.isDraft);

  useEffect(() => {
    // Remove mock data initialization to prevent conflicts with real authentication
    // All data should come from Firebase and user authentication
  }, [expenses.length, groups.length, userId]); // ✅ SECURITY: Use authenticated userId
  
  
  
  
  // Enhanced GroupItem component with collapsible details
  const GroupItem = ({ group }: { group: Group }) => {
    const [isExpanded, setIsExpanded] = useState(false); // Collapsed by default
    const groupExpenses = expenses.filter(e => e.groupId === group.id && !e.isDraft);
    const totalGroupAmount = groupExpenses.reduce((sum, e) => sum + e.amount, 0);
    const groupMembers = friends.filter(f => group.members.includes(f.id));
    
    return (
      <BoldCard
        color={colors.surface}
        style={{ marginBottom: 12 }}
      >
        {/* Header - always visible, tappable to expand/collapse */}
        <Pressable 
          onPress={() => setIsExpanded(!isExpanded)}
          style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
        >
          <View style={{ flex: 1, marginRight: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <View style={{
                width: 40,
                height: 40,
                borderRadius: 12,
                backgroundColor: colors.info,
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 12
              }}>
                <AppIcon name={'people' as any} size={20} color="white" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{
                  fontSize: 16,
                  fontWeight: '600',
                  color: colors.textPrimary,
                  marginBottom: 2
                }}>
                  {group.name}
                </Text>
                <Text style={{
                  fontSize: 12,
                  color: colors.textSecondary
                }}>
                  {groupMembers.length} members • {groupExpenses.length} bills
                </Text>
              </View>
            </View>
          </View>
          
          <AppIcon 
            name={(isExpanded ? 'chevron-up' : 'chevron-down') as any} 
            size={20} 
            color={colors.textTertiary} 
          />
        </Pressable>
        
        {/* Collapsible Details - hidden by default */}
        {isExpanded && (
          <View style={{ marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.border }}>
            {/* Group Stats */}
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
              <AppIcon name={'wallet' as any} size={14} color={colors.textTertiary} />
              <Text style={{
                fontSize: 12,
                color: colors.textTertiary,
                marginLeft: 4
              }}>
                Total: ${totalGroupAmount.toFixed(2)}
              </Text>
              <View style={{
                backgroundColor: colors.surfaceVariant,
                paddingHorizontal: 6,
                paddingVertical: 2,
                borderRadius: 8,
                marginLeft: 8
              }}>
                <Text style={{
                  fontSize: 10,
                  color: colors.textSecondary,
                  fontWeight: '500'
                }}>
                  {groupExpenses.length} expenses
                </Text>
              </View>
            </View>

            {/* Action Button */}
            <BoldActionButton
              title="View Group Details"
              icon="arrow-forward"
              variant="primary"
              size="small"
              fullWidth
              onPress={() => navigation.navigate('GroupDetail', { groupId: group.id })}
            />
          </View>
        )}
      </BoldCard>
    );
  };

  // ✅ FIXED: Calculate balances using calculateIndividualAmounts for correct rideshare handling
  // This ensures give_ride (full amount per passenger) and split_ride calculations are correct
  const totalOwedToYou = useMemo(() => {
    if (!userId) return 0;
    // Amounts owed TO you: You paid, others owe you
    return expenses
      .filter(e => e.paidBy === userId && e.splitBetween?.some(id => id !== userId) && !e.isDraft)
      .reduce((sum, e) => {
        const individualAmounts = calculateIndividualAmounts(e);
        // Sum up all amounts owed to the payer (userId) by others
        return sum + Object.values(individualAmounts).reduce((acc, amount) => acc + (amount || 0), 0);
      }, 0);
  }, [expenses, userId]);

  const totalYouOwe = useMemo(() => {
    if (!userId) return 0;
    // Amounts you owe: Others paid, you're in the split
    return expenses
      .filter(e => e.paidBy !== userId && e.splitBetween?.includes(userId) && !e.isDraft)
      .reduce((sum, e) => {
        const individualAmounts = calculateIndividualAmounts(e);
        return sum + (individualAmounts[userId] || 0);
      }, 0);
  }, [expenses, userId]);

  const netBalance = totalOwedToYou - totalYouOwe;

  const owesMoreThanOwed = Boolean(userId && totalYouOwe > totalOwedToYou);
  const overallBalanceDisplay = (userId ? Math.abs(totalOwedToYou - totalYouOwe) : 0).toFixed(2);
  const overallLabel = owesMoreThanOwed ? 'You owe' : "You're owed";
  const overallCardColor = owesMoreThanOwed ? colors.error : colors.success;
  const owedAmountDisplay = (userId ? totalOwedToYou : 0).toFixed(2);
  const owingAmountDisplay = (userId ? totalYouOwe : 0).toFixed(2);

  // Smart Context-Aware Quick Actions - Prioritized by actual usage patterns
  // PRIMARY actions (always visible, large): Add Expense + Context-aware action
  // SECONDARY actions (smaller grid): Common tasks
  const primaryActions = [
    {
      title: "Add Expense",
      subtitle: "Split a new bill",
      icon: 'add-circle' as any,
      color: colors.primary,
      onPress: () => navigation.navigate('BillchopCreate', { editExpense: undefined }),
      isPrimary: true
    },
    // Context-aware: Show most relevant action based on user's balance state
    totalYouOwe > 0 ? {
      title: "Settle Up",
      subtitle: `Pay $${totalYouOwe.toFixed(0)} you owe`,
      icon: 'swap-vertical' as any,
      color: colors.error,
      onPress: () => navigation.navigate('SettleUp', {}),
      isPrimary: true,
      badge: `$${totalYouOwe.toFixed(0)}`
    } : totalOwedToYou > 0 ? {
      title: "Collect Money",
      subtitle: `Get $${totalOwedToYou.toFixed(0)} owed`,
      icon: 'cash' as any,
      color: colors.success,
      onPress: () => navigation.navigate('SettleUp', {}),
      isPrimary: true,
      badge: `$${totalOwedToYou.toFixed(0)}`
    } : {
      title: "Scan Receipt",
      subtitle: "AI-powered bill splitting",
      icon: 'scan-circle' as any,
      color: colors.accent,
      onPress: () => navigation.navigate('ReceiptScan'),
      isPrimary: true,
      highlight: true, // Promote this unique feature
      badge: "AI"
    }
  ];

  const secondaryActions = [
    {
      title: "Scan Receipt",
      subtitle: "✨ AI-powered",
      icon: 'scan-outline' as any,
      color: colors.accent,
      onPress: () => navigation.navigate('ReceiptScan'),
      highlight: true
    },
    {
      title: "History",
      subtitle: `${filteredExpenses.length} bills`,
      icon: 'time-outline' as any,
      color: "#06B6D4",
      onPress: () => navigation.navigate('ExpenseHistory')
    },
    {
      title: "More",
      subtitle: "All options",
      icon: 'ellipsis-horizontal-circle' as any,
      color: "#6B7280",
      onPress: () => {
        // Show action sheet with all options
        Alert.alert(
          'More Options',
          'Choose an action',
          [
            { text: 'Add Friend', onPress: () => navigation.navigate('AddFriend') },
            { text: 'Create Group', onPress: () => navigation.navigate('CreateGroup') },
            { text: 'Manage Templates', onPress: () => navigation.navigate('ExpenseTemplates') },
            { text: 'Export Data', onPress: () => {} },
            { text: 'Settings', onPress: () => navigation.navigate('Settings') },
            { text: 'Cancel', style: 'cancel' }
          ]
        );
      }
    }
  ];

  // Note: category icon helper removed (unused)

  // Note: category color helper removed (unused)

  return (
    <ListLayout title="Billchop" pageContext="Billchop" variant="home" topBarProps={{
      showBalance: true,
      showSettleUp: true,
      currentBalance: userId ? (getTotalOwed(userId, friends) - getTotalOwing(userId, friends)) : 0,
      onSettleUpPress: () => navigation.navigate('SettleUp', {}),
      // Main screen: show profile, settings, notifications (handled by variant="home")
    }}>


      {/* Smart Quick Actions - Adaptive to user state */}
      <View style={{ marginBottom: 20 }}>
        <Text style={{
          fontSize: 16,
          fontWeight: '700',
          color: colors.textPrimary,
          marginBottom: 12
        }}>
          Quick Actions
        </Text>
        
        {/* PRIMARY Actions - Large, prominent (Top Priority) */}
        <View style={{ flexDirection: 'row', gap: 12, marginBottom: 12 }}>
          {primaryActions.map((action, index) => (
            <Pressable
              key={index}
              onPress={action.onPress}
              style={{
                flex: 1,
                backgroundColor: action.color,
                borderRadius: 16,
                padding: 16,
                minHeight: 100,
                justifyContent: 'space-between',
                shadowColor: action.color,
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.3,
                shadowRadius: 8,
                elevation: 6,
                borderWidth: action.highlight ? 2 : 0,
                borderColor: action.highlight ? 'rgba(255, 255, 255, 0.5)' : 'transparent',
              }}
            >
              {/* Icon with badge if present */}
              <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                <View style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  backgroundColor: 'rgba(255, 255, 255, 0.25)',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                  <AppIcon name={action.icon as any} size={24} color="white" />
                </View>
                {action.badge && (
                  <View style={{
                    backgroundColor: 'rgba(255, 255, 255, 0.3)',
                    paddingHorizontal: 8,
                    paddingVertical: 4,
                    borderRadius: 12,
                  }}>
                    <Text style={{
                      fontSize: 11,
                      fontWeight: '800',
                      color: 'white',
                    }}>
                      {action.badge}
                    </Text>
                  </View>
                )}
              </View>
              
              {/* Title and subtitle */}
              <View>
                <Text style={{
                  fontSize: 15,
                  fontWeight: '700',
                  color: 'white',
                  marginBottom: 4,
                }}>
                  {action.title}
                </Text>
                <Text style={{
                  fontSize: 12,
                  color: 'rgba(255, 255, 255, 0.85)',
                  lineHeight: 16,
                }}>
                  {action.subtitle}
                </Text>
              </View>
            </Pressable>
          ))}
        </View>

        {/* SECONDARY Actions - Compact grid (Easy access, not overwhelming) */}
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {secondaryActions.map((action, index) => (
            <Pressable
              key={index}
              onPress={action.onPress}
              style={{
                flex: 1,
                backgroundColor: colors.surface,
                borderRadius: 12,
                padding: 12,
                alignItems: 'center',
                minHeight: 72,
                borderWidth: 1,
                borderColor: colors.border,
                justifyContent: 'center',
              }}
            >
              <AppIcon name={action.icon as any} size={20} color={action.color} />
              <Text style={{
                fontSize: 12,
                fontWeight: '600',
                color: colors.textPrimary,
                marginTop: 6,
                textAlign: 'center',
              }}>
                {action.title}
              </Text>
              <Text style={{
                fontSize: 10,
                color: colors.textSecondary,
                marginTop: 2,
                textAlign: 'center',
              }}>
                {action.subtitle}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {/* Tab Selector - simple, clean tabs without overwhelming styling */}
      <View style={{ 
        flexDirection: 'row', 
        backgroundColor: colors.surfaceVariant, 
        borderRadius: 12, 
        padding: 4,
        marginBottom: 16
      }}>
        <Pressable
          style={{
            flex: 1,
            paddingVertical: 10,
            borderRadius: 8,
            alignItems: 'center',
            backgroundColor: selectedTab === 'balances' ? colors.primary : 'transparent'
          }}
          onPress={() => setSelectedTab('balances')}
        >
          <Text style={{
            fontSize: 14,
            fontWeight: '600',
            color: selectedTab === 'balances' ? 'white' : colors.textSecondary
          }}>
            Balances
          </Text>
        </Pressable>
        <Pressable
          style={{
            flex: 1,
            paddingVertical: 10,
            borderRadius: 8,
            alignItems: 'center',
            backgroundColor: selectedTab === 'friends' ? colors.primary : 'transparent'
          }}
          onPress={() => setSelectedTab('friends')}
        >
          <Text style={{
            fontSize: 14,
            fontWeight: '600',
            color: selectedTab === 'friends' ? 'white' : colors.textSecondary
          }}>
            Friends
          </Text>
        </Pressable>
        <Pressable
          style={{
            flex: 1,
            paddingVertical: 10,
            borderRadius: 8,
            alignItems: 'center',
            backgroundColor: selectedTab === 'groups' ? colors.primary : 'transparent'
          }}
          onPress={() => setSelectedTab('groups')}
        >
          <Text style={{
            fontSize: 14,
            fontWeight: '600',
            color: selectedTab === 'groups' ? 'white' : colors.textSecondary
          }}>
            Groups
          </Text>
        </Pressable>
      </View>

      {/* Floating Action Button removed per design (primary Add Expense at top) */}

      {/* Content */}
      <ScrollView 
        style={{ flex: 1, backgroundColor: colors.background }}
        contentContainerStyle={{ 
          paddingBottom: Math.max(140, (insets?.bottom || 0) + 120),
          paddingTop: 0 
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* Tab Content - Only show content for selected tab */}
        {selectedTab === 'balances' && (
          <>
            {/* Quick Settle banner removed to avoid duplication. The top quick action remains. */}

            {/* Compact Balance Cards - Scrollable on small screens */}
            <View style={{ marginBottom: 24 }}>
              <Text style={{
                fontSize: 18,
                fontWeight: '700',
                color: colors.textPrimary,
                marginBottom: 16,
                letterSpacing: 0.3,
              }}>
                💰 Balance Overview
              </Text>
              
              {/* Three Cards in Horizontal ScrollView */}
              <ScrollView 
                horizontal 
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 8 }}
                style={{ marginHorizontal: -16 }}
              >
                <View style={{ width: 8 }} />
                {/* Overall Balance Card - Compact */}
                <View style={{
                  width: 140,
                  borderRadius: 12,
                  padding: 16,
                  backgroundColor: colors.surface,
                  borderWidth: 2,
                  borderColor: overallCardColor,
                  shadowColor: overallCardColor,
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.2,
                  shadowRadius: 4,
                  elevation: 4,
                }}>
                  <View style={{ alignItems: 'center' }}>
                    <View style={{
                      width: 32,
                      height: 32,
                      borderRadius: 16,
                      backgroundColor: overallCardColor,
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginBottom: 8,
                    }}>
                      <AppIcon 
                        name={(owesMoreThanOwed ? 'trending-down' : 'trending-up') as any}
                        size={18} 
                        color="white" 
                      />
                    </View>
                    <Text style={{
                      fontSize: 12,
                      fontWeight: '600',
                      color: colors.textSecondary,
                      marginBottom: 4,
                      textAlign: 'center',
                    }}>
                      Overall
                    </Text>
                    <Text style={{
                      fontSize: 20,
                      fontWeight: '800',
                      color: overallCardColor,
                      marginBottom: 4,
                    }}>
                      ${overallBalanceDisplay}
                    </Text>
                    <Text style={{
                      fontSize: 10,
                      color: colors.textSecondary,
                      textAlign: 'center',
                    }}>
                      {overallLabel}
                    </Text>
                  </View>
                </View>

                {/* You Are Owed Card - Compact */}
                <View style={{
                  width: 140,
                  borderRadius: 12,
                  padding: 16,
                  backgroundColor: colors.surface,
                  borderWidth: 2,
                  borderColor: colors.success,
                  shadowColor: colors.success,
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.2,
                  shadowRadius: 4,
                  elevation: 4,
                }}>
                  <View style={{ alignItems: 'center' }}>
                    <View style={{
                      width: 32,
                      height: 32,
                      borderRadius: 16,
                      backgroundColor: colors.success,
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginBottom: 8,
                    }}>
                      <AppIcon name={'arrow-up' as any} size={18} color="white" />
                    </View>
                    <Text style={{
                      fontSize: 12,
                      fontWeight: '600',
                      color: colors.success,
                      marginBottom: 4,
                      textAlign: 'center',
                    }}>
                      Coming In
                    </Text>
                    <Text style={{
                      fontSize: 20,
                      fontWeight: '800',
                      color: colors.success,
                      marginBottom: 4,
                    }}>
                      ${owedAmountDisplay}
                    </Text>
                    <Text style={{
                      fontSize: 10,
                      color: colors.textSecondary,
                      textAlign: 'center',
                    }}>
                      From {friends.length} friends
                    </Text>
                  </View>
                </View>

                {/* You Owe Card - Compact */}
                <View style={{
                  width: 140,
                  borderRadius: 12,
                  padding: 16,
                  backgroundColor: colors.surface,
                  borderWidth: 2,
                  borderColor: colors.error,
                  shadowColor: colors.error,
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.2,
                  shadowRadius: 4,
                  elevation: 4,
                }}>
                  <View style={{ alignItems: 'center' }}>
                    <View style={{
                      width: 32,
                      height: 32,
                      borderRadius: 16,
                      backgroundColor: colors.error,
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginBottom: 8,
                    }}>
                      <AppIcon name={'arrow-down' as any} size={18} color="white" />
                    </View>
                    <Text style={{
                      fontSize: 12,
                      fontWeight: '600',
                      color: colors.error,
                      marginBottom: 4,
                      textAlign: 'center',
                    }}>
                      Going Out
                    </Text>
                    <Text style={{
                      fontSize: 20,
                      fontWeight: '800',
                      color: colors.error,
                      marginBottom: 4,
                    }}>
                      ${owingAmountDisplay}
                    </Text>
                    <Text style={{
                      fontSize: 10,
                      color: colors.textSecondary,
                      textAlign: 'center',
                    }}>
                      To {friends.length} friends
                    </Text>
                  </View>
                </View>
                <View style={{ width: 8 }} />
              </ScrollView>
            </View>

            {/* Enhanced Group Balance Cards */}
            {groups
              .map(group => {
                const groupExpenses = expenses.filter(e => e.groupId === group.id && !e.isDraft);
                if (groupExpenses.length === 0) return null;
                
                const groupBalanceMap: { [userId: string]: number } = {};
                group.members.forEach(memberId => groupBalanceMap[memberId] = 0);
                
                groupExpenses.forEach(expense => {
                  // ✅ FIXED: Use calculateIndividualAmounts for correct rideshare handling
                  const individualAmounts = calculateIndividualAmounts(expense);
                  
                  expense.splitBetween.forEach(splitterId => {
                    if (splitterId !== expense.paidBy) {
                      const owedAmount = individualAmounts[splitterId] || 0;
                      groupBalanceMap[splitterId] = (groupBalanceMap[splitterId] || 0) - owedAmount;
                      groupBalanceMap[expense.paidBy] = (groupBalanceMap[expense.paidBy] || 0) + owedAmount;
                    }
                  });
                });
                
                const currentUserGroupBalance = userId ? (groupBalanceMap[userId] || 0) : 0; // ✅ SECURITY: Use authenticated userId
                const groupMemberBalances = group.members
                  .filter(memberId => userId && memberId !== userId && groupBalanceMap[memberId] !== 0) // ✅ SECURITY: Use authenticated userId
                  .map(memberId => {
                    const memberBalance = groupBalanceMap[memberId];
                    const relevantBalance = (currentUserGroupBalance > 0 && memberBalance < 0) ? Math.abs(memberBalance) :
                                          (currentUserGroupBalance < 0 && memberBalance > 0) ? -Math.abs(memberBalance) : 0;
                    const member = friends.find(f => f.id === memberId) || 
                                  (userId === memberId ? currentUser : null) || // ✅ SECURITY: Use authenticated userId
                                  { id: memberId, name: 'Unknown User', email: '' };
                    return { memberId, netBalance: relevantBalance, member };
                  })
                  .filter(item => item.netBalance !== 0);
                
                return {
                  group,
                  currentUserGroupBalance,
                  groupMemberBalances,
                  groupExpenses
                };
              })
              .filter(item => item !== null)
              .sort((a, b) => Math.abs(b!.currentUserGroupBalance) - Math.abs(a!.currentUserGroupBalance))
              .map((item, index) => {
                const { group, currentUserGroupBalance, groupMemberBalances, groupExpenses } = item!;
              
              return (
                <View key={group.id || `balance-group-${index}`} style={{
                  backgroundColor: colors.surface,
                  borderRadius: 16,
                  padding: 16,
                  marginBottom: 16,
                  borderWidth: 1,
                  borderColor: colors.border,
                  shadowColor: '#000',
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.1,
                  shadowRadius: 4,
                  elevation: 3,
                }}>
                  {/* Group Header */}
                  <Pressable
                    onPress={() => navigation.navigate('GroupDetail', { groupId: group.id })}
                    style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}
                  >
                    <View style={{
                      width: 48,
                      height: 48,
                      borderRadius: 24,
                      backgroundColor: colors.info,
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginRight: 12,
                      shadowColor: colors.info,
                      shadowOffset: { width: 0, height: 2 },
                      shadowOpacity: 0.3,
                      shadowRadius: 4,
                      elevation: 4,
                    }}>
                      <AppIcon name={'people' as any} size={24} color="white" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{
                        fontSize: 18,
                        fontWeight: '700',
                        color: colors.textPrimary,
                        marginBottom: 4
                      }}>
                        {group.name}
                      </Text>
                      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <View style={{
                        width: 6,
                        height: 6,
                        borderRadius: 3,
                        backgroundColor: groupMemberBalances.length > 0 ? colors.error : colors.success,
                        marginRight: 6,
                      }} />
                        <Text style={{
                          fontSize: 13,
                          color: colors.textSecondary,
                          fontWeight: '500',
                        }}>
                          {groupMemberBalances.length > 0 ? 
                            `${groupMemberBalances.length} outstanding balance${groupMemberBalances.length > 1 ? 's' : ''}` : 
                            'All settled up!'
                          }
                        </Text>
                      </View>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <View style={{
                        backgroundColor: currentUserGroupBalance > 0 ? colors.success : currentUserGroupBalance < 0 ? colors.error : colors.textTertiary,
                        paddingHorizontal: 12,
                        paddingVertical: 6,
                        borderRadius: 12,
                        alignItems: 'center',
                        minWidth: 80,
                      }}>
                        <Text style={{
                          fontSize: 16,
                          fontWeight: '800',
                          color: 'white',
                          marginBottom: 2,
                        }}>
                          ${Math.abs(currentUserGroupBalance).toFixed(2)}
                        </Text>
                        <Text style={{
                          fontSize: 10,
                          color: 'rgba(255,255,255,0.9)',
                          fontWeight: '600',
                          textTransform: 'uppercase',
                          letterSpacing: 0.5,
                        }}>
                          {currentUserGroupBalance > 0 ? 'Owed' : currentUserGroupBalance < 0 ? 'Owes' : 'Settled'}
                        </Text>
                      </View>
                    </View>
                  </Pressable>
                  
                  {/* Member Balances - Enhanced */}
                  {groupMemberBalances.length > 0 && (
                    <View>
                      <View style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        marginBottom: 12,
                        paddingBottom: 8,
                        borderBottomWidth: 1,
                        borderBottomColor: colors.border,
                      }}>
                        <Text style={{
                          fontSize: 14,
                          fontWeight: '700',
                          color: colors.textPrimary,
                        }}>
                          👥 Member Balances
                        </Text>
                        <Text style={{
                          fontSize: 12,
                          color: colors.textSecondary,
                          fontWeight: '500',
                        }}>
                          {groupMemberBalances.length} member{groupMemberBalances.length > 1 ? 's' : ''}
                        </Text>
                      </View>
                      
                      {groupMemberBalances.map((item, memberIndex) => (
                        <Pressable
                          key={item.memberId}
                          onPress={() => navigation.navigate('FriendDetail', { friendId: item.memberId })}
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            paddingVertical: 12,
                            paddingHorizontal: 8,
                            borderRadius: 8,
                            backgroundColor: memberIndex % 2 === 0 ? colors.surfaceVariant + '30' : 'transparent',
                            marginBottom: 4,
                          }}
                        >
                          <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                            <View style={{
                              width: 36,
                              height: 36,
                              borderRadius: 18,
                              backgroundColor: item.netBalance > 0 ? colors.success : colors.error,
                              alignItems: 'center',
                              justifyContent: 'center',
                              marginRight: 12,
                              shadowColor: item.netBalance > 0 ? colors.success : colors.error,
                              shadowOffset: { width: 0, height: 2 },
                              shadowOpacity: 0.3,
                              shadowRadius: 4,
                              elevation: 3,
                            }}>
                      <Text style={{
                        fontSize: 16,
                        fontWeight: '800',
                        color: 'white',
                      }}>
                        {item.member?.name?.charAt(0).toUpperCase() || '?'}
                      </Text>
                            </View>
                            <View style={{ flex: 1 }}>
                              <Text style={{
                                fontSize: 15,
                                fontWeight: '600',
                                color: colors.textPrimary,
                                marginBottom: 2,
                              }}>
                                {item.member.name}
                              </Text>
                              <Text style={{
                                fontSize: 12,
                                color: colors.textSecondary,
                                fontWeight: '500',
                              }}>
                                {item.netBalance > 0 ? 'Owes you' : 'You owe'} ${Math.abs(item.netBalance).toFixed(2)}
                              </Text>
                            </View>
                          </View>
                          
                          <View style={{
                            backgroundColor: item.netBalance > 0 ? colors.success : colors.error,
                            paddingHorizontal: 10,
                            paddingVertical: 4,
                            borderRadius: 8,
                            alignItems: 'center',
                          }}>
                            <Text style={{
                              fontSize: 14,
                              fontWeight: '800',
                              color: 'white',
                            }}>
                              ${Math.abs(item.netBalance).toFixed(2)}
                            </Text>
                          </View>
                        </Pressable>
                      ))}
                      
                      {/* Settle Up Group Button */}
                      <BoldActionButton
                        title="Settle Up Group"
                        icon="card"
                        variant="primary"
                        size="small"
                        fullWidth
                        onPress={() => navigation.navigate('SettleUp', { groupId: group.id, groupName: group.name })}
                        style={{ marginTop: 16 }}
                      />
                    </View>
                  )}
                </View>
              );
            })}
            
            {/* Individual Friend Balance Cards */}
            {(() => {
              if (!userId) return null; // ✅ SECURITY: Use authenticated userId
              
              const detailedBalance = getDetailedUserBalance(userId); // ✅ SECURITY: Use authenticated userId
              const friendBalances = detailedBalance.balanceByPerson
                .map(balance => {
                  const friend = friends.find(f => f.id === balance.userId);
                  return {
                    ...balance,
                    friendName: friend?.name || 'Unknown',
                    friendEmail: friend?.email || '',
                  };
                })
                .filter(balance => balance.amount > 0)
                .sort((a, b) => b.amount - a.amount);
              
              if (friendBalances.length === 0) return null;
              
              return (
                <View style={{ marginBottom: 24 }}>
                  <Text style={{
                    fontSize: 18,
                    fontWeight: '700',
                    color: colors.textPrimary,
                    marginBottom: 16,
                    letterSpacing: 0.3,
                  }}>
                    👥 Friend Balances
                  </Text>
                  
                  {friendBalances.map((balance, index) => (
                    <BoldCard
                      key={balance.userId}
                      color={colors.surface}
                      style={{ 
                        marginBottom: 12,
                        borderWidth: 2,
                        borderColor: balance.type === 'owed' ? colors.success : colors.error,
                        shadowColor: balance.type === 'owed' ? colors.success : colors.error,
                        shadowOffset: { width: 0, height: 2 },
                        shadowOpacity: 0.2,
                        shadowRadius: 4,
                        elevation: 4,
                      }}
                    >
                      <Pressable
                        onPress={() => navigation.navigate('FriendDetail', { friendId: balance.userId })}
                        style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
                      >
                        <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                          <View style={{
                            width: 48,
                            height: 48,
                            borderRadius: 24,
                            backgroundColor: balance.type === 'owed' ? colors.success : colors.error,
                            alignItems: 'center',
                            justifyContent: 'center',
                            marginRight: 16,
                            shadowColor: balance.type === 'owed' ? colors.success : colors.error,
                            shadowOffset: { width: 0, height: 2 },
                            shadowOpacity: 0.3,
                            shadowRadius: 4,
                            elevation: 4,
                          }}>
                            <Text style={{
                              fontSize: 20,
                              fontWeight: '800',
                              color: 'white',
                            }}>
                              {balance.friendName.charAt(0).toUpperCase()}
                            </Text>
                          </View>
                          
                          <View style={{ flex: 1 }}>
                            <Text style={{
                              fontSize: 16,
                              fontWeight: '700',
                              color: colors.textPrimary,
                              marginBottom: 4,
                            }}>
                              {balance.friendName}
                            </Text>
                            <Text style={{
                              fontSize: 12,
                              color: colors.textSecondary,
                              fontWeight: '500',
                            }}>
                              {balance.type === 'owed' ? 'Owes you' : 'You owe'} • {balance.sharedExpenses.length} expense{balance.sharedExpenses.length > 1 ? 's' : ''}
                            </Text>
                          </View>
                        </View>
                        
                        <View style={{ alignItems: 'flex-end' }}>
                          <Text style={{
                            fontSize: 20,
                            fontWeight: '800',
                            color: balance.type === 'owed' ? colors.success : colors.error,
                            marginBottom: 4,
                          }}>
                            ${balance.amount.toFixed(2)}
                          </Text>
                          <Text style={{
                            fontSize: 10,
                            color: colors.textSecondary,
                            fontWeight: '600',
                            textTransform: 'uppercase',
                            letterSpacing: 0.5,
                          }}>
                            {balance.type === 'owed' ? 'Owed' : 'Owing'}
                          </Text>
                        </View>
                      </Pressable>
                      
                      {/* Settle Up Button */}
                      <BoldActionButton
                        title="Settle Up"
                        icon="card"
                        variant="primary"
                        size="small"
                        fullWidth
                        onPress={() => {
                          // Direct settlement - skip SettleUpScreen
                          navigation.navigate('SettlementConfirmation', {
                            friendId: balance.userId,
                            friendName: balance.friendName,
                            amount: balance.amount,
                            type: balance.type === 'owed' ? 'receipt' : 'payment',
                          });
                        }}
                        style={{ marginTop: 16 }}
                      />
                    </BoldCard>
                  ))}
                </View>
              );
            })()}
            
            {/* No Balances State */}
            {(() => {
              if (!currentUser?.id) return false;
              
              // Check if there are any group balances
              const hasGroupBalances = groups.some(g => {
                const groupExpenses = expenses.filter(e => e.groupId === g.id && !e.isDraft);
                if (groupExpenses.length === 0) return false;
                
                const groupBalanceMap: { [userId: string]: number } = {};
                g.members.forEach(memberId => groupBalanceMap[memberId] = 0);
                
                groupExpenses.forEach(expense => {
                  // ✅ FIXED: Use calculateIndividualAmounts for correct rideshare handling
                  const individualAmounts = calculateIndividualAmounts(expense);
                  
                  expense.splitBetween.forEach(splitterId => {
                    if (splitterId !== expense.paidBy) {
                      const owedAmount = individualAmounts[splitterId] || 0;
                      groupBalanceMap[splitterId] = (groupBalanceMap[splitterId] || 0) - owedAmount;
                      groupBalanceMap[expense.paidBy] = (groupBalanceMap[expense.paidBy] || 0) + owedAmount;
                    }
                  });
                });
                
                const currentUserGroupBalance = userId ? (groupBalanceMap[userId] || 0) : 0; // ✅ SECURITY: Use authenticated userId
                return currentUserGroupBalance !== 0;
              });
              
              // Check if there are any friend balances
              if (!userId) return false; // ✅ SECURITY: Use authenticated userId
              const detailedBalance = getDetailedUserBalance(userId); // ✅ SECURITY: Use authenticated userId
              const hasFriendBalances = detailedBalance.balanceByPerson.some(balance => balance.amount > 0);
              
              return !hasGroupBalances && !hasFriendBalances;
            })() && (
              <BoldCard style={{ alignItems: 'center', paddingVertical: 20 }}>
                <AppIcon 
                  name={'people-outline' as any} 
                  size={48} 
                  color={colors.textTertiary} 
                />
                <Text style={{
                  fontSize: 16,
                  fontWeight: '600',
                  marginTop: 8,
                  color: colors.textPrimary
                }}>
                  No outstanding balances
                </Text>
                <Text style={{
                  fontSize: 14,
                  opacity: 0.7,
                  textAlign: 'center',
                  marginTop: 4,
                  color: colors.textSecondary
                }}>
                  All your expenses with friends are settled!
                </Text>
              </BoldCard>
            )}
          </>
        )}

        {selectedTab === 'friends' && (
          <View>
            {/* Header with Add Friend */}
            <View style={{ marginBottom: 12 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <Text style={{ fontSize: 18, fontWeight: '800', color: colors.textPrimary }}>👥 My Friends</Text>
                <Pressable
                  onPress={() => navigation.navigate('AddFriend')}
                  style={{ backgroundColor: colors.primary, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, flexDirection: 'row', alignItems: 'center' }}
                >
                <AppIcon name={'person-add' as any} size={16} color="white" style={{ marginRight: 4 }} />
                  <Text style={{ fontSize: 12, fontWeight: '600', color: 'white' }}>Add Friend</Text>
                </Pressable>
              </View>
              <Text style={{ fontSize: 12, color: colors.textSecondary, marginTop: 4 }}>{friends.length} friend{friends.length !== 1 ? 's' : ''}</Text>
            </View>

            {/* Search */}
              <View style={{ marginBottom: 12 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 12, paddingHorizontal: 12, height: 42 }}>
                <AppIcon name={'search' as any} size={16} color={colors.textTertiary} />
                <TextInput
                  value={friendQuery}
                  onChangeText={setFriendQuery}
                  placeholder="Search friends..."
                  placeholderTextColor={colors.textTertiary}
                  style={{ flex: 1, marginLeft: 8, color: colors.textPrimary }}
                  returnKeyType="search"
                />
                {friendQuery.length > 0 && (
                  <Pressable onPress={() => setFriendQuery('')}>
                    <AppIcon name={'close-circle' as any} size={18} color={colors.textTertiary} />
                  </Pressable>
                )}
              </View>
            </View>

            {/* List */}
            {Array.isArray(friends) && friends.length > 0 ? (
              // ✅ FIXED: Deduplicate friends by ID before rendering
              Array.from(
                new Map(friends.filter(f => f && f.id).map(f => [f.id, f])).values()
              )
                .filter(f => (f.name || '').toLowerCase().includes(friendQuery.toLowerCase()))
                .map(friend => {
                  // ✅ FIXED: Calculate balance for specific friend from balance object
                  // getTotalOwed/getTotalOwing don't filter by friend, so we need to use balance object directly
                  const userBalance = userId ? getDetailedUserBalance(userId) : null;
                  const friendBalanceEntry = userBalance?.balanceByPerson.find(bp => bp.userId === friend.id);
                  const friendBalance = friendBalanceEntry 
                    ? (friendBalanceEntry.type === 'owed' ? friendBalanceEntry.amount : -friendBalanceEntry.amount)
                    : 0;
                  return (
                    <Pressable
                      key={friend.id}
                      onPress={() => navigation.navigate('FriendDetail', { friendId: friend.id })}
                      style={{ backgroundColor: colors.surface, borderRadius: 12, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: colors.border }}
                    >
                        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                          <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: friendBalance >= 0 ? colors.success : colors.error, alignItems: 'center', justifyContent: 'center', marginRight: 12 }}>
                            <Text style={{ color: 'white', fontWeight: '800' }}>{(friend.name || '?').charAt(0).toUpperCase()}</Text>
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text style={{ fontSize: 15, fontWeight: '700', color: colors.textPrimary }}>{friend.name || 'Unknown'}</Text>
                            <Text style={{ fontSize: 12, color: colors.textSecondary }}>{friendBalance >= 0 ? 'Owes you' : 'You owe'} ${Math.abs(friendBalance).toFixed(2)}</Text>
                          </View>
                        </View>
                        <View style={{ backgroundColor: friendBalance >= 0 ? '#10B981' : '#EF4444', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 }}>
                          <Text style={{ color: 'white', fontWeight: '800' }}>${Math.abs(friendBalance).toFixed(2)}</Text>
                        </View>
                      </View>
                      <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                        <Pressable onPress={() => navigation.navigate('BillchopCreate', { editExpense: undefined })} style={{ backgroundColor: colors.primary, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 8 }}>
                          <Text style={{ color: 'white', fontWeight: '600', fontSize: 12 }}>💰 Billchop</Text>
                        </Pressable>
                        <Pressable onPress={() => {
                          // Direct settlement - skip SettleUpScreen
                          navigation.navigate('SettlementConfirmation', {
                            friendId: friend.id,
                            friendName: friend.name || 'Unknown',
                            amount: Math.abs(friendBalance),
                            type: friendBalance >= 0 ? 'receipt' : 'payment',
                          });
                        }} style={{ backgroundColor: friendBalance >= 0 ? colors.success : colors.error, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 8 }}>
                          <Text style={{ color: 'white', fontWeight: '600', fontSize: 12 }}>{friendBalance >= 0 ? '💸 Collect' : '💳 Pay'}</Text>
                        </Pressable>
                      </View>
                    </Pressable>
                  );
                })
            ) : (
              <View style={{ backgroundColor: colors.surface, borderRadius: 12, padding: 24, alignItems: 'center', borderWidth: 1, borderColor: colors.border }}>
                <AppIcon name={'people-circle-outline' as any} size={48} color={colors.textTertiary} />
                <Text style={{ fontSize: 16, fontWeight: '700', color: colors.textPrimary, marginTop: 8 }}>No friends yet</Text>
                <Text style={{ fontSize: 12, color: colors.textSecondary, marginTop: 4, textAlign: 'center' }}>Add friends to start splitting expenses together</Text>
                <Pressable onPress={() => navigation.navigate('AddFriend')} style={{ backgroundColor: colors.primary, paddingVertical: 10, paddingHorizontal: 16, borderRadius: 8, marginTop: 12 }}>
                  <Text style={{ color: 'white', fontWeight: '700' }}>Add Friend</Text>
                </Pressable>
              </View>
            )}
          </View>
        )}

        {/* Smart Receipt Scanner Promotion - Only show when no outstanding balances */}
        {selectedTab === 'balances' && userId && getTotalOwing(userId, friends) === 0 && getTotalOwed(userId, friends) === 0 && ( // ✅ SECURITY: Use authenticated userId
          <View style={{
            backgroundColor: colors.surface,
            borderRadius: 16,
            padding: 16,
            marginBottom: 20,
            borderWidth: 1,
            borderColor: colors.border,
            borderStyle: 'dashed',
          }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
              <View style={{
                width: 32,
                height: 32,
                borderRadius: 16,
                backgroundColor: '#8B5CF6',
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 12,
              }}>
                <AppIcon name={'scan-circle' as any} size={18} color="white" />
              </View>
              <Text style={{
                fontSize: 16,
                fontWeight: '700',
                color: colors.textPrimary,
                flex: 1,
              }}>
                Try AI Receipt Scanning
              </Text>
            </View>
            <Text style={{
              fontSize: 13,
              color: colors.textSecondary,
              marginBottom: 12,
              lineHeight: 18,
            }}>
              ✨ Automatically detect items, calculate tax & tip, and split bills with friends
            </Text>
            <Pressable
              onPress={() => navigation.navigate('ReceiptScan')}
              style={{
                backgroundColor: '#8B5CF6',
                paddingVertical: 8,
                paddingHorizontal: 16,
                borderRadius: 8,
                alignSelf: 'flex-start',
              }}
            >
              <Text style={{
                fontSize: 14,
                fontWeight: '600',
                color: 'white',
              }}>
                Scan Receipt
              </Text>
            </Pressable>
          </View>
        )}

        {selectedTab === 'groups' && (
          <View>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
              <Text style={{
                fontSize: 18,
                fontWeight: '700',
                color: colors.textPrimary
              }}>
                My Roommate Groups
              </Text>
              <Pressable
                onPress={() => navigation.navigate('CreateGroup')}
                style={{
                  backgroundColor: colors.info,
                  paddingHorizontal: 12,
                  paddingVertical: 6,
                  borderRadius: 8,
                  flexDirection: 'row',
                  alignItems: 'center',
                }}
              >
                <AppIcon name={'people' as any} size={16} color="white" style={{ marginRight: 4 }} />
                <Text style={{
                  fontSize: 12,
                  fontWeight: '600',
                  color: 'white',
                }}>
                  Create Group
                </Text>
              </Pressable>
            </View>
            {groups.length > 0 ? (
              groups.map((group, index) => (
                <GroupItem key={group.id || `group-${index}`} group={group} />
              ))
            ) : (
              <BoldCard style={{ alignItems: 'center', paddingVertical: 20 }}>
                <AppIcon 
                  name={'people-outline' as any} 
                  size={48} 
                  color={colors.textTertiary} 
                />
                <Text style={{
                  fontSize: 16,
                  fontWeight: '600',
                  marginTop: 12,
                  color: colors.textPrimary,
                  textAlign: 'center'
                }}>
                  No groups yet
                </Text>
                <Text style={{
                  fontSize: 14,
                  color: colors.textSecondary,
                  marginTop: 4,
                  textAlign: 'center',
                  marginBottom: 20
                }}>
                  Create a group to split expenses with roommates or friends
                </Text>
                <BoldActionButton
                  title="Create Group"
                  icon="people"
                  color={colors.info}
                  onPress={() => navigation.navigate('CreateGroup')}
                  size="medium"
                />
              </BoldCard>
            )}
          </View>
        )}
      </ScrollView>
    </ListLayout>
  );
}



