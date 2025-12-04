import React, { useMemo } from 'react';
import { View, Text, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types';
import { useExpenseStore } from '../state/useExpenseStore';
import { useTheme } from '../context/ThemeContext';
import { BoldCard } from './UIComponents';
import { budgetGoalTracker } from '../services/BudgetGoalTracker';
import Animated, { FadeInUp } from 'react-native-reanimated';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

interface EnhancedDashboardBudgetCardProps {
  userId: string;
}

export default function EnhancedDashboardBudgetCard({ 
  userId 
}: EnhancedDashboardBudgetCardProps) {
  const navigation = useNavigation<NavigationProp>();
  const { colors } = useTheme();
  const { budgets, personalExpenses, expenses, transactions } = useExpenseStore();

  // Calculate budget summary
  const budgetSummary = useMemo(() => {
    if (!userId) return null;

    const userBudgets = budgets.filter(b => b.userId === userId && b.isActive);
    
    if (userBudgets.length === 0) {
      return null;
    }

    const usages = userBudgets.map(budget => 
      budgetGoalTracker.calculateBudgetUsage(
        budget, 
        personalExpenses, 
        expenses, 
        transactions, 
        userId
      )
    );

    const totalLimit = usages.reduce((sum, u) => sum + u.budget.limit, 0);
    const totalSpent = usages.reduce((sum, u) => sum + u.totalSpent, 0);
    const exceededCount = usages.filter(u => u.isExceeded).length;
    const nearLimitCount = usages.filter(u => u.usagePercentage >= 80 && !u.isExceeded).length;
    const onTrackCount = usages.filter(u => u.usagePercentage < 80).length;

    return {
      totalLimit,
      totalSpent,
      totalRemaining: totalLimit - totalSpent,
      usagePercentage: totalLimit > 0 ? (totalSpent / totalLimit) * 100 : 0,
      exceededCount,
      nearLimitCount,
      onTrackCount,
      totalBudgets: userBudgets.length,
      usages
    };
  }, [budgets, personalExpenses, expenses, transactions, userId]);

  const getBudgetStatusColor = () => {
    if (!budgetSummary) return colors.success;
    if (budgetSummary.exceededCount > 0) return colors.error;
    if (budgetSummary.nearLimitCount > 0) return '#F59E0B';
    return colors.success;
  };

  const getBudgetStatusText = () => {
    if (!budgetSummary) return 'No budgets set';
    if (budgetSummary.exceededCount > 0) return `${budgetSummary.exceededCount} budget${budgetSummary.exceededCount > 1 ? 's' : ''} exceeded`;
    if (budgetSummary.nearLimitCount > 0) return `${budgetSummary.nearLimitCount} budget${budgetSummary.nearLimitCount > 1 ? 's' : ''} near limit`;
    return `${budgetSummary.onTrackCount} budget${budgetSummary.onTrackCount > 1 ? 's' : ''} on track`;
  };

  if (!budgetSummary) {
    return (
      <Animated.View entering={FadeInUp.delay(200)}>
        <BoldCard color={colors.surface}>
          <Pressable
            onPress={() => navigation.navigate('PersonalFinance', { selectedMode: 'local', initialType: 'expense' })}
            style={{ padding: 20 }}
          >
            <View style={{ alignItems: 'center' }}>
              <View style={{
                width: 48,
                height: 48,
                borderRadius: 24,
                backgroundColor: colors.primary + '20',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 12,
              }}>
                <Ionicons name="wallet-outline" size={24} color={colors.primary} />
              </View>
              <Text style={{
                fontSize: 16,
                fontWeight: '600',
                color: colors.textPrimary,
                marginBottom: 4,
              }}>
                No Budgets Set
              </Text>
              <Text style={{
                fontSize: 14,
                color: colors.textSecondary,
                textAlign: 'center',
                marginBottom: 12,
              }}>
                Create budgets to track your spending
              </Text>
              <View style={{
                paddingHorizontal: 16,
                paddingVertical: 8,
                backgroundColor: colors.primary + '20',
                borderRadius: 20,
              }}>
                <Text style={{
                  fontSize: 14,
                  fontWeight: '500',
                  color: colors.primary,
                }}>
                  Create Budget
                </Text>
              </View>
            </View>
          </Pressable>
        </BoldCard>
      </Animated.View>
    );
  }

  return (
    <Animated.View entering={FadeInUp.delay(200)}>
      <BoldCard color={colors.surface}>
        <Pressable
          onPress={() => navigation.navigate('PersonalFinance', { selectedMode: 'local', initialType: 'expense' })}
          style={{ padding: 20 }}
        >
          {/* Header */}
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <View style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                backgroundColor: getBudgetStatusColor() + '20',
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 12,
              }}>
                <Ionicons name="wallet" size={20} color={getBudgetStatusColor()} />
              </View>
              <View>
                <Text style={{
                  fontSize: 16,
                  fontWeight: '600',
                  color: colors.textPrimary,
                }}>
                  Budget Overview
                </Text>
                <Text style={{
                  fontSize: 12,
                  color: colors.textSecondary,
                }}>
                  {budgetSummary.totalBudgets} active budget{budgetSummary.totalBudgets !== 1 ? 's' : ''}
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
          </View>

          {/* Progress Bar */}
          <View style={{ marginBottom: 16 }}>
            <View style={{
              height: 8,
              backgroundColor: colors.surfaceVariant,
              borderRadius: 4,
              overflow: 'hidden',
            }}>
              <View style={{
                height: '100%',
                width: `${Math.min(budgetSummary.usagePercentage, 100)}%`,
                backgroundColor: getBudgetStatusColor(),
                borderRadius: 4,
              }} />
            </View>
            <Text style={{
              fontSize: 12,
              color: colors.textSecondary,
              marginTop: 4,
              textAlign: 'center',
            }}>
              {budgetSummary.usagePercentage.toFixed(0)}% used
            </Text>
          </View>

          {/* Amounts */}
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16 }}>
            <View style={{ alignItems: 'center' }}>
              <Text style={{
                fontSize: 18,
                fontWeight: '700',
                color: colors.textPrimary,
              }}>
                ${budgetSummary.totalSpent.toFixed(0)}
              </Text>
              <Text style={{
                fontSize: 12,
                color: colors.textSecondary,
              }}>
                Spent
              </Text>
            </View>
            <View style={{ alignItems: 'center' }}>
              <Text style={{
                fontSize: 18,
                fontWeight: '700',
                color: budgetSummary.totalRemaining >= 0 ? colors.success : colors.error,
              }}>
                ${Math.abs(budgetSummary.totalRemaining).toFixed(0)}
              </Text>
              <Text style={{
                fontSize: 12,
                color: colors.textSecondary,
              }}>
                {budgetSummary.totalRemaining >= 0 ? 'Remaining' : 'Over'}
              </Text>
            </View>
            <View style={{ alignItems: 'center' }}>
              <Text style={{
                fontSize: 18,
                fontWeight: '700',
                color: colors.textPrimary,
              }}>
                ${budgetSummary.totalLimit.toFixed(0)}
              </Text>
              <Text style={{
                fontSize: 12,
                color: colors.textSecondary,
              }}>
                Total Limit
              </Text>
            </View>
          </View>

          {/* Status */}
          <View style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            paddingVertical: 8,
            paddingHorizontal: 12,
            backgroundColor: getBudgetStatusColor() + '10',
            borderRadius: 16,
          }}>
            <View style={{
              width: 8,
              height: 8,
              borderRadius: 4,
              backgroundColor: getBudgetStatusColor(),
              marginRight: 8,
            }} />
            <Text style={{
              fontSize: 14,
              fontWeight: '500',
              color: getBudgetStatusColor(),
            }}>
              {getBudgetStatusText()}
            </Text>
          </View>
        </Pressable>
      </BoldCard>
    </Animated.View>
  );
}
