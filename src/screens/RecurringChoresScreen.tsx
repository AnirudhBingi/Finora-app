import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Alert,
  RefreshControl,
  StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { format } from 'date-fns';

import TopBar from '../components/TopBar';
import { BoldCard, BoldActionButton, SectionHeader } from '../components/UIComponents';
import { useTheme } from '../context/ThemeContext';
import { useChoreStore } from '../state/useChoreStore';
import { useProfileStore } from '../state/stores/useProfileStore';
import { getCurrentUserId } from '../utils/authUtils';
import { RootStackParamList } from '../types/navigation';
import AppIcon from '../components/AppIcon';
import { Chore } from '../types/chore';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;
type RouteProp = RouteProp<RootStackParamList, 'RecurringChores'>;

interface RecurringSeries {
  id: string; // Unique identifier for the series (title + createdBy + groupId + pattern)
  title: string;
  pattern: 'daily' | 'weekly' | 'monthly';
  groupId: string;
  createdBy: string;
  isRecurring: boolean; // Whether the series is still active (at least one chore has isRecurring: true)
  instances: Chore[];
  nextDueDate?: Date;
  totalInstances: number;
  completedInstances: number;
  pendingInstances: number;
}

export default function RecurringChoresScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NavigationProp>();
  const { colors } = useTheme();
  const { chores, updateChore } = useChoreStore();
  const { currentUser, friends } = useProfileStore();
  const userId = getCurrentUserId();

  const [refreshing, setRefreshing] = useState(false);
  const [expandedSeries, setExpandedSeries] = useState<Set<string>>(new Set());

  // Group recurring chores by series
  const recurringSeries = useMemo(() => {
    const seriesMap = new Map<string, RecurringSeries>();

    chores.forEach((chore) => {
      // Only include chores that are or were part of a recurring series
      if (!chore.isRecurring && !chore.recurringPattern) return;

      // Create series key: title + createdBy + groupId + pattern
      const seriesKey = `${chore.title}__${chore.createdBy}__${chore.groupId || ''}__${chore.recurringPattern || 'unknown'}`;

      const existingSeries = seriesMap.get(seriesKey);
      const pattern = (chore.recurringPattern || 'daily') as 'daily' | 'weekly' | 'monthly';

      if (existingSeries) {
        existingSeries.instances.push(chore);
        if (chore.isRecurring) {
          existingSeries.isRecurring = true;
        }
        if (chore.dueDate) {
          const dueDate = chore.dueDate instanceof Date ? chore.dueDate : new Date(chore.dueDate);
          if (!existingSeries.nextDueDate || dueDate < existingSeries.nextDueDate) {
            existingSeries.nextDueDate = dueDate;
          }
        }
      } else {
        const newSeries: RecurringSeries = {
          id: seriesKey,
          title: chore.title,
          pattern,
          groupId: chore.groupId || '',
          createdBy: chore.createdBy,
          isRecurring: chore.isRecurring || false,
          instances: [chore],
          nextDueDate: chore.dueDate
            ? (chore.dueDate instanceof Date ? chore.dueDate : new Date(chore.dueDate))
            : undefined,
          totalInstances: 0,
          completedInstances: 0,
          pendingInstances: 0,
        };
        seriesMap.set(seriesKey, newSeries);
      }
    });

    // Calculate stats and sort instances for each series
    const seriesArray = Array.from(seriesMap.values()).map((series) => {
      // Sort instances by due date (pending first, then completed)
      series.instances.sort((a, b) => {
        const aDue = a.dueDate ? (a.dueDate instanceof Date ? a.dueDate : new Date(a.dueDate)) : new Date(0);
        const bDue = b.dueDate ? (b.dueDate instanceof Date ? b.dueDate : new Date(b.dueDate)) : new Date(0);
        if (a.status === 'completed' && b.status !== 'completed') return 1;
        if (a.status !== 'completed' && b.status === 'completed') return -1;
        return bDue.getTime() - aDue.getTime();
      });

      series.totalInstances = series.instances.length;
      series.completedInstances = series.instances.filter((c) => c.status === 'completed').length;
      series.pendingInstances = series.instances.filter((c) => c.status !== 'completed').length;

      return series;
    });

    // Sort series by: active first, then by next due date
    return seriesArray.sort((a, b) => {
      if (a.isRecurring !== b.isRecurring) {
        return a.isRecurring ? -1 : 1;
      }
      if (a.nextDueDate && b.nextDueDate) {
        return a.nextDueDate.getTime() - b.nextDueDate.getTime();
      }
      return a.title.localeCompare(b.title);
    });
  }, [chores]);

  const getUserName = (userId?: string) => {
    if (!userId) return 'Unknown';
    if (currentUser?.id === userId) return currentUser.name || 'You';
    const friend = friends.find((f) => f.id === userId);
    return friend?.name || 'Unknown';
  };

  const toggleSeries = (seriesId: string) => {
    setExpandedSeries((prev) => {
      const next = new Set(prev);
      if (next.has(seriesId)) {
        next.delete(seriesId);
      } else {
        next.add(seriesId);
      }
      return next;
    });
  };

  const handleStopRecurring = async (series: RecurringSeries) => {
    Alert.alert(
      'Stop Recurring Series?',
      `This will stop creating new instances of "${series.title}". Existing instances will remain.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Stop Recurring',
          style: 'destructive',
          onPress: async () => {
            try {
              // Update all pending instances to set isRecurring: false
              const pendingInstances = series.instances.filter(
                (c) => c.status !== 'completed' && c.isRecurring
              );

              for (const instance of pendingInstances) {
                await updateChore(instance.id, { isRecurring: false });
              }

              Alert.alert('Success', 'Recurring series stopped. No new instances will be created.');
            } catch (error) {
              console.error('Failed to stop recurring series:', error);
              Alert.alert('Error', 'Failed to stop recurring series. Please try again.');
            }
          },
        },
      ]
    );
  };

  const handleEditSeries = (series: RecurringSeries) => {
    // Navigate to edit the first pending instance (will update all future instances)
    const firstPending = series.instances.find((c) => c.status !== 'completed');
    if (firstPending) {
      Alert.alert(
        'Edit Recurring Series',
        `This will update all future instances of "${series.title}". Completed instances will not be changed.`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Edit Series',
            onPress: () => {
              (navigation as any).navigate('EditChore', { choreId: firstPending.id });
            },
          },
        ]
      );
    } else {
      Alert.alert('No Pending Instances', 'All instances of this series are completed.');
    }
  };

  const formatPattern = (pattern: string) => {
    switch (pattern) {
      case 'daily':
        return 'Daily';
      case 'weekly':
        return 'Weekly';
      case 'monthly':
        return 'Monthly';
      default:
        return pattern;
    }
  };

  const formatDate = (date?: Date) => {
    if (!date) return 'No due date';
    const d = date instanceof Date ? date : new Date(date);
    if (isNaN(d.getTime())) return 'Invalid date';
    return format(d, 'MMM dd, yyyy');
  };

  const onRefresh = async () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 1000);
  };

  const renderSeries = (series: RecurringSeries, index: number) => {
    const isExpanded = expandedSeries.has(series.id);
    const canManage = userId && (series.createdBy === userId || series.groupId);

    return (
      <Animated.View key={series.id} entering={FadeInUp.delay(index * 50)}>
        <BoldCard color={colors.surface} style={styles.seriesCard}>
          <Pressable onPress={() => toggleSeries(series.id)}>
            <View style={styles.seriesHeader}>
              <View style={styles.seriesInfo}>
                <View style={styles.seriesTitleRow}>
                  <Text style={[styles.seriesTitle, { color: colors.textPrimary }]}>
                    {series.title}
                  </Text>
                  {series.isRecurring && (
                    <View style={[styles.activeBadge, { backgroundColor: colors.success + '20' }]}>
                      <Text style={[styles.activeBadgeText, { color: colors.success }]}>
                        Active
                      </Text>
                    </View>
                  )}
                </View>
                <View style={styles.seriesMeta}>
                  <View style={styles.metaRow}>
                    <AppIcon name="refresh" size={14} color={colors.textSecondary} />
                    <Text style={[styles.metaText, { color: colors.textSecondary }]}>
                      {formatPattern(series.pattern)}
                    </Text>
                  </View>
                  {series.nextDueDate && (
                    <View style={styles.metaRow}>
                      <AppIcon name="calendar" size={14} color={colors.textSecondary} />
                      <Text style={[styles.metaText, { color: colors.textSecondary }]}>
                        Next: {formatDate(series.nextDueDate)}
                      </Text>
                    </View>
                  )}
                </View>
                <View style={styles.statsRow}>
                  <View style={styles.statItem}>
                    <Text style={[styles.statValue, { color: colors.textPrimary }]}>
                      {series.totalInstances}
                    </Text>
                    <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
                      Total
                    </Text>
                  </View>
                  <View style={styles.statItem}>
                    <Text style={[styles.statValue, { color: colors.success }]}>
                      {series.completedInstances}
                    </Text>
                    <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
                      Done
                    </Text>
                  </View>
                  <View style={styles.statItem}>
                    <Text style={[styles.statValue, { color: colors.accent }]}>
                      {series.pendingInstances}
                    </Text>
                    <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
                      Pending
                    </Text>
                  </View>
                </View>
              </View>
              <AppIcon
                name={isExpanded ? 'chevron-up' : 'chevron-down'}
                size={20}
                color={colors.textSecondary}
              />
            </View>
          </Pressable>

          {isExpanded && (
            <View style={styles.seriesContent}>
              {/* Action Buttons */}
              {canManage && series.isRecurring && (
                <View style={styles.actionButtons}>
                  <BoldActionButton
                    title="Stop Recurring"
                    icon="stop-circle"
                    color={colors.error}
                    onPress={() => handleStopRecurring(series)}
                    size="small"
                    style={{ flex: 1, marginRight: 8 }}
                  />
                  <BoldActionButton
                    title="Edit Series"
                    icon="create"
                    color={colors.primary}
                    onPress={() => handleEditSeries(series)}
                    size="small"
                    style={{ flex: 1, marginLeft: 8 }}
                  />
                </View>
              )}

              {/* Instances List */}
              <View style={styles.instancesList}>
                {series.instances.map((instance, idx) => {
                  const dueDate = instance.dueDate
                    ? instance.dueDate instanceof Date
                      ? instance.dueDate
                      : new Date(instance.dueDate)
                    : null;
                  const isCompleted = instance.status === 'completed';
                  const assignedToName = instance.assignedTo
                    ? getUserName(instance.assignedTo)
                    : 'Unassigned';

                  return (
                    <View
                      key={instance.id}
                      style={[
                        styles.instanceItem,
                        { borderBottomColor: colors.border },
                        idx === series.instances.length - 1 && { borderBottomWidth: 0 },
                      ]}
                    >
                      <View style={styles.instanceInfo}>
                        <View style={styles.instanceHeader}>
                          <Text
                            style={[
                              styles.instanceStatus,
                              {
                                color: isCompleted ? colors.success : colors.accent,
                                backgroundColor: isCompleted
                                  ? colors.success + '20'
                                  : colors.accent + '20',
                              },
                            ]}
                          >
                            {isCompleted ? '✓ Completed' : instance.status.replace('_', ' ')}
                          </Text>
                          {instance.points > 0 && (
                            <Text style={[styles.instancePoints, { color: colors.primary }]}>
                              {instance.points} pts
                            </Text>
                          )}
                        </View>
                        <Text style={[styles.instanceAssignee, { color: colors.textSecondary }]}>
                          Assigned to: {assignedToName}
                        </Text>
                        {dueDate && (
                          <Text style={[styles.instanceDue, { color: colors.textSecondary }]}>
                            Due: {formatDate(dueDate)}
                          </Text>
                        )}
                        {isCompleted && instance.completedAt && (
                          <Text style={[styles.instanceCompleted, { color: colors.textSecondary }]}>
                            Completed: {formatDate(instance.completedAt instanceof Date ? instance.completedAt : new Date(instance.completedAt))}
                          </Text>
                        )}
                      </View>
                    </View>
                  );
                })}
              </View>
            </View>
          )}
        </BoldCard>
      </Animated.View>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      <TopBar
        title="Recurring Chores"
        leftIcon="arrow-back"
        onLeftPress={() => navigation.goBack()}
      />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
          />
        }
      >
        <SectionHeader
          title="Manage Recurring Series"
          subtitle="View and manage your recurring chore series"
          icon="refresh"
          style={{ marginHorizontal: 16, marginTop: 16 }}
        />

        {recurringSeries.length > 0 ? (
          <View style={{ paddingHorizontal: 16, marginTop: 16 }}>
            {recurringSeries.map((series, index) => renderSeries(series, index))}
          </View>
        ) : (
          <View style={styles.emptyState}>
            <AppIcon name="refresh-outline" size={64} color={colors.textTertiary} />
            <Text style={[styles.emptyText, { color: colors.textPrimary }]}>
              No recurring chores
            </Text>
            <Text style={[styles.emptySubtext, { color: colors.textSecondary }]}>
              Create a chore with a recurring pattern to see it here
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 16,
  },
  seriesCard: {
    marginBottom: 12,
    padding: 16,
  },
  seriesHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  seriesInfo: {
    flex: 1,
    marginRight: 12,
  },
  seriesTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  seriesTitle: {
    fontSize: 18,
    fontWeight: '700',
    flex: 1,
  },
  activeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  activeBadgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  seriesMeta: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 12,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: 13,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 24,
  },
  statItem: {
    alignItems: 'flex-start',
  },
  statValue: {
    fontSize: 20,
    fontWeight: '700',
  },
  statLabel: {
    fontSize: 12,
    marginTop: 2,
  },
  seriesContent: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.1)',
  },
  actionButtons: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  instancesList: {
    gap: 0,
  },
  instanceItem: {
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  instanceInfo: {
    gap: 4,
  },
  instanceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  instanceStatus: {
    fontSize: 12,
    fontWeight: '600',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  instancePoints: {
    fontSize: 14,
    fontWeight: '700',
  },
  instanceAssignee: {
    fontSize: 13,
  },
  instanceDue: {
    fontSize: 13,
  },
  instanceCompleted: {
    fontSize: 13,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '700',
    marginTop: 16,
    textAlign: 'center',
  },
  emptySubtext: {
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
    lineHeight: 20,
  },
});

