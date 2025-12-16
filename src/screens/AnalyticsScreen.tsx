/**
 * Analytics Screen - Complete Redesign
 * User-friendly name: "Spending Insights" or "Your Financial Analytics"
 * 
 * Features:
 * - Unified Financial Health Score
 * - Spending Alerts (Unusual Spending) - Now considers budgets
 * - Spending Habits
 * - Money Flow Diagram
 * - Spending Forecast with Trend Analysis
 * - What If Scenarios
 * - Group Spending Analytics
 */

import React, { useState, useMemo } from 'react';
import { View, Text, ScrollView, Pressable, Dimensions, Modal, TouchableOpacity, TextInput } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { useProfileStore } from '../state/stores/useProfileStore';
import { useFriendsStore } from '../state/stores/useFriendsStore';
import { usePersonalFinanceStore } from '../state/stores/usePersonalFinanceStore';
import { useSharedExpenseStore } from '../state/stores/useSharedExpenseStore';
import { useGroupStore } from '../state/stores/useGroupStore';
import { useAuthStore } from '../state/useAuthStore';
import { useTheme } from '../context/ThemeContext';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { CustomLineChart, CustomBarChart } from '../components/charts';
import TopBar from '../components/TopBar';
import { BoldCard, BoldMetricCard, SectionHeader } from '../components/UIComponents';
import { RootStackParamList } from '../types/navigation';
import { useCurrencyManager } from '../components/forms/useCurrencyManager';
import ErrorBoundary from '../components/ErrorBoundary';
import { useEnhancedCurrencyService } from '../hooks/useEnhancedCurrencyService';

// New hooks - using user-friendly names
import { useUnusualSpendingDetection } from '../hooks/useUnusualSpendingDetection';
import { useSpendingHabits } from '../hooks/useSpendingHabits';
import { useUnifiedHealthScore } from '../hooks/useUnifiedHealthScore';
import { useSpendingForecast } from '../hooks/useSpendingForecast';
import { useMoneyFlowDiagram } from '../hooks/useMoneyFlowDiagram';
import { useGroupSpendingAnalytics } from '../hooks/useGroupSpendingAnalytics';
import { useWhatIfScenarios } from '../hooks/useWhatIfScenarios';

// New components - Professional designs
import { UnusualSpendingCard } from '../components/analytics/UnusualSpendingCard';
import { SpendingHabitsCard } from '../components/analytics/SpendingHabitsCard';
import { UnifiedHealthScoreCard } from '../components/analytics/UnifiedHealthScoreCard';
import { VerticalFlowDiagram } from '../components/analytics/VerticalFlowDiagram';
import { ModernDonutChart } from '../components/analytics/ModernDonutChart';

const { width: screenWidth } = Dimensions.get('window');

type AnalyticsRouteProp = RouteProp<RootStackParamList, "Analytics">;

export default function AnalyticsScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const route = useRoute<AnalyticsRouteProp>();
  const { colors, isDark } = useTheme();
  const { currentUser } = useProfileStore();
  const { friends } = useFriendsStore();
  const personalExpenses = usePersonalFinanceStore((state) => state.personalExpenses);
  const budgets = usePersonalFinanceStore((state) => state.budgets);
  const goals = usePersonalFinanceStore((state) => state.financialGoals);
  const expenses = useSharedExpenseStore((state) => state.expenses);
  const groups = useGroupStore((state) => state.groups);
  const getTotalOwed = useSharedExpenseStore((state) => state.getTotalOwed);
  const getTotalOwing = useSharedExpenseStore((state) => state.getTotalOwing);
  
  // Currency management
  const routeParams = route.params;
  const selectedMode = routeParams?.selectedMode || 'local';
  const currencyManager = useCurrencyManager();
  const enhancedCurrencyService = useEnhancedCurrencyService();
  
  const userId = currentUser?.id || '';
  
  // State
  const [selectedContext, setSelectedContext] = useState<'local' | 'home'>('local');
  const [selectedPeriod, setSelectedPeriod] = useState<'week' | 'month' | 'quarter'>('month');
  const [selectedTab, setSelectedTab] = useState<'overview' | 'insights' | 'predictions'>('overview');
  const [showPeriodModal, setShowPeriodModal] = useState(false);
  const [showWhatIfModal, setShowWhatIfModal] = useState(false);
  const [whatIfScenario, setWhatIfScenario] = useState<{
    income?: number;
    expenses?: Record<string, number>;
    billchop?: number;
  }>({});
  
  const currencySymbol = enhancedCurrencyService?.getCurrencySymbol(
    selectedContext === 'home' ? 'INR' : 'USD'
  ) || '$';
  
  // Calculate balances
  const owesYou = useMemo(() => getTotalOwed(userId, friends), [userId, friends, getTotalOwed]);
  const youOwe = useMemo(() => getTotalOwing(userId, friends), [userId, friends, getTotalOwing]);
  
  // Filter expenses by isHomeCountry to match selected context
  const isHomeCountry = selectedContext === 'home';
  const contextPersonalExpenses = useMemo(() => {
    return personalExpenses.filter(exp => {
      if (exp.userId !== userId) return false;
      if (exp.isHomeCountry === undefined || exp.isHomeCountry === null) {
        return true;
      }
      return exp.isHomeCountry === isHomeCountry;
    });
  }, [personalExpenses, userId, isHomeCountry]);
  
  const contextSharedExpenses = useMemo(() => {
    return expenses.filter(exp => {
      if (!exp.splitBetween?.includes(userId) || exp.isDraft) return false;
      if (exp.isHomeCountry === undefined || exp.isHomeCountry === null) {
        return true;
      }
      return exp.isHomeCountry === isHomeCountry;
    });
  }, [expenses, userId, isHomeCountry]);
  
  const contextBudgets = useMemo(() => {
    return budgets.filter(b => {
      if (b.userId !== userId) return false;
      if (b.isHomeCountry === undefined || b.isHomeCountry === null) {
        return true;
      }
      return b.isHomeCountry === isHomeCountry;
    });
  }, [budgets, userId, isHomeCountry]);
  
  const contextGoals = useMemo(() => {
    return goals.filter(g => {
      if (g.userId !== userId) return false;
      if (g.isHomeCountry === undefined || g.isHomeCountry === null) {
        return true;
      }
      return g.isHomeCountry === isHomeCountry;
    });
  }, [goals, userId, isHomeCountry]);
  
  // New analytics hooks - using context-filtered data
  const { unusualSpending, spendingAlerts } = useUnusualSpendingDetection(
    contextPersonalExpenses,
    contextSharedExpenses,
    userId,
    contextBudgets // Pass budgets to consider in unusual spending detection
  );
  
  const { habits, insights: habitInsights } = useSpendingHabits(
    contextPersonalExpenses,
    contextSharedExpenses,
    userId
  );
  
  const { healthScore } = useUnifiedHealthScore({
    personalExpenses: contextPersonalExpenses,
    budgets: contextBudgets,
    goals: contextGoals,
    sharedExpenses: contextSharedExpenses,
    userId,
    owesYou,
    youOwe,
  });
  
  const { forecasts } = useSpendingForecast(
    contextPersonalExpenses,
    contextSharedExpenses,
    userId,
    selectedPeriod,
    contextGoals
  );
  
  const { diagramData } = useMoneyFlowDiagram(
    contextPersonalExpenses,
    contextSharedExpenses,
    contextGoals,
    userId,
    currencyManager.isHomeCountry ? 'INR' : 'USD'
  );
  
  const { analytics: groupAnalytics } = useGroupSpendingAnalytics(
    contextSharedExpenses,
    groups,
    userId
  );
  
  // Calculate current financial metrics for What If scenarios
  const currentIncome = useMemo(() => {
    return contextPersonalExpenses
      .filter(e => e.type === 'income')
      .reduce((sum, e) => sum + e.amount, 0);
  }, [contextPersonalExpenses]);
  
  const currentExpenses = useMemo(() => {
    return contextPersonalExpenses
      .filter(e => e.type === 'expense')
      .reduce((sum, e) => sum + e.amount, 0);
  }, [contextPersonalExpenses]);
  
  const currentBillchopSpending = useMemo(() => {
    return contextSharedExpenses
      .filter(e => !e.isDraft)
      .reduce((sum, e) => sum + (e.amount / (e.splitBetween?.length || 1)), 0);
  }, [contextSharedExpenses]);
  
  const currentSavings = currentIncome - currentExpenses;
  const currentCashFlow = currentIncome - currentExpenses - currentBillchopSpending;
  
  // What If Scenarios
  const { scenarios } = useWhatIfScenarios(
    {
      personalExpenses: contextPersonalExpenses,
      budgets: contextBudgets,
      goals: contextGoals,
      sharedExpenses: contextSharedExpenses,
      userId,
      currentHealthScore: healthScore?.overall || 50,
      currentSavings,
      currentCashFlow,
    },
    whatIfScenario
  );
  
  // Filter expenses by period (using context-filtered expenses)
  const getDateRange = (period: 'week' | 'month' | 'quarter') => {
    const now = new Date();
    const start = new Date();
    switch (period) {
      case 'week':
        start.setDate(now.getDate() - 7);
        break;
      case 'month':
        start.setMonth(now.getMonth() - 1);
        break;
      case 'quarter':
        start.setMonth(now.getMonth() - 3);
        break;
    }
    return { start, end: now };
  };
  
  const filteredExpenses = useMemo(() => {
    const { start, end } = getDateRange(selectedPeriod);
    return contextSharedExpenses.filter(exp => {
      const expDate = new Date(exp.date);
      return expDate >= start && expDate <= end;
    });
  }, [contextSharedExpenses, selectedPeriod]);
  
  const filteredPersonalExpenses = useMemo(() => {
    const { start, end } = getDateRange(selectedPeriod);
    return contextPersonalExpenses.filter(exp => {
      if (exp.type !== 'expense') return false;
      const expDate = new Date(exp.date);
      return expDate >= start && expDate <= end;
    });
  }, [contextPersonalExpenses, selectedPeriod]);
  
  // Calculate totals
  const totalSpent = useMemo(() => {
    const sharedTotal = filteredExpenses.reduce((sum, exp) => {
      return sum + (exp.amount / (exp.splitBetween?.length || 1));
    }, 0);
    const personalTotal = filteredPersonalExpenses.reduce((sum, exp) => sum + exp.amount, 0);
    return sharedTotal + personalTotal;
  }, [filteredExpenses, filteredPersonalExpenses]);
  
  // Category breakdown
  const categorySpending = useMemo(() => {
    const categoryTotals: Record<string, number> = {};
    
    [...filteredExpenses, ...filteredPersonalExpenses.map(exp => ({
      ...exp,
      splitBetween: [userId],
      paidBy: userId,
    }))].forEach(exp => {
      if (exp.splitBetween?.includes(userId)) {
        const userShare = exp.amount / (exp.splitBetween.length || 1);
        const category = exp.category || 'Other';
        categoryTotals[category] = (categoryTotals[category] || 0) + userShare;
      }
    });
    
    const colors = [
      '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FECA57',
      '#FF9FF3', '#54A0FF', '#5F27CD', '#00D2D3', '#FF9F43'
    ];
    
    return Object.entries(categoryTotals)
      .filter(([_, amount]) => amount > 0)
      .map(([category, amount], index) => ({
        name: category.charAt(0).toUpperCase() + category.slice(1),
        amount: Math.round(amount),
        color: colors[index % colors.length]
      }))
      .sort((a, b) => b.amount - a.amount);
  }, [filteredExpenses, filteredPersonalExpenses, userId]);
  
  // Calculate chart dimensions - larger for better visibility
  const chartWidth = Math.min(screenWidth - 48, screenWidth - 48);
  const chartHeight = 300; // Increased height for larger pie chart

  return (
    <ErrorBoundary
      resetOnPropsChange={true}
      resetKeys={[userId, selectedContext, selectedPeriod, selectedTab]}
    >
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <TopBar
          variant="screen"
          title="Spending Insights"
          subtitle={`${selectedContext === 'local' ? 'Local' : 'Home Country'} Analytics`}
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
          {(['overview', 'insights', 'predictions'] as const).map(tab => (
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

          {/* Period Filter */}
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
              gap: 6,
              marginLeft: 8,
            }}
          >
            <Ionicons name="calendar-outline" size={16} color={colors.textPrimary} />
            <Text style={{
              fontSize: 13,
              fontWeight: '600',
              color: colors.textPrimary
            }}>
              {selectedPeriod === 'week' ? '7 Days' : selectedPeriod === 'month' ? '30 Days' : '90 Days'}
            </Text>
            <Ionicons name="chevron-down" size={14} color={colors.textSecondary} />
          </Pressable>
        </View>
        
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{
            paddingHorizontal: 16,
            paddingTop: 20,
            paddingBottom: Math.max(140, (insets?.bottom || 0) + 120)
          }}
          showsVerticalScrollIndicator={false}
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
                </Animated.View>
              )}
              
              {/* Key Metrics - Direct on Layout */}
              <Animated.View entering={FadeInUp.delay(100)}>
                <SectionHeader
                  title="Key Metrics"
                  subtitle="Your financial summary"
                  icon="stats-chart"
                  variant="modern"
                  style={{ marginTop: 24, marginBottom: 12 }}
                />
                <View style={{ flexDirection: 'row', gap: 12, marginBottom: 24 }}>
                  <View style={{ flex: 1 }}>
                    <View style={{
                      backgroundColor: colors.surface,
                      borderRadius: 16,
                      padding: 16,
                      borderWidth: 1,
                      borderColor: colors.border,
                    }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                        <View style={{
                          width: 32,
                          height: 32,
                          borderRadius: 16,
                          backgroundColor: colors.primary + '20',
                          alignItems: 'center',
                          justifyContent: 'center',
                          marginRight: 8,
                        }}>
                          <Ionicons name="cash" size={18} color={colors.primary} />
                        </View>
                        <Text style={{ fontSize: 12, color: colors.textSecondary, fontWeight: '600' }}>
                          Total Spending
                        </Text>
                      </View>
                      <Text style={{ fontSize: 24, fontWeight: '800', color: colors.textPrimary }}>
                        {currencySymbol}{totalSpent.toFixed(0)}
                      </Text>
                    </View>
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={{
                      backgroundColor: colors.surface,
                      borderRadius: 16,
                      padding: 16,
                      borderWidth: 1,
                      borderColor: colors.border,
                    }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                        <View style={{
                          width: 32,
                          height: 32,
                          borderRadius: 16,
                          backgroundColor: colors.success + '20',
                          alignItems: 'center',
                          justifyContent: 'center',
                          marginRight: 8,
                        }}>
                          <Ionicons name="trending-up" size={18} color={colors.success} />
                        </View>
                        <Text style={{ fontSize: 12, color: colors.textSecondary, fontWeight: '600' }}>
                          Savings Rate
                        </Text>
                      </View>
                      <Text style={{ fontSize: 24, fontWeight: '800', color: colors.success }}>
                        {healthScore?.components.savings.toFixed(0) || 0}%
                      </Text>
                    </View>
                  </View>
                </View>
              </Animated.View>
              
              {/* Money Flow Diagram - Direct on Layout */}
              {diagramData && diagramData.nodes && diagramData.nodes.length > 0 && (
                <Animated.View entering={FadeInUp.delay(200)}>
                  <SectionHeader
                    title="Money Flow"
                    subtitle="Where your money goes"
                    icon="swap-vertical"
                    variant="modern"
                    style={{ marginTop: 24, marginBottom: 12 }}
                  />
                  <View style={{
                    backgroundColor: colors.surface,
                    borderRadius: 16,
                    padding: 12,
                    borderWidth: 1,
                    borderColor: colors.border,
                    marginBottom: 24,
                    width: '100%',
                    overflow: 'hidden',
                  }}>
                    <VerticalFlowDiagram
                      data={diagramData}
                      width={screenWidth - 32}
                    />
                  </View>
                </Animated.View>
              )}
              
              {/* Category Breakdown - Direct on Layout with Larger Chart */}
              {categorySpending.length > 0 && (
                <Animated.View entering={FadeInUp.delay(300)}>
                  <SectionHeader
                    title="Category Breakdown"
                    subtitle="Where your money goes"
                    icon="pie-chart"
                    variant="modern"
                    style={{ marginTop: 24, marginBottom: 12 }}
                  />
                  <View style={{
                    backgroundColor: colors.surface,
                    borderRadius: 16,
                    padding: 12,
                    borderWidth: 1,
                    borderColor: colors.border,
                    marginBottom: 24,
                    width: '100%',
                    overflow: 'hidden',
                  }}>
                    <ModernDonutChart
                      data={categorySpending.map(cat => ({
                        name: cat.name,
                        amount: cat.amount,
                        color: cat.color,
                      }))}
                      width={screenWidth - 32}
                      height={220}
                      showCenterStats={true}
                      totalLabel="Total Spending"
                    />
                  </View>
                </Animated.View>
              )}
              
              {/* Spending Alerts - Direct on Layout */}
              {spendingAlerts.length > 0 && (
                <Animated.View entering={FadeInUp.delay(400)}>
                  <SectionHeader
                    title="Spending Alerts"
                    subtitle={`${spendingAlerts.length} unusual spending detected`}
                    icon="alert-circle"
                    variant="modern"
                    style={{ marginTop: 24, marginBottom: 12 }}
                  />
                  {spendingAlerts.slice(0, 3).map((alert, index) => (
                    <View
                      key={alert.id}
                      style={{
                        backgroundColor: colors.surface,
                        borderRadius: 16,
                        padding: 16,
                        marginBottom: 12,
                        borderLeftWidth: 4,
                        borderLeftColor: alert.severity === 'high' ? colors.error : alert.severity === 'medium' ? colors.warning : colors.info,
                        borderWidth: 1,
                        borderColor: colors.border,
                      }}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                        <View style={{
                          width: 32,
                          height: 32,
                          borderRadius: 16,
                          backgroundColor: (alert.severity === 'high' ? colors.error : alert.severity === 'medium' ? colors.warning : colors.info) + '20',
                          alignItems: 'center',
                          justifyContent: 'center',
                          marginRight: 12,
                        }}>
                          <Ionicons
                            name={alert.severity === 'high' ? 'alert-circle' : alert.severity === 'medium' ? 'warning' : 'information-circle'}
                            size={18}
                            color={alert.severity === 'high' ? colors.error : alert.severity === 'medium' ? colors.warning : colors.info}
                          />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={{ fontSize: 14, fontWeight: '700', color: colors.textPrimary, marginBottom: 2 }}>
                            {alert.displayTitle || 'Unusual Spending'}
                          </Text>
                          <Text style={{ fontSize: 11, color: colors.textSecondary }}>
                            {new Date(alert.date).toLocaleDateString()}
                          </Text>
                        </View>
                        {alert.category && (
                          <View style={{
                            paddingHorizontal: 8,
                            paddingVertical: 4,
                            borderRadius: 8,
                            backgroundColor: colors.surfaceVariant,
                          }}>
                            <Text style={{ fontSize: 11, fontWeight: '600', color: colors.textPrimary }}>
                              {alert.category}
                            </Text>
                          </View>
                        )}
                      </View>
                      <Text style={{ fontSize: 20, fontWeight: '800', color: colors.textPrimary, marginBottom: 4 }}>
                        {currencySymbol}{alert.amount.toFixed(2)}
                      </Text>
                      <Text style={{ fontSize: 12, color: colors.textSecondary, lineHeight: 18, marginBottom: 8 }}>
                        {alert.explanation}
                      </Text>
                      {alert.recommendation && (
                        <View style={{
                          flexDirection: 'row',
                          alignItems: 'flex-start',
                          padding: 12,
                          borderRadius: 8,
                          backgroundColor: colors.surfaceVariant,
                          gap: 8,
                        }}>
                          <Ionicons name="bulb-outline" size={16} color={colors.primary} />
                          <Text style={{ flex: 1, fontSize: 12, color: colors.textPrimary, lineHeight: 16 }}>
                            {alert.recommendation}
                          </Text>
                        </View>
                      )}
                    </View>
                  ))}
                </Animated.View>
              )}
            </>
          )}
          
          {/* Insights Tab */}
          {selectedTab === 'insights' && (
            <>
              {/* Spending Habits - Direct on Layout */}
              {habits.length > 0 && (
                <Animated.View entering={FadeInUp}>
                  <SectionHeader
                    title="Your Spending Habits"
                    subtitle="Patterns we've discovered"
                    icon="stats-chart"
                    variant="modern"
                    style={{ marginTop: 20, marginBottom: 12 }}
                  />
                  {habits.map((habit, index) => (
                    <View
                      key={habit.id}
                      style={{
                        backgroundColor: colors.surface,
                        borderRadius: 16,
                        padding: 16,
                        marginBottom: 12,
                        borderLeftWidth: 4,
                        borderLeftColor: habit.actionable ? (habit.trend === 'increasing' ? colors.warning : colors.info) : colors.primary,
                        borderWidth: 1,
                        borderColor: colors.border,
                      }}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
                        <View style={{
                          width: 32,
                          height: 32,
                          borderRadius: 16,
                          backgroundColor: (habit.actionable ? (habit.trend === 'increasing' ? colors.warning : colors.info) : colors.primary) + '20',
                          alignItems: 'center',
                          justifyContent: 'center',
                          marginRight: 12,
                        }}>
                          <Ionicons
                            name={habit.type === 'day-of-week' ? 'calendar-outline' : habit.type === 'category' ? 'pricetag-outline' : 'repeat-outline'}
                            size={18}
                            color={habit.actionable ? (habit.trend === 'increasing' ? colors.warning : colors.info) : colors.primary}
                          />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={{ fontSize: 16, fontWeight: '700', color: colors.textPrimary, marginBottom: 2 }}>
                            {habit.displayTitle || 'Spending Habit'}
                          </Text>
                          <Text style={{ fontSize: 11, color: colors.textSecondary }}>
                            {Math.round(habit.confidence * 100)}% confidence
                          </Text>
                        </View>
                        {habit.trend && (
                          <View style={{
                            width: 28,
                            height: 28,
                            borderRadius: 14,
                            backgroundColor: (habit.actionable ? (habit.trend === 'increasing' ? colors.warning : colors.info) : colors.primary) + '15',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}>
                            <Ionicons
                              name={habit.trend === 'increasing' ? 'trending-up' : habit.trend === 'decreasing' ? 'trending-down' : 'remove'}
                              size={14}
                              color={habit.actionable ? (habit.trend === 'increasing' ? colors.warning : colors.info) : colors.primary}
                            />
                          </View>
                        )}
                      </View>
                      <Text style={{ fontSize: 14, color: colors.textSecondary, lineHeight: 20, marginBottom: 8 }}>
                        {habit.insight}
                      </Text>
                      {habit.recommendation && (
                        <View style={{
                          flexDirection: 'row',
                          alignItems: 'flex-start',
                          padding: 12,
                          borderRadius: 8,
                          backgroundColor: colors.surfaceVariant,
                          gap: 8,
                        }}>
                          <Ionicons name="bulb-outline" size={16} color={colors.primary} />
                          <Text style={{ flex: 1, fontSize: 12, color: colors.textPrimary, lineHeight: 16 }}>
                            {habit.recommendation}
                          </Text>
                        </View>
                      )}
                    </View>
                  ))}
                </Animated.View>
              )}
              
              {/* Group Spending - Direct on Layout */}
              {groupAnalytics && groupAnalytics.groupSpending.length > 0 && (
                <Animated.View entering={FadeInUp.delay(100)}>
                  <SectionHeader
                    title="Group Spending"
                    subtitle="Billchop activity breakdown"
                    icon="people"
                    variant="modern"
                    style={{ marginTop: 24, marginBottom: 12 }}
                  />
                  {groupAnalytics.groupSpending.slice(0, 5).map((group, index) => (
                    <View
                      key={group.groupId}
                      style={{
                        backgroundColor: colors.surface,
                        borderRadius: 16,
                        padding: 16,
                        marginBottom: 12,
                        borderWidth: 1,
                        borderColor: colors.border,
                      }}
                    >
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                        <View style={{ flex: 1 }}>
                          <Text style={{ fontSize: 16, fontWeight: '700', color: colors.textPrimary, marginBottom: 4 }}>
                            {group.groupName}
                          </Text>
                          <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                            {group.expenseCount} expenses • Avg {currencySymbol}{group.averageExpense.toFixed(2)}
                          </Text>
                        </View>
                        <View style={{ alignItems: 'flex-end' }}>
                          <Text style={{ fontSize: 18, fontWeight: '800', color: colors.primary }}>
                            {currencySymbol}{group.userShare.toFixed(2)}
                          </Text>
                          <Text style={{ fontSize: 11, color: colors.textSecondary }}>
                            Your share
                          </Text>
                        </View>
                      </View>
                    </View>
                  ))}
                </Animated.View>
              )}
            </>
          )}
          
          {/* Predictions Tab */}
          {selectedTab === 'predictions' && (
            <>
              {/* Spending Forecast - Direct on Layout with Trend */}
              {forecasts.length > 0 && (
                <Animated.View entering={FadeInUp}>
                  <SectionHeader
                    title="Spending Forecast"
                    subtitle="Future spending predictions with trend analysis"
                    icon="trending-up"
                    variant="modern"
                    style={{ marginTop: 20, marginBottom: 12 }}
                  />
                  {forecasts.map((forecast, index) => (
                    <View
                      key={forecast.id}
                      style={{
                        backgroundColor: colors.surface,
                        borderRadius: 16,
                        padding: 16,
                        marginBottom: 12,
                        borderWidth: 1,
                        borderColor: colors.border,
                      }}
                    >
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
                      <Text style={{ fontSize: 28, fontWeight: '800', color: colors.primary, marginBottom: 8 }}>
                        {currencySymbol}{forecast.predicted.toFixed(2)}
                      </Text>
                      <Text style={{ fontSize: 12, color: colors.textSecondary, marginBottom: 8 }}>
                        Range: {currencySymbol}{forecast.confidence.lower.toFixed(2)} - {currencySymbol}{forecast.confidence.upper.toFixed(2)}
                      </Text>
                      {/* Trend Analysis */}
                      {forecast.trend && (
                        <View style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          padding: 12,
                          borderRadius: 8,
                          backgroundColor: colors.surfaceVariant,
                          gap: 8,
                        }}>
                          <Ionicons
                            name={forecast.trend.direction === 'increasing' ? 'trending-up' : forecast.trend.direction === 'decreasing' ? 'trending-down' : 'remove'}
                            size={16}
                            color={forecast.trend.direction === 'increasing' ? colors.warning : forecast.trend.direction === 'decreasing' ? colors.success : colors.textSecondary}
                          />
                          <Text style={{ flex: 1, fontSize: 12, color: colors.textPrimary }}>
                            Trend: {forecast.trend.direction === 'increasing' ? 'Spending is increasing' : forecast.trend.direction === 'decreasing' ? 'Spending is decreasing' : 'Spending is stable'}
                            {forecast.trend.strength > 0.3 && ` (${Math.round(forecast.trend.strength * 100)}% strength)`}
                          </Text>
                        </View>
                      )}
                    </View>
                  ))}
                </Animated.View>
              )}
              
              {/* What If Scenarios */}
              <Animated.View entering={FadeInUp.delay(100)}>
                <SectionHeader
                  title="What If Scenarios"
                  subtitle="See how changes affect your finances"
                  icon="calculator"
                  variant="modern"
                  style={{ marginTop: 24, marginBottom: 12 }}
                />
                <Pressable
                  onPress={() => setShowWhatIfModal(true)}
                  style={{
                    backgroundColor: colors.surface,
                    borderRadius: 16,
                    padding: 16,
                    borderWidth: 1,
                    borderColor: colors.border,
                    borderStyle: 'dashed',
                    alignItems: 'center',
                    marginBottom: 12,
                  }}
                >
                  <Ionicons name="add-circle-outline" size={32} color={colors.primary} />
                  <Text style={{ fontSize: 14, fontWeight: '600', color: colors.primary, marginTop: 8 }}>
                    Create Scenario
                  </Text>
                  <Text style={{ fontSize: 12, color: colors.textSecondary, marginTop: 4, textAlign: 'center' }}>
                    Simulate income changes, expense reductions, or billchop adjustments
                  </Text>
                </Pressable>
                
                {scenarios.length > 0 && scenarios.map((scenario, index) => (
                  <View
                    key={scenario.id}
                    style={{
                      backgroundColor: colors.surface,
                      borderRadius: 16,
                      padding: 16,
                      marginBottom: 12,
                      borderWidth: 1,
                      borderColor: colors.border,
                    }}
                  >
                    <Text style={{ fontSize: 16, fontWeight: '700', color: colors.textPrimary, marginBottom: 4 }}>
                      {scenario.name}
                    </Text>
                    <Text style={{ fontSize: 12, color: colors.textSecondary, marginBottom: 12 }}>
                      {scenario.description}
                    </Text>
                    <View style={{ flexDirection: 'row', gap: 12, marginBottom: 12 }}>
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 11, color: colors.textSecondary, marginBottom: 4 }}>Health Score</Text>
                        <Text style={{ fontSize: 18, fontWeight: '800', color: colors.primary }}>
                          {scenario.impact.healthScore.toFixed(0)}
                        </Text>
                        <Text style={{ fontSize: 10, color: scenario.impact.healthScoreChange >= 0 ? colors.success : colors.error }}>
                          {scenario.impact.healthScoreChange >= 0 ? '+' : ''}{scenario.impact.healthScoreChange.toFixed(1)}
                        </Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 11, color: colors.textSecondary, marginBottom: 4 }}>Savings Change</Text>
                        <Text style={{ fontSize: 18, fontWeight: '800', color: scenario.impact.savingsChange >= 0 ? colors.success : colors.error }}>
                          {currencySymbol}{Math.abs(scenario.impact.savingsChange).toFixed(0)}
                        </Text>
                        <Text style={{ fontSize: 10, color: colors.textSecondary }}>
                          {scenario.impact.savingsChange >= 0 ? 'Increase' : 'Decrease'}
                        </Text>
                      </View>
                    </View>
                    {scenario.impact.goals.length > 0 && (
                      <View style={{
                        padding: 12,
                        borderRadius: 8,
                        backgroundColor: colors.surfaceVariant,
                      }}>
                        <Text style={{ fontSize: 12, fontWeight: '600', color: colors.textPrimary, marginBottom: 4 }}>
                          Goal Impact:
                        </Text>
                        {scenario.impact.goals.slice(0, 2).map((goalImpact, idx) => {
                          const goal = contextGoals.find(g => g.id === goalImpact.goalId);
                          return goal ? (
                            <Text key={idx} style={{ fontSize: 11, color: colors.textSecondary }}>
                              {goal.title}: {goalImpact.changeInMonths > 0 ? 'Faster by' : 'Slower by'} {Math.abs(goalImpact.changeInMonths).toFixed(1)} months
                            </Text>
                          ) : null;
                        })}
                      </View>
                    )}
                  </View>
                ))}
              </Animated.View>
            </>
          )}
        </ScrollView>
        
        {/* Period Selection Modal */}
        <Modal
          visible={showPeriodModal}
          transparent={true}
          animationType="fade"
          onRequestClose={() => setShowPeriodModal(false)}
        >
          <TouchableOpacity
            style={{
              flex: 1,
              backgroundColor: 'rgba(0,0,0,0.5)',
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
              {(['week', 'month', 'quarter'] as const).map((period) => (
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
                    {period === 'week' ? '7 Days' : period === 'month' ? '30 Days' : '90 Days'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </TouchableOpacity>
        </Modal>
        
        {/* What If Scenarios Modal */}
        <Modal
          visible={showWhatIfModal}
          transparent={true}
          animationType="slide"
          onRequestClose={() => setShowWhatIfModal(false)}
        >
          <View style={{
            flex: 1,
            backgroundColor: 'rgba(0,0,0,0.5)',
            justifyContent: 'flex-end',
          }}>
            <View style={{
              backgroundColor: colors.surface,
              borderTopLeftRadius: 20,
              borderTopRightRadius: 20,
              padding: 20,
              paddingBottom: Math.max(insets.bottom, 20),
              maxHeight: '80%',
            }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                <Text style={{ fontSize: 20, fontWeight: '700', color: colors.textPrimary }}>
                  Create What If Scenario
                </Text>
                <Pressable onPress={() => setShowWhatIfModal(false)}>
                  <Ionicons name="close" size={24} color={colors.textSecondary} />
                </Pressable>
              </View>
              
              <ScrollView showsVerticalScrollIndicator={false}>
                {/* Income Change */}
                <View style={{ marginBottom: 16 }}>
                  <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textPrimary, marginBottom: 8 }}>
                    Income Change (%)
                  </Text>
                  <TextInput
                    style={{
                      backgroundColor: colors.surfaceVariant,
                      borderRadius: 12,
                      padding: 12,
                      fontSize: 16,
                      color: colors.textPrimary,
                      borderWidth: 1,
                      borderColor: colors.border,
                    }}
                    placeholder="e.g., 10 for 10% increase"
                    placeholderTextColor={colors.textSecondary}
                    keyboardType="numeric"
                    value={whatIfScenario.income?.toString() || ''}
                    onChangeText={(text) => {
                      const num = parseFloat(text) || undefined;
                      setWhatIfScenario({ ...whatIfScenario, income: num });
                    }}
                  />
                </View>
                
                {/* Expense Reduction */}
                <View style={{ marginBottom: 16 }}>
                  <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textPrimary, marginBottom: 8 }}>
                    Reduce Category Spending (%)
                  </Text>
                  <Text style={{ fontSize: 12, color: colors.textSecondary, marginBottom: 8 }}>
                    Enter category name and percentage (e.g., "groceries:20")
                  </Text>
                  <TextInput
                    style={{
                      backgroundColor: colors.surfaceVariant,
                      borderRadius: 12,
                      padding: 12,
                      fontSize: 16,
                      color: colors.textPrimary,
                      borderWidth: 1,
                      borderColor: colors.border,
                    }}
                    placeholder="category:percentage"
                    placeholderTextColor={colors.textSecondary}
                    value={Object.entries(whatIfScenario.expenses || {}).map(([cat, pct]) => `${cat}:${pct}`).join(', ') || ''}
                    onChangeText={(text) => {
                      const expenses: Record<string, number> = {};
                      text.split(',').forEach(part => {
                        const [cat, pct] = part.split(':');
                        if (cat && pct) {
                          expenses[cat.trim()] = parseFloat(pct.trim()) || 0;
                        }
                      });
                      setWhatIfScenario({ ...whatIfScenario, expenses: Object.keys(expenses).length > 0 ? expenses : undefined });
                    }}
                  />
                </View>
                
                {/* Billchop Reduction */}
                <View style={{ marginBottom: 20 }}>
                  <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textPrimary, marginBottom: 8 }}>
                    Reduce Billchop Spending (%)
                  </Text>
                  <TextInput
                    style={{
                      backgroundColor: colors.surfaceVariant,
                      borderRadius: 12,
                      padding: 12,
                      fontSize: 16,
                      color: colors.textPrimary,
                      borderWidth: 1,
                      borderColor: colors.border,
                    }}
                    placeholder="e.g., 15 for 15% reduction"
                    placeholderTextColor={colors.textSecondary}
                    keyboardType="numeric"
                    value={whatIfScenario.billchop?.toString() || ''}
                    onChangeText={(text) => {
                      const num = parseFloat(text) || undefined;
                      setWhatIfScenario({ ...whatIfScenario, billchop: num });
                    }}
                  />
                </View>
                
                <Pressable
                  onPress={() => {
                    if (whatIfScenario.income || whatIfScenario.expenses || whatIfScenario.billchop) {
                      setShowWhatIfModal(false);
                    }
                  }}
                  style={{
                    backgroundColor: colors.primary,
                    borderRadius: 12,
                    padding: 16,
                    alignItems: 'center',
                  }}
                >
                  <Text style={{ fontSize: 16, fontWeight: '700', color: 'white' }}>
                    Calculate Scenario
                  </Text>
                </Pressable>
              </ScrollView>
            </View>
          </View>
        </Modal>
      </View>
    </ErrorBoundary>
  );
}
