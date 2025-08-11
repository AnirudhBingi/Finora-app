import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, Pressable, FlatList } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import { useUserStore } from '../state/useUserStore';
import { useExpenseStore } from '../state/useExpenseStore';
import GlassCard from '../components/GlassCard';
import AnimatedButton from '../components/AnimatedButton';
import { Expense, Group } from '../types';
import { format } from 'date-fns';
import { cn } from '../utils/cn';
import { mockUsers, mockGroups, mockExpenses, mockChores, mockPersonalExpenses } from '../utils/mockData';
import TopBar from '../components/TopBar';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export default function ExpensesScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NavigationProp>();
  const { currentUser, settings, friends } = useUserStore();
  const { expenses, groups, addExpense, addGroup, getTotalOwed, getTotalOwing, getUserBalance, updateExpense, deleteExpense } = useExpenseStore();
  const [selectedTab, setSelectedTab] = useState<'balances' | 'groups' | 'friends'>('balances');
  
  const isDark = settings.theme === 'dark';
  
  const filteredExpenses = expenses.filter(e => !e.isDraft);
  const draftExpenses = expenses.filter(e => e.isDraft);
  
  // Initialize mock data if needed
  useEffect(() => {
    if (expenses.length === 0 && groups.length === 0) {
      console.log('Initializing mock data...');
      
      // Set current user if not set
      if (!currentUser) {
        useUserStore.getState().setCurrentUser(mockUsers[0]);
        
        // Add friends
        mockUsers.slice(1).forEach(user => {
          useUserStore.getState().addFriend(user);
        });
      }
      
      // Add groups first
      mockGroups.forEach(group => {
        addGroup(group);
      });
      
      // Add expenses
      mockExpenses.forEach(expense => {
        addExpense(expense);
      });
    }
  }, [expenses.length, groups.length, currentUser]);
  
  // Debug: Log the data to see what's available
  console.log('Total expenses:', expenses.length);
  console.log('Filtered expenses:', filteredExpenses.length);
  console.log('Groups:', groups.length);
  console.log('Friends:', friends.length);

  const ExpenseItem = ({ expense }: { expense: Expense }) => {
    const paidByUser = friends.find(f => f.id === expense.paidBy) || 
                      (currentUser && currentUser.id === expense.paidBy ? currentUser : null) ||
                      { id: expense.paidBy, name: 'Unknown User', email: '', createdAt: new Date() };
    const group = expense.groupId ? groups.find(g => g.id === expense.groupId) : null;
    
    // Calculate split info with proper split method handling
    const splitCount = expense.splitBetween.length;
    let perPersonAmount = expense.amount / splitCount; // Default equal split
    
    // Handle different split methods
    if (expense.splitMethod === 'custom' && expense.splitAmounts) {
      perPersonAmount = expense.splitAmounts[currentUser?.id || ''] || 0;
    } else if (expense.splitMethod === 'percentage' && expense.splitPercentages) {
      const percentage = expense.splitPercentages[currentUser?.id || ''] || 0;
      perPersonAmount = (expense.amount * percentage) / 100;
    }
    
    const isCurrentUserPayer = currentUser?.id === expense.paidBy;
    const isCurrentUserInSplit = currentUser ? expense.splitBetween.includes(currentUser.id) : false;
    
    // Determine expense source for better categorization
    const getExpenseSource = () => {
      if (expense.isRideShare) return 'Rideshare';
      if (expense.groupId) return 'Group';
      return 'Individual';
    };
    
    const expenseSource = getExpenseSource();
    
    return (
      <GlassCard className="mb-3">
        <View className="flex-row items-start justify-between">
          <View className="flex-1">
            <View className="flex-row items-center justify-between mb-1">
              <Text className={cn(
                "font-semibold text-base",
                isDark ? "text-white" : "text-gray-900"
              )}>
                {expense.title}
              </Text>
              <View className="flex-row items-center space-x-2">
                <View className={cn(
                  "px-2 py-1 rounded-full",
                  expenseSource === 'Rideshare' ? "bg-purple-500/20" :
                  expenseSource === 'Group' ? "bg-blue-500/20" : "bg-gray-500/20"
                )}>
                  <Text className={cn(
                    "text-xs font-medium",
                    expenseSource === 'Rideshare' ? "text-purple-500" :
                    expenseSource === 'Group' ? "text-blue-500" : "text-gray-500"
                  )}>
                    {expenseSource}
                  </Text>
                </View>
                {isCurrentUserPayer && (
                  <View className="px-2 py-1 bg-green-500/20 rounded-full">
                    <Text className="text-xs font-medium text-green-500">YOU PAID</Text>
                  </View>
                )}
              </View>
            </View>
            
            {expense.description && (
              <Text className={cn(
                "text-sm opacity-70 mt-1",
                isDark ? "text-white" : "text-gray-900"
              )}>
                {expense.description}
              </Text>
            )}
            
            {/* Split Information */}
            <View className="flex-row items-center mt-2 mb-2">
              <Ionicons name="people-outline" size={14} color={isDark ? "#9CA3AF" : "#6B7280"} />
              <Text className={cn(
                "text-xs ml-1 opacity-70",
                isDark ? "text-white" : "text-gray-900"
              )}>
                Split {splitCount} ways • ${perPersonAmount.toFixed(2)} each
              </Text>
            </View>
            
            <View className="flex-row items-center flex-wrap mt-1">
              <View className={cn(
                "px-2 py-1 rounded-full mr-2 mb-1",
                getCategoryColor(expense.category)
              )}>
                <Text className="text-xs font-medium text-white">
                  {expense.category.toUpperCase()}
                </Text>
              </View>
              
              {group && (
                <View className="px-2 py-1 bg-blue-500/20 rounded-full mr-2 mb-1">
                  <Text className="text-xs font-medium text-blue-500">
                    📍 {group.name}
                  </Text>
                </View>
              )}
              
              {!isCurrentUserPayer && isCurrentUserInSplit && (
                <View className="px-2 py-1 bg-orange-500/20 rounded-full mb-1">
                  <Text className="text-xs font-medium text-orange-500">
                    YOU OWE ${perPersonAmount.toFixed(2)}
                  </Text>
                </View>
              )}
            </View>
            
            <Text className={cn(
              "text-xs opacity-60 mt-2",
              isDark ? "text-white" : "text-gray-900"
            )}>
              Paid by {paidByUser?.name || 'Unknown'} • {format(new Date(expense.date), 'MMM dd, yyyy')}
            </Text>
          </View>
          
          <View className="items-end">
            <Text className={cn(
              "text-lg font-bold",
              isDark ? "text-white" : "text-gray-900"
            )}>
              ${expense.amount.toFixed(2)}
            </Text>
            <Text className={cn(
              "text-xs opacity-60",
              isDark ? "text-white" : "text-gray-900"
            )}>
              {expense.currency}
            </Text>
            {isCurrentUserPayer && !isCurrentUserInSplit && (
              <Text className="text-xs text-green-500 font-medium mt-1">
                +${expense.amount.toFixed(2)}
              </Text>
            )}
          </View>
        </View>
      </GlassCard>
    );
  };

  const GroupItem = ({ group }: { group: Group }) => {
    const groupExpenses = expenses.filter(e => e.groupId === group.id && !e.isDraft);
    const totalAmount = groupExpenses.reduce((sum, expense) => sum + expense.amount, 0);
    
    // Calculate user's share and balance for this group
    const userExpenses = groupExpenses.filter(e => e.paidBy === currentUser?.id);
    const userPaidTotal = userExpenses.reduce((sum, expense) => sum + expense.amount, 0);
    
    const userOwedExpenses = groupExpenses.filter(e => 
      currentUser && e.splitBetween.includes(currentUser.id)
    );
    const userOwesTotal = userOwedExpenses.reduce((sum, expense) => 
      sum + (expense.amount / expense.splitBetween.length), 0
    );
    
    const netBalance = userPaidTotal - userOwesTotal;
    
    return (
      <Pressable onPress={() => navigation.navigate('GroupDetail', { groupId: group.id })}>
        <GlassCard className="mb-2">
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center flex-1">
              <View className={cn(
                "w-10 h-10 rounded-lg items-center justify-center mr-3",
                isDark ? "bg-blue-600" : "bg-blue-500"
              )}>
                <Ionicons name="home" size={20} color="white" />
              </View>
              <View className="flex-1">
                <Text className={cn(
                  "font-semibold text-base",
                  isDark ? "text-white" : "text-gray-900"
                )}>
                  {group.name}
                </Text>
                <View className="flex-row items-center mt-1">
                  <Text className={cn(
                    "text-xs opacity-70 mr-3",
                    isDark ? "text-white" : "text-gray-900"
                  )}>
                    {group.members.length} members
                  </Text>
                  <Text className={cn(
                    "text-xs opacity-70",
                    isDark ? "text-white" : "text-gray-900"
                  )}>
                    {groupExpenses.length} expenses
                  </Text>
                </View>
              </View>
            </View>
            
            <View className="items-end">
              <Text className={cn(
                "text-lg font-bold",
                netBalance >= 0 ? "text-green-500" : "text-red-500"
              )}>
                ${Math.abs(netBalance).toFixed(2)}
              </Text>
              <Text className={cn(
                "text-xs opacity-60",
                isDark ? "text-white" : "text-gray-900"
              )}>
                {netBalance >= 0 ? 'Owed' : 'Owes'}
              </Text>
            </View>
          </View>
        </GlassCard>
      </Pressable>
    );
  };

  return (
    <View 
      className={cn(
        "flex-1",
        isDark ? "bg-gray-900" : "bg-gray-50"
      )}
    >
      {/* Unified TopBar */}
      <TopBar variant="screen" title="Split Bills" subtitle="AI-powered expense splitting & management" />
      <View className="px-4 pb-4">
        <View className="flex-row items-center justify-between mt-2 mb-4">
          <View className="flex-row gap-2">
            <Pressable
              onPress={() => navigation.navigate('AddFriend')}
              className={cn(
                "px-3 py-2 rounded-lg items-center justify-center",
                isDark ? "bg-blue-600" : "bg-blue-500"
              )}
            >
              <Ionicons name="person-add" size={16} color="white" style={{ marginRight: 4 }} />
              <Text className="text-white text-xs font-medium">Friends</Text>
            </Pressable>
            
            <AnimatedButton
              title="Split"
              size="sm"
              icon={<Ionicons name="add" size={16} color="white" style={{ marginRight: 4 }} />}
              onPress={() => navigation.navigate('SplitBill', { editExpense: undefined })}
            />
          </View>
        </View>

        {/* Revolutionary Features Banner */}
        <View style={{ 
          backgroundColor: isDark ? '#1F2937' : '#FFFFFF',
          borderRadius: 16,
          padding: 16,
          marginBottom: 16,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.1,
          shadowRadius: 8,
          elevation: 3
        }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
            <Text style={{
              fontSize: 16,
              fontWeight: '600',
              flex: 1,
              color: isDark ? '#FFFFFF' : '#111827'
            }}>
              🚀 Revolutionary Features
            </Text>
            <Text style={{
              fontSize: 12,
              opacity: 0.6,
              color: isDark ? '#FFFFFF' : '#111827'
            }}>
              Try our AI-powered tools
            </Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <Pressable
              onPress={() => navigation.navigate('SplitBill', { editExpense: undefined })}
              style={{
                flex: 1,
                backgroundColor: '#EF4444',
                padding: 12,
                borderRadius: 12,
                alignItems: 'center'
              }}
            >
              <Ionicons name="camera" size={20} color="white" />
              <Text style={{ color: 'white', fontWeight: '500', fontSize: 11, marginTop: 4 }}>
                📸 Smart Split
              </Text>
            </Pressable>
            
            <Pressable
              onPress={() => navigation.navigate('Analytics')}
              style={{
                flex: 1,
                backgroundColor: '#8B5CF6',
                padding: 12,
                borderRadius: 12,
                alignItems: 'center'
              }}
            >
              <Ionicons name="analytics" size={20} color="white" />
              <Text style={{ color: 'white', fontWeight: '500', fontSize: 11, marginTop: 4 }}>
                🧠 AI Analytics
              </Text>
            </Pressable>
            
            <Pressable
              onPress={() => navigation.navigate('ExpenseHistory')}
              style={{
                flex: 1,
                backgroundColor: '#6366F1',
                padding: 12,
                borderRadius: 12,
                alignItems: 'center'
              }}
            >
              <Ionicons name="library" size={20} color="white" />
              <Text style={{ color: 'white', fontWeight: '500', fontSize: 11, marginTop: 4 }}>
                📜 Smart History
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Tab Selector */}
        <View className="flex-row bg-gray-200/30 rounded-xl p-1">
          <Pressable
            className={cn(
              "flex-1 py-2 rounded-lg items-center",
              selectedTab === 'balances' && "bg-blue-500"
            )}
            onPress={() => setSelectedTab('balances')}
          >
            <Text className={cn(
              "font-medium",
              selectedTab === 'balances' ? "text-white" : isDark ? "text-white" : "text-gray-900"
            )}>
              Balances
            </Text>
          </Pressable>
          <Pressable
            className={cn(
              "flex-1 py-2 rounded-lg items-center",
              selectedTab === 'friends' && "bg-blue-500"
            )}
            onPress={() => setSelectedTab('friends')}
          >
            <Text className={cn(
              "font-medium",
              selectedTab === 'friends' ? "text-white" : isDark ? "text-white" : "text-gray-900"
            )}>
              Friends
            </Text>
          </Pressable>
          <Pressable
            className={cn(
              "flex-1 py-2 rounded-lg items-center",
              selectedTab === 'groups' && "bg-blue-500"
            )}
            onPress={() => setSelectedTab('groups')}
          >
            <Text className={cn(
              "font-medium",
              selectedTab === 'groups' ? "text-white" : isDark ? "text-white" : "text-gray-900"
            )}>
              Groups
            </Text>
          </Pressable>
        </View>
      </View>

      {/* Overall Balance Summary */}
      <View className="px-4 mb-4">
        <GlassCard>
          <View className="mb-4">
            <Text className={cn(
              "text-base font-medium",
              isDark ? "text-white" : "text-gray-900"
            )}>
              Overall Balance
            </Text>
            <View className="flex-row items-baseline mt-2">
              <Text className={cn(
                "text-sm",
                isDark ? "text-white" : "text-gray-900"
              )}>
                You {getTotalOwing(currentUser?.id || '', friends) > getTotalOwed(currentUser?.id || '', friends) ? 'owe' : 'are owed'} 
              </Text>
              <Text className={cn(
                "text-2xl font-bold ml-2",
                getTotalOwing(currentUser?.id || '', friends) > getTotalOwed(currentUser?.id || '', friends) ? "text-red-500" : "text-green-500"
              )}>
                ${Math.abs(getTotalOwed(currentUser?.id || '', friends) - getTotalOwing(currentUser?.id || '', friends)).toFixed(2)}
              </Text>
            </View>
          </View>
          
          <View className="flex-row">
            <View className="flex-1 items-center py-3 bg-green-500/10 rounded-l-xl">
              <Text className={cn(
                "text-xs opacity-70",
                isDark ? "text-white" : "text-gray-900"
              )}>
                You are owed
              </Text>
              <Text className="text-lg font-bold text-green-500">
                ${getTotalOwed(currentUser?.id || '', friends).toFixed(2)}
              </Text>
            </View>
            <View className="flex-1 items-center py-3 bg-red-500/10 rounded-r-xl">
              <Text className={cn(
                "text-xs opacity-70",
                isDark ? "text-white" : "text-gray-900"
              )}>
                You owe
              </Text>
              <Text className="text-lg font-bold text-red-500">
                ${getTotalOwing(currentUser?.id || '', friends).toFixed(2)}
              </Text>
            </View>
          </View>
        </GlassCard>
      </View>

      {/* Content */}
      <ScrollView 
        className="flex-1 px-4"
        showsVerticalScrollIndicator={false}
      >
        {/* Remove draft expenses demo - not needed for production */}

        {/* Main Content */}
        {selectedTab === 'balances' ? (
          <>
            {/* Group Balances - Splitwise Style */}
            {groups.map((group) => {
              // Calculate group-specific balances ONLY from expenses in this group
              const groupExpenses = expenses.filter(e => e.groupId === group.id && !e.isDraft);
              if (groupExpenses.length === 0) return null;
              
              // Calculate balances only from this group's expenses
              const groupBalanceMap: { [userId: string]: number } = {};
              
              // Initialize all group members
              group.members.forEach(memberId => {
                groupBalanceMap[memberId] = 0;
              });
              
              // Calculate balances from group expenses only
              groupExpenses.forEach(expense => {
                const { paidBy, splitBetween, amount, splitMethod, splitPercentages, splitAmounts } = expense;
                
                // Calculate individual amounts based on split method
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
                  // Default to equal split
                  const splitAmount = amount / splitBetween.length;
                  splitBetween.forEach(userId => {
                    individualAmounts[userId] = splitAmount;
                  });
                }
                
                // Apply the calculated amounts to group balances
                splitBetween.forEach(splitterId => {
                  if (splitterId !== paidBy) {
                    const owedAmount = individualAmounts[splitterId];
                    // Splitter owes money to payer
                    groupBalanceMap[splitterId] -= owedAmount;
                    // Payer is owed money from splitter
                    groupBalanceMap[paidBy] += owedAmount;
                  }
                });
              });
              
              // Get current user's group balance
              const currentUserGroupBalance = groupBalanceMap[currentUser?.id || ''] || 0;
              
              // Get other members with non-zero balances
              const groupMemberBalances = group.members
                .filter(memberId => memberId !== currentUser?.id && groupBalanceMap[memberId] !== 0)
                .map(memberId => {
                  const memberBalance = groupBalanceMap[memberId];
                  // If current user is owed money (positive balance) and member owes money (negative balance)
                  // OR if current user owes money (negative balance) and member is owed money (positive balance)
                  const relevantBalance = (currentUserGroupBalance > 0 && memberBalance < 0) ? Math.abs(memberBalance) :
                                        (currentUserGroupBalance < 0 && memberBalance > 0) ? -Math.abs(memberBalance) : 0;
                  
                  return {
                    memberId,
                    netBalance: relevantBalance,
                    member: friends.find(f => f.id === memberId) || { id: memberId, name: 'Unknown', email: '', createdAt: new Date() }
                  };
                })
                .filter(item => item.netBalance !== 0);
              
              if (currentUserGroupBalance === 0 && groupMemberBalances.length === 0) return null;
              
              return (
                <GlassCard key={group.id} className="mb-4">
                  <Pressable
                    onPress={() => navigation.navigate('SettleUp', { groupId: group.id })}
                    className="flex-row items-center mb-4"
                  >
                    <View className="w-12 h-12 bg-blue-500 rounded-xl items-center justify-center mr-3">
                      <Ionicons name="people" size={24} color="white" />
                    </View>
                    <View className="flex-1">
                      <Text className={cn(
                        "font-bold text-lg",
                        isDark ? "text-white" : "text-gray-900"
                      )}>
                        {group.name}
                      </Text>
                      <View className="flex-row items-center mt-1">
                        <Text className={cn(
                          "text-sm opacity-70 mr-4",
                          isDark ? "text-white" : "text-gray-900"
                        )}>
                          {currentUserGroupBalance === 0 ? 'All settled' : 
                           currentUserGroupBalance > 0 ? 'You are owed' : 'You owe'}
                        </Text>
                        <Text className={cn(
                          "font-bold text-lg",
                          currentUserGroupBalance === 0 ? "text-gray-500" :
                          currentUserGroupBalance > 0 ? "text-green-500" : "text-red-500"
                        )}>
                          ${Math.abs(currentUserGroupBalance).toFixed(2)}
                        </Text>
                      </View>
                    </View>
                    <Ionicons name="chevron-forward" size={20} color={isDark ? "#9CA3AF" : "#6B7280"} />
                  </Pressable>
                  
                  {groupMemberBalances.map(({ memberId, netBalance, member }) => (
                    <View key={memberId} className="flex-row items-center justify-between py-3 border-t border-gray-200/20">
                      <View className="flex-row items-center flex-1">
                        <View className="w-10 h-10 bg-gray-400 rounded-full items-center justify-center mr-3">
                          <Text className="text-white font-semibold">
                            {member.name.charAt(0).toUpperCase()}
                          </Text>
                        </View>
                        <View>
                          <Text className={cn(
                            "font-medium",
                            isDark ? "text-white" : "text-gray-900"
                          )}>
                            {member.name}
                          </Text>
                          <Text className={cn(
                            "text-sm",
                            netBalance > 0 ? "text-green-600" : "text-red-600"
                          )}>
                            {netBalance > 0 ? 'owes you' : 'you owe'}
                          </Text>
                        </View>
                      </View>
                      
                      <Text className={cn(
                        "font-semibold text-lg",
                        netBalance > 0 ? "text-green-500" : "text-red-500"
                      )}>
                        ${Math.abs(netBalance).toFixed(2)}
                      </Text>
                    </View>
                  ))}
                </GlassCard>
              );
            })}
            
            {groups.length === 0 && (
              <GlassCard>
                <View className="items-center py-8">
                  <Ionicons 
                    name="people-outline" 
                    size={48} 
                    color={isDark ? "#6B7280" : "#9CA3AF"} 
                  />
                  <Text className={cn(
                    "text-lg font-medium mt-4",
                    isDark ? "text-white" : "text-gray-900"
                  )}>
                    No balances yet
                  </Text>
                  <Text className={cn(
                    "text-sm opacity-70 text-center mt-2",
                    isDark ? "text-white" : "text-gray-900"
                  )}>
                    Start splitting bills to see your balances here
                  </Text>
                  <View className="flex-row space-x-2 mt-4">
                    <AnimatedButton
                      title="Add Sample Data"
                      variant="outline"
                      size="sm"
                      onPress={() => {
                        console.log('Adding sample data...');
                        mockGroups.forEach(group => {
                          console.log('Adding group:', group.name);
                          addGroup(group);
                        });
                        mockExpenses.forEach(expense => {
                          console.log('Adding expense:', expense.title);
                          addExpense(expense);
                        });
                        console.log('Sample data added!');
                      }}
                    />
                    <AnimatedButton
                      title="Split a Bill"
                      size="sm"
                      onPress={() => navigation.navigate('SplitBill', { editExpense: undefined })}
                    />
                  </View>
                </View>
              </GlassCard>
            )}
            
            {/* Individual Friend Balances */}
            <View className="mt-6">
              <Text className={cn(
                "text-lg font-semibold mb-3",
                isDark ? "text-white" : "text-gray-900"
              )}>
                Friend Balances
              </Text>
              
              {friends.length > 0 ? (
                friends.map((friend) => {
                  const userBalance = getUserBalance(currentUser?.id || '');
                  const amountOwed = userBalance?.owedBy[friend.id] || 0;
                  const amountOwing = userBalance?.owes[friend.id] || 0;
                  const netBalance = amountOwed - amountOwing;
                  
                  if (netBalance === 0) return null;
                  
                  return (
                    <GlassCard key={friend.id} className="mb-3">
                      <Pressable
                        onPress={() => navigation.navigate('SettleUp', { friendId: friend.id })}
                        className="flex-row items-center justify-between"
                      >
                        <View className="flex-row items-center flex-1">
                          <View className={cn(
                            "w-12 h-12 rounded-xl items-center justify-center mr-3",
                            isDark ? "bg-purple-600" : "bg-purple-500"
                          )}>
                            <Text className="text-white font-bold text-lg">
                              {friend.name.charAt(0).toUpperCase()}
                            </Text>
                          </View>
                          <View className="flex-1">
                            <Text className={cn(
                              "font-semibold text-base",
                              isDark ? "text-white" : "text-gray-900"
                            )}>
                              {friend.name}
                            </Text>
                            <Text className={cn(
                              "text-sm",
                              netBalance > 0 ? "text-green-600" : "text-red-600"
                            )}>
                              {netBalance > 0 ? 'owes you' : 'you owe'}
                            </Text>
                          </View>
                        </View>
                        
                        <View className="items-end">
                          <Text className={cn(
                            "text-lg font-bold",
                            netBalance > 0 ? "text-green-500" : "text-red-500"
                          )}>
                            ${Math.abs(netBalance).toFixed(2)}
                          </Text>
                          <Pressable
                            onPress={() => navigation.navigate('SettleUp', { friendId: friend.id })}
                            className={cn(
                              "px-3 py-1 rounded-full mt-1",
                              netBalance > 0 ? "bg-green-500/20" : "bg-red-500/20"
                            )}
                          >
                            <Text className={cn(
                              "text-xs font-medium",
                              netBalance > 0 ? "text-green-500" : "text-red-500"
                            )}>
                              Settle up
                            </Text>
                          </Pressable>
                        </View>
                      </Pressable>
                    </GlassCard>
                  );
                })
              ) : (
                <GlassCard>
                  <View className="items-center py-8">
                    <Ionicons 
                      name="people-outline" 
                      size={48} 
                      color={isDark ? "#6B7280" : "#9CA3AF"} 
                    />
                    <Text className={cn(
                      "text-lg font-medium mt-4",
                      isDark ? "text-white" : "text-gray-900"
                    )}>
                      No outstanding balances
                    </Text>
                    <Text className={cn(
                      "text-sm opacity-70 text-center mt-2",
                      isDark ? "text-white" : "text-gray-900"
                    )}>
                      All your expenses with friends are settled!
                    </Text>
                  </View>
                </GlassCard>
              )}
            </View>
          </>
        ) : selectedTab === 'friends' ? (
          <View>
            <Text className={cn(
              "text-lg font-semibold mb-3",
              isDark ? "text-white" : "text-gray-900"
            )}>
              My Friends
            </Text>
            {friends.length > 0 ? (
              friends.map((friend) => {
                // Get unified balance from the store
                const userBalance = getUserBalance(currentUser?.id || '');
                const friendBalance = userBalance ? 
                  (userBalance.owedBy[friend.id] || 0) - (userBalance.owes[friend.id] || 0) : 0;

                return (
                  <GlassCard key={friend.id} className="mb-2">
                    <Pressable
                      onPress={() => navigation.navigate('FriendDetail', { friendId: friend.id })}
                      className="flex-row items-center justify-between"
                    >
                      <View className="flex-row items-center flex-1">
                        <View className={cn(
                          "w-10 h-10 rounded-lg items-center justify-center mr-3",
                          isDark ? "bg-purple-600" : "bg-purple-500"
                        )}>
                          <Text className="text-white font-bold text-lg">
                            {friend.name.charAt(0).toUpperCase()}
                          </Text>
                        </View>
                        <View className="flex-1">
                          <Text className={cn(
                            "font-semibold text-base",
                            isDark ? "text-white" : "text-gray-900"
                          )}>
                            {friend.name}
                          </Text>
                          <Text className={cn(
                            "text-xs opacity-70",
                            isDark ? "text-white" : "text-gray-900"
                          )}>
                            You {friendBalance >= 0 ? 'are owed' : 'owe'} ${Math.abs(friendBalance).toFixed(2)}
                          </Text>
                        </View>
                      </View>
                      
                      <View className="items-end">
                        <Text className={cn(
                          "text-lg font-bold",
                          friendBalance >= 0 ? "text-green-500" : "text-red-500"
                        )}>
                          ${Math.abs(friendBalance).toFixed(2)}
                        </Text>
                        <Text className={cn(
                          "text-xs opacity-60",
                          isDark ? "text-white" : "text-gray-900"
                        )}>
                          {friendBalance >= 0 ? 'Owed' : 'Owes'}
                        </Text>
                      </View>
                    </Pressable>
                  </GlassCard>
                );
              })
            ) : (
              <GlassCard>
                <View className="items-center py-8">
                  <Ionicons 
                    name="person-add-outline" 
                    size={48} 
                    color={isDark ? "#6B7280" : "#9CA3AF"} 
                  />
                  <Text className={cn(
                    "text-lg font-medium mt-4",
                    isDark ? "text-white" : "text-gray-900"
                  )}>
                    No friends yet
                  </Text>
                  <Text className={cn(
                    "text-sm opacity-70 text-center mt-2",
                    isDark ? "text-white" : "text-gray-900"
                  )}>
                    Add friends to split expenses with them
                  </Text>
                  <AnimatedButton
                    title="Add Friend"
                    className="mt-4"
                    onPress={() => navigation.navigate('AddFriend')}
                  />
                </View>
              </GlassCard>
            )}
          </View>
        ) : (
          <View>
            <Text className={cn(
              "text-lg font-semibold mb-3",
              isDark ? "text-white" : "text-gray-900"
            )}>
              My Roommate Groups
            </Text>
            {groups.length > 0 ? (
              groups.map((group) => (
                <GroupItem key={group.id} group={group} />
              ))
            ) : (
              <GlassCard>
                <View className="items-center py-8">
                  <Ionicons 
                    name="people-outline" 
                    size={48} 
                    color={isDark ? "#6B7280" : "#9CA3AF"} 
                  />
                  <Text className={cn(
                    "text-lg font-medium mt-4",
                    isDark ? "text-white" : "text-gray-900"
                  )}>
                    No groups yet
                  </Text>
                  <Text className={cn(
                    "text-sm opacity-70 text-center mt-2",
                    isDark ? "text-white" : "text-gray-900"
                  )}>
                    Create a group to split expenses with roommates or friends
                  </Text>
                  <AnimatedButton
                    title="Create Group"
                    className="mt-4"
                    onPress={() => navigation.navigate('CreateGroup')}
                  />
                </View>
              </GlassCard>
            )}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function getCategoryColor(category: string): string {
  const colors: { [key: string]: string } = {
    food: 'bg-orange-500',
    transportation: 'bg-blue-500',
    utilities: 'bg-yellow-500',
    entertainment: 'bg-purple-500',
    shopping: 'bg-pink-500',
    healthcare: 'bg-red-500',
    education: 'bg-indigo-500',
    rent: 'bg-green-500',
    groceries: 'bg-teal-500',
    other: 'bg-gray-500',
  };
  return colors[category] || 'bg-gray-500';
}