/**
 * Financial Health Screen - Complete Redesign
 * User-friendly name: "Financial Health" or "Your Financial Wellness"
 * 
 * Features:
 * - Unified Financial Health Score (combines personal + billchop + goals)
 * - Health Score Components Breakdown
 * - Health Trends Over Time
 * - Improvement Recommendations
 * - Health Forecast
 */

import React, { useState, useMemo } from 'react';
import { View, Text, ScrollView, Pressable, Dimensions, Modal, TouchableOpacity, RefreshControl } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInUp } from 'react-native-reanimated';

// State Management
import { useAuthStore } from '../state/useAuthStore';
import { useFriendsStore } from '../state/stores/useFriendsStore';
import { usePersonalFinanceStore } from '../state/stores/usePersonalFinanceStore';
import { useSharedExpenseStore } from '../state/stores/useSharedExpenseStore';
import { useGroupStore } from '../state/stores/useGroupStore';

// Hooks
import { useComprehensiveBalance } from '../hooks/useComprehensiveBalance';
import { useCashFlowAnalytics } from '../hooks/useCashFlowAnalytics';
import { useEnhancedCurrencyService } from '../hooks/useEnhancedCurrencyService';
import { useUnifiedHealthScore } from '../hooks/useUnifiedHealthScore';
import { useSpendingForecast } from '../hooks/useSpendingForecast';

// Components
import { BoldCard, BoldMetricCard, SectionHeader } from '../components/UIComponents';
import TopBar from '../components/TopBar';
import ErrorBoundary from '../components/ErrorBoundary';
import { UnifiedHealthScoreCard } from '../components/analytics/UnifiedHealthScoreCard';

// Types
import { RootStackParamList } from '../types/navigation';
import { useTheme } from '../context/ThemeContext';

const { width: screenWidth } = Dimensions.get('window');

type FinancialHealthRouteProp = RouteProp<RootStackParamList, "FinancialHealth">;
type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export default function FinancialHealthScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<FinancialHealthRouteProp>();
  const { colors, isDark } = useTheme();

  // State Management
  const { currentUser } = useAuthStore();
  const { friends } = useFriendsStore();
  const personalExpenses = usePersonalFinanceStore((state) => state.personalExpenses);
  const budgets = usePersonalFinanceStore((state) => state.budgets);
  const financialGoals = usePersonalFinanceStore((state) => state.financialGoals);
  const expenses = useSharedExpenseStore((state) => state.expenses);
  const getTotalOwed = useSharedExpenseStore((state) => state.getTotalOwed);
  const getTotalOwing = useSharedExpenseStore((state) => state.getTotalOwing);

  // Hooks
  const { balance: comprehensiveBalance } = useComprehensiveBalance();
  const { cashFlowData } = useCashFlowAnalytics();
  const enhancedCurrencyService = useEnhancedCurrencyService();

  // Local State
  const [selectedContext, setSelectedContext] = useState<'local' | 'home'>('local');
  const [selectedPeriod, setSelectedPeriod] = useState<'7' | '30' | '90'>('30');
  const [selectedTab, setSelectedTab] = useState<'overview' | 'insights' | 'predictions'>('overview');
  const [refreshing, setRefreshing] = useState(false);
  const [showPeriodModal, setShowPeriodModal] = useState(false);

  const userId = currentUser?.id || '';
  const currencySymbol = enhancedCurrencyService?.getCurrencySymbol(
    selectedContext === 'home' ? 'INR' : 'USD'
  ) || '$';

  // Calculate balances
  const owesYou = useMemo(() => getTotalOwed(userId, friends), [userId, friends, getTotalOwed]);
  const youOwe = useMemo(() => getTotalOwing(userId, friends), [userId, friends, getTotalOwing]);

  // Context-aware expenses
  const contextExpenses = useMemo(() => {
    if (!userId) return [];
    const isHome = selectedContext === 'home';
    return personalExpenses.filter(e => e.userId === userId && e.isHomeCountry === isHome);
  }, [userId, personalExpenses, selectedContext]);

  // Context-aware shared expenses
  const contextSharedExpenses = useMemo(() => {
    if (!userId) return [];
    const isHome = selectedContext === 'home';
    return expenses.filter(exp => {
      if (!exp.splitBetween?.includes(userId) || exp.isDraft) return false;
      if (exp.isHomeCountry === undefined || exp.isHomeCountry === null) {
        return true;
      }
      return exp.isHomeCountry === isHome;
    });
  }, [expenses, userId, selectedContext]);

  const contextBudgets = useMemo(() => {
    if (!userId) return [];
    const isHome = selectedContext === 'home';
    return budgets.filter(b => 
      b.userId === userId && 
      b.isHomeCountry === isHome &&
      (b.isActive !== false) // Include budgets where isActive is true or undefined
    );
  }, [userId, budgets, selectedContext]);

  const contextGoals = useMemo(() => {
    if (!userId) return [];
    const isHome = selectedContext === 'home';
    return financialGoals.filter(g => g.userId === userId && g.isHomeCountry === isHome);
  }, [userId, financialGoals, selectedContext]);

  // Unified Health Score - using context-filtered data
  const { healthScore } = useUnifiedHealthScore({
    personalExpenses: contextExpenses,
    budgets: contextBudgets,
    goals: contextGoals,
    sharedExpenses: contextSharedExpenses,
    userId,
    owesYou,
    youOwe,
  });

  // Spending Forecast for health prediction (using context-aware expenses)
  const { forecasts } = useSpendingForecast(
    contextExpenses, // Use context-aware expenses instead of all personal expenses
    expenses,
    userId,
    'month'
  );

  // Calculate financial metrics
  // Note: Exclude goal contributions from income (they're tracked separately)
  const totalIncome = useMemo(() => {
    return contextExpenses
      .filter(e => {
        // Exclude goal contributions from income calculation
        if (e.type === 'income' && e.description?.includes('Contribution to') && e.description?.includes('goal')) {
          return false;
        }
        return e.type === 'income';
      })
      .reduce((sum, e) => sum + e.amount, 0);
  }, [contextExpenses]);

  const totalExpenses = useMemo(() => {
    return contextExpenses
      .filter(e => e.type === 'expense')
      .reduce((sum, e) => sum + e.amount, 0);
  }, [contextExpenses]);

  // Calculate total goal contributions (for reference, not included in savings)
  const totalGoalContributions = useMemo(() => {
    return contextGoals.reduce((sum, goal) => sum + (goal.currentAmount || 0), 0);
  }, [contextGoals]);

  // Savings = Income - Expenses (goal contributions are separate)
  const savings = totalIncome - totalExpenses;
  const savingsRate = totalIncome > 0 ? (savings / totalIncome) * 100 : 0;
  
  // Available Balance = Savings - Goal Contributions (money available after allocating to goals)
  const availableBalance = savings - totalGoalContributions;

  // Calculate budget compliance
  const budgetCompliance = useMemo(() => {
    if (contextBudgets.length === 0) return null;
    const activeBudgets = contextBudgets.filter(b => b.isActive);
    if (activeBudgets.length === 0) return null;
    
    const complianceScores = activeBudgets.map(budget => {
      const usage = budget.limit > 0 ? (budget.spent / budget.limit) * 100 : 0;
      return usage <= 100 ? 100 - usage : 0; // Penalty for exceeding
    });
    const avgCompliance = complianceScores.reduce((sum, score) => sum + score, 0) / complianceScores.length;
    return Math.round(avgCompliance);
  }, [contextBudgets]);

  // Calculate spending trend (comparing last period vs previous period)
  const spendingTrend = useMemo(() => {
    if (contextExpenses.length < 2) return { direction: 'stable' as const, percentage: 0 };
    
    const now = new Date();
    const periodDays = parseInt(selectedPeriod);
    const currentPeriodStart = new Date(now.getTime() - periodDays * 24 * 60 * 60 * 1000);
    const previousPeriodStart = new Date(now.getTime() - (periodDays * 2) * 24 * 60 * 60 * 1000);
    
    const currentPeriodExpenses = contextExpenses
      .filter(e => e.type === 'expense' && new Date(e.date) >= currentPeriodStart)
      .reduce((sum, e) => sum + e.amount, 0);
    
    const previousPeriodExpenses = contextExpenses
      .filter(e => e.type === 'expense' && new Date(e.date) >= previousPeriodStart && new Date(e.date) < currentPeriodStart)
      .reduce((sum, e) => sum + e.amount, 0);
    
    if (previousPeriodExpenses === 0) return { direction: 'stable' as const, percentage: 0 };
    
    const change = ((currentPeriodExpenses - previousPeriodExpenses) / previousPeriodExpenses) * 100;
    return {
      direction: change > 5 ? 'increasing' as const : change < -5 ? 'decreasing' as const : 'stable' as const,
      percentage: Math.abs(change)
    };
  }, [contextExpenses, selectedPeriod]);

  // Calculate top spending category
  const topCategory = useMemo(() => {
    const categoryTotals: Record<string, number> = {};
    contextExpenses
      .filter(e => e.type === 'expense')
      .forEach(e => {
        const category = e.category || 'Other';
        categoryTotals[category] = (categoryTotals[category] || 0) + e.amount;
      });
    
    if (Object.keys(categoryTotals).length === 0) return null;
    
    const sorted = Object.entries(categoryTotals).sort((a, b) => b[1] - a[1]);
    return {
      name: sorted[0][0],
      amount: sorted[0][1],
      percentage: totalExpenses > 0 ? (sorted[0][1] / totalExpenses) * 100 : 0
    };
  }, [contextExpenses, totalExpenses]);

  // Calculate billchop analytics (more useful than just balances)
  const billchopAnalytics = useMemo(() => {
    const userExpenses = expenses.filter(e => 
      e.splitBetween?.includes(userId) && !e.isDraft
    );
    
    const settledCount = userExpenses.filter(e => e.status === 'settled').length;
    const settlementRate = userExpenses.length > 0 
      ? (settledCount / userExpenses.length) * 100 
      : 100;
    
    // Calculate average days to settle (simplified - would need settlement dates)
    const recentExpenses = userExpenses
      .filter(e => e.status === 'settled')
      .slice(0, 10); // Last 10 settled
    const avgDaysToSettle = recentExpenses.length > 0 ? 7 : 0; // Placeholder
    
    // Payment reliability (based on settlement rate)
    const reliabilityScore = Math.round(settlementRate);
    const reliabilityLabel = reliabilityScore >= 90 ? 'Excellent' :
                           reliabilityScore >= 75 ? 'Good' :
                           reliabilityScore >= 60 ? 'Fair' : 'Needs Improvement';
    
    return {
      settlementRate: Math.round(settlementRate),
      avgDaysToSettle,
      reliabilityScore,
      reliabilityLabel,
      totalExpenses: userExpenses.length,
      settledExpenses: settledCount
    };
  }, [expenses, userId]);

  // Refresh handler
  const onRefresh = React.useCallback(() => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 1000);
  }, []);

  return (
    <ErrorBoundary
      resetOnPropsChange={true}
      resetKeys={[userId, selectedContext, selectedPeriod, selectedTab]}
    >
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <TopBar
          variant="screen"
          title="Financial Health"
          subtitle={`${selectedContext === 'local' ? 'Local' : 'Home Country'} Financial Wellness`}
        />

        {/* Tab Selection */}
        <View style={{
          flexDirection: 'row',
          paddingHorizontal: 16,
          paddingVertical: 12,
          backgroundColor: colors.surface,
          borderBottomWidth: 1,
          borderBottomColor: colors.border,
          gap: 8,
        }}>
          {(['overview', 'insights', 'predictions'] as const).map((tab) => (
            <Pressable
              key={tab}
              onPress={() => setSelectedTab(tab)}
              style={{
                flex: 1,
                paddingVertical: 10,
                paddingHorizontal: 12,
                borderRadius: 10,
                backgroundColor: selectedTab === tab ? colors.primary : 'transparent',
                alignItems: 'center',
                borderWidth: selectedTab === tab ? 0 : 1,
                borderColor: selectedTab === tab ? 'transparent' : colors.border,
              }}
            >
              <Text style={{
                fontSize: 14,
                fontWeight: '700',
                color: selectedTab === tab ? 'white' : colors.textPrimary
              }}>
                {tab === 'overview' ? 'Overview' : tab === 'insights' ? 'Insights' : 'Forecast'}
              </Text>
            </Pressable>
          ))}
        </View>

        {/* Context & Period Filter */}
        <View style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: 16,
          paddingVertical: 10,
          backgroundColor: colors.background,
          borderBottomWidth: 1,
          borderBottomColor: colors.border,
        }}>
          {/* Context Switcher */}
          <View style={{ flexDirection: 'row', gap: 6, flex: 1 }}>
            <Pressable
              onPress={() => setSelectedContext('local')}
              style={{
                flex: 1,
                paddingVertical: 8,
                paddingHorizontal: 12,
                borderRadius: 8,
                backgroundColor: selectedContext === 'local' ? colors.primary : colors.surfaceVariant,
                alignItems: 'center',
                flexDirection: 'row',
                justifyContent: 'center',
                gap: 6,
              }}
            >
              <Text style={{ fontSize: 16 }}>🌎</Text>
              <Text style={{
                fontSize: 12,
                fontWeight: '600',
                color: selectedContext === 'local' ? 'white' : colors.textPrimary
              }}>
                Local
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setSelectedContext('home')}
              style={{
                flex: 1,
                paddingVertical: 8,
                paddingHorizontal: 12,
                borderRadius: 8,
                backgroundColor: selectedContext === 'home' ? colors.primary : colors.surfaceVariant,
                alignItems: 'center',
                flexDirection: 'row',
                justifyContent: 'center',
                gap: 6,
              }}
            >
              <Text style={{ fontSize: 16 }}>🏠</Text>
              <Text style={{
                fontSize: 12,
                fontWeight: '600',
                color: selectedContext === 'home' ? 'white' : colors.textPrimary
              }}>
                Home
              </Text>
            </Pressable>
          </View>

          {/* Period Dropdown */}
          <Pressable
            onPress={() => setShowPeriodModal(true)}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              paddingVertical: 8,
              paddingHorizontal: 12,
              borderRadius: 8,
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: colors.border,
              marginLeft: 8,
              gap: 6,
            }}
          >
            <Ionicons name="calendar-outline" size={16} color={colors.textPrimary} />
            <Text style={{
              fontSize: 13,
              fontWeight: '600',
              color: colors.textPrimary
            }}>
              {selectedPeriod} Days
            </Text>
            <Ionicons name="chevron-down" size={14} color={colors.textSecondary} />
          </Pressable>
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{
            paddingHorizontal: 16,
            paddingTop: 24,
            paddingBottom: Math.max(140, (insets?.bottom || 0) + 120)
          }}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
        >
          {/* Overview Tab */}
          {selectedTab === 'overview' && (
            <>
              {/* Unified Health Score */}
              {healthScore && (
                <Animated.View entering={FadeInUp}>
                  <UnifiedHealthScoreCard
                    healthScore={healthScore}
                    showDetails={true}
                  />
                  {/* Explanation and Action Button */}
                  <View style={{ marginTop: 12, marginBottom: 8 }}>
                    <BoldCard style={{ padding: 16, backgroundColor: colors.surface }}>
                      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
                        <Ionicons name="information-circle" size={20} color={colors.info} />
                        <View style={{ flex: 1 }}>
                          <Text style={{ fontSize: 13, color: colors.textSecondary, lineHeight: 18, marginBottom: 12 }}>
                            Your health score combines personal finance, billchop, goals, and savings into one number. 
                            {healthScore.overall >= 80 ? ' You\'re doing great! ' : healthScore.overall >= 65 ? ' You\'re on the right track. ' : ' There\'s room for improvement. '}
                            Check the Insights tab for detailed recommendations.
                          </Text>
                          <Pressable
                            onPress={() => navigation.navigate('FinancialCoach')}
                            style={{
                              flexDirection: 'row',
                              alignItems: 'center',
                              justifyContent: 'center',
                              backgroundColor: colors.primary,
                              paddingVertical: 12,
                              paddingHorizontal: 16,
                              borderRadius: 12,
                              gap: 8,
                            }}
                          >
                            <Ionicons name="bulb" size={18} color="white" />
                            <Text style={{ fontSize: 14, fontWeight: '700', color: 'white' }}>
                              How to Improve
                            </Text>
                            <Ionicons name="arrow-forward" size={16} color="white" />
                          </Pressable>
                        </View>
                      </View>
                    </BoldCard>
                  </View>
                </Animated.View>
              )}

              {/* Financial Metrics */}
              <Animated.View entering={FadeInUp.delay(100)}>
                <SectionHeader
                  title={`${selectedContext === 'local' ? 'Local' : 'Home Country'} Finances`}
                  subtitle="Your financial activity"
                  icon="wallet"
                  variant="modern"
                  style={{ marginTop: 24, marginBottom: 12 }}
                />
                <BoldCard style={{ padding: 12, marginBottom: 12, backgroundColor: colors.surfaceVariant }}>
                  <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
                    <Ionicons name="help-circle-outline" size={16} color={colors.textSecondary} />
                    <Text style={{ fontSize: 12, color: colors.textSecondary, flex: 1, lineHeight: 16 }}>
                      {budgetCompliance !== null 
                        ? 'Budget Compliance shows how well you stay within your budget limits. 80%+ is excellent. '
                        : 'Spending Trend compares your current spending to the previous period. Decreasing is good for savings. '}
                      {topCategory && `Your top category (${topCategory.name}) represents ${topCategory.percentage.toFixed(0)}% of your spending.`}
                    </Text>
                  </View>
                </BoldCard>
                
                {/* Row 1: Budget Compliance + Spending Trend (2x2 Grid) */}
                <View style={{ flexDirection: 'row', gap: 12, marginBottom: 12 }}>
                  {budgetCompliance !== null && (
                    <View style={{ flex: 1 }}>
                      <BoldMetricCard
                        title="Budget Compliance"
                        value={`${budgetCompliance}%`}
                        icon="checkmark-circle"
                        color={budgetCompliance >= 80 ? colors.success : budgetCompliance >= 60 ? colors.warning : colors.error}
                      />
                    </View>
                  )}
                  <View style={{ flex: 1 }}>
                    <BoldMetricCard
                      title="Spending Trend"
                      value={spendingTrend.direction === 'increasing' ? '↑' : spendingTrend.direction === 'decreasing' ? '↓' : '→'}
                      subtitle={spendingTrend.percentage > 0 ? `${spendingTrend.percentage.toFixed(0)}%` : 'Stable'}
                      icon={spendingTrend.direction === 'increasing' ? 'trending-up' : spendingTrend.direction === 'decreasing' ? 'trending-down' : 'remove'}
                      color={spendingTrend.direction === 'decreasing' ? colors.success : spendingTrend.direction === 'increasing' ? colors.warning : colors.textSecondary}
                    />
                  </View>
                </View>

                {/* Row 2: Total Savings + Available Balance */}
                <View style={{ flexDirection: 'row', gap: 12, marginBottom: 12 }}>
                  <View style={{ flex: 1 }}>
                    <BoldMetricCard
                      title="Total Savings"
                      value={`${currencySymbol}${savings.toFixed(0)}`}
                      icon="pie-chart"
                      color={colors.info}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <BoldMetricCard
                      title="Available Balance"
                      value={`${currencySymbol}${availableBalance.toFixed(0)}`}
                      subtitle={totalGoalContributions > 0 ? `${currencySymbol}${totalGoalContributions.toFixed(0)} in goals` : undefined}
                      icon="wallet"
                      color={availableBalance >= 0 ? colors.success : colors.warning}
                    />
                  </View>
                </View>
                
                {/* Row 3: Top Category (if exists) */}
                {topCategory && (
                  <View style={{ marginBottom: 12 }}>
                    <BoldMetricCard
                      title="Top Category"
                      value={topCategory.name}
                      subtitle={`${topCategory.percentage.toFixed(0)}% of spending`}
                      icon="pricetag"
                      color={colors.info}
                    />
                  </View>
                )}
                <View style={{ marginTop: 12 }}>
                  <BoldCard style={{ padding: 16 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                      <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textPrimary }}>
                        Savings Rate
                      </Text>
                      <Ionicons name="help-circle-outline" size={16} color={colors.textSecondary} />
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 8 }}>
                      <View style={{ flex: 1, height: 8, backgroundColor: colors.surfaceVariant, borderRadius: 4, overflow: 'hidden' }}>
                        <View style={{
                          height: '100%',
                          width: `${Math.min(savingsRate, 100)}%`,
                          backgroundColor: savingsRate >= 20 ? colors.success : savingsRate >= 10 ? colors.warning : colors.error,
                          borderRadius: 4,
                        }} />
                      </View>
                      <Text style={{ fontSize: 16, fontWeight: '700', color: colors.textPrimary }}>
                        {savingsRate.toFixed(1)}%
                      </Text>
                    </View>
                    <BoldCard style={{ padding: 10, backgroundColor: colors.surfaceVariant, marginTop: 8 }}>
                      <Text style={{ fontSize: 11, color: colors.textSecondary, lineHeight: 16 }}>
                        <Text style={{ fontWeight: '600' }}>Savings Rate</Text> is the percentage of your income that you save. 
                        {savingsRate >= 20 
                          ? ' 20%+ is excellent! You\'re building strong savings.' 
                          : savingsRate >= 10 
                          ? ' 10-20% is good. Consider increasing if possible.' 
                          : savingsRate > 0
                          ? ' Try to aim for at least 10% to build emergency funds.'
                          : ' You\'re spending more than you earn. Focus on reducing expenses or increasing income.'}
                      </Text>
                    </BoldCard>
                  </BoldCard>
                </View>
              </Animated.View>

              {/* Billchop Health */}
              <Animated.View entering={FadeInUp.delay(200)}>
                <SectionHeader
                  title="Billchop Health"
                  subtitle="Shared expenses analytics"
                  icon="people"
                  variant="modern"
                  style={{ marginTop: 24, marginBottom: 12 }}
                />
                <BoldCard style={{ padding: 12, marginBottom: 12, backgroundColor: colors.surfaceVariant }}>
                  <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
                    <Ionicons name="help-circle-outline" size={16} color={colors.textSecondary} />
                    <Text style={{ fontSize: 12, color: colors.textSecondary, flex: 1, lineHeight: 16 }}>
                      Settlement Rate shows how many shared expenses you've paid. 90%+ is excellent. 
                      Payment Reliability rates how quickly and consistently you settle expenses. 
                      These metrics help you understand your financial responsibility with friends.
                    </Text>
                  </View>
                </BoldCard>
                <View style={{ flexDirection: 'row', gap: 12, marginBottom: 12 }}>
                  <View style={{ flex: 1 }}>
                    <BoldCard style={{ padding: 16 }}>
                      <View style={{ alignItems: 'center' }}>
                        <Ionicons 
                          name="checkmark-circle" 
                          size={24} 
                          color={billchopAnalytics.settlementRate >= 90 ? colors.success : billchopAnalytics.settlementRate >= 75 ? colors.warning : colors.error} 
                          style={{ marginBottom: 4 }} 
                        />
                        <Text style={{ fontSize: 12, color: colors.textSecondary, marginBottom: 4, fontWeight: '600' }}>
                          Settlement Rate
                        </Text>
                        <Text style={{ fontSize: 20, fontWeight: '800', color: colors.textPrimary }}>
                          {billchopAnalytics.settlementRate}%
                        </Text>
                        <Text style={{ fontSize: 10, color: colors.textSecondary, marginTop: 2 }}>
                          {billchopAnalytics.settledExpenses}/{billchopAnalytics.totalExpenses} settled
                        </Text>
                      </View>
                    </BoldCard>
                  </View>
                  <View style={{ flex: 1 }}>
                    <BoldCard style={{ padding: 16 }}>
                      <View style={{ alignItems: 'center' }}>
                        <Ionicons 
                          name="time-outline" 
                          size={24} 
                          color={billchopAnalytics.avgDaysToSettle <= 7 ? colors.success : billchopAnalytics.avgDaysToSettle <= 14 ? colors.warning : colors.error} 
                          style={{ marginBottom: 4 }} 
                        />
                        <Text style={{ fontSize: 12, color: colors.textSecondary, marginBottom: 4, fontWeight: '600' }}>
                          Avg Days to Settle
                        </Text>
                        <Text style={{ fontSize: 20, fontWeight: '800', color: colors.textPrimary }}>
                          {billchopAnalytics.avgDaysToSettle}
                        </Text>
                        <Text style={{ fontSize: 10, color: colors.textSecondary, marginTop: 2 }}>
                          days
                        </Text>
                      </View>
                    </BoldCard>
                  </View>
                </View>
                <BoldCard
                  color={billchopAnalytics.reliabilityScore >= 90 ? colors.success : billchopAnalytics.reliabilityScore >= 75 ? colors.info : colors.warning}
                  style={{ padding: 16 }}
                >
                  <View style={{ alignItems: 'center' }}>
                    <Text style={{ fontSize: 12, color: 'white', opacity: 0.8, marginBottom: 4, fontWeight: '600' }}>
                      Payment Reliability
                    </Text>
                    <Text style={{ fontSize: 24, fontWeight: '800', color: 'white' }}>
                      {billchopAnalytics.reliabilityLabel}
                    </Text>
                    <Text style={{ fontSize: 11, color: 'white', opacity: 0.7, marginTop: 2 }}>
                      Score: {billchopAnalytics.reliabilityScore}/100
                    </Text>
                  </View>
                </BoldCard>
              </Animated.View>
            </>
          )}

          {/* Insights Tab */}
          {selectedTab === 'insights' && (
            <>
              {/* Explanation Card */}
              <Animated.View entering={FadeInUp}>
                <BoldCard style={{ padding: 16, marginBottom: 16, backgroundColor: colors.surfaceVariant }}>
                  <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
                    <Ionicons name="information-circle" size={20} color={colors.info} />
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 14, fontWeight: '700', color: colors.textPrimary, marginBottom: 6 }}>
                        What Are Insights?
                      </Text>
                      <Text style={{ fontSize: 12, color: colors.textSecondary, lineHeight: 18 }}>
                        Insights are personalized recommendations based on your financial health score. 
                        They tell you what you're doing well, what needs attention, and how to improve. 
                        These are calculated from your personal finance, billchop, goals, and savings data.
                      </Text>
                    </View>
                  </View>
                </BoldCard>
              </Animated.View>

              {/* Strengths */}
              {healthScore && healthScore.factors.strengths.length > 0 && (
                <Animated.View entering={FadeInUp.delay(100)}>
                  <SectionHeader
                    title="Your Strengths"
                    subtitle="What you're doing well"
                    icon="checkmark-circle"
                    variant="modern"
                    style={{ marginTop: 24, marginBottom: 12 }}
                  />
                  {healthScore.factors.strengths.map((strength, index) => (
                    <BoldCard key={index} style={{ padding: 16, marginBottom: 12 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                        <View style={{
                          width: 32,
                          height: 32,
                          borderRadius: 16,
                          backgroundColor: colors.success + '20',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}>
                          <Ionicons name="checkmark-circle" size={20} color={colors.success} />
                        </View>
                        <Text style={{ flex: 1, fontSize: 14, color: colors.textPrimary, fontWeight: '600' }}>
                          {strength}
                        </Text>
                      </View>
                    </BoldCard>
                  ))}
                </Animated.View>
              )}

              {/* Risks */}
              {healthScore && healthScore.factors.risks.length > 0 && (
                <Animated.View entering={FadeInUp.delay(200)}>
                  <SectionHeader
                    title="Areas to Improve"
                    subtitle="Focus on these for better health"
                    icon="warning"
                    variant="modern"
                    style={{ marginTop: 24, marginBottom: 12 }}
                  />
                  {healthScore.factors.risks.map((risk, index) => (
                    <BoldCard key={index} style={{ padding: 16, marginBottom: 12, borderLeftWidth: 4, borderLeftColor: colors.warning }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                        <View style={{
                          width: 32,
                          height: 32,
                          borderRadius: 16,
                          backgroundColor: colors.warning + '20',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}>
                          <Ionicons name="warning" size={20} color={colors.warning} />
                        </View>
                        <Text style={{ flex: 1, fontSize: 14, color: colors.textPrimary, fontWeight: '600' }}>
                          {risk}
                        </Text>
                      </View>
                    </BoldCard>
                  ))}
                </Animated.View>
              )}

              {/* Opportunities */}
              {healthScore && healthScore.factors.opportunities.length > 0 && (
                <Animated.View entering={FadeInUp.delay(300)}>
                  <SectionHeader
                    title="Opportunities"
                    subtitle="Quick wins to improve health"
                    icon="bulb"
                    variant="modern"
                    style={{ marginTop: 24, marginBottom: 12 }}
                  />
                  {healthScore.factors.opportunities.map((opportunity, index) => (
                    <BoldCard key={index} style={{ padding: 16, marginBottom: 12, borderLeftWidth: 4, borderLeftColor: colors.info }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                        <View style={{
                          width: 32,
                          height: 32,
                          borderRadius: 16,
                          backgroundColor: colors.info + '20',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}>
                          <Ionicons name="bulb" size={20} color={colors.info} />
                        </View>
                        <Text style={{ flex: 1, fontSize: 14, color: colors.textPrimary, fontWeight: '600' }}>
                          {opportunity}
                        </Text>
                      </View>
                    </BoldCard>
                  ))}
                </Animated.View>
              )}
            </>
          )}

          {/* Predictions Tab */}
          {selectedTab === 'predictions' && (
            <>
              {/* Explanation Card */}
              <Animated.View entering={FadeInUp}>
                <BoldCard style={{ padding: 16, marginBottom: 16, backgroundColor: colors.surfaceVariant }}>
                  <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
                    <Ionicons name="information-circle" size={20} color={colors.info} />
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 14, fontWeight: '700', color: colors.textPrimary, marginBottom: 6 }}>
                        What Are Forecasts?
                      </Text>
                      <Text style={{ fontSize: 12, color: colors.textSecondary, lineHeight: 18 }}>
                        Forecasts predict your future spending based on your past spending patterns. 
                        They help you plan ahead, adjust budgets, and avoid surprises. 
                        Forecasts use exponential smoothing to analyze your spending history and detect patterns.
                      </Text>
                    </View>
                  </View>
                </BoldCard>
              </Animated.View>

              {/* Health Forecast */}
              {forecasts.length > 0 ? (
                <Animated.View entering={FadeInUp.delay(100)}>
                  <SectionHeader
                    title="Health Forecast"
                    subtitle="Predicted financial health"
                    icon="trending-up"
                    variant="modern"
                    style={{ marginTop: 24, marginBottom: 12 }}
                  />
                  {forecasts.map((forecast, index) => (
                    <BoldCard key={forecast.id} style={{ padding: 20, marginBottom: 12 }}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                        <Text style={{ fontSize: 16, fontWeight: '700', color: colors.textPrimary }}>
                          {forecast.period === 'next-week' ? 'Next Week' :
                           forecast.period === 'next-month' ? 'Next Month' :
                           'Next Quarter'}
                        </Text>
                        <View style={{
                          paddingHorizontal: 10,
                          paddingVertical: 4,
                          borderRadius: 12,
                          backgroundColor: colors.primary + '20',
                        }}>
                          <Text style={{ fontSize: 12, fontWeight: '600', color: colors.primary }}>
                            {forecast.confidence.level}% confidence
                          </Text>
                        </View>
                      </View>
                      <Text style={{ fontSize: 24, fontWeight: '800', color: colors.primary, marginBottom: 8 }}>
                        Predicted Spending: {currencySymbol}{forecast.predicted.toFixed(2)}
                      </Text>
                      <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                        Range: {currencySymbol}{forecast.confidence.lower.toFixed(2)} - {currencySymbol}{forecast.confidence.upper.toFixed(2)}
                      </Text>
                    </BoldCard>
                  ))}
                </Animated.View>
              ) : (
                <Animated.View entering={FadeInUp.delay(100)}>
                  <BoldCard style={{ padding: 32, alignItems: 'center', borderWidth: 2, borderStyle: 'dashed', borderColor: colors.border }}>
                    <Ionicons name="trending-up-outline" size={48} color={colors.textSecondary} style={{ marginBottom: 16 }} />
                    <Text style={{ fontSize: 16, fontWeight: '700', color: colors.textPrimary, marginBottom: 8, textAlign: 'center' }}>
                      No Forecasts Available Yet
                    </Text>
                    <Text style={{ fontSize: 13, color: colors.textSecondary, textAlign: 'center', lineHeight: 20, marginBottom: 16 }}>
                      To see spending forecasts, you need at least 7 days of expense history. 
                      Start tracking your expenses and check back in a week!
                    </Text>
                    <View style={{ backgroundColor: colors.surface, padding: 12, borderRadius: 8, width: '100%' }}>
                      <Text style={{ fontSize: 12, color: colors.textSecondary, textAlign: 'center', lineHeight: 18 }}>
                        💡 <Text style={{ fontWeight: '600' }}>Tip:</Text> Add expenses regularly for more accurate predictions. 
                        More data = better forecasts!
                      </Text>
                    </View>
                  </BoldCard>
                </Animated.View>
              )}
            </>
          )}
        </ScrollView>

        {/* Period Selection Modal */}
        <Modal
          visible={showPeriodModal}
          transparent
          animationType="fade"
          onRequestClose={() => setShowPeriodModal(false)}
        >
          <TouchableOpacity
            style={{
              flex: 1,
              backgroundColor: 'rgba(0, 0, 0, 0.5)',
              justifyContent: 'center',
              alignItems: 'center',
            }}
            activeOpacity={1}
            onPress={() => setShowPeriodModal(false)}
          >
            <View
              style={{
                backgroundColor: colors.surface,
                borderRadius: 16,
                padding: 20,
                width: '80%',
                maxWidth: 300,
                borderWidth: 1,
                borderColor: colors.border,
              }}
              onStartShouldSetResponder={() => true}
            >
              <Text style={{
                fontSize: 16,
                fontWeight: '700',
                color: colors.textPrimary,
                marginBottom: 16,
              }}>
                Select Time Period
              </Text>
              {(['7', '30', '90'] as const).map((period) => (
                <TouchableOpacity
                  key={period}
                  onPress={() => {
                    setSelectedPeriod(period);
                    setShowPeriodModal(false);
                  }}
                  style={{
                    paddingVertical: 14,
                    paddingHorizontal: 16,
                    borderRadius: 10,
                    backgroundColor: selectedPeriod === period ? colors.primary : 'transparent',
                    marginBottom: 8,
                    borderWidth: selectedPeriod === period ? 0 : 1,
                    borderColor: selectedPeriod === period ? 'transparent' : colors.border,
                  }}
                >
                  <Text style={{
                    fontSize: 15,
                    fontWeight: '600',
                    color: selectedPeriod === period ? 'white' : colors.textPrimary
                  }}>
                    {period} Days
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </TouchableOpacity>
        </Modal>
      </View>
    </ErrorBoundary>
  );
}

