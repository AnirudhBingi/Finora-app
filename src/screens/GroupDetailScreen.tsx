import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, FlatList, Pressable, Alert } from 'react-native';
import { RouteProp, useRoute, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { RootStackParamList } from '../navigation/AppNavigator';
import { useExpenseStore } from '../state/useExpenseStore';
import { useUserStore } from '../state/useUserStore';
import { useChoreStore } from '../state/useChoreStore';
import { calculateGroupBalances, getUserName, GroupBalance } from '../utils/balanceCalculator';
import { Expense, Group, User, Chore } from '../types/index';
import { format } from 'date-fns';
import { cn } from '../utils/cn';
import GlassCard from '../components/GlassCard';
import Animated, { FadeInUp } from 'react-native-reanimated';

type GroupDetailRouteProp = RouteProp<RootStackParamList, 'GroupDetail'>;
type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

const GroupDetailScreen = () => {
  const route = useRoute<GroupDetailRouteProp>();
  const navigation = useNavigation<NavigationProp>();
  const { groupId } = route.params;
  const { groups, expenses, deleteExpense } = useExpenseStore();
  const { users, currentUser, fetchUsers, settings } = useUserStore();
  const { chores, completeChore, claimGrabTask, acceptGrabTask, rejectGrabTask } = useChoreStore();

  const [group, setGroup] = useState<Group | null>(null);
  const [groupExpenses, setGroupExpenses] = useState<Expense[]>([]);
  const [balance, setBalance] = useState<GroupBalance | null>(null);
  const [selectedTab, setSelectedTab] = useState<'overview' | 'expenses' | 'members' | 'tasks'>('overview');

  // Group tasks filtering
  const groupTasks = chores.filter(chore => chore.groupId === groupId);
  const availableGrabTasks = groupTasks.filter(chore => 
    chore.choreType === 'grab' && chore.grabStatus === 'available'
  );
  const assignedTasks = groupTasks.filter(chore => 
    chore.choreType === 'group' && chore.assignedTo
  );
  const completedTasks = groupTasks.filter(chore => chore.status === 'completed');

  const isDark = settings.theme === 'dark';

  useEffect(() => {
    const foundGroup = groups.find(g => g.id === groupId);
    setGroup(foundGroup || null);

    if (foundGroup) {
      const exps = expenses.filter(exp => exp.groupId === groupId && !exp.isDraft);
      setGroupExpenses(exps);

      if (currentUser?.id) {
        const bal = calculateGroupBalances(foundGroup, exps, users, currentUser.id);
        setBalance(bal);
      }
    }
  }, [groupId, groups, expenses, users, currentUser]);

  useEffect(() => {
    const userIds = group?.members || [];
    fetchUsers(userIds);
  }, [group]);

  const handleDeleteExpense = (expenseId: string) => {
    Alert.alert(
      'Delete Expense',
      'Are you sure you want to delete this expense?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Delete', 
          style: 'destructive',
          onPress: () => {
            deleteExpense(expenseId);
            Alert.alert('Success', 'Expense deleted successfully');
          }
        }
      ]
    );
  };

  const handleEditExpense = (expense: Expense) => {
    // Navigate to SplitBill with edit payload (existing screen supports edit via params)
    navigation.navigate('SplitBill', { editExpense: expense } as any);
  };

  // Task action handlers
  const handleCompleteChore = (choreId: string) => {
    completeChore(choreId, currentUser?.id || '');
    Alert.alert('Success', 'Task completed successfully!');
  };

  const handleClaimGrabTask = (choreId: string) => {
    claimGrabTask(choreId, currentUser?.id || '');
    Alert.alert('Success', 'Task claimed successfully!');
  };

  const handleAcceptGrabTask = (choreId: string) => {
    acceptGrabTask(choreId, currentUser?.id || '');
    Alert.alert('Success', 'Task accepted! You can now complete it.');
  };

  const handleRejectGrabTask = (choreId: string) => {
    rejectGrabTask(choreId, currentUser?.id || '');
    Alert.alert('Success', 'Task rejected and returned to available pool.');
  };

  const renderTaskCard = useCallback(({ item }: { item: Chore }) => {
    const isOverdue = item.dueDate && new Date(item.dueDate) < new Date();
    const isCurrentUserAssigned = item.assignedTo === currentUser?.id;
    const isCurrentUserClaimed = item.claimedBy === currentUser?.id;
    const isCurrentUserCreated = item.createdBy === currentUser?.id;
    
    // Determine if current user can interact with this chore
    const canComplete = item.status !== 'completed' && (
      item.choreType === 'individual' || 
      (item.choreType === 'group' && isCurrentUserAssigned) ||
      (item.choreType === 'grab' && item.grabStatus === 'accepted' && isCurrentUserClaimed)
    );
    
    const canClaim = item.choreType === 'grab' && 
      item.grabStatus === 'available' && 
      item.groupId && 
      group?.members.includes(currentUser?.id || '');
    
    const canAccept = item.choreType === 'grab' && 
      item.grabStatus === 'claimed' && 
      isCurrentUserClaimed;
    
    const canReject = item.choreType === 'grab' && 
      item.grabStatus === 'claimed' && 
      isCurrentUserClaimed;
    
    const canEdit = isCurrentUserCreated || 
      (item.choreType === 'group' && isCurrentUserAssigned) ||
      (item.choreType === 'grab' && isCurrentUserClaimed);
    
    const canDelete = isCurrentUserCreated;

    return (
      <Animated.View entering={FadeInUp}>
        <GlassCard className="mb-3">
          <View className="flex-row items-start justify-between">
            <View className="flex-1">
              {/* Header with Category and Type */}
              <View className="flex-row items-center justify-between mb-2">
                <View className="flex-row items-center">
                  <View className="bg-blue-500 rounded-lg px-2 py-1 mr-2">
                    <Text className="text-xs font-semibold text-white uppercase">
                      {item.category.replace('_', ' ')}
                    </Text>
                  </View>
                  
                  <View className={cn(
                    "rounded-lg px-2 py-1",
                    item.choreType === 'individual' ? "bg-green-500" : 
                    item.choreType === 'group' ? "bg-blue-500" : "bg-yellow-500"
                  )}>
                    <Text className="text-xs font-semibold text-white uppercase">
                      {item.choreType === 'individual' ? 'PERSONAL' : 
                       item.choreType === 'group' ? 'ASSIGNED' : 'GRAB TASK'}
                    </Text>
                  </View>
                </View>
                
                {/* Points Badge */}
                <View className="bg-yellow-500 rounded-lg px-2 py-1 items-center min-w-[40px]">
                  <Text className="text-xs font-bold text-white">
                    {item.points}
                  </Text>
                  <Text className="text-[8px] font-semibold text-white">
                    PTS
                  </Text>
                </View>
              </View>
              
              {/* Title and Description */}
              <Text className={cn(
                "font-semibold text-base mb-1",
                isDark ? "text-white" : "text-gray-900"
              )}>
                {item.title}
              </Text>
              
              {item.description && (
                <Text className={cn(
                  "text-sm opacity-70 mb-2",
                  isDark ? "text-white" : "text-gray-900"
                )}>
                  {item.description}
                </Text>
              )}
              
              {/* Status and Due Date */}
              <View className="flex-row items-center justify-between mb-2">
                <View className="flex-row items-center">
                  <View className={cn(
                    "rounded-lg px-2 py-1 flex-row items-center mr-2",
                    item.status === 'completed' ? "bg-green-500" :
                    item.status === 'in_progress' ? "bg-blue-500" :
                    item.status === 'overdue' ? "bg-red-500" : "bg-gray-500"
                  )}>
                    <Ionicons 
                      name={item.status === 'completed' ? 'checkmark-circle' : 
                            item.status === 'in_progress' ? 'play' : 
                            item.status === 'overdue' ? 'warning' : 'time'} 
                      size={12} 
                      color="white" 
                    />
                    <Text className="text-xs font-semibold text-white uppercase ml-1">
                      {item.status.replace('_', ' ')}
                    </Text>
                  </View>
                  
                  {item.priorityLevel && item.priorityLevel !== 'medium' && (
                    <View className={cn(
                      "rounded px-1.5 py-0.5",
                      item.priorityLevel === 'urgent' ? "bg-red-500" : "bg-yellow-500"
                    )}>
                      <Text className="text-[8px] font-semibold text-white uppercase">
                        {item.priorityLevel}
                      </Text>
                    </View>
                  )}
                </View>
                
                {item.dueDate && (
                  <Text className={cn(
                    "text-xs",
                    isOverdue ? "text-red-500 font-semibold" : isDark ? "text-gray-400" : "text-gray-600"
                  )}>
                    Due: {format(new Date(item.dueDate), 'MMM dd')}
                  </Text>
                )}
              </View>
              
              {/* Assignment Info */}
              {item.choreType !== 'individual' && (
                <View className="flex-row items-center mb-2">
                  <Ionicons name="people" size={14} color={isDark ? "#9CA3AF" : "#6B7280"} />
                  <Text className={cn(
                    "text-xs ml-1 opacity-70",
                    isDark ? "text-white" : "text-gray-900"
                  )}>
                    {item.choreType === 'group' ? 'Assigned to: ' : 'Posted to: '}
                    {item.choreType === 'group' ? 
                      (users.find(u => u.id === item.assignedTo)?.name || 'Unknown') :
                      (group?.name || 'Unknown Group')
                    }
                  </Text>
                </View>
              )}

              {/* Grab Task Status */}
              {item.choreType === 'grab' && (
                <View className="flex-row items-center mb-2">
                  <Ionicons 
                    name={item.grabStatus === 'available' ? 'hand-left' : 
                          item.grabStatus === 'claimed' ? 'time' : 
                          item.grabStatus === 'accepted' ? 'checkmark-circle' : 'close-circle'} 
                    size={14} 
                    color={item.grabStatus === 'available' ? '#F59E0B' : 
                           item.grabStatus === 'claimed' ? '#3B82F6' : 
                           item.grabStatus === 'accepted' ? '#10B981' : '#EF4444'} 
                  />
                  <Text className={cn(
                    "text-xs ml-1 opacity-70",
                    isDark ? "text-white" : "text-gray-900"
                  )}>
                    {item.grabStatus === 'available' ? 'Available for claiming' :
                     item.grabStatus === 'claimed' ? `Claimed by ${users.find(u => u.id === item.claimedBy)?.name || 'Unknown'}` :
                     item.grabStatus === 'accepted' ? 'Accepted and ready to complete' :
                     'Rejected'}
                  </Text>
                </View>
              )}

              {/* Action Buttons */}
              <View className="flex-row gap-2 flex-wrap">
                {/* Claim Button */}
                {canClaim && (
                  <Pressable
                    onPress={() => handleClaimGrabTask(item.id)}
                    className="bg-yellow-500 rounded-lg px-3 py-1.5 flex-row items-center flex-1 justify-center"
                  >
                    <Ionicons name="hand-left" size={14} color="white" />
                    <Text className="text-xs font-semibold text-white ml-1">
                      Claim Task
                    </Text>
                  </Pressable>
                )}

                {/* Accept Button */}
                {canAccept && (
                  <Pressable
                    onPress={() => handleAcceptGrabTask(item.id)}
                    className="bg-green-500 rounded-lg px-3 py-1.5 flex-row items-center flex-1 justify-center"
                  >
                    <Ionicons name="checkmark" size={14} color="white" />
                    <Text className="text-xs font-semibold text-white ml-1">
                      Accept
                    </Text>
                  </Pressable>
                )}

                {/* Reject Button */}
                {canReject && (
                  <Pressable
                    onPress={() => handleRejectGrabTask(item.id)}
                    className="bg-red-500 rounded-lg px-3 py-1.5 flex-row items-center"
                  >
                    <Ionicons name="close" size={14} color="white" />
                    <Text className="text-xs font-semibold text-white ml-1">
                      Reject
                    </Text>
                  </Pressable>
                )}

                {/* Complete Button */}
                {canComplete && (
                  <Pressable
                    onPress={() => handleCompleteChore(item.id)}
                    className="bg-green-500 rounded-lg px-3 py-1.5 flex-row items-center flex-1 justify-center"
                  >
                    <Ionicons name="checkmark" size={14} color="white" />
                    <Text className="text-xs font-semibold text-white ml-1">
                      Complete
                    </Text>
                  </Pressable>
                )}
              </View>
            </View>
          </View>
        </GlassCard>
      </Animated.View>
    );
  }, [currentUser, group, users, isDark, handleCompleteChore, handleClaimGrabTask, handleAcceptGrabTask, handleRejectGrabTask]);

  const renderExpenseCard = useCallback(({ item }: { item: Expense }) => {
    const payerName = getUserName(item.paidBy, users);
    const isCurrentUserPayer = currentUser?.id === item.paidBy;
    const splitAmount = item.amount / item.splitBetween.length;
    
    return (
      <Animated.View entering={FadeInUp}>
        <GlassCard className="mb-3">
          <View className="flex-row items-start justify-between">
            <View className="flex-1">
              <View className="flex-row items-center justify-between mb-1">
                <Text className={cn(
                  "font-semibold text-base",
                  isDark ? "text-white" : "text-gray-900"
                )}>
                  {item.title}
                </Text>
                {isCurrentUserPayer && (
                  <View className="px-2 py-1 bg-green-500/20 rounded-full">
                    <Text className="text-xs font-medium text-green-500">YOU PAID</Text>
                  </View>
                )}
              </View>
              
              {item.description && (
                <Text className={cn(
                  "text-sm opacity-70 mt-1",
                  isDark ? "text-white" : "text-gray-900"
                )}>
                  {item.description}
                </Text>
              )}
              
              <View className="flex-row items-center mt-2 mb-2">
                <Ionicons name="people-outline" size={14} color={isDark ? "#9CA3AF" : "#6B7280"} />
                <Text className={cn(
                  "text-xs ml-1 opacity-70",
                  isDark ? "text-white" : "text-gray-900"
                )}>
                  Split {item.splitBetween.length} ways • ${splitAmount.toFixed(2)} each
                </Text>
              </View>
              
              <View className="flex-row items-center flex-wrap mt-1">
                <View className="px-2 py-1 bg-blue-500/20 rounded-full mr-2 mb-1">
                  <Text className="text-xs font-medium text-blue-500">
                    {item.category.toUpperCase()}
                  </Text>
                </View>
                
                {!isCurrentUserPayer && (
                  <View className="px-2 py-1 bg-orange-500/20 rounded-full mb-1">
                    <Text className="text-xs font-medium text-orange-500">
                      YOU OWE ${splitAmount.toFixed(2)}
                    </Text>
                  </View>
                )}
              </View>
              
              <Text className={cn(
                "text-xs opacity-60 mt-2",
                isDark ? "text-white" : "text-gray-900"
              )}>
                Paid by {payerName} • {format(new Date(item.date), 'MMM dd, yyyy')}
              </Text>
            </View>
            
            <View className="items-end">
              <Text className={cn(
                "text-lg font-bold",
                isDark ? "text-white" : "text-gray-900"
              )}>
                ${item.amount.toFixed(2)}
              </Text>
              <Text className={cn(
                "text-xs opacity-60",
                isDark ? "text-white" : "text-gray-900"
              )}>
                {item.currency}
              </Text>
              {isCurrentUserPayer && (
                <Text className="text-xs text-green-500 font-medium mt-1">
                  +${item.amount.toFixed(2)}
                </Text>
              )}
            </View>
          </View>
          
          {/* Action Buttons */}
          <View className="flex-row justify-end mt-3 pt-3 border-t border-gray-200 dark:border-gray-700">
            <Pressable
              onPress={() => handleEditExpense(item)}
              className="flex-row items-center px-3 py-1 mr-2"
            >
              <Ionicons name="create-outline" size={16} color="#3B82F6" />
              <Text className="text-blue-500 text-sm font-medium ml-1">Edit</Text>
            </Pressable>
            <Pressable
              onPress={() => handleDeleteExpense(item.id)}
              className="flex-row items-center px-3 py-1"
            >
              <Ionicons name="trash-outline" size={16} color="#EF4444" />
              <Text className="text-red-500 text-sm font-medium ml-1">Delete</Text>
            </Pressable>
          </View>
        </GlassCard>
      </Animated.View>
    );
  }, [users, navigation, currentUser, isDark]);

  const renderMemberCard = useCallback(({ item: memberId }: { item: string }) => {
    const member = users.find(u => u.id === memberId);
    const memberBalance = balance?.detailedBalances[memberId] || 0;
    
    return (
      <Animated.View entering={FadeInUp}>
        <GlassCard className="mb-3">
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center flex-1">
              <View className={cn(
                "w-10 h-10 rounded-full items-center justify-center mr-3",
                isDark ? "bg-blue-600" : "bg-blue-500"
              )}>
                <Text className="text-white text-sm font-bold">
                  {member?.name.charAt(0).toUpperCase() || 'U'}
                </Text>
              </View>
              <View className="flex-1">
                <Text className={cn(
                  "font-semibold text-base",
                  isDark ? "text-white" : "text-gray-900"
                )}>
                  {member?.name || 'Unknown'}
                </Text>
                <Text className={cn(
                  "text-sm opacity-70",
                  isDark ? "text-white" : "text-gray-900"
                )}>
                  {member?.email || 'No email'}
                </Text>
              </View>
            </View>
            
            <View className="items-end">
              <Text className={cn(
                "text-lg font-bold",
                memberBalance >= 0 ? "text-green-500" : "text-red-500"
              )}>
                ${Math.abs(memberBalance).toFixed(2)}
              </Text>
              <Text className={cn(
                "text-xs opacity-60",
                isDark ? "text-white" : "text-gray-900"
              )}>
                {memberBalance >= 0 ? 'Owed' : 'Owes'}
              </Text>
            </View>
          </View>
        </GlassCard>
      </Animated.View>
    );
  }, [users, balance, isDark]);

  if (!group) {
    return (
      <View className={cn("flex-1 items-center justify-center", isDark ? "bg-gray-900" : "bg-gray-50")}>
        <Text className={cn("text-lg", isDark ? "text-white" : "text-gray-900")}>
          Group not found
        </Text>
      </View>
    );
  }

      return (
      <View className={cn("flex-1", isDark ? "bg-gray-900" : "bg-gray-50")}>
        {selectedTab === 'expenses' ? (
          <FlatList
            data={groupExpenses}
            renderItem={renderExpenseCard}
            keyExtractor={item => item.id}
            ListHeaderComponent={() => (
          <View className="px-4 py-6">
            {/* Header */}
            <Animated.View entering={FadeInUp} className="mb-6">
              <View className="flex-row items-center mb-4">
                <View className={cn(
                  "w-12 h-12 rounded-full items-center justify-center mr-3",
                  isDark ? "bg-green-600" : "bg-green-500"
                )}>
                  <Ionicons name="home" size={24} color="white" />
                </View>
                <View className="flex-1">
                  <Text className={cn(
                    "text-xl font-bold",
                    isDark ? "text-white" : "text-gray-900"
                  )}>
                    {group.name}
                  </Text>
                  <Text className={cn(
                    "text-sm opacity-70",
                    isDark ? "text-white" : "text-gray-900"
                  )}>
                    {group.members.length} members
                  </Text>
                </View>
              </View>
            </Animated.View>

            {/* Tab Selector */}
                            <Animated.View entering={FadeInUp.delay(100)} className="mb-6">
                  <View className="flex-row bg-gray-200/30 rounded-xl p-1">
                    {(['overview', 'expenses', 'members', 'tasks'] as const).map(tab => (
                  <Pressable
                    key={tab}
                    className={cn(
                      "flex-1 py-2 rounded-lg items-center",
                      tab === selectedTab && "bg-blue-500"
                    )}
                    onPress={() => setSelectedTab(tab)}
                  >
                    <Text className={cn(
                      "font-medium text-xs",
                      tab === selectedTab ? "text-white" : isDark ? "text-white" : "text-gray-900"
                    )}>
                      {tab.charAt(0).toUpperCase() + tab.slice(1)}
                      {tab === 'expenses' && groupExpenses.length > 0 && (
                        <Text className="text-red-400"> ({groupExpenses.length})</Text>
                      )}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </Animated.View>

                         {/* Overview Tab Content */}
             {selectedTab === 'overview' && balance && (
              <Animated.View entering={FadeInUp.delay(200)} className="mb-6">
                <GlassCard>
                  <View className="py-4">
                    <Text className={cn(
                      "text-center text-sm opacity-70 mb-4",
                      isDark ? "text-white" : "text-gray-900"
                    )}>
                      Group Balance Summary
                    </Text>
                    
                    <View className="flex-row justify-between mb-4">
                      <View className="flex-1 items-center">
                        <Text className={cn(
                          "text-xs opacity-70 mb-1",
                          isDark ? "text-white" : "text-gray-900"
                        )}>
                          You're Owed
                        </Text>
                        <Text className="text-lg font-bold text-green-500">
                          ${balance.totalOwed.toFixed(2)}
                        </Text>
                      </View>
                      
                      <View className="flex-1 items-center">
                        <Text className={cn(
                          "text-xs opacity-70 mb-1",
                          isDark ? "text-white" : "text-gray-900"
                        )}>
                          You Owe
                        </Text>
                        <Text className="text-lg font-bold text-red-500">
                          ${balance.totalOwing.toFixed(2)}
                        </Text>
                      </View>
                    </View>
                    
                    <View className="items-center pt-3 border-t border-gray-200 dark:border-gray-700">
                      <Text className={cn(
                        "text-xs opacity-70 mb-1",
                        isDark ? "text-white" : "text-gray-900"
                      )}>
                        Net Balance
                      </Text>
                      <Text className={cn(
                        "text-2xl font-bold",
                        balance.netBalance >= 0 ? "text-green-500" : "text-red-500"
                      )}>
                        ${Math.abs(balance.netBalance).toFixed(2)}
                      </Text>
                    </View>
                  </View>
                </GlassCard>
              </Animated.View>
            )}

                         {/* Section Title for Expenses/Members */}
             {selectedTab !== 'overview' && (
               <Animated.View entering={FadeInUp.delay(200)} className="mb-4">
                 <Text className={cn(
                   "text-lg font-semibold",
                   isDark ? "text-white" : "text-gray-900"
                 )}>
                   {selectedTab === 'expenses' 
                     ? `Group Expenses (${groupExpenses.length})`
                     : `Group Members (${group.members.length})`
                   }
                 </Text>
               </Animated.View>
             )}
          </View>
        )}
        ListEmptyComponent={() => (
          <View className="px-4 py-8">
            <Animated.View entering={FadeInUp.delay(300)}>
              <GlassCard>
                <View className="items-center py-8">
                  <Ionicons 
                    name={selectedTab === 'expenses' ? "receipt-outline" : "people-outline"} 
                    size={48} 
                    color="#9CA3AF" 
                  />
                  <Text className={cn(
                    "text-center mt-4 font-medium",
                    isDark ? "text-white" : "text-gray-900"
                  )}>
                    {selectedTab === 'expenses' 
                      ? 'No expenses yet'
                      : 'No members found'
                    }
                  </Text>
                  <Text className={cn(
                    "text-center mt-2 text-sm opacity-70",
                    isDark ? "text-white" : "text-gray-900"
                  )}>
                    {selectedTab === 'expenses' 
                      ? 'Start adding expenses to see them here'
                      : 'Members will appear here'
                    }
                  </Text>
                </View>
              </GlassCard>
            </Animated.View>
          </View>
        )}
                    contentContainerStyle={{ paddingBottom: 100 }}
          />
        ) : selectedTab === 'tasks' ? (
          <FlatList
            data={groupTasks}
            renderItem={renderTaskCard}
            keyExtractor={item => item.id}
            ListHeaderComponent={() => (
              <View className="px-4 py-6">
                {/* Header */}
                <Animated.View entering={FadeInUp} className="mb-6">
                  <View className="flex-row items-center mb-4">
                    <View className={cn(
                      "w-12 h-12 rounded-full items-center justify-center mr-3",
                      isDark ? "bg-green-600" : "bg-green-500"
                    )}>
                      <Ionicons name="home" size={24} color="white" />
                    </View>
                    <View className="flex-1">
                      <Text className={cn(
                        "text-xl font-bold",
                        isDark ? "text-white" : "text-gray-900"
                      )}>
                        {group.name}
                      </Text>
                      <Text className={cn(
                        "text-sm opacity-70",
                        isDark ? "text-white" : "text-gray-900"
                      )}>
                        {group.members.length} members
                      </Text>
                    </View>
                  </View>
                </Animated.View>

                {/* Tab Selector */}
                <Animated.View entering={FadeInUp.delay(100)} className="mb-6">
                  <View className="flex-row bg-gray-200/30 rounded-xl p-1">
                    {(['overview', 'expenses', 'members', 'tasks'] as const).map(tab => (
                      <Pressable
                        key={tab}
                        className={cn(
                          "flex-1 py-2 rounded-lg items-center",
                          tab === selectedTab && "bg-blue-500"
                        )}
                        onPress={() => setSelectedTab(tab)}
                      >
                        <Text className={cn(
                          "font-medium text-xs",
                          tab === selectedTab ? "text-white" : isDark ? "text-white" : "text-gray-900"
                        )}>
                          {tab.charAt(0).toUpperCase() + tab.slice(1)}
                          {tab === 'expenses' && groupExpenses.length > 0 && (
                            <Text className="text-red-400"> ({groupExpenses.length})</Text>
                          )}
                          {tab === 'tasks' && groupTasks.length > 0 && (
                            <Text className="text-red-400"> ({groupTasks.length})</Text>
                          )}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </Animated.View>

                {/* Section Title */}
                <Animated.View entering={FadeInUp.delay(200)} className="mb-4">
                  <Text className={cn(
                    "text-lg font-semibold",
                    isDark ? "text-white" : "text-gray-900"
                  )}>
                    Group Tasks ({groupTasks.length})
                  </Text>
                </Animated.View>
              </View>
            )}
            ListEmptyComponent={() => (
              <View className="px-4 py-8">
                <Animated.View entering={FadeInUp.delay(300)}>
                  <GlassCard>
                    <View className="items-center py-8">
                      <Ionicons name="checkmark-circle-outline" size={48} color="#9CA3AF" />
                      <Text className={cn(
                        "text-center mt-4 font-medium",
                        isDark ? "text-white" : "text-gray-900"
                      )}>
                        No tasks yet
                      </Text>
                      <Text className={cn(
                        "text-center mt-2 text-sm opacity-70",
                        isDark ? "text-white" : "text-gray-900"
                      )}>
                        Create tasks to see them here
                      </Text>
                    </View>
                  </GlassCard>
                </Animated.View>
              </View>
            )}
            contentContainerStyle={{ paddingBottom: 100 }}
          />
        ) : selectedTab === 'members' ? (
          <FlatList
            data={group.members}
            renderItem={renderMemberCard}
            keyExtractor={item => item}
            ListHeaderComponent={() => (
              <View className="px-4 py-6">
                {/* Header */}
                <Animated.View entering={FadeInUp} className="mb-6">
                  <View className="flex-row items-center mb-4">
                    <View className={cn(
                      "w-12 h-12 rounded-full items-center justify-center mr-3",
                      isDark ? "bg-green-600" : "bg-green-500"
                    )}>
                      <Ionicons name="home" size={24} color="white" />
                    </View>
                    <View className="flex-1">
                      <Text className={cn(
                        "text-xl font-bold",
                        isDark ? "text-white" : "text-gray-900"
                      )}>
                        {group.name}
                      </Text>
                      <Text className={cn(
                        "text-sm opacity-70",
                        isDark ? "text-white" : "text-gray-900"
                      )}>
                        {group.members.length} members
                      </Text>
                    </View>
                  </View>
                </Animated.View>

                {/* Tab Selector */}
                <Animated.View entering={FadeInUp.delay(100)} className="mb-6">
                  <View className="flex-row bg-gray-200/30 rounded-xl p-1">
                    {(['overview', 'expenses', 'members'] as const).map(tab => (
                      <Pressable
                        key={tab}
                        className={cn(
                          "flex-1 py-2 rounded-lg items-center",
                          tab === selectedTab && "bg-blue-500"
                        )}
                        onPress={() => setSelectedTab(tab)}
                      >
                        <Text className={cn(
                          "font-medium text-xs",
                          tab === selectedTab ? "text-white" : isDark ? "text-white" : "text-gray-900"
                        )}>
                          {tab.charAt(0).toUpperCase() + tab.slice(1)}
                          {tab === 'expenses' && groupExpenses.length > 0 && (
                            <Text className="text-red-400"> ({groupExpenses.length})</Text>
                          )}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </Animated.View>

                {/* Section Title */}
                <Animated.View entering={FadeInUp.delay(200)} className="mb-4">
                  <Text className={cn(
                    "text-lg font-semibold",
                    isDark ? "text-white" : "text-gray-900"
                  )}>
                    Group Members ({group.members.length})
                  </Text>
                </Animated.View>
              </View>
            )}
            ListEmptyComponent={() => (
              <View className="px-4 py-8">
                <Animated.View entering={FadeInUp.delay(300)}>
                  <GlassCard>
                    <View className="items-center py-8">
                      <Ionicons name="people-outline" size={48} color="#9CA3AF" />
                      <Text className={cn(
                        "text-center mt-4 font-medium",
                        isDark ? "text-white" : "text-gray-900"
                      )}>
                        No members found
                      </Text>
                      <Text className={cn(
                        "text-center mt-2 text-sm opacity-70",
                        isDark ? "text-white" : "text-gray-900"
                      )}>
                        Members will appear here
                      </Text>
                    </View>
                  </GlassCard>
                </Animated.View>
              </View>
            )}
            contentContainerStyle={{ paddingBottom: 100 }}
          />
        ) : (
          <View className="px-4 py-6">
            {/* Header */}
            <Animated.View entering={FadeInUp} className="mb-6">
              <View className="flex-row items-center mb-4">
                <View className={cn(
                  "w-12 h-12 rounded-full items-center justify-center mr-3",
                  isDark ? "bg-green-600" : "bg-green-500"
                )}>
                  <Ionicons name="home" size={24} color="white" />
                </View>
                <View className="flex-1">
                  <Text className={cn(
                    "text-xl font-bold",
                    isDark ? "text-white" : "text-gray-900"
                  )}>
                    {group.name}
                  </Text>
                  <Text className={cn(
                    "text-sm opacity-70",
                    isDark ? "text-white" : "text-gray-900"
                  )}>
                    {group.members.length} members
                  </Text>
                </View>
              </View>
            </Animated.View>

            {/* Tab Selector */}
            <Animated.View entering={FadeInUp.delay(100)} className="mb-6">
              <View className="flex-row bg-gray-200/30 rounded-xl p-1">
                {(['overview', 'expenses', 'members'] as const).map(tab => (
                  <Pressable
                    key={tab}
                    className={cn(
                      "flex-1 py-2 rounded-lg items-center",
                      tab === selectedTab && "bg-blue-500"
                    )}
                    onPress={() => setSelectedTab(tab)}
                  >
                    <Text className={cn(
                      "font-medium text-xs",
                      tab === selectedTab ? "text-white" : isDark ? "text-white" : "text-gray-900"
                    )}>
                      {tab.charAt(0).toUpperCase() + tab.slice(1)}
                      {tab === 'expenses' && groupExpenses.length > 0 && (
                        <Text className="text-red-400"> ({groupExpenses.length})</Text>
                      )}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </Animated.View>

            {/* Overview Tab Content */}
            {balance && (
              <Animated.View entering={FadeInUp.delay(200)} className="mb-6">
                <GlassCard>
                  <View className="py-4">
                    <Text className={cn(
                      "text-center text-sm opacity-70 mb-4",
                      isDark ? "text-white" : "text-gray-900"
                    )}>
                      Group Balance Summary
                    </Text>
                    
                    <View className="flex-row justify-between mb-4">
                      <View className="flex-1 items-center">
                        <Text className={cn(
                          "text-xs opacity-70 mb-1",
                          isDark ? "text-white" : "text-gray-900"
                        )}>
                          You're Owed
                        </Text>
                        <Text className="text-lg font-bold text-green-500">
                          ${balance.totalOwed.toFixed(2)}
                        </Text>
                      </View>
                      
                      <View className="flex-1 items-center">
                        <Text className={cn(
                          "text-xs opacity-70 mb-1",
                          isDark ? "text-white" : "text-gray-900"
                        )}>
                          You Owe
                        </Text>
                        <Text className="text-lg font-bold text-red-500">
                          ${balance.totalOwing.toFixed(2)}
                        </Text>
                      </View>
                    </View>
                    
                    <View className="items-center pt-3 border-t border-gray-200 dark:border-gray-700">
                      <Text className={cn(
                        "text-xs opacity-70 mb-1",
                        isDark ? "text-white" : "text-gray-900"
                      )}>
                        Net Balance
                      </Text>
                      <Text className={cn(
                        "text-2xl font-bold",
                        balance.netBalance >= 0 ? "text-green-500" : "text-red-500"
                      )}>
                        ${Math.abs(balance.netBalance).toFixed(2)}
                      </Text>
                    </View>
                  </View>
                </GlassCard>
              </Animated.View>
            )}
          </View>
        )}

      {/* Action Buttons */}
      <Animated.View 
        entering={FadeInUp.delay(400)}
        className="absolute bottom-6 left-4 right-4"
      >
        <View className="flex-row gap-3">
          <Pressable
            onPress={() => navigation.navigate('SplitBill', { editExpense: undefined })}
            className="flex-1 py-3 px-4 bg-green-500 rounded-xl flex-row items-center justify-center"
          >
            <Ionicons name="add-outline" size={20} color="white" style={{ marginRight: 8 }} />
            <Text className="text-white font-semibold">Add Expense</Text>
          </Pressable>
          
          <Pressable
            onPress={() => navigation.navigate('SettleUp', { groupId })}
            disabled={balance?.netBalance === 0}
            className={cn(
              "flex-1 py-3 px-4 rounded-xl flex-row items-center justify-center",
              balance?.netBalance === 0 
                ? "bg-gray-300 dark:bg-gray-600" 
                : "bg-blue-500"
            )}
          >
            <Ionicons name="card-outline" size={20} color="white" style={{ marginRight: 8 }} />
            <Text className="text-white font-semibold">Settle Up</Text>
          </Pressable>
        </View>
      </Animated.View>
    </View>
  );
};

export default GroupDetailScreen;