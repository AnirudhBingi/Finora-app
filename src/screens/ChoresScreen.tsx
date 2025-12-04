import React, { useState, useEffect, memo, useCallback, useMemo } from 'react';
import { View, Text, Pressable, Alert, TextInput, Modal, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import { RootStackParamList } from '../types';
import { useUserStore } from '../state/useUserStore';
import { useChoreStore } from '../state/useChoreStore';
import { useExpenseStore } from '../state/useExpenseStore';
import { Chore } from '../types';
// Optimized imports to avoid Metro resolver warnings
import { format } from 'date-fns/format';
import { differenceInDays } from 'date-fns/differenceInDays';
import { isToday } from 'date-fns/isToday';
import { isTomorrow } from 'date-fns/isTomorrow';
import { isYesterday } from 'date-fns/isYesterday';
import Animated, { FadeInUp, SlideInRight } from 'react-native-reanimated';
// import AddChoreModal from './AddChoreModal';
import ChoreAutoRotationManager from '../components/ChoreAutoRotationManager';
import TopBar from '../components/TopBar';

// NEW: Import Bold Design System with thoughtful UX approach
import { useTheme } from '../context/ThemeContext';
import { ListLayout } from '../components/EnhancedScreenLayout';
import { 
  SectionHeader,
  BoldCard,
  BoldActionButton
} from '../components/UIComponents';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

const ChoresScreen = memo(function ChoresScreen() {
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<RouteProp<RootStackParamList, 'Chores'>>();
  const { currentUser, friends, loadFriendsFromFirebase } = useUserStore();
  const { chores, completeChore, updateChore, deleteChore, claimGrabTask, acceptGrabTask } = useChoreStore();
  const { groups } = useExpenseStore();
  
  // NEW: Use theme context for consistent theming
  const { colors } = useTheme();
  
  // Enhanced state management
  const [selectedFilter, setSelectedFilter] = useState<'all' | 'pending' | 'in_progress' | 'completed' | 'overdue'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [showCompleted, setShowCompleted] = useState(false);
  const [showProgressModal, setShowProgressModal] = useState(false);
  const [selectedChoreForProgress, setSelectedChoreForProgress] = useState<Chore | null>(null);
  const [progressValue, setProgressValue] = useState(0);
  const [showStatusDropdown, setShowStatusDropdown] = useState(false);
  const [showCategoryDropdown, setShowCategoryDropdown] = useState(false);
  const [showAddChoreModal, setShowAddChoreModal] = useState(false);
  const [showAutoRotationModal, setShowAutoRotationModal] = useState(false);
  
  // NEW: Progressive disclosure state
  const [expandedChoreId, setExpandedChoreId] = useState<string | null>(null);

  // Auto-open AddChoreModal if route param indicates it and user is loaded
  useEffect(() => {
    if (route.params?.openAdd && currentUser) {
      navigation.navigate('ChoreCreate');
    }
  }, [route.params?.openAdd, currentUser, navigation]);

  // Ensure friends are loaded from Firebase
  useEffect(() => {
    if (currentUser && friends.length === 0) {
      loadFriendsFromFirebase();
    }
  }, [currentUser, friends.length, loadFriendsFromFirebase]);

  // Enhanced Analytics with better calculations - Unified task view (Memoized)
  const allMyTasks = useMemo(() => {
    return chores.filter(chore => 
      chore.assignedTo === currentUser?.id || 
      chore.createdBy === currentUser?.id ||
      (chore.groupId && groups.find(g => g.id === chore.groupId)?.members.includes(currentUser?.id || ''))
    );
  }, [chores, currentUser?.id, groups]);
  
  // Enhanced filtering with better search (Memoized)
  const getFilteredChores = useCallback((choreList: Chore[]) => {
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
  }, [selectedFilter, selectedCategory, searchQuery, showCompleted]);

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
  const getStatusIcon = (status: string): keyof typeof Ionicons.glyphMap => {
    const icons: Record<string, keyof typeof Ionicons.glyphMap> = {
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

  // Enhanced edit chore functionality
  const handleEditChore = (choreId: string) => {
    const chore = chores.find(c => c.id === choreId);
    if (!chore) return;
    
    // Navigate to EditChoreScreen with the chore ID
    (navigation as any).navigate('EditChore', { choreId });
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
            } catch {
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
            } catch {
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


  // Enhanced progress tracking
  const handleStartProgress = (chore: Chore) => {
    setSelectedChoreForProgress(chore);
    setProgressValue(0);
    setShowProgressModal(true);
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

  // NEW: Progressive disclosure chore card with ergonomic design
  const renderChoreCard = (chore: Chore, index: number) => {
    const isExpanded = expandedChoreId === chore.id;
    const isGrabTask = chore.grabStatus && chore.grabStatus !== 'available';
    const canEdit = chore.createdBy === currentUser?.id;
    const canDelete = chore.createdBy === currentUser?.id;
    
    // Determine primary action based on task status
    const getPrimaryAction = () => {
      if (isGrabTask) {
        if (chore.grabStatus === 'available') {
          return {
            title: 'Claim Task',
            icon: 'hand-left' as keyof typeof Ionicons.glyphMap,
            color: colors.accent,
            onPress: () => handleClaimGrabTask(chore.id)
          };
        } else if (chore.grabStatus === 'claimed') {
          return {
            title: 'Accept',
            icon: 'checkmark' as keyof typeof Ionicons.glyphMap,
            color: colors.success,
            onPress: () => handleAcceptGrabTask(chore.id)
          };
        } else if (chore.grabStatus === 'accepted') {
          return {
            title: 'Complete',
            icon: 'checkmark-circle' as keyof typeof Ionicons.glyphMap,
            color: colors.success,
            onPress: () => handleCompleteChore(chore.id)
          };
        }
      } else {
        if (chore.status === 'pending') {
          return {
            title: 'Start Task',
            icon: 'play' as keyof typeof Ionicons.glyphMap,
            color: colors.primary,
            onPress: () => {
              updateChore(chore.id, { status: 'in_progress' });
              Alert.alert('✨ Task Started!', `You've started working on "${chore.title}". Good luck!`);
            }
          };
        } else if (chore.status === 'in_progress') {
          return {
            title: 'Track Progress',
            icon: 'trending-up' as keyof typeof Ionicons.glyphMap,
            color: colors.accent,
            onPress: () => handleStartProgress(chore)
          };
        } else if (chore.status !== 'completed') {
          return {
            title: 'Complete',
            icon: 'checkmark-circle' as keyof typeof Ionicons.glyphMap,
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
        <BoldCard
          color={colors.surface}
          onPress={() => setExpandedChoreId(isExpanded ? null : chore.id)}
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
                  <Ionicons name={getStatusIcon(chore.status)} size={16} color={getStatusColor(chore.status)} />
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
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                <Ionicons name="calendar" size={14} color={colors.textTertiary} />
                <Text style={{
                  fontSize: 12,
                  color: colors.textTertiary,
                  marginLeft: 4
                }}>
                  {formatDueDate(chore.dueDate || new Date())}
                </Text>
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
              <Ionicons 
                name={isExpanded ? 'chevron-up' : 'chevron-down'} 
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
                {chore.assignedTo !== currentUser?.id && (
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
                        onPress={() => {
                          Alert.alert(
                            'Task Details',
                            `Title: ${chore.title}\nDescription: ${chore.description || 'No description'}\nCategory: ${chore.category}\nPoints: ${chore.points}\nStatus: ${chore.status}\nDue: ${formatDueDate(chore.dueDate || new Date())}`,
                            [{ text: 'OK' }]
                          );
                        }}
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
                  <Ionicons name="information-circle" size={16} color={colors.textSecondary} />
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
                      <Ionicons name="person" size={14} color={colors.textTertiary} />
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
                      {friends.find(f => f.id === chore.assignedTo)?.name || 'Unknown'}
                    </Text>
                  </View>
                  
                  <View style={{ 
                    flexDirection: 'row', 
                    justifyContent: 'space-between', 
                    alignItems: 'center',
                    paddingVertical: 4
                  }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <Ionicons name="create" size={14} color={colors.textTertiary} />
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
                      {friends.find(f => f.id === chore.createdBy)?.name || 'Unknown'}
                    </Text>
                  </View>
                  
                  <View style={{ 
                    flexDirection: 'row', 
                    justifyContent: 'space-between', 
                    alignItems: 'center',
                    paddingVertical: 4
                  }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <Ionicons name="time" size={14} color={colors.textTertiary} />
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
                      <Ionicons name="flag" size={14} color={colors.textTertiary} />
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
            </Animated.View>
          )}
        </BoldCard>
      </Animated.View>
    );
  };

  // NEW: Streamlined quick actions for essential chore operations
  const quickActions = [
    {
      title: "Add Task",
      subtitle: "Create new chore",
      icon: "add-circle" as keyof typeof Ionicons.glyphMap,
      color: colors.primary,
      onPress: () => navigation.navigate('ChoreCreate')
    },
    {
      title: "Quick Add",
      subtitle: "Common chores",
      icon: "flash" as keyof typeof Ionicons.glyphMap,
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
    }
  ];

  // Close dropdowns when tapping outside
  const closeDropdowns = () => {
    setShowStatusDropdown(false);
    setShowCategoryDropdown(false);
  };

  return (
    <ListLayout pageContext="Chores" topBarType="chore" topBarProps={{
      showAddButton: true,
      showFilterButton: true,
      showCalendarButton: true,
      showProgress: true,
      completedCount: chores.filter(c => c.status === 'completed').length,
      totalCount: chores.length,
      onAddPress: () => setShowAddModal(true),
      onFilterPress: () => {/* Add filter logic */},
      onCalendarPress: () => {/* Add calendar logic */}
    }}>

      <Pressable style={{ flex: 1 }} onPress={closeDropdowns}>
        <ScrollView showsVerticalScrollIndicator={false}>
      {/* Quick Actions - Primary actions for task management */}
      <View style={{ marginBottom: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
          <Ionicons name="flash" size={18} color={colors.primary} />
          <Text style={{
            fontSize: 16,
            fontWeight: '700',
            color: colors.textPrimary,
            marginLeft: 8
          }}>
            Quick Actions
          </Text>
        </View>
        <View style={{ flexDirection: 'row', gap: 12, justifyContent: 'center' }}>
          {quickActions.map((action, index) => (
            <Pressable
              key={index}
              onPress={action.onPress}
              style={{
                flex: 1,
                maxWidth: 150,
                backgroundColor: action.color,
                borderRadius: 12,
                padding: 16,
                alignItems: 'center',
                justifyContent: 'center',
                minHeight: 70,
                borderWidth: 1,
                borderColor: action.color + '40',
                shadowColor: action.color,
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.1,
                shadowRadius: 4,
                elevation: 2
              }}
            >
              <Ionicons name={action.icon} size={20} color="white" />
              <Text style={{
                fontSize: 12,
                fontWeight: '600',
                color: 'white',
                marginTop: 8,
                textAlign: 'center',
                lineHeight: 16
              }}>
                {action.title}
              </Text>
              <Text style={{
                fontSize: 10,
                color: 'rgba(255,255,255,0.8)',
                textAlign: 'center',
                marginTop: 2,
                lineHeight: 12
              }}>
                {action.subtitle}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {/* Enhanced Stats Cards - Better visual hierarchy */}
      <View style={{ marginBottom: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
          <Ionicons name="analytics" size={18} color={colors.accent} />
          <Text style={{
            fontSize: 16,
            fontWeight: '700',
            color: colors.textPrimary,
            marginLeft: 8
          }}>
            Your Progress
          </Text>
        </View>
        
        <View style={{ flexDirection: 'row', gap: 8 }}>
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
                <Ionicons name="trophy" size={20} color={colors.success} />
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
                <Ionicons name="star" size={20} color={colors.warning} />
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
                <Ionicons name="medal" size={20} color={colors.accent} />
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

      {/* Search and Filter - Streamlined UX */}
      <View style={{ marginBottom: 16 }}>
        <View style={{
          backgroundColor: colors.surface,
          borderRadius: 12,
          padding: 12,
          borderWidth: 1,
          borderColor: colors.border
        }}>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1 }}>
              <Pressable
                onPress={() => setShowStatusDropdown(!showStatusDropdown)}
                style={{
                  backgroundColor: colors.surfaceVariant,
                  borderRadius: 12,
                  paddingHorizontal: 16,
                  paddingVertical: 12,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  borderWidth: 1,
                  borderColor: colors.border
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Ionicons name="help-circle" size={16} color={colors.textSecondary} />
                  <Text style={{
                    fontSize: 14,
                    color: colors.textPrimary,
                    marginLeft: 8
                  }}>
                    {selectedFilter === 'all' ? 'All Status' : selectedFilter.replace('_', ' ')}
                  </Text>
                </View>
                <Ionicons name={showStatusDropdown ? "chevron-up" : "chevron-down"} size={16} color={colors.textSecondary} />
              </Pressable>
              
              {/* Status Dropdown */}
              {showStatusDropdown && (
                <View style={{
                  position: 'absolute',
                  top: 50,
                  left: 0,
                  right: 0,
                  backgroundColor: colors.surface,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: colors.border,
                  zIndex: 1000,
                  elevation: 5
                }}>
                  {['all', 'pending', 'in_progress', 'completed', 'overdue'].map((status) => (
                    <Pressable
                      key={status}
                      onPress={() => {
                        setSelectedFilter(status as 'all' | 'pending' | 'in_progress' | 'completed' | 'overdue');
                        setShowStatusDropdown(false);
                      }}
                      style={{
                        paddingHorizontal: 16,
                        paddingVertical: 12,
                        borderBottomWidth: status !== 'overdue' ? 1 : 0,
                        borderBottomColor: colors.border
                      }}
                    >
                      <Text style={{
                        fontSize: 14,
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
                onPress={() => setShowCategoryDropdown(!showCategoryDropdown)}
                style={{
                  backgroundColor: colors.surfaceVariant,
                  borderRadius: 12,
                  paddingHorizontal: 16,
                  paddingVertical: 12,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  borderWidth: 1,
                  borderColor: colors.border
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Ionicons name="list" size={16} color={colors.textSecondary} />
                  <Text style={{
                    fontSize: 14,
                    color: colors.textPrimary,
                    marginLeft: 8
                  }}>
                    {selectedCategory === 'all' ? 'All Categories' : selectedCategory}
                  </Text>
                </View>
                <Ionicons name={showCategoryDropdown ? "chevron-up" : "chevron-down"} size={16} color={colors.textSecondary} />
              </Pressable>
              
              {/* Category Dropdown */}
              {showCategoryDropdown && (
                <View style={{
                  position: 'absolute',
                  top: 50,
                  left: 0,
                  right: 0,
                  backgroundColor: colors.surface,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: colors.border,
                  zIndex: 1000,
                  elevation: 5
                }}>
                  {['all', 'cleaning', 'shopping', 'maintenance', 'cooking', 'other'].map((category) => (
                    <Pressable
                      key={category}
                      onPress={() => {
                        setSelectedCategory(category);
                        setShowCategoryDropdown(false);
                      }}
                      style={{
                        paddingHorizontal: 16,
                        paddingVertical: 12,
                        borderBottomWidth: category !== 'other' ? 1 : 0,
                        borderBottomColor: colors.border
                      }}
                    >
                      <Text style={{
                        fontSize: 14,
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
      </View>

      {/* Tasks Section - Progressive disclosure */}
      <View style={{ marginBottom: 24 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <Text style={{
            fontSize: 18,
            fontWeight: '700',
            color: colors.textPrimary
          }}>
            My Tasks ({filteredTasks.length})
          </Text>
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
            <Ionicons name="list" size={48} color={colors.textTertiary} />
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
          filteredTasks.map((chore: Chore, index: number) => renderChoreCard(chore, index))
        )}
      </View>
        </ScrollView>
      </Pressable>

      {/* Progress Modal - Enhanced UX */}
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
          <BoldCard
            color={colors.modal}
            style={{
              width: '80%',
              alignItems: 'center',
              padding: 16 // Reduced from 24 for better screen utilization
            }}
          >
            <Text style={{
              fontSize: 20,
              fontWeight: '700',
              color: colors.textPrimary,
              marginBottom: 16,
              textAlign: 'center'
            }}>
              Track Progress for "{selectedChoreForProgress?.title}"
            </Text>
            
            <View style={{ 
              width: '100%', 
              height: 12, 
              backgroundColor: colors.surfaceVariant, 
              borderRadius: 6, 
              overflow: 'hidden',
              marginBottom: 16
            }}>
              <View style={{ 
                width: `${progressValue}%`, 
                height: '100%', 
                backgroundColor: colors.accent, 
                borderRadius: 6 
              }} />
            </View>
            
            <Text style={{
              fontSize: 16,
              fontWeight: '600',
              color: colors.textPrimary,
              marginBottom: 20
            }}>
              {progressValue}%
            </Text>
            
            <View style={{ flexDirection: 'row', marginBottom: 20, gap: 12 }}>
              <BoldActionButton
                title=""
                icon="arrow-back"
                color={colors.info}
                onPress={() => setProgressValue(prev => Math.max(0, prev - 10))}
                size="small"
              />
              <BoldActionButton
                title=""
                icon="arrow-forward"
                color={colors.info}
                onPress={() => setProgressValue(prev => Math.min(100, prev + 10))}
                size="small"
              />
            </View>
            
            <BoldActionButton
              title="Save Progress"
              icon="save"
              color={colors.accent}
              onPress={handleSaveProgress}
              size="medium"
            />
            
            <Pressable
              onPress={() => setShowProgressModal(false)}
              style={{
                paddingVertical: 12,
                paddingHorizontal: 16, // Reduced from 24 for better screen utilization
                borderRadius: 12,
                borderWidth: 1,
                borderColor: colors.border
              }}
            >
              <Text style={{
                fontSize: 14,
                fontWeight: '500',
                color: colors.textSecondary,
                textAlign: 'center'
              }}>
                Cancel
              </Text>
            </Pressable>
          </BoldCard>
        </View>
      </Modal>

      {/* Add Chore Modal replaced by wizard screen */}

      {/* Auto-Rotation Modal */}
      <Modal
        visible={showAutoRotationModal}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <ChoreAutoRotationManager
          groupId={currentUser?.id || ''} // Using user ID as group ID for now
          onClose={() => setShowAutoRotationModal(false)}
        />
      </Modal>
    </ListLayout>
  );
});

export default ChoresScreen;