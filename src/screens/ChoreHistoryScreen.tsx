import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Dimensions,
  RefreshControl,
  StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { format, subDays, startOfWeek, endOfWeek, startOfMonth, endOfMonth, isWithinInterval } from 'date-fns';

import TopBar from '../components/TopBar';
import { BoldCard, BoldMetricCard, SectionHeader } from '../components/UIComponents';
import { useTheme } from '../context/ThemeContext';
import { useChoreStore } from '../state/useChoreStore';
import { useProfileStore } from '../state/stores/useProfileStore';
import { getCurrentUserId } from '../utils/authUtils';
import { CustomLineChart, CustomPieChart } from '../components/charts';
import { RootStackParamList } from '../types/navigation';
import AppIcon from '../components/AppIcon';
import { Chore } from '../types/chore';

const { width: screenWidth } = Dimensions.get('window');

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;
type RouteProp = RouteProp<RootStackParamList, 'ChoreHistory'>;

export default function ChoreHistoryScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<RouteProp>();
  const { colors } = useTheme();
  const { chores } = useChoreStore();
  const { currentUser, friends } = useProfileStore();
  const userId = getCurrentUserId();

  const [selectedPeriod, setSelectedPeriod] = useState<'week' | 'month' | 'all'>('month');
  const [selectedTab, setSelectedTab] = useState<'overview' | 'timeline'>('overview');
  const [refreshing, setRefreshing] = useState(false);

  // Filter completed chores for the selected period
  // ✅ CRITICAL: Only count verified/completed chores (respect verification status)
  const completedChores = useMemo(() => {
    const completed = chores.filter((chore) => {
      if (chore.status !== 'completed' || !chore.completedAt) return false;
      
      // If verificationType is set, only count approved chores
      if (chore.verificationType !== undefined && chore.verificationType !== null) {
        return chore.verificationStatus === 'approved';
      }
      
      // For legacy chores without verificationType, count all completed
      return true;
    });

    if (selectedPeriod === 'all') return completed;

    const now = new Date();
    let startDate: Date;
    let endDate: Date = now;

    if (selectedPeriod === 'week') {
      startDate = startOfWeek(now, { weekStartsOn: 1 });
      endDate = endOfWeek(now, { weekStartsOn: 1 });
    } else {
      // month
      startDate = startOfMonth(now);
      endDate = endOfMonth(now);
    }

    return completed.filter((chore) => {
      if (!chore.completedAt) return false;
      const completedDate = chore.completedAt instanceof Date
        ? chore.completedAt
        : new Date(chore.completedAt);
      return isWithinInterval(completedDate, { start: startDate, end: endDate });
    });
  }, [chores, selectedPeriod]);

  // Calculate analytics
  const analytics = useMemo(() => {
    const totalCompleted = completedChores.length;
    const totalPoints = completedChores.reduce((sum, chore) => sum + (chore.points || 0), 0);
    const avgPointsPerChore = totalCompleted > 0 ? totalPoints / totalCompleted : 0;

    // Calculate completion rate (completed vs total chores in period)
    const allChoresInPeriod = selectedPeriod === 'all'
      ? chores
      : chores.filter((chore) => {
          const createdDate = chore.createdAt instanceof Date
            ? chore.createdAt
            : new Date(chore.createdAt);
          const now = new Date();
          let startDate: Date;

          if (selectedPeriod === 'week') {
            startDate = startOfWeek(now, { weekStartsOn: 1 });
          } else {
            startDate = startOfMonth(now);
          }

          return createdDate >= startDate;
        });

    const totalChoresInPeriod = allChoresInPeriod.length;
    const completionRate = totalChoresInPeriod > 0
      ? (totalCompleted / totalChoresInPeriod) * 100
      : 0;

    return {
      totalCompleted,
      totalPoints,
      avgPointsPerChore,
      completionRate,
    };
  }, [completedChores, chores, selectedPeriod]);

  // Category breakdown
  const categoryBreakdown = useMemo(() => {
    const categoryMap = new Map<string, { count: number; points: number; color: string }>();
    const categoryColors: Record<string, string> = {
      cleaning: '#3B82F6',
      cooking: '#F97316',
      shopping: '#10B981',
      maintenance: '#8B5CF6',
      other: '#6B7280',
      general: '#6B7280',
    };

    completedChores.forEach((chore) => {
      const category = chore.category || 'other';
      const existing = categoryMap.get(category) || { count: 0, points: 0, color: categoryColors[category] || '#6B7280' };
      categoryMap.set(category, {
        count: existing.count + 1,
        points: existing.points + (chore.points || 0),
        color: existing.color,
      });
    });

    return Array.from(categoryMap.entries()).map(([name, data]) => ({
      name: name.charAt(0).toUpperCase() + name.slice(1),
      amount: data.count,
      color: data.color,
      points: data.points,
    }));
  }, [completedChores]);

  // Points over time (last 7 days)
  const pointsOverTime = useMemo(() => {
    const days = 7;
    const now = new Date();
    const data: { labels: string[]; data: number[] } = {
      labels: [],
      data: [],
    };

    for (let i = days - 1; i >= 0; i--) {
      const date = subDays(now, i);
      const dateStr = format(date, 'MMM dd');
      data.labels.push(dateStr);

      const dayPoints = completedChores.reduce((sum, chore) => {
        if (!chore.completedAt) return sum;
        const completedDate = chore.completedAt instanceof Date
          ? chore.completedAt
          : new Date(chore.completedAt);

        if (
          completedDate.getDate() === date.getDate() &&
          completedDate.getMonth() === date.getMonth() &&
          completedDate.getFullYear() === date.getFullYear()
        ) {
          return sum + (chore.points || 0);
        }
        return sum;
      }, 0);

      data.data.push(dayPoints);
    }

    return data;
  }, [completedChores]);

  // Most/least completed chores
  const topChores = useMemo(() => {
    const choreCounts = new Map<string, { title: string; count: number; points: number }>();

    completedChores.forEach((chore) => {
      const title = chore.title;
      const existing = choreCounts.get(title) || { title, count: 0, points: 0 };
      choreCounts.set(title, {
        title,
        count: existing.count + 1,
        points: existing.points + (chore.points || 0),
      });
    });

    return Array.from(choreCounts.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  }, [completedChores]);

  // Timeline: completed chores sorted by date
  const timelineChores = useMemo(() => {
    return [...completedChores].sort((a, b) => {
      const dateA = a.completedAt instanceof Date ? a.completedAt : new Date(a.completedAt || 0);
      const dateB = b.completedAt instanceof Date ? b.completedAt : new Date(b.completedAt || 0);
      return dateB.getTime() - dateA.getTime();
    });
  }, [completedChores]);

  const getUserName = (userId?: string) => {
    if (!userId) return 'Unknown';
    if (currentUser?.id === userId) return currentUser.name || 'You';
    const friend = friends.find((f) => f.id === userId);
    return friend?.name || 'Unknown';
  };

  const onRefresh = async () => {
    setRefreshing(true);
    // Refresh could reload chores here if needed
    setTimeout(() => setRefreshing(false), 1000);
  };

  const renderTimelineItem = (chore: Chore, index: number) => {
    const completedDate = chore.completedAt instanceof Date
      ? chore.completedAt
      : new Date(chore.completedAt || 0);

    return (
      <Animated.View
        key={chore.id}
        entering={FadeInUp.delay(index * 50)}
        style={styles.timelineItem}
      >
        <View style={[styles.timelineDot, { backgroundColor: colors.primary }]} />
        <View style={[styles.timelineContent, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.timelineHeader}>
            <Text style={[styles.timelineTitle, { color: colors.textPrimary }]}>
              {chore.title}
            </Text>
            <Text style={[styles.timelinePoints, { color: colors.primary }]}>
              +{chore.points || 0} pts
            </Text>
          </View>
          <View style={styles.timelineMeta}>
            <Text style={[styles.timelineDate, { color: colors.textSecondary }]}>
              {format(completedDate, 'MMM dd, yyyy • h:mm a')}
            </Text>
            {chore.completedBy && (
              <Text style={[styles.timelineUser, { color: colors.textSecondary }]}>
                by {getUserName(chore.completedBy)}
              </Text>
            )}
          </View>
          {chore.category && (
            <View style={[styles.timelineCategory, { backgroundColor: colors.border }]}>
              <Text style={[styles.timelineCategoryText, { color: colors.textSecondary }]}>
                {chore.category}
              </Text>
            </View>
          )}
        </View>
      </Animated.View>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      <TopBar
        title="Chore History & Analytics"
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
        {/* Period Selector */}
        <View style={[styles.periodSelector, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          {(['week', 'month', 'all'] as const).map((period) => (
            <Pressable
              key={period}
              onPress={() => setSelectedPeriod(period)}
              style={[
                styles.periodButton,
                selectedPeriod === period && { backgroundColor: colors.primary },
              ]}
            >
              <Text
                style={[
                  styles.periodButtonText,
                  {
                    color: selectedPeriod === period ? 'white' : colors.textSecondary,
                    fontWeight: selectedPeriod === period ? '700' : '500',
                  },
                ]}
              >
                {period.charAt(0).toUpperCase() + period.slice(1)}
              </Text>
            </Pressable>
          ))}
        </View>

        {/* Tab Selector */}
        <View style={[styles.tabSelector, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Pressable
            onPress={() => setSelectedTab('overview')}
            style={[
              styles.tabButton,
              selectedTab === 'overview' && { backgroundColor: colors.primary },
            ]}
          >
            <AppIcon
              name="bar-chart"
              size={18}
              color={selectedTab === 'overview' ? 'white' : colors.textSecondary}
            />
            <Text
              style={[
                styles.tabButtonText,
                {
                  color: selectedTab === 'overview' ? 'white' : colors.textSecondary,
                  fontWeight: selectedTab === 'overview' ? '700' : '500',
                },
              ]}
            >
              Analytics
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setSelectedTab('timeline')}
            style={[
              styles.tabButton,
              selectedTab === 'timeline' && { backgroundColor: colors.primary },
            ]}
          >
            <AppIcon
              name="time"
              size={18}
              color={selectedTab === 'timeline' ? 'white' : colors.textSecondary}
            />
            <Text
              style={[
                styles.tabButtonText,
                {
                  color: selectedTab === 'timeline' ? 'white' : colors.textSecondary,
                  fontWeight: selectedTab === 'timeline' ? '700' : '500',
                },
              ]}
            >
              Timeline
            </Text>
          </Pressable>
        </View>

        {selectedTab === 'overview' ? (
          <>
            {/* Metrics Cards */}
            <View style={styles.metricsRow}>
              <BoldMetricCard
                title="Completed"
                value={analytics.totalCompleted.toString()}
                subtitle={`${analytics.completionRate.toFixed(0)}% completion rate`}
                icon="checkmark-circle"
                color={colors.success}
                style={{ flex: 1, marginRight: 8 }}
              />
              <BoldMetricCard
                title="Points Earned"
                value={analytics.totalPoints.toString()}
                subtitle={`${analytics.avgPointsPerChore.toFixed(1)} avg per chore`}
                icon="star"
                color={colors.accent}
                style={{ flex: 1, marginLeft: 8 }}
              />
            </View>

            {/* Points Over Time Chart */}
            {pointsOverTime.data.some((val) => val > 0) && (
              <BoldCard color={colors.surface} style={styles.chartCard}>
                <SectionHeader
                  title="Points Earned Over Time"
                  subtitle="Last 7 days"
                  icon="trending-up"
                />
                <CustomLineChart
                  data={pointsOverTime}
                  width={screenWidth - 64}
                  height={200}
                  isDark={colors.background === '#0F172A'}
                  title="Points Over Time"
                  description="Daily points earned from completed chores"
                />
              </BoldCard>
            )}

            {/* Category Breakdown */}
            {categoryBreakdown.length > 0 && (
              <BoldCard color={colors.surface} style={styles.chartCard}>
                <SectionHeader
                  title="Category Breakdown"
                  subtitle="Chores by category"
                  icon="pie-chart"
                />
                <View style={styles.chartContainer}>
                  <CustomPieChart
                    data={categoryBreakdown}
                    width={screenWidth - 64}
                    height={250}
                    isDark={colors.background === '#0F172A'}
                    title="Category Distribution"
                    description="Distribution of completed chores by category"
                  />
                </View>
                <View style={styles.categoryList}>
                  {categoryBreakdown.map((cat) => (
                    <View key={cat.name} style={styles.categoryItem}>
                      <View style={[styles.categoryColor, { backgroundColor: cat.color }]} />
                      <View style={styles.categoryInfo}>
                        <Text style={[styles.categoryName, { color: colors.textPrimary }]}>
                          {cat.name}
                        </Text>
                        <Text style={[styles.categoryCount, { color: colors.textSecondary }]}>
                          {cat.amount} chore{cat.amount !== 1 ? 's' : ''} • {cat.points} pts
                        </Text>
                      </View>
                    </View>
                  ))}
                </View>
              </BoldCard>
            )}

            {/* Top Completed Chores */}
            {topChores.length > 0 && (
              <BoldCard color={colors.surface} style={styles.chartCard}>
                <SectionHeader
                  title="Most Completed Chores"
                  subtitle="Your top tasks"
                  icon="trophy"
                />
                <View style={styles.topChoresList}>
                  {topChores.map((chore, index) => (
                    <View
                      key={chore.title}
                      style={[
                        styles.topChoreItem,
                        { borderBottomColor: colors.border },
                        index === topChores.length - 1 && { borderBottomWidth: 0 },
                      ]}
                    >
                      <View style={[styles.topChoreRank, { backgroundColor: colors.primary + '20' }]}>
                        <Text style={[styles.topChoreRankText, { color: colors.primary }]}>
                          #{index + 1}
                        </Text>
                      </View>
                      <View style={styles.topChoreInfo}>
                        <Text style={[styles.topChoreTitle, { color: colors.textPrimary }]}>
                          {chore.title}
                        </Text>
                        <Text style={[styles.topChoreStats, { color: colors.textSecondary }]}>
                          {chore.count} time{chore.count !== 1 ? 's' : ''} • {chore.points} points
                        </Text>
                      </View>
                    </View>
                  ))}
                </View>
              </BoldCard>
            )}
          </>
        ) : (
          /* Timeline View */
          <View style={styles.timelineContainer}>
            {timelineChores.length > 0 ? (
              <>
                <SectionHeader
                  title="Completion Timeline"
                  subtitle={`${timelineChores.length} completed chore${timelineChores.length !== 1 ? 's' : ''}`}
                  icon="list"
                  style={{ marginHorizontal: 16, marginTop: 16 }}
                />
                <View style={styles.timeline}>
                  {timelineChores.map((chore, index) => renderTimelineItem(chore, index))}
                </View>
              </>
            ) : (
              <View style={styles.emptyState}>
                <AppIcon name="document-text-outline" size={64} color={colors.textTertiary} />
                <Text style={[styles.emptyText, { color: colors.textPrimary }]}>
                  No completed chores
                </Text>
                <Text style={[styles.emptySubtext, { color: colors.textSecondary }]}>
                  Complete some chores to see your history here
                </Text>
              </View>
            )}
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
  periodSelector: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 8,
    borderRadius: 12,
    padding: 4,
    borderWidth: 1,
  },
  periodButton: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  periodButtonText: {
    fontSize: 14,
  },
  tabSelector: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginBottom: 16,
    borderRadius: 12,
    padding: 4,
    borderWidth: 1,
  },
  tabButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    gap: 8,
  },
  tabButtonText: {
    fontSize: 14,
  },
  metricsRow: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginBottom: 16,
  },
  chartCard: {
    marginHorizontal: 16,
    marginBottom: 16,
    padding: 16,
  },
  chartContainer: {
    alignItems: 'center',
    marginTop: 16,
  },
  categoryList: {
    marginTop: 16,
    gap: 12,
  },
  categoryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  categoryColor: {
    width: 16,
    height: 16,
    borderRadius: 8,
  },
  categoryInfo: {
    flex: 1,
  },
  categoryName: {
    fontSize: 16,
    fontWeight: '600',
  },
  categoryCount: {
    fontSize: 14,
    marginTop: 2,
  },
  topChoresList: {
    marginTop: 16,
  },
  topChoreItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    gap: 12,
  },
  topChoreRank: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topChoreRankText: {
    fontSize: 14,
    fontWeight: '700',
  },
  topChoreInfo: {
    flex: 1,
  },
  topChoreTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  topChoreStats: {
    fontSize: 14,
    marginTop: 2,
  },
  timelineContainer: {
    flex: 1,
  },
  timeline: {
    marginHorizontal: 16,
    marginTop: 16,
    paddingLeft: 16,
  },
  timelineItem: {
    flexDirection: 'row',
    marginBottom: 24,
    position: 'relative',
  },
  timelineDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    position: 'absolute',
    left: -6,
    top: 4,
    zIndex: 1,
  },
  timelineContent: {
    flex: 1,
    marginLeft: 16,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
  },
  timelineHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  timelineTitle: {
    fontSize: 16,
    fontWeight: '600',
    flex: 1,
  },
  timelinePoints: {
    fontSize: 16,
    fontWeight: '700',
    marginLeft: 8,
  },
  timelineMeta: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  timelineDate: {
    fontSize: 13,
  },
  timelineUser: {
    fontSize: 13,
  },
  timelineCategory: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  timelineCategoryText: {
    fontSize: 12,
    fontWeight: '500',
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

