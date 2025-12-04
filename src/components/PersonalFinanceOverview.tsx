import React from 'react';
import { View, Text, Pressable, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { FinancialOverview, CategorySpending } from '../services/EnhancedFinancialInsightsService';
import { BoldCard } from './UIComponents';
import CompactBarChart from './CompactBarChart';
import CompactFinancialHealthScore from './CompactFinancialHealthScore';

interface PersonalFinanceOverviewProps {
  overview: FinancialOverview;
  onInsightAction: (insight: any) => void;
  onCategoryPress: (category: string) => void;
  onViewBills: () => void;
}

export default function PersonalFinanceOverview({
  overview,
  onInsightAction,
  onCategoryPress,
  onViewBills
}: PersonalFinanceOverviewProps) {
  const { colors, isDark } = useTheme();

  const getHealthScoreColor = (score: number) => {
    if (score >= 80) return colors.success;
    if (score >= 60) return colors.warning;
    return colors.error;
  };

  const getHealthScoreLabel = (score: number) => {
    if (score >= 80) return 'Excellent';
    if (score >= 60) return 'Good';
    if (score >= 40) return 'Fair';
    return 'Needs Attention';
  };

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'improving': return 'trending-up';
      case 'declining': return 'trending-down';
      default: return 'remove';
    }
  };

  const getTrendColor = (trend: string) => {
    switch (trend) {
      case 'improving': return colors.success;
      case 'declining': return colors.error;
      default: return colors.textSecondary;
    }
  };

  const formatCurrency = (amount: number, mode: 'local' | 'home') => {
    const symbol = mode === 'local' ? '$' : '₹';
    return `${symbol}${amount.toFixed(2)}`;
  };

  const formatPercentage = (value: number, showSign = true) => {
    const sign = showSign && value > 0 ? '+' : '';
    return `${sign}${value.toFixed(1)}%`;
  };

  return (
    <ScrollView showsVerticalScrollIndicator={false} style={{ flex: 1 }}>
      {/* Compact Financial Health Score */}
      <CompactFinancialHealthScore
        score={overview.healthScore}
        onPress={() => {
          // Navigate to detailed insights page
          console.log('Navigate to detailed financial health insights');
        }}
      />

      {/* Smart Insights */}
      {overview.insights.length > 0 && (
        <View style={{ marginBottom: 16 }}>
          <Text style={{
            fontSize: 18,
            fontWeight: '700',
            color: colors.textPrimary,
            marginBottom: 12
          }}>
            💡 Smart Insights
          </Text>
          
          {overview.insights.map((insight, index) => (
            <Pressable
              key={insight.id}
              onPress={() => onInsightAction(insight)}
              style={{
                backgroundColor: colors.surface,
                borderRadius: 12,
                padding: 16,
                marginBottom: 8,
                borderLeftWidth: 4,
                borderLeftColor: insight.type === 'warning' ? colors.error : 
                               insight.type === 'achievement' ? colors.success : colors.primary,
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.1,
                shadowRadius: 4,
                elevation: 2
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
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
                    lineHeight: 16
                  }}>
                    {insight.description}
                  </Text>
                </View>
                {insight.actionable && (
                  <Ionicons 
                    name="chevron-forward" 
                    size={16} 
                    color={colors.textSecondary} 
                    style={{ marginLeft: 8 }}
                  />
                )}
              </View>
            </Pressable>
          ))}
        </View>
      )}

      {/* Monthly Comparison - Compact Bar Chart */}
      <CompactBarChart
        title="📊 This Month vs Last Month"
        data={[
          {
            label: 'Income',
            value: overview.monthlyComparison.current.income,
            maxValue: Math.max(
              overview.monthlyComparison.current.income,
              overview.monthlyComparison.previous.income,
              1000 // Minimum scale
            ),
            color: colors.success,
            trend: overview.monthlyComparison.changes.income > 0 ? 'up' : 
                   overview.monthlyComparison.changes.income < 0 ? 'down' : 'stable',
            trendPercentage: overview.monthlyComparison.changes.income
          },
          {
            label: 'Expenses',
            value: overview.monthlyComparison.current.expenses,
            maxValue: Math.max(
              overview.monthlyComparison.current.expenses,
              overview.monthlyComparison.previous.expenses,
              1000 // Minimum scale
            ),
            color: colors.error,
            trend: overview.monthlyComparison.changes.expenses > 0 ? 'up' : 
                   overview.monthlyComparison.changes.expenses < 0 ? 'down' : 'stable',
            trendPercentage: overview.monthlyComparison.changes.expenses
          }
        ]}
        formatValue={(value) => formatCurrency(value, overview.mode)}
      />

      {/* Top Spending Categories */}
      {overview.topCategories.length > 0 && (
        <View style={{ marginBottom: 16 }}>
          <Text style={{
            fontSize: 18,
            fontWeight: '700',
            color: colors.textPrimary,
            marginBottom: 12
          }}>
            🏷️ Top Spending Categories
          </Text>
          
          {overview.topCategories.map((category, index) => (
            <Pressable
              key={category.category}
              onPress={() => onCategoryPress(category.category)}
              style={{
                backgroundColor: colors.surface,
                borderRadius: 12,
                padding: 16,
                marginBottom: 8,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.1,
                shadowRadius: 4,
                elevation: 2
              }}
            >
              <View style={{ flex: 1 }}>
                <Text style={{
                  fontSize: 14,
                  fontWeight: '600',
                  color: colors.textPrimary,
                  marginBottom: 4
                }}>
                  {category.category.charAt(0).toUpperCase() + category.category.slice(1)}
                </Text>
                <Text style={{
                  fontSize: 12,
                  color: colors.textSecondary
                }}>
                  {formatCurrency(category.amount, overview.mode)} • {category.percentage.toFixed(1)}%
                </Text>
              </View>
              
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Ionicons 
                  name={getTrendIcon(category.trend)} 
                  size={16} 
                  color={getTrendColor(category.trend)} 
                  style={{ marginRight: 8 }}
                />
                <Ionicons 
                  name="chevron-forward" 
                  size={16} 
                  color={colors.textSecondary} 
                />
              </View>
            </Pressable>
          ))}
        </View>
      )}

      {/* Quick Stats - Compact Bar Chart */}
      <CompactBarChart
        title="⚡ Quick Stats"
        data={[
          {
            label: 'Savings Rate',
            value: overview.quickStats.savingsRate,
            maxValue: 100, // Percentage scale
            color: colors.success,
            trend: overview.quickStats.savingsRate > 20 ? 'up' : 
                   overview.quickStats.savingsRate > 10 ? 'stable' : 'down'
          },
          {
            label: 'Daily Average Spending',
            value: overview.quickStats.averageDailySpending,
            maxValue: Math.max(overview.quickStats.averageDailySpending * 2, 100), // Dynamic scale
            color: colors.primary
          }
        ]}
        formatValue={(value, index) => 
          index === 0 ? `${value.toFixed(1)}%` : formatCurrency(value, overview.mode)
        }
      />

      {/* Upcoming Bills */}
      {overview.upcomingBills.count > 0 && (
        <BoldCard
          color={colors.warning}
          style={{ marginBottom: 16, padding: 16 }}
          onPress={onViewBills}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View style={{ flex: 1 }}>
              <Text style={{
                fontSize: 16,
                fontWeight: '600',
                color: 'white',
                marginBottom: 4
              }}>
                📅 Upcoming Bills
              </Text>
              <Text style={{
                fontSize: 14,
                color: 'rgba(255, 255, 255, 0.9)'
              }}>
                {overview.upcomingBills.count} bills • {formatCurrency(overview.upcomingBills.totalAmount, overview.mode)}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="white" />
          </View>
        </BoldCard>
      )}
    </ScrollView>
  );
}
