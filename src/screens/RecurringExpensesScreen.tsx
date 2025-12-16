/**
 * RecurringExpensesScreen
 * 
 * Manages recurring personal expenses - view, pause, resume, stop, and edit recurring series
 * Groups expenses by recurring series and shows all instances
 */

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
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { format } from 'date-fns';

import TopBar from '../components/TopBar';
import { BoldCard, BoldActionButton, SectionHeader } from '../components/UIComponents';
import { useTheme } from '../context/ThemeContext';
import { usePersonalFinanceStore } from '../state/stores/usePersonalFinanceStore';
import { getCurrentUserId } from '../utils/authUtils';
import { RootStackParamList } from '../types/navigation';
import { PersonalExpense, RecurringStatus } from '../types/expense';
import AppIcon from '../components/AppIcon';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

interface RecurringSeries {
  seriesKey: string;
  title: string;
  type: 'expense' | 'income';
  category: string;
  amount: number;
  currency: string;
  frequency: 'daily' | 'weekly' | 'monthly' | 'yearly';
  interval: number;
  userId: string;
  isActive: boolean; // Whether the series is still active (at least one expense has recurringStatus: 'active')
  instances: PersonalExpense[];
  nextDueDate?: Date;
  totalInstances: number;
  completedInstances: number; // Expenses that have passed their due date
  pendingInstances: number; // Expenses with future due dates
  firstPendingInstanceId?: string; // ID of first pending instance for editing
}

export default function RecurringExpensesScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NavigationProp>();
  const { colors } = useTheme();
  const { personalExpenses, updatePersonalExpense, pauseRecurringExpense, resumeRecurringExpense } = usePersonalFinanceStore();
  const userId = getCurrentUserId();

  const [refreshing, setRefreshing] = useState(false);
  const [expandedSeries, setExpandedSeries] = useState<Set<string>>(new Set());

  // Group recurring expenses by series
  const recurringSeries = useMemo(() => {
    const seriesMap = new Map<string, RecurringSeries>();

    personalExpenses.forEach((expense) => {
      // Only include expenses that are or were part of a recurring series
      if (!expense.isRecurring && !expense.recurringPattern) return;
      if (!expense.recurringPattern) return;

      // Create series key: title + userId + type + frequency + interval
      const seriesKey = `${expense.title}__${expense.userId}__${expense.type}__${expense.recurringPattern.frequency}__${expense.recurringPattern.interval}`;

      const existingSeries = seriesMap.get(seriesKey);

      if (existingSeries) {
        existingSeries.instances.push(expense);
        if (expense.recurringStatus === 'active') {
          existingSeries.isActive = true;
        }
        if (expense.recurringPattern.nextDueDate) {
          const nextDue = expense.recurringPattern.nextDueDate instanceof Date 
            ? expense.recurringPattern.nextDueDate 
            : new Date(expense.recurringPattern.nextDueDate);
          if (!existingSeries.nextDueDate || nextDue < existingSeries.nextDueDate) {
            existingSeries.nextDueDate = nextDue;
          }
        }
      } else {
        const newSeries: RecurringSeries = {
          seriesKey,
          title: expense.title,
          type: expense.type,
          category: expense.category as string,
          amount: expense.amount,
          currency: expense.currency,
          frequency: expense.recurringPattern.frequency,
          interval: expense.recurringPattern.interval,
          userId: expense.userId,
          isActive: expense.recurringStatus === 'active',
          instances: [expense],
          nextDueDate: expense.recurringPattern.nextDueDate
            ? (expense.recurringPattern.nextDueDate instanceof Date 
                ? expense.recurringPattern.nextDueDate 
                : new Date(expense.recurringPattern.nextDueDate))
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
      // Sort instances by date (pending first, then completed)
      series.instances.sort((a, b) => {
        const aDate = a.date instanceof Date ? a.date : new Date(a.date);
        const bDate = b.date instanceof Date ? b.date : new Date(b.date);
        const now = new Date();
        const aIsPast = aDate < now;
        const bIsPast = bDate < now;
        if (aIsPast && !bIsPast) return 1;
        if (!aIsPast && bIsPast) return -1;
        return bDate.getTime() - aDate.getTime();
      });

      const now = new Date();
      series.totalInstances = series.instances.length;
      series.completedInstances = series.instances.filter((e) => {
        const eDate = e.date instanceof Date ? e.date : new Date(e.date);
        return eDate < now;
      }).length;
      series.pendingInstances = series.instances.filter((e) => {
        const eDate = e.date instanceof Date ? e.date : new Date(e.date);
        return eDate >= now;
      }).length;

      // Find first pending instance for editing
      const firstPending = series.instances.find((e) => {
        const eDate = e.date instanceof Date ? e.date : new Date(e.date);
        return eDate >= now && e.recurringStatus === 'active';
      });
      if (firstPending) {
        series.firstPendingInstanceId = firstPending.id;
      }

      return series;
    });

    // Sort series by: active first, then by next due date
    return seriesArray.sort((a, b) => {
      if (a.isActive !== b.isActive) {
        return a.isActive ? -1 : 1;
      }
      if (a.nextDueDate && b.nextDueDate) {
        return a.nextDueDate.getTime() - b.nextDueDate.getTime();
      }
      return a.title.localeCompare(b.title);
    });
  }, [personalExpenses]);

  const toggleExpandedSeries = (seriesKey: string) => {
    setExpandedSeries((prev) => {
      const next = new Set(prev);
      if (next.has(seriesKey)) {
        next.delete(seriesKey);
      } else {
        next.add(seriesKey);
      }
      return next;
    });
  };

  const handleStopRecurring = async (series: RecurringSeries) => {
    Alert.alert(
      'Stop Recurring',
      `Are you sure you want to stop the recurring "${series.title}" series? This will prevent future instances from being created.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Stop',
          style: 'destructive',
          onPress: async () => {
            try {
              // Update all active instances to set recurringStatus to 'ended'
              const activeInstances = series.instances.filter(
                (e) => e.recurringStatus === 'active' || e.recurringStatus === undefined
              );

              for (const expense of activeInstances) {
                await updatePersonalExpense(expense.id, {
                  isRecurring: false,
                  recurringStatus: 'ended',
                  recurringPattern: expense.recurringPattern
                    ? {
                        ...expense.recurringPattern,
                        nextDueDate: undefined,
                      }
                    : undefined,
                });
              }
            } catch (error) {
              console.error('Failed to stop recurring:', error);
              Alert.alert('Error', 'Failed to stop recurring series');
            }
          },
        },
      ]
    );
  };

  const handlePauseResume = async (series: RecurringSeries) => {
    try {
      const activeInstances = series.instances.filter(
        (e) => e.recurringStatus === 'active' || e.recurringStatus === undefined
      );

      if (series.isActive) {
        // Pause all active instances
        for (const expense of activeInstances) {
          await pauseRecurringExpense(expense.id);
        }
      } else {
        // Resume all paused instances
        const pausedInstances = series.instances.filter(
          (e) => e.recurringStatus === 'paused'
        );
        for (const expense of pausedInstances) {
          await resumeRecurringExpense(expense.id);
        }
      }
    } catch (error) {
      console.error('Failed to pause/resume recurring:', error);
      Alert.alert('Error', 'Failed to update recurring series');
    }
  };

  const handleEditSeries = (expenseId: string) => {
    // Navigate to PersonalFinance screen with edit mode
    navigation.navigate('PersonalFinance', {
      // Note: This would need to be handled in PersonalScreen to support editing
      // For now, we'll just navigate and let the user edit manually
    });
  };

  const formatRecurringPattern = (series: RecurringSeries): string => {
    const interval = series.interval > 1 ? `${series.interval} ` : '';
    const frequencyMap: Record<string, string> = {
      daily: 'day',
      weekly: 'week',
      monthly: 'month',
      yearly: 'year',
    };
    const frequencyText = frequencyMap[series.frequency] || series.frequency;
    return `Every ${interval}${frequencyText}${series.interval > 1 ? 's' : ''}`;
  };

  const getCategoryIcon = (category: string): string => {
    const iconMap: Record<string, string> = {
      food: '🍽️',
      groceries: '🥬',
      transportation: '🚗',
      entertainment: '🎬',
      healthcare: '🏥',
      education: '📚',
      utilities: '💡',
      rent: '🏠',
      subscriptions: '📱',
      coffee: '☕',
      gifts: '🎁',
      travel: '✈️',
      personal_care: '💄',
      fitness: '💪',
      salary: '💼',
      freelance: '💻',
      part_time: '⏰',
      family_support: '👨‍👩‍👧',
      scholarship: '🎓',
      investment: '📈',
      bonus: '🎯',
      refund: '💰',
      side_hustle: '🚀',
      rental_income: '🏘️',
      online_sales: '🛍️',
      tutoring: '📝',
      gig_work: '🚗',
      other: '📦',
    };
    return iconMap[category] || '📦';
  };

  const currencySymbol = (currency: string) => currency === 'USD' ? '$' : '₹';

  const onRefresh = async () => {
    setRefreshing(true);
    if (userId) {
      await usePersonalFinanceStore.getState().loadPersonalExpensesFromFirebase(userId);
    }
    setRefreshing(false);
  };

  const renderSeriesCard = (series: RecurringSeries) => (
    <Animated.View key={series.seriesKey} entering={FadeInUp.duration(300)}>
      <BoldCard
        color={colors.surface}
        style={{ marginBottom: 16, padding: 16 }}
      >
        <Pressable onPress={() => toggleExpandedSeries(series.seriesKey)}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
              <View style={{
                width: 48,
                height: 48,
                borderRadius: 24,
                backgroundColor: (series.type === 'expense' ? colors.error : colors.success) + '20',
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 12,
              }}>
                <Text style={{ fontSize: 24 }}>
                  {getCategoryIcon(series.category)}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 18, fontWeight: '700', color: colors.textPrimary }}>
                  {series.title}
                </Text>
                <Text style={{ fontSize: 13, color: colors.textSecondary, marginTop: 4 }}>
                  {formatRecurringPattern(series)} • {series.type === 'expense' ? 'Expense' : 'Income'}
                </Text>
              </View>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              {series.isActive && (
                <View style={{ backgroundColor: colors.success + '20', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4 }}>
                  <Text style={{ fontSize: 10, fontWeight: '600', color: colors.success }}>
                    ACTIVE
                  </Text>
                </View>
              )}
              <AppIcon
                name={expandedSeries.has(series.seriesKey) ? 'chevron-up' : 'chevron-down'}
                size={20}
                color={colors.textSecondary}
              />
            </View>
          </View>

          <View style={{ flexDirection: 'row', justifyContent: 'space-around', marginTop: 16, paddingVertical: 8, borderTopWidth: 1, borderTopColor: colors.border }}>
            <View style={{ alignItems: 'center' }}>
              <Text style={{ fontSize: 16, fontWeight: '700', color: colors.textPrimary }}>
                {series.totalInstances}
              </Text>
              <Text style={{ fontSize: 12, color: colors.textSecondary }}>Total</Text>
            </View>
            <View style={{ alignItems: 'center' }}>
              <Text style={{ fontSize: 16, fontWeight: '700', color: colors.success }}>
                {series.completedInstances}
              </Text>
              <Text style={{ fontSize: 12, color: colors.textSecondary }}>Completed</Text>
            </View>
            <View style={{ alignItems: 'center' }}>
              <Text style={{ fontSize: 16, fontWeight: '700', color: colors.warning }}>
                {series.pendingInstances}
              </Text>
              <Text style={{ fontSize: 12, color: colors.textSecondary }}>Pending</Text>
            </View>
            <View style={{ alignItems: 'center' }}>
              <Text style={{ fontSize: 16, fontWeight: '700', color: colors.textPrimary }}>
                {currencySymbol(series.currency)}{series.amount.toFixed(2)}
              </Text>
              <Text style={{ fontSize: 12, color: colors.textSecondary }}>Amount</Text>
            </View>
          </View>
        </Pressable>

        {expandedSeries.has(series.seriesKey) && (
          <Animated.View entering={FadeInUp.duration(300)} style={{ marginTop: 16, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 16 }}>
            <Text style={{ fontSize: 16, fontWeight: '600', color: colors.textPrimary, marginBottom: 12 }}>
              All Instances:
            </Text>
            {series.instances.map((expense, index) => {
              const expenseDate = expense.date instanceof Date ? expense.date : new Date(expense.date);
              const isPast = expenseDate < new Date();
              const status = expense.recurringStatus || (expense.isRecurring ? 'active' : 'ended');
              
              return (
                <View 
                  key={expense.id} 
                  style={[
                    styles.instanceItem, 
                    { borderBottomColor: colors.border, borderBottomWidth: index < series.instances.length - 1 ? 1 : 0 }
                  ]}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                    <AppIcon
                      name={isPast ? 'checkmark-circle' : 'time'}
                      size={18}
                      color={isPast ? colors.success : colors.warning}
                      style={{ marginRight: 8 }}
                    />
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 15, color: colors.textPrimary }}>
                        {expense.title}
                      </Text>
                      <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                        {format(expenseDate, 'MMM dd, yyyy')} • {currencySymbol(expense.currency)}{expense.amount.toFixed(2)}
                      </Text>
                    </View>
                  </View>
                  <View style={{ backgroundColor: (status === 'active' ? colors.success : status === 'paused' ? colors.warning : colors.textTertiary) + '20', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4 }}>
                    <Text style={{ fontSize: 10, fontWeight: '600', color: status === 'active' ? colors.success : status === 'paused' ? colors.warning : colors.textTertiary }}>
                      {status.toUpperCase()}
                    </Text>
                  </View>
                </View>
              );
            })}
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 16 }}>
              {series.isActive && (
                <>
                  <BoldActionButton
                    title={series.isActive ? "Pause" : "Resume"}
                    icon={series.isActive ? "pause-circle" : "play-circle"}
                    color={series.isActive ? colors.warning : colors.success}
                    onPress={() => handlePauseResume(series)}
                    size="small"
                    fullWidth
                  />
                  <BoldActionButton
                    title="Stop Recurring"
                    icon="stop-circle"
                    color={colors.error}
                    onPress={() => handleStopRecurring(series)}
                    size="small"
                    fullWidth
                  />
                </>
              )}
              {series.firstPendingInstanceId && (
                <BoldActionButton
                  title="Edit Series"
                  icon="create"
                  color={colors.info}
                  onPress={() => handleEditSeries(series.firstPendingInstanceId!)}
                  size="small"
                  fullWidth
                />
              )}
            </View>
          </Animated.View>
        )}
      </BoldCard>
    </Animated.View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.background, paddingTop: insets.top }}>
      <TopBar
        title="Recurring Expenses"
        leftIcon="arrow-back"
        onLeftPress={() => navigation.goBack()}
        rightIcon="refresh"
        onRightPress={onRefresh}
      />

      {recurringSeries.length === 0 ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32 }}>
          <AppIcon name="repeat" size={64} color={colors.textSecondary} />
          <Text style={{ fontSize: 18, fontWeight: '600', color: colors.textPrimary, marginTop: 16, textAlign: 'center' }}>
            No recurring expenses
          </Text>
          <Text style={{ fontSize: 14, color: colors.textSecondary, marginTop: 8, textAlign: 'center' }}>
            Create a recurring expense to see it here
          </Text>
        </View>
      ) : (
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 16 }}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
          }
        >
          <SectionHeader title="Recurring Series" icon="repeat" style={{ marginBottom: 16 }} />
          {recurringSeries.map((series) => renderSeriesCard(series))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  instanceItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
});

