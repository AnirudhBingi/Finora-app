import React, { useState, useMemo } from 'react';
import { View, Text, ScrollView, Pressable, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { PersonalExpense, Budget, FinancialGoal } from '../types';
import CompactBarChart from './CompactBarChart';
import { BoldCard } from './UIComponents';

interface CategoryAnalytics {
  category: string;
  totalAmount: number;
  transactionCount: number;
  averageAmount: number;
  percentage: number;
  trend: 'up' | 'down' | 'stable';
  monthlyComparison: number; // percentage change
}

interface SpendingPattern {
  period: string;
  amount: number;
  category: string;
  date: string;
}

interface EnhancedSmartInsightsProps {
  expenses: PersonalExpense[];
  budgets: Budget[];
  goals: FinancialGoal[];
  mode: 'local' | 'home';
  currencySymbol: string;
}

export default function EnhancedSmartInsights({
  expenses,
  budgets,
  goals,
  mode,
  currencySymbol
}: EnhancedSmartInsightsProps) {
  const { colors, isDark } = useTheme();
  const [selectedPeriod, setSelectedPeriod] = useState<'week' | 'month' | 'quarter'>('month');

  // Filter expenses by mode and period
  const filteredExpenses = useMemo(() => {
    const isHome = mode === 'home';
    const modeExpenses = expenses.filter(expense => expense.isHomeCountry === isHome);
    const now = new Date();
    const periodStart = new Date();
    
    switch (selectedPeriod) {
      case 'week':
        periodStart.setDate(now.getDate() - 7);
        break;
      case 'month':
        periodStart.setMonth(now.getMonth() - 1);
        break;
      case 'quarter':
        periodStart.setMonth(now.getMonth() - 3);
        break;
    }
    
    return modeExpenses.filter(expense => new Date(expense.date) >= periodStart);
  }, [expenses, mode, selectedPeriod]);

  // Calculate category analytics
  const categoryAnalytics = useMemo((): CategoryAnalytics[] => {
    const categoryMap = new Map<string, { amounts: number[]; count: number }>();

    filteredExpenses.forEach((expense) => {
      if (!categoryMap.has(expense.category)) {
        categoryMap.set(expense.category, { amounts: [], count: 0 });
      }
      const categoryData = categoryMap.get(expense.category)!;
      categoryData.amounts.push(expense.amount);
      categoryData.count++;
    });

    const totalSpent = filteredExpenses.reduce((sum, expense) => sum + expense.amount, 0);

    return Array.from(categoryMap.entries())
      .map(([category, data]) => {
        const categoryTotal = data.amounts.reduce((sum, amount) => sum + amount, 0);
        const averageAmount = categoryTotal / data.count;
        const percentage = totalSpent > 0 ? (categoryTotal / totalSpent) * 100 : 0;

        return {
          category,
          totalAmount: categoryTotal,
          transactionCount: data.count,
          averageAmount,
          percentage,
          trend: 'stable' as const,
          monthlyComparison: 0,
        };
      })
      .sort((a, b) => b.totalAmount - a.totalAmount);
  }, [filteredExpenses]);

  // Calculate spending patterns
  const spendingPatterns = useMemo((): SpendingPattern[] => {
    return filteredExpenses
      .map((expense) => {
        const isoDate = new Date(expense.date).toISOString();
        return {
          period: isoDate.split('T')[0],
          amount: expense.amount,
          category: expense.category,
          date: isoDate,
        };
      })
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }, [filteredExpenses]);

  // Calculate budget performance
  const budgetPerformance = useMemo(() => {
    const isHome = mode === 'home';
    const budgetMap = new Map<string, { budget: Budget, spent: number }>();
    
    budgets.forEach(budget => {
      if (budget.isHomeCountry === isHome) {
        // Support both single category (backward compatible) and multi-category budgets
        const budgetCategories = budget.categories && budget.categories.length > 0 
          ? budget.categories 
          : [budget.category];
        
        budgetCategories.forEach(category => {
          if (!budgetMap.has(category)) {
            budgetMap.set(category, { budget, spent: 0 });
          }
        });
      }
    });

    filteredExpenses.forEach(expense => {
      const budgetData = budgetMap.get(expense.category);
      if (budgetData) {
        budgetData.spent += expense.amount;
      }
    });

    return Array.from(budgetMap.values()).map(({ budget, spent }) => ({
      category: budget.category,
      budget: budget.limit,
      spent,
      percentage: budget.limit > 0 ? (spent / budget.limit) * 100 : 0,
      status: spent > budget.limit ? 'over' : spent > budget.limit * 0.8 ? 'warning' : 'good'
    }));
  }, [budgets, filteredExpenses, mode]);

  const formatCurrency = (amount: number) => `${currencySymbol}${amount.toFixed(2)}`;

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'over': return colors.error;
      case 'warning': return colors.warning;
      case 'good': return colors.success;
      default: return colors.textSecondary;
    }
  };

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'up': return '↗';
      case 'down': return '↘';
      case 'stable': return '→';
      default: return '';
    }
  };

  return (
    <ScrollView showsVerticalScrollIndicator={false} style={{ flex: 1 }}>
      {/* Period Selector */}
      <View style={{ 
        flexDirection: 'row', 
        marginBottom: 16,
        backgroundColor: isDark ? '#1F2937' : '#FFFFFF',
        borderRadius: 12,
        padding: 4
      }}>
        {(['week', 'month', 'quarter'] as const).map((period) => (
          <Pressable
            key={period}
            onPress={() => setSelectedPeriod(period)}
            style={{
              flex: 1,
              paddingVertical: 8,
              paddingHorizontal: 12,
              borderRadius: 8,
              backgroundColor: selectedPeriod === period ? colors.primary : 'transparent',
              alignItems: 'center'
            }}
          >
            <Text style={{
              fontSize: 12,
              fontWeight: '600',
              color: selectedPeriod === period ? 'white' : colors.textSecondary,
              textTransform: 'capitalize'
            }}>
              {period}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* Category Spending Analysis */}
      {categoryAnalytics.length > 0 && (
        <CompactBarChart
          title="📊 Category Spending Analysis"
          data={categoryAnalytics.slice(0, 5).map(category => ({
            label: category.category.charAt(0).toUpperCase() + category.category.slice(1),
            value: category.totalAmount,
            maxValue: Math.max(...categoryAnalytics.map(c => c.totalAmount)),
            color: colors.primary,
            trend: category.trend,
            trendPercentage: category.monthlyComparison
          }))}
          formatValue={formatCurrency}
        />
      )}

      {/* Budget Performance */}
      {budgetPerformance.length > 0 && (
        <CompactBarChart
          title="💰 Budget Performance"
          data={budgetPerformance.map(budget => ({
            label: budget.category.charAt(0).toUpperCase() + budget.category.slice(1),
            value: budget.percentage,
            maxValue: 100,
            color: getStatusColor(budget.status),
            trend: budget.status === 'over' ? 'down' : budget.status === 'warning' ? 'stable' : 'up'
          }))}
          formatValue={(value) => `${value.toFixed(1)}%`}
        />
      )}

      {/* Spending Trends */}
      {spendingPatterns.length > 0 && (
        <View style={{ marginBottom: 16 }}>
          <Text style={{
            fontSize: 16,
            fontWeight: '600',
            color: colors.textPrimary,
            marginBottom: 12
          }}>
            📈 Spending Trends
          </Text>
          
          <BoldCard color={colors.surface} style={{ padding: 16 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 }}>
              <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textPrimary }}>
                Total Spent
              </Text>
              <Text style={{ fontSize: 16, fontWeight: '700', color: colors.textPrimary }}>
                {formatCurrency(spendingPatterns.reduce((sum, pattern) => sum + pattern.amount, 0))}
              </Text>
            </View>
            
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 }}>
              <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textPrimary }}>
                Average Transaction
              </Text>
              <Text style={{ fontSize: 16, fontWeight: '700', color: colors.textPrimary }}>
                {formatCurrency(spendingPatterns.reduce((sum, pattern) => sum + pattern.amount, 0) / spendingPatterns.length)}
              </Text>
            </View>
            
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textPrimary }}>
                Total Transactions
              </Text>
              <Text style={{ fontSize: 16, fontWeight: '700', color: colors.textPrimary }}>
                {spendingPatterns.length}
              </Text>
            </View>
          </BoldCard>
        </View>
      )}

      {/* Category Insights */}
      {categoryAnalytics.length > 0 && (
        <View style={{ marginBottom: 16 }}>
          <Text style={{
            fontSize: 16,
            fontWeight: '600',
            color: colors.textPrimary,
            marginBottom: 12
          }}>
            💡 Category Insights
          </Text>
          
          {categoryAnalytics.slice(0, 3).map((category, index) => (
            <BoldCard key={index} color={colors.surface} style={{ marginBottom: 8, padding: 16 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textPrimary, marginBottom: 4 }}>
                    {category.category.charAt(0).toUpperCase() + category.category.slice(1)}
                  </Text>
                  <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                    {category.transactionCount} transactions • {formatCurrency(category.averageAmount)} avg
                  </Text>
                </View>
                
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={{ fontSize: 16, fontWeight: '700', color: colors.textPrimary }}>
                    {formatCurrency(category.totalAmount)}
                  </Text>
                  <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                    {category.percentage.toFixed(1)}% of total
                  </Text>
                </View>
              </View>
            </BoldCard>
          ))}
        </View>
      )}

      {/* Goals Progress */}
      {goals.length > 0 && (
        <View style={{ marginBottom: 16 }}>
          <Text style={{
            fontSize: 16,
            fontWeight: '600',
            color: colors.textPrimary,
            marginBottom: 12
          }}>
            🎯 Goals Progress
          </Text>
          
          {goals.filter(goal => {
            const isHome = mode === 'home';
            return goal.isHomeCountry === isHome;
          }).slice(0, 3).map((goal, index) => {
            const progress = goal.targetAmount > 0 ? (goal.currentAmount / goal.targetAmount) * 100 : 0;
            
            return (
              <BoldCard key={index} color={colors.surface} style={{ marginBottom: 8, padding: 16 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textPrimary }}>
                    {goal.title}
                  </Text>
                  <Text style={{ fontSize: 14, fontWeight: '600', color: colors.primary }}>
                    {progress.toFixed(1)}%
                  </Text>
                </View>
                
                <View style={{
                  height: 6,
                  backgroundColor: isDark ? '#374151' : '#E5E7EB',
                  borderRadius: 3,
                  overflow: 'hidden'
                }}>
                  <View style={{
                    height: '100%',
                    width: `${Math.min(progress, 100)}%`,
                    backgroundColor: colors.primary,
                    borderRadius: 3
                  }} />
                </View>
                
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}>
                  <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                    {formatCurrency(goal.currentAmount)}
                  </Text>
                  <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                    {formatCurrency(goal.targetAmount)}
                  </Text>
                </View>
              </BoldCard>
            );
          })}
        </View>
      )}

      {/* Empty State */}
      {filteredExpenses.length === 0 && (
        <BoldCard color={colors.surface}>
          <View style={{ alignItems: 'center', paddingVertical: 32 }}>
            <Ionicons name="analytics-outline" size={48} color={colors.textSecondary} />
            <Text style={{ textAlign: 'center', marginTop: 16, fontWeight: '500', color: colors.textPrimary }}>
              No data for selected period
            </Text>
            <Text style={{
              textAlign: 'center',
              marginTop: 8,
              fontSize: 14,
              color: colors.textSecondary,
            }}>
              Add some transactions to see detailed insights
            </Text>
          </View>
        </BoldCard>
      )}
    </ScrollView>
  );
}
