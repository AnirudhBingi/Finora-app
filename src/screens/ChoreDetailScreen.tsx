import React, { useCallback, useEffect, useMemo } from 'react';
import { View, Text, ScrollView, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRoute, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import TopBar from '../components/TopBar';
import { useTheme } from '../context/ThemeContext';
import AppIcon from '../components/AppIcon';
import { BoldCard, BoldActionButton, SectionHeader } from '../components/UIComponents';

import { useChoreStore } from '../state/useChoreStore';
import { useSharedExpenseStore } from '../state/stores/useSharedExpenseStore';
import { useProfileStore } from '../state/stores/useProfileStore';
import { useFriendsStore } from '../state/stores/useFriendsStore';
import { useGroupStore } from '../state/stores/useGroupStore';
import { getCurrentUserId } from '../utils/authUtils';

import { ChoreDetailRouteProp, ChoreDetailScreenNavigationProp } from '../types/navigation';
import { Expense, Chore } from '../types';

function formatDate(value?: Date): string {
  if (!value) {
    return 'No due date';
  }

  try {
    const date = value instanceof Date ? value : new Date(value);
    if (isNaN(date.getTime())) {
      return 'No due date';
    }

    return date.toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  } catch {
    return 'No due date';
  }
}

function getStatusMeta(status: Chore['status']) {
  switch (status) {
    case 'pending':
      return { label: 'Pending', color: '#F59E0B', icon: 'time' as const };
    case 'in_progress':
      return { label: 'In Progress', color: '#3B82F6', icon: 'play' as const };
    case 'completed':
      return { label: 'Completed', color: '#10B981', icon: 'checkmark-circle' as const };
    case 'overdue':
      return { label: 'Overdue', color: '#EF4444', icon: 'warning' as const };
    default:
      return { label: status, color: '#6B7280', icon: 'help-circle' as const };
  }
}

function priorityMeta(priority?: Chore['priorityLevel']) {
  switch (priority) {
    case 'urgent':
      return { label: 'Urgent', color: '#EF4444' };
    case 'high':
      return { label: 'High', color: '#F97316' };
    case 'medium':
      return { label: 'Medium', color: '#3B82F6' };
    case 'low':
      return { label: 'Low', color: '#6B7280' };
    default:
      return { label: 'Not set', color: '#9CA3AF' };
  }
}

function formatDuration(minutes?: number): string {
  if (!minutes || minutes <= 0) {
    return 'Not provided';
  }
  if (minutes < 60) {
    return `${minutes} min`;
  }
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins ? `${hrs}h ${mins}m` : `${hrs}h`;
}

const ChoreDetailScreen: React.FC = () => {
  const route = useRoute<ChoreDetailRouteProp>();
  const navigation = useNavigation<ChoreDetailScreenNavigationProp>();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();

  const userId = getCurrentUserId();

  const { choreId } = route.params;

  const {
    chores,
    completeChore,
    updateChore,
    deleteChore,
    claimGrabTask,
    acceptGrabTask,
  } = useChoreStore();

  const { expenses } = useSharedExpenseStore();
  const { friends } = useFriendsStore();
  const { users } = useProfileStore();
  const { groups } = useGroupStore();

  const chore = useMemo(
    () => chores.find((item) => item.id === choreId),
    [chores, choreId],
  );

  useEffect(() => {
    if (!chore) {
      navigation.goBack();
    }
  }, [chore, navigation]);

  const assignedUserName = useMemo(() => {
    if (!chore?.assignedTo) {
      return 'Unassigned';
    }
    const friend = friends.find((f) => f.id === chore.assignedTo);
    if (friend?.name) return friend.name;

    const user = users.find((u) => u.id === chore.assignedTo);
    return user?.name ?? 'Unknown';
  }, [chore?.assignedTo, friends, users]);

  const group = useMemo(
    () => (chore?.groupId ? groups.find((g) => g.id === chore.groupId) : undefined),
    [chore?.groupId, groups],
  );

  const rewardExpenses = useMemo<Expense[]>(() => {
    if (!chore) return [];
    return (expenses || []).filter(
      (expense) => expense.isChoreReward && expense.choreId === chore.id,
    );
  }, [expenses, chore]);

  const statusInfo = getStatusMeta(chore?.status ?? 'pending');
  const priorityInfo = priorityMeta(chore?.priorityLevel);

  const handleComplete = useCallback(async () => {
    if (!chore || !userId) {
      return;
    }
    try {
      await completeChore(chore.id, userId);
      Alert.alert('🎉 Task Completed', `Great job finishing “${chore.title}”!`);
    } catch (error) {
      Alert.alert('Completion Failed', 'Unable to complete the chore. Please try again.');
    }
  }, [chore, completeChore, userId]);

  const handleReopen = useCallback(async () => {
    if (!chore) return;
    try {
      await updateChore(chore.id, {
        status: 'pending',
        completedAt: undefined,
        completedBy: undefined,
      });
      Alert.alert('Task Reopened', 'This chore has been moved back to pending.');
    } catch (error) {
      Alert.alert('Update Failed', 'Unable to reopen the chore. Please try again.');
    }
  }, [chore, updateChore]);

  const handleEdit = useCallback(() => {
    if (!chore) return;
    navigation.navigate('EditChore', { choreId: chore.id });
  }, [chore, navigation]);

  const handleDelete = useCallback(() => {
    if (!chore) return;
    Alert.alert(
      'Delete Chore',
      `Are you sure you want to delete “${chore.title}”? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteChore(chore.id);
              navigation.goBack();
            } catch (error) {
              Alert.alert('Delete Failed', 'Unable to delete the chore. Please try again.');
            }
          },
        },
      ],
    );
  }, [chore, deleteChore, navigation]);

  const handleReassign = useCallback(() => {
    if (!chore) return;
    const availableMembers = friends.filter((friend) => friend.id !== chore.assignedTo);

    if (!availableMembers.length) {
      Alert.alert('No Members Available', 'There are no other members available to reassign this task.');
      return;
    }

    Alert.alert(
      'Reassign Task',
      'Select a new assignee:',
      [
        ...availableMembers.map((member) => ({
          text: member.name,
          onPress: () => {
            updateChore(chore.id, { assignedTo: member.id });
            Alert.alert('Task Reassigned', `“${chore.title}” has been reassigned to ${member.name}.`);
          },
        })),
        { text: 'Cancel', style: 'cancel' },
      ],
    );
  }, [chore, friends, updateChore]);

  const handleClaimGrabTask = useCallback(async () => {
    if (!chore || !userId) {
      Alert.alert('Error', 'Please log in to claim this task.');
      return;
    }

    try {
      await claimGrabTask(chore.id, userId);
      Alert.alert('✅ Task Claimed', 'You are now responsible for this task.');
    } catch (error) {
      Alert.alert('Claim Failed', 'Unable to claim the task. Please try again.');
    }
  }, [chore, claimGrabTask, userId]);

  const handleAcceptGrabTask = useCallback(async () => {
    if (!chore || !userId) {
      Alert.alert('Error', 'Please log in to accept this task.');
      return;
    }

    try {
      await acceptGrabTask(chore.id, userId);
      Alert.alert('✅ Task Accepted', 'You can now start working on this task.');
    } catch (error) {
      Alert.alert('Accept Failed', 'Unable to accept the task. Please try again.');
    }
  }, [chore, acceptGrabTask, userId]);

  const canEdit = chore && userId && chore.createdBy === userId;
  const isCompleted = chore?.status === 'completed';
  const isGrabTask = chore?.choreType === 'grab';

  const totalRewardAmount = useMemo(() => {
    return rewardExpenses.reduce((sum, expense) => sum + (expense.amount ?? 0), 0);
  }, [rewardExpenses]);

  const primaryAction = useMemo(() => {
    if (!chore) {
      return null;
    }

    if (isGrabTask) {
      if (chore.grabStatus === 'available') {
        return {
          title: 'Claim Task',
          icon: 'hand-left' as const,
          color: colors.accent,
          onPress: handleClaimGrabTask,
        };
      }
      if (chore.grabStatus === 'claimed') {
        return {
          title: 'Accept Task',
          icon: 'checkmark' as const,
          color: colors.success,
          onPress: handleAcceptGrabTask,
        };
      }
      if (chore.grabStatus === 'accepted') {
        return {
          title: 'Mark Complete',
          icon: 'checkmark-circle' as const,
          color: colors.success,
          onPress: handleComplete,
        };
      }
    }

    if (!isCompleted) {
      return {
        title: 'Mark Complete',
        icon: 'checkmark-circle' as const,
        color: colors.success,
        onPress: handleComplete,
      };
    }

    return {
      title: 'Reopen Task',
      icon: 'refresh' as const,
      color: colors.warning,
      onPress: handleReopen,
    };
  }, [
    chore,
    colors.accent,
    colors.success,
    colors.warning,
    handleAcceptGrabTask,
    handleClaimGrabTask,
    handleComplete,
    handleReopen,
    isCompleted,
    isGrabTask,
  ]);

  if (!chore) {
    return null;
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <TopBar
        variant="screen"
        title="Chore Details"
        subtitle={chore.title}
        contextActions={[
          ...(canEdit
            ? [
                {
                  key: 'edit',
                  icon: 'create',
                  label: 'Edit',
                  onPress: handleEdit,
                },
              ]
            : []),
          ...(canEdit
            ? [
                {
                  key: 'delete',
                  icon: 'trash',
                  label: 'Delete',
                  destructive: true,
                  onPress: handleDelete,
                },
              ]
            : []),
        ]}
      />

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 24,
          paddingBottom: Math.max((insets?.bottom || 0) + 120, 200),
        }}
      >
        <View>
          {/* Status summary card */}
          <BoldCard
            color={colors.surface}
            style={{
              padding: 16,
              marginBottom: 20,
              borderLeftWidth: 4,
              borderLeftColor: statusInfo.color,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
              <View
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 18,
                  backgroundColor: statusInfo.color + '20',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: 12,
                }}
              >
                <AppIcon name={statusInfo.icon} size={18} color={statusInfo.color} />
              </View>
              <View>
                <Text style={{ fontSize: 18, fontWeight: '700', color: colors.textPrimary }}>
                  {chore.title}
                </Text>
                <Text style={{ fontSize: 13, color: colors.textSecondary }}>{statusInfo.label}</Text>
              </View>
            </View>

            {chore.description ? (
              <Text style={{ fontSize: 14, color: colors.textSecondary, lineHeight: 20, marginBottom: 12 }}>
                {chore.description}
              </Text>
            ) : null}

            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
              <InfoChip icon="calendar" label="Due" value={formatDate(chore.dueDate)} />
              <InfoChip icon="star" label="Points" value={`${chore.points}`} />
              <InfoChip icon="flag" label="Priority" value={priorityInfo.label} tint={priorityInfo.color} />
              {chore.recurringPattern ? (
                <InfoChip
                  icon="repeat"
                  label="Recurs"
                  value={chore.recurringPattern.replace('_', ' ')}
                />
              ) : null}
            </View>
          </BoldCard>

          {/* Assignment + metadata */}
          <SectionHeader
            title="Assignment"
            subtitle="Who owns this chore and when it was created"
          />
          <BoldCard color={colors.surface} style={{ padding: 16, marginBottom: 20 }}>
            <InfoRow
              icon="person"
              label="Assigned to"
              value={assignedUserName}
            />
            <InfoRow
              icon="people"
              label="Group"
              value={group?.name ?? 'Unassigned group'}
            />
            <InfoRow
              icon="time"
              label="Created"
              value={formatDate(chore.createdAt)}
            />
            <InfoRow
              icon="construct"
              label="Created by"
              value={
                friends.find((f) => f.id === chore.createdBy)?.name ||
                users.find((u) => u.id === chore.createdBy)?.name ||
                (chore.createdBy === userId ? 'You' : 'Unknown')
              }
            />
            <InfoRow
              icon="stopwatch"
              label="Estimated duration"
              value={formatDuration(chore.estimatedDuration)}
            />
            {chore.actualDuration ? (
              <InfoRow
                icon="timer"
                label="Actual duration"
                value={formatDuration(chore.actualDuration)}
              />
            ) : null}
            {chore.tags?.length ? (
              <View style={{ marginTop: 12 }}>
                <Text style={{ fontSize: 12, color: colors.textSecondary, marginBottom: 8 }}>
                  Tags
                </Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {chore.tags.map((tag) => (
                    <View
                      key={tag}
                      style={{
                        borderRadius: 12,
                        backgroundColor: colors.surfaceVariant,
                        paddingHorizontal: 12,
                        paddingVertical: 6,
                      }}
                    >
                      <Text style={{ fontSize: 12, color: colors.textSecondary }}>#{tag}</Text>
                    </View>
                  ))}
                </View>
              </View>
            ) : null}
          </BoldCard>

          {/* Reward history */}
          <SectionHeader
            title="Reward History"
            subtitle={
              rewardExpenses.length
                ? `Total rewards: $${totalRewardAmount.toFixed(2)}`
                : 'No rewards have been logged yet'
            }
          />
          {rewardExpenses.length ? (
            <View style={{ gap: 12, marginBottom: 24 }}>
              {rewardExpenses.map((expense) => (
                <BoldCard
                  key={expense.id}
                  color={colors.surface}
                  style={{
                    padding: 16,
                    borderLeftWidth: 4,
                    borderLeftColor: colors.success,
                  }}
                >
                  <InfoRow
                    icon="cash"
                    label="Amount"
                    value={`$${expense.amount.toFixed(2)}`}
                  />
                  <InfoRow
                    icon="calendar"
                    label="Paid on"
                    value={formatDate(expense.createdAt)}
                  />
                  <InfoRow
                    icon="card"
                    label="Currency"
                    value={expense.currency}
                  />
                </BoldCard>
              ))}
            </View>
          ) : (
            <BoldCard
              color={colors.surface}
              style={{ padding: 16, marginBottom: 24, borderStyle: 'dashed', borderWidth: 1, borderColor: colors.border }}
            >
              <Text style={{ fontSize: 14, color: colors.textSecondary }}>
                No rewards have been issued for this chore yet. Complete the task to trigger automatic reward payouts.
              </Text>
            </BoldCard>
          )}

          {/* Verification & notes */}
          <SectionHeader
            title="Verification & Notes"
            subtitle="Review verification settings and any moderator notes"
          />
          <BoldCard color={colors.surface} style={{ padding: 16, marginBottom: 24 }}>
            <InfoRow
              icon="shield-checkmark"
              label="Verification type"
              value={chore.verificationType ? chore.verificationType.replace('_', ' ') : 'Auto'}
            />
            <InfoRow
              icon="document-text"
              label="Verification status"
              value={chore.verificationStatus ?? 'Not required'}
            />
            {chore.verificationComments ? (
              <View style={{ marginTop: 12 }}>
                <Text style={{ fontSize: 12, color: colors.textSecondary, marginBottom: 6 }}>
                  Moderator comments
                </Text>
                <Text style={{ fontSize: 14, color: colors.textPrimary, lineHeight: 20 }}>
                  {chore.verificationComments}
                </Text>
              </View>
            ) : null}
          </BoldCard>

          {chore.autoRotationEnabled ? (
            <>
              <SectionHeader
                title="Auto-Rotation"
                subtitle="Rotation history for recurring chores"
              />
              <BoldCard color={colors.surface} style={{ padding: 16, marginBottom: 24 }}>
                <InfoRow
                  icon="refresh"
                  label="Rotation strategy"
                  value={chore.rotationType ? chore.rotationType.replace('_', ' ') : 'Rotate'}
                />
                <InfoRow
                  icon="time"
                  label="Last rotated"
                  value={chore.lastRotatedAt ? formatDate(chore.lastRotatedAt) : 'Not yet rotated'}
                />
                <InfoRow
                  icon="chatbubble-ellipses"
                  label="Last rotation reason"
                  value={chore.rotationReason ?? 'Not available'}
                />
              </BoldCard>
            </>
          ) : null}
        </View>
      </ScrollView>

      {/* Action bar */}
      <View
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          paddingBottom: Math.max(insets.bottom, 16),
          paddingHorizontal: 20,
          backgroundColor: colors.background,
          borderTopWidth: 1,
          borderTopColor: colors.border,
        }}
      >
        {primaryAction ? (
          <BoldActionButton
            title={primaryAction.title}
            icon={primaryAction.icon}
            color={primaryAction.color}
            fullWidth
            onPress={primaryAction.onPress}
          />
        ) : null}

        <View style={{ flexDirection: 'row', gap: 12, marginTop: 12 }}>
          <BoldActionButton
            title="Share"
            icon="share-social"
            color={colors.primary}
            fullWidth
            size="small"
            onPress={() => {
              Alert.alert('Share Task', 'Sharing is coming soon.');
            }}
          />
          {canEdit ? (
            <BoldActionButton
              title="Edit"
              icon="create"
              color={colors.info}
              fullWidth
              size="small"
              onPress={handleEdit}
            />
          ) : null}
        </View>
      </View>
    </SafeAreaView>
  );
};

interface InfoChipProps {
  icon: string;
  label: string;
  value: string;
  tint?: string;
}

function InfoChip({ icon, label, value, tint }: InfoChipProps) {
  return (
    <View
      style={{
        paddingVertical: 6,
        paddingHorizontal: 10,
        borderRadius: 12,
        backgroundColor: (tint ?? '#6B7280') + '15',
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
      }}
    >
      <AppIcon name={icon as any} size={14} color={tint ?? '#6B7280'} />
      <Text style={{ fontSize: 11, color: tint ?? '#6B7280', fontWeight: '600' }}>{label}</Text>
      <Text style={{ fontSize: 11, color: '#111827' }}>{value}</Text>
    </View>
  );
}

interface InfoRowProps {
  icon: string;
  label: string;
  value: string;
}

function InfoRow({ icon, label, value }: InfoRowProps) {
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 8,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <AppIcon name={icon as any} size={14} color="#9CA3AF" />
        <Text
          style={{
            fontSize: 12,
            color: '#6B7280',
            marginLeft: 6,
            fontWeight: '600',
          }}
        >
          {label}
        </Text>
      </View>
      <Text
        style={{
          fontSize: 13,
          color: '#111827',
          fontWeight: '600',
          flexShrink: 1,
          textAlign: 'right',
          marginLeft: 12,
        }}
      >
        {value}
      </Text>
    </View>
  );
}

export default ChoreDetailScreen;


