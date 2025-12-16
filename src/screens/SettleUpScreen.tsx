import React, { useState, useEffect } from "react";
import { 
  View, 
  Text, 
  ScrollView, 
  Pressable, 
  Alert, 
  Modal, 
  TextInput,
  KeyboardAvoidingView,
  Platform
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { RouteProp, useRoute, useNavigation } from "@react-navigation/native";
import TopBar from "../components/TopBar";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInUp } from 'react-native-reanimated';

import { RootStackParamList } from "../types";
import { useSharedExpenseStore } from "../state/stores/useSharedExpenseStore";
import { useGroupStore } from "../state/stores/useGroupStore";
import { useProfileStore } from "../state/stores/useProfileStore";
import { useFriendsStore } from "../state/stores/useFriendsStore";
import { useTheme } from "../context/ThemeContext";
import {
  calculateGroupBalances,
  calculateFriendBalances,
  BalanceCalculation,
  FriendBalance as CalculatorFriendBalance,
} from "../utils/balanceCalculator";
import { Expense } from "../types";
import { BoldCard, BoldActionButton, BoldMetricCard } from "../components/UIComponents";
import { billchopService } from '../services/facade/billchopService';

type SettleUpRouteProp = RouteProp<RootStackParamList, "SettleUp">;
type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

type GroupBalance = {
  groupId: string;
  groupName: string;
  balance: number;
  memberCount: number;
};

type FriendBalance = CalculatorFriendBalance;

type PaymentReminder = {
  id: string;
  amount: number;
  reminderDate: Date;
  creditorId?: string;
};

export default function SettleUpScreen() {
  const insets = useSafeAreaInsets();
  const route = useRoute<SettleUpRouteProp>();
  const navigation = useNavigation<NavigationProp>();
  const { groupId, friendId, groupName } = route.params || {};
  const { expenses, getUserBalance, settleBalance, getDetailedUserBalance } = useSharedExpenseStore();
  const { groups } = useGroupStore();
  const { currentUser, settings } = useProfileStore();
  const { friends } = useFriendsStore();
  const { colors, isDark } = useTheme();

  // State management
  const [totalBalance, setTotalBalance] = useState<BalanceCalculation | null>(null);
  const [groupBalances, setGroupBalances] = useState<GroupBalance[]>([]);
  const [friendBalances, setFriendBalances] = useState<FriendBalance[]>([]);
  const [activeTab, setActiveTab] = useState<"overview" | "groups" | "friends">("overview");
  
  // Interactive overview state
  const [selectedOverviewTab, setSelectedOverviewTab] = useState<"owed" | "owes">("owed");
  
  // Settlement modal state
  const [settlementAmount, setSettlementAmount] = useState<string>("");
  const [amountError, setAmountError] = useState<string>("");
  const [settlementTarget, setSettlementTarget] = useState<string>("");
  const [showSettlementModal, setShowSettlementModal] = useState(false);
  
  // Expense details modal state
  const [showExpenseDetails, setShowExpenseDetails] = useState(false);
  const [selectedBalanceDetails, setSelectedBalanceDetails] = useState<{
    userId: string;
    userName: string;
    balance: number;
    expenses: Expense[];
    type: "owes" | "owed";
  } | null>(null);
  
  // Payment reminders state
  const [activeReminders, setActiveReminders] = useState<PaymentReminder[]>([]);
  
  // Group member selection state
  const [selectedGroupMembers, setSelectedGroupMembers] = useState<string[]>([]);
  const [groupMemberBalances, setGroupMemberBalances] = useState<Array<{
    memberId: string;
    memberName: string;
    amount: number; // Changed from 'balance' to 'amount' to match SettlementConfirmationScreen
    type: 'owes' | 'owed';
  }>>([]);

  // Load balance data
  useEffect(() => {
    if (currentUser?.id) {
      try {
        const userBalance = getUserBalance(currentUser.id);
        if (userBalance) {
          // Calculate totals from unified balance system
          let totalOwed = Object.values(userBalance.owedBy || {}).reduce((sum, amount) => sum + amount, 0);
          let totalOwing = Object.values(userBalance.owes || {}).reduce((sum, amount) => sum + amount, 0);

          setTotalBalance({
            totalOwed,
            totalOwing,
            netBalance: totalOwed - totalOwing,
            detailedBalances: {},
          });

          // Calculate group and friend balances with safety checks
          const validGroups = Array.isArray(groups) ? groups : [];
          const validExpenses = Array.isArray(expenses) ? expenses : [];
          const validFriends = Array.isArray(friends) ? friends : [];
          
          const groupBalancesData = validGroups.map(group => {
            const balance = calculateGroupBalances(group, validExpenses, validFriends, currentUser.id);
            return {
              groupId: balance.groupId,
              groupName: balance.groupName,
              balance: balance.netBalance,
              memberCount: balance.members?.length || 0
            };
          });
          
          // Calculate real friend balances
          const friendBalancesData = calculateFriendBalances(validExpenses, validFriends, validGroups, currentUser.id).map(friend => ({
            friendId: friend.friendId,
            friendName: friend.friendName,
            balance: friend.balance,
            expenseCount: friend.expenseCount || 0,
            lastTransaction: friend.lastTransaction
          }));
          
          setGroupBalances(groupBalancesData);
          setFriendBalances(friendBalancesData);
          
          // Load group member balances if groupId is provided
          if (groupId) {
            const selectedGroup = validGroups.find(g => g.id === groupId);
            if (selectedGroup) {
              const groupExpenses = validExpenses.filter(e => e.groupId === groupId && !e.isDraft);
              const groupBalanceMap: { [userId: string]: number } = {};
              
              selectedGroup.members.forEach(memberId => {
                groupBalanceMap[memberId] = 0;
              });
              
              groupExpenses.forEach(expense => {
                const { paidBy, splitBetween, amount, splitMethod, splitPercentages, splitAmounts } = expense;
                const individualAmounts: { [userId: string]: number } = {};
                
                if (splitMethod === 'percentage' && splitPercentages) {
                  splitBetween.forEach(userId => {
                    const percentage = splitPercentages[userId] || 0;
                    individualAmounts[userId] = (amount * percentage) / 100;
                  });
                } else if (splitMethod === 'custom' && splitAmounts) {
                  splitBetween.forEach(userId => {
                    individualAmounts[userId] = splitAmounts[userId] || 0;
                  });
                } else {
                  const splitAmount = amount / splitBetween.length;
                  splitBetween.forEach(userId => {
                    individualAmounts[userId] = splitAmount;
                  });
                }
                
                splitBetween.forEach(splitterId => {
                  if (splitterId !== paidBy) {
                    const owedAmount = individualAmounts[splitterId];
                    groupBalanceMap[splitterId] -= owedAmount;
                    groupBalanceMap[paidBy] += owedAmount;
                  }
                });
              });
              
              const currentUserGroupBalance = groupBalanceMap[currentUser.id] || 0;
              const memberBalances = selectedGroup.members
                .filter(memberId => memberId !== currentUser.id && groupBalanceMap[memberId] !== 0)
                .map(memberId => {
                  const memberBalance = groupBalanceMap[memberId];
                  const relevantBalance = (currentUserGroupBalance > 0 && memberBalance < 0) ? Math.abs(memberBalance) :
                                        (currentUserGroupBalance < 0 && memberBalance > 0) ? -Math.abs(memberBalance) : 0;
                  
                  const member = validFriends.find(f => f.id === memberId) || 
                                (currentUser.id === memberId ? currentUser : null) ||
                                { id: memberId, name: 'Unknown', email: '', createdAt: new Date() };
                  
                  return {
                    memberId,
                    memberName: member.name,
                    amount: relevantBalance, // Use 'amount' to match SettlementConfirmationScreen expectations
                    type: relevantBalance > 0 ? 'owes' as const : 'owed' as const
                  };
                })
                .filter(item => item.amount !== 0);
              
              setGroupMemberBalances(memberBalances);
            }
          }
        }
      } catch (error) {
        console.error('Error loading balance data:', error);
      }

      // Set initial tab based on route params
      if (groupId) {
        setActiveTab("groups");
        setSettlementTarget(groupId);
      } else if (friendId) {
        setActiveTab("friends");
        setSettlementTarget(friendId);
      }
    }
  }, [groupId, friendId, currentUser, getUserBalance, groups, expenses, friends]);

  // Subscribe to payment reminders
  useEffect(() => {
    if (!currentUser?.id) {
      return;
    }

    let unsubscribe: (() => void) | undefined;

    try {
      unsubscribe = billchopService.reminders.subscribe((items) => {
        const mapped: PaymentReminder[] = (items || []).map((item: any) => ({
          id: String(item.id ?? ""),
          amount: item.amount ?? 0,
          reminderDate: item.dueDate ?? new Date(),
          creditorId: item.creditorId,
        }));
        setActiveReminders(mapped);
      });
    } catch (error) {
      console.error('Failed to subscribe to reminders:', error);
    }

    return () => {
      if (unsubscribe) {
        unsubscribe();
      }
    };
  }, [currentUser?.id]);

  // Quick settle handler - 1-tap settlement (Innovation: Faster than Splitwise)
  const handleQuickSettle = async (targetId: string, targetName: string, amount: number, type: 'payment' | 'receipt') => {
    if (!currentUser?.id) return;

    Alert.alert(
      '⚡ Quick Settle',
      `Mark $${amount.toFixed(2)} ${type === 'payment' ? 'payment to' : 'received from'} ${targetName} as settled?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: type === 'payment' ? 'Mark as Paid' : 'Mark as Received',
          onPress: async () => {
            try {
              const fromUserId = type === 'payment' ? currentUser.id : targetId;
              const toUserId = type === 'payment' ? targetId : currentUser.id;
              
              await settleBalance(fromUserId, toUserId, amount);
              
              Alert.alert("✅ Settled!", `$${amount.toFixed(2)} marked as settled with ${targetName}`);
            } catch (error) {
              console.error('Quick settlement failed:', error);
              Alert.alert("Error", "Failed to record settlement");
            }
          }
        }
      ]
    );
  };

  // Full settlement handler (with proof)
  const handleFullSettle = (targetId: string, targetName: string, amount: number, type: 'payment' | 'receipt') => {
    navigation.navigate('SettlementConfirmation', {
      friendId: targetId,
      friendName: targetName,
      amount,
      type
    });
  };

  const handleSettle = (targetId: string, amount: number) => {
    // Derive a sensible default name and type from existing balances
    const friend = friendBalances.find((f) => f.friendId === targetId);
    const group = groupBalances.find((g) => g.groupId === targetId);

    const targetName =
      friend?.friendName ??
      group?.groupName ??
      'Friend';

    const net =
      friend?.balance ??
      group?.balance ??
      0;

    const type: 'payment' | 'receipt' = net < 0 ? 'payment' : 'receipt';

    handleFullSettle(targetId, targetName, amount, type);
    setShowSettlementModal(false);
  };

  // Show expense breakdown
  const showExpenseBreakdown = (userId: string, userName: string, balance: number) => {
    if (!currentUser?.id) return;

    try {
      const detailedBalance = getDetailedUserBalance(currentUser.id);
      const personBalance = detailedBalance?.balanceByPerson?.find((b) => b.userId === userId);

      if (personBalance) {
        setSelectedBalanceDetails({
          userId,
          userName,
          balance: Math.abs(balance),
          expenses: personBalance.sharedExpenses || [],
          type: personBalance.type,
        });
        setShowExpenseDetails(true);
      }
    } catch (error) {
      console.error('Error showing expense breakdown:', error);
      Alert.alert('Error', 'Failed to load expense details');
    }
  };

  // Send reminder handler
  const handleSendReminder = async (userId: string, amount: number, userName: string) => {
    try {
      await billchopService.reminders.sendGentle({
        userId,
        creditorId: currentUser!.id,
        creditorName: currentUser!.name || 'You',
        amount,
        currency: 'USD' // TODO: Get actual currency from settings
      });
      Alert.alert('Reminder Sent', `A gentle reminder has been sent to ${userName}.`);
    } catch (error) {
      Alert.alert('Error', 'Failed to send reminder');
    }
  };

  // Helper functions
  const getBalanceColor = (balance: number) => {
    if (balance > 0) return "#10B981"; // Green for positive
    if (balance < 0) return "#EF4444"; // Red for negative
    return "#6B7280"; // Gray for zero
  };

  const getBalanceIcon = (balance: number) => {
    if (balance > 0) return "arrow-down-circle";
    if (balance < 0) return "arrow-up-circle";
    return "checkmark-circle";
  };

  // Tab button component
  const TabButton = ({ 
    tab, 
    label, 
    count, 
    icon 
  }: { 
    tab: "overview" | "groups" | "friends"; 
    label: string; 
    count?: number;
    icon: keyof typeof Ionicons.glyphMap;
  }) => {
    const isActive = activeTab === tab;
    return (
      <Pressable
        onPress={() => setActiveTab(tab)}
        style={({ pressed }) => [
          {
            flex: 1,
            alignItems: "center",
            justifyContent: "center",
            paddingVertical: 12,
            paddingHorizontal: 8,
            borderRadius: 12,
            backgroundColor: isActive ? colors.primary : 'transparent',
            shadowColor: isActive ? colors.primary : 'transparent',
            shadowOffset: {
              width: 0,
              height: isActive ? 2 : 0,
            },
            shadowOpacity: isActive ? 0.2 : 0,
            shadowRadius: isActive ? 4 : 0,
            elevation: isActive ? 3 : 0,
            transform: [{ scale: pressed ? 0.95 : 1 }],
          }
        ]}
      >
        <View style={{ alignItems: 'center' }}>
          <Ionicons 
            name={icon} 
            size={18} 
            color={isActive ? 'white' : colors.textSecondary} 
          />
          <Text style={{
            fontSize: 12,
            fontWeight: isActive ? '700' : '600',
            color: isActive ? 'white' : colors.textSecondary,
            marginTop: 4,
            textAlign: 'center'
          }}>
            {label}
          </Text>
          {count !== undefined && count > 0 && (
            <View style={{
              position: 'absolute',
              top: -4,
              right: -4,
              width: 16,
              height: 16,
              borderRadius: 8,
              backgroundColor: isActive ? 'rgba(255,255,255,0.25)' : colors.error,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
              <Text style={{
                fontSize: 10,
                fontWeight: '700',
                color: isActive ? 'white' : 'white',
              }}>
                {count}
              </Text>
            </View>
          )}
        </View>
      </Pressable>
    );
  };

  // Expense item component
  const ExpenseItem = ({ expense }: { expense: Expense }) => (
    <View style={{
      backgroundColor: isDark ? "#374151" : "#F8FAFC",
      borderRadius: 12,
      padding: 16,
      marginBottom: 12,
      borderWidth: 1,
      borderColor: isDark ? "#4B5563" : "#E5E7EB",
    }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
        <Text style={{
          fontSize: 16,
          fontWeight: "600",
          color: isDark ? "#FFFFFF" : "#111827",
          flex: 1,
          marginRight: 8
        }}>
          {expense.title}
        </Text>
        <Text style={{
          fontSize: 16,
          fontWeight: "700",
          color: isDark ? "#9CA3AF" : "#6B7280"
        }}>
          ${expense.amount.toFixed(2)}
        </Text>
      </View>

      <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 8 }}>
        <Text style={{
          fontSize: 12,
          color: isDark ? "#9CA3AF" : "#6B7280"
        }}>
          {new Date(expense.date).toLocaleDateString()}
        </Text>
        <Text style={{
          fontSize: 12,
          color: isDark ? "#9CA3AF" : "#6B7280"
        }}>
          {expense.category}
        </Text>
      </View>

      {expense.description && (
        <Text style={{
          fontSize: 14,
          color: isDark ? "#D1D5DB" : "#6B7280",
          fontStyle: 'italic'
        }}>
          {expense.description}
        </Text>
      )}
    </View>
  );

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
          title="Settle Up"
          subtitle="Balance management"
          rightIcon="time-outline"
          onRightPress={() => navigation.navigate('SettlementHistory')}
        />

        {/* Tab Navigation */}
        <Animated.View entering={FadeInUp} style={{ marginTop: 12, marginHorizontal: 16 }}>
          <View style={{
            flexDirection: 'row',
            backgroundColor: colors.surface,
            borderRadius: 16,
            padding: 6,
            shadowColor: '#000',
            shadowOffset: {
              width: 0,
              height: 2,
            },
            shadowOpacity: 0.08,
            shadowRadius: 8,
            elevation: 3,
            borderWidth: 1,
            borderColor: colors.border + '20',
          }}>
            <TabButton 
              tab="overview" 
              label="Overview" 
              count={totalBalance ? 1 : 0}
              icon="analytics"
            />
            <TabButton 
              tab="groups" 
              label="Groups" 
              count={groupBalances.length}
              icon="people"
            />
            <TabButton 
              tab="friends" 
              label="Friends" 
              count={friendBalances.length}
              icon="person"
            />
          </View>
        </Animated.View>

        {/* Content */}
        <ScrollView 
          style={{ flex: 1 }}
          contentContainerStyle={{ 
            paddingHorizontal: 16,
            paddingTop: 24,
            paddingBottom: Math.max(140, (insets?.bottom || 0) + 120) 
          }}
          showsVerticalScrollIndicator={false}
        >
          {/* Active Reminders Section */}
          {activeReminders.length > 0 && (
            <Animated.View entering={FadeInUp} style={{ marginBottom: 16 }}>
              <Text style={{
                fontSize: 18,
                fontWeight: '700',
                color: isDark ? '#FFFFFF' : '#111827',
                marginBottom: 16
              }}>
                Payment Reminders
              </Text>
              {activeReminders.map((reminder, index) => {
                const creditor = friends.find(f => f.id === reminder.creditorId);
                return (
                  <BoldCard
                    key={`reminder-${reminder.id}-${index}`}
                    style={{ marginBottom: 12 }}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                      <View style={{ flex: 1 }}>
                        <Text style={{
                          fontSize: 16,
                          fontWeight: '600',
                          color: isDark ? '#FFFFFF' : '#111827',
                          marginBottom: 4
                        }}>
                          ${reminder.amount.toFixed(2)} to {creditor?.name || 'Unknown'}
                        </Text>
                        <Text style={{
                          fontSize: 14,
                          color: isDark ? '#9CA3AF' : '#6B7280'
                        }}>
                          Due: {reminder.reminderDate.toLocaleDateString()}
                        </Text>
                      </View>
                      <Pressable 
                        onPress={() => {
                          Alert.alert(
                            'Cancel Reminder',
                            'Are you sure you want to cancel this reminder?',
                            [
                              { text: 'No', style: 'cancel' },
                              { 
                                text: 'Yes', 
                                onPress: async () => {
                                  await billchopService.reminders.cancel(reminder.id);
                                }
                              }
                            ]
                          );
                        }}
                        style={{ 
                          padding: 8,
                          borderRadius: 16,
                          backgroundColor: colors.error + '20'
                        }}
                      >
                        <Ionicons name="close-circle" size={20} color={colors.error} />
                      </Pressable>
                    </View>
                  </BoldCard>
                );
              })}
            </Animated.View>
          )}

          {/* Overview Tab */}
          {activeTab === "overview" && totalBalance && (
            <Animated.View entering={FadeInUp}>
              {/* Tab Cards */}
              <View style={{ flexDirection: "row", gap: 12, marginBottom: 24 }}>
                {/* You're Owed Tab */}
                <Pressable
                  style={{
                    flex: 1,
                    backgroundColor: selectedOverviewTab === "owed" ? "#10B981" : colors.surface,
                    borderRadius: 16,
                    padding: 20,
                    shadowColor: selectedOverviewTab === "owed" ? '#10B981' : '#000',
                    shadowOffset: {
                      width: 0,
                      height: 4,
                    },
                    shadowOpacity: selectedOverviewTab === "owed" ? 0.3 : 0.1,
                    shadowRadius: 8,
                    elevation: selectedOverviewTab === "owed" ? 5 : 3,
                    borderWidth: selectedOverviewTab === "owed" ? 2 : 1,
                    borderColor: selectedOverviewTab === "owed" ? "#0D8B6B" : colors.border,
                  }}
                  onPress={() => setSelectedOverviewTab("owed")}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <View style={{
                      width: 40,
                      height: 40,
                      borderRadius: 20,
                      backgroundColor: selectedOverviewTab === "owed" ? "rgba(255, 255, 255, 0.2)" : "#10B981" + "20",
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginRight: 12,
                    }}>
                      <Ionicons 
                        name="arrow-down-circle" 
                        size={24} 
                        color={selectedOverviewTab === "owed" ? "white" : "#10B981"} 
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{
                        fontSize: 16,
                        fontWeight: '700',
                        color: selectedOverviewTab === "owed" ? "white" : colors.textPrimary,
                        marginBottom: 2
                      }}>
                        You're Owed
                      </Text>
                      <Text style={{
                        fontSize: 20,
                        fontWeight: '800',
                        color: selectedOverviewTab === "owed" ? "white" : "#10B981"
                      }}>
                        ${totalBalance.totalOwed.toFixed(2)}
                      </Text>
                    </View>
                  </View>
                </Pressable>

                {/* You Owe Tab */}
                <Pressable
                  style={{
                    flex: 1,
                    backgroundColor: selectedOverviewTab === "owes" ? "#EF4444" : colors.surface,
                    borderRadius: 16,
                    padding: 20,
                    shadowColor: selectedOverviewTab === "owes" ? '#EF4444' : '#000',
                    shadowOffset: {
                      width: 0,
                      height: 4,
                    },
                    shadowOpacity: selectedOverviewTab === "owes" ? 0.3 : 0.1,
                    shadowRadius: 8,
                    elevation: selectedOverviewTab === "owes" ? 5 : 3,
                    borderWidth: selectedOverviewTab === "owes" ? 2 : 1,
                    borderColor: selectedOverviewTab === "owes" ? "#DC2626" : colors.border,
                  }}
                  onPress={() => setSelectedOverviewTab("owes")}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <View style={{
                      width: 40,
                      height: 40,
                      borderRadius: 20,
                      backgroundColor: selectedOverviewTab === "owes" ? "rgba(255, 255, 255, 0.2)" : "#EF4444" + "20",
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginRight: 12,
                    }}>
                      <Ionicons 
                        name="arrow-up-circle" 
                        size={24} 
                        color={selectedOverviewTab === "owes" ? "white" : "#EF4444"} 
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{
                        fontSize: 16,
                        fontWeight: '700',
                        color: selectedOverviewTab === "owes" ? "white" : colors.textPrimary,
                        marginBottom: 2
                      }}>
                        You Owe
                      </Text>
                      <Text style={{
                        fontSize: 20,
                        fontWeight: '800',
                        color: selectedOverviewTab === "owes" ? "white" : "#EF4444"
                      }}>
                        ${totalBalance.totalOwing.toFixed(2)}
                      </Text>
                    </View>
                  </View>
                </Pressable>
              </View>

              {/* Friend List Content */}
              <View>
                {selectedOverviewTab === "owed" ? (
                  // Friends who owe you
                  <View>
                    <Text style={{
                      fontSize: 18,
                      fontWeight: '700',
                      color: colors.textPrimary,
                      marginBottom: 16
                    }}>
                      Friends Who Owe You
                    </Text>
                    {friendBalances.filter(f => f.balance > 0).length > 0 ? (
                      friendBalances
                        .filter(friend => friend.balance > 0)
                        .map((friend, index) => (
                          <View key={`owed-friend-${friend.friendId}-${index}`} style={{
                            backgroundColor: colors.card,
                            borderRadius: 12,
                            padding: 16,
                            marginBottom: 12,
                            borderWidth: 1,
                            borderColor: colors.border,
                            shadowColor: '#000',
                            shadowOffset: { width: 0, height: 2 },
                            shadowOpacity: 0.1,
                            shadowRadius: 4,
                            elevation: 3,
                          }}>
                            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                              <View style={{
                                width: 48,
                                height: 48,
                                borderRadius: 24,
                                backgroundColor: colors.success + '20',
                                alignItems: 'center',
                                justifyContent: 'center',
                                marginRight: 16,
                              }}>
                                <Text style={{ color: colors.success, fontWeight: '600', fontSize: 18 }}>
                                  {friend.friendName.charAt(0).toUpperCase()}
                                </Text>
                              </View>
                              <View style={{ flex: 1 }}>
                                <Text style={{
                                  fontSize: 16,
                                  fontWeight: '600',
                                  color: colors.textPrimary,
                                  marginBottom: 4
                                }}>
                                  {friend.friendName}
                                </Text>
                                <Text style={{
                                  fontSize: 14,
                                  color: colors.textSecondary,
                                }}>
                                  {friend.expenseCount} shared expenses
                                </Text>
                              </View>
                              <View style={{ alignItems: 'flex-end' }}>
                                <Text style={{
                                  fontSize: 18,
                                  fontWeight: '700',
                                  color: colors.success,
                                  marginBottom: 8
                                }}>
                                  ${friend.balance.toFixed(2)}
                                </Text>
                                <View style={{ flexDirection: 'row', gap: 6 }}>
                                  {/* Quick Settle - Innovation: 1-tap settlement */}
                                  <Pressable
                                    style={{
                                      backgroundColor: colors.success,
                                      paddingHorizontal: 12,
                                      paddingVertical: 6,
                                      borderRadius: 8,
                                      flexDirection: 'row',
                                      alignItems: 'center',
                                    }}
                                    onPress={() => handleQuickSettle(friend.friendId, friend.friendName, friend.balance, 'receipt')}
                                  >
                                    <Ionicons name="flash" size={14} color="white" />
                                    <Text style={{
                                      color: 'white',
                                      fontSize: 11,
                                      fontWeight: '700',
                                      marginLeft: 4
                                    }}>
                                      Quick
                                    </Text>
                                  </Pressable>
                                  {/* Full Settle - With proof option */}
                                  <Pressable
                                    style={{
                                      backgroundColor: colors.surfaceVariant,
                                      paddingHorizontal: 10,
                                      paddingVertical: 6,
                                      borderRadius: 6,
                                    }}
                                    onPress={() => handleFullSettle(friend.friendId, friend.friendName, friend.balance, 'receipt')}
                                  >
                                    <Text style={{
                                      color: colors.textPrimary,
                                      fontSize: 11,
                                      fontWeight: '600'
                                    }}>
                                      With Proof
                                    </Text>
                                  </Pressable>
                                  <Pressable
                                    style={{
                                      backgroundColor: colors.surfaceVariant,
                                      paddingHorizontal: 10,
                                      paddingVertical: 6,
                                      borderRadius: 6,
                                    }}
                                    onPress={() => showExpenseBreakdown(friend.friendId, friend.friendName, friend.balance)}
                                  >
                                    <Text style={{
                                      color: colors.textSecondary,
                                      fontSize: 11,
                                      fontWeight: '600'
                                    }}>
                                      Details
                                    </Text>
                                  </Pressable>
                                </View>
                              </View>
                            </View>
                          </View>
                        ))
                    ) : (
                      <View style={{
                        backgroundColor: colors.card,
                        borderRadius: 12,
                        padding: 24,
                        alignItems: "center",
                        borderWidth: 1,
                        borderColor: colors.border,
                        shadowColor: '#000',
                        shadowOffset: { width: 0, height: 2 },
                        shadowOpacity: 0.1,
                        shadowRadius: 4,
                        elevation: 3,
                      }}>
                        <Ionicons name="checkmark-circle-outline" size={48} color={colors.success} />
                        <Text style={{
                          fontSize: 16,
                          fontWeight: '600',
                          color: colors.textPrimary,
                          marginTop: 12,
                          marginBottom: 4
                        }}>
                          All settled up!
                        </Text>
                        <Text style={{
                          fontSize: 14,
                          color: colors.textSecondary,
                          textAlign: 'center'
                        }}>
                          No friends owe you money at the moment
                        </Text>
                      </View>
                    )}
                  </View>
                ) : (
                  // Friends you owe
                  <View>
                    <Text style={{
                      fontSize: 18,
                      fontWeight: '700',
                      color: colors.textPrimary,
                      marginBottom: 16
                    }}>
                      Friends You Owe
                    </Text>
                    {friendBalances.filter(f => f.balance < 0).length > 0 ? (
                      friendBalances
                        .filter(friend => friend.balance < 0)
                        .map((friend, index) => (
                          <View key={`owes-friend-${friend.friendId}-${index}`} style={{
                            backgroundColor: colors.card,
                            borderRadius: 12,
                            padding: 16,
                            marginBottom: 12,
                            borderWidth: 1,
                            borderColor: colors.border,
                            shadowColor: '#000',
                            shadowOffset: { width: 0, height: 2 },
                            shadowOpacity: 0.1,
                            shadowRadius: 4,
                            elevation: 3,
                          }}>
                            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                              <View style={{
                                width: 48,
                                height: 48,
                                borderRadius: 24,
                                backgroundColor: colors.error + '20',
                                alignItems: 'center',
                                justifyContent: 'center',
                                marginRight: 16,
                              }}>
                                <Text style={{ color: colors.error, fontWeight: '600', fontSize: 18 }}>
                                  {friend.friendName.charAt(0).toUpperCase()}
                                </Text>
                              </View>
                              <View style={{ flex: 1 }}>
                                <Text style={{
                                  fontSize: 16,
                                  fontWeight: '600',
                                  color: colors.textPrimary,
                                  marginBottom: 4
                                }}>
                                  {friend.friendName}
                                </Text>
                                <Text style={{
                                  fontSize: 14,
                                  color: colors.textSecondary,
                                }}>
                                  {friend.expenseCount} shared expenses
                                </Text>
                              </View>
                              <View style={{ alignItems: 'flex-end' }}>
                                <Text style={{
                                  fontSize: 18,
                                  fontWeight: '700',
                                  color: colors.error,
                                  marginBottom: 8
                                }}>
                                  ${Math.abs(friend.balance).toFixed(2)}
                                </Text>
                                <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
                                  {/* Quick Settle - Innovation: 1-tap payment */}
                                  <Pressable
                                    style={{
                                      backgroundColor: colors.error,
                                      paddingHorizontal: 12,
                                      paddingVertical: 6,
                                      borderRadius: 8,
                                      flexDirection: 'row',
                                      alignItems: 'center',
                                    }}
                                    onPress={() => handleQuickSettle(friend.friendId, friend.friendName, Math.abs(friend.balance), 'payment')}
                                  >
                                    <Ionicons name="flash" size={14} color="white" />
                                    <Text style={{
                                      color: 'white',
                                      fontSize: 11,
                                      fontWeight: '700',
                                      marginLeft: 4
                                    }}>
                                      Quick Pay
                                    </Text>
                                  </Pressable>
                                  {/* Full Settle - With proof option */}
                                  <Pressable
                                    style={{
                                      backgroundColor: colors.surfaceVariant,
                                      paddingHorizontal: 10,
                                      paddingVertical: 6,
                                      borderRadius: 6,
                                    }}
                                    onPress={() => handleFullSettle(friend.friendId, friend.friendName, Math.abs(friend.balance), 'payment')}
                                  >
                                    <Text style={{
                                      color: colors.textPrimary,
                                      fontSize: 11,
                                      fontWeight: '600'
                                    }}>
                                      With Proof
                                    </Text>
                                  </Pressable>
                                  <Pressable
                                    style={{
                                      backgroundColor: colors.warning + '20',
                                      paddingHorizontal: 10,
                                      paddingVertical: 6,
                                      borderRadius: 6,
                                      flexDirection: 'row',
                                      alignItems: 'center',
                                    }}
                                    onPress={() => handleSendReminder(friend.friendId, Math.abs(friend.balance), friend.friendName)}
                                  >
                                    <Ionicons name="notifications-outline" size={14} color={colors.warning} />
                                    <Text style={{
                                      color: colors.warning,
                                      fontSize: 11,
                                      fontWeight: '600',
                                      marginLeft: 4
                                    }}>
                                      Remind
                                    </Text>
                                  </Pressable>
                                  <Pressable
                                    style={{
                                      backgroundColor: colors.surfaceVariant,
                                      paddingHorizontal: 10,
                                      paddingVertical: 6,
                                      borderRadius: 6,
                                    }}
                                    onPress={() => showExpenseBreakdown(friend.friendId, friend.friendName, friend.balance)}
                                  >
                                    <Text style={{
                                      color: colors.textSecondary,
                                      fontSize: 11,
                                      fontWeight: '600'
                                    }}>
                                      Details
                                    </Text>
                                  </Pressable>
                                </View>
                              </View>
                            </View>
                          </View>
                        ))
                    ) : (
                      <View style={{
                        backgroundColor: colors.card,
                        borderRadius: 12,
                        padding: 24,
                        alignItems: "center",
                        borderWidth: 1,
                        borderColor: colors.border,
                        shadowColor: '#000',
                        shadowOffset: { width: 0, height: 2 },
                        shadowOpacity: 0.1,
                        shadowRadius: 4,
                        elevation: 3,
                      }}>
                        <Ionicons name="checkmark-circle-outline" size={48} color={colors.success} />
                        <Text style={{
                          fontSize: 16,
                          fontWeight: '600',
                          color: colors.textPrimary,
                          marginTop: 12,
                          marginBottom: 4
                        }}>
                          All settled up!
                        </Text>
                        <Text style={{
                          fontSize: 14,
                          color: colors.textSecondary,
                          textAlign: 'center'
                        }}>
                          You don't owe anyone money at the moment
                        </Text>
                      </View>
                    )}
                  </View>
                )}
              </View>
            </Animated.View>
          )}

          {/* Groups Tab */}
          {activeTab === "groups" && (
            <Animated.View entering={FadeInUp}>
              <Text style={{
                fontSize: 20,
                fontWeight: '700',
                color: isDark ? '#FFFFFF' : '#111827',
                marginBottom: 16
              }}>
                Group Balances
              </Text>
              {groupBalances.length > 0 ? (
                groupBalances.map((balance, index) => {
                  // Highlight the selected group (when navigated from "Settle Up Group" button)
                  const isSelected = settlementTarget === balance.groupId;
                  
                  return (
                  <View
                    key={`group-${balance.groupId}-${index}`}
                    style={{
                      backgroundColor: colors.card,
                      borderRadius: 12,
                      padding: 16,
                      marginBottom: 16,
                      borderWidth: isSelected ? 3 : 1,
                      borderColor: isSelected ? colors.primary : colors.border,
                      shadowColor: isSelected ? colors.primary : '#000',
                      shadowOffset: { width: 0, height: 2 },
                      shadowOpacity: isSelected ? 0.3 : 0.1,
                      shadowRadius: 4,
                      elevation: isSelected ? 6 : 3,
                    }}
                  >
                    <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                      <View style={{ flex: 1 }}>
                        <Text style={{
                          fontSize: 18,
                          fontWeight: "700",
                          color: colors.textPrimary,
                          marginBottom: 4
                        }}>
                          {balance.groupName}
                        </Text>
                        <Text style={{
                          fontSize: 14,
                          color: colors.textSecondary
                        }}>
                          {balance.memberCount} members
                        </Text>
                      </View>
                      <View style={{ alignItems: "flex-end" }}>
                        <Text style={{
                          fontSize: 20,
                          fontWeight: "700",
                          color: getBalanceColor(balance.balance),
                          marginBottom: 4
                        }}>
                          {balance.balance > 0 ? "+" : ""}${balance.balance.toFixed(2)}
                        </Text>
                        <Text style={{
                          fontSize: 12,
                          color: colors.textSecondary
                        }}>
                          {balance.balance > 0 ? "You're owed" : balance.balance < 0 ? "You owe" : "Settled"}
                        </Text>
                      </View>
                    </View>
                    
                    {balance.balance !== 0 && (
                      <View style={{ flexDirection: "row", gap: 8 }}>
                        <Pressable
                          style={{
                            flex: 1,
                            backgroundColor: getBalanceColor(balance.balance),
                            paddingVertical: 10,
                            paddingHorizontal: 12,
                            borderRadius: 8,
                            flexDirection: 'row',
                            alignItems: 'center',
                            justifyContent: 'center',
                            shadowColor: getBalanceColor(balance.balance),
                            shadowOffset: {
                              width: 0,
                              height: 2,
                            },
                            shadowOpacity: 0.2,
                            shadowRadius: 4,
                            elevation: 3,
                          }}
                          onPress={() => {
                            // For groups, navigate with group context and member balances
                            navigation.navigate('SettlementConfirmation', {
                              friendId: balance.groupId,
                              friendName: balance.groupName,
                              amount: Math.abs(balance.balance),
                              type: balance.balance < 0 ? 'payment' as const : 'receipt' as const,
                              groupMembers: groupMemberBalances.length > 0 ? groupMemberBalances : undefined
                            });
                          }}
                        >
                          <Ionicons name="cash-outline" size={14} color="white" />
                          <Text style={{
                            color: 'white',
                            fontWeight: '600',
                            fontSize: 12,
                            marginLeft: 4
                          }}>
                            Settle Up
                          </Text>
                        </Pressable>
                        <Pressable
                          style={{
                            backgroundColor: colors.surfaceVariant,
                            paddingVertical: 10,
                            paddingHorizontal: 10,
                            borderRadius: 8,
                            alignItems: 'center',
                            justifyContent: 'center',
                            minWidth: 40,
                          }}
                          onPress={() => showExpenseBreakdown(balance.groupId, balance.groupName, balance.balance)}
                        >
                          <Ionicons name="list-outline" size={16} color={colors.textSecondary} />
                        </Pressable>
                      </View>
                    )}
                  </View>
                  );
                })
              ) : (
                <View style={{
                  backgroundColor: colors.card,
                  borderRadius: 12,
                  padding: 24,
                  alignItems: "center",
                  borderWidth: 1,
                  borderColor: colors.border,
                  shadowColor: '#000',
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.1,
                  shadowRadius: 4,
                  elevation: 3,
                }}>
                  <Ionicons name="people-outline" size={48} color={colors.primary} />
                  <Text style={{
                    fontSize: 16,
                    fontWeight: '600',
                    color: colors.textSecondary,
                    marginTop: 12,
                    textAlign: "center"
                  }}>
                    No group balances to settle
                  </Text>
                  <Text style={{
                    fontSize: 14,
                    color: colors.textSecondary,
                    marginTop: 4,
                    textAlign: "center"
                  }}>
                    Join groups and split expenses to see balances here
                  </Text>
                </View>
              )}
            </Animated.View>
          )}

          {/* Friends Tab */}
          {activeTab === "friends" && (
            <Animated.View entering={FadeInUp}>
              <Text style={{
                fontSize: 20,
                fontWeight: '700',
                color: colors.textPrimary,
                marginBottom: 16
              }}>
                Friend Balances
              </Text>
              {friendBalances.length > 0 ? (
                friendBalances.map((balance, index) => (
                  <View
                    key={`friend-${balance.friendId}-${index}`}
                    style={{
                      backgroundColor: colors.card,
                      borderRadius: 12,
                      padding: 16,
                      marginBottom: 16,
                      borderWidth: 1,
                      borderColor: colors.border,
                      shadowColor: '#000',
                      shadowOffset: { width: 0, height: 2 },
                      shadowOpacity: 0.1,
                      shadowRadius: 4,
                      elevation: 3,
                    }}
                  >
                    <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 16 }}>
                      <View style={{
                        width: 48,
                        height: 48,
                        borderRadius: 24,
                        backgroundColor: getBalanceColor(balance.balance) + '20',
                        alignItems: "center",
                        justifyContent: "center",
                        marginRight: 16,
                      }}>
                        <Text style={{ color: getBalanceColor(balance.balance), fontWeight: "700", fontSize: 18 }}>
                          {balance.friendName.charAt(0).toUpperCase()}
                        </Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={{
                          fontSize: 18,
                          fontWeight: "700",
                          color: colors.textPrimary,
                          marginBottom: 4
                        }}>
                          {balance.friendName}
                        </Text>
                        <Text style={{
                          fontSize: 14,
                          color: colors.textSecondary
                        }}>
                          {balance.expenseCount} shared expenses
                        </Text>
                      </View>
                      <View style={{ alignItems: "flex-end" }}>
                        <Text style={{
                          fontSize: 20,
                          fontWeight: "700",
                          color: getBalanceColor(balance.balance),
                          marginBottom: 4
                        }}>
                          {balance.balance > 0 ? "+" : ""}${balance.balance.toFixed(2)}
                        </Text>
                        <Text style={{
                          fontSize: 12,
                          color: colors.textSecondary
                        }}>
                          {balance.balance > 0 ? "You're owed" : balance.balance < 0 ? "You owe" : "Settled"}
                        </Text>
                      </View>
                    </View>
                    
                    {balance.balance !== 0 && (
                      <View style={{ flexDirection: "row", gap: 8 }}>
                        <Pressable
                          style={{
                            flex: 1,
                            backgroundColor: getBalanceColor(balance.balance),
                            paddingVertical: 10,
                            paddingHorizontal: 12,
                            borderRadius: 8,
                            flexDirection: 'row',
                            alignItems: 'center',
                            justifyContent: 'center',
                            shadowColor: getBalanceColor(balance.balance),
                            shadowOffset: {
                              width: 0,
                              height: 2,
                            },
                            shadowOpacity: 0.2,
                            shadowRadius: 4,
                            elevation: 3,
                          }}
                          onPress={() => {
                            navigation.navigate('SettlementConfirmation', {
                              friendId: balance.friendId,
                              friendName: balance.friendName,
                              amount: Math.abs(balance.balance),
                              type: balance.balance < 0 ? 'payment' as const : 'receipt' as const
                            });
                          }}
                        >
                          <Ionicons name="cash-outline" size={14} color="white" />
                          <Text style={{
                            color: 'white',
                            fontWeight: '600',
                            fontSize: 12,
                            marginLeft: 4
                          }}>
                            Settle Up
                          </Text>
                        </Pressable>
                        <Pressable
                          style={{
                            backgroundColor: colors.surfaceVariant,
                            paddingVertical: 10,
                            paddingHorizontal: 10,
                            borderRadius: 8,
                            alignItems: 'center',
                            justifyContent: 'center',
                            minWidth: 40,
                          }}
                          onPress={() => showExpenseBreakdown(balance.friendId, balance.friendName, balance.balance)}
                        >
                          <Ionicons name="list-outline" size={16} color={colors.textSecondary} />
                        </Pressable>
                        {balance.balance < 0 && (
                          <Pressable
                            style={{
                              backgroundColor: colors.warning + '20',
                              paddingVertical: 10,
                              paddingHorizontal: 10,
                              borderRadius: 8,
                              alignItems: 'center',
                              justifyContent: 'center',
                              minWidth: 40,
                            }}
                            onPress={() => handleSendReminder(balance.friendId, Math.abs(balance.balance), balance.friendName)}
                          >
                            <Ionicons name="notifications-outline" size={16} color={colors.warning} />
                          </Pressable>
                        )}
                      </View>
                    )}
                  </View>
                ))
              ) : (
                <View style={{
                  backgroundColor: colors.card,
                  borderRadius: 12,
                  padding: 24,
                  alignItems: "center",
                  borderWidth: 1,
                  borderColor: colors.border,
                  shadowColor: '#000',
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.1,
                  shadowRadius: 4,
                  elevation: 3,
                }}>
                  <Ionicons name="person-outline" size={48} color={colors.primary} />
                  <Text style={{
                    fontSize: 16,
                    fontWeight: '600',
                    color: colors.textSecondary,
                    marginTop: 12,
                    textAlign: "center"
                  }}>
                    No friend balances to settle
                  </Text>
                  <Text style={{
                    fontSize: 14,
                    color: colors.textSecondary,
                    marginTop: 4,
                    textAlign: "center"
                  }}>
                    Add friends and split expenses to see balances here
                  </Text>
                </View>
              )}
            </Animated.View>
          )}
        </ScrollView>

        {/* Settlement Modal */}
        <Modal
          visible={showSettlementModal}
          transparent
          animationType="slide"
          onRequestClose={() => setShowSettlementModal(false)}
        >
          <View style={{
            flex: 1,
            backgroundColor: 'rgba(0,0,0,0.5)',
            justifyContent: 'center',
            alignItems: 'center',
            padding: 20,
          }}>
            <View style={{
              backgroundColor: colors.surface,
              borderRadius: 20,
              padding: 24,
              width: '100%',
              maxWidth: 400,
              shadowColor: '#000',
              shadowOffset: {
                width: 0,
                height: 4,
              },
              shadowOpacity: 0.25,
              shadowRadius: 12,
              elevation: 8,
            }}>
              <Text style={{
                fontSize: 20,
                fontWeight: '700',
                color: colors.textPrimary,
                marginBottom: 20,
                textAlign: 'center'
              }}>
                Record Settlement
              </Text>

              <View style={{ marginBottom: 20 }}>
                <Text style={{
                  fontSize: 14,
                  fontWeight: '600',
                  color: colors.textSecondary,
                  marginBottom: 8
                }}>
                  Amount
                </Text>
                <TextInput
                  style={{
                    backgroundColor: colors.surfaceVariant,
                    borderWidth: 1,
                    borderColor: amountError ? colors.error : colors.border,
                    borderRadius: 12,
                    paddingHorizontal: 16,
                    paddingVertical: 12,
                    fontSize: 16,
                    color: colors.textPrimary,
                  }}
                  value={settlementAmount}
                  onChangeText={(text) => {
                    setAmountError("");
                    setSettlementAmount(text);
                  }}
                  keyboardType="numeric"
                  placeholder="0.00"
                  placeholderTextColor={colors.textTertiary}
                />
                {settlementAmount && (
                  <Text style={{
                    marginTop: 6,
                    fontSize: 12,
                    color: colors.textTertiary
                  }}>
                    Suggested: ${Number(settlementAmount).toFixed(2)} (editable)
                  </Text>
                )}
                {amountError && (
                  <Text style={{
                    marginTop: 6,
                    fontSize: 12,
                    color: colors.error
                  }}>
                    {amountError}
                  </Text>
                )}
              </View>

              <View style={{ flexDirection: "row", gap: 12 }}>
                <Pressable
                  style={{
                    flex: 1,
                    paddingVertical: 14,
                    borderRadius: 12,
                    backgroundColor: colors.surfaceVariant,
                    alignItems: 'center',
                  }}
                  onPress={() => setShowSettlementModal(false)}
                >
                  <Text style={{
                    fontSize: 16,
                    fontWeight: '600',
                    color: colors.textSecondary
                  }}>
                    Cancel
                  </Text>
                </Pressable>

                <Pressable
                  style={{
                    flex: 1,
                    paddingVertical: 14,
                    borderRadius: 12,
                    backgroundColor: colors.primary,
                    alignItems: 'center',
                  }}
                  onPress={() => {
                    const amount = parseFloat(settlementAmount);
                    if (!settlementTarget) {
                      setAmountError("No target selected");
                      return;
                    }
                    if (!settlementAmount || isNaN(amount) || amount <= 0) {
                      setAmountError("Enter a valid amount greater than 0");
                      return;
                    }
                    setAmountError("");
                    handleSettle(settlementTarget, amount);
                  }}
                >
                  <Text style={{
                    fontSize: 16,
                    fontWeight: '600',
                    color: 'white'
                  }}>
                    Confirm
                  </Text>
                </Pressable>
              </View>
            </View>
          </View>
        </Modal>

        {/* Expense Details Modal */}
        <Modal
          visible={showExpenseDetails}
          transparent
          animationType="slide"
          onRequestClose={() => setShowExpenseDetails(false)}
        >
          <View style={{
            flex: 1,
            backgroundColor: 'rgba(0,0,0,0.5)',
            justifyContent: 'center',
            alignItems: 'center',
            padding: 20,
          }}>
            <View style={{
              backgroundColor: colors.surface,
              borderRadius: 20,
              padding: 24,
              width: '100%',
              maxWidth: 500,
              maxHeight: '80%',
              shadowColor: '#000',
              shadowOffset: {
                width: 0,
                height: 4,
              },
              shadowOpacity: 0.25,
              shadowRadius: 12,
              elevation: 8,
            }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
                <Text style={{
                  fontSize: 20,
                  fontWeight: '700',
                  color: colors.textPrimary
                }}>
                  Expense Breakdown
                </Text>
                <Pressable 
                  onPress={() => setShowExpenseDetails(false)}
                  style={{
                    padding: 8,
                    borderRadius: 16,
                    backgroundColor: colors.surfaceVariant
                  }}
                >
                  <Ionicons name="close" size={20} color={colors.textSecondary} />
                </Pressable>
              </View>

              {selectedBalanceDetails && (
                <View>
                  <View style={{ marginBottom: 16 }}>
                    <Text style={{
                      fontSize: 18,
                      fontWeight: '700',
                      color: colors.textPrimary,
                      marginBottom: 4
                    }}>
                      {selectedBalanceDetails.userName}
                    </Text>
                    <Text style={{
                      fontSize: 16,
                      fontWeight: '600',
                      color: selectedBalanceDetails.type === "owed" ? "#10B981" : "#EF4444",
                    }}>
                      {selectedBalanceDetails.type === "owed" ? "You are owed" : "You owe"} $
                      {selectedBalanceDetails.balance.toFixed(2)}
                    </Text>
                    <Text style={{
                      fontSize: 14,
                      color: colors.textSecondary,
                      marginTop: 4
                    }}>
                      Based on {selectedBalanceDetails.expenses.length} shared expenses
                    </Text>
                  </View>

                  <ScrollView style={{ maxHeight: 300 }} showsVerticalScrollIndicator={false}>
                    {selectedBalanceDetails.expenses.map((expense, index) => (
                      <ExpenseItem key={expense.id || index} expense={expense} />
                    ))}
                  </ScrollView>
                </View>
              )}
            </View>
          </View>
        </Modal>
      </View>
    </KeyboardAvoidingView>
  );
}