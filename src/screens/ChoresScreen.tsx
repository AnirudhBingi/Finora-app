import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, Pressable, Alert, TextInput, Image, Modal, Animated as RNAnimated } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import { useUserStore } from '../state/useUserStore';
import { useChoreStore } from '../state/useChoreStore';
import { useExpenseStore } from '../state/useExpenseStore';
import { Chore } from '../types';
import { format, differenceInHours, differenceInDays, isToday, isTomorrow, isYesterday } from 'date-fns';
import { cn } from '../utils/cn';
import Animated, { FadeInUp, FadeInRight, SlideInRight, SlideOutLeft } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import AddChoreModal from './AddChoreModal';
import { ScreenTopBar } from '../components/TopBar';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export default function ChoresScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NavigationProp>();
  const { currentUser, settings, friends, loadFriendsFromFirebase } = useUserStore();
  const { chores, completeChore, updateChore, deleteChore, claimGrabTask, acceptGrabTask, rejectGrabTask } = useChoreStore();
  const { groups } = useExpenseStore();
  
  // Enhanced state management
  const [selectedFilter, setSelectedFilter] = useState<'all' | 'pending' | 'in_progress' | 'completed' | 'overdue'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [showCompleted, setShowCompleted] = useState(false);
  const [showChoreDetails, setShowChoreDetails] = useState<string | null>(null);
  const [showProgressModal, setShowProgressModal] = useState(false);
  const [selectedChoreForProgress, setSelectedChoreForProgress] = useState<Chore | null>(null);
  const [progressValue, setProgressValue] = useState(0);
  const [showQuickActions, setShowQuickActions] = useState<string | null>(null);
  const [showStatusDropdown, setShowStatusDropdown] = useState(false);
  const [showCategoryDropdown, setShowCategoryDropdown] = useState(false);
  const [showAddChoreModal, setShowAddChoreModal] = useState(false);
  
  const isDark = settings.theme === 'dark';

  // Ensure friends are loaded from Firebase
  useEffect(() => {
    if (currentUser && friends.length === 0) {
      loadFriendsFromFirebase();
    }
  }, [currentUser, friends.length, loadFriendsFromFirebase]);

  // Enhanced Analytics with better calculations - Unified task view
  const allMyTasks = chores.filter(chore => 
    chore.assignedTo === currentUser?.id || 
    chore.createdBy === currentUser?.id ||
    (chore.groupId && groups.find(g => g.id === chore.groupId)?.members.includes(currentUser?.id || ''))
  );
  
  // Enhanced filtering with better search
  const getFilteredChores = (choreList: Chore[]) => {
    return choreList.filter(chore => {
      const matchesStatus = selectedFilter === 'all' || chore.status === selectedFilter;
      const matchesCategory = selectedCategory === 'all' || chore.category === selectedCategory;
      const matchesSearch = searchQuery === '' || 
        chore.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        chore.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        chore.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (chore.tags && chore.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase())));
      const matchesCompletion = showCompleted ? true : chore.status !== 'completed';
      
      return matchesStatus && matchesCategory && matchesSearch && matchesCompletion;
    });
  };

  const filteredTasks = getFilteredChores(allMyTasks);

  // Enhanced Analytics with detailed breakdown
  const totalPoints = chores.reduce((sum, chore) => sum + chore.points, 0);
  const completedPoints = chores.filter(chore => chore.status === 'completed').reduce((sum, chore) => sum + chore.points, 0);
  const completionRate = totalPoints > 0 ? Math.round((completedPoints / totalPoints) * 100) : 0;
  
  // Enhanced leaderboard with better calculations
  const userStats = friends.map(friend => {
    const userChores = chores.filter(chore => chore.assignedTo === friend.id);
    const completedChores = userChores.filter(chore => chore.status === 'completed');
    const totalPoints = completedChores.reduce((sum, chore) => sum + chore.points, 0);
    
    return {
      id: friend.id,
      name: friend.name,
      totalPoints,
      completedChores: completedChores.length,
      totalChores: userChores.length,
      completionRate: userChores.length > 0 ? Math.round((completedChores.length / userChores.length) * 100) : 0,
      averagePoints: completedChores.length > 0 ? Math.round(totalPoints / completedChores.length) : 0
    };
  }).sort((a, b) => b.totalPoints - a.totalPoints);

  // Enhanced current user stats
  const currentUserStats = {
    totalPoints: chores.filter(chore => chore.assignedTo === currentUser?.id && chore.status === 'completed').reduce((sum, chore) => sum + chore.points, 0),
    completedChores: chores.filter(chore => chore.assignedTo === currentUser?.id && chore.status === 'completed').length,
    totalChores: chores.filter(chore => chore.assignedTo === currentUser?.id).length,
    rank: userStats.findIndex(user => user.id === currentUser?.id) + 1,
    averagePoints: chores.filter(chore => chore.assignedTo === currentUser?.id && chore.status === 'completed').length > 0 
      ? Math.round(chores.filter(chore => chore.assignedTo === currentUser?.id && chore.status === 'completed').reduce((sum, chore) => sum + chore.points, 0) / chores.filter(chore => chore.assignedTo === currentUser?.id && chore.status === 'completed').length)
      : 0
  };

  // Get unique categories for filter
  const categories = [...new Set(chores.map(chore => chore.category))];

  // Enhanced category icons with better mapping
  const getCategoryIcon = (category: string) => {
    const icons: Record<string, string> = {
      cleaning: 'sparkles',
      shopping: 'bag',
      maintenance: 'hammer',
      organization: 'file-tray-stacked',
      outdoor: 'leaf',
      kitchen: 'restaurant',
      bathroom: 'water',
      living_room: 'tv',
      bedroom: 'bed',
      general_cleaning: 'sparkles',
      laundry: 'shirt',
      other: 'list',
      // Add more mappings for new categories
      mopping: 'water',
      dusting: 'sparkles',
      dishes: 'water',
      cooking: 'restaurant',
      pet_care: 'paw',
      gardening: 'leaf',
      trash: 'trash',
      grocery: 'basket'
    };
    return icons[category] || 'list';
  };

  // Enhanced status colors with better visual feedback
  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      pending: '#F59E0B',
      in_progress: '#3B82F6',
      completed: '#10B981',
      overdue: '#EF4444'
    };
    return colors[status] || '#6B7280';
  };

  // Enhanced status icons
  const getStatusIcon = (status: string) => {
    const icons: Record<string, string> = {
      pending: 'time',
      in_progress: 'play',
      completed: 'checkmark-circle',
      overdue: 'warning'
    };
    return icons[status] || 'help-circle';
  };

  // Enhanced chore completion with better feedback
  const handleCompleteChore = (choreId: string) => {
    const chore = chores.find(c => c.id === choreId);
    if (!chore) return;

    Alert.alert(
      'Complete Task',
      `Are you sure you want to mark "${chore.title}" as completed?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Complete',
          style: 'default',
          onPress: async () => {
            try {
              await completeChore(choreId, currentUser?.id || '');
              
              // Enhanced success feedback
              const pointsEarned = chore.points;
              const totalPoints = currentUserStats.totalPoints + pointsEarned;
              
              Alert.alert(
                '🎉 Task Completed!',
                `Great job! You earned ${pointsEarned} points.\n\nTotal points: ${totalPoints}`,
                [{ text: 'Awesome!' }]
              );
            } catch (error) {
              console.error('Failed to complete task:', error);
              Alert.alert(
                'Complete Failed', 
                'Unable to complete this task. Please try again.',
                [{ text: 'OK' }]
              );
            }
          }
        }
      ]
    );
  };

  // Enhanced edit chore functionality
  const handleEditChore = (chore: Chore) => {
    navigation.navigate('EditChore', { choreId: chore.id });
  };

  // Enhanced delete chore with better confirmation
  const handleDeleteChore = (choreId: string, choreTitle: string) => {
    Alert.alert(
      'Delete Task',
      `Are you sure you want to delete "${choreTitle}"? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            deleteChore(choreId);
            Alert.alert('Task Deleted', 'The task has been successfully deleted.');
          }
        }
      ]
    );
  };

  // Enhanced reassign chore functionality
  const handleReassignChore = (choreId: string, currentAssignee: string) => {
    const chore = chores.find(c => c.id === choreId);
    if (!chore) return;

    const availableMembers = friends.filter(friend => friend.id !== currentAssignee);
    
    if (availableMembers.length === 0) {
      Alert.alert('No Available Members', 'There are no other members available to reassign this task to.');
      return;
    }

          Alert.alert(
        'Reassign Task',
        'Select a new assignee:',
        [
          ...availableMembers.map(member => ({
            text: member.name,
            onPress: () => {
              updateChore(choreId, { assignedTo: member.id });
              Alert.alert('Task Reassigned', `"${chore.title}" has been reassigned to ${member.name}.`);
            }
          })),
          { text: 'Cancel', style: 'cancel' }
        ]
      );
  };

  // Enhanced grab task claiming
  const handleClaimGrabTask = (choreId: string) => {
    const chore = chores.find(c => c.id === choreId);
    if (!chore) return;

    Alert.alert(
      'Claim Task',
      `Are you sure you want to claim "${chore.title}"?\n\nPoints: ${chore.points}\nCategory: ${chore.category}`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Claim',
          onPress: async () => {
            try {
              await claimGrabTask(choreId, currentUser?.id || '');
              Alert.alert('Task Claimed!', `You've successfully claimed "${chore.title}". You can now start working on it.`);
            } catch (error) {
              console.error('Failed to claim task:', error);
              Alert.alert(
                'Claim Failed', 
                'Unable to claim this task. Please try again or contact support if the issue persists.',
                [{ text: 'OK' }]
              );
            }
          }
        }
      ]
    );
  };

  // Enhanced grab task acceptance
  const handleAcceptGrabTask = (choreId: string) => {
    const chore = chores.find(c => c.id === choreId);
    if (!chore) return;

    Alert.alert(
      'Accept Task',
      `Are you ready to accept "${chore.title}"?\n\nThis will mark the task as ready to complete.`,
      [
        { text: 'Not Yet', style: 'cancel' },
        {
          text: 'Accept',
          onPress: async () => {
            try {
              await acceptGrabTask(choreId, currentUser?.id || '');
              Alert.alert('Task Accepted!', `"${chore.title}" is now ready for completion.`);
            } catch (error) {
              console.error('Failed to accept task:', error);
              Alert.alert(
                'Accept Failed', 
                'Unable to accept this task. Please try again.',
                [{ text: 'OK' }]
              );
            }
          }
        }
      ]
    );
  };

  // Enhanced grab task rejection
  const handleRejectGrabTask = (choreId: string) => {
    const chore = chores.find(c => c.id === choreId);
    if (!chore) return;

    Alert.alert(
      'Reject Task',
      `Are you sure you want to reject "${chore.title}"?\n\nThis will make the task available for others to claim.`,
      [
        { text: 'Keep It', style: 'cancel' },
        {
          text: 'Reject',
          style: 'destructive',
          onPress: async () => {
            try {
              await rejectGrabTask(choreId, currentUser?.id || '');
              Alert.alert('Task Rejected', `"${chore.title}" has been rejected and is now available for others.`);
            } catch (error) {
              console.error('Failed to reject task:', error);
              Alert.alert(
                'Reject Failed', 
                'Unable to reject this task. Please try again.',
                [{ text: 'OK' }]
              );
            }
          }
        }
      ]
    );
  };

  // Enhanced progress tracking
  const handleStartProgress = (chore: Chore) => {
    setSelectedChoreForProgress(chore);
    setProgressValue(0);
    setShowProgressModal(true);
  };

  const handleUpdateProgress = (value: number) => {
    setProgressValue(value);
  };

  const handleSaveProgress = () => {
    if (!selectedChoreForProgress) return;

    const progressPercentage = Math.round((progressValue / 100) * 100);
    
    if (progressPercentage >= 100) {
      // Complete the task
      completeChore(selectedChoreForProgress.id, currentUser?.id || '');
      Alert.alert('🎉 Task Completed!', `Great job! You've completed "${selectedChoreForProgress.title}".`);
    } else {
      // Update progress
      updateChore(selectedChoreForProgress.id, { 
        status: 'in_progress',
        actualDuration: progressPercentage // Store progress as duration for now
      });
      Alert.alert('Progress Saved', `You've made ${progressPercentage}% progress on "${selectedChoreForProgress.title}".`);
    }
    
    setShowProgressModal(false);
    setSelectedChoreForProgress(null);
  };

  // Enhanced date formatting
  const formatDueDate = (date: Date) => {
    if (isToday(date)) return 'Today';
    if (isTomorrow(date)) return 'Tomorrow';
    if (isYesterday(date)) return 'Yesterday';
    
    const daysDiff = differenceInDays(date, new Date());
    if (daysDiff < 0) return `${Math.abs(daysDiff)} days overdue`;
    if (daysDiff <= 7) return `Due in ${daysDiff} days`;
    
    return format(date, 'MMM dd');
  };

  // Enhanced chore card with better content display
  const renderChoreCard = (chore: Chore, index: number) => {
    const isOverdue = chore.dueDate && new Date(chore.dueDate) < new Date();
    const isCurrentUserAssigned = chore.assignedTo === currentUser?.id;
    const isCurrentUserClaimed = chore.claimedBy === currentUser?.id;
    const isCurrentUserCreated = chore.createdBy === currentUser?.id;
    const isGrabTask = chore.choreType === 'grab';
    

    
    // Enhanced permission checks for different task types
    const canComplete = chore.status !== 'completed' && (
      (chore.choreType === 'individual' && isCurrentUserAssigned) || 
      (chore.choreType === 'group' && isCurrentUserAssigned) ||
      (isGrabTask && chore.grabStatus === 'accepted' && chore.assignedTo === currentUser?.id)
    );
    
    // Grab task specific permissions
    const canClaim = isGrabTask && 
      (!chore.grabStatus || chore.grabStatus === 'available') && 
      chore.groupId && 
      groups.find(g => g.id === chore.groupId)?.members.includes(currentUser?.id || '') &&
      !isCurrentUserClaimed; // Can't claim if already claimed by current user
    
    const canAccept = isGrabTask && 
      chore.grabStatus === 'claimed' && 
      isCurrentUserClaimed;
    
    const canReject = isGrabTask && 
      chore.grabStatus === 'claimed' && 
      isCurrentUserClaimed;
    
    // Edit permissions - only creator or assigned person can edit
    const canEdit = isCurrentUserCreated || 
      (chore.choreType === 'group' && isCurrentUserAssigned) ||
      (isGrabTask && isCurrentUserClaimed);
    
    // Delete permissions - only creator can delete
    const canDelete = isCurrentUserCreated;

    return (
      <Animated.View 
        key={chore.id}
        entering={FadeInUp.delay(index * 50)}
        style={{
          backgroundColor: isDark ? '#374151' : '#FFFFFF',
          borderRadius: 16,
          padding: 16,
          marginBottom: 12,
          borderWidth: 2,
          borderColor: isGrabTask ? '#F59E0B' : (isDark ? '#4B5563' : '#E5E7EB'),
          shadowColor: isDark ? '#000' : '#000',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: isDark ? 0.3 : 0.1,
          shadowRadius: 8,
          elevation: 3,
        }}
      >
        {/* Enhanced Header with Category and Type Badge */}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
          <View style={{ flex: 1 }}>
            {/* Enhanced Category and Type with icons */}
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
              <View style={{
                backgroundColor: '#3B82F6',
                borderRadius: 8,
                paddingHorizontal: 8,
                paddingVertical: 4,
                marginRight: 8,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 4,
              }}>
                <Ionicons name={getCategoryIcon(chore.category) as any} size={10} color="white" />
                <Text style={{
                  fontSize: 10,
                  fontWeight: '600',
                  color: 'white',
                  textTransform: 'uppercase',
                }}>
                  {chore.category.replace('_', ' ')}
                </Text>
              </View>
              
              {/* Enhanced Chore Type Badge - Only show for non-grab tasks */}
              {!isGrabTask && (
                <View style={{
                  backgroundColor: chore.choreType === 'individual' ? '#10B981' : '#3B82F6',
                  borderRadius: 8,
                  paddingHorizontal: 8,
                  paddingVertical: 4,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 4,
                }}>
                  <Ionicons 
                    name={chore.choreType === 'individual' ? 'person' : 'people'} 
                    size={10} 
                    color="white" 
                  />
                  <Text style={{
                    fontSize: 10,
                    fontWeight: '600',
                    color: 'white',
                    textTransform: 'uppercase',
                  }}>
                    {chore.choreType === 'individual' ? 'PERSONAL' : 'ASSIGNED'}
                  </Text>
                </View>
              )}
            </View>
            
            {/* Enhanced Title and Description */}
            <Text style={{
              fontSize: 16,
              fontWeight: '600',
              color: isDark ? '#FFFFFF' : '#111827',
              marginBottom: 4,
            }}>
              {chore.title}
            </Text>
            
            {chore.description && (
              <Text style={{
                fontSize: 14,
                color: isDark ? '#9CA3AF' : '#6B7280',
                marginBottom: 8,
                lineHeight: 20,
              }}>
                {chore.description}
              </Text>
            )}

            {/* Enhanced Tags Display */}
            {chore.tags && chore.tags.length > 0 && (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginBottom: 8 }}>
                {chore.tags.slice(0, 3).map((tag, tagIndex) => (
                  <View key={tagIndex} style={{
                    backgroundColor: isDark ? '#4B5563' : '#F3F4F6',
                    borderRadius: 6,
                    paddingHorizontal: 6,
                    paddingVertical: 2,
                  }}>
                    <Text style={{
                      fontSize: 10,
                      color: isDark ? '#D1D5DB' : '#6B7280',
                    }}>
                      #{tag}
                    </Text>
                  </View>
                ))}
                {chore.tags.length > 3 && (
                  <Text style={{
                    fontSize: 10,
                    color: isDark ? '#9CA3AF' : '#6B7280',
                  }}>
                    +{chore.tags.length - 3} more
                  </Text>
                )}
              </View>
            )}
          </View>
          
          {/* Enhanced Points Badge */}
          <View style={{
            backgroundColor: '#F59E0B',
            borderRadius: 12,
            paddingHorizontal: 8,
            paddingVertical: 4,
            alignItems: 'center',
            minWidth: 40,
          }}>
            <Text style={{
              fontSize: 12,
              fontWeight: '700',
              color: 'white'
            }}>
              {chore.points}
            </Text>
            <Text style={{
              fontSize: 8,
              fontWeight: '600',
              color: 'white',
            }}>
              PTS
            </Text>
          </View>
        </View>

        {/* Enhanced Status and Due Date */}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={{
              backgroundColor: getStatusColor(chore.status),
              borderRadius: 12,
              paddingHorizontal: 8,
              paddingVertical: 4,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 4,
            }}>
              <Ionicons 
                name={getStatusIcon(chore.status) as any} 
                size={12} 
                color="white" 
              />
              <Text style={{
                fontSize: 10,
                fontWeight: '600',
                color: 'white',
                textTransform: 'uppercase',
              }}>
                {chore.status.replace('_', ' ')}
              </Text>
            </View>
            
            {/* Enhanced Priority Display */}
            {chore.priorityLevel && chore.priorityLevel !== 'medium' && (
              <View style={{
                backgroundColor: chore.priorityLevel === 'urgent' ? '#EF4444' : 
                              chore.priorityLevel === 'high' ? '#F59E0B' : '#10B981',
                borderRadius: 8,
                paddingHorizontal: 6,
                paddingVertical: 2,
                marginLeft: 6,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 2,
              }}>
                <Ionicons 
                  name={chore.priorityLevel === 'urgent' ? 'warning' : 
                        chore.priorityLevel === 'high' ? 'arrow-up' : 'arrow-down'} 
                  size={8} 
                  color="white" 
                />
                <Text style={{
                  fontSize: 8,
                  fontWeight: '600',
                  color: 'white',
                  textTransform: 'uppercase',
                }}>
                  {chore.priorityLevel}
                </Text>
              </View>
            )}
          </View>
          
          {/* Enhanced Due Date Display */}
          {chore.dueDate && (
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={{
                fontSize: 12,
                color: isOverdue ? '#EF4444' : (isDark ? '#9CA3AF' : '#6B7280'),
                fontWeight: isOverdue ? '600' : '400',
              }}>
                {formatDueDate(new Date(chore.dueDate))}
              </Text>
              {isOverdue && (
                <Text style={{
                  fontSize: 10,
                  color: '#EF4444',
                  fontWeight: '600',
                }}>
                  OVERDUE
                </Text>
              )}
            </View>
          )}
        </View>

        {/* Enhanced Assignment Info - Only for non-grab tasks */}
        {!isGrabTask && chore.choreType !== 'individual' && (
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
            <Ionicons name="people" size={14} color={isDark ? '#9CA3AF' : '#6B7280'} style={{ marginRight: 6 }} />
            <Text style={{
              fontSize: 12,
              color: isDark ? '#9CA3AF' : '#6B7280',
            }}>
              Assigned to: {friends.find(f => f.id === chore.assignedTo)?.name || 'Unknown'}
            </Text>
          </View>
        )}

        {/* Enhanced Grab Task Status - Only for grab tasks */}
        {isGrabTask && (
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
            <Ionicons 
              name={!chore.grabStatus || chore.grabStatus === 'available' ? 'hand-left' : 
                    chore.grabStatus === 'claimed' ? 'time' : 
                    chore.grabStatus === 'accepted' ? 'checkmark-circle' : 'close-circle'} 
              size={14} 
              color={!chore.grabStatus || chore.grabStatus === 'available' ? '#F59E0B' : 
                     chore.grabStatus === 'claimed' ? '#3B82F6' : 
                     chore.grabStatus === 'accepted' ? '#10B981' : '#EF4444'} 
              style={{ marginRight: 6 }} 
            />
            <Text style={{
              fontSize: 12,
              color: isDark ? '#9CA3AF' : '#6B7280',
            }}>
              {!chore.grabStatus || chore.grabStatus === 'available' ? 'Available for claiming' :
               chore.grabStatus === 'claimed' ? `Claimed by ${friends.find(f => f.id === chore.claimedBy)?.name || 'Unknown'}` :
               chore.grabStatus === 'accepted' ? 'Accepted and ready to complete' :
               'Rejected'}
            </Text>
          </View>
        )}

        {/* Enhanced Duration Display */}
        {(chore.estimatedDuration || chore.actualDuration) && (
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
            <Ionicons name="time" size={14} color={isDark ? '#9CA3AF' : '#6B7280'} style={{ marginRight: 6 }} />
            <Text style={{
              fontSize: 12,
              color: isDark ? '#9CA3AF' : '#6B7280',
            }}>
              {chore.actualDuration ? 
                `Completed in ${chore.actualDuration} min` : 
                `Estimated: ${chore.estimatedDuration} min`
              }
            </Text>
          </View>
        )}

        {/* Enhanced Action Buttons - Different for grab tasks vs regular tasks */}
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          {/* GRAB TASK SPECIFIC BUTTONS */}
          {isGrabTask && (
            <>
              {/* Claim Button - Only for available grab tasks */}
              {canClaim && (
                <Pressable
                  onPress={() => handleClaimGrabTask(chore.id)}
                  style={{
                    backgroundColor: '#F59E0B',
                    borderRadius: 8,
                    paddingHorizontal: 16,
                    paddingVertical: 8,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 6,
                    flex: 1,
                    justifyContent: 'center',
                  }}
                >
                  <Ionicons name="hand-left" size={16} color="white" />
                  <Text style={{
                    fontSize: 14,
                    fontWeight: '600',
                    color: 'white',
                  }}>
                    Grab This Task
                  </Text>
                </Pressable>
              )}

              {/* Accept/Reject Buttons - Only for claimed grab tasks by the claimant */}
              {canAccept && (
                <View style={{ flexDirection: 'row', gap: 8, flex: 1 }}>
                  <Pressable
                    onPress={() => handleAcceptGrabTask(chore.id)}
                    style={{
                      backgroundColor: '#10B981',
                      borderRadius: 8,
                      paddingHorizontal: 12,
                      paddingVertical: 8,
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 4,
                      flex: 1,
                      justifyContent: 'center',
                    }}
                  >
                    <Ionicons name="checkmark" size={16} color="white" />
                    <Text style={{
                      fontSize: 12,
                      fontWeight: '600',
                      color: 'white',
                    }}>
                      Accept
                    </Text>
                  </Pressable>
                  
                  <Pressable
                    onPress={() => handleRejectGrabTask(chore.id)}
                    style={{
                      backgroundColor: '#EF4444',
                      borderRadius: 8,
                      paddingHorizontal: 12,
                      paddingVertical: 8,
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 4,
                      flex: 1,
                      justifyContent: 'center',
                    }}
                  >
                    <Ionicons name="close" size={16} color="white" />
                    <Text style={{
                      fontSize: 12,
                      fontWeight: '600',
                      color: 'white',
                    }}>
                      Reject
                    </Text>
                  </Pressable>
                </View>
              )}

              {/* Complete Button - Only for accepted grab tasks */}
              {isGrabTask && chore.grabStatus === 'accepted' && canComplete && (
                <Pressable
                  onPress={() => handleCompleteChore(chore.id)}
                  style={{
                    backgroundColor: '#10B981',
                    borderRadius: 8,
                    paddingHorizontal: 16,
                    paddingVertical: 8,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 6,
                    flex: 1,
                    justifyContent: 'center',
                  }}
                >
                  <Ionicons name="checkmark" size={16} color="white" />
                  <Text style={{
                    fontSize: 14,
                    fontWeight: '600',
                    color: 'white',
                  }}>
                    Complete Task
                  </Text>
                </Pressable>
              )}
            </>
          )}

          {/* REGULAR TASK BUTTONS (non-grab tasks) */}
          {!isGrabTask && (
            <>
              {/* Start Task Button */}
              {chore.status === 'pending' && canComplete && (
                <Pressable
                  onPress={() => {
                    updateChore(chore.id, { status: 'in_progress' });
                    Alert.alert('✨ Task Started!', `You've started working on "${chore.title}". Good luck!`);
                  }}
                  style={{
                    backgroundColor: '#3B82F6',
                    borderRadius: 8,
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 4,
                    flex: 1,
                    justifyContent: 'center',
                  }}
                >
                  <Ionicons name="play" size={14} color="white" />
                  <Text style={{
                    fontSize: 12,
                    fontWeight: '600',
                    color: 'white',
                  }}>
                    Start Task
                  </Text>
                </Pressable>
              )}

              {/* Progress Tracking Button */}
              {chore.status === 'in_progress' && canComplete && (
                <Pressable
                  onPress={() => handleStartProgress(chore)}
                  style={{
                    backgroundColor: '#8B5CF6',
                    borderRadius: 8,
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 4,
                    flex: 1,
                    justifyContent: 'center',
                  }}
                >
                  <Ionicons name="trending-up" size={14} color="white" />
                  <Text style={{
                    fontSize: 12,
                    fontWeight: '600',
                    color: 'white',
                  }}>
                    Track Progress
                  </Text>
                </Pressable>
              )}

              {/* Complete Button */}
              {canComplete && chore.status !== 'pending' && (
                <Pressable
                  onPress={() => handleCompleteChore(chore.id)}
                  style={{
                    backgroundColor: '#10B981',
                    borderRadius: 8,
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 4,
                    flex: 1,
                    justifyContent: 'center',
                  }}
                >
                  <Ionicons name="checkmark" size={14} color="white" />
                  <Text style={{
                    fontSize: 12,
                    fontWeight: '600',
                    color: 'white',
                  }}>
                    Complete
                  </Text>
                </Pressable>
              )}
            </>
          )}

          {/* COMMON BUTTONS FOR ALL TASK TYPES */}
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginTop: 8, width: '100%' }}>
            {/* Edit Button */}
            {canEdit && (
              <Pressable
                onPress={() => handleEditChore(chore)}
                style={{
                  backgroundColor: isDark ? '#374151' : '#F3F4F6',
                  borderRadius: 8,
                  paddingHorizontal: 12,
                  paddingVertical: 6,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 4,
                }}
              >
                <Ionicons name="create" size={14} color={isDark ? '#9CA3AF' : '#6B7280'} />
                <Text style={{
                  fontSize: 12,
                  fontWeight: '500',
                  color: isDark ? '#9CA3AF' : '#6B7280',
                }}>
                  Edit
                </Text>
              </Pressable>
            )}
            
            {/* Delete Button */}
            {canDelete && (
              <Pressable
                onPress={() => handleDeleteChore(chore.id, chore.title)}
                style={{
                  backgroundColor: '#EF4444',
                  borderRadius: 8,
                  paddingHorizontal: 12,
                  paddingVertical: 6,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 4,
                }}
              >
                <Ionicons name="trash" size={14} color="white" />
                <Text style={{
                  fontSize: 12,
                  fontWeight: '500',
                  color: 'white',
                }}>
                  Delete
                </Text>
              </Pressable>
            )}
          </View>
        </View>
      </Animated.View>
    );
  };



  return (
    <View style={{ 
      flex: 1, 
      backgroundColor: isDark ? '#111827' : '#F9FAFB',
    }}>
      {/* Standardized Header */}
      <ScreenTopBar 
        title="Chores"
        subtitle={`${chores.filter(c => c.status !== 'completed').length} active tasks`}
        rightIcon="add"
        onRightPress={() => setShowAddChoreModal(true)}
      />
      
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: insets.bottom + 100 }}
        showsVerticalScrollIndicator={false}
      >
        {/* User Stats Section */}
        <View style={{ paddingHorizontal: 20, paddingVertical: 16 }}>
          <View style={{
            flexDirection: 'row',
            justifyContent: 'space-around',
            backgroundColor: isDark ? '#1F2937' : '#FFFFFF',
            borderRadius: 16,
            padding: 20,
            marginBottom: 20,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.1,
            shadowRadius: 8,
            elevation: 3,
          }}>
            <View style={{ alignItems: 'center' }}>
              <Text style={{
                fontSize: 24,
                fontWeight: 'bold',
                color: '#F59E0B',
              }}>
                {currentUserStats.totalPoints}
              </Text>
              <Text style={{
                fontSize: 12,
                color: isDark ? '#9CA3AF' : '#6B7280',
              }}>
                Your Points
              </Text>
            </View>
            
            <View style={{ alignItems: 'center' }}>
              <Text style={{
                fontSize: 24,
                fontWeight: 'bold',
                color: '#10B981',
              }}>
                #{currentUserStats.rank}
              </Text>
              <Text style={{
                fontSize: 12,
                color: isDark ? '#9CA3AF' : '#6B7280',
              }}>
                Your Rank
              </Text>
            </View>
            
            <View style={{ alignItems: 'center' }}>
              <Text style={{
                fontSize: 24,
                fontWeight: 'bold',
                color: '#3B82F6',
              }}>
                {completionRate}%
              </Text>
              <Text style={{
                fontSize: 12,
                color: isDark ? '#9CA3AF' : '#6B7280',
              }}>
                Completion
              </Text>
            </View>
          </View>
        </View>

        {/* Search and Filter Section */}
        <View style={{ paddingHorizontal: 20, marginBottom: 16 }}>
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search tasks..."
            style={{
              backgroundColor: isDark ? '#374151' : '#F3F4F6',
              borderRadius: 12,
              paddingHorizontal: 16,
              paddingVertical: 12,
              fontSize: 16,
              color: isDark ? '#FFFFFF' : '#111827',
              marginBottom: 12,
            }}
            placeholderTextColor={isDark ? '#9CA3AF' : '#6B7280'}
          />
          
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Pressable
              onPress={() => setShowStatusDropdown(!showStatusDropdown)}
              style={{
                flex: 1,
                backgroundColor: isDark ? '#374151' : '#F3F4F6',
                borderRadius: 12,
                paddingHorizontal: 16,
                paddingVertical: 12,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Ionicons name="help-circle" size={16} color={isDark ? '#9CA3AF' : '#6B7280'} />
                <Text style={{
                  fontSize: 14,
                  color: isDark ? '#FFFFFF' : '#111827',
                  marginLeft: 8,
                }}>
                  All Status
                </Text>
              </View>
              <Ionicons name="chevron-down" size={16} color={isDark ? '#9CA3AF' : '#6B7280'} />
            </Pressable>
            
            <Pressable
              onPress={() => setShowCategoryDropdown(!showCategoryDropdown)}
              style={{
                flex: 1,
                backgroundColor: isDark ? '#374151' : '#F3F4F6',
                borderRadius: 12,
                paddingHorizontal: 16,
                paddingVertical: 12,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Ionicons name="list" size={16} color={isDark ? '#9CA3AF' : '#6B7280'} />
                <Text style={{
                  fontSize: 14,
                  color: isDark ? '#FFFFFF' : '#111827',
                  marginLeft: 8,
                }}>
                  All Categories
                </Text>
              </View>
              <Ionicons name="chevron-down" size={16} color={isDark ? '#9CA3AF' : '#6B7280'} />
            </Pressable>
          </View>
        </View>

        {/* Tasks Section */}
        <View style={{ paddingHorizontal: 20 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <Text style={{
              fontSize: 18,
              fontWeight: '700',
              color: isDark ? '#FFFFFF' : '#111827',
            }}>
              My Tasks ({filteredTasks.length})
            </Text>
            <Pressable
              onPress={() => setShowCompleted(!showCompleted)}
              style={{
                backgroundColor: isDark ? '#374151' : '#F3F4F6',
                borderRadius: 8,
                paddingHorizontal: 12,
                paddingVertical: 6,
              }}
            >
              <Text style={{
                fontSize: 12,
                fontWeight: '500',
                color: isDark ? '#9CA3AF' : '#6B7280',
              }}>
                {showCompleted ? 'Hide Completed' : 'Show Completed'}
              </Text>
            </Pressable>
          </View>
          
          {filteredTasks.length === 0 ? (
            <View style={{
              alignItems: 'center',
              paddingVertical: 40,
            }}>
              <Ionicons name="list" size={48} color={isDark ? '#4B5563' : '#D1D5DB'} />
              <Text style={{
                fontSize: 16,
                fontWeight: '600',
                color: isDark ? '#9CA3AF' : '#6B7280',
                marginTop: 12,
                textAlign: 'center',
              }}>
                No tasks found
              </Text>
              <Text style={{
                fontSize: 14,
                color: isDark ? '#6B7280' : '#9CA3AF',
                marginTop: 4,
                textAlign: 'center',
              }}>
                {searchQuery ? 'Try adjusting your search or filters' : 'Create your first task to get started'}
              </Text>
            </View>
          ) : (
            filteredTasks.map((chore: Chore, index: number) => renderChoreCard(chore, index))
          )}
        </View>
      </ScrollView>

      {/* Progress Modal */}
      <Modal
        visible={showProgressModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowProgressModal(false)}
      >
        <View style={{
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center',
          backgroundColor: 'rgba(0,0,0,0.5)',
        }}>
          <View style={{
            backgroundColor: isDark ? '#263238' : '#FFFFFF',
            borderRadius: 16,
            padding: 20,
            width: '80%',
            alignItems: 'center',
          }}>
            <Text style={{
              fontSize: 20,
              fontWeight: '700',
              color: isDark ? '#FFFFFF' : '#111827',
              marginBottom: 10,
            }}>
              Track Progress for "{selectedChoreForProgress?.title}"
            </Text>
            <RNAnimated.View style={{ width: '100%', height: 10, backgroundColor: isDark ? '#4B5563' : '#E5E7EB', borderRadius: 5, overflow: 'hidden' }}>
              <RNAnimated.View style={{ width: `${progressValue}%`, height: '100%', backgroundColor: '#8B5CF6', borderRadius: 5 }} />
            </RNAnimated.View>
            <Text style={{
              fontSize: 14,
              color: isDark ? '#9CA3AF' : '#6B7280',
              marginTop: 10,
            }}>
              {progressValue}%
            </Text>
            <View style={{ flexDirection: 'row', marginTop: 15, gap: 10 }}>
              <Pressable
                onPress={() => setProgressValue(prev => Math.max(0, prev - 10))}
                style={{
                  backgroundColor: '#8B5CF6',
                  borderRadius: 8,
                  paddingHorizontal: 15,
                  paddingVertical: 8,
                }}
              >
                <Ionicons name="arrow-back" size={16} color="white" />
              </Pressable>
              <Pressable
                onPress={() => setProgressValue(prev => Math.min(100, prev + 10))}
                style={{
                  backgroundColor: '#8B5CF6',
                  borderRadius: 8,
                  paddingHorizontal: 15,
                  paddingVertical: 8,
                }}
              >
                <Ionicons name="arrow-forward" size={16} color="white" />
              </Pressable>
            </View>
            <Pressable
              onPress={handleSaveProgress}
              style={{
                backgroundColor: '#8B5CF6',
                borderRadius: 12,
                paddingHorizontal: 20,
                paddingVertical: 10,
                marginTop: 15,
                width: '100%',
                alignItems: 'center',
              }}
            >
              <Text style={{
                fontSize: 16,
                fontWeight: '600',
                color: 'white',
              }}>
                Save Progress
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setShowProgressModal(false)}
              style={{
                marginTop: 10,
                paddingVertical: 10,
                paddingHorizontal: 20,
                borderRadius: 12,
                borderWidth: 1,
                borderColor: isDark ? '#4B5563' : '#E5E7EB',
              }}
            >
              <Text style={{
                fontSize: 14,
                fontWeight: '500',
                color: isDark ? '#9CA3AF' : '#6B7280',
                textAlign: 'center',
              }}>
                Cancel
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* Add Chore Modal */}
      <AddChoreModal
        visible={showAddChoreModal}
        onClose={() => setShowAddChoreModal(false)}
      />
    </View>
  );
}