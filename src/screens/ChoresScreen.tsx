import React, { useState, useEffect, memo, useCallback, useMemo } from 'react';
import { View, Text, Pressable, Alert, TextInput, Modal, ScrollView, Image } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AppIcon from '../components/AppIcon';
import { useNavigation, useRoute, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import { RootStackParamList } from '../types';
import { useProfileStore } from '../state/stores/useProfileStore';
import { useFriendsStore } from '../state/stores/useFriendsStore';
import { useChoreStore } from '../state/useChoreStore';
import { useGroupStore } from '../state/stores/useGroupStore';
import { getCurrentUserId } from '../utils/authUtils';
import { Chore } from '../types';
// Optimized imports to avoid Metro resolver warnings
import {
  format,
  differenceInDays,
  isToday,
  isTomorrow,
  isYesterday,
  parseISO,
} from 'date-fns';
import Animated, { FadeInUp, SlideInRight } from 'react-native-reanimated';
import ChoreAutoRotationManager from '../components/ChoreAutoRotationManager';
import TopBar from '../components/TopBar';

// NEW: Import Bold Design System with thoughtful UX approach
import { useTheme } from '../context/ThemeContext';
import { 
  SectionHeader,
  BoldCard,
  BoldActionButton
} from '../components/UIComponents';
import SwipeableChoreCard from '../components/chores/SwipeableChoreCard';
import { 
  safePickImageFromLibrary, 
  requestMediaLibraryPermissions,
  validateImageUri 
} from '../utils/imageUtils';
import AdvancedFiltersModal from '../components/search/AdvancedFiltersModal';
import { SearchFilters, DateRange } from '../utils/searchAndFilter';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

const ChoresScreen = memo(function ChoresScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<RouteProp<RootStackParamList, 'Chores'>>();
  const { currentUser } = useProfileStore();
  const { friends, loadFriendsFromFirebase, subscribeToFriendRequests } = useFriendsStore();
  const { chores, completeChore, updateChore, deleteChore, claimGrabTask, acceptGrabTask } = useChoreStore();
  const { groups } = useGroupStore();
  
  // ✅ SECURITY: Use getCurrentUserId() helper for consistent, secure user ID retrieval
  const userId = getCurrentUserId();

  // Calculate pending verifications count
  const pendingVerificationsCount = useMemo(() => {
    if (!userId) return 0;
    const userGroups = groups.filter(g => g.members.includes(userId));
    const groupIds = userGroups.map(g => g.id);
    return chores.filter(chore => 
      chore.verificationStatus === 'pending' &&
      chore.status === 'completed' &&
      (groupIds.includes(chore.groupId) || chore.createdBy === userId) &&
      chore.completedBy !== userId
    ).length;
  }, [chores, groups, userId]);
  
  // NEW: Use theme context for consistent theming
  const { colors } = useTheme();
  
  // Enhanced state management
  const [selectedFilter, setSelectedFilter] = useState<'all' | 'pending' | 'in_progress' | 'completed' | 'overdue'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [showCompleted, setShowCompleted] = useState(false);
  const [showCompletionModal, setShowCompletionModal] = useState(false);
  const [selectedChoreForProgress, setSelectedChoreForProgress] = useState<Chore | null>(null);
  const [completionPhoto, setCompletionPhoto] = useState<string | null>(null);
  const [showPhotoModal, setShowPhotoModal] = useState<{ visible: boolean; uri: string }>({ visible: false, uri: '' });
  const [showStatusDropdown, setShowStatusDropdown] = useState(false);
  const [showCategoryDropdown, setShowCategoryDropdown] = useState(false);
  const [showAutoRotationModal, setShowAutoRotationModal] = useState(false);
  
  // NEW: Progressive disclosure state
  const [expandedChoreId, setExpandedChoreId] = useState<string | null>(null);
  
  // Advanced filters state
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [advancedFilters, setAdvancedFilters] = useState<{
    dateRange?: { start: Date; end: Date };
    pointsRange?: { min: number; max: number };
    assignees?: string[];
  }>({});
  
  // Long press menu state
  const [longPressMenuChore, setLongPressMenuChore] = useState<Chore | null>(null);

  // ✅ FIX: Helper function to get user name including current user
  const getUserName = useCallback((userId: string | undefined): string => {
    if (!userId) return 'Unassigned';
    
    // Check if it's the current user
    if (currentUser && currentUser.id === userId) {
      return currentUser.name || 'You';
    }
    
    // Check friends list
    const friend = friends.find(f => f.id === userId);
    if (friend) {
      return friend.name || 'Unknown';
    }
    
    // Fallback: if the user appears in any group, label generically as a group member
    if (groups.some(group => group.members.includes(userId))) {
      return 'Group Member';
    }
    
    return 'Unknown';
  }, [currentUser, friends, groups]);

  const handleAddChore = useCallback(() => {
    navigation.navigate('ChoreCreate');
  }, [navigation]);

  const handleOpenChoreDetail = useCallback((choreId: string) => {
    (navigation as any).navigate('ChoreDetail', { choreId });
  }, [navigation]);

  const handleEditChore = useCallback((choreId: string) => {
    (navigation as any).navigate('EditChore', { choreId });
  }, [navigation]);

  // Create a safe, filtered version of chores once to prevent crashes from bad data
  const safeChores = useMemo(() => Array.isArray(chores) ? chores.filter(Boolean) : [], [chores]);

  // Auto-open ChoreCreate if route param indicates it and user is loaded
  useEffect(() => {
    if (route.params?.openAdd && currentUser) {
      navigation.navigate('ChoreCreate');
    }
  }, [route.params?.openAdd, currentUser, navigation]);

  // Ensure friends are loaded from Firebase and subscribe to updates
  useEffect(() => {
    if (!currentUser?.id) return;
    
    // Load friends initially
    loadFriendsFromFirebase();
    
    // Subscribe to real-time friend request updates
    const unsubscribe = subscribeToFriendRequests(currentUser.id);
    
    return unsubscribe;
  }, [currentUser?.id, loadFriendsFromFirebase, subscribeToFriendRequests]);
    
  // ✅ SECURITY: Enhanced Analytics - Unified task view using authenticated userId
  const allMyTasks = useMemo(() => {
    if (!userId) return []; // No tasks shown if not authenticated
    // This now uses `safeChores` which has been cleaned of null/undefined entries
    return safeChores.filter(chore => 
      chore.assignedTo === userId || 
      chore.createdBy === userId ||
      (chore.groupId && groups.find(g => g.id === chore.groupId)?.members.includes(userId))
    );
  }, [safeChores, userId, groups]); // ✅ SECURITY: Use authenticated userId
  
  // Enhanced filtering with better search (Memoized) - includes advanced filters
  const getFilteredChores = useCallback((choreList: Chore[]) => {
    return choreList.filter(chore => {
      // Basic filters
      const matchesStatus = selectedFilter === 'all' || chore.status === selectedFilter;
      const matchesCategory = selectedCategory === 'all' || chore.category === selectedCategory;
      const matchesSearch = searchQuery === '' || 
        chore.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        chore.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        chore.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (chore.tags && chore.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase())));
      const matchesCompletion = showCompleted ? true : chore.status !== 'completed';
      
      // Advanced filters
      let matchesDateRange = true;
      if (advancedFilters.dateRange && chore.dueDate) {
        const dueDate = chore.dueDate instanceof Date ? chore.dueDate : new Date(chore.dueDate);
        matchesDateRange = dueDate >= advancedFilters.dateRange.start && dueDate <= advancedFilters.dateRange.end;
      } else if (advancedFilters.dateRange && !chore.dueDate) {
        matchesDateRange = false; // If date range is set but chore has no due date, exclude it
      }
      
      let matchesPointsRange = true;
      if (advancedFilters.pointsRange) {
        matchesPointsRange = chore.points >= advancedFilters.pointsRange.min && chore.points <= advancedFilters.pointsRange.max;
      }
      
      let matchesAssignees = true;
      if (advancedFilters.assignees && advancedFilters.assignees.length > 0) {
        matchesAssignees = chore.assignedTo ? advancedFilters.assignees.includes(chore.assignedTo) : false;
      }
      
      return matchesStatus && matchesCategory && matchesSearch && matchesCompletion && 
             matchesDateRange && matchesPointsRange && matchesAssignees;
    });
  }, [selectedFilter, selectedCategory, searchQuery, showCompleted, advancedFilters]);

  const filteredTasks = getFilteredChores(allMyTasks);

  // Enhanced Analytics with detailed breakdown
  const totalPoints = safeChores.reduce((sum, chore) => sum + chore.points, 0);
  const completedPoints = safeChores.filter(chore => chore.status === 'completed').reduce((sum, chore) => sum + chore.points, 0);
  const completionRate = totalPoints > 0 ? Math.round((completedPoints / totalPoints) * 100) : 0;
  
  // Enhanced leaderboard with better calculations
  const userStats = friends.map(friend => {
    const userChores = safeChores.filter(chore => chore.assignedTo === friend.id);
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
    totalPoints: safeChores.filter(chore => chore.assignedTo === currentUser?.id && chore.status === 'completed').reduce((sum, chore) => sum + chore.points, 0),
    completedChores: safeChores.filter(chore => chore.assignedTo === currentUser?.id && chore.status === 'completed').length,
    totalChores: safeChores.filter(chore => chore.assignedTo === currentUser?.id).length,
    rank: userStats.findIndex(user => user.id === currentUser?.id) + 1,
    averagePoints: safeChores.filter(chore => chore.assignedTo === currentUser?.id && chore.status === 'completed').length > 0 
      ? Math.round(safeChores.filter(chore => chore.assignedTo === currentUser?.id && chore.status === 'completed').reduce((sum, chore) => sum + chore.points, 0) / safeChores.filter(chore => chore.assignedTo === currentUser?.id && chore.status === 'completed').length)
      : 0
  };

  // ✅ CRITICAL: Set up real-time subscriptions and load chores
  useFocusEffect(
    React.useCallback(() => {
      if (!userId) return () => {};
      
      // Load initial chores
      useChoreStore.getState().loadChoresFromFirebase(userId);
      
      // Set up real-time subscriptions for live updates
      const cleanup = useChoreStore.getState().subscribeToRealtimeChores(userId);
      
      // Cleanup subscriptions when screen loses focus
      return () => {
        cleanup();
      };
    }, [userId])
  );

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
  const getStatusIcon = (status: string): string => {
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
    const chore = safeChores.find(c => c.id === choreId);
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
              if (!userId) return; // ✅ SECURITY: Require authentication
              await completeChore(choreId, userId); // ✅ SECURITY: Use authenticated userId
              
              // Enhanced success feedback
              const pointsEarned = chore.points;
              const totalPoints = currentUserStats.totalPoints + pointsEarned;
              
              Alert.alert(
                '🎉 Task Completed!',
                `Great job! You earned ${pointsEarned} points.\n\nTotal points: ${totalPoints}`,
                [{ text: 'Awesome!' }]
              );
            } catch {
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
    const chore = safeChores.find(c => c.id === choreId);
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




  // Enhanced completion tracking
  const handleMarkComplete = (chore: Chore) => {
    setSelectedChoreForProgress(chore);
    setCompletionPhoto(null);
    setShowCompletionModal(true);
  };

  const handleCompleteTask = () => {
    if (!selectedChoreForProgress) return;

    // Complete the task
    if (!userId) return; // ✅ SECURITY: Require authentication
    completeChore(selectedChoreForProgress.id, userId); // ✅ SECURITY: Use authenticated userId
    
    // Show success message
    Alert.alert('🎉 Task Completed!', `Great job! You've completed "${selectedChoreForProgress.title}".`);
    
    // Close modal
    setShowCompletionModal(false);
    setSelectedChoreForProgress(null);
    setCompletionPhoto(null);
  };

  const handleClaimGrabTask = (choreId: string) => {
    if (!userId) { // ✅ SECURITY: Use authenticated userId
      Alert.alert('Error', 'Please log in to claim tasks');
      return;
    }
    
    Alert.alert(
      'Claim Task',
      'Are you sure you want to claim this task? You will be responsible for completing it.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Claim',
          onPress: async () => {
            try {
              if (!userId) return; // ✅ SECURITY: Require authentication
              await claimGrabTask(choreId, userId); // ✅ SECURITY: Use authenticated userId
              Alert.alert('✅ Task Claimed!', 'You have successfully claimed this task. Good luck!');
            } catch (error) {
              Alert.alert('Error', 'Failed to claim task. Please try again.');
            }
          }
        }
      ]
    );
  };

  const handleAcceptGrabTask = (choreId: string) => {
    Alert.alert(
      'Accept Task',
      'Are you ready to start working on this task?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Accept',
          onPress: async () => {
            try {
              if (!userId) return; // ✅ SECURITY: Require authentication
              await acceptGrabTask(choreId, userId); // ✅ SECURITY: Use authenticated userId
              Alert.alert('✅ Task Accepted!', 'You can now start working on this task.');
            } catch (error) {
              Alert.alert('Error', 'Failed to accept task. Please try again.');
            }
          }
        }
      ]
    );
  };

  const handleAddCompletionPhoto = async () => {
    try {
      const hasPermission = await requestMediaLibraryPermissions();
      
      if (!hasPermission) {
        Alert.alert('Permission Required', 'Please allow access to your photo library to add completion proof.');
        return;
      }

      const imageUri = await safePickImageFromLibrary({
        mediaTypes: ['images'],
        // No forced editing or aspect ratio - use original photo like social media apps
      });

      if (imageUri && validateImageUri(imageUri)) {
        setCompletionPhoto(imageUri);
      } else {
        Alert.alert('Error', 'Failed to select image. Please try again.');
      }
    } catch {
      Alert.alert('Error', 'Failed to pick image. Please try again.');
    }
  };


  // Enhanced date parsing + formatting that never throws
  const coerceToValidDate = (value: any): Date | null => {
    try {
      if (!value) return null;
      if (value instanceof Date) return isNaN(value.getTime()) ? null : value;
      // Firestore Timestamp support
      if (typeof value === 'object' && typeof value.toDate === 'function') {
        const d = value.toDate();
        return isNaN(d.getTime()) ? null : d;
      }
      if (typeof value === 'number') {
        const d = new Date(value);
        return isNaN(d.getTime()) ? null : d;
      }
      if (typeof value === 'string') {
        // Try native Date first
        const d1 = new Date(value);
        if (!isNaN(d1.getTime())) return d1;
        // Fallback to ISO parsing
        const d2 = parseISO(value);
        return isNaN(d2.getTime()) ? null : d2;
      }
      return null;
    } catch {
      return null;
    }
  };

  // Enhanced date formatting (safe)
  const formatDueDate = (input: any) => {
    const date = coerceToValidDate(input);
    if (!date) return 'No due date';

    try {
      if (isToday(date)) return 'Today';
      if (isTomorrow(date)) return 'Tomorrow';
      if (isYesterday(date)) return 'Yesterday';

      const daysDiff = differenceInDays(date, new Date());
      if (Number.isFinite(daysDiff)) {
        if (daysDiff < 0) return `${Math.abs(daysDiff)} days overdue`;
        if (daysDiff <= 7) return `Due in ${daysDiff} days`;
      }

      return format(date, 'MMM dd');
    } catch {
      // Final fallback to a locale string to avoid crashing UI
      try {
        return date.toDateString();
      } catch {
        return 'No due date';
      }
    }
  };

  // NEW: Progressive disclosure chore card with ergonomic design
  const renderChoreCard = (chore: Chore, index: number) => {
    const isExpanded = expandedChoreId === chore.id;
    const isGrabTask = chore.choreType === 'grab';
    const canEdit = userId && chore.createdBy === userId; // ✅ SECURITY: Use authenticated userId
    const canDelete = userId && chore.createdBy === userId; // ✅ SECURITY: Use authenticated userId
    
    // Determine primary action based on task status
    const getPrimaryAction = () => {
      if (isGrabTask) {
        if (chore.grabStatus === 'available') {
          return {
            title: 'Claim Task',
            icon: 'hand-left' as any,
            color: colors.accent,
            onPress: () => handleClaimGrabTask(chore.id)
          };
        } else if (chore.grabStatus === 'claimed') {
          return {
            title: 'Accept',
            icon: 'checkmark' as any,
            color: colors.success,
            onPress: () => handleAcceptGrabTask(chore.id)
          };
        } else if (chore.grabStatus === 'accepted') {
          return {
            title: 'Complete',
            icon: 'checkmark-circle' as any,
            color: colors.success,
            onPress: () => handleCompleteChore(chore.id)
          };
        }
      } else {
        if (chore.status === 'pending') {
          return {
            title: 'Start Task',
            icon: 'play' as any,
            color: colors.primary,
            onPress: () => {
              updateChore(chore.id, { status: 'in_progress' });
              Alert.alert('✨ Task Started!', `You've started working on "${chore.title}". Good luck!`);
            }
          };
        } else if (chore.status === 'in_progress') {
          return {
            title: 'Mark Complete',
            icon: 'trending-up' as any,
            color: colors.accent,
            onPress: () => handleMarkComplete(chore)
          };
        } else if (chore.status !== 'completed') {
          return {
            title: 'Complete',
            icon: 'checkmark-circle' as any,
            color: colors.success,
            onPress: () => handleCompleteChore(chore.id)
          };
        }
      }
      return null;
    };

    const primaryAction = getPrimaryAction();

    return (
      <Animated.View
        key={chore.id}
        entering={FadeInUp.delay(index * 100)}
        style={{ marginBottom: 12 }}
      >
        <SwipeableChoreCard
          onSwipeComplete={() => {
            const canComplete = chore.status !== 'completed' && (chore.assignedTo === userId || chore.choreType === 'grab');
            if (canComplete) {
              if (chore.status === 'in_progress') {
                handleMarkComplete(chore);
              } else {
                handleCompleteChore(chore.id);
              }
            }
          }}
          onLongPress={() => setLongPressMenuChore(chore)}
          showCompleteAction={chore.status !== 'completed' && (chore.assignedTo === userId || chore.choreType === 'grab')}
        >
          <BoldCard
            color={colors.surface}
            onPress={() => handleOpenChoreDetail(chore.id)}
            style={{ 
              padding: 12,
              borderLeftWidth: 4,
              borderLeftColor: getStatusColor(chore.status)
            }}
          >
          {/* Task Header - Always Visible */}
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' }}>
            <View style={{ flex: 1, marginRight: 12 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                <View style={{
                  width: 32,
                  height: 32,
                  borderRadius: 16,
                  backgroundColor: getStatusColor(chore.status) + '20',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: 8
                }}>
                <AppIcon name={getStatusIcon(chore.status) as any} size={16} color={getStatusColor(chore.status)} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{
                    fontSize: 16,
                    fontWeight: '600',
                    color: colors.textPrimary,
                    marginBottom: 2
                  }}>
                    {chore.title}
                  </Text>
                  <Text style={{
                    fontSize: 12,
                    color: colors.textSecondary
                  }}>
                    {chore.category} • {chore.points} points
                  </Text>
                </View>
              </View>
              
              {chore.description && (
                <Text style={{
                  fontSize: 14,
                  color: colors.textSecondary,
                  marginBottom: 8,
                  lineHeight: 20
                }}>
                  {chore.description}
                </Text>
              )}
              
              {/* Due Date and Priority */}
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                  <AppIcon name={'calendar' as any} size={14} color={colors.textTertiary} />
                  <Text style={{
                    fontSize: 12,
                    color: colors.textTertiary,
                    marginLeft: 4
                  }}>
                    {formatDueDate(chore.dueDate || new Date())}
                  </Text>
                </View>
                {/* Quick Snooze Button */}
                {chore.status !== 'completed' && chore.dueDate && (
                  <Pressable
                    onPress={() => {
                      Alert.alert(
                        'Snooze Chore',
                        'How long would you like to snooze this chore?',
                        [
                          { text: 'Cancel', style: 'cancel' },
                          {
                            text: '1 hour',
                            onPress: () => {
                              const newDueDate = new Date(chore.dueDate!);
                              newDueDate.setHours(newDueDate.getHours() + 1);
                              updateChore(chore.id, { dueDate: newDueDate });
                              Alert.alert('✅ Snoozed', `"${chore.title}" has been snoozed for 1 hour.`);
                            }
                          },
                          {
                            text: '1 day',
                            onPress: () => {
                              const newDueDate = new Date(chore.dueDate!);
                              newDueDate.setDate(newDueDate.getDate() + 1);
                              updateChore(chore.id, { dueDate: newDueDate });
                              Alert.alert('✅ Snoozed', `"${chore.title}" has been snoozed for 1 day.`);
                            }
                          },
                          {
                            text: '3 days',
                            onPress: () => {
                              const newDueDate = new Date(chore.dueDate!);
                              newDueDate.setDate(newDueDate.getDate() + 3);
                              updateChore(chore.id, { dueDate: newDueDate });
                              Alert.alert('✅ Snoozed', `"${chore.title}" has been snoozed for 3 days.`);
                            }
                          }
                        ]
                      );
                    }}
                    style={{
                      paddingHorizontal: 8,
                      paddingVertical: 4,
                      borderRadius: 8,
                      backgroundColor: colors.surfaceVariant,
                      marginLeft: 8
                    }}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <AppIcon name="time-outline" size={14} color={colors.textSecondary} />
                      <Text style={{ fontSize: 11, color: colors.textSecondary, marginLeft: 4, fontWeight: '600' }}>
                        Snooze
                      </Text>
                    </View>
                  </Pressable>
                )}
              </View>
            </View>
            
            {/* Expand/Collapse Indicator */}
            <Pressable
              onPress={() => setExpandedChoreId(isExpanded ? null : chore.id)}
              style={{
                width: 32,
                height: 32,
                borderRadius: 16,
                backgroundColor: colors.surfaceVariant,
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <AppIcon 
                name={(isExpanded ? 'chevron-up' : 'chevron-down') as any} 
                size={16} 
                color={colors.textSecondary} 
              />
            </Pressable>
          </View>

          {/* Primary Action Button - Always Visible */}
          {primaryAction && (
            <View style={{ marginTop: 12 }}>
              <BoldActionButton
                title={primaryAction.title}
                icon={primaryAction.icon}
                color={primaryAction.color}
                onPress={primaryAction.onPress}
                size="small"
                fullWidth
              />
            </View>
          )}

          {/* Expanded Content - Progressive Disclosure */}
          {isExpanded && (
            <Animated.View 
              entering={SlideInRight.duration(200)}
              style={{ marginTop: 16, paddingTop: 16, borderTopWidth: 1, borderTopColor: colors.border }}
            >
              {/* Secondary Actions - Organized in rows for better UX */}
              <View style={{ marginBottom: 16 }}>
                <Text style={{
                  fontSize: 12,
                  fontWeight: '600',
                  color: colors.textSecondary,
                  marginBottom: 8,
                  textTransform: 'uppercase',
                  letterSpacing: 0.5
                }}>
                  Actions
                </Text>
                
                {/* Primary Actions Row */}
                <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
                  {canEdit && (
                    <View style={{ flex: 1 }}>
                      <BoldActionButton
                        title="Edit"
                        icon="create"
                        color={colors.info}
                        onPress={() => handleEditChore(chore.id)}
                        size="small"
                        fullWidth
                      />
                    </View>
                  )}
                  {canDelete && (
                    <View style={{ flex: 1 }}>
                      <BoldActionButton
                        title="Delete"
                        icon="trash"
                        color={colors.error}
                        onPress={() => handleDeleteChore(chore.id, chore.title)}
                        size="small"
                        fullWidth
                      />
                    </View>
                  )}
                </View>

                {/* Advanced Actions Row */}
                {userId && chore.assignedTo !== userId && ( // ✅ SECURITY: Use authenticated userId
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <View style={{ flex: 1 }}>
                      <BoldActionButton
                        title="Reassign"
                        icon="people"
                        color={colors.warning}
                        onPress={() => handleReassignChore(chore.id, chore.assignedTo || '')}
                        size="small"
                        fullWidth
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <BoldActionButton
                        title="View Details"
                        icon="information-circle"
                        color={colors.accent}
                        onPress={() => handleOpenChoreDetail(chore.id)}
                        size="small"
                        fullWidth
                      />
                    </View>
                  </View>
                )}
              </View>

              {/* Task Details - Enhanced visual organization */}
              <View style={{
                backgroundColor: colors.surfaceVariant,
                borderRadius: 12,
                padding: 16,
                borderWidth: 1,
                borderColor: colors.border
              }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
                  <AppIcon name={'information-circle' as any} size={16} color={colors.textSecondary} />
                  <Text style={{
                    fontSize: 14,
                    fontWeight: '600',
                    color: colors.textPrimary,
                    marginLeft: 8
                  }}>
                    Task Details
                  </Text>
                </View>
                
                {/* Details Grid */}
                <View style={{ gap: 8 }}>
                  <View style={{ 
                    flexDirection: 'row', 
                    justifyContent: 'space-between', 
                    alignItems: 'center',
                    paddingVertical: 4
                  }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <AppIcon name={'person' as any} size={14} color={colors.textTertiary} />
                      <Text style={{ 
                        fontSize: 12, 
                        color: colors.textTertiary, 
                        marginLeft: 6,
                        fontWeight: '500'
                      }}>
                        Assigned to:
                      </Text>
                    </View>
                    <Text style={{ 
                      fontSize: 12, 
                      color: colors.textPrimary,
                      fontWeight: '600'
                    }}>
                      {getUserName(chore.assignedTo)}
                    </Text>
                  </View>
                  
                  <View style={{ 
                    flexDirection: 'row', 
                    justifyContent: 'space-between', 
                    alignItems: 'center',
                    paddingVertical: 4
                  }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <AppIcon name={'create' as any} size={14} color={colors.textTertiary} />
                      <Text style={{ 
                        fontSize: 12, 
                        color: colors.textTertiary, 
                        marginLeft: 6,
                        fontWeight: '500'
                      }}>
                        Created by:
                      </Text>
                    </View>
                    <Text style={{ 
                      fontSize: 12, 
                      color: colors.textPrimary,
                      fontWeight: '600'
                    }}>
                      {getUserName(chore.createdBy)}
                    </Text>
                  </View>
                  
                  <View style={{ 
                    flexDirection: 'row', 
                    justifyContent: 'space-between', 
                    alignItems: 'center',
                    paddingVertical: 4
                  }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <AppIcon name={'time' as any} size={14} color={colors.textTertiary} />
                      <Text style={{ 
                        fontSize: 12, 
                        color: colors.textTertiary, 
                        marginLeft: 6,
                        fontWeight: '500'
                      }}>
                        Estimated time:
                      </Text>
                    </View>
                    <Text style={{ 
                      fontSize: 12, 
                      color: colors.textPrimary,
                      fontWeight: '600'
                    }}>
                      {chore.estimatedDuration || 'Not set'}
                    </Text>
                  </View>
                  
                  {/* Status and Priority Row */}
                  <View style={{ 
                    flexDirection: 'row', 
                    justifyContent: 'space-between', 
                    alignItems: 'center',
                    paddingVertical: 4,
                    marginTop: 4,
                    paddingTop: 8,
                    borderTopWidth: 1,
                    borderTopColor: colors.border
                  }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <AppIcon name={'flag' as any} size={14} color={colors.textTertiary} />
                      <Text style={{ 
                        fontSize: 12, 
                        color: colors.textTertiary, 
                        marginLeft: 6,
                        fontWeight: '500'
                      }}>
                        Priority:
                      </Text>
                    </View>
                    <View style={{
                      backgroundColor: getStatusColor(chore.status) + '20',
                      paddingHorizontal: 8,
                      paddingVertical: 2,
                      borderRadius: 12,
                      borderWidth: 1,
                      borderColor: getStatusColor(chore.status) + '40'
                    }}>
                      <Text style={{ 
                        fontSize: 10, 
                        color: getStatusColor(chore.status),
                        fontWeight: '600',
                        textTransform: 'uppercase'
                      }}>
                        {chore.status.replace('_', ' ')}
                      </Text>
                    </View>
                  </View>
                </View>
              </View>

              {/* Task Photo Section */}
              {chore.photo && (
                <View style={{
                  backgroundColor: colors.surfaceVariant,
                  borderRadius: 12,
                  padding: 16,
                  borderWidth: 1,
                  borderColor: colors.border,
                  marginTop: 12
                }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
                    <AppIcon name={'camera' as any} size={16} color={colors.textSecondary} />
                    <Text style={{
                      fontSize: 14,
                      fontWeight: '600',
                      color: colors.textPrimary,
                      marginLeft: 8
                    }}>
                      Task Photo
                    </Text>
                  </View>
                  
                  <Pressable
                    onPress={() => setShowPhotoModal({ visible: true, uri: chore.photo! })}
                    style={{
                      borderRadius: 8,
                      overflow: 'hidden',
                      backgroundColor: colors.surface
                    }}
                  >
                    <Image
                      source={{ uri: chore.photo }}
                      style={{
                        width: '100%',
                        height: 120,
                        backgroundColor: colors.surfaceVariant
                      }}
                      resizeMode="cover"
                    />
                    <View style={{
                      position: 'absolute',
                      top: 8,
                      right: 8,
                      backgroundColor: 'rgba(0, 0, 0, 0.6)',
                      borderRadius: 16,
                      padding: 4
                    }}>
                      <AppIcon name={'expand' as any} size={16} color="white" />
                    </View>
                  </Pressable>
                </View>
              )}
            </Animated.View>
          )}
        </BoldCard>
        </SwipeableChoreCard>
      </Animated.View>
    );
  };

  // NEW: Streamlined quick actions for essential chore operations
  const quickActions = [
    {
      title: "Add Task",
      subtitle: "Create new chore",
      icon: 'add-circle' as any,
      color: colors.primary,
      onPress: () => navigation.navigate('ChoreCreate')
    },
    {
      title: "Quick Add",
      subtitle: "Common chores",
      icon: 'flash' as any,
      color: colors.accent,
      onPress: () => {
        // Show quick chore suggestions
        const quickChores = [
          { title: 'Clean Kitchen', category: 'kitchen', difficulty: 'medium', points: 15 },
          { title: 'Do Laundry', category: 'laundry', difficulty: 'easy', points: 10 },
          { title: 'Take Out Trash', category: 'trash', difficulty: 'easy', points: 10 },
          { title: 'Wash Dishes', category: 'dishes', difficulty: 'easy', points: 10 },
          { title: 'Vacuum Floor', category: 'cleaning', difficulty: 'medium', points: 15 }
        ];
        
        Alert.alert(
          'Quick Add Chore',
          'Select a common chore to add quickly:',
          [
            ...quickChores.map(chore => ({
              text: chore.title,
              onPress: () => {
                // Navigate to create screen with pre-filled data
                navigation.navigate('ChoreCreate', { 
                  quickChore: {
                    title: chore.title,
                    category: chore.category,
                    difficulty: chore.difficulty,
                    points: chore.points
                  }
                });
              }
            })),
            { text: 'Cancel', style: 'cancel' }
          ]
        );
      }
    },
    {
      title: "History & Analytics",
      subtitle: "View stats & timeline",
      icon: 'bar-chart' as any,
      color: colors.accent,
      onPress: () => navigation.navigate('ChoreHistory')
    },
    {
      title: "Recurring Chores",
      subtitle: "Manage recurring series",
      icon: 'refresh' as any,
      color: colors.accent,
      onPress: () => navigation.navigate('RecurringChores')
    }
  ];

  // Close dropdowns when tapping outside

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <TopBar 
        variant="home"
        title="Chores"
        pageContext="Chores"
        rightIcon="add"
        onRightPress={handleAddChore}
        leftIcon={pendingVerificationsCount > 0 ? "checkmark-circle" : undefined}
        onLeftPress={pendingVerificationsCount > 0 ? () => navigation.navigate('ChoreVerification') : undefined}
        secondaryRightIcon={pendingVerificationsCount > 0 ? undefined : "checkmark-circle"}
        onSecondaryRightPress={pendingVerificationsCount > 0 ? undefined : () => navigation.navigate('ChoreVerification')}
      />
      
      <ScrollView 
        style={{ flex: 1 }}
        contentContainerStyle={{ 
          padding: 16,
          paddingBottom: Math.max(140, (insets?.bottom || 0) + 120)
        }}
        showsVerticalScrollIndicator={false}
      >
      {/* Quick Actions - Primary actions for task management */}
      <View style={{ marginBottom: 24 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
          <AppIcon name={'flash' as any} size={20} color={colors.primary} />
          <Text style={{
            fontSize: 18,
            fontWeight: '700',
            color: colors.textPrimary,
            marginLeft: 8
          }}>
            Quick Actions
          </Text>
        </View>
        
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Pressable
            onPress={handleAddChore}
            style={{
              flex: 1,
              backgroundColor: colors.primary,
              borderRadius: 16,
              padding: 20,
              alignItems: 'center',
              justifyContent: 'center',
              minHeight: 100,
              shadowColor: colors.primary,
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.15,
              shadowRadius: 8,
              elevation: 4
            }}
          >
            <AppIcon name={'add-circle' as any} size={32} color="white" />
            <Text style={{
              fontSize: 16,
              fontWeight: '700',
              color: 'white',
              marginTop: 8,
              textAlign: 'center'
            }}>
              Add Task
            </Text>
            <Text style={{
              fontSize: 12,
              color: 'white',
              opacity: 0.9,
              marginTop: 4,
              textAlign: 'center'
            }}>
              Create new chore
            </Text>
          </Pressable>
          
          <Pressable
            onPress={() => setShowAutoRotationModal(true)}
            style={{
              flex: 1,
              backgroundColor: colors.secondary,
              borderRadius: 16,
              padding: 20,
              alignItems: 'center',
              justifyContent: 'center',
              minHeight: 100,
              shadowColor: colors.secondary,
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.15,
              shadowRadius: 8,
              elevation: 4
            }}
          >
            <AppIcon name={'flash' as any} size={32} color="white" />
            <Text style={{
              fontSize: 16,
              fontWeight: '700',
              color: 'white',
              marginTop: 8,
              textAlign: 'center'
            }}>
              Quick Add
            </Text>
            <Text style={{
              fontSize: 12,
              color: 'white',
              opacity: 0.9,
              marginTop: 4,
              textAlign: 'center'
            }}>
              Common chores
            </Text>
          </Pressable>
        </View>
        
        {/* Templates Button Row */}
        <View style={{ marginTop: 12 }}>
          <Pressable
            onPress={() => navigation.navigate('ChoreTemplates')}
            style={{
              backgroundColor: colors.surface,
              borderRadius: 12,
              padding: 16,
              borderWidth: 1,
              borderColor: colors.border,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <AppIcon name="document-text" size={20} color={colors.primary} />
            <Text style={{
              fontSize: 15,
              fontWeight: '600',
              color: colors.textPrimary,
              marginLeft: 8
            }}>
              Manage Templates
            </Text>
          </Pressable>
        </View>
      </View>

      {/* Enhanced Stats Cards - Better visual hierarchy */}
      <View style={{ marginBottom: 24 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
          <AppIcon name={'analytics' as any} size={20} color={colors.accent} />
          <Text style={{
            fontSize: 18,
            fontWeight: '700',
            color: colors.textPrimary,
            marginLeft: 8
          }}>
            Your Progress
          </Text>
        </View>
        
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <View style={{ flex: 1 }}>
            <Pressable
              onPress={() => {
                Alert.alert(
                  'Progress Details',
                  `Completion Rate: ${completionRate}%\nCompleted Tasks: ${currentUserStats.completedChores}\nTotal Tasks: ${currentUserStats.totalChores}\n\nKeep up the great work!`,
                  [{ text: 'OK' }]
                );
              }}
              style={{
                backgroundColor: colors.surface,
                borderRadius: 12,
                padding: 16,
                borderWidth: 1,
                borderColor: colors.border,
                alignItems: 'center',
                shadowColor: colors.success,
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.1,
                shadowRadius: 4,
                elevation: 2
              }}
            >
              <View style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                backgroundColor: colors.success + '20',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 8
              }}>
                <AppIcon name={'trophy' as any} size={20} color={colors.success} />
              </View>
              <Text style={{
                fontSize: 20,
                fontWeight: '700',
                color: colors.textPrimary,
                marginBottom: 4
              }}>
                {completionRate}%
              </Text>
              <Text style={{
                fontSize: 11,
                color: colors.textSecondary,
                textAlign: 'center',
                fontWeight: '500'
              }}>
                Progress
              </Text>
            </Pressable>
          </View>
          
          <View style={{ flex: 1 }}>
            <Pressable
              onPress={() => {
                Alert.alert(
                  'Points Details',
                  `Total Points: ${currentUserStats.totalPoints}\nAverage Points per Task: ${currentUserStats.averagePoints}\n\nEarn more points by completing tasks!`,
                  [{ text: 'OK' }]
                );
              }}
              style={{
                backgroundColor: colors.surface,
                borderRadius: 12,
                padding: 16,
                borderWidth: 1,
                borderColor: colors.border,
                alignItems: 'center',
                shadowColor: colors.warning,
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.1,
                shadowRadius: 4,
                elevation: 2
              }}
            >
              <View style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                backgroundColor: colors.warning + '20',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 8
              }}>
                <AppIcon name={'star' as any} size={20} color={colors.warning} />
              </View>
              <Text style={{
                fontSize: 20,
                fontWeight: '700',
                color: colors.textPrimary,
                marginBottom: 4
              }}>
                {currentUserStats.totalPoints}
              </Text>
              <Text style={{
                fontSize: 11,
                color: colors.textSecondary,
                textAlign: 'center',
                fontWeight: '500'
              }}>
                Points
              </Text>
            </Pressable>
          </View>
          
          <View style={{ flex: 1 }}>
            <Pressable
              onPress={() => {
                const leaderboard = userStats.slice(0, 5).map((user, index) => 
                  `${index + 1}. ${user.name} - ${user.totalPoints} points`
                ).join('\n');
                
                Alert.alert(
                  'Leaderboard',
                  `Your Rank: #${currentUserStats.rank}\n\nTop 5:\n${leaderboard}`,
                  [{ text: 'OK' }]
                );
              }}
              style={{
                backgroundColor: colors.surface,
                borderRadius: 12,
                padding: 16,
                borderWidth: 1,
                borderColor: colors.border,
                alignItems: 'center',
                shadowColor: colors.accent,
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.1,
                shadowRadius: 4,
                elevation: 2
              }}
            >
              <View style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                backgroundColor: colors.accent + '20',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 8
              }}>
                <AppIcon name={'medal' as any} size={20} color={colors.accent} />
              </View>
              <Text style={{
                fontSize: 20,
                fontWeight: '700',
                color: colors.textPrimary,
                marginBottom: 4
              }}>
                #{currentUserStats.rank}
              </Text>
              <Text style={{
                fontSize: 11,
                color: colors.textSecondary,
                textAlign: 'center',
                fontWeight: '500'
              }}>
                Rank
              </Text>
            </Pressable>
          </View>
        </View>
      </View>

      {/* Search and Filter - Improved UX */}
      <View style={{ marginBottom: 16 }}>
        {/* Search Bar */}
        <View style={{ marginBottom: 12 }}>
          <View style={{
            backgroundColor: colors.surface,
            borderRadius: 12,
            paddingHorizontal: 16,
            paddingVertical: 12,
            borderWidth: 1,
            borderColor: colors.border,
            flexDirection: 'row',
            alignItems: 'center'
          }}>
            <AppIcon name="search" size={20} color={colors.textSecondary} />
            <TextInput
              placeholder="Search chores..."
              placeholderTextColor={colors.textSecondary}
              value={searchQuery}
              onChangeText={setSearchQuery}
              style={{
                flex: 1,
                marginLeft: 12,
                fontSize: 15,
                color: colors.textPrimary
              }}
            />
            {searchQuery.length > 0 && (
              <Pressable onPress={() => setSearchQuery('')} style={{ padding: 4 }}>
                <AppIcon name="close-circle" size={20} color={colors.textSecondary} />
              </Pressable>
            )}
          </View>
        </View>
        
        {/* Filter Row - Status and Category */}
        <View style={{
          backgroundColor: colors.surface,
          borderRadius: 12,
          padding: 12,
          borderWidth: 1,
          borderColor: colors.border,
          marginBottom: 8
        }}>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1 }}>
              <Pressable
                onPress={() => {
                  setShowCategoryDropdown(false);
                  setShowStatusDropdown(!showStatusDropdown);
                }}
                style={{
                  backgroundColor: colors.surfaceVariant,
                  borderRadius: 8,
                  paddingHorizontal: 12,
                  paddingVertical: 10,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  borderWidth: 1,
                  borderColor: selectedFilter !== 'all' ? colors.primary : colors.border
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                  <AppIcon name="time" size={16} color={selectedFilter !== 'all' ? colors.primary : colors.textSecondary} />
                  <Text style={{
                    fontSize: 13,
                    color: selectedFilter !== 'all' ? colors.primary : colors.textPrimary,
                    marginLeft: 6,
                    fontWeight: selectedFilter !== 'all' ? '600' : '400'
                  }} numberOfLines={1}>
                    {selectedFilter === 'all' ? 'All Status' : selectedFilter.replace('_', ' ')}
                  </Text>
                </View>
                <AppIcon name={(showStatusDropdown ? 'chevron-up' : 'chevron-down') as any} size={14} color={colors.textSecondary} />
              </Pressable>
              
              {/* Status Dropdown */}
              {showStatusDropdown && (
                <View style={{
                  position: 'absolute',
                  top: 45,
                  left: 0,
                  right: 0,
                  backgroundColor: colors.surface,
                  borderRadius: 8,
                  borderWidth: 1,
                  borderColor: colors.border,
                  zIndex: 1000,
                  elevation: 5,
                  shadowColor: '#000',
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.25,
                  shadowRadius: 3.84
                }}>
                  {['all', 'pending', 'in_progress', 'completed', 'overdue'].map((status) => (
                    <Pressable
                      key={status}
                      onPress={() => {
                        setSelectedFilter(status as 'all' | 'pending' | 'in_progress' | 'completed' | 'overdue');
                        setShowStatusDropdown(false);
                      }}
                      style={{
                        paddingHorizontal: 12,
                        paddingVertical: 10,
                        borderBottomWidth: status !== 'overdue' ? 1 : 0,
                        borderBottomColor: colors.border
                      }}
                    >
                      <Text style={{
                        fontSize: 13,
                        color: selectedFilter === status ? colors.primary : colors.textPrimary,
                        fontWeight: selectedFilter === status ? '600' : '400'
                      }}>
                        {status === 'all' ? 'All Status' : status.replace('_', ' ').toUpperCase()}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              )}
            </View>
            
            <View style={{ flex: 1 }}>
              <Pressable
                onPress={() => {
                  setShowStatusDropdown(false);
                  setShowCategoryDropdown(!showCategoryDropdown);
                }}
                style={{
                  backgroundColor: colors.surfaceVariant,
                  borderRadius: 8,
                  paddingHorizontal: 12,
                  paddingVertical: 10,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  borderWidth: 1,
                  borderColor: selectedCategory !== 'all' ? colors.primary : colors.border
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                  <AppIcon name="grid" size={16} color={selectedCategory !== 'all' ? colors.primary : colors.textSecondary} />
                  <Text style={{
                    fontSize: 13,
                    color: selectedCategory !== 'all' ? colors.primary : colors.textPrimary,
                    marginLeft: 6,
                    fontWeight: selectedCategory !== 'all' ? '600' : '400'
                  }} numberOfLines={1}>
                    {selectedCategory === 'all' ? 'All Categories' : selectedCategory}
                  </Text>
                </View>
                <AppIcon name={(showCategoryDropdown ? 'chevron-up' : 'chevron-down') as any} size={14} color={colors.textSecondary} />
              </Pressable>
              
              {/* Category Dropdown */}
              {showCategoryDropdown && (
                <View style={{
                  position: 'absolute',
                  top: 45,
                  left: 0,
                  right: 0,
                  backgroundColor: colors.surface,
                  borderRadius: 8,
                  borderWidth: 1,
                  borderColor: colors.border,
                  zIndex: 1000,
                  elevation: 5,
                  shadowColor: '#000',
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.25,
                  shadowRadius: 3.84
                }}>
                  {['all', 'cleaning', 'shopping', 'maintenance', 'cooking', 'other'].map((category) => (
                    <Pressable
                      key={category}
                      onPress={() => {
                        setSelectedCategory(category);
                        setShowCategoryDropdown(false);
                      }}
                      style={{
                        paddingHorizontal: 12,
                        paddingVertical: 10,
                        borderBottomWidth: category !== 'other' ? 1 : 0,
                        borderBottomColor: colors.border
                      }}
                    >
                      <Text style={{
                        fontSize: 13,
                        color: selectedCategory === category ? colors.primary : colors.textPrimary,
                        fontWeight: selectedCategory === category ? '600' : '400'
                      }}>
                        {category === 'all' ? 'All Categories' : category.toUpperCase()}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              )}
            </View>
          </View>
        </View>
        
        {/* Advanced Filters Button - Full Width */}
        <Pressable
          onPress={() => setShowAdvancedFilters(true)}
          style={{
            backgroundColor: colors.surface,
            borderRadius: 12,
            paddingHorizontal: 16,
            paddingVertical: 12,
            borderWidth: 1,
            borderColor: (advancedFilters.dateRange || advancedFilters.pointsRange || (advancedFilters.assignees && advancedFilters.assignees.length > 0)) ? colors.primary : colors.border,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between'
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
            <AppIcon name="options" size={18} color={(advancedFilters.dateRange || advancedFilters.pointsRange || (advancedFilters.assignees && advancedFilters.assignees.length > 0)) ? colors.primary : colors.textSecondary} />
            <Text style={{
              fontSize: 14,
              color: (advancedFilters.dateRange || advancedFilters.pointsRange || (advancedFilters.assignees && advancedFilters.assignees.length > 0)) ? colors.primary : colors.textPrimary,
              marginLeft: 10,
              fontWeight: (advancedFilters.dateRange || advancedFilters.pointsRange || (advancedFilters.assignees && advancedFilters.assignees.length > 0)) ? '600' : '500'
            }}>
              Advanced Filters
            </Text>
            {(advancedFilters.dateRange || advancedFilters.pointsRange || (advancedFilters.assignees && advancedFilters.assignees.length > 0)) && (
              <View style={{
                width: 8,
                height: 8,
                borderRadius: 4,
                backgroundColor: colors.primary,
                marginLeft: 8
              }} />
            )}
          </View>
          {(advancedFilters.dateRange || advancedFilters.pointsRange || (advancedFilters.assignees && advancedFilters.assignees.length > 0)) ? (
            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                setAdvancedFilters({});
              }}
              style={{ padding: 4, marginLeft: 8 }}
            >
              <AppIcon name="close-circle" size={20} color={colors.textSecondary} />
            </Pressable>
          ) : (
            <AppIcon name="chevron-forward" size={16} color={colors.textSecondary} />
          )}
        </Pressable>
      </View>

      {/* Advanced Filters Modal */}
      <AdvancedFiltersModal
        visible={showAdvancedFilters}
        onClose={() => setShowAdvancedFilters(false)}
        onApply={(filters: SearchFilters) => {
          setAdvancedFilters({
            dateRange: filters.dateRange,
            pointsRange: filters.amountRange ? { min: filters.amountRange.min, max: filters.amountRange.max } : undefined,
            assignees: filters.assignees || [],
          });
          setShowAdvancedFilters(false);
        }}
        initialFilters={{
          dateRange: advancedFilters.dateRange,
          amountRange: advancedFilters.pointsRange,
          assignees: advancedFilters.assignees,
        }}
        availableCategories={['kitchen', 'bathroom', 'living_room', 'bedroom', 'general_cleaning', 'laundry', 'maintenance', 'outdoor', 'other']}
        showDateRange={true}
        showAmountRange={true}
        amountRangeLabel="Points Range"
        showCategoryFilter={false}
        showStatusFilter={false}
        showAssigneesFilter={true}
        availableAssignees={[
          ...(currentUser ? [{ id: currentUser.id, name: 'You' }] : []),
          ...friends
        ]}
      />

      {/* Tasks Section - Progressive disclosure */}
      <View style={{ marginBottom: 24 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <AppIcon name={'list' as any} size={20} color={colors.primary} />
            <Text style={{
              fontSize: 18,
              fontWeight: '700',
              color: colors.textPrimary,
              marginLeft: 8
            }}>
              My Tasks ({filteredTasks.length})
            </Text>
          </View>
          <Pressable
            onPress={() => setShowCompleted(!showCompleted)}
            style={{
              backgroundColor: colors.surfaceVariant,
              borderRadius: 8,
              paddingHorizontal: 12,
              paddingVertical: 8,
              borderWidth: 1,
              borderColor: colors.border,
              minHeight: 32,
              justifyContent: 'center'
            }}
          >
            <Text style={{
              fontSize: 12,
              fontWeight: '500',
              color: colors.textSecondary
            }}>
              {showCompleted ? 'Hide Completed' : 'Show Completed'}
            </Text>
          </Pressable>
        </View>
        
        {filteredTasks.length === 0 ? (
          <View style={{
            backgroundColor: colors.surface,
            borderRadius: 12,
            padding: 24,
            alignItems: 'center',
            borderWidth: 1,
            borderColor: colors.border
          }}>
            <AppIcon name={'list' as any} size={48} color={colors.textTertiary} />
            <Text style={{
              fontSize: 16,
              fontWeight: '600',
              marginTop: 12,
              color: colors.textPrimary,
              textAlign: 'center'
            }}>
              No tasks found
            </Text>
            <Text style={{
              fontSize: 14,
              color: colors.textSecondary,
              marginTop: 4,
              textAlign: 'center'
            }}>
              {searchQuery ? 'Try adjusting your search or filters' : 'Create your first task to get started'}
            </Text>
            <Pressable
              onPress={() => navigation.navigate('ChoreCreate')}
              style={{
                backgroundColor: colors.primary,
                borderRadius: 8,
                paddingHorizontal: 16,
                paddingVertical: 8,
                alignItems: 'center',
                marginTop: 12
              }}
            >
              <Text style={{
                fontSize: 12,
                fontWeight: '600',
                color: 'white'
              }}>
                Create Task
              </Text>
            </Pressable>
          </View>
        ) : (
          // ✅ FIX: Use a Map to ensure no duplicate IDs before rendering
          // Deduplicate by ID to prevent duplicate key errors
          Array.from(new Map(filteredTasks.map(chore => [chore.id, chore])).values())
            .filter((chore): chore is Chore => chore != null && typeof chore.id === 'string')
            .map((chore: Chore, index: number) => renderChoreCard(chore, index))
        )}
      </View>
        </ScrollView>

      {/* Completion Modal - Enhanced UX */}
      <Modal
        visible={showCompletionModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowCompletionModal(false)}
      >
        <View style={{
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center',
          backgroundColor: 'rgba(0,0,0,0.5)',
        }}>
          <BoldCard
            color={colors.modal}
            style={{
              width: '85%',
              alignItems: 'center',
              padding: 20
            }}
          >
            <Text style={{
              fontSize: 20,
              fontWeight: '700',
              color: colors.textPrimary,
              marginBottom: 16,
              textAlign: 'center'
            }}>
              Complete "{selectedChoreForProgress?.title}"
            </Text>
            
            <Text style={{
              fontSize: 16,
              color: colors.textSecondary,
              marginBottom: 20,
              textAlign: 'center'
            }}>
              Confirm that you've finished this task
            </Text>

            {/* Completion Photo Section */}
            <View style={{ width: '100%', marginBottom: 20 }}>
              <Text style={{
                fontSize: 14,
                fontWeight: '600',
                color: colors.textPrimary,
                marginBottom: 8,
                textAlign: 'center'
              }}>
                Add proof photo (optional)
              </Text>
              
              {completionPhoto ? (
                <View style={{ position: 'relative', marginBottom: 12 }}>
                  <Image
                    source={{ uri: completionPhoto }}
                    style={{
                      width: '100%',
                      height: 150,
                      borderRadius: 12,
                      backgroundColor: colors.surfaceVariant
                    }}
                    resizeMode="cover"
                  />
                  <Pressable
                    onPress={() => setCompletionPhoto(null)}
                    style={{
                      position: 'absolute',
                      top: 8,
                      right: 8,
                      backgroundColor: 'rgba(0, 0, 0, 0.7)',
                      borderRadius: 20,
                      width: 32,
                      height: 32,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <AppIcon name={'close' as any} size={20} color="white" />
                  </Pressable>
                </View>
              ) : (
                <Pressable
                  onPress={handleAddCompletionPhoto}
                  style={{
                    backgroundColor: colors.surfaceVariant,
                    borderRadius: 12,
                    padding: 16,
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderWidth: 2,
                    borderColor: colors.border,
                    borderStyle: 'dashed',
                    minHeight: 80
                  }}
                >
                  <AppIcon name={'camera' as any} size={24} color={colors.textSecondary} />
                  <Text style={{
                    fontSize: 14,
                    color: colors.textSecondary,
                    marginTop: 4,
                    textAlign: 'center'
                  }}>
                    Tap to add photo
                  </Text>
                </Pressable>
              )}
            </View>
            
            <View style={{ flexDirection: 'row', gap: 12, width: '100%' }}>
              <BoldActionButton
                title="Cancel"
                icon="close"
                color={colors.surfaceVariant}
                onPress={() => setShowCompletionModal(false)}
                size="medium"
                style={{ flex: 1 }}
              />
              <BoldActionButton
                title="Mark Complete"
                icon="checkmark-circle"
                color={colors.success}
                onPress={handleCompleteTask}
                size="medium"
                style={{ flex: 1 }}
              />
            </View>
          </BoldCard>
        </View>
      </Modal>
      
      {/* Long Press Menu Modal */}
      <Modal
        visible={!!longPressMenuChore}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setLongPressMenuChore(null)}
      >
        {longPressMenuChore && (
          <Pressable
            style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' }}
            onPress={() => setLongPressMenuChore(null)}
          >
            <Pressable
              style={{ backgroundColor: colors.surface, borderRadius: 16, padding: 8, minWidth: 200 }}
              onPress={(e) => e.stopPropagation()}
            >
              <Text style={{ fontSize: 18, fontWeight: '700', color: colors.textPrimary, padding: 16, paddingBottom: 8 }}>
                {longPressMenuChore.title}
              </Text>
              <View style={{ borderTopWidth: 1, borderTopColor: colors.border, marginTop: 8 }}>
                {longPressMenuChore.status === 'pending' && (
                  <Pressable
                    onPress={() => {
                      updateChore(longPressMenuChore.id, { status: 'in_progress' });
                      setLongPressMenuChore(null);
                      Alert.alert('✨ Task Started!', `You've started working on "${longPressMenuChore.title}".`);
                    }}
                    style={{ padding: 16, flexDirection: 'row', alignItems: 'center' }}
                  >
                    <AppIcon name="play" size={20} color={colors.primary} />
                    <Text style={{ fontSize: 16, color: colors.textPrimary, marginLeft: 12 }}>Start Task</Text>
                  </Pressable>
                )}
                {canEdit && (
                  <Pressable
                    onPress={() => {
                      handleEditChore(longPressMenuChore.id);
                      setLongPressMenuChore(null);
                    }}
                    style={{ padding: 16, flexDirection: 'row', alignItems: 'center' }}
                  >
                    <AppIcon name="create" size={20} color={colors.info} />
                    <Text style={{ fontSize: 16, color: colors.textPrimary, marginLeft: 12 }}>Edit</Text>
                  </Pressable>
                )}
                {userId && longPressMenuChore.assignedTo && longPressMenuChore.assignedTo !== userId && (
                  <Pressable
                    onPress={() => {
                      handleReassignChore(longPressMenuChore.id, longPressMenuChore.assignedTo || '');
                      setLongPressMenuChore(null);
                    }}
                    style={{ padding: 16, flexDirection: 'row', alignItems: 'center' }}
                  >
                    <AppIcon name="people" size={20} color={colors.warning} />
                    <Text style={{ fontSize: 16, color: colors.textPrimary, marginLeft: 12 }}>Reassign</Text>
                  </Pressable>
                )}
                {longPressMenuChore.status !== 'completed' && (longPressMenuChore.assignedTo === userId || longPressMenuChore.choreType === 'grab') && (
                  <Pressable
                    onPress={() => {
                      if (longPressMenuChore.status === 'in_progress') {
                        handleMarkComplete(longPressMenuChore);
                      } else {
                        handleCompleteChore(longPressMenuChore.id);
                      }
                      setLongPressMenuChore(null);
                    }}
                    style={{ padding: 16, flexDirection: 'row', alignItems: 'center' }}
                  >
                    <AppIcon name="checkmark-circle" size={20} color={colors.success} />
                    <Text style={{ fontSize: 16, color: colors.textPrimary, marginLeft: 12 }}>Complete</Text>
                  </Pressable>
                )}
                {longPressMenuChore.dueDate && longPressMenuChore.status !== 'completed' && (
                  <Pressable
                    onPress={() => {
                      Alert.alert(
                        'Snooze Chore',
                        'How long would you like to snooze this chore?',
                        [
                          { text: 'Cancel', style: 'cancel', onPress: () => setLongPressMenuChore(null) },
                          {
                            text: '1 hour',
                            onPress: () => {
                              const newDueDate = new Date(longPressMenuChore.dueDate!);
                              newDueDate.setHours(newDueDate.getHours() + 1);
                              updateChore(longPressMenuChore.id, { dueDate: newDueDate });
                              setLongPressMenuChore(null);
                              Alert.alert('✅ Snoozed', `"${longPressMenuChore.title}" has been snoozed for 1 hour.`);
                            }
                          },
                          {
                            text: '1 day',
                            onPress: () => {
                              const newDueDate = new Date(longPressMenuChore.dueDate!);
                              newDueDate.setDate(newDueDate.getDate() + 1);
                              updateChore(longPressMenuChore.id, { dueDate: newDueDate });
                              setLongPressMenuChore(null);
                              Alert.alert('✅ Snoozed', `"${longPressMenuChore.title}" has been snoozed for 1 day.`);
                            }
                          },
                          {
                            text: '3 days',
                            onPress: () => {
                              const newDueDate = new Date(longPressMenuChore.dueDate!);
                              newDueDate.setDate(newDueDate.getDate() + 3);
                              updateChore(longPressMenuChore.id, { dueDate: newDueDate });
                              setLongPressMenuChore(null);
                              Alert.alert('✅ Snoozed', `"${longPressMenuChore.title}" has been snoozed for 3 days.`);
                            }
                          }
                        ]
                      );
                    }}
                    style={{ padding: 16, flexDirection: 'row', alignItems: 'center' }}
                  >
                    <AppIcon name="time" size={20} color={colors.warning} />
                    <Text style={{ fontSize: 16, color: colors.textPrimary, marginLeft: 12 }}>Snooze</Text>
                  </Pressable>
                )}
                {userId && longPressMenuChore.createdBy === userId && (
                  <Pressable
                    onPress={() => {
                      handleDeleteChore(longPressMenuChore.id, longPressMenuChore.title);
                      setLongPressMenuChore(null);
                    }}
                    style={{ padding: 16, flexDirection: 'row', alignItems: 'center', borderTopWidth: 1, borderTopColor: colors.border, marginTop: 8 }}
                  >
                    <AppIcon name="trash" size={20} color={colors.error} />
                    <Text style={{ fontSize: 16, color: colors.error, marginLeft: 12 }}>Delete</Text>
                  </Pressable>
                )}
              </View>
            </Pressable>
          </Pressable>
        )}
      </Modal>

      {/* Photo Modal - Smooth Transition */}
      <Modal
        visible={showPhotoModal.visible}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setShowPhotoModal({ visible: false, uri: '' })}
      >
        <View style={{
          flex: 1,
          backgroundColor: 'rgba(0,0,0,0.9)',
          justifyContent: 'center',
          alignItems: 'center',
        }}>
          <Pressable
            style={{ flex: 1, width: '100%', justifyContent: 'center', alignItems: 'center' }}
            onPress={() => setShowPhotoModal({ visible: false, uri: '' })}
          >
            <Image
              source={{ uri: showPhotoModal.uri }}
              style={{
                width: '90%',
                height: '70%',
                borderRadius: 12,
              }}
              resizeMode="contain"
            />
          </Pressable>
          
          <Pressable
            onPress={() => setShowPhotoModal({ visible: false, uri: '' })}
            style={{
              position: 'absolute',
              top: 50,
              right: 20,
              backgroundColor: 'rgba(0, 0, 0, 0.7)',
              borderRadius: 20,
              width: 40,
              height: 40,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <AppIcon name={'close' as any} size={24} color="white" />
          </Pressable>
        </View>
      </Modal>
      
      {/* Auto-Rotation Modal */}
      <Modal
        visible={showAutoRotationModal}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <ChoreAutoRotationManager
          groupId={userId || ''} // ✅ SECURITY: Use authenticated userId
          onClose={() => setShowAutoRotationModal(false)}
        />
      </Modal>
      
    </View>
  );
});

export default ChoresScreen;