import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { View, Text, ScrollView, Pressable, Dimensions, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
// Removed useSafeAreaInsets - no longer needed with standard TopBar
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInUp } from 'react-native-reanimated';

// State Management
import { useAuthStore } from '../state/useAuthStore';
import { useUserStore } from '../state/useUserStore';
import { useExpenseStore } from '../state/useExpenseStore';

// Hooks and Services
import { useComprehensiveBalance } from '../hooks/useComprehensiveBalance';
import { useCashFlowAnalytics } from '../hooks/useCashFlowAnalytics';
import { enhancedCurrencyService } from '../services/EnhancedCurrencyService';
import { aiFinancialCoach } from '../services/AIFinancialCoach';
import { SpendingPatternAnalyzer } from '../services/SpendingPatternAnalyzer';

// Components
import { BoldCard, BoldMetricCard, SectionHeader, BoldActionButton } from '../components/UIComponents';
import { CustomPieChart, CustomBarChart } from '../components/CustomCharts';
import TopBar from '../components/TopBar';

// Types and Utils
import { RootStackParamList } from '../types/navigation';
import { useTheme } from '../context/ThemeContext';
import { format, startOfMonth, endOfMonth, subMonths, subDays } from 'date-fns';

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
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<SmartInsightsRouteProp>();
  const { colors, isDark } = useTheme();

  // State Management
  const { currentUser } = useAuthStore();
  const { friends } = useUserStore();
  const { 
    personalExpenses, 
    expenses, 
    budgets, 
    financialGoals,
    groups,
    transactions,
    getTotalOwed, 
    getTotalOwing 
  } = useExpenseStore();

  // Hooks
  const { balance: comprehensiveBalance, isLoading: balanceLoading } = useComprehensiveBalance();
  const { cashFlowData, isLoading: cashFlowLoading } = useCashFlowAnalytics();

  // Local State
  const [selectedContext, setSelectedContext] = useState<'local' | 'home'>('local');
  const [selectedPeriod, setSelectedPeriod] = useState<'7' | '30' | '90'>('30');
  const [selectedTab, setSelectedTab] = useState<'overview' | 'insights' | 'predictions'>('overview');
  const [refreshing, setRefreshing] = useState(false);
  const [financialHealth, setFinancialHealth] = useState<FinancialHealthScore | null>(null);
  const [spendingInsights, setSpendingInsights] = useState<SpendingInsight[]>([]);
  const [predictions, setPredictions] = useState<PredictionData | null>(null);

  // Get user ID
  const userId = currentUser?.id || '';

  // Calculate financial health score (context-aware)
  const calculateFinancialHealthScore = useCallback((): FinancialHealthScore => {
    if (!userId || !comprehensiveBalance) {
      return {
        score: 50,
        rating: 'Fair',
        description: 'Start tracking your finances to get personalized insights',
        factors: { savingsRate: 0, debtRatio: 0, budgetCompliance: 0, goalProgress: 0 }
      };
    }

    // ✅ FIXED: Use context-specific income/expenses only
    const totalIncome = selectedContext === 'local' ? comprehensiveBalance.localIncome : comprehensiveBalance.homeIncome;
    const totalExpenses = selectedContext === 'local' ? comprehensiveBalance.localExpenses : comprehensiveBalance.homeExpenses;
    const savingsRate = totalIncome > 0 ? ((totalIncome - totalExpenses) / totalIncome) * 100 : 0;

    // Calculate debt ratio (split balances)
    const totalOwed = getTotalOwed(userId, friends);
    const totalOwing = getTotalOwing(userId, friends);
    const netSplit = totalOwed - totalOwing;
    const debtRatio = totalIncome > 0 ? Math.abs(netSplit) / totalIncome * 100 : 0;

    // ✅ FIXED: Filter budgets and goals by context
    const isHome = selectedContext === 'home';
    const userBudgets = budgets.filter(b => b.userId === userId && b.isHomeCountry === isHome);
    const budgetCompliance = userBudgets.length > 0 ? 
      userBudgets.reduce((sum, budget) => sum + (budget.spent / budget.limit * 100), 0) / userBudgets.length : 100;

    const userGoals = financialGoals.filter(g => g.userId === userId && g.isHomeCountry === isHome);
    const goalProgress = userGoals.length > 0 ?
      userGoals.reduce((sum, goal) => sum + (goal.currentAmount / goal.targetAmount * 100), 0) / userGoals.length : 100;

    // Calculate overall score (weighted)
    const score = Math.round(
      Math.min(savingsRate * 0.4, 40) + // Max 40 points for savings
      Math.max(0, 20 - debtRatio * 0.2) + // Max 20 points for low debt
      Math.min(budgetCompliance * 0.2, 20) + // Max 20 points for budget compliance
      Math.min(goalProgress * 0.2, 20) // Max 20 points for goal progress
    );

    let rating: 'Poor' | 'Fair' | 'Good' | 'Excellent';
    let description: string;

    if (score >= 80) {
      rating = 'Excellent';
      description = 'Outstanding financial management! You\'re on track for long-term success.';
    } else if (score >= 65) {
      rating = 'Good';
      description = 'You\'re managing your finances well with room for improvement.';
    } else if (score >= 45) {
      rating = 'Fair';
      description = 'There\'s room for improvement in your financial habits.';
    } else {
      rating = 'Poor';
      description = 'Focus on building better financial habits and reducing expenses.';
    }

    return {
      score: Math.max(0, Math.min(100, score)),
      rating,
      description,
      factors: { savingsRate, debtRatio, budgetCompliance, goalProgress }
    };
  }, [userId, comprehensiveBalance, friends, getTotalOwed, getTotalOwing, budgets, financialGoals, selectedContext]);

  // Generate comprehensive AI-powered insights using AI Financial Coach (context-aware)
  const generateAdvancedInsights = useCallback((): SpendingInsight[] => {
    if (!userId) return [];

    // ✅ FIXED: Filter data by context before generating insights
    const isHome = selectedContext === 'home';
    const contextExpenses = personalExpenses.filter(e => e.isHomeCountry === isHome);
    const contextBudgets = budgets.filter(b => b.userId === userId && b.isHomeCountry === isHome);
    const contextGoals = financialGoals.filter(g => g.userId === userId && g.isHomeCountry === isHome);

    // Get AI Financial Coach insights for selected context
    const coachingInsights = aiFinancialCoach.generateCoachingInsights(
      contextExpenses,
      contextBudgets,
      contextGoals,
      null,
      currentUser
    );

    // Convert coaching insights to SpendingInsight format
    return coachingInsights.map(insight => ({
      id: insight.id,
      type: insight.type,
      title: insight.title,
      description: insight.message,
      action: insight.action?.label,
      priority: insight.priority
    }));
  }, [userId, personalExpenses, budgets, financialGoals, comprehensiveBalance, currentUser, selectedContext]);

  // Generate predictions (context-aware)
  const generatePredictions = useCallback((): PredictionData => {
    if (!userId || personalExpenses.length === 0) {
      return { income: 0, expenses: 0, savings: 0, confidence: 0 };
    }

    // ✅ FIXED: Filter by context before predicting
    const isHome = selectedContext === 'home';
    const now = new Date();
    const daysBack = parseInt(selectedPeriod);
    const startDate = subDays(now, daysBack);
    
    const periodExpenses = personalExpenses.filter(expense => 
      expense.userId === userId && 
      expense.isHomeCountry === isHome &&
      new Date(expense.date) >= startDate
    );

    const totalIncome = periodExpenses
      .filter(e => e.type === 'income')
      .reduce((sum, e) => sum + e.amount, 0);
    
    const totalExpenses = periodExpenses
      .filter(e => e.type === 'expense')
      .reduce((sum, e) => sum + e.amount, 0);

    const dailyIncome = totalIncome / daysBack;
    const dailyExpenses = totalExpenses / daysBack;

    // Project next 30 days
    const projectedIncome = dailyIncome * 30;
    const projectedExpenses = dailyExpenses * 30;
    const projectedSavings = projectedIncome - projectedExpenses;

    // Calculate confidence based on data consistency
    const incomeTransactions = periodExpenses.filter(e => e.type === 'income').length;
    const expenseTransactions = periodExpenses.filter(e => e.type === 'expense').length;
    const confidence = Math.min(95, Math.max(30, (incomeTransactions + expenseTransactions) * 2));

    return {
      income: projectedIncome,
      expenses: projectedExpenses,
      savings: projectedSavings,
      confidence
    };
  }, [userId, personalExpenses, selectedPeriod, selectedContext]);

  // Update insights when data changes
  useEffect(() => {
    setFinancialHealth(calculateFinancialHealthScore());
    setSpendingInsights(generateAdvancedInsights());
    setPredictions(generatePredictions());
  }, [calculateFinancialHealthScore, generateAdvancedInsights, generatePredictions]);

  // Refresh handler
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    // Refresh data by recalculating insights
    setTimeout(() => {
      setFinancialHealth(calculateFinancialHealthScore());
      setSpendingInsights(generateAdvancedInsights());
      setPredictions(generatePredictions());
      setRefreshing(false);
    }, 1000);
  }, [calculateFinancialHealthScore, generateAdvancedInsights, generatePredictions]);

  // Get currency symbol
  const currencySymbol = comprehensiveBalance?.primaryCurrency ? 
    enhancedCurrencyService.getCurrencySymbol(comprehensiveBalance.primaryCurrency) : '$';

  // Render advanced analytics and spending patterns (context-aware)
  const renderAdvancedAnalytics = () => {
    if (!userId || personalExpenses.length === 0) return null;

    // ✅ FIXED: Filter by context and period
    const isHome = selectedContext === 'home';
    const now = new Date();
    const daysBack = parseInt(selectedPeriod);
    const startDate = subDays(now, daysBack);
    
    const periodExpenses = personalExpenses.filter(expense => 
      expense.userId === userId && 
      expense.isHomeCountry === isHome &&
      new Date(expense.date) >= startDate
    );

    // Calculate category spending
    const categorySpending: { [key: string]: number } = {};
    periodExpenses.forEach(expense => {
      if (expense.type === 'expense') {
        categorySpending[expense.category] = (categorySpending[expense.category] || 0) + expense.amount;
      }
    });

    const totalExpenses = Object.values(categorySpending).reduce((sum, amount) => sum + amount, 0);
    const topCategories = Object.entries(categorySpending)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5);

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
          {topCategories.map(([category, amount], index) => {
            const percentage = totalExpenses > 0 ? (amount / totalExpenses) * 100 : 0;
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
    const contextIncome = selectedContext === 'local' ? comprehensiveBalance?.localIncome || 0 : comprehensiveBalance?.homeIncome || 0;
    const contextExpenses = selectedContext === 'local' ? comprehensiveBalance?.localExpenses || 0 : comprehensiveBalance?.homeExpenses || 0;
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
                  onPress={() => navigation.navigate('SettleUp')}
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
    const contextIncome = selectedContext === 'local' ? comprehensiveBalance?.localIncome || 0 : comprehensiveBalance?.homeIncome || 0;
    const contextExpenses = selectedContext === 'local' ? comprehensiveBalance?.localExpenses || 0 : comprehensiveBalance?.homeExpenses || 0;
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

  // ✅ NEW: Render month-over-month comparison (context-aware)
  const renderMonthComparison = () => {
    if (!userId || personalExpenses.length === 0) return null;

    const isHome = selectedContext === 'home';
    const now = new Date();
    const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);

    // Current month data
    const currentMonthExpenses = personalExpenses.filter(e =>
      e.userId === userId &&
      e.isHomeCountry === isHome &&
      new Date(e.date) >= currentMonthStart
    );

    // Last month data
    const lastMonthExpenses = personalExpenses.filter(e => {
      const expenseDate = new Date(e.date);
      return e.userId === userId &&
        e.isHomeCountry === isHome &&
        expenseDate >= lastMonthStart &&
        expenseDate < currentMonthStart;
    });

    const currentIncome = currentMonthExpenses.filter(e => e.type === 'income').reduce((sum, e) => sum + e.amount, 0);
    const currentExpenses = currentMonthExpenses.filter(e => e.type === 'expense').reduce((sum, e) => sum + e.amount, 0);
    const currentSavings = currentIncome - currentExpenses;

    const lastIncome = lastMonthExpenses.filter(e => e.type === 'income').reduce((sum, e) => sum + e.amount, 0);
    const lastExpenses = lastMonthExpenses.filter(e => e.type === 'expense').reduce((sum, e) => sum + e.amount, 0);
    const lastSavings = lastIncome - lastExpenses;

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
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {/* Standard TopBar */}
      <TopBar
        variant="screen"
        title="Smart Insights"
        showBack={true}
        showSettings={true}
        showProfile={false}
        showNotifications={false}
      />
      
      {/* Context and Period Selectors */}
      <View style={{
        paddingHorizontal: 20,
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
        contentContainerStyle={{ padding: 20, paddingBottom: 100 }}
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
  );
}
