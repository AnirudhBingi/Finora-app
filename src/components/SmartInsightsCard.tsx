import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

// State Management
import { useAuthStore } from '../state/useAuthStore';
import { useUserStore } from '../state/useUserStore';
import { useExpenseStore } from '../state/useExpenseStore';

// Hooks and Services
import { useComprehensiveBalance } from '../hooks/useComprehensiveBalance';
import { useCashFlowAnalytics } from '../hooks/useCashFlowAnalytics';
import { enhancedCurrencyService } from '../services/EnhancedCurrencyService';
import { aiFinancialCoach } from '../services/AIFinancialCoach';

// Components
import { BoldCard, SectionHeader } from './UIComponents';
// Removed AdvancedFinanceMetrics - replacing with valuable insights

// Types
import { RootStackParamList } from '../types/navigation';
import { useTheme } from '../context/ThemeContext';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

interface QuickInsight {
  id: string;
  type: 'warning' | 'tip' | 'achievement' | 'opportunity';
  title: string;
  description: string;
  action?: string;
  priority: number;
}

interface FinancialHealthSummary {
  score: number;
  rating: 'Poor' | 'Fair' | 'Good' | 'Excellent';
  trend: 'up' | 'down' | 'stable';
  trendValue: number;
}

export default function SmartInsightsCard() {
  const navigation = useNavigation<NavigationProp>();
  const { colors } = useTheme();

  // State Management
  const { currentUser } = useAuthStore();
  const { friends } = useUserStore();
  const { 
    personalExpenses, 
    budgets, 
    financialGoals,
    getTotalOwed, 
    getTotalOwing 
  } = useExpenseStore();

  // Hooks
  const { balance: comprehensiveBalance } = useComprehensiveBalance();
  const { cashFlowData } = useCashFlowAnalytics();

  // Local State
  const [quickInsights, setQuickInsights] = useState<QuickInsight[]>([]);
  const [financialHealth, setFinancialHealth] = useState<FinancialHealthSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Get user ID
  const userId = currentUser?.id || '';

  // Calculate financial health summary
  const calculateFinancialHealthSummary = useCallback((): FinancialHealthSummary => {
    if (!userId || !comprehensiveBalance) {
      return {
        score: 50,
        rating: 'Fair',
        trend: 'stable',
        trendValue: 0
      };
    }

    // Calculate savings rate
    const totalIncome = comprehensiveBalance.localIncome + comprehensiveBalance.homeIncome;
    const totalExpenses = comprehensiveBalance.localExpenses + comprehensiveBalance.homeExpenses;
    const savingsRate = totalIncome > 0 ? ((totalIncome - totalExpenses) / totalIncome) * 100 : 0;

    // Calculate debt ratio (split balances)
    const totalOwed = getTotalOwed(userId, friends);
    const totalOwing = getTotalOwing(userId, friends);
    const netSplit = totalOwed - totalOwing;
    const debtRatio = totalIncome > 0 ? Math.abs(netSplit) / totalIncome * 100 : 0;

    // Calculate budget compliance
    const userBudgets = budgets.filter(b => b.userId === userId);
    const budgetCompliance = userBudgets.length > 0 ? 
      userBudgets.reduce((sum, budget) => sum + (budget.currentAmount / budget.limit * 100), 0) / userBudgets.length : 100;

    // Calculate goal progress
    const userGoals = financialGoals.filter(g => g.userId === userId);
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
    if (score >= 80) rating = 'Excellent';
    else if (score >= 65) rating = 'Good';
    else if (score >= 45) rating = 'Fair';
    else rating = 'Poor';

    // Determine trend based on cash flow data
    let trend: 'up' | 'down' | 'stable' = 'stable';
    let trendValue = 0;
    
    if (cashFlowData) {
      if (cashFlowData.netFlow.trend > 5) {
        trend = 'up';
        trendValue = cashFlowData.netFlow.trend;
      } else if (cashFlowData.netFlow.trend < -5) {
        trend = 'down';
        trendValue = Math.abs(cashFlowData.netFlow.trend);
      }
    }

    return {
      score: Math.max(0, Math.min(100, score)),
      rating,
      trend,
      trendValue
    };
  }, [userId, comprehensiveBalance, friends, getTotalOwed, getTotalOwing, budgets, financialGoals, cashFlowData]);

  // Generate quick insights (works for any context - called by parent with filtered data)
  const generateQuickInsights = useCallback((): QuickInsight[] => {
    const insights: QuickInsight[] = [];
    
    if (!userId || personalExpenses.length === 0) {
      insights.push({
        id: 'no-data',
        type: 'tip',
        title: 'Start Tracking',
        description: 'Add your first transaction to get insights',
        priority: 5
      });
      return insights;
    }

    // Get current month expenses (already filtered by context from parent)
    const now = new Date();
    const startOfCurrentMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    
    const currentMonthExpenses = personalExpenses.filter(expense => 
      expense.userId === userId && 
      new Date(expense.date) >= startOfCurrentMonth
    );

    const totalIncome = currentMonthExpenses
      .filter(e => e.type === 'income')
      .reduce((sum, e) => sum + e.amount, 0);
    
    const totalExpenses = currentMonthExpenses
      .filter(e => e.type === 'expense')
      .reduce((sum, e) => sum + e.amount, 0);

    const savingsRate = totalIncome > 0 ? ((totalIncome - totalExpenses) / totalIncome) * 100 : 0;

    // Savings rate insights
    if (savingsRate < 10) {
      insights.push({
        id: 'low-savings',
        type: 'warning',
        title: 'Low Savings',
        description: `Only ${savingsRate.toFixed(1)}% saved this month`,
        action: 'Set a savings goal',
        priority: 9
      });
    } else if (savingsRate > 30) {
      insights.push({
        id: 'high-savings',
        type: 'achievement',
        title: 'Great Savings!',
        description: `${savingsRate.toFixed(1)}% saved this month`,
        priority: 3
      });
    }

    // Split balance insights
    const totalOwed = getTotalOwed(userId, friends);
    const totalOwing = getTotalOwing(userId, friends);
    
    if (totalOwing > 50) {
      insights.push({
        id: 'split-debt',
        type: 'warning',
        title: 'Settle Up',
        description: `You owe $${totalOwing.toFixed(0)} in splits`,
        action: 'Pay friends back',
        priority: 8
      });
    }

    if (totalOwed > 50) {
      insights.push({
        id: 'money-owed',
        type: 'opportunity',
        title: 'Collect Money',
        description: `$${totalOwed.toFixed(0)} owed to you`,
        action: 'Request payments',
        priority: 7
      });
    }

    // Budget insights
    const userBudgets = budgets.filter(b => b.userId === userId);
    const exceededBudgets = userBudgets.filter(budget => budget.currentAmount > budget.limit);
    
    if (exceededBudgets.length > 0) {
      insights.push({
        id: 'budget-exceeded',
        type: 'warning',
        title: 'Budget Alert',
        description: `${exceededBudgets.length} budget(s) exceeded`,
        action: 'Review spending',
        priority: 8
      });
    }

    // Goal progress insights
    const userGoals = financialGoals.filter(g => g.userId === userId);
    const nearCompletionGoals = userGoals.filter(goal => 
      (goal.currentAmount / goal.targetAmount) >= 0.8 && 
      (goal.currentAmount / goal.targetAmount) < 1
    );
    
    if (nearCompletionGoals.length > 0) {
      insights.push({
        id: 'goal-near-completion',
        type: 'achievement',
        title: 'Goal Progress',
        description: `${nearCompletionGoals.length} goal(s) almost complete`,
        action: 'Keep going!',
        priority: 4
      });
    }

    return insights.sort((a, b) => b.priority - a.priority).slice(0, 3);
  }, [userId, personalExpenses, friends, getTotalOwed, getTotalOwing, budgets, financialGoals]);

  // Update insights when data changes
  useEffect(() => {
    setFinancialHealth(calculateFinancialHealthSummary());
    setQuickInsights(generateQuickInsights());
    setIsLoading(false);
  }, [calculateFinancialHealthSummary, generateQuickInsights]);

  // Get currency symbol
  const currencySymbol = comprehensiveBalance?.primaryCurrency ? 
    enhancedCurrencyService.getCurrencySymbol(comprehensiveBalance.primaryCurrency) : '$';

  // Get insight color
  const getInsightColor = (type: string) => {
    switch (type) {
      case 'warning': return '#EF4444';
      case 'achievement': return '#10B981';
      case 'opportunity': return '#F59E0B';
      default: return '#3B82F6';
    }
  };

  // Generate high-priority actionable insights using AI Financial Coach
  const generateActionableInsights = useCallback(() => {
    if (!userId || !comprehensiveBalance) return [];

    const coachingInsights = aiFinancialCoach.generateCoachingInsights(
      personalExpenses,
      budgets,
      financialGoals,
      comprehensiveBalance,
      currentUser
    );

    // Filter and prioritize the most actionable insights for dashboard
    let filteredInsights = coachingInsights
      .filter(insight => insight.priority >= 5) // Show medium and high-priority insights
      .slice(0, 2); // Show maximum 2 insights on dashboard

    // If no high-priority insights, show the most important one anyway
    if (filteredInsights.length === 0 && coachingInsights.length > 0) {
      filteredInsights = [coachingInsights[0]];
    }

    return filteredInsights.map(insight => ({
      id: insight.id,
      type: insight.type,
      title: insight.title,
      description: insight.message,
      action: insight.action?.label,
      priority: insight.priority,
      bookReference: insight.bookReference
    }));
  }, [userId, comprehensiveBalance, personalExpenses, budgets, financialGoals, currentUser]);

  if (isLoading) {
    return (
      <View style={{ marginTop: 24 }}>
        <SectionHeader 
          title="Smart Insights" 
          subtitle="Your financial health overview"
          icon="bulb"
          variant="modern"
          style={{ marginBottom: 12 }}
        />
        
        <BoldCard
          color={colors.primary}
          style={{
            padding: 20,
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: 100
          }}
        >
          <View style={{
            width: 32,
            height: 32,
            borderRadius: 16,
            backgroundColor: 'rgba(255,255,255,0.2)',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 8
          }}>
            <Ionicons name="refresh" size={16} color="white" />
          </View>
          <Text style={{ 
            fontSize: 14, 
            color: 'rgba(255,255,255,0.8)',
            textAlign: 'center'
          }}>
            Calculating insights...
          </Text>
        </BoldCard>
      </View>
    );
  }

  return (
    <View style={{ marginTop: 24 }}>
      <SectionHeader 
        title="Smart Insights" 
        subtitle="Your financial health overview"
        icon="bulb"
        variant="modern"
        style={{ marginBottom: 12 }}
      />
      
      {/* AI-Powered Actionable Insights */}
      {generateActionableInsights().map((insight) => (
        <BoldCard
          key={insight.id}
          variant="modern"
          style={{ 
            marginBottom: 12,
            borderLeftWidth: 4,
            borderLeftColor: getInsightColor(insight.type),
            backgroundColor: colors.surface
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
            <View style={{
              width: 32,
              height: 32,
              borderRadius: 16,
              backgroundColor: getInsightColor(insight.type) + '20',
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: 12
            }}>
              <Ionicons 
                name={
                  insight.type === 'warning' ? 'warning' :
                  insight.type === 'achievement' ? 'trophy' :
                  insight.type === 'opportunity' ? 'bulb' : 'information-circle'
                } 
                size={16} 
                color={getInsightColor(insight.type)} 
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{
                fontSize: 14,
                fontWeight: '600',
                color: colors.textPrimary,
                marginBottom: 4
              }}>
                {insight.title}
              </Text>
              <Text style={{
                fontSize: 12,
                color: colors.textSecondary,
                lineHeight: 16,
                marginBottom: 8
              }}>
                {insight.description}
              </Text>
              {insight.action && (
                <Pressable
                  onPress={() => {
                    if (insight.action === 'Create Savings Goal' || insight.action === 'Create Emergency Fund') {
                      navigation.navigate('Personal');
                    } else if (insight.action === 'Review Budget') {
                      navigation.navigate('Personal');
                    }
                  }}
                  style={{
                    backgroundColor: getInsightColor(insight.type) + '15',
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    borderRadius: 8,
                    alignSelf: 'flex-start'
                  }}
                >
                  <Text style={{
                    fontSize: 11,
                    fontWeight: '600',
                    color: getInsightColor(insight.type)
                  }}>
                    {insight.action}
                  </Text>
                </Pressable>
              )}
            </View>
          </View>
        </BoldCard>
      ))}


      {/* View All Insights */}
      <Pressable
        onPress={() => navigation.navigate('SmartInsights')}
        style={{
          marginTop: 12,
          paddingVertical: 10,
          paddingHorizontal: 14,
          backgroundColor: colors.surfaceVariant,
          borderRadius: 12,
          alignItems: 'center'
        }}
      >
        <Text style={{
          fontSize: 13,
          fontWeight: '600',
          color: colors.textPrimary
        }}>
          View all insights
        </Text>
      </Pressable>
    </View>
  );
}
