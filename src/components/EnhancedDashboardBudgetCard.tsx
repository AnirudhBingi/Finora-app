import React, { useMemo } from 'react';
import { View, Text, Pressable } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import AppIcon from './AppIcon';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
// ✅ FIXED: Use direct type imports to avoid barrel export explosion
import type { RootStackParamList } from '../types/navigation';
import { usePersonalFinanceStore } from '../state/stores/usePersonalFinanceStore';
import { useSharedExpenseStore } from '../state/stores/useSharedExpenseStore';
import { useTransactionStore } from '../state/stores/useTransactionStore';
import { useTheme } from '../context/ThemeContext';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { useFinancialInsightsService } from '../hooks/useFinancialInsightsService';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

interface EnhancedDashboardBudgetCardProps {
  userId: string;
}

export default function EnhancedDashboardBudgetCard({ 
  userId 
}: EnhancedDashboardBudgetCardProps) {
  const navigation = useNavigation<NavigationProp>();
  const { colors } = useTheme();
  const { budgets, personalExpenses } = usePersonalFinanceStore();
  const { expenses } = useSharedExpenseStore();
  const transactions = useTransactionStore((state) => state.transactions);
  const financialInsightsService = useFinancialInsightsService();

  // Calculate budget summary
  const budgetSummary = useMemo(() => {
    if (!userId) return null;

    // Show budgets even if service isn't loaded - filter more leniently
    const userBudgets = budgets.filter(b => 
      b.userId === userId && 
      (b.isActive !== false) // Show if isActive is true or undefined
    );
    
    if (userBudgets.length === 0) {
      return null;
    }

    // If service isn't available, return basic summary
    if (!financialInsightsService) {
      const totalLimit = userBudgets.reduce((sum, b) => sum + (b.limit || 0), 0);
      const totalSpent = userBudgets.reduce((sum, b) => sum + (b.spent || 0), 0);
      return {
        totalLimit,
        totalSpent,
        totalRemaining: totalLimit - totalSpent,
        usagePercentage: totalLimit > 0 ? (totalSpent / totalLimit) * 100 : 0,
        exceededCount: userBudgets.filter(b => (b.spent || 0) > (b.limit || 0)).length,
        nearLimitCount: userBudgets.filter(b => {
          const usage = (b.limit || 0) > 0 ? ((b.spent || 0) / (b.limit || 0)) * 100 : 0;
          return usage >= 80 && (b.spent || 0) <= (b.limit || 0);
        }).length,
        onTrackCount: userBudgets.filter(b => {
          const usage = (b.limit || 0) > 0 ? ((b.spent || 0) / (b.limit || 0)) * 100 : 0;
          return usage < 80;
        }).length,
        totalBudgets: userBudgets.length,
        usages: []
      };
    }

    const usages = userBudgets
      .map(budget => {
        try {
          return financialInsightsService.calculateBudgetUsage(
            budget, 
            personalExpenses || [], 
            expenses || [], 
            transactions || [], 
            userId
          );
        } catch (error) {
          console.error('Error calculating budget usage:', error);
          return null;
        }
      })
      .filter((u): u is NonNullable<typeof u> => u != null && u?.budget != null);

    if (usages.length === 0) {
      return null;
    }

    const totalLimit = usages.reduce((sum, u) => sum + (u?.budget?.limit || 0), 0);
    const totalSpent = usages.reduce((sum, u) => sum + (u?.totalSpent || 0), 0);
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
  }, [budgets, personalExpenses, expenses, transactions, userId, financialInsightsService]);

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

  const isDark = colors.background === '#111827' || colors.background === '#0F172A';

  if (!budgetSummary) {
    return (
      <Animated.View entering={FadeInUp.delay(200)} style={{ marginTop: 16, marginHorizontal: 8 }}>
        <Pressable
          onPress={() => navigation.navigate('PersonalFinance', { initialTab: 'budget', selectedMode: 'local' })}
        >
          <LinearGradient
            colors={isDark ? ['#1E1B4B', '#312E81'] : ['#8B5CF6', '#6366F1']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{
              borderRadius: 20,
              padding: 18,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              shadowColor: '#8B5CF6',
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.3,
              shadowRadius: 8,
              elevation: 4,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
              <View style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                backgroundColor: 'rgba(255,255,255,0.2)',
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 12,
              }}>
                <AppIcon customName={'wallet'} size={20} color="white" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{
                  fontSize: 16,
                  fontWeight: '700',
                  color: 'white',
                  marginBottom: 2,
                }}>
                  Budgets
                </Text>
                <Text style={{
                  fontSize: 12,
                  color: 'rgba(255,255,255,0.8)',
                }}>
                  No budgets set
                </Text>
              </View>
            </View>
            <Text style={{ color: 'rgba(255,255,255,0.9)', fontSize: 20, fontWeight: '600' }}>›</Text>
          </LinearGradient>
        </Pressable>
      </Animated.View>
    );
  }

  const statusColor = getBudgetStatusColor();
  const gradientColors = (isDark 
    ? ['#1E1B4B', '#312E81'] 
    : statusColor === colors.error 
      ? ['#991B1B', '#DC2626'] 
      : statusColor === '#F59E0B'
        ? ['#92400E', '#D97706']
        : ['#8B5CF6', '#6366F1']) as [string, string];

  return (
    <Animated.View entering={FadeInUp.delay(200)} style={{ marginTop: 16, marginHorizontal: 8 }}>
      <Pressable
        onPress={() => navigation.navigate('PersonalFinance', { initialTab: 'budget', selectedMode: 'local' })}
      >
        <LinearGradient
          colors={gradientColors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{
            borderRadius: 20,
            padding: 18,
            shadowColor: gradientColors[0],
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.3,
            shadowRadius: 8,
            elevation: 4,
          }}
        >
          {/* Header */}
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
              <View style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                backgroundColor: 'rgba(255,255,255,0.2)',
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 12,
              }}>
                <AppIcon name={'wallet' as any} size={20} color="white" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{
                  fontSize: 16,
                  fontWeight: '700',
                  color: 'white',
                  marginBottom: 2,
                }}>
                  Budgets
                </Text>
                <Text style={{
                  fontSize: 12,
                  color: 'rgba(255,255,255,0.8)',
                }}>
                  {budgetSummary.totalBudgets} active
                </Text>
              </View>
            </View>
            <Text style={{ color: 'rgba(255,255,255,0.9)', fontSize: 20, fontWeight: '600' }}>›</Text>
          </View>

          {/* Progress Bar */}
          <View style={{ marginBottom: 14 }}>
            <View style={{
              height: 6,
              backgroundColor: 'rgba(255,255,255,0.2)',
              borderRadius: 3,
              overflow: 'hidden',
            }}>
              <View style={{
                height: '100%',
                width: `${Math.min(budgetSummary.usagePercentage, 100)}%`,
                backgroundColor: 'white',
                borderRadius: 3,
              }} />
            </View>
          </View>

          {/* Amounts - Compact Layout */}
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <View style={{ alignItems: 'flex-start', flex: 1 }}>
              <Text style={{
                fontSize: 11,
                color: 'rgba(255,255,255,0.7)',
                marginBottom: 4,
              }}>
                Spent
              </Text>
              <Text style={{
                fontSize: 18,
                fontWeight: '700',
                color: 'white',
              }}>
                ${budgetSummary.totalSpent.toFixed(0)}
              </Text>
            </View>
            <View style={{ alignItems: 'center', flex: 1 }}>
              <Text style={{
                fontSize: 11,
                color: 'rgba(255,255,255,0.7)',
                marginBottom: 4,
              }}>
                Remaining
              </Text>
              <Text style={{
                fontSize: 18,
                fontWeight: '700',
                color: 'white',
              }}>
                ${Math.abs(budgetSummary.totalRemaining).toFixed(0)}
              </Text>
            </View>
            <View style={{ alignItems: 'flex-end', flex: 1 }}>
              <Text style={{
                fontSize: 11,
                color: 'rgba(255,255,255,0.7)',
                marginBottom: 4,
              }}>
                Limit
              </Text>
              <Text style={{
                fontSize: 18,
                fontWeight: '700',
                color: 'white',
              }}>
                ${budgetSummary.totalLimit.toFixed(0)}
              </Text>
            </View>
          </View>
        </LinearGradient>
      </Pressable>
    </Animated.View>
  );
}
