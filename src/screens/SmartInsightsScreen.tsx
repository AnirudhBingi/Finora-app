import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { View, Text, ScrollView, Pressable, Dimensions, RefreshControl } from 'react-native';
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
import { useTransactionStore } from '../state/stores/useTransactionStore';

// Hooks and Services
import { useComprehensiveBalance } from '../hooks/useComprehensiveBalance';
import { useCashFlowAnalytics } from '../hooks/useCashFlowAnalytics';
import { useAIService } from '../hooks/useAIService';
import { useEnhancedCurrencyService } from '../hooks/useEnhancedCurrencyService';

// Components
import { BoldCard, BoldMetricCard, SectionHeader, BoldActionButton } from '../components/UIComponents';
import { CustomPieChart, CustomBarChart } from '../components/charts';
import TopBar from '../components/TopBar';
import ErrorBoundary from '../components/ErrorBoundary';

// Types and Utils
import { RootStackParamList } from '../types/navigation';
import { useTheme } from '../context/ThemeContext';
import { format, startOfMonth, endOfMonth } from 'date-fns';
import { subMonths } from 'date-fns/subMonths';
import { subDays } from 'date-fns/subDays';
import { devConsole } from '../utils/consoleCleanup';

const { width: screenWidth } = Dimensions.get('window');

type SmartInsightsRouteProp = RouteProp<RootStackParamList, "SmartInsights">;
type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

interface FinancialHealthScore {
  score: number;
  rating: 'Poor' | 'Fair' | 'Good' | 'Excellent';
  description: string;
  factors: {
    savingsRate: number;
    debtRatio: number;
    budgetCompliance: number;
    goalProgress: number;
  };
}

interface SpendingInsight {
  id: string;
  type: 'warning' | 'tip' | 'achievement' | 'opportunity';
  title: string;
  description: string;
  action?: string;
  priority: number;
}

interface PredictionData {
  income: number;
  expenses: number;
  savings: number;
  confidence: number;
}

export default function SmartInsightsScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<SmartInsightsRouteProp>();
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

  const groups = useGroupStore((state) => state.groups);
  const transactions = useTransactionStore((state) => state.transactions);

  // Hooks
  const { balance: comprehensiveBalance, isLoading: balanceLoading } = useComprehensiveBalance();
  const { cashFlowData, isLoading: cashFlowLoading } = useCashFlowAnalytics();
  const netFlowTrend = cashFlowData?.netFlow.trend ?? 0;

  // Local State
  const [selectedContext, setSelectedContext] = useState<'local' | 'home'>('local');
  const [selectedPeriod, setSelectedPeriod] = useState<'7' | '30' | '90'>('30');
  const [selectedTab, setSelectedTab] = useState<'overview' | 'insights' | 'predictions'>('overview');
  const [refreshing, setRefreshing] = useState(false);
  const [financialHealth, setFinancialHealth] = useState<FinancialHealthScore | null>(null);
  const [spendingInsights, setSpendingInsights] = useState<SpendingInsight[]>([]);
  const [predictions, setPredictions] = useState<PredictionData | null>(null);
  const enhancedCurrencyService = useEnhancedCurrencyService();
  const aiService = useAIService();

  // Get user ID
  const userId = currentUser?.id || '';

  // Calculate financial health score (context-aware) - Now using centralized service
  // ✅ OPTIMIZED: Memoize filtered expenses by context to avoid multiple iterations
  const contextExpenses = useMemo(() => {
    if (!userId) return [];
    const isHome = selectedContext === 'home';
    return personalExpenses.filter(e => e.userId === userId && e.isHomeCountry === isHome);
  }, [userId, personalExpenses, selectedContext]);

  const contextBudgets = useMemo(() => {
    if (!userId) return [];
    const isHome = selectedContext === 'home';
    return budgets.filter(b => b.userId === userId && b.isHomeCountry === isHome);
  }, [userId, budgets, selectedContext]);

  const contextGoals = useMemo(() => {
    if (!userId) return [];
    const isHome = selectedContext === 'home';
    return financialGoals.filter(g => g.userId === userId && g.isHomeCountry === isHome);
  }, [userId, financialGoals, selectedContext]);

  const describeRating = (rating: FinancialHealthScore['rating']): string => {
    switch (rating) {
      case 'Excellent':
        return 'Your finances are thriving. Keep investing in long-term goals.';
      case 'Good':
        return 'Solid progress. Fine-tune budgets to unlock even more savings.';
      case 'Fair':
        return 'You’re on the right path. Focus on savings and trimming debt.';
      default:
        return 'Start tracking consistently to build momentum.';
    }
  };

  const calculateFinancialHealthScore = useCallback((): FinancialHealthScore => {
    const fallback: FinancialHealthScore = {
      score: 50,
      rating: 'Fair',
      description: 'Start tracking your finances to get personalized insights',
      factors: { savingsRate: 0, debtRatio: 0, budgetCompliance: 0, goalProgress: 0 }
    };

    if (!userId) {
      return fallback;
    }

    const totalIncome = contextExpenses
      .filter(expense => expense.type === 'income')
      .reduce((sum, expense) => sum + expense.amount, 0);

    const totalExpenses = contextExpenses
      .filter(expense => expense.type === 'expense')
      .reduce((sum, expense) => sum + expense.amount, 0);

    const savingsRate = totalIncome > 0 ? ((totalIncome - totalExpenses) / totalIncome) * 100 : 0;
    const owesYou = getTotalOwed(userId, friends);
    const youOwe = getTotalOwing(userId, friends);
    const debtRatio = totalExpenses > 0 ? Math.min(100, (youOwe / Math.max(totalExpenses, 1)) * 100) : 0;

    const budgetCompliance = contextBudgets.length
      ? contextBudgets.reduce((sum, budget) => {
          const usage = budget.spent > 0 ? (budget.spent / Math.max(budget.limit, 1)) * 100 : 0;
          return sum + Math.max(0, 100 - usage);
        }, 0) / contextBudgets.length
      : 50;

    const goalProgress = contextGoals.length
      ? contextGoals.reduce((sum, goal) => sum + (goal.currentAmount / Math.max(goal.targetAmount, 1)) * 100, 0) /
        contextGoals.length
      : 0;

    const combinedNetBalance = totalIncome - totalExpenses + owesYou - youOwe;
    const baseScore = 60 + savingsRate * 0.3 - Math.max(0, youOwe - owesYou) * 0.1 + netFlowTrend * 0.2;
    const score = Math.max(40, Math.min(95, Math.round(baseScore)));

    const rating: FinancialHealthScore['rating'] =
      score >= 80 ? 'Excellent' : score >= 65 ? 'Good' : score >= 50 ? 'Fair' : 'Poor';

    return {
      score,
      rating,
      description: describeRating(rating),
      factors: {
        savingsRate: Number(savingsRate.toFixed(1)),
        debtRatio: Number(debtRatio.toFixed(1)),
        budgetCompliance: Number(budgetCompliance.toFixed(1)),
        goalProgress: Number(goalProgress.toFixed(1)),
      },
    };
  }, [
    userId,
    contextExpenses,
    contextBudgets,
    contextGoals,
    friends,
    getTotalOwed,
    getTotalOwing,
    netFlowTrend,
  ]);

  // ✅ OPTIMIZED: Memoize period expenses to avoid filtering multiple times
  const periodExpenses = useMemo(() => {
    if (!userId || contextExpenses.length === 0) return [];
    const now = new Date();
    const daysBack = parseInt(selectedPeriod);
    const startDate = subDays(now, daysBack);
    return contextExpenses.filter(expense => new Date(expense.date) >= startDate);
  }, [userId, contextExpenses, selectedPeriod]);

  // Generate comprehensive AI-powered insights using AI Financial Coach (context-aware)
  const generateAdvancedInsights = useCallback((): SpendingInsight[] => {
    if (!userId || !aiService) return [];

    try {
      // Get AI Financial Coach insights for selected context (using memoized data)
      const coachingInsights = aiService.generateCoachingInsights(
        contextExpenses,
        contextBudgets,
        contextGoals,
        undefined,
        currentUser ? { id: currentUser.id, name: currentUser.name } : undefined,
      );

      // Defensive check: ensure coachingInsights is an array
      if (!coachingInsights || !Array.isArray(coachingInsights)) {
        console.warn('[SmartInsights] generateCoachingInsights returned invalid data:', coachingInsights);
        return [];
      }

      // Convert coaching insights to SpendingInsight format
      return coachingInsights.map((insight: any) => ({
        id: insight.id,
        type: insight.type,
        title: insight.title,
        description: insight.message,
        action: insight.action?.label,
        priority: insight.priority
      }));
    } catch (error) {
      console.error('[SmartInsights] Error generating advanced insights:', error);
      return [];
    }
  }, [userId, contextExpenses, contextBudgets, contextGoals, currentUser, aiService]);

  // Generate predictions (context-aware) - OPTIMIZED: Uses memoized periodExpenses
  const generatePredictions = useCallback((): PredictionData => {
    if (!userId || periodExpenses.length === 0) {
      return { income: 0, expenses: 0, savings: 0, confidence: 0 };
    }

    const daysBack = parseInt(selectedPeriod);
    
    // ✅ OPTIMIZED: Single pass through periodExpenses to calculate both income and expenses
    let totalIncome = 0;
    let totalExpenses = 0;
    let incomeCount = 0;
    let expenseCount = 0;
    
    for (const expense of periodExpenses) {
      if (expense.type === 'income') {
        totalIncome += expense.amount;
        incomeCount++;
      } else if (expense.type === 'expense') {
        totalExpenses += expense.amount;
        expenseCount++;
      }
    }

    const dailyIncome = totalIncome / daysBack;
    const dailyExpenses = totalExpenses / daysBack;

    // Project next 30 days
    const projectedIncome = dailyIncome * 30;
    const projectedExpenses = dailyExpenses * 30;
    const projectedSavings = projectedIncome - projectedExpenses;

    // Calculate confidence based on data consistency (using counts from single pass)
    const confidence = Math.min(95, Math.max(30, (incomeCount + expenseCount) * 2));

    return {
      income: projectedIncome,
      expenses: projectedExpenses,
      savings: projectedSavings,
      confidence
    };
  }, [userId, periodExpenses, selectedPeriod]);

  // Update insights when data changes
  useEffect(() => {
    setFinancialHealth(calculateFinancialHealthScore());
    try {
      const insights = generateAdvancedInsights();
      setSpendingInsights(insights);
    } catch (error) {
      console.error('[SmartInsights] Failed to generate insights:', error);
      setSpendingInsights([]);
    }
    setPredictions(generatePredictions());
  }, [calculateFinancialHealthScore, generateAdvancedInsights, generatePredictions]);

  // Refresh handler
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    // Refresh data by recalculating insights
    try {
      setFinancialHealth(calculateFinancialHealthScore());
      const insights = generateAdvancedInsights();
      setSpendingInsights(insights);
      setPredictions(generatePredictions());
    } catch (error) {
      console.error('[SmartInsights] Error refreshing insights:', error);
      setSpendingInsights([]);
    } finally {
      setRefreshing(false);
    }
  }, [calculateFinancialHealthScore, generateAdvancedInsights, generatePredictions]);

  // Get context-aware currency symbol (responds to Settings preferences)
  const currencyCode = selectedContext === 'home'
    ? (comprehensiveBalance?.breakdown?.home?.currency || comprehensiveBalance?.primaryCurrency)
    : (comprehensiveBalance?.primaryCurrency);
  const currencySymbol = currencyCode && enhancedCurrencyService
    ? enhancedCurrencyService.getCurrencySymbol(currencyCode)
    : (selectedContext === 'home' ? '₹' : '$');

  // ✅ OPTIMIZED: Memoize category spending calculation
  const categorySpending = useMemo(() => {
    const spending: { [key: string]: number } = {};
    for (const expense of periodExpenses) {
      if (expense.type === 'expense') {
        spending[expense.category] = (spending[expense.category] || 0) + expense.amount;
      }
    }
    return spending;
  }, [periodExpenses]);

  // ✅ OPTIMIZED: Memoize top categories calculation
  const topCategories = useMemo(() => {
    const totalExpenses = Object.values(categorySpending).reduce((sum, amount) => sum + amount, 0);
    return Object.entries(categorySpending)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5)
      .map(([category, amount]) => ({
        category,
        amount,
        percentage: totalExpenses > 0 ? (amount / totalExpenses) * 100 : 0
      }));
  }, [categorySpending]);

  // Render advanced analytics and spending patterns (context-aware) - OPTIMIZED: Uses memoized data
  const renderAdvancedAnalytics = () => {
    if (!userId || periodExpenses.length === 0 || topCategories.length === 0) return null;

    return (
      <Animated.View entering={FadeInUp.delay(700)}>
        <SectionHeader 
          title="Spending Analysis" 
          subtitle={`Top categories in the last ${selectedPeriod} days`}
          icon="analytics"
          variant="modern"
          style={{ marginBottom: 12, marginTop: 24 }}
        />
        
        <View style={{ gap: 8 }}>
          {topCategories.map(({ category, amount, percentage }, index) => {
            const categoryColors = ['#EF4444', '#F59E0B', '#10B981', '#3B82F6', '#8B5CF6'];
            const color = categoryColors[index] || '#6B7280';
            
            return (
              <BoldCard
                key={category}
                style={{ 
                  padding: 16,
                  borderLeftWidth: 4,
                  borderLeftColor: color,
                  backgroundColor: colors.surface
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{
                      fontSize: 14,
                      fontWeight: '600',
                      color: colors.textPrimary,
                      marginBottom: 4,
                      textTransform: 'capitalize'
                    }}>
                      {category}
                    </Text>
                    <Text style={{
                      fontSize: 12,
                      color: colors.textSecondary
                    }}>
                      {percentage.toFixed(1)}% of total spending
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={{
                      fontSize: 16,
                      fontWeight: '700',
                      color: color
                    }}>
                      {currencySymbol}{amount.toFixed(0)}
                    </Text>
                    <View style={{
                      width: 60,
                      height: 4,
                      backgroundColor: colors.border,
                      borderRadius: 2,
                      marginTop: 4,
                      overflow: 'hidden'
                    }}>
                      <View style={{
                        width: `${Math.min(percentage, 100)}%`,
                        height: '100%',
                        backgroundColor: color,
                        borderRadius: 2
                      }} />
                    </View>
                  </View>
                </View>
              </BoldCard>
            );
          })}
        </View>
      </Animated.View>
    );
  };

  // Render financial health score
  const renderFinancialHealthScore = () => (
    <Animated.View entering={FadeInUp.delay(100)}>
      <BoldCard
        color={colors.primary}
        style={{
          padding: 24,
          alignItems: 'center',
          marginBottom: 16
        }}
      >
        <View style={{ alignItems: 'center' }}>
          <View style={{
            width: 120,
            height: 120,
            borderRadius: 60,
            backgroundColor: 'rgba(255,255,255,0.2)',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 16
          }}>
            <Text style={{
              fontSize: 36,
              fontWeight: '800',
              color: 'white'
            }}>
              {financialHealth?.score || 50}
            </Text>
          </View>
          
          <Text style={{
            fontSize: 20,
            fontWeight: '700',
            color: 'white',
            marginBottom: 8
          }}>
            {financialHealth?.rating || 'Fair'}
          </Text>
          
          <Text style={{
            fontSize: 14,
            color: 'rgba(255,255,255,0.9)',
            textAlign: 'center',
            lineHeight: 20
          }}>
            {financialHealth?.description || 'Calculating your financial health...'}
          </Text>
        </View>
      </BoldCard>
    </Animated.View>
  );

  // Render personal finances overview (context-aware)
  const renderPersonalFinances = () => {
    // ✅ FIXED: Show only selected context data
    const localIncome = comprehensiveBalance?.breakdown.local.income ?? 0;
    const homeIncome = comprehensiveBalance?.breakdown.home.income ?? 0;
    const localExpenses = comprehensiveBalance?.breakdown.local.expenses ?? 0;
    const homeExpenses = comprehensiveBalance?.breakdown.home.expenses ?? 0;
    const contextIncome = selectedContext === 'local' ? localIncome : homeIncome;
    const contextExpenses = selectedContext === 'local' ? localExpenses : homeExpenses;
    const contextSavings = contextIncome - contextExpenses;
    
    return (
      <Animated.View entering={FadeInUp.delay(200)}>
        <SectionHeader 
          title={`${selectedContext === 'local' ? 'Local' : 'Home Country'} Finances`}
          subtitle={`Your ${selectedContext} financial activity`}
          icon="card"
          variant="modern"
          style={{ marginBottom: 12 }}
        />
        
        <View style={{ flexDirection: 'row', gap: 12, marginBottom: 16 }}>
          <View style={{ flex: 1 }}>
            <BoldCard
              color="#10B981"
              style={{ padding: 16, minHeight: 80 }}
            >
              <View style={{ alignItems: 'center' }}>
                <Text style={{ fontSize: 12, color: 'rgba(255,255,255,0.8)', marginBottom: 4 }}>
                  Income
                </Text>
                <Text style={{ fontSize: 18, fontWeight: '700', color: 'white', marginBottom: 4 }}>
                  +{currencySymbol}{contextIncome.toFixed(0)}
                </Text>
              {cashFlowData && (
                <Text style={{ fontSize: 10, color: 'rgba(255,255,255,0.7)' }}>
                  {cashFlowData.inflow.trend >= 0 ? '+' : ''}{cashFlowData.inflow.trend.toFixed(1)}%
                </Text>
              )}
            </View>
          </BoldCard>
        </View>
        
        <View style={{ flex: 1 }}>
          <BoldCard
            color="#EF4444"
            style={{ padding: 16, minHeight: 80 }}
          >
            <View style={{ alignItems: 'center' }}>
              <Text style={{ fontSize: 12, color: 'rgba(255,255,255,0.8)', marginBottom: 4 }}>
                Expenses
              </Text>
              <Text style={{ fontSize: 18, fontWeight: '700', color: 'white', marginBottom: 4 }}>
                -{currencySymbol}{contextExpenses.toFixed(0)}
              </Text>
              {cashFlowData && (
                <Text style={{ fontSize: 10, color: 'rgba(255,255,255,0.7)' }}>
                  {cashFlowData.outflow.trend >= 0 ? '+' : ''}{cashFlowData.outflow.trend.toFixed(1)}%
                </Text>
              )}
            </View>
          </BoldCard>
        </View>
        
        <View style={{ flex: 1 }}>
          <BoldCard
            color="#3B82F6"
            style={{ padding: 16, minHeight: 80 }}
          >
            <View style={{ alignItems: 'center' }}>
              <Text style={{ fontSize: 12, color: 'rgba(255,255,255,0.8)', marginBottom: 4 }}>
                Savings
              </Text>
              <Text style={{ fontSize: 18, fontWeight: '700', color: 'white', marginBottom: 4 }}>
                {contextSavings >= 0 ? '+' : ''}{currencySymbol}{contextSavings.toFixed(0)}
              </Text>
              <Text style={{ fontSize: 10, color: 'rgba(255,255,255,0.7)' }}>
                {financialHealth?.factors.savingsRate.toFixed(1)}%
              </Text>
            </View>
          </BoldCard>
        </View>
      </View>
    </Animated.View>
  );
};

  // Render split finances overview - Redesigned with theme support
  const renderSplitFinances = () => {
    const totalOwed = getTotalOwed(userId, friends);
    const totalOwing = getTotalOwing(userId, friends);
    const netSplit = totalOwed - totalOwing;

    // Get active groups and recent settlements
    const activeGroups = groups.filter(g => g.isActive && g.members.includes(userId));
    const recentSettlements = transactions.filter(t => 
      t.fromUserId === userId || t.toUserId === userId
    ).slice(0, 3);

    return (
      <Animated.View entering={FadeInUp.delay(300)}>
        <SectionHeader 
          title="💸 BillChop Overview" 
          subtitle="Shared expenses with friends and groups"
          icon="people"
          variant="modern"
          style={{ marginBottom: 12 }}
        />
        
        {/* Primary Balance Cards */}
        <View style={{ flexDirection: 'row', gap: 12, marginBottom: 12 }}>
          <View style={{ flex: 1 }}>
            <BoldCard
              color={colors.warning}
              style={{ padding: 16, minHeight: 80 }}
            >
              <View style={{ alignItems: 'center' }}>
                <Ionicons name="arrow-up-circle" size={24} color="white" style={{ marginBottom: 4 }} />
                <Text style={{ fontSize: 12, color: 'white', opacity: 0.8, marginBottom: 4, fontWeight: '600' }}>
                  You Owe
                </Text>
                <Text style={{ fontSize: 20, fontWeight: '800', color: 'white', marginBottom: 4 }}>
                  {currencySymbol}{totalOwing.toFixed(2)}
                </Text>
                <Text style={{ fontSize: 10, color: 'white', opacity: 0.7 }}>
                  To settle
                </Text>
              </View>
            </BoldCard>
          </View>
          
          <View style={{ flex: 1 }}>
            <BoldCard
              color={colors.success}
              style={{ padding: 16, minHeight: 80 }}
            >
              <View style={{ alignItems: 'center' }}>
                <Ionicons name="arrow-down-circle" size={24} color="white" style={{ marginBottom: 4 }} />
                <Text style={{ fontSize: 12, color: 'white', opacity: 0.8, marginBottom: 4, fontWeight: '600' }}>
                  Owed To You
                </Text>
                <Text style={{ fontSize: 20, fontWeight: '800', color: 'white', marginBottom: 4 }}>
                  {currencySymbol}{totalOwed.toFixed(2)}
                </Text>
                <Text style={{ fontSize: 10, color: 'white', opacity: 0.7 }}>
                  To collect
                </Text>
              </View>
            </BoldCard>
          </View>
        </View>

        {/* Net Balance & Active Groups */}
        <View style={{ flexDirection: 'row', gap: 12, marginBottom: 12 }}>
          <View style={{ flex: 1 }}>
            <BoldCard
              color={netSplit >= 0 ? colors.success : colors.error}
              style={{ padding: 16, minHeight: 80 }}
            >
              <View style={{ alignItems: 'center' }}>
                <Ionicons 
                  name={netSplit >= 0 ? "trending-up" : "trending-down"} 
                  size={24} 
                  color="white" 
                  style={{ marginBottom: 4 }} 
                />
                <Text style={{ fontSize: 12, color: 'white', opacity: 0.8, marginBottom: 4, fontWeight: '600' }}>
                  Net Balance
                </Text>
                <Text style={{ fontSize: 20, fontWeight: '800', color: 'white', marginBottom: 4 }}>
                  {netSplit >= 0 ? '+' : ''}{currencySymbol}{Math.abs(netSplit).toFixed(2)}
                </Text>
                <Text style={{ fontSize: 10, color: 'white', opacity: 0.7 }}>
                  {netSplit >= 0 ? 'You\'re ahead' : 'You owe net'}
                </Text>
              </View>
            </BoldCard>
          </View>

          <View style={{ flex: 1 }}>
            <BoldCard
              color={colors.info}
              style={{ padding: 16, minHeight: 80 }}
            >
              <View style={{ alignItems: 'center' }}>
                <Ionicons name="people-circle" size={24} color="white" style={{ marginBottom: 4 }} />
                <Text style={{ fontSize: 12, color: 'white', opacity: 0.8, marginBottom: 4, fontWeight: '600' }}>
                  Active Groups
                </Text>
                <Text style={{ fontSize: 20, fontWeight: '800', color: 'white', marginBottom: 4 }}>
                  {activeGroups.length}
                </Text>
                <Text style={{ fontSize: 10, color: 'white', opacity: 0.7 }}>
                  {activeGroups.length === 1 ? 'Group' : 'Groups'}
                </Text>
              </View>
            </BoldCard>
          </View>
        </View>

        {/* Quick Actions */}
        {(totalOwing > 0 || totalOwed > 0) && (
          <View style={{ flexDirection: 'row', gap: 12 }}>
            {totalOwing > 0 && (
              <View style={{ flex: 1 }}>
                <BoldActionButton
                  title="Settle Up"
                  subtitle={`Pay $${totalOwing.toFixed(0)}`}
                  icon="cash"
                  variant="warning"
                  size="medium"
                  onPress={() => navigation.navigate('SettleUp', {})}
                />
              </View>
            )}
            <View style={{ flex: 1 }}>
              <BoldActionButton
                title="View Details"
                subtitle="See balances"
                icon="list"
                variant="secondary"
                size="medium"
                onPress={() => navigation.navigate('Billchop')}
              />
            </View>
          </View>
        )}
      </Animated.View>
    );
  };

  // Render overall financial health (context-aware)
  const renderOverallHealth = () => {
    // ✅ FIXED: Show context-specific balance
    const localIncome = comprehensiveBalance?.breakdown.local.income ?? 0;
    const homeIncome = comprehensiveBalance?.breakdown.home.income ?? 0;
    const localExpenses = comprehensiveBalance?.breakdown.local.expenses ?? 0;
    const homeExpenses = comprehensiveBalance?.breakdown.home.expenses ?? 0;
    const contextIncome = selectedContext === 'local' ? localIncome : homeIncome;
    const contextExpenses = selectedContext === 'local' ? localExpenses : homeExpenses;
    const contextBalance = contextIncome - contextExpenses;
    const splitNet = getTotalOwed(userId, friends) - getTotalOwing(userId, friends);
    const totalBalance = contextBalance + splitNet;
    
    return (
      <Animated.View entering={FadeInUp.delay(400)}>
        <SectionHeader 
          title={`${selectedContext === 'local' ? 'Local' : 'Home Country'} Financial Health`}
          subtitle={`${selectedContext} finances with split balance impact`}
          icon="trending-up"
          variant="modern"
          style={{ marginBottom: 12 }}
        />
        
        <BoldCard
          color={colors.primary}
          style={{ padding: 20, marginBottom: 16 }}
        >
          <View style={{ alignItems: 'center' }}>
            <Text style={{ fontSize: 16, color: 'rgba(255,255,255,0.8)', marginBottom: 8 }}>
              Total Available Balance
            </Text>
            <Text style={{ fontSize: 28, fontWeight: '800', color: 'white', marginBottom: 12 }}>
              {currencySymbol}{totalBalance.toFixed(0)}
            </Text>
            
            <View style={{ flexDirection: 'row', gap: 20 }}>
              <View style={{ alignItems: 'center' }}>
                <Text style={{ fontSize: 12, color: 'rgba(255,255,255,0.7)' }}>
                  {selectedContext === 'local' ? 'Local' : 'Home'} Personal
                </Text>
                <Text style={{ fontSize: 14, fontWeight: '600', color: 'white' }}>
                  {currencySymbol}{contextBalance.toFixed(0)}
                </Text>
              </View>
              
              <View style={{ alignItems: 'center' }}>
                <Text style={{ fontSize: 12, color: 'rgba(255,255,255,0.7)' }}>
                  Split Impact
                </Text>
                <Text style={{ fontSize: 14, fontWeight: '600', color: 'white' }}>
                  {splitNet >= 0 ? '+' : ''}{currencySymbol}{splitNet.toFixed(0)}
                </Text>
              </View>
            </View>
          </View>
        </BoldCard>
      </Animated.View>
    );
  };

  // Render insights
  const renderInsights = () => (
    <Animated.View entering={FadeInUp.delay(500)}>
      <SectionHeader 
        title="Smart Insights" 
        subtitle="Personalized recommendations for you"
        icon="bulb"
        variant="modern"
        style={{ marginBottom: 12 }}
      />
      
      <View style={{ gap: 12 }}>
        {spendingInsights.map((insight, index) => (
          <BoldCard
            key={insight.id}
            color={
              insight.type === 'warning' ? '#EF4444' :
              insight.type === 'achievement' ? '#10B981' :
              insight.type === 'opportunity' ? '#F59E0B' :
              '#3B82F6'
            }
            style={{ padding: 16 }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
              <View style={{
                width: 32,
                height: 32,
                borderRadius: 16,
                backgroundColor: 'rgba(255,255,255,0.2)',
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 12
              }}>
                <Ionicons 
                  name={
                    insight.type === 'warning' ? 'warning' :
                    insight.type === 'achievement' ? 'trophy' :
                    insight.type === 'opportunity' ? 'trending-up' :
                    'bulb'
                  } 
                  size={16} 
                  color="white" 
                />
              </View>
              
              <View style={{ flex: 1 }}>
                <Text style={{ 
                  fontSize: 16, 
                  fontWeight: '700', 
                  color: 'white',
                  marginBottom: 4
                }}>
                  {insight.title}
                </Text>
                <Text style={{ 
                  fontSize: 14, 
                  color: 'rgba(255,255,255,0.9)',
                  lineHeight: 20,
                  marginBottom: insight.action ? 8 : 0
                }}>
                  {insight.description}
                </Text>
                {insight.action && (
                  <Pressable
                    onPress={() => {
                      if (insight.action === 'Create Savings Goal' || insight.action === 'Create Emergency Fund') {
                        navigation.navigate('PersonalFinance');
                      } else if (insight.action === 'Review Budget') {
                        navigation.navigate('PersonalFinance');
                      } else if (insight.action === 'Settle up with friends') {
                        navigation.navigate('Billchop');
                      }
                    }}
                    style={{
                      backgroundColor: 'rgba(255,255,255,0.15)',
                      paddingHorizontal: 12,
                      paddingVertical: 6,
                      borderRadius: 8,
                      alignSelf: 'flex-start',
                      marginTop: 8
                    }}
                  >
                    <Text style={{ 
                      fontSize: 12, 
                      color: 'white',
                      fontWeight: '600'
                    }}>
                      {insight.action}
                    </Text>
                  </Pressable>
                )}
              </View>
            </View>
          </BoldCard>
        ))}
      </View>
    </Animated.View>
  );

  // ✅ OPTIMIZED: Memoize month comparison data to avoid multiple filters
  const monthComparisonData = useMemo(() => {
    if (!userId || contextExpenses.length === 0) return null;

    const now = new Date();
    const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);

    // Single pass through contextExpenses to separate current and last month
    let currentIncome = 0;
    let currentExpenses = 0;
    let lastIncome = 0;
    let lastExpenses = 0;
    
    for (const expense of contextExpenses) {
      const expenseDate = new Date(expense.date);
      if (expenseDate >= currentMonthStart) {
        if (expense.type === 'income') currentIncome += expense.amount;
        else if (expense.type === 'expense') currentExpenses += expense.amount;
      } else if (expenseDate >= lastMonthStart && expenseDate < currentMonthStart) {
        if (expense.type === 'income') lastIncome += expense.amount;
        else if (expense.type === 'expense') lastExpenses += expense.amount;
      }
    }

    const currentSavings = currentIncome - currentExpenses;
    const lastSavings = lastIncome - lastExpenses;

    return { currentIncome, currentExpenses, currentSavings, lastIncome, lastExpenses, lastSavings };
  }, [userId, contextExpenses]);

  // ✅ NEW: Render month-over-month comparison (context-aware) - OPTIMIZED: Uses memoized data
  const renderMonthComparison = () => {
    if (!userId || !monthComparisonData) return null;

    const { currentIncome, currentExpenses, currentSavings, lastIncome, lastExpenses, lastSavings } = monthComparisonData;

    const incomeChange = lastIncome > 0 ? ((currentIncome - lastIncome) / lastIncome) * 100 : 0;
    const expensesChange = lastExpenses > 0 ? ((currentExpenses - lastExpenses) / lastExpenses) * 100 : 0;
    const savingsChange = lastSavings !== 0 ? ((currentSavings - lastSavings) / Math.abs(lastSavings)) * 100 : 0;

    return (
      <Animated.View entering={FadeInUp.delay(550)}>
        <SectionHeader
          title="Month-over-Month Comparison"
          subtitle="Current month vs Last month"
          icon="git-compare"
          variant="modern"
          style={{ marginBottom: 12, marginTop: 24 }}
        />

        <BoldCard color={colors.surface} style={{ padding: 20, marginBottom: 16 }}>
          {/* Income Comparison */}
          <View style={{ marginBottom: 16 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textPrimary }}>
                💰 Income
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Ionicons
                  name={incomeChange >= 0 ? 'trending-up' : 'trending-down'}
                  size={16}
                  color={incomeChange >= 0 ? colors.success : colors.error}
                />
                <Text style={{ fontSize: 12, fontWeight: '600', color: incomeChange >= 0 ? colors.success : colors.error }}>
                  {incomeChange >= 0 ? '+' : ''}{incomeChange.toFixed(1)}%
                </Text>
              </View>
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                This month: {currencySymbol}{currentIncome.toFixed(0)}
              </Text>
              <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                Last month: {currencySymbol}{lastIncome.toFixed(0)}
              </Text>
            </View>
          </View>

          {/* Expenses Comparison */}
          <View style={{ marginBottom: 16 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textPrimary }}>
                💸 Expenses
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Ionicons
                  name={expensesChange <= 0 ? 'trending-down' : 'trending-up'}
                  size={16}
                  color={expensesChange <= 0 ? colors.success : colors.error}
                />
                <Text style={{ fontSize: 12, fontWeight: '600', color: expensesChange <= 0 ? colors.success : colors.error }}>
                  {expensesChange >= 0 ? '+' : ''}{expensesChange.toFixed(1)}%
                </Text>
              </View>
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                This month: {currencySymbol}{currentExpenses.toFixed(0)}
              </Text>
              <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                Last month: {currencySymbol}{lastExpenses.toFixed(0)}
              </Text>
            </View>
          </View>

          {/* Savings Comparison */}
          <View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textPrimary }}>
                💎 Savings
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Ionicons
                  name={savingsChange >= 0 ? 'trending-up' : 'trending-down'}
                  size={16}
                  color={savingsChange >= 0 ? colors.success : colors.error}
                />
                <Text style={{ fontSize: 12, fontWeight: '600', color: savingsChange >= 0 ? colors.success : colors.error }}>
                  {savingsChange >= 0 ? '+' : ''}{savingsChange.toFixed(1)}%
                </Text>
              </View>
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                This month: {currencySymbol}{currentSavings.toFixed(0)}
              </Text>
              <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                Last month: {currencySymbol}{lastSavings.toFixed(0)}
              </Text>
            </View>
          </View>
        </BoldCard>
      </Animated.View>
    );
  };

  // Render predictions
  const renderPredictions = () => (
    <Animated.View entering={FadeInUp.delay(600)}>
      <SectionHeader 
        title="30-Day Forecast" 
        subtitle="Projected financial outlook"
        icon="trending-up"
        variant="modern"
        style={{ marginBottom: 12 }}
      />
      
      <BoldCard
        color="#8B5CF6"
        style={{ padding: 20, marginBottom: 16 }}
      >
        <View style={{ alignItems: 'center' }}>
          <Text style={{ fontSize: 16, color: 'rgba(255,255,255,0.8)', marginBottom: 16 }}>
            Expected Next 30 Days
          </Text>
          
          <View style={{ flexDirection: 'row', gap: 20, marginBottom: 16 }}>
            <View style={{ alignItems: 'center' }}>
              <Text style={{ fontSize: 12, color: 'rgba(255,255,255,0.7)' }}>
                Income
              </Text>
              <Text style={{ fontSize: 18, fontWeight: '700', color: 'white' }}>
                +{currencySymbol}{predictions?.income.toFixed(0) || '0'}
              </Text>
            </View>
            
            <View style={{ alignItems: 'center' }}>
              <Text style={{ fontSize: 12, color: 'rgba(255,255,255,0.7)' }}>
                Expenses
              </Text>
              <Text style={{ fontSize: 18, fontWeight: '700', color: 'white' }}>
                -{currencySymbol}{predictions?.expenses.toFixed(0) || '0'}
              </Text>
            </View>
            
            <View style={{ alignItems: 'center' }}>
              <Text style={{ fontSize: 12, color: 'rgba(255,255,255,0.7)' }}>
                Savings
              </Text>
              <Text style={{ fontSize: 18, fontWeight: '700', color: 'white' }}>
                {predictions?.savings && predictions.savings >= 0 ? '+' : ''}{currencySymbol}{Math.abs(predictions?.savings || 0).toFixed(0)}
              </Text>
            </View>
          </View>
          
          <Text style={{ fontSize: 12, color: 'rgba(255,255,255,0.7)' }}>
            Confidence: {predictions?.confidence.toFixed(0) || '0'}%
          </Text>
        </View>
      </BoldCard>
    </Animated.View>
  );

  return (
    <ErrorBoundary
      resetOnPropsChange={true}
      resetKeys={[userId, selectedContext, selectedPeriod, selectedTab]}
      onError={(error, errorInfo) => {
        if (__DEV__) {
          devConsole.error('🚨 Smart Insights Error Boundary caught error:', error, errorInfo);
        }
      }}
    >
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        {/* Standard TopBar */}
        <TopBar
          variant="screen"
          title="Smart Insights"
        />
      
      {/* Context and Period Selectors */}
      <View style={{
        paddingHorizontal: 16,
        paddingVertical: 16,
        backgroundColor: colors.surface,
        borderBottomWidth: 1,
        borderBottomColor: colors.border
      }}>
        
        {/* ✅ NEW: Context Switcher (Local vs Home) */}
        <View style={{ marginBottom: 12 }}>
          <Text style={{
            fontSize: 12,
            fontWeight: '600',
            color: colors.textSecondary,
            marginBottom: 8,
            textTransform: 'uppercase',
            letterSpacing: 0.5
          }}>
            Financial Context
          </Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Pressable
              onPress={() => setSelectedContext('local')}
              style={{
                flex: 1,
                paddingVertical: 12,
                paddingHorizontal: 16,
                borderRadius: 12,
                backgroundColor: selectedContext === 'local' ? colors.primary : colors.surfaceVariant,
                alignItems: 'center',
                flexDirection: 'row',
                justifyContent: 'center',
                gap: 8
              }}
            >
              <Text style={{ fontSize: 18 }}>🌎</Text>
              <Text style={{
                fontSize: 14,
                fontWeight: '600',
                color: selectedContext === 'local' ? 'white' : colors.textPrimary
              }}>
                Local Finances
              </Text>
            </Pressable>
            
            <Pressable
              onPress={() => setSelectedContext('home')}
              style={{
                flex: 1,
                paddingVertical: 12,
                paddingHorizontal: 16,
                borderRadius: 12,
                backgroundColor: selectedContext === 'home' ? colors.primary : colors.surfaceVariant,
                alignItems: 'center',
                flexDirection: 'row',
                justifyContent: 'center',
                gap: 8
              }}
            >
              <Text style={{ fontSize: 18 }}>🏠</Text>
              <Text style={{
                fontSize: 14,
                fontWeight: '600',
                color: selectedContext === 'home' ? 'white' : colors.textPrimary
              }}>
                Home Country
              </Text>
            </Pressable>
          </View>
        </View>
        
        {/* Time Period Selector */}
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
          {(['7', '30', '90'] as const).map((period) => (
            <Pressable
              key={period}
              onPress={() => setSelectedPeriod(period)}
              style={{
                flex: 1,
                paddingVertical: 8,
                paddingHorizontal: 12,
                borderRadius: 8,
                backgroundColor: selectedPeriod === period ? colors.primary : colors.surfaceVariant,
                alignItems: 'center'
              }}
            >
              <Text style={{
                fontSize: 14,
                fontWeight: '600',
                color: selectedPeriod === period ? 'white' : colors.textPrimary
              }}>
                {period} Days
              </Text>
            </Pressable>
          ))}
        </View>
        
        {/* Tab Selector */}
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {(['overview', 'insights', 'predictions'] as const).map((tab) => (
            <Pressable
              key={tab}
              onPress={() => setSelectedTab(tab)}
              style={{
                flex: 1,
                paddingVertical: 8,
                paddingHorizontal: 12,
                borderRadius: 8,
                backgroundColor: selectedTab === tab ? colors.primary : colors.surfaceVariant,
                alignItems: 'center'
              }}
            >
              <Text style={{
                fontSize: 14,
                fontWeight: '600',
                color: selectedTab === tab ? 'white' : colors.textPrimary
              }}>
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {/* Content */}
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
        {selectedTab === 'overview' && (
          <>
            {renderFinancialHealthScore()}
            {renderPersonalFinances()}
            {renderMonthComparison()}
            {renderSplitFinances()}
            {renderOverallHealth()}
          </>
        )}
        
        {selectedTab === 'insights' && (
          <>
            {renderFinancialHealthScore()}
            {renderMonthComparison()}
            {renderInsights()}
            {renderAdvancedAnalytics()}
          </>
        )}
        
        {selectedTab === 'predictions' && (
          <>
            {renderFinancialHealthScore()}
            {renderPredictions()}
          </>
        )}
      </ScrollView>
      </View>
    </ErrorBoundary>
  );
}
